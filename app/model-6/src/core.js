function createClevartCore(inputDataset) {
  'use strict';
  const MAX_PRODUCTS = 15;
  const MAX_QUANTITY = 99;
  const POSITION_MAX_AGE_MS = 5000;
  const IDLE_MS = 600000;
  const UNITS_PER_METRE = 45;
  const categories = [
    ['fruit','Fresh fruit','فواكه طازجة'], ['vegetables','Fresh vegetables','خضار طازجة'],
    ['pasta-grains','Pasta & grains','معكرونة وحبوب'], ['breakfast','Breakfast oats','شوفان الإفطار'],
    ['legumes','Pulses & legumes','بقوليات'], ['cooking-oils','Cooking oils','زيوت الطهي'],
    ['milk-yogurt','Milk & yogurt','حليب وزبادي'], ['cheese-butter','Cheese & butter','أجبان وزبدة'],
    ['paper','Paper goods','منتجات ورقية'], ['dish-care','Dishwashing','غسيل الصحون'],
    ['laundry','Laundry care','العناية بالغسيل'], ['uncategorized','Uncategorized','غير مصنّف']
  ].map(([id,en,ar])=>({id,name:{en,ar}}));
  const categoryById=new Map(categories.map(category=>[category.id,category]));
  const nonFoodCategories=new Set(['paper','dish-care','laundry']);
  const allergens = [
    ['milk','Milk','حليب'], ['wheat','Wheat','قمح'], ['egg','Egg','بيض'], ['soy','Soy','صويا'],
    ['peanuts','Peanuts','فول سوداني'], ['tree-nuts','Tree nuts','مكسرات شجرية'],
    ['sesame','Sesame','سمسم'], ['fish','Fish','أسماك'], ['shellfish','Crustaceans','قشريات']
  ].map(([id,en,ar])=>({id,name:{en,ar}}));
  const allergenIds=new Set(allergens.map(allergen=>allergen.id));
  const dietLevels=['vegan','vegetarian','unspecified'];
  let sections = [
    {id:'A', x:145, name:{en:'Produce',ar:'الخضار والفواكه'}},
    {id:'B', x:303, name:{en:'Pantry',ar:'المؤن'}},
    {id:'C', x:461, name:{en:'Dairy',ar:'الألبان'}},
    {id:'D', x:619, name:{en:'Household',ar:'مستلزمات المنزل'}}
  ];
  const rows = [
    ['bananas','Bananas','موز','Fresh yellow bananas','موز أصفر طازج','1 kg','١ كغ',650,'A'],
    ['apples','Red apples','تفاح أحمر','Crisp, sweet red apples','تفاح أحمر حلو ومقرمش','1 kg','١ كغ',1150,'A'],
    ['cucumber','Cucumbers','خيار','Fresh local cucumbers','خيار محلي طازج','500 g','٥٠٠ غ',450,'A'],
    ['tomatoes','Tomatoes','طماطم','Ripe salad tomatoes','طماطم ناضجة للسلطة','500 g','٥٠٠ غ',550,'A'],
    ['oranges','Oranges','برتقال','Juicy sweet oranges','برتقال حلو وعصيري','1 kg','١ كغ',850,'A'],
    ['pasta','Pasta','معكرونة','Classic durum wheat pasta','معكرونة القمح الصلب','500 g','٥٠٠ غ',490,'B'],
    ['rice','Basmati rice','أرز بسمتي','Fragrant long-grain rice','أرز طويل الحبة وعطري','1 kg','١ كغ',1250,'B'],
    ['oats','Rolled oats','شوفان','Whole-grain breakfast oats','شوفان كامل للإفطار','500 g','٥٠٠ غ',890,'B'],
    ['lentils','Red lentils','عدس أحمر','Dried split red lentils','عدس أحمر مجروش','500 g','٥٠٠ غ',690,'B'],
    ['olive-oil','Olive oil','زيت زيتون','Extra virgin olive oil','زيت زيتون بكر ممتاز','500 ml','٥٠٠ مل',2200,'B'],
    ['milk','Fresh milk','حليب طازج','Full-fat fresh milk','حليب طازج كامل الدسم','1 L','١ لتر',590,'C'],
    ['yogurt','Plain yogurt','زبادي','Creamy natural yogurt','زبادي طبيعي كريمي','170 g','١٧٠ غ',250,'C'],
    ['cheese','Cheddar cheese','جبن شيدر','Mild cheddar block','قطعة جبن شيدر معتدل','200 g','٢٠٠ غ',950,'C'],
    ['butter','Unsalted butter','زبدة غير مملحة','Creamy unsalted butter','زبدة كريمية غير مملحة','200 g','٢٠٠ غ',1100,'C'],
    ['labneh','Labneh','لبنة','Smooth strained yogurt','لبنة ناعمة','200 g','٢٠٠ غ',750,'C'],
    ['tissues','Facial tissues','مناديل وجه','Soft two-ply tissues','مناديل ناعمة بطبقتين','100 sheets','١٠٠ منديل',490,'D'],
    ['dish-soap','Dish soap','سائل غسيل الصحون','Lemon dishwashing liquid','سائل صحون برائحة الليمون','500 ml','٥٠٠ مل',650,'D'],
    ['laundry-detergent','Laundry detergent','منظف غسيل','Liquid laundry detergent','منظف غسيل سائل','1 L','١ لتر',1900,'D'],
    ['sponges','Cleaning sponges','إسفنج تنظيف','Multi-purpose scrub sponges','إسفنج متعدد الاستخدام','3 pack','٣ قطع',550,'D'],
    ['paper-towels','Paper towels','مناشف ورقية','Absorbent kitchen rolls','لفائف مطبخ ماصة','2 rolls','لفافتان',950,'D']
  ];
  const zoneNames = Object.fromEntries(sections.map(s=>[s.id,{en:'Aisle '+s.id,ar:'الممر '+({A:'أ',B:'ب',C:'ج',D:'د'}[s.id])}]));
  Object.assign(zoneNames,{ENTRY:{en:'Entrance',ar:'المدخل'},FRONT:{en:'Front walkway',ar:'الممر الأمامي'},REAR:{en:'Rear walkway',ar:'الممر الخلفي'}});
  const sampleCategory={bananas:'fruit',apples:'fruit',cucumber:'vegetables',tomatoes:'vegetables',oranges:'fruit',
    pasta:'pasta-grains',rice:'pasta-grains',oats:'breakfast',lentils:'legumes','olive-oil':'cooking-oils',
    milk:'milk-yogurt',yogurt:'milk-yogurt',cheese:'cheese-butter',butter:'cheese-butter',labneh:'milk-yogurt',
    tissues:'paper','dish-soap':'dish-care','laundry-detergent':'laundry',sponges:'dish-care','paper-towels':'paper'};
  // These are made-up package labels for the bundled example catalogue only.
  const sampleAllergens={pasta:{wheat:'contains',egg:'may-contain'},oats:{wheat:'may-contain'}};
  let products = rows.map((r,index)=>{
    const [id,en,ar,descEn,descAr,unitEn,unitAr,priceFils,zoneId]=r;
    const nodeId=zoneId+(index%5+1);
    const categoryId=sampleCategory[id];
    const product={id,name:{en,ar},description:{en:descEn,ar:descAr},unit:{en:unitEn,ar:unitAr},priceFils,zoneId,nodeId,shelf:nodeId,categoryId};
    if(!nonFoodCategories.has(categoryId)){
      const marked=zoneId==='C'?{milk:'contains'}:sampleAllergens[id]??{};
      const diet=zoneId!=='C'?'vegan':id==='cheese'?'unspecified':'vegetarian';
      product.foodLabel={source:'sample',diet,allergens:Object.fromEntries(allergens.map(({id})=>[id,marked[id]??'not-listed']))};
    }
    return product;
  });
  const nodes=[{id:'ENTRY',zoneId:'ENTRY',x:40,y:464}];
  const edges=[];
  const pairs=[];
  for(const s of sections){
    nodes.push({id:s.id+'-front',zoneId:'FRONT',x:s.x,y:464});
    for(let slot=1;slot<=5;slot++) nodes.push({id:s.id+slot,zoneId:s.id,x:s.x,y:406-(slot-1)*61});
    nodes.push({id:s.id+'-rear',zoneId:'REAR',x:s.x,y:100});
    const vertical=[s.id+'-front',...Array.from({length:5},(_,i)=>s.id+(i+1)),s.id+'-rear'];
    vertical.slice(1).forEach((id,i)=>pairs.push([vertical[i],id]));
  }
  pairs.push(['ENTRY','A-front']);
  for(let i=1;i<sections.length;i++)for(const side of ['front','rear'])pairs.push([sections[i-1].id+'-'+side,sections[i].id+'-'+side]);
  const nodeById=new Map(nodes.map(n=>[n.id,n]));
  for(const [from,to] of pairs){
    const a=nodeById.get(from),b=nodeById.get(to);
    edges.push({from,to,metres:Math.hypot(a.x-b.x,a.y-b.y)/UNITS_PER_METRE});
  }
  let map={id:'illustrative-lab-v5',width:734,height:524,unitsPerMetre:UNITS_PER_METRE,sections,zones:zoneNames,nodes,edges,representatives:{ENTRY:'ENTRY',A:'A3',B:'B3',C:'C3',D:'D3',FRONT:'B-front',REAR:'B-rear'}};
  // Drawn fixture positions are independent of pickup points and edge weights.
  map.fixtures=sections.map(s=>({zoneId:s.id,x:s.x-48,y:130,w:24,d:304,h:21}));
  map.shelfDisplays=Object.fromEntries(products.map(p=>{
    const n=nodeById.get(p.nodeId);
    return [p.id,{x:n.x+23,y:n.y-23,w:49,d:46,h:30}];
  }));
  map.zoneLabels=Object.fromEntries(sections.map(s=>[s.id,{x:s.x+4,y:48}]));
  map.entranceLabel={x:52,y:502};
  const defaultDataset={schemaVersion:1,id:'illustrative-lab-v5',label:'Illustrative four-zone lab',provenance:'illustrative',map,products};
  const clone=value=>JSON.parse(JSON.stringify(value));
  const validId=s=>typeof s==='string'&&/^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/.test(s)&&!['constructor','prototype','__proto__'].includes(s);
  const finite=n=>typeof n==='number'&&Number.isFinite(n);
  const assert=(test,why)=>{if(!test)throw Error(why);};
  const labelPair=(p,label)=>{
    assert(p&&['en','ar'].every(k=>typeof p[k]==='string'&&p[k].trim().length>0&&p[k].length<=240),label+' needs English and Arabic text');
    return {en:p.en,ar:p.ar};
  };
  function validateFoodLabel(label,id){
    assert(label&&typeof label==='object'&&!Array.isArray(label)&&['sample','package'].includes(label.source)&&dietLevels.includes(label.diet), 'Invalid dietary label for '+id);
    assert(label.allergens&&typeof label.allergens==='object'&&!Array.isArray(label.allergens), 'Invalid allergen list for '+id);
    for(const [key,status] of Object.entries(label.allergens)){
      assert(allergenIds.has(key)&&['contains','may-contain','not-listed'].includes(status),'Invalid allergen label for '+id);
    }
    return {source:label.source,diet:label.diet,allergens:Object.fromEntries(Object.entries(label.allergens))};
  }
  function matchesFoodPreferences(product,diet,avoid){
    if(diet==='any'&&!avoid.length)return true;
    const info=product.foodLabel;
    if(!info)return false;
    if(diet==='vegan'&&info.diet!=='vegan')return false;
    if(diet==='vegetarian'&&!['vegan','vegetarian'].includes(info.diet))return false;
    return avoid.every(id=>info.allergens[id]==='not-listed');
  }
  function validateDataset(input){
    assert(input&&input.schemaVersion===1,'Unsupported dataset schema. Expected schemaVersion 1.');
    assert(validId(input.id)&&typeof input.label==='string'&&input.label.trim()&&input.label.length<=100,'Dataset ID or label is invalid.');
    assert(['illustrative','team-supplied'].includes(input.provenance),'Choose illustrative or team-supplied provenance.');
    const m=input.map;
    assert(m&&validId(m.id)&&finite(m.width)&&finite(m.height)&&m.width>=100&&m.height>=100&&m.width<=4000&&m.height<=4000,'Map ID or dimensions are invalid (canvas units: 100–4000).');
    const inside=(x,y)=>finite(x)&&finite(y)&&x>=0&&y>=0&&x<=m.width&&y<=m.height;
    assert(Array.isArray(m.sections)&&m.sections.length===4&&new Set(m.sections.map(s=>s.id)).size===4&&m.sections.every(s=>['A','B','C','D'].includes(s.id)),'Exactly four distinct zones A–D are required.');
    const sections=m.sections.map(s=>({id:s.id,x:finite(s.x)?s.x:m.width/2,name:labelPair(s.name,'Section '+s.id)}));
    const zones=Object.create(null);
    for(const [id,name] of Object.entries(m.zones??{})){assert(validId(id),'Invalid zone ID');zones[id]=labelPair(name,'Zone '+id);}
    const mandatory=['ENTRY','A','B','C','D'];
    assert(mandatory.every(id=>Object.hasOwn(zones,id)),'Map requires ENTRY and zones A–D.');
    assert(Array.isArray(m.nodes)&&m.nodes.length>=5&&m.nodes.length<=300,'Map requires 5–300 graph nodes.');
    const ids=new Set();
    const nodes=m.nodes.map(n=>{
      assert(n&&validId(n.id)&&!ids.has(n.id)&&Object.hasOwn(zones,n.zoneId)&&inside(n.x,n.y),'Invalid or duplicate node: '+String(n?.id));
      ids.add(n.id);return {id:n.id,zoneId:n.zoneId,x:n.x,y:n.y};
    });
    const index=new Map(nodes.map(n=>[n.id,n]));
    assert(ids.has('ENTRY')&&index.get('ENTRY').zoneId==='ENTRY','A node named ENTRY in the ENTRY zone is required.');
    const representatives=Object.create(null);
    for(const [zone,id] of Object.entries(m.representatives??{})){
      assert(Object.hasOwn(zones,zone)&&index.get(id)?.zoneId===zone,'Zone representative is invalid: '+zone);
      representatives[zone]=id;
    }
    assert(Object.keys(zones).every(z=>Object.hasOwn(representatives,z))&&representatives.ENTRY==='ENTRY','Each zone needs a representative pickup/junction node.');
    assert(Array.isArray(m.edges)&&m.edges.length>0&&m.edges.length<=1500,'Map needs 1–1500 weighted walkable edges.');
    const links=new Set();
    const edges=m.edges.map(e=>{
      assert(e&&ids.has(e.from)&&ids.has(e.to)&&e.from!==e.to&&finite(e.metres)&&e.metres>0&&e.metres<=10000,'Invalid edge or measured distance.');
      const a=index.get(e.from),b=index.get(e.to);
      assert(Math.hypot(a.x-b.x,a.y-b.y)>0,'An edge cannot connect coincident drawing points.');
      const key=[e.from,e.to].sort().join('|');assert(!links.has(key),'Duplicate undirected edge: '+key);
      links.add(key);return {from:e.from,to:e.to,metres:e.metres};
    });
    const rect=(f,label)=>{
      assert(f&&inside(f.x,f.y)&&finite(f.w)&&finite(f.d)&&f.w>5&&f.d>5&&inside(f.x+f.w,f.y+f.d)&&finite(f.h)&&f.h>=0&&f.h<=100,label+' is out of bounds');
      return {x:f.x,y:f.y,w:f.w,d:f.d,h:f.h};
    };
    assert(!m.fixtures||Array.isArray(m.fixtures)&&m.fixtures.length<=100,'Invalid fixture list');
    const fixtures=(m.fixtures??[]).map(f=>{assert(['A','B','C','D'].includes(f.zoneId),'Invalid fixture zone');return {...rect(f,'Fixture'),zoneId:f.zoneId};});
    assert(Array.isArray(input.products)&&input.products.length===20,'Exactly 20 catalogue products are required.');
    const productIds=new Set(),shelves=new Set();
    const products=input.products.map(p=>{
      assert(p&&validId(p.id)&&!productIds.has(p.id)&&['A','B','C','D'].includes(p.zoneId)&&index.get(p.nodeId)?.zoneId===p.zoneId,'Invalid catalogue product or pickup node: '+String(p?.id));
      assert(typeof p.shelf==='string'&&p.shelf.length>0&&p.shelf.length<=20&&!shelves.has(p.shelf),'Each product needs a unique shelf label (max 20 characters).');
      assert(Number.isSafeInteger(p.priceFils)&&p.priceFils>=0&&p.priceFils<=10000000,'Invalid price in fils for '+p.id);
      productIds.add(p.id);shelves.add(p.shelf);
      const product={id:p.id,name:labelPair(p.name,'Product '+p.id),description:labelPair(p.description,'Description '+p.id),unit:labelPair(p.unit,'Unit '+p.id),priceFils:p.priceFils,zoneId:p.zoneId,nodeId:p.nodeId,shelf:p.shelf};
      if(p.categoryId!==undefined){
        assert(categoryById.has(p.categoryId),'Unknown category for '+p.id);
        product.categoryId=p.categoryId;
      }
      if(p.foodLabel!==undefined){
        assert(!nonFoodCategories.has(p.categoryId),'Food metadata is only for groceries: '+p.id);
        const label=validateFoodLabel(p.foodLabel,p.id);
        if(input.provenance==='illustrative'||label.source==='package')product.foodLabel=label;
      }
      return product;
    });
    assert(['A','B','C','D'].every(z=>products.some(p=>p.zoneId===z)),'Each aisle needs at least one product.');
    const shelfDisplays=Object.create(null);
    for(const [id,f] of Object.entries(m.shelfDisplays??{})){
      assert(productIds.has(id),'Shelf display refers to an unknown product');shelfDisplays[id]=rect(f,'Shelf '+id);
    }
    const zoneLabels=Object.create(null);
    for(const [zone,pos] of Object.entries(m.zoneLabels??{})){
      assert(['A','B','C','D'].includes(zone)&&inside(pos?.x,pos?.y),'Invalid zone label');zoneLabels[zone]={x:pos.x,y:pos.y};
    }
    const entranceLabel=m.entranceLabel??{x:index.get('ENTRY').x,y:index.get('ENTRY').y};
    assert(inside(entranceLabel.x,entranceLabel.y),'Invalid entrance label');
    const beacons=(m.beacons??[]).map(b=>{
      assert(b&&['A','B','C','D'].includes(b.zoneId)&&inside(b.x,b.y)&&typeof b.identifier==='string'&&b.identifier.length<=128,'Invalid beacon drawing position');
      return {zoneId:b.zoneId,x:b.x,y:b.y,identifier:b.identifier};
    });
    assert(beacons.length<=4&&new Set(beacons.map(b=>b.zoneId)).size===beacons.length,'Use at most one placed beacon per zone; keep the spare off-map.');
    return {schemaVersion:1,id:input.id,label:input.label,provenance:input.provenance,
      map:{id:m.id,width:m.width,height:m.height,unitsPerMetre:finite(m.unitsPerMetre)&&m.unitsPerMetre>0?m.unitsPerMetre:45,sections,zones,nodes,edges,representatives,fixtures,shelfDisplays,zoneLabels,entranceLabel:{x:entranceLabel.x,y:entranceLabel.y},beacons},
      products};
  }
  const dataset=validateDataset(inputDataset??defaultDataset);
  map=dataset.map;products=dataset.products;sections=map.sections;
  function normalized(v){return String(v??'').normalize('NFKD').toLowerCase().replace(/\p{Mark}|ـ/gu,'').replace(/[إأآ]/g,'ا').replace(/ى/g,'ي').trim();}
  class ProductCatalog {
    constructor(products,sections){this.products=products;this.byId=new Map(products.map(p=>[p.id,p]));this.sections=new Map(sections.map(s=>[s.id,s]));}
    get(id){return this.byId.get(id);}
    search(query,filter='all',{category='all',diet='any',avoid=[]}={}){
      const words=normalized(query).split(/\s+/).filter(Boolean);
      return this.products.map(product=>{
        if(filter!=='all'&&product.zoneId!==filter)return null;
        const productCategory=product.categoryId??'uncategorized';
        if(category!=='all'&&category!==productCategory)return null;
        if(!matchesFoodPreferences(product,diet,avoid))return null;
        const names=Object.values(product.name).map(normalized);
        const fields=[...names,...Object.values(product.description).map(normalized),...Object.values(this.sections.get(product.zoneId).name).map(normalized),...Object.values(categoryById.get(productCategory).name).map(normalized),product.shelf.toLowerCase()];
        const joined=fields.join(' ');
        if(!words.every(word=>joined.includes(word)))return null;
        const q=words.join(' '),rank=!q?0:names.some(n=>n===q)?0:names.some(n=>n.startsWith(q))?1:names.some(n=>n.includes(q))?2:3;
        return {product,rank};
      }).filter(Boolean).sort((a,b)=>a.rank-b.rank).map(x=>x.product);
    }
  }
  const catalogue=new ProductCatalog(products,sections),productById=catalogue.byId;
  const search=(query,filter,preferences)=>catalogue.search(query,filter,preferences);
  function samePoint(a,b){return !!a&&!!b&&Math.hypot(a.x-b.x,a.y-b.y)<1e-5;}
  class RouteEngine {
    constructor(floor){
      this.map=floor; this.nodes=new Map(floor.nodes.map(n=>[n.id,n]));this.neighbours=new Map(floor.nodes.map(n=>[n.id,[]]));this.cache=new Map();
      for(const e of floor.edges){
        if(!this.nodes.has(e.from)||!this.nodes.has(e.to)||!Number.isFinite(e.metres)||e.metres<=0)throw Error('Invalid map connection');
        this.neighbours.get(e.from).push({to:e.to,metres:e.metres});
        this.neighbours.get(e.to).push({to:e.from,metres:e.metres});
      }
    }
    atNode(id,precision='exact'){const n=this.nodes.get(id);return n?{nodeId:id,zoneId:n.zoneId,x:n.x,y:n.y,precision}:null;}
    edgeBetween(from,to){return this.neighbours.get(from)?.find(e=>e.to===to)??null;}
    atEdge(from,to,fraction){
      const a=this.nodes.get(from),b=this.nodes.get(to);
      if(!a||!b||!this.edgeBetween(from,to)||!Number.isFinite(fraction)||fraction<0||fraction>1)return null;
      if(fraction<1e-8)return this.atNode(from);
      if(fraction>1-1e-8)return this.atNode(to);
      const zoneId=a.zoneId===b.zoneId?a.zoneId:(a.zoneId==='ENTRY'||b.zoneId==='ENTRY'?(Object.hasOwn(this.map.representatives,'FRONT')?'FRONT':(fraction<.5?a.zoneId:b.zoneId)):(fraction<.5?a.zoneId:b.zoneId));
      return {edge:{fromNodeId:from,toNodeId:to,fraction},zoneId,x:a.x+(b.x-a.x)*fraction,y:a.y+(b.y-a.y)*fraction,precision:'exact'};
    }
    decode(message){
      if(message?.valid!==true||!Object.prototype.hasOwnProperty.call(this.map.representatives,message.zoneId))return null;
      if(message.nodeId!=null&&message.edge!=null)return null;
      let pos;
      if(message.nodeId!=null)pos=this.atNode(message.nodeId);
      else if(message.edge!=null){
        const {fromNodeId,toNodeId,fraction}=message.edge;
        pos=this.atEdge(fromNodeId,toNodeId,fraction);
      }else pos=this.atNode(this.map.representatives[message.zoneId],'zone');
      return pos&&pos.zoneId===message.zoneId?pos:null;
    }
    message(position,observedAtMs){
      const message={zoneId:position.zoneId,observedAtMs,valid:true};
      if(position.precision==='exact'){
        if(position.nodeId)message.nodeId=position.nodeId;
        else message.edge={...position.edge};
      }
      return message;
    }
    pathsFrom(start){
      if(this.cache.has(start))return this.cache.get(start);
      if(!this.nodes.has(start))return new Map();
      const distance=new Map([[start,0]]),previous=new Map(),pending=new Set(this.nodes.keys());
      while(pending.size){
        let closest=null,best=Infinity;
        for(const id of pending){const d=distance.get(id)??Infinity;if(d<best){closest=id;best=d;}}
        if(closest===null)break;
        pending.delete(closest);
        for(const {to,metres} of this.neighbours.get(closest)){
          const candidate=best+metres;
          if(candidate<(distance.get(to)??Infinity)){distance.set(to,candidate);previous.set(to,closest);}
        }
      }
      const results=new Map();
      for(const [destination,metres] of distance){
        const path=[destination];let node=destination;
        while(node!==start){node=previous.get(node);path.push(node);}
        results.set(destination,{nodes:path.reverse(),metres});
      }
      this.cache.set(start,results);return results;
    }
    pathBetween(from,to){return this.pathsFrom(from).get(to)??null;}
    legFrom(position,to){
      if(!position)return null;
      if(position.nodeId){
        const path=this.pathBetween(position.nodeId,to);
        return path?{points:[position,...path.nodes.slice(1).map(id=>this.atNode(id))],metres:path.metres}:null;
      }
      const {fromNodeId,toNodeId,fraction}=position.edge, length=this.edgeBetween(fromNodeId,toNodeId)?.metres;
      if(!Number.isFinite(length))return null;
      const choices=[[fromNodeId,length*fraction],[toNodeId,length*(1-fraction)]].map(([end,offset])=>{
        const tail=this.pathBetween(end,to);
        return tail?{points:[position,...tail.nodes.map(id=>this.atNode(id))],metres:offset+tail.metres}:null;
      }).filter(Boolean).sort((a,b)=>a.metres-b.metres);
      return choices[0]??null;
    }
    buildRoute(position,stops,unreachable=[]){
      const points=[position];let metres=0,current=position,leg=null;
      for(const stop of stops){
        const part=this.legFrom(current,stop.nodeId);
        if(!part)throw Error('Route contains unreachable stop');
        if(!leg)leg=part;
        points.push(...part.points.slice(1));metres+=part.metres;
        current=this.atNode(stop.nodeId);
      }
      return {origin:position,stops,points,metres,leg,unreachable};
    }
    plan(position,remainingProducts){
      const grouped=new Map(),unreachable=[];
      for(const p of remainingProducts){
        if(!this.legFrom(position,p.nodeId)){unreachable.push(p.id);continue;}
        if(!grouped.has(p.nodeId))grouped.set(p.nodeId,[]);
        grouped.get(p.nodeId).push(p.id);
      }
      const stops=[...grouped].map(([nodeId,productIds])=>({nodeId,productIds,zoneId:this.nodes.get(nodeId).zoneId})).sort((a,b)=>a.nodeId.localeCompare(b.nodeId));
      const n=stops.length;
      if(!n)return this.buildRoute(position,[],unreachable);
      if(n>MAX_PRODUCTS)throw Error('Too many distinct destinations');
      const stateCount=1<<n;
      const startDistances=stops.map(s=>this.legFrom(position,s.nodeId).metres);
      const distances=stops.map(a=>stops.map(b=>this.pathBetween(a.nodeId,b.nodeId)?.metres??Infinity));
      const memo=new Float64Array((n+1)*stateCount).fill(-1), choices=new Int8Array(memo.length);
      const best=(from,mask)=>{
        if(!mask)return 0;
        const key=from*stateCount+mask;
        if(memo[key]>=0)return memo[key];
        let cost=Infinity,next=-1;
        for(let i=0;i<n;i++){
          const bit=1<<i;if(!(mask&bit))continue;
          const length=from===n?startDistances[i]:distances[from][i];
          const candidate=length+best(i,mask^bit);
          if(candidate<cost){cost=candidate;next=i;}
        }
        memo[key]=cost;choices[key]=next;return cost;
      };
      let mask=stateCount-1,from=n;best(from,mask);
      const order=[];
      while(mask){const next=choices[from*stateCount+mask];if(next<0)throw Error('No route order');order.push(stops[next]);mask^=1<<next;from=next;}
      return this.buildRoute(position,order,unreachable);
    }
    isOnRoute(position,route){
      if(!route)return false;
      if(route.points.length===1)return samePoint(position,route.points[0]);
      for(let i=1;i<route.points.length;i++){
        const a=route.points[i-1],b=route.points[i],dx=b.x-a.x,dy=b.y-a.y;
        const l2=dx*dx+dy*dy;
        if(l2<1e-12){if(samePoint(position,a))return true;continue;}
        const t=((position.x-a.x)*dx+(position.y-a.y)*dy)/l2;
        if(t>=-1e-6&&t<=1+1e-6&&Math.hypot(position.x-(a.x+t*dx),position.y-(a.y+t*dy))<.1)return true;
      }
      return false;
    }
    advance(leg,budget){
      let at=leg.points[0];
      for(const next of leg.points.slice(1)){
        const length=at.nodeId?this.edgeBetween(at.nodeId,next.nodeId)?.metres:
          this.edgeBetween(at.edge.fromNodeId,at.edge.toNodeId)?.metres*Math.abs((next.nodeId===at.edge.fromNodeId?0:1)-at.edge.fraction);
        if(!Number.isFinite(length)||length<=0){at=next;continue;}
        if(length<=budget){at=next;budget-=length;continue;}
        const portion=budget/length;
        if(at.nodeId)return this.atEdge(at.nodeId,next.nodeId,portion);
        const {fromNodeId,toNodeId,fraction}=at.edge;
        const end=next.nodeId===fromNodeId?0:1;
        return this.atEdge(fromNodeId,toNodeId,fraction+(end-fraction)*portion);
      }
      return at;
    }
  }
  function statusOf(entry){return entry.collected===entry.quantity?'collected':entry.skipped?'skipped':'remaining';}
  class PositionAdapter {
    constructor(planner){this.planner=planner;this.reset();}
    reset(){this.current=null;this.lastGood=null;this.lastObservationAt=-Infinity;this.reason='awaiting';}
    lose(reason='invalid',triggerAt){this.current=null;this.reason=reason;return {kind:'loss',reason,triggerAt,lastGood:this.lastGood};}
    tick(at){
      if(this.current&&at-this.current.observedAtMs>=POSITION_MAX_AGE_MS)return this.lose('stale',this.current.observedAtMs+POSITION_MAX_AGE_MS);
      return null;
    }
    ingest(message,at){
      const observed=message?.observedAtMs;
      if(message?.valid===false){
        if(Number.isSafeInteger(observed)&&observed>=0&&observed<=at)this.lastObservationAt=Math.max(this.lastObservationAt,observed);
        return this.lose('invalid',at);
      }
      if(!Number.isSafeInteger(observed)||observed<0||observed>at)return this.lose('invalidTimestamp',at);
      if(observed<=this.lastObservationAt)return {kind:'ignored',reason:'duplicateOrOutOfOrder'};
      this.lastObservationAt=observed;
      const raw=this.planner.decode(message);
      if(!raw)return this.lose('invalidZone',at);
      if(at-observed>=POSITION_MAX_AGE_MS)return this.lose('staleObservation',at);
      const previous=this.current,pos={...raw,observedAtMs:observed};
      this.current=pos;this.lastGood=pos;this.reason=null;
      return {kind:'valid',position:pos,previous};
    }
  }
  class Trip {
    constructor({planner=new RouteEngine(map),now=Date.now,sharedDevice=true,onEvent=()=>{}}={}){
      this.planner=planner;this.now=now;this.sharedDevice=sharedDevice;this.onEvent=onEvent;this.adapter=new PositionAdapter(planner);this.routeRevision=0;this.lossRevision=0;this.clearTrip();
    }
    get position(){return this.adapter.current;}
    get lastGood(){return this.adapter.lastGood;}
    get lastObservationAt(){return this.adapter.lastObservationAt;}
    set lastObservationAt(value){this.adapter.lastObservationAt=value;}
    snapshotList(){return [...this.entries].map(([id,e])=>({id,quantity:e.quantity,collected:e.collected,status:statusOf(e)}));}
    emit(type,data={},at=this.now()){this.onEvent({type,atMs:at,...data});}
    clearTrip(){this.entries=new Map();this.started=false;this.lastActivityAt=null;this.plan=null;this.offRouteCount=0;this.lastRouteReason=null;}
    resetPosition(){this.adapter.reset();this.plan=null;this.offRouteCount=0;}
    handleLoss(loss,at,wasValid){
      this.plan=null;this.offRouteCount=0;
      if(wasValid||this.started){
        const lossId=++this.lossRevision;
        this.emit('positionUnavailable',{lossId,reason:loss.reason,triggerAtMs:loss.triggerAt,lastValidAtMs:loss.lastGood?.observedAtMs??null,list:this.snapshotList(),started:this.started},at);
      }
    }
    losePosition(at=this.now()){const wasValid=!!this.position;this.handleLoss(this.adapter.lose('invalid',at),at,wasValid);}
    tick(at=this.now()){
      const wasValid=!!this.position,loss=this.adapter.tick(at);
      if(loss)this.handleLoss(loss,at,wasValid);
      if(this.sharedDevice&&this.lastActivityAt!==null&&at-this.lastActivityAt>=IDLE_MS){this.clearTrip();return true;}
      return false;
    }
    ingestPosition(message,at=this.now()){
      this.tick(at);const wasValid=!!this.position,result=this.adapter.ingest(message,at);
      if(result.kind==='ignored')return false;
      if(result.kind==='loss'){this.handleLoss(result,at,wasValid);return false;}
      const {position:pos,previous}=result;
      if(!this.started)return true;
      if(previous&&!samePoint(previous,pos))this.lastActivityAt=at;
      if(!previous||!this.plan){this.replan('recovered',at);return true;}
      if(this.planner.isOnRoute(pos,this.plan)){
        this.offRouteCount=0;
        if(!samePoint(this.plan.origin,pos)||this.plan.origin.precision!==pos.precision)this.plan=this.planner.buildRoute(pos,this.plan.stops,this.plan.unreachable);
      }else if(++this.offRouteCount>=2)this.replan('departure',at);
      return true;
    }
    replan(reason,at=this.now()){
      if(!this.position||!this.started){this.plan=null;return;}
      const remaining=[];
      for(const [id,entry] of this.entries)if(statusOf(entry)==='remaining')remaining.push(productById.get(id));
      const requestId=++this.routeRevision;
      this.emit('routeRequested',{requestId,reason,triggerAtMs:at,start:{...this.position},list:this.snapshotList(),previousRoute:this.plan?{metres:this.plan.metres,stops:this.plan.stops}:null},at);
      this.plan=this.planner.plan(this.position,remaining);this.offRouteCount=0;this.lastRouteReason=reason;
      this.emit('routeComputed',{requestId,reason,route:this.plan,list:this.snapshotList()},this.now());
    }
    activity(at=this.now()){this.tick(at);this.lastActivityAt=at;}
    changed(at,reason='listChanged'){this.lastActivityAt=at;this.emit('listChanged',{reason,list:this.snapshotList()},at);if(this.started&&this.position)this.replan(reason,at);}
    setQuantity(id,quantity,at=this.now()){
      this.tick(at);
      if(!productById.has(id))return 'unknownProduct';
      if(!Number.isInteger(quantity)||quantity<0||quantity>MAX_QUANTITY)return 'quantityLimit';
      const old=this.entries.get(id);
      if(quantity===0){if(this.entries.delete(id))this.changed(at,'remove');return null;}
      if(!old&&this.entries.size>=MAX_PRODUCTS)return 'listFull';
      if(old&&quantity<old.collected)return 'belowCollected';
      if(old?.quantity===quantity)return null;
      this.entries.set(id,{quantity,collected:old?.collected??0,skipped:old?.skipped===true&&quantity>(old?.collected??0)});
      this.changed(at,old?'quantity':'add');return null;
    }
    status(id){const e=this.entries.get(id);return e?statusOf(e):null;}
    canCollect(productId){
      const p=productById.get(productId);
      if(!p||!this.started||!this.position||this.offRouteCount>0||this.status(productId)!=='remaining')return false;
      return this.position.precision==='zone'?this.position.zoneId===p.zoneId:this.position.nodeId===p.nodeId;
    }
    changeStatus(id,action,at=this.now()){
      this.tick(at);const entry=this.entries.get(id);
      if(!entry||!this.started)return 'startFirst';
      const status=statusOf(entry);
      if(action==='collect'&&status==='remaining'){
        if(!this.canCollect(id))return 'reachShelf';
        entry.collected=entry.quantity;entry.skipped=false;
      }else if(action==='skip'&&status==='remaining')entry.skipped=true;
      else if(action==='resume'&&status==='skipped')entry.skipped=false;
      else return null;
      this.changed(at,action);return null;
    }
    start(at=this.now()){
      this.tick(at);
      let error=null;
      const remaining=[...this.entries].filter(([,e])=>statusOf(e)==='remaining');
      if(!remaining.length)error='emptyList';
      else if(!this.position)error='needPosition';
      else if(!remaining.some(([id])=>this.planner.legFrom(this.position,productById.get(id).nodeId)))error='noReachable';
      if(error){this.emit('startRejected',{reason:error,list:this.snapshotList()},at);return error;}
      this.started=true;this.lastActivityAt=at;this.replan('started',at);return null;
    }
    view(){
      const items=[...this.entries].map(([id,e])=>({product:productById.get(id),...e,status:statusOf(e)}));
      const nextStop=this.plan?.stops[0]??null;
      const nextProduct=nextStop?productById.get(nextStop.productIds[0]):null;
      return {items,started:this.started,position:this.position,lastGood:this.lastGood,positionReason:this.adapter.reason,routeRevision:this.routeRevision,lossRevision:this.lossRevision,plan:this.plan,leg:this.plan?.leg??null,nextStop,nextProduct,pendingDeparture:this.offRouteCount>0,lastRouteReason:this.lastRouteReason,
        canCollect:!!nextProduct&&this.canCollect(nextProduct.id),
        estimatedFils:items.reduce((sum,i)=>sum+i.quantity*i.product.priceFils,0),
        totalUnits:items.reduce((sum,i)=>sum+i.quantity,0),
        collectedUnits:items.reduce((sum,i)=>sum+i.collected,0),
        remainingUnits:items.reduce((sum,i)=>sum+(i.status==='remaining'?i.quantity-i.collected:0),0)
      };
    }
  }
  class AutomaticPositionSource {
    constructor(trip,{speed=2.4}={}){
      this.trip=trip;this.planner=trip.planner;this.speed=speed;this.location=this.planner.atNode('ENTRY');this.running=false;this.lastTick=null;
    }
    start(at=Date.now()){this.running=true;this.lastTick=at;this.trip.ingestPosition(this.planner.message(this.location,at),at);}
    stop(){this.running=false;}
    invalidate(at=Date.now()){this.stop();this.trip.ingestPosition({zoneId:null,observedAtMs:at,valid:false},at);}
    step(at){
      if(!this.running)return;
      const elapsed=Math.min(.3,Math.max(0,(at-this.lastTick)/1000));this.lastTick=at;
      const view=this.trip.view();
      if(view.started&&view.position&&view.leg&&!view.pendingDeparture&&view.position.precision==='exact'){
        this.location=this.planner.advance(view.leg,elapsed*this.speed);
      }
      this.trip.ingestPosition(this.planner.message(this.location,at),at);
    }
  }
  class ScriptedPositionSource {
    constructor(trip,{intervalMs=1000,zoneId='ENTRY',onObservation=()=>{}}={}){
      this.trip=trip;this.intervalMs=intervalMs;this.zoneId=zoneId;this.onObservation=onObservation;this.running=false;this.lastSent=null;
    }
    setZone(zoneId){
      if(!Object.hasOwn(this.trip.planner.map.representatives,zoneId))throw Error('Unknown scripted zone');
      this.zoneId=zoneId;
    }
    send(message,at){const accepted=this.trip.ingestPosition(message,at);this.onObservation(message,accepted,at);return accepted;}
    start(at=Date.now()){this.running=true;this.lastSent=at;return this.send({zoneId:this.zoneId,observedAtMs:at,valid:true},at);}
    stop(){this.running=false;}
    invalidate(at=Date.now()){this.stop();return this.send({zoneId:null,observedAtMs:at,valid:false},at);}
    step(at){
      if(!this.running||at-this.lastSent<this.intervalMs)return false;
      this.lastSent=at;return this.send({zoneId:this.zoneId,observedAtMs:at,valid:true},at);
    }
  }
  const isNonFood=product=>nonFoodCategories.has(product.categoryId);
  return {dataset,defaultDataset:validateDataset(defaultDataset),validateDataset,map,products,productById,sections,categories,categoryById,allergens,isNonFood,matchesFoodPreferences,search,ProductCatalog,catalogue,RouteEngine,Trip,PositionAdapter,ScriptedPositionSource,RoutePlanner:RouteEngine,TripController:Trip,AutomaticPositionSource,statusOf,MAX_PRODUCTS,MAX_QUANTITY,POSITION_MAX_AGE_MS,IDLE_MS,UNITS_PER_METRE,samePoint};
}
