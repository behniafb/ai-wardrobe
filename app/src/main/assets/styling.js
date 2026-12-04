/* Shared styling context and bounded metadata. No images, credentials or network. */
(function(root){'use strict';
const C=typeof module!=='undefined'?require('./core.js'):root.WardrobeCore;
const text=value=>typeof value==='string'?value.trim().slice(0,160):'';
const list=value=>(Array.isArray(value)?value:[value]).flatMap(value=>typeof value==='string'?value.split(/[,;|]/):[]).map(text).filter(Boolean);
const first=value=>list(value)[0]||'';
function ids(value){if(value===undefined||value==='')return [];if(!Array.isArray(value)||!value.every(C.validId))throw Error('Choose valid clothing selections.');return [...new Set(value)];}
function celsius(value,unit='C'){if(value===''||value===undefined||value===null)return null;const number=Number(value);if(!Number.isFinite(number))return null;const result=unit==='F'?(number-32)*5/9:number;return result>=-100&&result<=70?Math.round(result*100)/100:null;}
function resolveContext(state,overrides={},weather=null){
 const p=state.profile||{},value=(key,fallback)=>text(overrides[key])||text(fallback),date=overrides.date||C.dateKey();
 if(!C.validDate(date))throw Error('Choose a valid outfit date.');
 const summary=weather&&weather.date===date?{date}:null;
 if(summary){for(const key of ['temperatureC','apparentTemperatureC','temperatureMinC','temperatureMaxC','precipitationProbability','windSpeedKmh','fetchedAt'])if(typeof weather[key]==='number'&&Number.isFinite(weather[key]))summary[key]=weather[key];for(const key of ['condition','source'])if(text(weather[key]))summary[key]=text(weather[key]);}
 const requested=celsius(overrides.temperature,overrides.temperatureUnit||p.units),forecast=celsius(summary?.apparentTemperatureC??summary?.temperatureC),manual=celsius(p.temperature,p.units);
 if(overrides.temperature!==undefined&&overrides.temperature!==''&&requested===null)throw Error('Enter a valid temperature.');
 const temperature=requested??forecast??manual;
 return {date,occasion:value('occasion',first(p.occasions)),style:value('style',p.styles),color:value('color',''),season:value('season',p.season),formality:value('formality',p.formality),favoriteColors:list(overrides.favoriteColors??p.colors),avoidColors:list(overrides.avoidColors??p.avoid),temperature:temperature??'',temperatureUnit:'C',temperatureSource:requested!==null?'manual':forecast!==null?'weather':manual!==null?'manual':'unavailable',includeIds:ids(overrides.includeIds),avoidIds:ids(overrides.avoidIds),weather:summary};
}
function pool(state,context){return state.items.filter(i=>C.eligible(i)&&C.slots.includes(C.slotOf(i.category))&&!(context.avoidIds||[]).includes(i.id));}
function preflight(state,context={}){
 const include=ids(context.includeIds),avoid=ids(context.avoidIds),items=pool(state,context),counts=Object.fromEntries(C.slots.map(slot=>[slot,items.filter(i=>C.slotOf(i.category)===slot).length])),missing=['Top','Bottom','Shoes'].filter(slot=>!counts[slot]);
 let message='';const slots=new Set();
 for(const id of include){const item=state.items.find(i=>i.id===id);if(!item||!C.eligible(item)||avoid.includes(id)){message='An included garment is unavailable, Old, missing or also avoided. Update the selection before generating.';break;}const slot=C.slotOf(item.category);if(!C.slots.includes(slot)||slots.has(slot)){message='Choose at most one included garment per clothing slot.';break;}slots.add(slot);}
 if(!message&&missing.length)message='Add or mark Ready a '+missing.map(slot=>slot==='Top'?'top':slot==='Bottom'?'bottom':'pair of shoes').join(', ')+' before generating outfits. Old clothes can be chosen in the manual outfit builder.';
 return {ok:!message,missing,counts,message};
}
function candidates(state,context={},limit=200,budget=12000){
 const checked=preflight(state,context);if(!checked.ok)throw Error(checked.message);
 const maximum=Math.max(5,Math.min(200,Math.floor(Number(limit)||200))),items=pool(state,context),selected=[],seen=new Set();
 const add=item=>{if(item&&!seen.has(item.id)&&selected.length<maximum){selected.push(item);seen.add(item.id);}};
 for(const id of context.includeIds||[])add(items.find(i=>i.id===id));
 const matches=(value,terms)=>{const haystack=(' '+String(value||'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ')+' ');return list(terms).some(term=>haystack.includes(' '+term.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ')+' '));};
 const ranks=new Map();function rank(item){if(ranks.has(item.id))return ranks.get(item.id);let score=C.score(item);if(matches([item.style,item.occasions,item.season,item.formality].join(' '),[context.style,context.occasion,context.season,context.formality]))score+=6;if(matches([item.color,item.secondaryColors].join(' '),context.favoriteColors))score+=6;if(matches([item.color,item.secondaryColors].join(' '),context.avoidColors))score-=24;ranks.set(item.id,score);return score;}
 const groups=C.slots.map(slot=>items.filter(i=>C.slotOf(i.category)===slot).sort((a,b)=>rank(b)-rank(a)||a.name.localeCompare(b.name))),maxLength=Math.max(...groups.map(group=>group.length));
 for(let row=0;row<maxLength&&selected.length<maximum;row++)for(const group of groups)add(group[row]);
 const fields=['id','name','category','status','color','secondaryColors','material','pattern','style','season','formality','occasions','lastWorn'];
 const metadata=selected.map(item=>Object.fromEntries(fields.map(key=>[key,text(item[key])]))),required=new Set(context.includeIds||[]);
 for(const slot of ['Top','Bottom','Shoes']){const item=metadata.find(item=>C.slotOf(item.category)===slot);if(item)required.add(item.id);}
 const maximumBytes=Math.max(1,Math.floor(Number(budget)||12000)),size=()=>new TextEncoder().encode(JSON.stringify(metadata)).byteLength;
 while(size()>maximumBytes){let remove=-1;for(let i=metadata.length-1;i>=0;i--)if(!required.has(metadata[i].id)){remove=i;break;}if(remove<0)throw Error('Selected clothing details are too large for one AI request. Shorten descriptions or select fewer required garments.');metadata.splice(remove,1);}
 return metadata;
}
function outfitSchema(allowedIds){
 const allowed=[...new Set(allowedIds)].filter(C.validId);if(!allowed.length)throw Error('No eligible garments are available.');
 const item={type:'object',properties:{name:{type:'string'},itemIds:{type:'array',items:{type:'string',enum:allowed}},reason:{type:'string'}},required:['name','itemIds','reason'],additionalProperties:false};
 return {type:'json_schema',json_schema:{name:'wardrobe_outfits',strict:true,schema:{type:'object',properties:{outfits:{type:'array',items:item}},required:['outfits'],additionalProperties:false}}};
}
const api={resolveContext,candidates,preflight,outfitSchema,celsius};if(typeof module!=='undefined')module.exports=api;else root.WardrobeStyling=api;
})(globalThis);
