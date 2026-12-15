function createWorkspacesUI(ctx) {
  'use strict';
  const {el,root,esc,text,replace,copy,getLanguage,number,getCore,shelfText,zoneName,productButton,orders}=ctx;

  let optionKey='', orderKey='', mapKey='';
  const option=(id,label)=>'<option value="'+esc(id)+'">'+esc(label)+'</option>';
  const dietNames=t=>({any:t.anyDiet,vegan:t.vegan,vegetarian:t.vegetarian});
  function renderFoodOptions(category, preferences) {
    const core=getCore(),t=copy(),language=getLanguage();
    const usedCategories=new Set(core.products.map(product=>product.categoryId??'uncategorized'));
    const key=language+'|'+[...usedCategories].join('|');
    if(key!==optionKey){
      optionKey=key;
      el('category').innerHTML=option('all',t.categoryAll)+core.categories.filter(({id})=>usedCategories.has(id))
        .map(({id,name})=>option(id,name[language])).join('');
      el('diet').innerHTML=Object.entries(dietNames(t)).map(([id,label])=>option(id,label)).join('');
      el('allergens').innerHTML=core.allergens.map(({id,name})=>'<label><input type="checkbox" value="'+esc(id)+'"> '+esc(name[language])+'</label>').join('');
    }
    el('category').value=category;
    el('diet').value=preferences.diet;
    for(const box of el('allergens').querySelectorAll('input'))box.checked=preferences.avoid.includes(box.value);
    const count=preferences.avoid.length+(preferences.diet==='any'?0:1);
    const badge=el('active-food-count');
    badge.hidden=count===0;
    text(badge,number(count));
    text(el('food-note'),core.dataset.provenance==='illustrative'?t.demoFoodNote:t.actualFoodNote);
  }

  function foodBadges(product) {
    if(!product.foodLabel)return '';
    const core=getCore(),t=copy(),language=getLanguage(),info=product.foodLabel;
    const flagNames=state=>core.allergens.filter(({id})=>info.allergens[id]===state).map(({name})=>name[language]).join(language==='ar'?'، ':', ');
    const known=flagNames('contains'),maybe=flagNames('may-contain');
    const badge=(label,tone)=>'<span class="cv-food-badge" data-tone="'+tone+'">'+esc(label)+'</span>';
    const labels=[];
    if(info.diet!=='unspecified')labels.push(badge(dietNames(t)[info.diet],'diet'));
    if(known)labels.push(badge(t.containsFood+' '+known,'allergen'));
    if(maybe)labels.push(badge(t.mayContainFood+' '+maybe,'allergen'));
    return labels.length?'<div class="cv-food-labels">'+labels.join('')+'</div>':'';
  }

  function renderDriver(order, view, notice, canCollect){
    const core=getCore(),t=copy(),language=getLanguage();
    const feedback=el('driver-notice');
    feedback.hidden=!notice;
    feedback.dataset.error=String(Boolean(notice));
    text(feedback,notice?t[notice]??notice:'');
    el('driver-empty').hidden=Boolean(order);
    el('driver-detail').hidden=!order;
    if(!order){orderKey='';return;}
    const status=orders.summary(order,view,core);
    const nextId=view.nextProduct?.id;
    const key=JSON.stringify([core.dataset.id,language,order,status.phase,nextId,view.started,status.entries.map(line=>[line.status,line.checked,line.product&&canCollect(line.sku)])]);
    if(key===orderKey)return;
    orderKey=key;
    const provider=orders.providerNames[order.provider];
    text(el('order-provider'),order.demo?provider+' · '+t.demoOrder:provider);
    text(el('order-id'),order.orderId);
    text(el('order-state'),t[status.phase]);
    el('order-state').dataset.phase=status.phase;
    text(el('order-progress'),number(status.picked)+' / '+number(status.total)+' '+t.pickedUnits+(status.unavailable?' · '+number(status.unavailable)+' '+t.orderUnavailable:''));
    el('order-bar').max=status.total;
    el('order-bar').value=status.picked;
    const {preferences}=order;
    const names=core.allergens.filter(({id})=>preferences.avoid.includes(id)).map(({name})=>name[language]);
    if(preferences.diet!=='any')names.unshift(dietNames(t)[preferences.diet]);
    el('order-preferences').hidden=!names.length;
    text(el('order-preferences'),names.length?t.checkFoodPrefs+' · '+names.join(' / ')+'. '+t.foodReview:'');
    el('start-picking').disabled=status.unmatched>0;
    el('start-picking').hidden=view.started;
    const unavailable=product=>productButton(product,'driver-unavailable',t.markUnavailable,'cv-quiet');
    const rows=status.entries.map(line=>{
      const p=line.product;
      const statusLabel=line.status==='collected'?t.collected:line.status==='skipped'?t.unavailableItem:t[line.status];
      let actions='';
      if(view.started&&p&&line.status==='remaining'){
        if(canCollect(p.id))actions+=productButton(p,'driver-collect',t.collectQuantity,'cv-primary');
        actions+=unavailable(p);
      }
      if(view.started&&p&&line.status==='unreachable')actions+=unavailable(p);
      if(view.started&&p&&line.status==='skipped')actions+=productButton(p,'driver-resume',t.restoreItem,'cv-quiet');
      return '<article class="cv-driver-line" data-line-state="'+line.status+'" data-next="'+(line.sku===nextId)+'">'+
        '<div><strong>'+esc(p?.name[language]??line.sku)+'</strong><small>'+esc(p?shelfText(p):t.unmatched)+'</small></div>'+
        '<div class="cv-driver-quantity"><strong>'+number(line.checked)+' / '+number(line.quantity)+'</strong><small>'+esc(statusLabel)+'</small></div>'+
        (line.reviewFood?'<p class="cv-food-note">'+esc(t.foodReview)+'</p>':'')+
        (actions?'<div class="cv-driver-line-actions">'+actions+'</div>':'')+'</article>';
    });
    if(status.unmatched)rows.unshift('<p class="cv-food-note">'+esc(t.orderUnmatchedHint)+'</p>');
    replace(el('driver-lines'),rows.join(''));
  }

  function renderSimulator(scenario, currentScenario, view, running, mode, zone){
    const t=copy(),core=getCore(),language=getLanguage();
    text(el('sim-help'),scenario==='scripted'?t.simScriptedHelp:t.simPickupHelp);
    text(el('sim-start'),currentScenario?t.restartScenario:t.startScenario);
    el('sim-controls').hidden=!currentScenario;
    const zoneControl=el('sim-zone');
    const key=language+'|'+core.map.id+'|'+JSON.stringify(core.map.zones);
    if(key!==mapKey){
      const prior=zoneControl.value;
      zoneControl.innerHTML=['ENTRY','A','B','C','D'].map(id=>option(id,zoneName(id))).join('');
      zoneControl.value=prior||'ENTRY';
      mapKey=key;
    }
    const manual=mode==='scripted';
    el('sim-zones').hidden=!manual;
    text(el('sim-feed'),running?t.feedRunning:view.position?t.feedStopped:t.feedUnavailable);
    el('sim-feed').dataset.phase=running?'orderPicking':'orderExceptions';
    el('sim-stop').disabled=!running;
    el('sim-invalid').disabled=!view.position;
    el('sim-resume').disabled=running;
    const position=manual&&running?t.simZoneReadout+' · '+zoneName(zone)+'. ':'';
    text(el('sim-readout'),position+t.simDelay);
  }

  function renderNavigation(workspace, testing){
    el('driver').hidden=workspace!=='driver';
    el('simulator').hidden=workspace!=='simulator';
    for(const button of el('workspaces').querySelectorAll('button')){
      button.disabled=testing;
      button.setAttribute('aria-pressed',String(workspace===button.dataset.workspace));
    }
    root.dataset.workspace=workspace;
  }

  return {renderFoodOptions,foodBadges,renderDriver,renderSimulator,renderNavigation};
}
