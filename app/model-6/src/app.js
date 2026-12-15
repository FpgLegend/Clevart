function mountGuidanceUI(coreFactory,labelData,artworkFactory,mapViewFactory,engineeringFactory,labUIFactory,orderFactory,workspacesFactory) {
  'use strict';
  const root=document.getElementById('clevart-model5');
  if(!root)return;
  const originalMarkup=root.outerHTML,originalScript=document.currentScript?.textContent??'',originalCSS=document.getElementById('clevart-style')?.textContent??'';
  const el=name=>root.querySelector('#cv5-'+name);
  const canvas=el('map'),searchInput=el('search'),catalogue=el('products'),list=el('list'),dialog=el('dialog');
  const eng=engineeringFactory(),orders=orderFactory(),DATA_KEY='clevart-m6-dataset-v1';
  let storage=null;try{storage=window.localStorage;}catch{}
  const log=new eng.TrialLog({storage});
  let core=coreFactory(),map=core.map,products=core.products,productById=core.productById,sections=core.sections;
  let datasetNotice=null;
  try{
    const saved=storage?.getItem(DATA_KEY)??storage?.getItem('clevart-m5-dataset-v1');
    if(saved)core=coreFactory(JSON.parse(saved));
  }catch{datasetNotice='Saved dataset could not be loaded. Restored the illustrative layout.';}
  ({map,products,productById,sections}=core);
  let planner,trip,source,scripted,mapView,byNode,pictures;
  const drafts=new Map();
  let language='en',filter='all',notice=null,inspected=null,mode='auto-demo',workspace='shop';
  let category='all',preferences={diet:'any',avoid:[]};
  let sessions,sessionName='shop',returnFromLab='shop';
  let driverOrder=null,driverNotice=null,simScenario=null;
  let activePanel='shop',mapMode='3d',lab=null,caseId=null,phase='manual',testing=false;
  const routePending=new Map(),lossPending=new Map(),routeMeasurements=new Map(),lossMeasurements=new Map();
  let lastRouteMeasurement=null,lastLossMeasurement=null,lastAutoSample=-Infinity;
  const mono=()=>performance.now();
  function eventContext(){return {caseId,phase};}
  function track(e){
    e={...e,workspace};
    const at=Date.now();
    const ctx=eventContext();
    if(e.type==='routeRequested'){
      // Trigger is captured before route planning. Use a monotonic clock for elapsed time.
      const triggerMono=mono()-Math.max(0,at-e.triggerAtMs);
      for(const [id,old] of routePending){
        log.record({type:'routeSuperseded',atMs:at,requestId:id,reason:'Replaced before display'},old.ctx);
      }
      routePending.clear();
      routePending.set(e.requestId,{event:e,triggerMono,ctx,scheduled:false});
    }
    if(e.type==='routeComputed'){
      const pending=routePending.get(e.requestId);
      if(pending)pending.computed=e;
    }
    if(e.type==='positionUnavailable'){
      for(const [id,old] of routePending)log.record({type:'routeNotShown',atMs:at,requestId:id,reason:'Position unavailable'},old.ctx);
      routePending.clear();
      if(e.started)lossPending.set(e.lossId,{event:e,triggerMono:mono()-Math.max(0,at-e.triggerAtMs),ctx,scheduled:false});
    }
    log.record(e,ctx);
  }
  function resetMeasurements(){
    routePending.clear();lossPending.clear();routeMeasurements.clear();lossMeasurements.clear();
    lastRouteMeasurement=null;lastLossMeasurement=null;lastAutoSample=-Infinity;
  }
  function makeSession(name){
    const trip=new core.Trip({planner,onEvent:track,sharedDevice:name==='shop'});
    return {trip,source:new core.AutomaticPositionSource(trip,{speed:2.4}),
      scripted:new core.ScriptedPositionSource(trip,{onObservation:(message,accepted,at)=>log.record({type:'positionObservation',atMs:at,message,accepted,workspace},eventContext())}),
      mode:'auto-demo',resumeFeed:true};
  }
  function feedRunning(){return mode==='auto-demo'?source.running:mode==='scripted'?scripted.running:false;}
  function useSession(name,at){
    if(name===sessionName)return;
    Object.assign(sessions.get(sessionName),{mode,resumeFeed:feedRunning()});
    source.stop();scripted.stop();
    sessionName=name;
    const session=sessions.get(name);
    ({trip,source,scripted,mode}=session);
    resetMeasurements();
    log.setContext({source:mode});
    if(trip.tick(at))clearUI('expired');
    if(session.resumeFeed&&mode==='auto-demo')source.start(at);
    if(session.resumeFeed&&mode==='scripted')scripted.start(at);
  }
  function configureCore(next){
    core=next;({map,products,productById,sections}=core);
    planner=new core.RouteEngine(map);
    sessions=new Map(['shop','driver','simulator'].map(name=>[name,makeSession(name)]));
    sessionName='shop';
    ({trip,source,scripted,mode}=sessions.get(sessionName));
    mapView=mapViewFactory(canvas,{map,products,planner});
    byNode=new Map(products.map(p=>[p.nodeId,p]));pictures=new Map(products.map(p=>[p.id,artworkFactory(p)]));
    resetMeasurements();
    log.setContext({dataset:core.dataset,source:mode});
  }
  const cache={catalogue:null,list:null,filters:null,next:null,stops:null,inspection:null};
  const locales={en:'en-KW',ar:'ar-KW'},formats={};
  for(const [lang,locale] of Object.entries(locales))formats[lang]={
    currency:new Intl.NumberFormat(locale,{style:'currency',currency:'KWD',minimumFractionDigits:3,maximumFractionDigits:3}),
    integer:new Intl.NumberFormat(locale,{maximumFractionDigits:0}),distance:new Intl.NumberFormat(locale,{minimumFractionDigits:1,maximumFractionDigits:1}),time:new Intl.DateTimeFormat(locale,{hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false})};
  const copy=()=>labelData[language];
  const money=fils=>formats[language].currency.format(fils/1000);
  const number=n=>formats[language].integer.format(n);
  const metres=n=>Number.isFinite(n)?formats[language].distance.format(Math.max(0,n))+' '+(language==='ar'?'م':'m'):'—';
  const zoneName=id=>map.zones[id]?.[language]??'—';
  const shelfText=product=>zoneName(product.zoneId)+' · '+copy().shelf+' '+product.shelf;
  const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function text(target,value){value=String(value??'');if(target.textContent!==value)target.textContent=value;}
  function replace(container,html){
    const focused=document.activeElement;
    const action=container.contains(focused)?focused?.dataset?.action:null;
    const product=action?focused.dataset.product:null;
    const category=action?focused.dataset.category:null;
    const scroll=container.scrollTop;
    container.innerHTML=html;container.scrollTop=scroll;
    if(action){
      const replacement=[...container.querySelectorAll('button[data-action]')].find(b=>b.dataset.action===action&&b.dataset.product===product&&b.dataset.category===category);
      if(replacement&&!replacement.disabled)replacement.focus({preventScroll:true});
    }
  }
  function picture(product,className){return '<img class="'+className+'" src="'+esc(pictures.get(product.id))+'" alt="'+esc(product.name[language])+'" draggable="false">';}
  function stepper(product,quantity,min=1){
    const t=copy(),id=esc(product.id),name=esc(product.name[language]);
    return '<div class="cv-stepper" role="group" aria-label="'+esc(t.quantity)+' · '+name+'">'+
      '<button type="button" data-action="minus" data-product="'+id+'" aria-label="'+esc(t.decrease)+' · '+name+'"'+(quantity<=min?' disabled':'')+'>−</button>'+
      '<output>'+number(quantity)+'</output>'+
      '<button type="button" data-action="plus" data-product="'+id+'" aria-label="'+esc(t.increase)+' · '+name+'"'+(quantity>=core.MAX_QUANTITY?' disabled':'')+'>+</button></div>';
  }
  function productButton(product,action,label,style='cv-secondary',extra=''){
    return '<button type="button" class="cv-button '+style+'" data-action="'+action+'" data-product="'+esc(product.id)+'" aria-label="'+esc(label)+' · '+esc(product.name[language])+'" '+extra+'>'+esc(label)+'</button>';
  }
  const workflowUI=workspacesFactory({el,root,esc,text,replace,copy,getLanguage:()=>language,number,getCore:()=>core,shelfText,zoneName,productButton,orders});
  function renderFilters(){
    const t=copy(),key=language+'|'+filter;
    if(key===cache.filters)return;cache.filters=key;
    replace(el('filters'),[{id:'all',name:{en:labelData.en.all,ar:labelData.ar.all}},...sections].map(s=>
      '<button type="button" class="cv-filter" data-action="filter" data-category="'+s.id+'" aria-pressed="'+(filter===s.id)+'">'+esc(s.name[language])+'</button>').join(''));
  }
  function renderCatalogue(view){
    const t=copy(),query=searchInput.value,items=new Map(view.items.map(i=>[i.product.id,i]));
    const signature=JSON.stringify([language,filter,category,preferences,query,view.items.map(i=>[i.product.id,i.quantity,i.collected,i.status]),[...drafts]]);
    if(signature===cache.catalogue)return;cache.catalogue=signature;
    const matches=core.search(query,filter,{category,...preferences});text(el('result-count'),number(matches.length)+' '+t.productCount);
    el('clear').hidden=!query;
    const cards=matches.map(product=>{
      const entry=items.get(product.id),qty=entry?.quantity??drafts.get(product.id)??1;
      return '<article class="cv-product" data-added="'+Boolean(entry)+'">'+picture(product,'cv-product-image')+
        '<div class="cv-product-info"><strong class="cv-product-name">'+esc(product.name[language])+'</strong>'+
        '<span class="cv-product-unit">'+esc(product.unit[language])+'</span><p class="cv-desc">'+esc(product.description[language])+'</p>'+workflowUI.foodBadges(product)+
        '<button class="cv-shelf-link" type="button" data-action="inspect" data-product="'+esc(product.id)+'" aria-label="'+esc(t.showMap)+' · '+esc(product.name[language])+'">'+esc(zoneName(product.zoneId))+' · '+esc(product.shelf)+'</button>'+
        '<span class="cv-price">'+esc(money(product.priceFils))+'</span></div><div class="cv-product-controls">'+stepper(product,qty,Math.max(1,entry?.collected??0))+
        productButton(product,'add',entry?t.added:t.add,entry?'cv-secondary cv-add':'cv-primary cv-add',entry?'disabled':'')+'</div></article>';
    });
    replace(catalogue,cards.length?cards.join(''):'<p class="cv-empty">'+esc(t.noMatches)+'</p>');
  }
  function renderList(view){
    const t=copy(),nextId=view.nextProduct?.id,blocked=new Set(view.plan?.unreachable??[]);
    const signature=JSON.stringify([language,preferences,view.started,nextId,view.items.map(i=>[i.product.id,i.quantity,i.collected,i.status,trip.canCollect(i.product.id),blocked.has(i.product.id)])]);
    if(signature!==cache.list){
      cache.list=signature;
      const rows=view.items.map(item=>{
        const p=item.product,canCollect=trip.canCollect(p.id),status=blocked.has(p.id)?'unreachable':item.status;
        let actions='';
        if(view.started&&item.status==='remaining'){
          if(canCollect)actions+=productButton(p,'collect',t.collected,'cv-quiet');
          actions+=productButton(p,'skip',t.skip);
        }
        if(item.status==='skipped')actions+=productButton(p,'resume',t.resume,'cv-quiet');
        actions+='<button type="button" class="cv-button cv-secondary cv-remove" data-action="remove" data-product="'+esc(p.id)+'" aria-label="'+esc(t.remove)+' · '+esc(p.name[language])+'">×</button>';
        const review=!core.isNonFood(p)&&!core.matchesFoodPreferences(p,preferences.diet,preferences.avoid);
        return '<article class="cv-list-row'+(nextId===p.id?' is-next':'')+'">'+picture(p,'cv-list-image')+
          '<div><div class="cv-list-name">'+esc(p.name[language])+'</div><div class="cv-list-meta">'+esc(shelfText(p))+'</div><span class="cv-list-meta cv-item-status" data-state="'+status+'">'+esc(t[status])+' · '+number(item.collected)+' / '+number(item.quantity)+'</span>'+
          (review?'<div class="cv-list-meta cv-list-food-note">'+esc(t.foodReview)+'</div>':'')+'</div>'+
          '<div class="cv-list-right"><strong>'+esc(money(p.priceFils*item.quantity))+'</strong></div><div class="cv-list-tools">'+stepper(p,item.quantity,Math.max(1,item.collected))+actions+'</div></article>';
      });
      replace(list,rows.length?rows.join(''):'<p class="cv-empty">'+esc(t.empty)+'</p>');
    }
    text(el('list-count'),number(view.items.length)+' / '+number(core.MAX_PRODUCTS)+' · '+number(view.totalUnits)+' '+t.totalUnits);
    text(el('total'),money(view.estimatedFils));
    text(el('progress'),number(view.collectedUnits)+' / '+number(view.totalUnits)+' '+t.completeCount);
    const percent=view.totalUnits?Math.round(100*view.collectedUnits/view.totalUnits):0;
    el('progress-bar').style.width=percent+'%';
    el('progress-track').setAttribute('aria-valuenow',String(percent));
    text(el('tab-count'),number(view.items.length));
    text(el('shop-count'),number(view.items.length));
    el('back-map').hidden=!view.started;
    el('sample').disabled=view.items.length>0;el('start').hidden=view.started;
    el('end').disabled=!view.started&&!view.items.length;
    el('local-share').hidden=!view.items.length;
    const feedback=el('notice');feedback.hidden=!notice;feedback.dataset.error=String(Boolean(notice&&!['ended','expired','downloaded'].includes(notice)));
    text(feedback,notice?t[notice]??notice:'');
    const floating=el('floating-notice');floating.hidden=!(notice&&workspace==='shop'&&activePanel!=='list'&&window.matchMedia('(max-width:799px)').matches);
    text(floating,notice?t[notice]??notice:'');
  }
  function positionText(position){
    const t=copy();
    if(!position)return [t.paused,''];
    if(position.precision==='zone')return [zoneName(position.zoneId),t.approxHint];
    const p=position.nodeId&&byNode.get(position.nodeId);
    if(p)return [zoneName(position.zoneId),t.shelf+' '+p.shelf+' · '+p.name[language]];
    if(position.edge){
      const {fromNodeId,toNodeId,fraction}=position.edge;
      const preferred=byNode.get(fraction<.5?fromNodeId:toNodeId)||byNode.get(fromNodeId)||byNode.get(toNodeId);
      return [zoneName(position.zoneId),preferred?t.near+' '+preferred.shelf:''];
    }
    return [zoneName(position.zoneId),''];
  }
  function guideStatus(view){
    const t=copy();
    if(!view.position)return [t.paused,'attention',t.promptPaused];
    if(!view.started)return [t.ready,'ready',workspace==='driver'?t.orderMapEmpty:workspace==='simulator'?t.simEmpty:t.promptStart];
    if(view.pendingDeparture)return [t.checking,'attention',t.promptChecking];
    if(!view.nextProduct&&view.plan?.unreachable.length)return [t.review,'attention',t.noRoute];
    if(!view.nextProduct){
      if(workspace==='driver')return [view.totalUnits===view.collectedUnits?t.orderReady:t.orderExceptions,view.totalUnits===view.collectedUnits?'ready':'attention',t.driverMapDone];
      return [t.complete,'ready',t.promptDone];
    }
    if(view.position.precision==='zone')return [view.canCollect?t.rightAisle:t.moving,'active',t.promptApprox];
    if(view.canCollect)return [t.atShelf,'active',t.promptArrived];
    return [t.moving,'active',t.promptMoving];
  }
  function drawMap(view){
    if(workspace==='shop'&&activePanel!=='map'&&window.matchMedia('(max-width: 799px)').matches)return;
    mapView.draw(view,{mode:mapMode,language,labels:copy(),inspected});
  }
  function updatePanels(){
    if(el('grid').dataset.panel!==activePanel)el('grid').dataset.panel=activePanel;
    root.dataset.activePanel=activePanel;
    for(const button of root.querySelectorAll('button[data-action="panel"]')){
      if(button.classList.contains('cv-tab')){
        const pressed=String(button.dataset.panel===activePanel);
        if(button.getAttribute('aria-pressed')!==pressed)button.setAttribute('aria-pressed',pressed);
      }
    }
    for(const button of root.querySelectorAll('button[data-action="map-mode"]')){
      const pressed=String(button.dataset.mode===mapMode);
      if(button.getAttribute('aria-pressed')!==pressed)button.setAttribute('aria-pressed',pressed);
    }
  }
  function selectPanel(panel,focus=true){
    if(!['shop','list','map'].includes(panel))return;
    activePanel=panel;
    updatePanels();
    if(focus&&window.matchMedia('(max-width: 799px)').matches&&workspace==='shop'){
      const title=el({shop:'find-title',list:'list-title',map:'guide-title'}[panel]);
      title.focus({preventScroll:true});
      title.scrollIntoView({block:'start',behavior:'auto'});
    }
  }
  function renderGuide(view){
    const t=copy(),p=view.nextProduct,entry=p&&view.items.find(i=>i.product.id===p.id);
    const driver=workspace==='driver';
    text(el('guide-title'),driver?t.driverMapTitle:workspace==='simulator'?t.simMapTitle:t.guide);
    const [current,detail]=positionText(view.position);
    text(el('current'),current);text(el('current-detail'),detail);
    const good=view.lastGood?.observedAtMs;
    text(el('last-good'),good!=null?formats[language].time.format(new Date(good)):'—');
    if(good!=null){el('last-good').dateTime=new Date(good).toISOString();el('last-good').title=new Date(good).toISOString();}
    else{el('last-good').removeAttribute('datetime');el('last-good').removeAttribute('title');}
    text(el('map-caption'),core.dataset.provenance==='illustrative'?t.illustrative:t.imported);
    text(el('dataset-label'),core.dataset.provenance==='illustrative'?t.illustrative:core.dataset.label);
    text(el('precision'),view.position?view.position.precision==='zone'?t.approx:t.exact:'');
    const [state,kind,message]=guideStatus(view);text(el('status'),state);el('status').dataset.state=kind;
    text(el('route-message'),message);text(el('next'),p?p.name[language]:view.started?state:driver?t.orderSource:workspace==='simulator'?t.scenario:t.noDestination);
    text(el('next-detail'),p?shelfText(p)+' · '+number(entry.quantity-entry.collected)+' × '+p.unit[language]:'');
    const approximate=view.position?.precision==='zone'?'≈ ':'';
    text(el('distance'),view.leg?approximate+metres(view.leg.metres):'—');
    text(el('total-distance'),view.plan?approximate+metres(view.plan.metres):'—');
    const nextKey=p?.id+'|'+language;
    if(nextKey!==cache.next){cache.next=nextKey;el('next-image').innerHTML=p?picture(p,''):'';el('next-image').hidden=!p;}
    el('actions').hidden=!(view.started&&p&&view.position);
    text(el('skip-next'),driver?t.markUnavailable:t.skip);
    el('collect').disabled=!view.canCollect||view.pendingDeparture;
    if(p&&entry)text(el('collect'),t.collectQuantity+' ('+number(entry.quantity-entry.collected)+')');else text(el('collect'),t.collectQuantity);
    const upcoming=view.plan?.stops??[];
    const stopKey=JSON.stringify([language,upcoming.map(s=>s.productIds)]);
    if(stopKey!==cache.stops){
      cache.stops=stopKey;
      el('stops').innerHTML=upcoming.length?upcoming.map((stop,i)=>{
        const product=productById.get(stop.productIds[0]);
        return '<button type="button" class="cv-stop" data-next="'+(i===0)+'" data-action="inspect" data-product="'+esc(product.id)+'"><b>'+number(i+1)+'</b><span><strong>'+esc(product.shelf)+'</strong> · '+esc(product.name[language])+'</span></button>';
      }).join(''):'<p class="cv-muted">'+esc(t.noneUpcoming)+'</p>';
    }
    const inspectionKey=language+'|'+inspected;
    if(cache.inspection!==inspectionKey){
      cache.inspection=inspectionKey;const inspect=productById.get(inspected);
      el('inspection').hidden=!inspect;
      text(el('inspection'),inspect?t.inspect+' · '+shelfText(inspect)+' · '+inspect.name[language]+' · '+money(inspect.priceFils):'');
    }
    canvas.setAttribute('aria-label',t.current+' '+current+' '+detail+'; '+t.next+' '+(p?shelfText(p)+' '+p.name[language]:t.none));
    drawMap(view);
  }
  function visible(node,inViewport=false){
    if(document.visibilityState!=='visible'||!node.getClientRects().length)return false;
    const r=node.getBoundingClientRect();
    if(r.width<=0||r.height<=0)return false;
    return !inViewport||(r.bottom>0&&r.top<window.innerHeight&&r.right>0&&r.left<window.innerWidth);
  }
  function queueEvidence(view){
    const pending=routePending.get(view.routeRevision);
    if(pending&&!pending.scheduled&&view.started&&view.plan&&!view.pendingDeparture&&visible(canvas,true)){
      pending.scheduled=true;
      const renderedAtMs=Date.now(),requestId=view.routeRevision,renderElapsedMs=Math.max(0,mono()-pending.triggerMono);
      requestAnimationFrame(()=>{const frameAtMs=Date.now();setTimeout(()=>{
        pending.scheduled=false;
        const latest=trip.view();
        if(routePending.get(requestId)!==pending||latest.routeRevision!==requestId||!latest.plan||latest.pendingDeparture||!visible(canvas,true))return;
        const displayedAtMs=Date.now(),elapsedMs=Math.max(0,mono()-pending.triggerMono);
        const record=log.record({type:'routeShown',atMs:displayedAtMs,requestId,reason:pending.event.reason,
          triggerAtMs:pending.event.triggerAtMs,computedAtMs:pending.computed?.atMs??null,renderedAtMs,renderElapsedMs,frameAtMs,displayedAtMs,elapsedMs,
          displayMethod:'Visible DOM/canvas; first animation frame followed by a task (paint opportunity proxy)',startZone:latest.position?.zoneId,previousRoute:pending.event.previousRoute,
          route:latest.plan,list:trip.snapshotList(),mapView:mapMode},pending.ctx);
        routeMeasurements.set(requestId,record);lastRouteMeasurement=record;routePending.delete(requestId);
      },0);});
    }
    const loss=lossPending.get(view.lossRevision);
    if(loss&&!loss.scheduled&&view.started&&!view.position&&!view.plan&&visible(el('status'),true)&&visible(canvas,true)){
      loss.scheduled=true;const renderedAtMs=Date.now(),lossId=view.lossRevision,renderElapsedMs=Math.max(0,mono()-loss.triggerMono);
      requestAnimationFrame(()=>{const frameAtMs=Date.now();setTimeout(()=>{
        loss.scheduled=false;const latest=trip.view();
        if(lossPending.get(lossId)!==loss||latest.lossRevision!==lossId||latest.position||latest.plan||!visible(el('status'),true)||!visible(canvas,true))return;
        const displayedAtMs=Date.now(),elapsedMs=Math.max(0,mono()-loss.triggerMono);
        const record=log.record({type:'guidancePaused',atMs:displayedAtMs,lossId,reason:loss.event.reason,
          triggerAtMs:loss.event.triggerAtMs,lastValidAtMs:loss.event.lastValidAtMs,renderedAtMs,renderElapsedMs,frameAtMs,warningAtMs:displayedAtMs,completedPauseAtMs:displayedAtMs,displayedAtMs,elapsedMs,
          warningVisible:el('status').dataset.state==='attention',routeCleared:!latest.plan&&el('actions').hidden,list:trip.snapshotList(),
          displayMethod:'Visible DOM/canvas; first animation frame followed by a task (paint opportunity proxy)'},loss.ctx);
        lossMeasurements.set(lossId,record);lastLossMeasurement=record;lossPending.delete(lossId);
      },0);});
    }
  }
  function render(){
    const view=trip.view(),t=copy();
    el('grid').dataset.started=String(view.started);el('grid').dataset.workspace=workspace;
    el('grid').dataset.running=String(testing);
    el('lab').hidden=workspace!=='lab';el('lab-toggle').setAttribute('aria-pressed',String(workspace==='lab'));
    text(el('lab-label'),workspace==='lab'?t.backShopping:t.labTools);
    updatePanels();
    workflowUI.renderNavigation(workspace,testing);
    if(workspace==='shop'){
      workflowUI.renderFoodOptions(category,preferences);
      renderFilters();renderCatalogue(view);renderList(view);
    }
    const running=feedRunning();
    if(workspace==='driver')workflowUI.renderDriver(driverOrder,view,driverNotice,id=>trip.canCollect(id));
    if(workspace==='simulator')workflowUI.renderSimulator(el('sim-scenario').value,simScenario,view,running,mode,scripted.zoneId);
    renderGuide(view);
    text(el('feed'),mode==='auto-demo'?t.simFeed:mode==='scripted'?t.externalFeed:(language==='en'?'Scripted test bridge':'مصدر اختبار مبرمج'));
    el('feed').dataset.mode=mode;el('feed').dataset.running=String(running);
    if(lab&&workspace==='lab')lab.refresh(view);
    queueEvidence(view);
  }
  function setLanguage(next){
    language=next;root.lang=next;root.dir=next==='ar'?'rtl':'ltr';const t=copy();
    for(const node of root.querySelectorAll('[data-copy]'))text(node,t[node.dataset.copy]??node.textContent);
    searchInput.placeholder=t.searchPlaceholder;el('clear').setAttribute('aria-label',t.clear);
    const toggle=el('language');toggle.lang=next==='ar'?'en':'ar';text(toggle,next==='ar'?'English':'العربية');
  }
  function clearUI(reason){
    searchInput.value='';drafts.clear();inspected=null;filter='all';category='all';preferences={diet:'any',avoid:[]};notice=reason;dialog.hidden=true;
    selectPanel('shop',false);
    catalogue.scrollTop=0;list.scrollTop=0;cache.catalogue=null;cache.list=null;
  }
  function update(action){
    const at=Date.now();
    if(trip.tick(at)){log.record({type:'tripExpired',atMs:at},eventContext());clearUI('expired');}
    if(action)action(at);
    render();
  }
  function selectShelf(productId,scroll=false){
    if(!productById.has(productId))return;inspected=productId;
    if(scroll){if(workspace==='shop')selectPanel('map');if(!window.matchMedia('(max-width: 799px)').matches)el('guide').scrollIntoView({block:'nearest',behavior:'smooth'});}
  }
  function saveFile(name,content,type='application/json'){
    if(window.ClevartFiles?.save){window.ClevartFiles.save(name,type.split(';')[0],content);return;}
    const blob=new Blob([content],{type}),url=URL.createObjectURL(blob),a=document.createElement('a');
    a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
  }
  function download(){
    const html='<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Clevart Model 6</title><style id="clevart-style">'+originalCSS+'</style></head><body>'+originalMarkup+'<script>'+originalScript+'</scr'+'ipt></bo'+'dy></ht'+'ml>';
    saveFile('Clevart_Model_6.html',html,'text/html;charset=utf-8');notice='downloaded';
  }
  function changeMode(next,zoneId,at=Date.now()){
    if(!['auto-demo','scripted','scripted-bridge'].includes(next))return;
    const prior=trip.position;
    source.stop();scripted.stop();trip.resetPosition();routePending.clear();lossPending.clear();
    mode=next;log.setContext({source:mode});
    log.record({type:'sourceChanged',atMs:at,source:mode},eventContext());
    if(mode==='auto-demo'){
      if(prior?.nodeId)source.location=planner.atNode(prior.nodeId);
      else if(prior?.edge)source.location=planner.atEdge(prior.edge.fromNodeId,prior.edge.toNodeId,prior.edge.fraction);
      else source.location=planner.atNode('ENTRY');
      source.start(at);
    }else if(mode==='scripted'){
      scripted.setZone(zoneId??(prior?.zoneId&&Object.hasOwn(map.representatives,prior.zoneId)?prior.zoneId:'ENTRY'));scripted.start(at);
    }
  }
  function installDataset(data){
    const next=coreFactory(data);
    source.stop();scripted.stop();configureCore(next);driverOrder=null;driverNotice=null;simScenario=null;
    clearUI(null);lastAutoSample=-Infinity;
    let persisted=false;try{if(storage){storage.setItem(DATA_KEY,JSON.stringify(core.dataset));persisted=true;}}catch{}
    source.start(Date.now());log.record({type:'datasetLoaded',atMs:Date.now(),datasetId:core.dataset.id,provenance:core.dataset.provenance},eventContext());
    render();return {persisted,dataset:core.dataset};
  }
  function selectWorkspace(next,at=Date.now()){
    if(next===workspace||!sessions.has(next))return;
    workspace=next;inspected=null;dialog.hidden=true;
    useSession(next,at);
  }
  function enterLab(){
    if(workspace!=='lab')returnFromLab=workspace;
    workspace='lab';useSession('shop',Date.now());render();lab?.refreshAll();
    el('lab-title').focus({preventScroll:true});
  }
  function exitLab(){selectWorkspace(returnFromLab);render();el('lab-toggle').focus({preventScroll:true});}
  function resetPicking(at,next='auto-demo'){
    trip.clearTrip();trip.resetPosition();resetMeasurements();inspected=null;
    changeMode(next,'ENTRY',at);
  }
  function installOrder(order,at){
    if(driverOrder&&!window.confirm(copy().confirmReplaceOrder))return;
    selectWorkspace('driver',at);
    resetPicking(at);
    driverOrder=order;driverNotice=null;
    for(const line of order.items)if(productById.has(line.sku))trip.setQuantity(line.sku,line.quantity,at);
  }
  function startScenario(at){
    const next=el('sim-scenario').value;
    const manual=next==='scripted';
    simScenario=next;
    resetPicking(at,manual?'scripted':'auto-demo');
    el('sim-zone').value='ENTRY';
    const sample=orders.sample(manual?'keeta':'talabat',core);
    for(const line of sample.items)trip.setQuantity(line.sku,line.quantity,at);
    trip.start(at);
  }
  function showGuide(){
    el('guide-title').focus({preventScroll:true});
    el('guide').scrollIntoView({block:'start',behavior:'auto'});
  }
  const driverActions={'driver-collect':'collect','driver-unavailable':'skip','driver-resume':'resume'};
  function handleDriverAction(action,button,at){
    if(action==='demo-order'){installOrder(orders.sample(button.dataset.provider,core),at);return;}
    if(action==='start-picking'&&driverOrder){
      if(orders.summary(driverOrder,trip.view(),core).unmatched)return;
      driverNotice=trip.start(at);return;
    }
    if(action==='clear-order'){
      if(window.confirm(copy().confirmClearOrder)){resetPicking(at);driverOrder=null;driverNotice=null;}
      return;
    }
    if(Object.hasOwn(driverActions,action))driverNotice=trip.changeStatus(button.dataset.product,driverActions[action],at);
  }
  function handleSimulatorAction(action,at){
    if(action==='sim-start'){startScenario(at);return;}
    if(!simScenario)return;
    if(action==='sim-zone'&&mode==='scripted')scripted.setZone(el('sim-zone').value);
    if(action==='sim-stop'){
      source.stop();scripted.stop();
      log.record({type:'positionFeedStopped',atMs:at,lastValidAtMs:trip.lastGood?.observedAtMs??null,workspace},eventContext());
    }
    if(action==='sim-invalid'){
      if(mode==='scripted')scripted.invalidate(at);else source.invalidate(at);
    }
    if(action==='sim-resume'){
      if(mode==='scripted')scripted.start(at);else source.start(at);
    }
  }
  function keepWitnessVisible(){
    const guide=el('guide');
    if(!visible(canvas,true)||!visible(el('status'),true))guide.scrollIntoView({block:'start',behavior:'instant'});
  }
  function prepareTrial(c){
    phase='setup';caseId=c.id;
    source.stop();scripted.stop();trip.clearTrip();trip.resetPosition();
    routePending.clear();lossPending.clear();mode='scripted';log.setContext({source:mode});
    scripted.setZone(c.zoneId);scripted.start(Date.now());
    for(const id of c.list)trip.setQuantity(id,1);
    notice=null;inspected=null;render();keepWitnessVisible();return trip.view();
  }
  function performTrial(action,target){
    const before=trip.routeRevision,at=Date.now();
    let error=null;
    if(action==='start')error=trip.start(at);
    else if(action==='add')error=trip.setQuantity(target,1,at);
    else if(action==='remove')error=trip.setQuantity(target,0,at);
    else if(['collect','skip','resume'].includes(action))error=trip.changeStatus(target,action,at);
    else if(action==='departure')scripted.setZone(target);
    render();keepWitnessVisible();
    return {error,requestId:action==='departure'?before+1:trip.routeRevision>before?trip.routeRevision:null,view:trip.view()};
  }
  function loseForTrial(action){
    const lossId=trip.lossRevision+1,lastValidAtMs=trip.lastGood?.observedAtMs??null;
    if(action==='invalid')scripted.invalidate(Date.now());else scripted.stop();
    log.record({type:'lossTestTriggered',atMs:Date.now(),reason:action,lastValidAtMs},eventContext());render();keepWitnessVisible();return {lossId,lastValidAtMs};
  }
  function recoverForTrial(zoneId){
    const before=trip.routeRevision;
    scripted.setZone(zoneId);scripted.start(Date.now());render();keepWitnessVisible();
    return {requestId:trip.routeRevision>before?trip.routeRevision:null,view:trip.view()};
  }
  configureCore(core);
  const ctx={
    el,root,eng,log,esc,text,saveFile,
    getCore:()=>core,getView:()=>trip.view(),getMode:()=>mode,getRunning:feedRunning,
    hasActiveWork:()=>Boolean(driverOrder||simScenario||[...sessions.values()].some(session=>session.trip.entries.size)),
    getZone:()=>scripted.zoneId,getLatest:()=>({route:lastRouteMeasurement,loss:lastLossMeasurement}),
    getEnvironment:()=>log.context.environment,
    setEnvironment:environment=>log.setContext({environment}),
    setMode:(next,zone)=>update(at=>changeMode(next,zone,at)),
    setZone:zone=>update(at=>{if(mode!=='scripted')changeMode('scripted',zone,at);else scripted.setZone(zone);}),
    stop:()=>update(at=>{source.stop();scripted.stop();log.record({type:'positionFeedStopped',atMs:at,lastValidAtMs:trip.lastGood?.observedAtMs??null},eventContext());}),
    invalidate:()=>update(at=>{if(mode==='auto-demo')source.invalidate(at);else if(mode==='scripted')scripted.invalidate(at);else trip.ingestPosition({zoneId:null,observedAtMs:at,valid:false},at);}),
    recover:()=>update(at=>{if(mode==='auto-demo')source.start(at);else if(mode==='scripted')scripted.start(at);else changeMode('scripted','ENTRY',at);}),
    installDataset,enterLab,keepWitnessVisible,prepareTrial,performTrial,loseForTrial,recoverForTrial,
    setPhase:p=>{phase=p;},setTesting:value=>{testing=value;if(!value){caseId=null;phase='manual';}render();},
    routeMeasurement:id=>routeMeasurements.get(id),lossMeasurement:id=>lossMeasurements.get(id),render,
    get testing(){return testing;}
  };
  lab=labUIFactory(ctx);
  const positionInterface={
    getState(){return JSON.parse(JSON.stringify(trip.view()));},
    getWorkspace(){return workspace;},
    getDatasetInfo(){return {appVersion:eng.APP_VERSION,datasetId:core.dataset.id,mapId:map.id,mapFingerprint:eng.fingerprint(core.dataset),provenance:core.dataset.provenance,zoneIds:Object.keys(map.representatives)};},
    getSoftwareEvidence(){return log.softwareJSON();},
    getBleEvidence(){return log.bleJSON();},
    openBleTrial(){
      if(testing)return false;
      enterLab();el('lab').querySelector('[data-tab="ble"]').click();
      el('lab').scrollIntoView({block:'start',behavior:'auto'});
      return true;
    },
    receiveBleObservation(message){return lab.receiveBleObservation(message);},
    useScriptedPositionFeed(zone='ENTRY'){if(testing)throw Error('Acceptance run in progress');update(at=>changeMode('scripted',zone,at));},
    setScriptedZone(zone){if(testing)throw Error('Acceptance run in progress');ctx.setZone(zone);},
    useAutomaticDemo(){if(testing)throw Error('Acceptance run in progress');update(at=>changeMode('auto-demo',null,at));},
    ingestScriptedPosition(message){
      if(testing)throw Error('Acceptance run in progress');
      if(message?.source!=='scripted'||message.mapId!==map.id||message.nodeId!=null||message.edge!=null)throw Error('Use explicit scripted zone-only input matching mapId; physical BLE belongs in receiveBleObservation.');
      let accepted=false;
      update(at=>{if(mode!=='scripted-bridge')changeMode('scripted-bridge',null,at);
        accepted=trip.ingestPosition(message,at);log.record({type:'positionObservation',atMs:at,message,accepted},eventContext());});
      return {accepted,source:'scripted-bridge'};
    }
  };
  window.ClevartModel6=positionInterface;
  window.ClevartModel5=positionInterface;
  root.addEventListener('click',event=>{
    const button=event.target.closest('button[data-action]');if(!button||!root.contains(button)||button.disabled)return;
    const action=button.dataset.action,productId=button.dataset.product;
    if(testing&&!['language','download'].includes(action))return;
    if(action==='lab-toggle'){if(workspace==='lab')exitLab();else enterLab();return;}
    update(at=>{
      if(action==='language'){setLanguage(language==='en'?'ar':'en');return;}
      if(action==='workspace'){selectWorkspace(button.dataset.workspace,at);return;}
      if(action==='map-mode'){mapMode=button.dataset.mode==='2d'?'2d':'3d';return;}
      if(action==='download'){try{download();}catch(error){notice=language==='en'?'The download could start only when file access is available.':'تعذر بدء التنزيل.';}return;}
      if(action==='show-guide'){showGuide();return;}
      if(action==='inspect'){selectShelf(productId,true);return;}
      if(action==='collect-next'||action==='skip-next'){
        const next=trip.view().nextProduct;
        if(!next)return;
        const error=trip.changeStatus(next.id,action==='collect-next'?'collect':'skip',at);
        if(workspace==='driver')driverNotice=error;else notice=error;
        return;
      }
      if(workspace==='driver'){handleDriverAction(action,button,at);return;}
      if(workspace==='simulator'){handleSimulatorAction(action,at);return;}
      if(workspace!=='shop')return;
      if(action==='panel'){notice=null;selectPanel(button.dataset.panel);return;}
      if(action==='clear-food'){preferences={diet:'any',avoid:[]};catalogue.scrollTop=0;return;}
      if(action==='export-order'||action==='open-driver'){
        if(!trip.entries.size)return;
        const order=orders.fromBasket(trip.view().items,core,preferences,at);
        if(action==='open-driver')installOrder(order,at);
        else saveFile('Clevart_Order_'+order.orderId+'.json',JSON.stringify(order,null,2)+'\n');
        return;
      }
      const entry=productId?trip.entries.get(productId):null;
      if(action==='filter'){filter=button.dataset.category;catalogue.scrollTop=0;return;}
      if(action==='clear-search'){searchInput.value='';trip.activity(at);searchInput.focus();return;}
      if(action==='plus'||action==='minus'){
        const quantity=entry?.quantity??drafts.get(productId)??1;
        const requested=quantity+(action==='plus'?1:-1);
        if(entry)notice=trip.setQuantity(productId,requested,at);
        else if(requested>=1&&requested<=core.MAX_QUANTITY)drafts.set(productId,requested);
        return;
      }
      if(action==='add'){notice=trip.setQuantity(productId,drafts.get(productId)??1,at);return;}
      if(action==='remove'){notice=trip.setQuantity(productId,0,at);drafts.delete(productId);return;}
      if(action==='collect'||action==='skip'||action==='resume'){notice=trip.changeStatus(productId,action,at);return;}
      if(action==='sample'){
        if(!trip.entries.size){for(const [index,z] of ['A','C','D'].entries()){const p=products.find(p=>p.zoneId===z);trip.setQuantity(p.id,index===0?2:1,at);}notice=null;selectPanel('list');}return;
      }
      if(action==='start'){notice=trip.start(at);if(!notice){selectPanel('map');el('guide-title').focus({preventScroll:true});}return;}
      if(action==='end'){dialog.hidden=false;dialog.querySelector('[data-action="cancel-end"]').focus();return;}
      if(action==='cancel-end'){dialog.hidden=true;el('end').focus();return;}
      if(action==='confirm-end'){trip.clearTrip();routePending.clear();lossPending.clear();log.record({type:'tripEnded',atMs:at},eventContext());clearUI('ended');searchInput.focus();return;}
    });
  });
  el('category').addEventListener('change',event=>update(at=>{category=event.target.value;trip.activity(at);catalogue.scrollTop=0;}));
  el('diet').addEventListener('change',event=>update(at=>{preferences.diet=event.target.value;trip.activity(at);catalogue.scrollTop=0;}));
  el('allergens').addEventListener('change',()=>update(at=>{
    preferences.avoid=[...el('allergens').querySelectorAll('input:checked')].map(input=>input.value);
    trip.activity(at);catalogue.scrollTop=0;
  }));
  el('sim-scenario').addEventListener('change',()=>update());
  el('order-file').addEventListener('change',async event=>{
    const file=event.target.files[0];event.target.value='';
    if(!file||workspace!=='driver'||testing)return;
    try{
      if(file.size>65536)throw Error('orderFileTooLarge');
      const raw=JSON.parse(await file.text());
      if(workspace!=='driver'||testing)return;
      update(at=>installOrder(orders.normalize(raw,core),at));
    }catch(error){driverNotice=error instanceof SyntaxError?'orderFormat':error.message;render();}
  });
  el('search-form').addEventListener('submit',event=>event.preventDefault());
  searchInput.addEventListener('input',()=>update(at=>{trip.activity(at);notice=null;catalogue.scrollTop=0;}));
  canvas.addEventListener('click',event=>{
    const product=mapView.pick(event.clientX,event.clientY);
    if(product&&!testing)update(()=>selectShelf(product.id));
  });
  root.addEventListener('keydown',event=>{if(event.key==='Escape'&&!dialog.hidden){dialog.hidden=true;el('end').focus();}});
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')log.flush();else update();});
  window.addEventListener('pagehide',()=>log.flush());
  window.addEventListener('pageshow',event=>{if(event.persisted)update(at=>{
    // A shared display must not expose an earlier shopper's list after browser history restoration.
    const shop=sessions.get('shop');
    shop.trip.clearTrip();shop.trip.resetPosition();shop.source.location=planner.atNode('ENTRY');
    clearUI(null);if(sessionName==='shop')changeMode('auto-demo','ENTRY',at);
  });});
  setLanguage(language);source.start(Date.now());render();if(datasetNotice)lab.message(datasetNotice,true);
  window.setInterval(()=>update(at=>{
    if(mode==='auto-demo'){
      source.step(at);
      if(source.running&&trip.started&&at-lastAutoSample>=1000){lastAutoSample=at;log.record({type:'positionSample',atMs:at,position:trip.position?{zoneId:trip.position.zoneId,observedAtMs:trip.position.observedAtMs,precision:trip.position.precision}:null},eventContext());}
    }else if(mode==='scripted')scripted.step(at);
  }),50);
  if(typeof ResizeObserver==='function'){const observer=new ResizeObserver(()=>drawMap(trip.view()));observer.observe(canvas);}
}
