'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

function loadFunction(name) {
  const source = fs.readFileSync(path.join(__dirname, '../src', name), 'utf8');
  return new Function(`return (${source});`)();
}

const core = loadFunction('core.js')();
const planner = new core.RoutePlanner(core.map);
const createMapView = loadFunction('map-view.js');

function sampleTrip() {
  let now = 100_000;
  const trip = new core.TripController({ planner, now: () => now });
  const source = new core.AutomaticPositionSource(trip);
  return {
    trip, source,
    advance(ms, move = false) {
      now += ms;
      trip.tick(now);
      if (move) source.step(now);
    },
    observe(nodeId) {
      trip.ingestPosition(planner.message(planner.atNode(nodeId), now), now);
    },
    zone(zoneId, valid = true) {
      trip.ingestPosition({zoneId, observedAtMs: now, valid}, now);
    },
    startFeed() { source.start(now); },
    stopFeed() { source.stop(); },
    invalidate() { source.invalidate(now); },
    tick() { return trip.tick(now); },
  };
}

test('20 bilingual products and shelf locations are valid', () => {
  assert.equal(core.products.length, 20);
  assert.equal(new Set(core.products.map(p => p.nodeId)).size, 20);
  for (const p of core.products) {
    assert.equal(planner.nodes.get(p.nodeId).zoneId, p.zoneId);
    assert(p.name.en && p.name.ar && p.description.en && p.description.ar);
    assert(Number.isSafeInteger(p.priceFils) && p.priceFils > 0);
  }
  assert.equal(core.search('milk')[0].id, 'milk');
  assert.equal(core.search('أَرْز')[0].id, 'rice');
  assert.equal(core.search('B2')[0].id, 'rice');
  assert.equal(core.search('', 'D').length, 5);
  assert.equal(core.search('no-such-product').length, 0);
});

test('quantities, integer-fils totals and the list limit', () => {
  const { trip } = sampleTrip();
  assert.equal(trip.setQuantity('milk', 3), null);
  assert.equal(trip.view().estimatedFils, 1770);
  assert.equal(trip.setQuantity('milk', 2), null);
  assert.equal(trip.view().estimatedFils, 1180);
  assert.equal(trip.setQuantity('milk', 100), 'quantityLimit');
  trip.setQuantity('milk', 0);
  for (const p of core.products.slice(0, 15)) assert.equal(trip.setQuantity(p.id, 1), null);
  assert.equal(trip.setQuantity(core.products[15].id, 1), 'listFull');
});

test('starting guidance requires a remaining item and valid position', () => {
  const s = sampleTrip();
  assert.equal(s.trip.start(), 'emptyList');
  s.trip.setQuantity('bananas', 1);
  assert.equal(s.trip.start(), 'needPosition');
  s.observe('ENTRY');
  assert.equal(s.trip.start(), null);
});

test('automatic travel stops at the exact shelf and continues from the collected location', () => {
  const s = sampleTrip(), {trip} = s;
  s.startFeed();
  trip.setQuantity('bananas', 2);
  trip.setQuantity('apples', 1);
  trip.start();
  assert.equal(trip.view().nextProduct.id, 'bananas');
  assert.equal(trip.changeStatus('bananas','collect'), 'reachShelf');
  let betweenNodes = false;
  for (let i = 0; i < 240 && !trip.canCollect('bananas'); i++) {
    s.advance(50, true);
    if (trip.position.edge) {
      betweenNodes = true;
      assert(planner.edgeBetween(trip.position.edge.fromNodeId, trip.position.edge.toNodeId));
    }
  }
  assert(betweenNodes);
  assert.equal(trip.position.nodeId, 'A1');
  assert.equal(trip.view().leg.metres, 0);
  s.advance(500, true);
  assert.equal(trip.position.nodeId, 'A1');
  assert.equal(trip.changeStatus('bananas','collect'), null);
  assert.equal(trip.view().plan.origin.nodeId, 'A1');
  assert.equal(trip.view().nextStop.nodeId, 'A2');
  assert.equal(trip.view().collectedUnits, 2);
  assert(trip.view().leg.metres > 0);
});

test('adding a product on a walkable edge replans from its precise current location', () => {
  const s = sampleTrip(), {trip} = s;
  s.startFeed(); trip.setQuantity('milk', 1); trip.start();
  s.advance(150, true);
  assert(trip.position.edge);
  const position = trip.position;
  trip.setQuantity('rice', 2);
  assert(core.samePoint(trip.view().plan.origin, position));
  assert(core.samePoint(trip.view().leg.points[0], position));
  assert(trip.view().plan.stops.some(stop => stop.productIds.includes('rice')));
  assert.equal(trip.view().remainingUnits, 3);
});

test('skip and resume preserve quantity and restore destination', () => {
  const s = sampleTrip(), {trip} = s;
  s.observe('ENTRY'); trip.setQuantity('milk', 2); trip.setQuantity('rice', 1); trip.start();
  trip.changeStatus('rice','skip');
  assert(!trip.view().plan.stops.some(stop => stop.productIds.includes('rice')));
  trip.changeStatus('rice','resume');
  assert(trip.view().plan.stops.some(stop => stop.productIds.includes('rice')));
  assert.equal(trip.view().totalUnits, 3);
});

test('zone-only BLE messages retain approximate positioning and collection confirmation', () => {
  const s = sampleTrip(), {trip} = s;
  s.zone('A');
  assert.equal(trip.position.precision, 'zone');
  assert.equal(trip.position.nodeId, 'A3');
  trip.setQuantity('bananas', 1); trip.start();
  assert(trip.canCollect('bananas'));
  trip.changeStatus('bananas', 'collect');
  assert.equal(trip.view().collectedUnits, 1);
});

