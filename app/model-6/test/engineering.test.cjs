'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
function load(name){return new Function('return ('+fs.readFileSync(path.join(__dirname,'../src',name),'utf8')+')')();}
const createCore=load('core.js'),core=createCore(),eng=load('engineering.js')();
const clone=x=>JSON.parse(JSON.stringify(x));
test('canonical component names and configurable versioned dataset',()=>{
  for(const name of ['ProductCatalog','Trip','PositionAdapter','RouteEngine'])assert(typeof core[name]==='function');
  const d=clone(core.defaultDataset);d.id='room27-unit-fixture';d.label='Synthetic test configuration only';d.map.id='synthetic-map-v1';
  d.map.edges[0].metres=7.5;d.products[0].priceFils=1234;d.map.fixtures=[];d.map.shelfDisplays={};
  const c=createCore(d),p=new c.RouteEngine(c.map);
  assert.equal(c.dataset.map.id,'synthetic-map-v1');assert.equal(c.catalogue.get(d.products[0].id).priceFils,1234);assert.equal(p.edgeBetween(d.map.edges[0].from,d.map.edges[0].to).metres,7.5);
  assert.notEqual(eng.fingerprint(c.dataset),eng.fingerprint(core.dataset));
  const edge=c.map.edges[0],origin=p.atNode(edge.from),dest=p.atNode(edge.to);
  const mid=p.advance({points:[origin,dest]},3.75);assert(Math.abs(mid.edge.fraction-.5)<1e-9);
});
test('dataset validation rejects malformed weights, IDs, counts and zone mapping',()=>{
  for(const mutate of [
    d=>d.products.pop(),d=>d.map.zones.A=null,d=>d.map.representatives.A='B1',
    d=>d.map.edges[0].metres=0,d=>d.map.edges.push(d.map.edges[0]),d=>d.products[0].nodeId='D1',
    d=>d.map.nodes.push(d.map.nodes[0]),d=>d.map.beacons=[{zoneId:'A',x:0,y:0,identifier:'x'},{zoneId:'A',x:1,y:1,identifier:'y'}],
    d=>d.products[0].priceFils=-1
  ]){const d=clone(core.dataset);mutate(d);assert.throws(()=>createCore(d));}
});
test('scripted source emits fresh discrete observations at target 1 Hz and stops without fake updates',()=>{
  let ms=100_000;const events=[],observations=[];
  const trip=new core.Trip({now:()=>ms,onEvent:e=>events.push(e)});
  const source=new core.ScriptedPositionSource(trip,{zoneId:'A',onObservation:(...a)=>observations.push(a)});
  source.start(ms);assert.equal(trip.position.precision,'zone');source.setZone('B');
  source.step(ms+999);assert.equal(observations.length,1);
  ms+=1000;source.step(ms);assert.equal(trip.position.zoneId,'B');assert.equal(observations.length,2);
  trip.setQuantity('milk',1);trip.start();
  source.stop();ms+=4999;trip.tick(ms);assert(trip.position);
  ms+=1;trip.tick(ms);assert.equal(trip.position,null);
  const loss=events.findLast(e=>e.type==='positionUnavailable');assert.equal(loss.reason,'stale');assert.equal(loss.triggerAtMs,loss.lastValidAtMs+5000);
  assert.equal(trip.view().items.length,1);
  ms+=100;source.setZone('C');source.start(ms);assert.equal(trip.view().plan.origin.nodeId,core.map.representatives.C);
  ms+=50;source.invalidate(ms);assert.equal(trip.position,null);assert.equal(trip.view().lastGood.zoneId,'C');
});
test('adapter rejects future, unknown, stale and mismatched positions; ignores duplicate valid samples',()=>{
  const p=new core.RouteEngine(core.map),adapter=new core.PositionAdapter(p),ms=100_000;
  assert.equal(adapter.ingest({zoneId:'A',observedAtMs:ms,valid:true},ms).kind,'valid');
  assert.equal(adapter.ingest({zoneId:'B',observedAtMs:ms,valid:true},ms).kind,'ignored');
  assert.equal(adapter.current.zoneId,'A');
  assert.equal(adapter.ingest({zoneId:null,observedAtMs:ms,valid:false},ms).kind,'loss');
  assert.equal(adapter.lastGood.zoneId,'A');
  assert.equal(adapter.ingest({zoneId:'A',observedAtMs:ms+1,valid:true},ms).reason,'invalidTimestamp');
  assert.equal(adapter.ingest({zoneId:'Z',observedAtMs:ms+2,valid:true},ms+2).reason,'invalidZone');
  assert.equal(adapter.ingest({zoneId:'A',nodeId:'B1',observedAtMs:ms+3,valid:true},ms+3).reason,'invalidZone');
  assert.equal(adapter.ingest({zoneId:'A',observedAtMs:ms+4,valid:true},ms+5004).reason,'staleObservation');
});
test('fixed acceptance case counts, 1/5/15 distribution, actions and stopped/invalid split',()=>{
  const cases=eng.makeCases(core);assert.deepEqual(cases,eng.makeCases(core));
  assert.deepEqual(Object.fromEntries(Object.entries(cases).map(([k,v])=>[k,v.length])),{initial:20,revised:20,loss:20,quality:20});
  assert.deepEqual([1,5,15].map(size=>cases.initial.filter(c=>c.size===size).length),[7,7,6]);
  for(const c of cases.initial)assert.equal(c.list.length,new Set(c.list).size);
  for(const a of ['add','remove','collect','skip','resume','departure'])assert(cases.revised.some(c=>c.action===a));
  assert.equal(cases.loss.filter(c=>c.action==='invalid').length,10);
  assert.equal(cases.loss.filter(c=>c.action==='stopped').length,10);
});
test('20 fixed initial/quality cases match independent exact references including 15 destinations',()=>{
  const planner=new core.RouteEngine(core.map);
  for(const c of eng.makeCases(core).quality){
    const products=c.list.map(id=>core.productById.get(id)),route=planner.plan(planner.decode({zoneId:c.zoneId,valid:true}),products);
    const audit=eng.inspectRoute(core,route,c.zoneId,c.list.map(id=>({id,status:'remaining'})),{exact:true});
    assert.equal(audit.pass,true,c.id);assert(Math.abs(audit.computedMetres-audit.referenceMetres)<1e-6,c.id);
  }
});
test('independent route audit detects omitted stops, wrong origin, nonwalkable edge and false unreachable flag',()=>{
  const planner=new core.RouteEngine(core.map),items=core.products.slice(0,5),list=items.map(p=>({id:p.id,status:'remaining'})),route=planner.plan(planner.decode({zoneId:'A',valid:true}),items);
  for(const mutate of [
    r=>r.stops.pop(),r=>r.origin.nodeId='B3',r=>r.points.splice(1,0,planner.atNode('D5')),
    r=>r.unreachable.push(items[0].id),r=>r.metres+=0.5
  ]){const r=clone(route);mutate(r);assert.equal(eng.inspectRoute(core,r,'A',list,{exact:true}).pass,false);}
});
test('disconnected graph flags unreachable products and blocks guidance when all destinations unreachable',()=>{
  const d=clone(core.dataset);d.map.edges=d.map.edges.filter(e=>e.from!=='D-front'&&e.to!=='D-front'&&e.from!=='D-rear'&&e.to!=='D-rear');
  const c=createCore(d),planner=new c.RouteEngine(c.map),items=[c.productById.get('milk'),c.productById.get('tissues')],route=planner.plan(planner.decode({zoneId:'A',valid:true}),items);
  assert.deepEqual(route.unreachable,['tissues']);
  assert(eng.inspectRoute(c,route,'A',items.map(p=>({id:p.id,status:'remaining'})),{exact:true}).pass);
  const trip=new c.Trip({planner,now:()=>1000});trip.ingestPosition({zoneId:'A',observedAtMs:1000,valid:true},1000);trip.setQuantity('tissues',1);
  assert.equal(trip.start(),'noReachable');
});
test('software evidence keeps run IDs, input snapshot, results, failures and independent groups',()=>{
  const memory=new Map(),storage={getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v)};
  const logger=new eng.TrialLog({storage}),cases=eng.makeCases(core);
  logger.beginRun({dataset:core.dataset,environment:{target:'unit test fixture'},checks:['AC1 initial'],cases:{initial:cases.initial}});
  for(let i=0;i<20;i++)logger.result({check:'AC1 initial',caseId:cases.initial[i].id,pass:i<19,elapsedMs:i<19?10:2100});
  const done=logger.finish('completed','Synthetic unit-test fixture; not trial evidence');
  const summary=eng.summarize(done);assert.equal(summary[0].status,'pass');assert.equal(summary[1].status,'pending');assert.equal(summary[2].status,'pending');
  assert.equal(logger.softwareJSON().runs[0].results.filter(r=>!r.pass).length,1);
  assert.equal(logger.bleJSON().observations.length,0);assert(logger.softwareCSV().includes('trialResult'));
  assert.equal(new eng.TrialLog({storage}).data.runs[0].dataset.id,core.dataset.id);
});
test('physical BLE recorder retains out-of-speed and incorrect attempts without merging conditions (unit-test only)',()=>{
  const log=new eng.TrialLog();
  const config={device:'Synthetic test',os:'Fixture OS',scanner:'fixture',format:'fixture',interval:'fixture',power:'fixture',placement:'fixture',occupiedNotes:'fixture',zoneRule:'fixture',beaconIds:{A:'a',B:'b',C:'c',D:'d'}};
  const session=log.createBleSession(config,core.dataset);
  const invalid=log.recordBle(session.id,{condition:'clear',groundTruth:'A',predictedZone:'A',distanceM:2,elapsedS:1});assert(!invalid.included);
  for(const condition of ['clear','occupied'])for(const zone of ['A','B','C','D'])for(let i=0;i<5;i++)log.recordBle(session.id,{
    condition,groundTruth:zone,predictedZone:condition==='occupied'&&zone==='A'&&i<3?'UNKNOWN':zone,distanceM:1,elapsedS:1});
  const surplus=log.recordBle(session.id,{condition:'occupied',groundTruth:'A',predictedZone:'A',distanceM:1,elapsedS:1});assert(!surplus.included);
  const [clear,occupied]=log.bleSummary(session.id);assert.equal(clear.correct,20);assert.equal(clear.status,'pass');assert.equal(occupied.correct,17);assert.equal(occupied.status,'fail');assert.equal(log.softwareJSON().events.length,0);
});
test('separate physical receiver validates map, zone, validity and timestamps; accepts optional RSSI',()=>{
  const msg={mapId:core.map.id,zoneId:'B',observedAtMs:1000,valid:true,readings:[{identifier:'test-fixture',rssiDbm:-60}]};
  const res=eng.validateBleMessage(msg,1001,core.dataset);assert.equal(res.zoneId,'B');assert.equal(res.staleAtReceipt,false);
  assert.equal(eng.validateBleMessage(msg,6000,core.dataset).staleAtReceipt,true);
  for(const edit of [{mapId:'wrong'},{zoneId:'ENTRY'},{observedAtMs:1002},{zoneId:'A',valid:false},{readings:[{identifier:'x',rssiDbm:42}]}])assert.throws(()=>eng.validateBleMessage({...msg,...edit},1001,core.dataset));
});
test('CSV retains cells safely; build is self-contained with no accidental HTML closing tags in script',()=>{
  assert(eng.csv([{v:'=1+1'}],['v']).includes("'=1+1"));
  const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
  assert.equal((html.match(/<\/script>/gi)||[]).length,1);
  assert.equal((html.match(/<\/body>/gi)||[]).length,1);
  assert(!/<script[^>]*\ssrc\s*=/.test(html));assert(!/<link[^>]*rel="stylesheet"/.test(html));
  assert(html.includes('ClevartModel5'));assert(!html.includes('window.ClevartModel4='));
});
