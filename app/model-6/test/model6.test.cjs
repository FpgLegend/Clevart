const {readFileSync} = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const assert = require('node:assert/strict');

function factory(name) {
  const source = readFileSync(path.join(__dirname,'../src',name),'utf8');
  return new Function('return ('+source+')')();
}

const newCore = factory('core.js');
const core = newCore();
const orders = factory('order-flow.js')();
const engineering = factory('engineering.js')();

test('Model 6 categories and label filters combine with aisle and bilingual search', () => {
  const wheatFiltered = core.search('','all',{avoid:['wheat']});
  assert(wheatFiltered.some(product => product.id === 'rice'));
  assert(!wheatFiltered.some(product => ['pasta','oats','tissues'].includes(product.id)));
  assert.deepEqual(core.search('تفاح','A',{category:'fruit',diet:'vegan',avoid:['milk']}).map(p => p.id),['apples']);
  assert.equal(core.search('','C',{diet:'vegan'}).length,0);
  assert.equal(core.search('','C',{diet:'vegetarian'}).length,4);
  assert.equal(core.search('laundry','D',{category:'laundry'}).length,1);
});

test('Model 5 datasets still import and sample label facts are removed for team-supplied layouts', () => {
  const legacy = structuredClone(core.defaultDataset);
  legacy.provenance = 'team-supplied';
  for (const product of legacy.products) delete product.categoryId;
  const recovered = newCore(legacy);
  assert(recovered.products.every(product => product.foodLabel === undefined));
  assert.equal(recovered.search('','all',{avoid:['milk']}).length,0);
  assert.equal(recovered.search('','all',{category:'uncategorized'}).length,20);
  legacy.products[0].foodLabel = {source:'package',diet:'vegan',allergens:{milk:'not-listed'}};
  const partial = newCore(legacy);
  assert.equal(partial.search('','all',{avoid:['milk']}).length,1);
  assert.equal(partial.search('','all',{avoid:['milk','wheat']}).length,0);
  legacy.products[0].foodLabel.allergens.wheat = 'assumed-free';
  assert.throws(() => newCore(legacy),/Invalid allergen label/);
});

test('order import rejects malformed, cross-map, duplicate and unsupported preference data', () => {
  const order = orders.sample('talabat',core);
  assert.equal(order.demo,true);
  assert.equal(order.items[0].quantity,2);
  assert.throws(() => orders.normalize({...order,mapId:'wrong-map'},core),/orderMapMismatch/);
  assert.throws(() => orders.normalize({...order,provider:'fake'},core),/orderFormat/);
  assert.throws(() => orders.normalize({...order,items:[]},core),/orderItemLimit/);
  assert.throws(() => orders.normalize({...order,items:[order.items[0],order.items[0]]},core),/orderDuplicateSku/);
  assert.throws(() => orders.normalize({...order,items:[{sku:'bananas',quantity:1.2}]},core),/orderLineInvalid/);
  assert.throws(() => orders.normalize({...order,preferences:{diet:'vegan',avoid:['invented']}},core),/orderPreferencesInvalid/);
});

test('driver order keeps exact quantities, flags label conflicts, and distinguishes pickup and exceptions', () => {
  const now = 10_000;
  const trip = new core.Trip({now:()=>now});
  trip.setQuantity('bananas',2,now);
  trip.setQuantity('milk',1,now);
  const order = orders.fromBasket(trip.view().items,core,{diet:'any',avoid:['milk']},now);
  assert.equal(order.provider,'clevart');
  assert.equal(orders.summary(order,trip.view(),core).entries[1].reviewFood,true);
  const unknown = orders.normalize({...order,items:[...order.items,{sku:'off-map',quantity:4}]},core);
  assert.equal(orders.summary(unknown,trip.view(),core).phase,'orderBlocked');
  trip.ingestPosition({zoneId:'A',observedAtMs:now,valid:true},now);
  assert.equal(trip.start(now),null);
  assert.equal(orders.summary(order,trip.view(),core).phase,'orderPicking');
  trip.changeStatus('bananas','collect',now);
  trip.changeStatus('milk','skip',now);
  assert.equal(orders.summary(order,trip.view(),core).phase,'orderExceptions');
  trip.changeStatus('milk','resume',now);
  trip.ingestPosition({zoneId:'C',observedAtMs:now+1,valid:true},now+1);
  trip.ingestPosition({zoneId:'C',observedAtMs:now+2,valid:true},now+2);
  trip.changeStatus('milk','collect',now+2);
  const ready = orders.summary(order,trip.view(),core);
  assert.equal(ready.picked,3);
  assert.equal(ready.phase,'orderReady');
});

test('physical recorder checks scanner IDs against the selected trial mapping', () => {
  const log = new engineering.TrialLog();
  const session = log.createBleSession({device:'Fixture',os:'Fixture',scanner:'Fixture',format:'Fixture',interval:'Fixture',power:'Fixture',
    placement:'Fixture',occupiedNotes:'Fixture',zoneRule:'Fixture',beaconIds:{A:'zone-a',B:'zone-b',C:'zone-c',D:'zone-d'}},core.dataset);
  const base = {condition:'clear',groundTruth:'A',predictedZone:'A',distanceM:1,elapsedS:1};
  const scannerObservation = {observedAtMs:1,selectedAs:'A',readings:[{identifier:'ZONE-B',rssiDbm:-72}]};
  assert.throws(() => log.recordBle(session.id,{...base,scannerObservation}),/identifiers do not match/);
  scannerObservation.readings.push({identifier:'ZONE-A',rssiDbm:-61});
  assert.equal(log.recordBle(session.id,{...base,scannerObservation}).correct,true);
  assert.throws(() => log.recordBle(session.id,{...base,scannerObservation}),/already recorded/);
});