test('two fresh off-route messages confirm departure, duplicates do not count', () => {
  const s = sampleTrip(), {trip} = s;
  s.observe('ENTRY'); trip.setQuantity('milk', 1); trip.start();
  s.advance(200); s.observe('D5');
  assert(trip.view().pendingDeparture);
  s.observe('D5'); assert(trip.view().pendingDeparture);
  s.advance(200); s.observe('D5');
  assert(!trip.view().pendingDeparture);
  assert.equal(trip.view().plan.origin.nodeId, 'D5');
});

test('five-second cutoff, explicit loss, retained list and recovery', () => {
  const s = sampleTrip(), {trip} = s;
  s.startFeed(); trip.setQuantity('milk', 1); trip.start(); s.stopFeed();
  s.advance(4999); assert(trip.position);
  s.advance(1); assert.equal(trip.position, null); assert.equal(trip.view().items.length, 1);
  s.advance(200); s.observe('B2'); assert.equal(trip.view().plan.origin.nodeId, 'B2');
  s.advance(100); s.invalidate(); assert.equal(trip.position, null);
  trip.setQuantity('rice', 1);
  s.advance(100); s.observe('A1');
  assert.equal(trip.view().plan.origin.nodeId, 'A1'); assert.equal(trip.view().items.length, 2);
});

test('shared-screen timeout and explicit end clear the shopping list', () => {
  const s = sampleTrip(), {trip} = s;
  s.observe('ENTRY'); trip.setQuantity('milk', 1); trip.start();
  for (let i = 0; i < 599; i++) { s.advance(1000); s.observe('ENTRY'); }
  assert.equal(trip.view().items.length, 1);
  s.advance(1000); assert.equal(trip.view().items.length, 0);
  s.observe('A1'); trip.setQuantity('bananas', 1); trip.clearTrip();
  assert.equal(trip.view().items.length, 0); assert.equal(trip.position.nodeId, 'A1');
});

test('20 sample routes match an independent exhaustive exact route reference', () => {
  const ids = core.map.nodes.map(node => node.id);
  const index = new Map(ids.map((id, i) => [id, i]));
  const distances = ids.map((_, i) => ids.map((_, j) => i === j ? 0 : Infinity));
  for (const e of core.map.edges) {
    distances[index.get(e.from)][index.get(e.to)] = e.metres;
    distances[index.get(e.to)][index.get(e.from)] = e.metres;
  }
  for (let k = 0; k < ids.length; k++) for (let a = 0; a < ids.length; a++) for (let b = 0; b < ids.length; b++) {
    distances[a][b] = Math.min(distances[a][b], distances[a][k] + distances[k][b]);
  }
  function shortest(from, stops) {
    if (!stops.length) return 0;
    return Math.min(...stops.map(stop => distances[index.get(from)][index.get(stop)] + shortest(stop, stops.filter(other => other !== stop))));
  }
  const lists = [['bananas'], ['rice','milk'], ['pasta','tissues','bananas','yogurt','oranges'], ['apples','butter','sponges','lentils','tomatoes','paper-towels']];
  for (const from of ['ENTRY','A1','B3','C2','D5']) for (const list of lists) {
    const items = list.map(id => core.productById.get(id));
    const route = planner.plan(planner.atNode(from), items);
    assert(Math.abs(route.metres - shortest(from, items.map(p => p.nodeId))) < 1e-7);
    assert.equal(route.stops.flatMap(stop => stop.productIds).length, items.length);
    for (let i = 1; i < route.points.length; i++) assert(planner.edgeBetween(route.points[i-1].nodeId, route.points[i].nodeId));
  }
  const maximum = planner.plan(planner.atNode('ENTRY'), core.products.slice(0,15));
  assert.equal(maximum.stops.length, 15);
  assert(Number.isFinite(maximum.metres));
});

test('2D and 3D map labels pick the same product locations at both desktop and phone widths', () => {
  const labels = [];
  let transform = [1, 1];
  const context = new Proxy({}, {
    get(target, property) {
      if (property === 'setTransform') return (x, _, __, y) => { transform = [x,y]; };
      if (property === 'measureText') return text => ({width:text.length * 8});
      if (property === 'fillText') return (label, x, y) => labels.push({label, x:x*transform[0], y:y*transform[1]});
      return target[property] ?? (() => {});
    },
    set(target, property, value) { target[property] = value; return true; },
  });
  global.window = {devicePixelRatio:1};
  try {
    const s = sampleTrip(), {trip} = s;
    s.observe('ENTRY'); trip.setQuantity('bananas', 1); trip.setQuantity('milk', 1); trip.start();
    const view = trip.view();
    for (const width of [640, 340]) {
      const canvas = {
        width:640,height:420,style:{},clientWidth:width,
        getBoundingClientRect(){return {left:0,top:0,width,height:this.height};},
        getContext(){return context;},
      };
      const renderer = createMapView(canvas,{map:core.map,products:core.products,planner});
      for (const mode of ['3d','2d']) {
        labels.length = 0;
        renderer.draw(view,{mode,language:'en',labels:{},inspected:null});
        const points = labels.filter(item => /^[A-D][1-5]$/.test(item.label));
        assert.equal(points.length,20);
        for (const p of points) {
          assert.equal(renderer.pick(p.x,p.y)?.shelf,p.label,`${mode}, width ${width}: ${p.label}`);
          assert(p.x >= 0 && p.x <= canvas.width && p.y >= 0 && p.y <= canvas.height);
        }
        assert.equal(trip.view().nextProduct.id, 'bananas');
        assert.equal(trip.view().plan.metres,view.plan.metres);
      }
    }
  } finally {
    delete global.window;
  }
});
