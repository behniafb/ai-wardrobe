const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../app/src/main/assets/core.js'),S=require('../app/src/main/assets/styling.js');
const PHOTO='data:image/png;base64,AAAA';
function fixture(){const s=C.empty();s.items=[C.item({id:'top',name:'Blue shirt',category:'Shirts',color:'Blue',images:[PHOTO],originalImages:[PHOTO]}),C.item({id:'bottom',name:'Jeans',category:'Jeans'}),C.item({id:'shoes',name:'Sneakers',category:'Shoes'}),C.item({id:'coat',name:'Rain coat',category:'Jackets & coats',material:'Waterproof'})];return s;}
const city={id:'2950159',name:'Berlin',country:'Germany',admin1:'Berlin',latitude:52.52,longitude:13.41,timezone:'Europe/Berlin'};

test('Old garments are manually wearable but excluded from every automatic outfit',()=>{
 const s=fixture();s.items[0].status='Old';const manual=C.outfit({id:'saved',itemIds:['top','bottom','shoes']});
 assert(C.statuses.includes('Old'));assert(C.wearable(s.items[0]));assert(!C.eligible(s.items[0]));assert(C.availableOutfit(manual,s));assert.equal(C.recommend(s),null);assert.equal(C.recommend(s,0,{includeIds:['top']}),null);assert.throws(()=>C.aiOutfit(manual,s),/unavailable/);
 C.wear(s,manual,{},'2026-12-04');assert.equal(s.items[0].status,'Old');assert.equal(s.items[0].lastWorn,'2026-12-04');assert.equal(s.wears[0].itemIds[0],'top');assert.deepEqual(s.items[0].images,[PHOTO]);
 C.wear(s,manual,{top:'Ready'},'2026-12-05');assert.equal(s.items[0].status,'Ready');assert(C.recommend(s));
 for(const status of ['Dirty','Washing','Drying','Needs Repair']){s.items[0].status=status;assert(!C.wearable(s.items[0]));assert(!C.availableOutfit(manual,s));}
});

test('Old records, stable references and original photos survive a version 1 backup import',()=>{
 const s=fixture();s.items[0].status='Old';s.outfits=[C.outfit({id:'saved',itemIds:['top','bottom','shoes'],photos:[PHOTO]})];s.plans=[{id:'p',date:'2026-12-10',outfitId:'saved'}];
 const exported=C.exportData({...s,version:1}),preview=C.validateImport(exported);assert.equal(exported.version,1);assert.deepEqual(preview.errors,[]);
 const restored=C.applyImport(C.empty(),preview);assert.equal(restored.items[0].id,'top');assert.equal(restored.items[0].status,'Old');assert.deepEqual(restored.items[0].originalImages,[PHOTO]);assert.equal(restored.plans[0].outfitId,'saved');assert.deepEqual(restored.outfits[0].photos,[PHOTO]);
 assert.equal(C.exportData(restored).version,2);
});

test('export excludes queues, credentials, weather caches and metadata image bytes before cloning',()=>{
 const s=fixture(),privateData={toJSON(){throw Error('Excluded data was visited');}};
 s.settings=privateData;s.photoAnalysis=privateData;s.drafts=privateData;s.weather={location:city,cache:privateData,error:privateData};
 assert.doesNotThrow(()=>C.exportData(s));const full=C.exportData(s);assert.deepEqual(full.weather,{location:city});assert(!('settings'in full));assert(!('photoAnalysis'in full));assert(!('drafts'in full));
 for(const item of s.items){item.images={toJSON(){throw Error('Photo bytes visited');}};item.originalImages=privateData;}s.outfits=[{id:'saved',name:'Look',itemIds:['top','bottom','shoes'],photos:privateData}];
 const metadata=C.exportData(s,false);assert.deepEqual(metadata.items[0].images,[]);assert.deepEqual(metadata.items[0].originalImages,[]);assert.deepEqual(metadata.outfits[0].photos,[]);
});

test('weather city import validates coordinates and preserves omitted local settings/cache',()=>{
 const s=fixture();s.weather={location:city,cache:{fetchedAt:123}};
 const plain=C.exportData(s,false);delete plain.weather;const restored=C.applyImport(s,C.validateImport(plain,s));assert.deepEqual(restored.weather,s.weather);
 const update={version:1,weather:{location:{...city,name:'Berlin Mitte'}}},preview=C.validateImport(update,s);assert.deepEqual(preview.errors,[]);assert.equal(preview.changes[0].kind,'weather');
 const kept=C.applyImport(s,preview,{'weather:weather':'local'});assert.equal(kept.weather.location.name,'Berlin');
 const renamed=C.applyImport(s,preview);assert.equal(renamed.weather.location.name,'Berlin Mitte');assert.deepEqual(renamed.weather.cache,{fetchedAt:123});
 const moved=C.applyImport(s,C.validateImport({version:1,weather:{location:{...city,latitude:35.7,longitude:51.4,timezone:'Asia/Tehran'}}},s));assert(!('cache'in moved.weather));
 for(const location of [{...city,latitude:91},{...city,longitude:'13.4'},{...city,timezone:'Invalid/Unknown'},null])assert(C.validateImport({version:1,weather:{location}},s).errors.length);
 assert.equal(C.weatherLocation({...city,id:123}).id,'123');assert(!('cache'in C.weatherLocation({...city,cache:'not portable'})));
});

