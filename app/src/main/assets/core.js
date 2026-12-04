/* Dependency-free domain logic, shared by Android and browser. */
(function(root){'use strict';
const statuses=['Ready','Worn','Old','Dirty','Washing','Drying','Needs Repair'];
const categories=['Tops','Shirts','T-shirts','Sweaters & hoodies','Jackets & coats','Trousers','Jeans','Shorts','Shoes','Accessories','Other'];
const slots=['Top','Bottom','Shoes','Outerwear','Accessories'];
const slotOf=c=>['Tops','Shirts','T-shirts','Sweaters & hoodies'].includes(c)?'Top':['Trousers','Jeans','Shorts'].includes(c)?'Bottom':c==='Shoes'?'Shoes':c==='Jackets & coats'?'Outerwear':c==='Accessories'?'Accessories':'Other';
const eligible=i=>!!i&&['Ready','Worn'].includes(i.status);
const wearable=i=>!!i&&['Ready','Worn','Old'].includes(i.status);
const id=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
const dateKey=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const empty=()=>({version:1,items:[],outfits:[],plans:[],wears:[],feedback:[],drafts:[],profile:{name:'',styles:'',colors:'',avoid:'',formality:'',occasions:'',season:'',location:'',temperature:'',units:'C',notes:'',measurements:''},settings:{provider:'groq',aiEnabled:false,groqFreeConfirmed:false},onboarded:false});
const item=(x={})=>({id:id(),name:'',category:'Other',status:'Ready',brand:'',color:'',secondaryColors:'',material:'',pattern:'',style:'',season:'',formality:'',occasions:'',price:'',purchaseDate:'',notes:'',images:[],lastWorn:'',...x});
const outfit=(x={})=>({id:id(),name:'Untitled outfit',itemIds:[],occasion:'',style:'',season:'',tags:'',notes:'',photos:[],...x});
const itemsOf=(o,s)=>o.itemIds.map(k=>s.items.find(i=>i.id===k)).filter(Boolean);
const availableOutfit=(o,s)=>Array.isArray(o?.itemIds)&&new Set(o.itemIds).size===o.itemIds.length&&o.itemIds.every(k=>wearable(s.items.find(i=>i.id===k)))&&['Top','Bottom','Shoes'].every(slot=>itemsOf(o,s).some(i=>slotOf(i.category)===slot));
const validId=x=>typeof x==='string'&&x.length>0&&x.length<=160&&!/[^A-Za-z0-9_.:-]/.test(x);
function validDate(x){if(typeof x!=='string'||x.length!==10||!/^\d{4}-\d{2}-\d{2}$/.test(x))return false;const [y,m,d]=x.split('-').map(Number),dt=new Date(0);dt.setUTCFullYear(y,m-1,d);return y>0&&dt.getUTCFullYear()===y&&dt.getUTCMonth()===m-1&&dt.getUTCDate()===d;}
function weatherLocation(value){if(!value||typeof value!=='object'||Array.isArray(value)||typeof value.name!=='string'||!value.name.trim()||value.name.length>100||typeof value.latitude!=='number'||!Number.isFinite(value.latitude)||Math.abs(value.latitude)>90||typeof value.longitude!=='number'||!Number.isFinite(value.longitude)||Math.abs(value.longitude)>180)return null;const result={name:value.name.trim(),latitude:value.latitude,longitude:value.longitude};for(const key of ['country','admin1','timezone']){if(value[key]!==undefined&&(typeof value[key]!=='string'||value[key].length>100))return null;result[key]=value[key]||'';}if(result.timezone)try{new Intl.DateTimeFormat('en',{timeZone:result.timezone});}catch{return null;}if(value.id!==undefined){const key=typeof value.id==='number'&&Number.isSafeInteger(value.id)?String(value.id):value.id;if(!validId(key))return null;result.id=key;}return result;}
const score=i=>(i.status==='Ready'?100:30)+(i.lastWorn?Math.min(14,Math.max(0,(Date.now()-Date.parse(i.lastWorn))/86400000)):14);
function recommend(s,offset=0,prefs={}){
 const defaults=s.profile||{},value=(key,fallback)=>prefs[key]!==undefined&&prefs[key]!==''?prefs[key]:fallback;
 prefs={...prefs,occasion:value('occasion',String(defaults.occasions||'').split(',')[0].trim()),style:value('style',defaults.styles||''),color:value('color',''),season:value('season',defaults.season||''),formality:value('formality',defaults.formality||''),favoriteColors:value('favoriteColors',defaults.colors||''),avoidColors:value('avoidColors',defaults.avoid||'')};
 const pool=s.items.filter(eligible).filter(i=>!(prefs.avoidIds||[]).includes(i.id));
 const sorted=slot=>pool.filter(i=>slotOf(i.category)===slot).sort((a,b)=>(score(b)+match(b))-(score(a)+match(a))||a.name.localeCompare(b.name));
 const normalized=x=>String(x||'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim(),terms=x=>(Array.isArray(x)?x:[x]).flatMap(value=>String(value||'').split(/[,;|]/)).map(normalized).filter(Boolean),contains=(text,values)=>values.some(term=>(' '+text+' ').includes(' '+term+' ')),preferences=[prefs.occasion,prefs.style,prefs.color,prefs.season,prefs.formality].map(terms),favorites=terms(prefs.favoriteColors),avoided=terms(prefs.avoidColors),matches=new Map();
 function match(i){if(matches.has(i.id))return matches.get(i.id);const text=normalized([i.style,i.occasions,i.color,i.secondaryColors,i.season,i.formality].join(' ')),colors=normalized([i.color,i.secondaryColors].join(' '));let result=preferences.filter(values=>contains(text,values)).length*6;result+=contains(colors,favorites)?6:0;result-=contains(colors,avoided)?24:0;if(prefs.weather?.precipitationProbability>=50&&slotOf(i.category)==='Outerwear'&&/waterproof|water resistant|rain/i.test([i.name,i.material,i.notes].join(' ')))result+=8;result+=(prefs.includeIds||[]).includes(i.id)*40;matches.set(i.id,result);return result;}
 const main=['Top','Bottom','Shoes'].map(slot=>{const options=sorted(slot);const required=options.filter(i=>(prefs.includeIds||[]).includes(i.id));return required.length?required:options;});if(main.some(a=>!a.length))return null;
 const combos=[];for(const a of main[0].slice(0,12))for(const b of main[1].slice(0,12))for(const c of main[2].slice(0,12)){const arr=[a,b,c];combos.push({arr,score:arr.reduce((v,i)=>v+score(i)+match(i),0)});}
 combos.sort((a,b)=>b.score-a.score);const best=combos[Math.floor(Math.max(0,Number(offset)||0))%combos.length].arr;
 const raw=prefs.temperature!==undefined&&prefs.temperature!==''?prefs.temperature:defaults.temperature,units=prefs.temperature!==undefined&&prefs.temperature!==''?(prefs.temperatureUnit||defaults.units):defaults.units,cold=raw!==''&&raw!==undefined&&raw!==null?Number(raw):NaN,coldC=units==='F'?(cold-32)*5/9:cold;if(Number.isFinite(coldC)&&(coldC<15||prefs.weather?.precipitationProbability>=50)){const outer=sorted('Outerwear')[0];if(outer)best.push(outer);}for(const id of prefs.includeIds||[]){const chosen=pool.find(i=>i.id===id);if(!chosen)return null;const slot=slotOf(chosen.category);if(['Outerwear','Accessories'].includes(slot)){const at=best.findIndex(i=>slotOf(i.category)===slot);if(at>=0)best[at]=chosen;else best.push(chosen);}}if((prefs.includeIds||[]).some(id=>!best.some(i=>i.id===id)))return null;
 return outfit({id:'suggestion-'+best.map(i=>i.id).join('-'),name:prefs.occasion?`${prefs.occasion} essentials`:'Everyday essentials',itemIds:best.map(i=>i.id),occasion:prefs.occasion||'Everyday',style:prefs.style||'Versatile',notes:'Local recommendation from available clothes. Ready items are preferred; recently worn items are still eligible.'});
}
function wear(s,o,choices={},date=dateKey()){if(!availableOutfit(o,s))throw Error('The outfit is incomplete or an item is unavailable. Replace it or change its status before wearing.');if(!validDate(date))throw Error('Choose a valid wear date.');const w={id:id(),outfitId:o.id,itemIds:[...o.itemIds],date};s.wears.push(w);s.items=s.items.map(i=>o.itemIds.includes(i.id)?{...i,lastWorn:date,status:statuses.includes(choices[i.id])?choices[i.id]:i.status==='Old'?'Old':'Worn'}:i);return w;}
function removeItem(s,itemId){s.items=s.items.filter(i=>i.id!==itemId);s.outfits=s.outfits.map(o=>({...o,itemIds:o.itemIds.filter(k=>k!==itemId)}));/* Keep saved looks, real photos, plans and historical wear snapshots for repair/reuse. */}
function safeImage(x){if(typeof x!=='string'||x.length>16*1024*1024||!/^data:image\/(jpeg|png|webp|gif);base64,/.test(x))return false;const payload=x.slice(x.indexOf(',')+1);return payload.length>0&&payload.length%4===0&&payload===payload.trim()&&/^[A-Za-z0-9+/]+={0,2}$/.test(payload);}
const clone=x=>JSON.parse(JSON.stringify(x));
function exportData(s,includeImages=true){const projection={version:s.version,items:includeImages?s.items:s.items.map(i=>({...i,images:[],...(i.originalImages?{originalImages:[]}:{} )})),outfits:includeImages?s.outfits:s.outfits.map(o=>({...o,photos:[]})),plans:s.plans,wears:s.wears,feedback:s.feedback,profile:s.profile};const location=weatherLocation(s.weather?.location);if(location)projection.weather={location};return clone(projection);}
function mergeRecord(kind,local,record){let r={...local,...record};if(kind==='items'){r=item(r);if(local&&(!record.images||!record.images.length))r.images=local.images||[];if(local&&(!record.originalImages||!record.originalImages.length)&&local.originalImages)r.originalImages=local.originalImages;}if(kind==='outfits'){r=outfit(r);if(local&&(!record.photos||!record.photos.length))r.photos=local.photos||[];}if(kind==='drafts')r.item=mergeRecord('items',local?.item,record.item||{});return r;}
function validateImport(data,current=empty()){
 const errors=[],warn=[],changes=[];let unchanged=0;
 const object=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
 if(!object(data))return {errors:['Expected an object with wardrobe data.'],warn,changes,unchanged};
 if(data.version!==1)errors.push('Unsupported schema version. Expected version: 1.');
 const keys=['items','outfits','plans','wears','feedback','drafts'],incoming={},seen={};
 const text=(r,fields,label)=>{for(const f of fields)if(r[f]!==undefined&&(typeof r[f]!=='string'||r[f].length>20000))errors.push(label+': '+f+' must be text of at most 20000 characters.');};
 const ids=x=>Array.isArray(x)&&x.every(validId)&&new Set(x).size===x.length;
 for(const k of keys){
  incoming[k]=data[k]===undefined?[]:data[k];seen[k]=new Set();
  if(!Array.isArray(incoming[k])){errors.push(k+' must be an array.');incoming[k]=[];}
  if(incoming[k].length>10000){errors.push(k+' exceeds 10000 records.');incoming[k]=[];}
  for(const r of incoming[k]){
   if(!object(r)||!validId(r.id)){errors.push(k+': each record needs a safe stable ID (letters, digits, dot, underscore, colon or hyphen).');continue;}
   if(seen[k].has(r.id))errors.push(k+': duplicate ID '+r.id);seen[k].add(r.id);
   const label=k+' '+r.id;
   if(k==='items'){
    text(r,['name','brand','color','secondaryColors','material','pattern','style','season','formality','occasions','price','purchaseDate','notes','lastWorn'],label);
    if(typeof r.name!=='string'||!r.name.trim())errors.push(label+': name required.');
    if(!categories.includes(r.category))errors.push(label+': invalid category.');
    if(!statuses.includes(r.status))errors.push(label+': invalid status.');
    for(const f of ['purchaseDate','lastWorn'])if(r[f]!==undefined&&r[f]!==''&&!validDate(r[f]))errors.push(label+': invalid '+f+' date.');
    if(r.images!==undefined&&(!Array.isArray(r.images)||!r.images.every(safeImage)))errors.push(label+': invalid images.');if(r.originalImages!==undefined&&(!Array.isArray(r.originalImages)||!r.originalImages.every(safeImage)))errors.push(label+': invalid original images.');
   }else if(k==='outfits'){
    text(r,['name','occasion','style','season','tags','notes'],label);
    if(typeof r.name!=='string'||!r.name.trim()||!ids(r.itemIds))errors.push(label+': name and unique safe item IDs required.');
    if(r.photos!==undefined&&(!Array.isArray(r.photos)||!r.photos.every(safeImage)))errors.push(label+': invalid photos.');
   }else if(k==='plans'){
    text(r,['occasion','notes'],label);
    if(!validDate(r.date)||!validId(r.outfitId))errors.push(label+': valid date and outfit ID required.');
   }else if(k==='wears'){
    if(!validDate(r.date)||!validId(r.outfitId)||!ids(r.itemIds)||!r.itemIds.length)errors.push(label+': valid date, outfit ID and unique item IDs required.');
   }else if(k==='feedback'){
    text(r,['comfort','style','confidence','reactions','notes'],label);
    if(!validDate(r.date)||!validId(r.wearId)||!['string','number'].includes(typeof r.rating)||!['1','2','3','4','5'].includes(String(r.rating)))errors.push(label+': valid date, wear ID and rating from 1 to 5 required.');
   }else if(k==='drafts'){
    text(r,['error'],label);
    if(!['pending','failed','suggested','confirmed'].includes(r.status)||!object(r.item))errors.push(label+': valid draft status and clothing item required.');
    else {
     const draftItem={...r.item};
     if(['pending','failed'].includes(r.status)&&draftItem.name==='')draftItem.name='Pending photo review';
     const checked=validateImport({version:1,items:[draftItem]});
     errors.push(...checked.errors.map(e=>label+': '+e));
    }
   }
  }
 }
 const itemIds=new Set([...current.items.map(i=>i.id),...seen.items]),outfitIds=new Set([...current.outfits.map(i=>i.id),...seen.outfits]),wearIds=new Set([...current.wears.map(i=>i.id),...seen.wears]);
 for(const o of incoming.outfits)if(object(o)&&Array.isArray(o.itemIds))for(const k of o.itemIds)if(!itemIds.has(k))errors.push('Outfit '+o.id+': missing item '+k);
 for(const p of incoming.plans)if(object(p)&&validId(p.outfitId)&&!outfitIds.has(p.outfitId))errors.push('Plan '+p.id+': missing outfit '+p.outfitId);
 for(const f of incoming.feedback)if(object(f)&&validId(f.wearId)&&!wearIds.has(f.wearId))errors.push('Feedback '+f.id+': missing wear '+f.wearId);
 const draftItemIds=new Set();for(const d of incoming.drafts)if(object(d)&&object(d.item)&&validId(d.item.id)){if(draftItemIds.has(d.item.id)||itemIds.has(d.item.id))errors.push('Draft '+d.id+': clothing ID is already in use.');draftItemIds.add(d.item.id);}
 // Wear item IDs are historical snapshots: deleting clothes must not erase the history or make backups unreadable.
 if(incoming.wears.some(w=>object(w)&&(!outfitIds.has(w.outfitId)||Array.isArray(w.itemIds)&&w.itemIds.some(k=>!itemIds.has(k)))))warn.push('Some wear records reference deleted clothing or outfits; historical IDs will be preserved.');
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 for(const k of keys)for(const r of incoming[k]){if(!object(r)||!validId(r.id))continue;const local=(current[k]||[]).find(i=>i.id===r.id);if(local&&same(local,mergeRecord(k,local,r))){unchanged++;continue;}changes.push({kind:k,id:r.id,type:local?'update':'new',local,record:r});}
 if(data.profile!==undefined){if(object(data.profile)){text(data.profile,Object.keys(empty().profile),'Profile');if(data.profile.units!==undefined&&!['C','F'].includes(data.profile.units))errors.push('Invalid temperature units.');if(!same(current.profile,{...current.profile,...data.profile}))changes.push({kind:'profile',id:'profile',type:'update',local:current.profile,record:data.profile});}else errors.push('Profile must be an object.');}
 if(data.weather!==undefined){if(!object(data.weather))errors.push('Weather must be an object.');else if(data.weather.location!==undefined){const location=weatherLocation(data.weather.location),local=weatherLocation(current.weather?.location);if(!location)errors.push('Weather location needs a valid city and coordinates.');else if(!same(local,location))changes.push({kind:'weather',id:'weather',type:local?'update':'new',local:local?{location:local}:{},record:{location}});}}
 if(!changes.length&&!errors.length)warn.push('No new or changed records.');return {errors,warn,changes,unchanged};
}
function applyImport(s,preview,choices={}){
 if(preview.errors.length)throw Error('Resolve validation errors first.');const next=clone(s);
 for(const c of preview.changes){if(choices[c.kind+':'+c.id]==='local')continue;if(c.kind==='profile'){next.profile={...next.profile,...clone(c.record)};continue;}if(c.kind==='weather'){const location=weatherLocation(c.record.location);if(!location)throw Error('Choose a valid weather location.');const old=next.weather?.location,samePlace=old&&old.latitude===location.latitude&&old.longitude===location.longitude&&old.timezone===location.timezone;next.weather={...(samePlace?next.weather:{}),location};continue;}const i=next[c.kind].findIndex(x=>x.id===c.id),r=mergeRecord(c.kind,i<0?undefined:next[c.kind][i],clone(c.record));if(i<0)next[c.kind].push(r);else next[c.kind][i]=r;}
 const final=validateImport({...exportData(next),drafts:next.drafts});if(final.errors.length)throw Error('The merged data is invalid: '+final.errors[0]);return next;
}
function toYAML(data){/* JSON flow-style is valid YAML 1.2, but emit readable block YAML for the supported schema. */
 function scalar(v){return JSON.stringify(v??null);}
 function block(v,depth){const sp=' '.repeat(depth);if(Array.isArray(v)){if(!v.length)return sp+'[]';return v.map(x=>typeof x==='object'&&x!==null?sp+'-\n'+block(x,depth+2):sp+'- '+scalar(x)).join('\n');}if(v&&typeof v==='object'){const entries=Object.entries(v);if(!entries.length)return sp+'{}';return entries.map(([k,x])=>x&&typeof x==='object'&&(Array.isArray(x)?x.length:Object.keys(x).length)?sp+k+':\n'+block(x,depth+2):sp+k+': '+scalar(x)).join('\n');}return sp+scalar(v);}
 return block(data,0)+'\n';}
function fromYAML(text){
 try{return JSON.parse(text);}catch{}
 if(/^[ \t]*\t/m.test(text))throw Error('YAML indentation must use spaces.');
 const rows=text.split(/\r?\n/).filter(l=>l.trim()&&!l.trim().startsWith('#')&&!['---','...'].includes(l.trim())).map(l=>({n:l.match(/^ */)[0].length,s:l.trim()}));let at=0;
 function val(s){if(!s)return null;try{return JSON.parse(s);}catch{}if(s.startsWith("'")&&s.endsWith("'"))return s.slice(1,-1).replace(/''/g,"'");if(/^[-]?\d+(\.\d+)?$/.test(s))return Number(s);if(/^(true|false|null|~)$/i.test(s))return s==='~'?null:JSON.parse(s.toLowerCase());if(/^[!&*|>\[\{"']/.test(s))throw Error('Unsupported YAML syntax; use the app export format.');return s.replace(/\s+#.*$/,'');}
 function put(out,key,value){if(['__proto__','constructor','prototype'].includes(key))throw Error('Invalid YAML mapping.');if(Object.hasOwn(out,key))throw Error('Duplicate YAML key.');out[key]=value;}
 function parse(depth){
  if(depth>64)throw Error('YAML nesting is too deep.');if(at>=rows.length)return null;
  const arr=rows[at].s==='-'||rows[at].s.startsWith('- '),out=arr?[]:{};
  while(at<rows.length&&rows[at].n===depth){const r=rows[at++].s;
   if(arr){
    if(r!=='-'&&!r.startsWith('- '))throw Error('Invalid YAML list.');const s=r.slice(1).trim();
    if(!s)out.push(at<rows.length&&rows[at].n>depth?parse(rows[at].n):null);
    else if(/^[A-Za-z_][\w-]*:/.test(s)){
     const m=s.match(/^([\w-]+):\s*(.*)$/),obj={};
     const value=m[2]?val(m[2]):at<rows.length&&rows[at].n>depth+2?parse(rows[at].n):null;put(obj,m[1],value);
     if(at<rows.length&&rows[at].n>depth){if(rows[at].n!==depth+2)throw Error('Unsupported YAML indentation.');const rest=parse(rows[at].n);if(!rest||Array.isArray(rest)||typeof rest!=='object')throw Error('Invalid YAML mapping.');for(const [k,v] of Object.entries(rest))put(obj,k,v);}
     out.push(obj);
    }else out.push(val(s));
   }else{const m=r.match(/^([\w-]+):\s*(.*)$/);if(!m)throw Error('Invalid YAML mapping.');put(out,m[1],m[2]?val(m[2]):at<rows.length&&rows[at].n>depth?parse(rows[at].n):null);}
  }return out;
 }
 if(!rows.length)throw Error('Empty YAML file.');const o=parse(rows[0].n);if(at!==rows.length)throw Error('Unsupported YAML indentation.');return o;
}
function aiOutfit(result,s,prefs={}){const ids=Array.isArray(result?.itemIds)?result.itemIds:[];if(ids.length<3||new Set(ids).size!==ids.length||!ids.every(k=>validId(k)&&eligible(s.items.find(i=>i.id===k))))throw Error('AI returned an invalid or unavailable item. Use local suggestions or retry.');const ss=ids.map(k=>slotOf(s.items.find(i=>i.id===k).category));if(!['Top','Bottom','Shoes'].every(k=>ss.includes(k))||ss.some(k=>!slots.includes(k))||new Set(ss).size!==ss.length)throw Error('AI returned an incomplete outfit or repeated clothing slot.');if((prefs.avoidIds||[]).some(k=>ids.includes(k))||(prefs.includeIds||[]).some(k=>!ids.includes(k)))throw Error('AI did not honor the selected clothing preferences.');return outfit({name:String(result.name||'AI outfit').slice(0,80),itemIds:[...ids],notes:String(result.reason||'').slice(0,800),occasion:prefs.occasion||'',style:prefs.style||''});}
const api={statuses,categories,slots,slotOf,eligible,wearable,id,dateKey,validId,validDate,weatherLocation,empty,item,outfit,itemsOf,availableOutfit,score,recommend,wear,removeItem,safeImage,exportData,validateImport,applyImport,toYAML,fromYAML,aiOutfit};if(typeof module!=='undefined')module.exports=api;else root.WardrobeCore=api;
})(globalThis);
