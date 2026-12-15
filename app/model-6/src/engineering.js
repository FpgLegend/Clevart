function createClevartEngineering() {
  'use strict';
  const APP_VERSION='6.0.0';
  const PROTOCOL='Option C / B7 (29 Nov 2026)';
  const ZONES=['A','B','C','D'];
  const CONDITIONS=['clear','occupied'];
  const copy=value=>JSON.parse(JSON.stringify(value));
  const now=()=>Date.now();
  const id=prefix=>prefix+'-'+now().toString(36)+'-'+Math.random().toString(36).slice(2,9);
  function fingerprint(value){
    // A reproducible, non-cryptographic change identifier, not an integrity signature.
    let h=2166136261;
    for(const ch of JSON.stringify(value)){h^=ch.charCodeAt(0);h=Math.imul(h,16777619);}
    return (h>>>0).toString(16).padStart(8,'0');
  }
  function csv(rows,headers){
    const cell=value=>{
      if(value===null||value===undefined)return '""';
      let t=typeof value==='object'?JSON.stringify(value):String(value);
      if(typeof value==='string'&&/^[\s]*[=+\-@\t\r]/.test(t))t="'"+t;
      return '"'+t.replace(/"/g,'""')+'"';
    };
    return '\uFEFF'+[headers.map(cell).join(','),...rows.map(r=>headers.map(h=>cell(r[h])).join(','))].join('\r\n')+'\r\n';
  }
  class TrialLog {
    constructor({storage=null,key='clevart-m6-evidence-v1'}={}){
      this.storage=storage;this.key=key;this.storageStatus='Memory only';this.activeRun=null;this.context={source:'auto-demo',datasetId:null,mapFingerprint:null,environment:{target:'development browser',device:'',os:''}};
      this.data={schemaVersion:1,appVersion:APP_VERSION,protocol:PROTOCOL,runs:[],events:[],bleSessions:[],bleObservations:[]};
      try{
        const raw=storage?.getItem(key);
        if(raw){
          const loaded=JSON.parse(raw);
          if(loaded.schemaVersion===1&&['runs','events','bleSessions','bleObservations'].every(k=>Array.isArray(loaded[k]))){this.data=loaded;for(const run of this.data.runs)if(run.status==='running'){run.status='interrupted';run.finishedAtMs=now();}}
        }
        if(storage)this.storageStatus='Saved on this device';
      }catch{this.storageStatus='Storage unavailable; export before closing';}
      this.timer=null;
    }
    setContext({dataset,source,environment}={}){
      if(dataset){this.context.datasetId=dataset.id;this.context.mapFingerprint=fingerprint(dataset);}
      if(source)this.context.source=source;
      if(environment)this.context.environment=copy(environment);
    }
    scheduleSave(){
      if(this.timer!==null)return;
      this.timer=setTimeout(()=>{this.timer=null;this.flush();},600);
    }
    flush(){
      if(this.timer!==null){clearTimeout(this.timer);this.timer=null;}
      if(!this.storage)return;
      try{this.storage.setItem(this.key,JSON.stringify(this.data));this.storageStatus='Saved on this device';}
      catch{this.storageStatus='Storage full or blocked; export now';}
    }
    record(event,{phase='manual',caseId=null,runId=this.activeRun?.id??null}={}){
      const record={eventId:id('event'),runId,caseId,phase,...this.context,...copy(event)};
      this.data.events.push(record);this.scheduleSave();return record;
    }
    beginRun({dataset,environment,checks,cases}){
      if(this.activeRun)throw Error('A software run is already active.');
      const run={id:id('software'),kind:'scripted-software',appVersion:APP_VERSION,protocol:PROTOCOL,
        startedAtMs:now(),status:'running',environment:copy(environment),dataset:copy(dataset),mapFingerprint:fingerprint(dataset),checks:[...checks],cases:copy(cases),results:[]};
      this.data.runs.push(run);this.activeRun=run;this.setContext({dataset,source:'scripted',environment});
      this.record({type:'runStarted',atMs:run.startedAtMs,checks,caseCount:Object.values(cases).reduce((n,a)=>n+a.length,0)},{phase:'setup'});
      this.flush();return run;
    }
    result(result){
      if(!this.activeRun)throw Error('No active software run.');
      const row={...copy(result),atMs:now()};
      this.activeRun.results.push(row);
      this.record({type:'trialResult',...row},{caseId:row.caseId,phase:'result'});this.scheduleSave();return row;
    }
    finish(status,message=''){
      const run=this.activeRun;if(!run)return null;
      run.status=status;run.finishedAtMs=now();run.message=message;
      this.record({type:'runFinished',status,atMs:run.finishedAtMs,message},{phase:'result'});
      this.activeRun=null;this.flush();return run;
    }
    createBleSession(config,dataset){
      const required=['device','os','scanner','format','interval','power','placement','occupiedNotes','zoneRule'];
      if(required.some(k=>!String(config[k]??'').trim())||!ZONES.every(z=>String(config.beaconIds?.[z]??'').trim()))
        throw Error('Complete all device, beacon, placement and zone-rule fields first.');
      const ids=ZONES.map(z=>String(config.beaconIds[z]).trim());
      if(new Set(ids).size!==4)throw Error('The four beacon identifiers must be distinct.');
      const session={id:id('ble'),kind:'physical-operator-recorded',createdAtMs:now(),config:copy(config),datasetId:dataset.id,mapFingerprint:fingerprint(dataset),dataset:copy(dataset),protocol:PROTOCOL};
      this.data.bleSessions.push(session);this.flush();return session;
    }
    recordBle(sessionId,input){
      const session=this.data.bleSessions.find(s=>s.id===sessionId);
      if(!session)throw Error('Start a physical trial session and document the actual setup.');
      if(!CONDITIONS.includes(input.condition)||!ZONES.includes(input.groundTruth)||![...ZONES,'UNKNOWN'].includes(input.predictedZone))
        throw Error('Select ground truth, estimated zone (or unavailable) and condition.');
      if(input.scannerObservation&&this.data.bleObservations.some(o=>o.sessionId===sessionId&&o.scannerObservation?.observedAtMs===input.scannerObservation.observedAtMs))
        throw Error('That scanner capture is already recorded in this physical session.');
      const scanner=input.scannerObservation;
      if(scanner?.readings?.length){
        const intended=Object.values(session.config.beaconIds).map(id=>String(id).trim().toLowerCase());
        const observed=scanner.readings.map(reading=>reading.identifier.toLowerCase());
        if(observed.some(id=>!intended.includes(id))||scanner.selectedAs!=='UNKNOWN'&&!observed.includes(String(session.config.beaconIds[input.predictedZone]).trim().toLowerCase())){
          throw Error('Scanner identifiers do not match this physical session. Check the four saved rules.');
        }
      }
      const distanceM=Number(input.distanceM),elapsedS=Number(input.elapsedS);
      if(!Number.isFinite(distanceM)||distanceM<=0||!Number.isFinite(elapsedS)||elapsedS<=0)
        throw Error('Enter a positive measured segment distance and elapsed time.');
      const speedMps=distanceM/elapsedS,validSpeed=speedMps>=.8-1e-9&&speedMps<=1.2+1e-9;
      const eligible=this.data.bleObservations.filter(o=>o.sessionId===sessionId&&o.condition===input.condition&&o.groundTruth===input.groundTruth&&o.included).length;
      const included=validSpeed&&eligible<5,correct=input.groundTruth===input.predictedZone;
      const row={id:id('observation'),sessionId,atMs:now(),source:input.scannerObservation?'scanner-bridge/operator-recorded':'operator-entered',
        condition:input.condition,groundTruth:input.groundTruth,predictedZone:input.predictedZone,distanceM,elapsedS,speedMps,validSpeed,included,correct,
        exclusionReason:!validSpeed?'Speed outside 0.8–1.2 m/s':!included?'Surplus: first five eligible observations already retained for this zone/condition':null,
        scannerObservation:input.scannerObservation?copy(input.scannerObservation):null,notes:String(input.notes??'').slice(0,2000)};
      this.data.bleObservations.push(row);this.flush();return row;
    }
    bleSummary(sessionId){
      const rows=this.data.bleObservations.filter(o=>o.sessionId===sessionId);
      return CONDITIONS.map(condition=>{
        const accepted=rows.filter(r=>r.condition===condition&&r.included);
        const counts=Object.fromEntries(ZONES.map(z=>[z,accepted.filter(r=>r.groundTruth===z).length]));
        const correct=accepted.filter(r=>r.correct).length;
        const complete=ZONES.every(z=>counts[z]===5);
        return {condition,counts,valid:accepted.length,correct,excluded:rows.filter(r=>r.condition===condition&&!r.included).length,status:!complete?'pending':correct>=18?'pass':'fail'};
      });
    }
    softwareJSON(){
      return {schemaVersion:1,appVersion:APP_VERSION,protocol:PROTOCOL,kind:'scripted-software-evidence',exportedAtMs:now(),runs:copy(this.data.runs),events:copy(this.data.events)};
    }
    softwareCSV(){
      const rows=this.data.events.map(e=>({
        timestamp:new Date(e.atMs??now()).toISOString(),runId:e.runId,caseId:e.caseId,phase:e.phase,type:e.type,source:e.source,datasetId:e.datasetId,
        requestId:e.requestId,lossId:e.lossId,check:e.check,status:e.status??(e.pass===true?'pass':e.pass===false?'fail':null),
        elapsedMs:e.elapsedMs,triggerAtMs:e.triggerAtMs,displayedAtMs:e.displayedAtMs,lastValidAtMs:e.lastValidAtMs,computedMetres:e.computedMetres,referenceMetres:e.referenceMetres,
        detail:e}));
      return csv(rows,['timestamp','runId','caseId','phase','type','source','datasetId','requestId','lossId','check','status','elapsedMs','triggerAtMs','displayedAtMs','lastValidAtMs','computedMetres','referenceMetres','detail']);
    }
    bleJSON(){return {schemaVersion:1,appVersion:APP_VERSION,protocol:PROTOCOL,kind:'physical-operator-recorded-evidence',exportedAtMs:now(),sessions:copy(this.data.bleSessions),observations:copy(this.data.bleObservations),note:'No simulated observations. Operator-recorded data; configuration and real-world provenance must be checked by the team.'};}
    bleCSV(){return csv(this.data.bleObservations,['id','sessionId','atMs','source','condition','groundTruth','predictedZone','distanceM','elapsedS','speedMps','validSpeed','included','correct','exclusionReason','scannerObservation','notes']);}
  }

  function makeCases(core){
    const ids=core.products.map(p=>p.id);
    const loc=['ENTRY','A','B','C','D'],initial=[],revised=[],loss=[];
    let i=0;
    for(const [size,count] of [[1,7],[5,7],[15,6]])for(let j=0;j<count;j++){
      const list=Array.from({length:size},(_,k)=>ids[(i*7+k*3)%ids.length]);
      initial.push({id:'I'+String(++i).padStart(2,'0'),zoneId:loc[(i-1)%loc.length],list,size});
    }
    const actionCounts=[['add',4],['remove',3],['collect',3],['skip',3],['resume',3],['departure',4]];
    i=0;
    for(const [action,count] of actionCounts)for(let j=0;j<count;j++){
      const zoneId=ZONES[i%4],own=core.products.find(p=>p.zoneId===zoneId).id,other=core.products.find(p=>p.zoneId!==zoneId).id;
      let list=[own,other,ids.find(p=>p!==own&&p!==other)],target=own,departureTo=null;
      if(action==='add')target=ids.find(p=>!list.includes(p));
      if(action==='departure'){list=[own];departureTo=ZONES[(ZONES.indexOf(zoneId)+2)%4];}
      revised.push({id:'R'+String(++i).padStart(2,'0'),zoneId,list,action,target,departureTo,setup:action==='resume'?'skip':null});
    }
    for(let j=0;j<20;j++){
      const zoneId=ZONES[j%4],recoverZone=ZONES[(j+1)%4];
      loss.push({id:'L'+String(j+1).padStart(2,'0'),zoneId,recoverZone,list:[ids[(j*3)%20],ids[(j*3+7)%20]],action:j<10?'invalid':'stopped'});
    }
    const quality=initial.map(c=>({...copy(c),id:'Q'+c.id.slice(1),sourceCase:c.id}));
    return {initial,revised,loss,quality};
  }

  // Independent exact reference: all-pairs Floyd–Warshall metric closure plus
  // bottom-up subset DP. Does not call RouteEngine or reuse its caches/paths.
  function independentReference(map,products,startNodeId,remainingIds,{exact=true}={}){
    const ids=map.nodes.map(n=>n.id),index=new Map(ids.map((v,i)=>[v,i])),n=ids.length;
    const distances=new Float64Array(n*n).fill(Infinity),pById=new Map(products.map(p=>[p.id,p]));
    for(let i=0;i<n;i++)distances[i*n+i]=0;
    for(const e of map.edges){
      const a=index.get(e.from),b=index.get(e.to);
      distances[a*n+b]=Math.min(distances[a*n+b],e.metres);distances[b*n+a]=distances[a*n+b];
    }
    for(let k=0;k<n;k++)for(let a=0;a<n;a++){
      const via=distances[a*n+k];if(!Number.isFinite(via))continue;
      for(let b=0;b<n;b++){const d=via+distances[k*n+b];if(d<distances[a*n+b])distances[a*n+b]=d;}
    }
    const start=index.get(startNodeId);
    if(start===undefined)throw Error('Unknown route start.');
    const reachable=[],unreachable=[],destinationSet=new Set();
    for(const id of remainingIds){
      const p=pById.get(id);
      if(!p||!Number.isFinite(distances[start*n+index.get(p.nodeId)])){unreachable.push(id);continue;}
      reachable.push(id);destinationSet.add(index.get(p.nodeId));
    }
    const dest=[...destinationSet],m=dest.length;
    let referenceMetres=null;
    if(exact){
      if(!m)referenceMetres=0;
      else{
        const count=1<<m,dp=new Float64Array(count*m).fill(Infinity);
        for(let j=0;j<m;j++)dp[(1<<j)*m+j]=distances[start*n+dest[j]];
        for(let mask=1;mask<count;mask++)for(let last=0;last<m;last++){
          if(!(mask&(1<<last)))continue;
          const best=dp[mask*m+last];if(!Number.isFinite(best))continue;
          for(let next=0;next<m;next++)if(!(mask&(1<<next))){
            const key=(mask|(1<<next))*m+next,d=best+distances[dest[last]*n+dest[next]];
            if(d<dp[key])dp[key]=d;
          }
        }
        referenceMetres=Infinity;
        for(let j=0;j<m;j++)referenceMetres=Math.min(referenceMetres,dp[(count-1)*m+j]);
      }
    }
    return {referenceMetres,reachable,unreachable};
  }
  function inspectRoute(core,route,zoneId,list,{exact=false}={}){
    const origin=core.map.representatives[zoneId];
    const remaining=list.filter(e=>e.status==='remaining').map(e=>e.id);
    if(!origin||!route)return {usable:false,pass:false,reason:'No displayed route',computedMetres:null,referenceMetres:null};
    const ref=independentReference(core.map,core.products,origin,remaining,{exact});
    const expected=new Set(ref.reachable),missing=new Set(ref.unreachable),found=route.stops.flatMap(s=>s.productIds);
    const pById=core.productById;
    const coverage=found.length===expected.size&&new Set(found).size===expected.size&&found.every(p=>expected.has(p));
    const unreachableCorrect=route.unreachable.length===missing.size&&new Set(route.unreachable).size===missing.size&&route.unreachable.every(p=>missing.has(p));
    const edges=new Map(core.map.edges.map(e=>[[e.from,e.to].sort().join('|'),e.metres]));
    let distance=0,walkable=route.origin.nodeId===origin&&route.points[0]?.nodeId===origin;
    const nodeSet=new Set(route.points.map(p=>p.nodeId));
    for(let j=1;j<route.points.length;j++){
      const from=route.points[j-1].nodeId,to=route.points[j].nodeId;
      if(from===to)continue;
      const d=edges.get([from,to].sort().join('|'));
      if(d===undefined){walkable=false;break;}distance+=d;
    }
    for(const s of route.stops)if(!nodeSet.has(s.nodeId)||!s.productIds.every(id=>pById.get(id)?.nodeId===s.nodeId))walkable=false;
    walkable=walkable&&Math.abs(distance-route.metres)<1e-6;
    const usable=coverage&&unreachableCorrect&&walkable;
    const excessOk=!exact||route.metres<=ref.referenceMetres*1.1+1e-6;
    return {usable,pass:usable&&excessOk,coverage,walkable,unreachableCorrect,reachable:ref.reachable,unreachable:ref.unreachable,computedMetres:route.metres,
      referenceMetres:ref.referenceMetres,ratio:exact?(ref.referenceMetres>0?route.metres/ref.referenceMetres:route.metres===0?1:null):null,
      reason:usable&&excessOk?'':'Route coverage, origin, walkability or length check failed'};
  }
  function summarize(run){
    const rows=run?.results??[];
    return [
      {check:'AC1 initial',required:20,minPass:19,count:rows.filter(r=>r.check==='AC1 initial').length,passed:rows.filter(r=>r.check==='AC1 initial'&&r.pass).length},
      {check:'AC1 revised',required:20,minPass:19,count:rows.filter(r=>r.check==='AC1 revised').length,passed:rows.filter(r=>r.check==='AC1 revised'&&r.pass).length},
      {check:'AC3 loss',required:20,minPass:20,count:rows.filter(r=>r.check==='AC3 loss').length,passed:rows.filter(r=>r.check==='AC3 loss'&&r.pass).length},
      {check:'AC4 quality',required:20,minPass:20,count:rows.filter(r=>r.check==='AC4 quality').length,passed:rows.filter(r=>r.check==='AC4 quality'&&r.pass).length}
    ].map(r=>({...r,status:r.count!==r.required?'pending':r.passed>=r.minPass?'pass':'fail'}));
  }

  // Bridge parser for the separate physical BLE study. Never calls Trip or RouteEngine.
  function validateBleMessage(message,at,dataset){
    if(!message||Object.getPrototypeOf(message)!==Object.prototype)throw Error('Expected a BLE observation object.');
    if(message.mapId!==dataset.map.id)throw Error('BLE observation mapId does not match the loaded map.');
    if(!Number.isSafeInteger(message.observedAtMs)||message.observedAtMs<0||message.observedAtMs>at)throw Error('Invalid capture timestamp.');
    if(typeof message.valid!=='boolean')throw Error('valid must be true or false.');
    if(message.valid&&!ZONES.includes(message.zoneId))throw Error('Expected an aisle A–D for a valid estimate.');
    if(!message.valid&&message.zoneId!==null)throw Error('Use zoneId: null for unavailable positions.');
    const readings=Array.isArray(message.readings)?message.readings.slice(0,12).map(r=>{
      if(typeof r?.identifier!=='string'||r.identifier.length>128||!Number.isFinite(r.rssiDbm)||r.rssiDbm>0||r.rssiDbm< -130)throw Error('Invalid optional RSSI reading.');
      return {identifier:r.identifier,rssiDbm:r.rssiDbm};
    }):[];
    const status=typeof message.status==='string'?message.status.slice(0,120):'';
    return {mapId:message.mapId,zoneId:message.zoneId,observedAtMs:message.observedAtMs,valid:message.valid,readings,status,receivedAtMs:at,staleAtReceipt:at-message.observedAtMs>=5000};
  }
  return {APP_VERSION,PROTOCOL,ZONES,CONDITIONS,TrialLog,makeCases,independentReference,inspectRoute,summarize,validateBleMessage,fingerprint,csv};
}