test('styling resolves profile defaults, explicit overrides and selected future-date weather',()=>{
 const s=fixture();Object.assign(s.profile,{styles:'Smart casual',colors:'Blue, White',avoid:'Red',formality:'Business casual',occasions:'Work, Weekend',season:'Winter',temperature:'86',units:'F'});
 const weather={date:'2026-12-10',temperatureC:5,apparentTemperatureC:3,precipitationProbability:80,condition:'Rain',source:'cached',fetchedAt:100,latitude:52.5,private:'never sent'};
 const context=S.resolveContext(s,{date:'2026-12-10',style:'Formal'},weather);assert.equal(context.date,'2026-12-10');assert.equal(context.style,'Formal');assert.equal(context.occasion,'Work');assert.equal(context.formality,'Business casual');assert.deepEqual(context.favoriteColors,['Blue','White']);assert.deepEqual(context.avoidColors,['Red']);assert.equal(context.temperature,3);assert.equal(context.temperatureUnit,'C');assert.equal(context.temperatureSource,'weather');assert(!('latitude'in context.weather));assert(!('private'in context.weather));
 const manual=S.resolveContext(s,{date:'2026-12-10',temperature:'68'},weather);assert.equal(manual.temperature,20);assert.equal(manual.temperatureSource,'manual');
 const future=S.resolveContext(s,{date:'2026-12-11'},weather);assert.equal(future.weather,null);assert.equal(future.temperature,30);assert.equal(future.temperatureSource,'manual');
 assert.throws(()=>S.resolveContext(s,{date:'2026-02-31'}),/valid outfit date/);assert.throws(()=>S.resolveContext(s,{temperature:'not a temperature'}),/valid temperature/);
});

test('missing weather and blank manual temperature do not fabricate freezing temperatures',()=>{
 const s=fixture(),context=S.resolveContext(s,{date:'2026-12-04'});assert.equal(context.temperature,'');assert.equal(context.temperatureSource,'unavailable');assert.equal(context.weather,null);assert(!C.recommend(s,0,context).itemIds.includes('coat'));
});

test('local recommendations use favorite/disliked colors, formality and normalized weather units',()=>{
 const s=fixture();s.items[0].name='B blue';s.items[0].formality='Formal';s.items.unshift(C.item({id:'red',name:'A red',category:'Shirts',color:'Red',formality:'Casual'}));Object.assign(s.profile,{colors:'Blue',avoid:'Red',formality:'Formal',units:'F',temperature:'86'});
 assert.equal(C.recommend(s).itemIds[0],'top');const context=S.resolveContext(s,{date:'2026-12-04'},{date:'2026-12-04',temperatureC:4});assert(C.recommend(s,0,context).itemIds.includes('coat'));assert(!C.recommend(s,0,S.resolveContext(s,{temperature:'77'})).itemIds.includes('coat'));
 assert.equal(C.recommend(s,0,{includeIds:['red']}).itemIds[0],'red');assert(!C.recommend(s,0,{avoidIds:['top']}).itemIds.includes('top'));
});

test('balanced candidate selection preserves explicitly included garment 205 and core slots',()=>{
 const s=fixture();s.items.unshift(...Array.from({length:205},(_,n)=>C.item({id:'shirt-'+n,name:'Shirt '+n,category:'Shirts',material:'Cotton',secondaryColors:'White',pattern:'Stripes',formality:'Formal',notes:'private note',images:[PHOTO]})));
 const context=S.resolveContext(s,{includeIds:['shirt-204']}),data=S.candidates(s,context,64);assert(data.length<=64);assert(Buffer.byteLength(JSON.stringify(data),'utf8')<=12000);assert(data.some(i=>i.id==='shirt-204'));assert(data.some(i=>i.id==='bottom'));assert(data.some(i=>i.id==='shoes'));assert(data.some(i=>i.id==='coat'));
 const garment=data.find(i=>i.id==='shirt-204');assert.equal(garment.secondaryColors,'White');assert.equal(garment.material,'Cotton');assert.equal(garment.pattern,'Stripes');assert.equal(garment.formality,'Formal');assert(!('notes'in garment));assert(!('images'in garment));assert(!JSON.stringify(data).includes('data:image'));
});

