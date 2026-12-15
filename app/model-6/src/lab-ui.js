function createClevartLabUI(ctx) {
  'use strict';
  const {el,root,eng,log,esc,text,saveFile}=ctx;
  const lab=el('lab');
  let selectedTab='tests',selectedRun=log.data.runs.at(-1)?.id??'',selectedBle=log.data.bleSessions.at(-1)?.id??'';
  let cancelled=false,currentLabel='',lastScanner=null,boundScanner=null,lastRefresh=0;
  let runSig='',bleSig='',datasetSig='',eventsSig='',runSelectSig='',bleSelectSig='';
  const timestamp=ms=>ms==null?'—':new Date(ms).toLocaleTimeString('en-GB',{hour12:false});
  const duration=ms=>Number.isFinite(ms)?ms.toFixed(1)+' ms':'—';
  const dist=m=>Number.isFinite(m)?m.toFixed(3)+' m':'—';
  const selectedRunRecord=()=>log.data.runs.find(r=>r.id===selectedRun);
  const selectedBleRecord=()=>log.data.bleSessions.find(s=>s.id===selectedBle);
  const JSONfile=(name,value)=>saveFile(name,JSON.stringify(value,null,2));
  function message(value,error=false){
    const box=el('lab-message');box.hidden=!value;box.dataset.error=String(error);text(box,value);
  }
  function activateTab(tab){
    selectedTab=tab;
    for(const btn of lab.querySelectorAll('[data-lab-action="tab"]'))btn.setAttribute('aria-pressed',String(btn.dataset.tab===tab));
    for(const panel of lab.querySelectorAll('[data-lab-panel]'))panel.hidden=panel.dataset.labPanel!==tab;
    message(null);refreshAll();
  }
  function card(title,value,status,detail){
    return '<div class="lab-metric"><div class="lab-metric-top"><h4>'+esc(title)+'</h4><span class="lab-result-badge" data-status="'+esc(status)+'">'+esc(status)+'</span></div><strong>'+esc(value)+'</strong><p>'+esc(detail)+'</p></div>';
  }
  function renderRuns(){
    const listKey=log.data.runs.map(r=>r.id+':'+r.status).join('|');
    if(listKey!==runSelectSig){
      runSelectSig=listKey;
      el('lab-run-select').innerHTML=log.data.runs.length?log.data.runs.slice().reverse().map(r=>'<option value="'+esc(r.id)+'">'+esc(new Date(r.startedAtMs).toLocaleString()+' · '+r.status+' · '+r.dataset.id)+'</option>').join(''):'<option value="">No saved runs</option>';
      el('lab-run-select').value=selectedRun;
    }
    const run=selectedRunRecord(),count=run?.results.length??0,total=run?Object.values(run.cases).reduce((n,c)=>n+c.length,0):80;
    el('lab-progress').max=Math.max(1,total);el('lab-progress').value=count;
    text(el('lab-progress-count'),count+' / '+total);
    text(el('lab-progress-label'),ctx.testing?currentLabel:run?run.status==='completed'?'Run completed':run.status[0].toUpperCase()+run.status.slice(1):'No run in progress');
    const sig=JSON.stringify([run?.id,run?.status,count,run?.finishedAtMs]);
    if(sig===runSig)return;runSig=sig;
    const names={'AC1 initial':'Initial route · AC1','AC1 revised':'Revised route · AC1','AC3 loss':'Position loss · AC3','AC4 quality':'Route quality · AC4'};
    const descriptions={'AC1 initial':'≥19 of 20 within 2 s','AC1 revised':'≥19 of 20 within 2 s','AC3 loss':'20 of 20 within 1 s; list retained + recovery','AC4 quality':'20 of 20, reachable coverage and ≤110% exact'};
    el('lab-metrics').innerHTML=eng.summarize(run).map(r=>card(names[r.check],r.passed+' / '+r.required,r.status,descriptions[r.check]+(r.count?' · '+r.count+' recorded':''))).join('');
    text(el('lab-run-info'),run?[
      'Run '+run.id,run.environment.target,
      [run.environment.device,run.environment.os].filter(Boolean).join(' / '),
      run.dataset.id+' / '+run.mapFingerprint,
      run.dataset.provenance==='illustrative'?'ILLUSTRATIVE DATA — not the Room 27 acceptance result':'Team-supplied map — verify provenance',
      run.message
    ].filter(Boolean).join(' · '):'No actual trials recorded yet. Select a test to measure this browser; Device D and the measured map are still required.');
    const rows=run?.results??[];
    el('lab-results').innerHTML=rows.length?'<table class="lab-table"><thead><tr><th>Case</th><th>Result</th><th>Measured</th><th>Detail</th></tr></thead><tbody>'+rows.map(r=>{
      const metric=r.check==='AC4 quality'?dist(r.computedMetres)+' / '+dist(r.referenceMetres):duration(r.elapsedMs);
      return '<tr><td><b>'+esc(r.caseId)+'</b><br>'+esc(r.check)+'</td><td><span class="lab-result-badge" data-status="'+(r.pass?'pass':'fail')+'">'+(r.pass?'PASS':'FAIL')+'</span></td><td>'+esc(metric)+'</td><td>'+esc(r.reason||r.action||'')+'</td></tr>';
    }).join('')+'</tbody></table>':'<p class="cv-muted">No trials recorded.</p>';
  }
  function renderEvents(){
    const rows=log.data.events;
    text(el('lab-log-count'),rows.length+' prototype events · latest 12 displayed');
    text(el('lab-storage'),log.storageStatus);
    const key=rows.length+'|'+rows.at(-1)?.eventId;
    if(key===eventsSig)return;eventsSig=key;
    el('lab-events').innerHTML=rows.slice(-12).reverse().map(r=>{
      let detail=[r.caseId,r.reason,r.source].filter(Boolean).join(' · ');
      if(r.elapsedMs!=null)detail+=' · '+duration(r.elapsedMs);
      if(r.message?.zoneId)detail+=' · '+r.message.zoneId;
      return '<div class="lab-event"><time>'+esc(timestamp(r.atMs))+'</time><div><b>'+esc(r.type)+'</b><br>'+esc(detail)+'</div></div>';
    }).join('')||'<p class="cv-muted">Events will appear after starting a trip or test.</p>';
  }
  function renderDataset(){
    const data=ctx.getCore().dataset,key=eng.fingerprint(data);
    if(key===datasetSig)return;datasetSig=key;
    const info=[
      ['Dataset',data.label],['Dataset ID',data.id],['Map ID',data.map.id],['Fingerprint',key],
      ['Provenance',data.provenance==='illustrative'?'Illustrative — not measured':'Team-supplied — operator verification required'],
      ['Graph',data.map.nodes.length+' nodes · '+data.map.edges.length+' walkable edges'],['Catalogue',data.products.length+' products'],
      ['Beacon placements',data.map.beacons.length+' of 4 recorded on map']
    ];
    el('lab-dataset-info').innerHTML=info.map(([k,v])=>'<dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd>').join('');
    text(el('bridge-sample'),'ClevartModel6.receiveBleObservation({\n  mapId: '+JSON.stringify(data.map.id)+',\n  zoneId: "A",\n  observedAtMs: Date.now(),\n  valid: true,\n  readings: [{identifier: "<actual beacon ID>", rssiDbm: -65}]\n});');
    const zone=el('lab-zone'),old=zone.value;
    zone.innerHTML=Object.keys(data.map.representatives).map(z=>'<option value="'+esc(z)+'">'+esc(data.map.zones[z].en)+'</option>').join('');
    zone.value=Object.hasOwn(data.map.representatives,old)?old:'ENTRY';
  }
  function renderBle(){
    const sessions=log.data.bleSessions;
    const key=sessions.map(s=>s.id).join('|');
    if(key!==bleSelectSig){
      bleSelectSig=key;
      el('ble-session-select').innerHTML=sessions.length?sessions.slice().reverse().map(s=>'<option value="'+esc(s.id)+'">'+esc(new Date(s.createdAtMs).toLocaleString()+' · '+s.config.device)+'</option>').join(''):'<option value="">No physical sessions</option>';
      el('ble-session-select').value=selectedBle;
    }
    const session=selectedBleRecord(),rows=session?log.data.bleObservations.filter(o=>o.sessionId===session.id):[];
    const mapMatch=session&&session.mapFingerprint===eng.fingerprint(ctx.getCore().dataset);
    text(el('ble-session-status'),session?'RECORDED':'NOT STARTED');
    text(el('ble-session-summary'),session?[
      session.config.device,session.config.os,session.config.format,session.config.interval,session.config.power,
      session.dataset.provenance==='illustrative'?'Illustrative map — confirm actual test layout':'Map '+session.dataset.id,
      !mapMatch?'Active dataset changed; select its matching map before recording.':''
    ].filter(Boolean).join(' · '):'Record the actual setup first. No measured observations entered.');
    const submit=el('ble-form').querySelector('button[type=submit]');
    submit.disabled=!session||!mapMatch||ctx.testing;
    if(lastScanner&&lastScanner.mapId===ctx.getCore().map.id){
      const age=Math.max(0,Date.now()-lastScanner.observedAtMs),fresh=age<5000&&!lastScanner.staleAtReceipt;
      text(el('ble-bridge'),(lastScanner.valid&&fresh?'Zone '+lastScanner.zoneId:'Unavailable / stale')+' · '+timestamp(lastScanner.observedAtMs)+' · '+lastScanner.readings.length+' RSSI readings'+(lastScanner.status?' · '+lastScanner.status:''));
      el('ble-use').disabled=false;
    }else{
      text(el('ble-bridge'),window.ClevartFiles?'Waiting for an estimate. Open the Android BLE scanner to start a trial scan.':'Waiting for an estimate. Use the Model 6 Android app or record an estimate from a real scanner.');
      el('ble-use').disabled=true;
    }
    const sig=JSON.stringify([selectedBle,rows.length,session?.mapFingerprint,mapMatch]);
    if(sig===bleSig)return;bleSig=sig;
    el('ble-metrics').innerHTML=log.bleSummary(selectedBle).map(r=>card(r.condition==='clear'?'Clear aisles':'Occupied aisles',r.correct+' / 20',r.status,'5 per zone · '+Object.entries(r.counts).map(([z,n])=>z+': '+n).join('  ')+' · '+r.excluded+' excluded/surplus')).join('');
    el('ble-rows').innerHTML=rows.length?'<table class="lab-table"><thead><tr><th>Condition</th><th>Truth → estimate</th><th>Speed</th><th>Decision</th></tr></thead><tbody>'+rows.map(o=>'<tr><td>'+esc(o.condition)+'</td><td>'+esc(o.groundTruth+' → '+o.predictedZone)+'</td><td>'+o.speedMps.toFixed(3)+' m/s</td><td>'+esc(o.included?(o.correct?'Correct':'Incorrect'):o.exclusionReason)+'</td></tr>').join('')+'</tbody></table>':'<p class="cv-muted">No measured BLE observations recorded.</p>';
  }
  function refresh(view=ctx.getView()){
    const at=performance.now();if(at-lastRefresh<200)return;lastRefresh=at;
    text(el('lab-source-detail'),ctx.getMode()==='auto-demo'?'Automatic walkthrough — illustrative exact motion':ctx.getMode()==='scripted'?'Scripted zone-only estimates, target 1 update/s':'External scripted test input; no real BLE routing');
    text(el('lab-feed-state'),ctx.getRunning()?'ACTIVE':ctx.getMode()==='scripted-bridge'?'EXTERNAL':'STOPPED');
    const latest=ctx.getLatest();
    text(el('lab-last-route'),duration(latest.route?.elapsedMs));text(el('lab-last-loss'),duration(latest.loss?.elapsedMs));
    text(el('lab-reason'),view.lastRouteReason??'—');
    const routePath=r=>r?r.stops.map(s=>s.nodeId).join(' → ')+(r.stops.length?' · ':'')+dist(r.metres):'—';
    text(el('lab-prev-route'),routePath(latest.route?.previousRoute));
    text(el('lab-new-route'),routePath(latest.route?.route));
    text(el('lab-route-zone'),latest.route?.startZone??'—');
    el('witness').hidden=!ctx.testing;text(el('witness-case'),currentLabel);
    for(const button of root.querySelectorAll('[data-lab-action]')){
      if(button.dataset.labAction==='cancel')button.disabled=!ctx.testing;
      else if(!['software-json','software-csv','ble-json','ble-csv','use-scanner'].includes(button.dataset.labAction))button.disabled=ctx.testing;
      if(button.dataset.labAction==='auto')button.setAttribute('aria-pressed',String(ctx.getMode()==='auto-demo'));
      if(button.dataset.labAction==='scripted')button.setAttribute('aria-pressed',String(ctx.getMode()==='scripted'));
    }
    el('lab-toggle').disabled=ctx.testing;
    for(const input of [el('lab-target'),el('lab-device'),el('lab-os'),el('lab-import'),el('lab-zone'),el('lab-run-select')])input.disabled=ctx.testing;
    if(selectedTab==='tests'){renderRuns();renderEvents();}
    else if(selectedTab==='ble')renderBle();
    else renderDataset();
  }
  function refreshAll(){lastRefresh=-Infinity;renderDataset();renderRuns();renderBle();renderEvents();refresh();}
  const Cancelled=class extends Error{};
  function checkCancelled(){if(cancelled)throw new Cancelled('Run cancelled by operator.');}
  async function sleep(ms){
    const end=performance.now()+ms;
    while(performance.now()<end){checkCancelled();await new Promise(resolve=>setTimeout(resolve,Math.min(50,Math.max(1,end-performance.now()))));}
    checkCancelled();
  }
  async function waitFor(get,maxMs){
    const deadline=performance.now()+maxMs;
    while(performance.now()<deadline){
      checkCancelled();
      const value=get();if(value)return value;
      await sleep(20);
    }
    checkCancelled();return get()??null;
  }
  async function measureRoute(response,timeout=3400){
    if(response.error||response.requestId==null)return null;
    return waitFor(()=>ctx.routeMeasurement(response.requestId),timeout);
  }
  const listState=view=>view.items.map(i=>({id:i.product.id,quantity:i.quantity,collected:i.collected,status:i.status}));
  function routeResult(check,c,measurement,expectedZone,{exact=false,action=c.action??'start',error=null,transition=true}={}){
    const record={check,caseId:c.id,action,expectedZone,elapsedMs:measurement?.elapsedMs??null,triggerAtMs:measurement?.triggerAtMs??null,
      displayedAtMs:measurement?.displayedAtMs??null,renderedAtMs:measurement?.renderedAtMs??null,renderElapsedMs:measurement?.renderElapsedMs??null,frameAtMs:measurement?.frameAtMs??null,requestId:measurement?.requestId??null};
    if(!measurement)return {...record,pass:false,reason:error??'Route was not displayed within observation window'};
    const audit=eng.inspectRoute(ctx.getCore(),measurement.route,expectedZone,measurement.list,{exact});
    const startCorrect=measurement.startZone===expectedZone;
    const timely=exact||measurement.elapsedMs<=2000;
    const pass=audit.pass&&timely&&startCorrect&&transition;
    return {...record,...audit,pass,startCorrect,transition,displayMethod:measurement.displayMethod,
      reason:pass?'':error??(!transition?'Requested state change did not occur':!timely?'Displayed route exceeded 2 s':!startCorrect?'Wrong starting zone':audit.reason)};
  }
  function testTransition(c,m){
    if(!m)return false;
    const item=m.list.find(e=>e.id===c.target);
    if(c.action==='add')return item?.status==='remaining';
    if(c.action==='remove')return !item;
    if(c.action==='collect')return item?.status==='collected';
    if(c.action==='skip')return item?.status==='skipped';
    if(c.action==='resume')return item?.status==='remaining';
    if(c.action==='departure')return m.startZone===c.departureTo&&m.reason==='departure';
    return true;
  }
  async function run(selection){
    if(ctx.testing)return;
    const target=el('lab-target').value,device=el('lab-device').value.trim(),os=el('lab-os').value.trim();
    if(target!=='development browser'&&(!device||!os)){message('Enter the actual Device D model and Android OS version.',true);return;}
    if(ctx.getView().items.length&&!window.confirm('Starting the acceptance runner replaces the customer demo list. Keep existing evidence and continue?'))return;
    cancelled=false;message(null);activateTab('tests');
    const environment={target,device,os,browser:navigator.userAgent,viewport:{width:window.innerWidth,height:window.innerHeight},timing:'visible DOM/canvas + first animation frame followed by a task; paint opportunity proxy, elapsed monotonic clock'};
    const all=eng.makeCases(ctx.getCore());
    const groups=selection==='all'?['initial','revised','loss','quality']:selection==='routes'?['initial','revised','quality']:['loss'];
    const cases=Object.fromEntries(groups.map(g=>[g,all[g]]));
    const checkNames={initial:'AC1 initial',revised:'AC1 revised',loss:'AC3 loss',quality:'AC4 quality'};
    const record=log.beginRun({dataset:ctx.getCore().dataset,environment,checks:groups.map(g=>checkNames[g]),cases});
    selectedRun=record.id;ctx.setEnvironment(environment);ctx.setTesting(true);ctx.enterLab();refreshAll();ctx.keepWitnessVisible();
    let status='completed',reason='All selected test cases executed. Results are for the recorded environment and map only.';
    try{
      for(const group of groups)for(const c of cases[group]){
        checkCancelled();
        currentLabel=checkNames[group]+' · '+c.id+(c.action?' · '+c.action:'');
        refreshAll();ctx.prepareTrial(c);await sleep(36);
        const check=checkNames[group];let row;
        if(group==='initial'||group==='quality'){
          ctx.setPhase('measurement');
          const response=ctx.performTrial('start'),m=await measureRoute(response);
          row=routeResult(check,c,m,c.zoneId,{exact:group==='quality',error:response.error});
        }else if(group==='revised'){
          ctx.setPhase('setup');
          const baseline=ctx.performTrial('start'),first=await measureRoute(baseline);
          let setupOkay=!!first;
          if(c.setup==='skip'&&setupOkay){
            const response=ctx.performTrial('skip',c.target);setupOkay=!!(await measureRoute(response));
          }
          if(!setupOkay)row={check,caseId:c.id,action:c.action,pass:false,reason:'Initial route or setup could not be displayed',elapsedMs:null};
          else{
            ctx.setPhase('measurement');
            const response=ctx.performTrial(c.action,c.action==='departure'?c.departureTo:c.target);
            const m=await measureRoute(response,c.action==='departure'?4800:3400);
            row=routeResult(check,c,m,c.action==='departure'?c.departureTo:c.zoneId,{error:response.error,transition:testTransition(c,m)});
          }
        }else{
          ctx.setPhase('setup');
          const baseline=ctx.performTrial('start'),first=await measureRoute(baseline);
          if(!first)row={check,caseId:c.id,action:c.action,pass:false,reason:'Baseline route did not display',elapsedMs:null};
          else{
            const listBefore=listState(ctx.getView());
            await sleep(35);ctx.setPhase('measurement');
            const trigger=ctx.loseForTrial(c.action);
            const paused=await waitFor(()=>ctx.lossMeasurement(trigger.lossId),c.action==='stopped'?6800:1600);
            const retained=!!paused&&JSON.stringify(paused.list)===JSON.stringify(listBefore);
            const timely=!!paused&&paused.elapsedMs<=1000;
            const expectedTrigger=c.action==='stopped'?trigger.lastValidAtMs+5000:paused?.triggerAtMs;
            const timingReason=paused?.reason===(c.action==='stopped'?'stale':'invalid')&&paused?.triggerAtMs===expectedTrigger;
            ctx.setPhase('recovery');await sleep(40);
            const recovery=ctx.recoverForTrial(c.recoverZone),recovered=await measureRoute(recovery);
            const recoveryOkay=!!recovered&&recovered.startZone===c.recoverZone&&recovered.reason==='recovered'&&JSON.stringify(recovered.list)===JSON.stringify(listBefore)
              &&eng.inspectRoute(ctx.getCore(),recovered.route,c.recoverZone,recovered.list).usable;
            const pass=timely&&retained&&timingReason&&!!paused?.warningVisible&&!!paused?.routeCleared&&recoveryOkay;
            row={check,caseId:c.id,action:c.action,pass,elapsedMs:paused?.elapsedMs??null,lastValidAtMs:trigger.lastValidAtMs,
              triggerAtMs:paused?.triggerAtMs??expectedTrigger??null,warningAtMs:paused?.warningAtMs??null,completedPauseAtMs:paused?.completedPauseAtMs??null,displayedAtMs:paused?.displayedAtMs??null,renderedAtMs:paused?.renderedAtMs??null,renderElapsedMs:paused?.renderElapsedMs??null,frameAtMs:paused?.frameAtMs??null,
              warningVisible:!!paused?.warningVisible,routeCleared:!!paused?.routeCleared,listRetained:retained,recovered:recoveryOkay,lossId:trigger.lossId,
              recoveryRequestId:recovered?.requestId??null,reason:pass?'':!paused?'No visible warning/pause within observation window':!timely?'Warning/pause exceeded 1 s':!retained?'List was not retained':!timingReason?'Wrong loss trigger':!recoveryOkay?'Fresh position did not recover the route':'Warning or cleared route not visible'};
          }
        }
        log.result(row);refreshAll();await sleep(22);
      }
    }catch(error){
      status=error instanceof Cancelled?'cancelled':'error';reason=error.message??String(error);
    }finally{
      log.finish(status,reason);ctx.setTesting(false);currentLabel='';refreshAll();
      message(status==='completed'?'Run completed. Review each check and export the evidence. These results do not establish physical BLE accuracy.':reason,status==='error');
    }
  }
  async function importDataset(file){
    if(!file)return;
    try{
      if(file.size>2_000_000)throw Error('Dataset JSON exceeds 2 MB.');
      const candidate=ctx.getCore().validateDataset(JSON.parse(await file.text()));
      if(ctx.testing)throw Error('Finish or cancel the current run first.');
      if(ctx.hasActiveWork()&&!window.confirm('Importing a new dataset clears the customer list, driver order and simulator. Trial evidence is retained. Continue?'))return;
      const result=ctx.installDataset(candidate);lastScanner=null;boundScanner=null;datasetSig='';bleSig='';refreshAll();
      message('Loaded '+result.dataset.label+'. '+(result.persisted?'Saved locally.':'Storage blocked; export the dataset before closing.')+' Validate the physical layout with the team.');
    }catch(error){message('Dataset not loaded: '+error.message,true);}
    finally{el('lab-import').value='';}
  }
  root.addEventListener('click',event=>{
    const button=event.target.closest('[data-lab-action]');if(!button||button.disabled)return;
    const action=button.dataset.labAction;
    if(action==='cancel'){cancelled=true;message('Cancelling after the current step…');return;}
    if(ctx.testing&&!['software-json','software-csv','ble-json','ble-csv'].includes(action))return;
    try{
      switch(action){
        case 'tab':activateTab(button.dataset.tab);break;
        case 'auto':ctx.setMode('auto-demo');message('Auto walkthrough is illustrative, not a localization measurement.');break;
        case 'scripted':ctx.setMode('scripted',el('lab-zone').value);message('Scripted 1 Hz source selected. Use Shop to prepare your list.');break;
        case 'set-zone':ctx.setZone(el('lab-zone').value);message('Next scripted observation will use '+el('lab-zone').value+'.');break;
        case 'stop':ctx.stop();message('Position updates stopped. The last valid update will expire after 5 s.');break;
        case 'invalid':ctx.invalidate();message('An invalid-position notification was injected.');break;
        case 'recover':ctx.recover();message('Position feed reconnected.');break;
        case 'run-all':void run('all');break;
        case 'run-routes':void run('routes');break;
        case 'run-loss':void run('loss');break;
        case 'software-json':log.flush();JSONfile('Clevart_M6_software_evidence.json',log.softwareJSON());break;
        case 'software-csv':log.flush();saveFile('Clevart_M6_software_events.csv',log.softwareCSV(),'text/csv;charset=utf-8');break;
        case 'ble-json':log.flush();JSONfile('Clevart_M6_physical_BLE.json',log.bleJSON());break;
        case 'ble-csv':log.flush();saveFile('Clevart_M6_physical_BLE.csv',log.bleCSV(),'text/csv;charset=utf-8');break;
        case 'data-export':JSONfile('Clevart_M6_'+ctx.getCore().dataset.id+'.json',ctx.getCore().dataset);break;
        case 'data-template':JSONfile('Clevart_M6_dataset_template.json',ctx.getCore().defaultDataset);break;
        case 'data-reset':
          if(ctx.hasActiveWork()&&!window.confirm('Restore the illustrative map and clear the customer list, driver order and simulator? Evidence is retained.'))break;
          ctx.installDataset(ctx.getCore().defaultDataset);lastScanner=null;boundScanner=null;datasetSig='';bleSig='';
          message('Illustrative map restored.');break;
        case 'use-scanner':
          if(lastScanner){
            const fresh=lastScanner.valid&&!lastScanner.staleAtReceipt&&Date.now()-lastScanner.observedAtMs<5000;
            el('ble-form').elements.predictedZone.value=fresh?lastScanner.zoneId:'UNKNOWN';
            boundScanner={...lastScanner,selectedAtMs:Date.now(),selectedAs:fresh?lastScanner.zoneId:'UNKNOWN'};
            message('Bridge estimate selected. Record the corresponding physical ground truth and measured movement.');
          }break;
      }
      refreshAll();
    }catch(error){message(error.message,true);}
  });
  el('lab-run-select').addEventListener('change',()=>{selectedRun=el('lab-run-select').value;runSig='';refreshAll();});
  el('ble-session-select').addEventListener('change',()=>{selectedBle=el('ble-session-select').value;bleSig='';boundScanner=null;refreshAll();});
  el('lab-import').addEventListener('change',()=>void importDataset(el('lab-import').files?.[0]));
  el('ble-form').elements.predictedZone.addEventListener('change',()=>{boundScanner=null;});
  el('ble-config').addEventListener('submit',event=>{
    event.preventDefault();if(ctx.testing)return;
    try{
      const f=Object.fromEntries(new FormData(event.currentTarget)),config={...f,beaconIds:Object.fromEntries(eng.ZONES.map(z=>[z,f['id'+z]]))};
      for(const z of eng.ZONES)delete config['id'+z];
      const session=log.createBleSession(config,ctx.getCore().dataset);selectedBle=session.id;boundScanner=null;
      message('Physical session recorded. No accuracy claim until all observations are collected and checked.');bleSig='';refreshAll();
    }catch(error){message(error.message,true);}
  });
  el('ble-form').addEventListener('submit',event=>{
    event.preventDefault();if(ctx.testing)return;
    try{
      const session=selectedBleRecord();
      if(!session||session.mapFingerprint!==eng.fingerprint(ctx.getCore().dataset))throw Error('Select a physical session with the matching active dataset.');
      const input=Object.fromEntries(new FormData(event.currentTarget));
      if(boundScanner&&input.predictedZone===boundScanner.selectedAs)input.scannerObservation=boundScanner;
      const row=log.recordBle(session.id,input);
      message(row.included?(row.correct?'Observation recorded: correct estimate.':'Observation recorded: incorrect estimate retained.'):'Observation retained but excluded: '+row.exclusionReason);
      el('ble-form').elements.predictedZone.value='';el('ble-form').elements.distanceM.value='';el('ble-form').elements.elapsedS.value='';el('ble-form').elements.notes.value='';
      boundScanner=null;bleSig='';refreshAll();
    }catch(error){message(error.message,true);}
  });
  function receiveBleObservation(messageData){
    const parsed=eng.validateBleMessage(messageData,Date.now(),ctx.getCore().dataset);
    if(lastScanner&&lastScanner.mapId===parsed.mapId&&parsed.observedAtMs<=lastScanner.observedAtMs)return {accepted:false,reason:'Duplicate or out-of-order capture',routeUsed:false};
    lastScanner=parsed;
    if(selectedTab==='ble')renderBle();
    return {accepted:true,routeUsed:false,valid:parsed.valid&&!parsed.staleAtReceipt};
  }
  refreshAll();
  return {refresh,refreshAll,message,receiveBleObservation};
}