test('preflight explains missing eligible slots and conflicting includes before a request',()=>{
 const s=fixture();s.items[0].status='Old';assert.equal(S.preflight(s).ok,false);assert.deepEqual(S.preflight(s).missing,['Top']);assert.match(S.preflight(s).message,/manual outfit builder/);assert.throws(()=>S.candidates(s,{includeIds:['top']}),/Old/);assert(!S.preflight(s,{includeIds:['missing']}).ok);
 s.items[0].status='Ready';assert(!S.preflight(s,{includeIds:['top'],avoidIds:['top']}).ok);s.items.push(C.item({id:'top2',name:'Other shirt',category:'Shirts'}));assert(!S.preflight(s,{includeIds:['top','top2']}).ok);assert.throws(()=>S.resolveContext(s,{includeIds:['invalid id']}),/valid clothing selections/);
});

test('strict response schema admits only candidate IDs and requires the complete output shape',()=>{
 const response=S.outfitSchema(['top','bottom','shoes','top']);assert.equal(response.type,'json_schema');assert.equal(response.json_schema.strict,true);const schema=response.json_schema.schema,item=schema.properties.outfits.items;assert.deepEqual(schema.required,['outfits']);assert.equal(schema.additionalProperties,false);assert.deepEqual(item.required,['name','itemIds','reason']);assert.equal(item.additionalProperties,false);assert.deepEqual(item.properties.itemIds.items.enum,['top','bottom','shoes']);assert.throws(()=>S.outfitSchema([]),/No eligible/);
});

test('long imported metadata respects the AI payload budget without losing requested or required garments',()=>{
 const s=fixture(),long='رنگ و پوشاک '.repeat(30);s.items.unshift(...Array.from({length:80},(_,n)=>C.item({id:'long-'+n,name:'Shirt '+n,category:'Shirts',color:long,secondaryColors:long,material:long,pattern:long,style:long,season:long,formality:long,occasions:long})));
 const data=S.candidates(s,S.resolveContext(s,{includeIds:['long-79']}),64);assert(Buffer.byteLength(JSON.stringify(data),'utf8')<=12000);assert(data.some(i=>i.id==='long-79'));for(const id of ['bottom','shoes'])assert(data.some(i=>i.id===id));assert(data.every(i=>Object.values(i).every(value=>value.length<=160)));
});

test('cold shorts and poor fit are excluded by local styling, AI candidates, validation and planned suggestions',()=>{
 const state=fixture();
 state.items.push(C.item({id:'shorts',name:'A running shorts',category:'Shorts',season:'Summer'}));
 state.items.push(C.item({id:'fit',name:'A shirt',category:'Shirts',fit:'too-small',status:'Ready'}));
 const shortsLook=C.outfit({itemIds:['top','shorts','shoes']});
 const fitLook=C.outfit({itemIds:['fit','bottom','shoes']});
 for(const prefs of [{temperature:14.9},{temperature:58.82,temperatureUnit:'F'},{weather:{apparentTemperatureC:3}}]){
  assert(C.recommend(state,0,prefs).itemIds.includes('bottom'));
  assert(!S.candidates(state,prefs).some(i=>['shorts','fit'].includes(i.id)));
  assert(!C.automaticOutfit(shortsLook,state,prefs));
  assert(!C.automaticOutfit(fitLook,state,prefs));
  assert.throws(()=>C.aiOutfit(shortsLook,state,prefs),/unsuitable/);
  assert.throws(()=>C.aiOutfit(fitLook,state,prefs),/unsuitable/);
 }
 assert(C.automaticOutfit(shortsLook,state,{temperature:59,temperatureUnit:'F'}));
 assert(C.automaticOutfit(shortsLook,state,{}));
 assert(C.availableOutfit(fitLook,state));
 C.wear(state,fitLook,{},'2026-12-11');assert.equal(state.items.find(i=>i.id==='fit').fit,'too-small');
 assert.match(S.preflight(state,{temperature:3,includeIds:['shorts']}).message,/too cold for shorts/i);
 state.items=state.items.filter(i=>i.id!=='bottom');
 assert.equal(C.recommend(state,0,{temperature:3}),null);
 assert.match(S.preflight(state,{temperature:3}).message,/No suitable bottoms/);
});

test('cold ranking uses known warmth and AI output must reference only sent candidate IDs',()=>{
 const state=fixture();
 state.items[0].warmth='Light';state.items[0].season='Summer';
 state.items.push(C.item({id:'warm',name:'Warm jumper',category:'Sweaters & hoodies',warmth:'Warm',season:'Autumn, Winter'}));
 assert.equal(C.recommend(state,0,{temperature:3}).itemIds[0],'warm');
 assert.equal(S.candidates(state,{temperature:3})[0].warmth,'Warm');
 assert.throws(()=>C.aiOutfit({itemIds:['warm','bottom','shoes']},state,{temperature:3},new Set(['top','bottom','shoes'])),/invalid/);
});
