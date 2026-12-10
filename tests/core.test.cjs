const test=require('node:test');const assert=require('node:assert/strict');const C=require('../app/src/main/assets/core.js');
function fixture(){const s=C.empty();s.items=[C.item({id:'top-r',name:'Ready shirt',category:'Shirts'}),C.item({id:'top-w',name:'Worn shirt',category:'Shirts',status:'Worn'}),C.item({id:'top-d',name:'Dirty shirt',category:'Shirts',status:'Dirty'}),C.item({id:'bottom',name:'Jeans',category:'Jeans'}),C.item({id:'shoes',name:'Sneakers',category:'Shoes'})];return s;}
test('Ready outranks Worn and unavailable clothes never appear',()=>{const s=fixture();assert.equal(C.recommend(s).itemIds[0],'top-r');s.items[0].status='Washing';assert.equal(C.recommend(s).itemIds[0],'top-w');s.items[1].status='Drying';assert.equal(C.recommend(s),null);});
test('all six statuses follow approved eligibility rule',()=>{for(const status of C.statuses)assert.equal(C.eligible({status}),['Ready','Worn'].includes(status));});
test('wear records last worn and Worn remains eligible',()=>{const s=fixture(),o=C.recommend(s);const w=C.wear(s,o,{},'2026-11-30');assert.equal(s.wears.length,1);assert.equal(w.date,'2026-11-30');assert.equal(s.items[0].status,'Worn');assert(C.availableOutfit(o,s));});
test('cannot wear an unavailable outfit',()=>{const s=fixture(),o=C.recommend(s);s.items[0].status='Dirty';assert.throws(()=>C.wear(s,o));});
test('individual wear statuses supported',()=>{const s=fixture(),o=C.recommend(s);C.wear(s,o,{'top-r':'Dirty'});assert.equal(s.items[0].status,'Dirty');});
test('future plan can reference unavailable outfit, not wear it',()=>{const s=fixture(),o=C.outfit({id:'future',itemIds:['top-d','bottom','shoes']});s.outfits.push(o);s.plans.push({id:'plan',date:'2027-01-01',outfitId:o.id});assert.equal(C.availableOutfit(o,s),false);assert.equal(C.validateImport(C.exportData(s),s).errors.length,0);});
test('AI result validation rejects invented and unavailable ids',()=>{const s=fixture();assert.throws(()=>C.aiOutfit({itemIds:['fake','bottom','shoes']},s));assert.throws(()=>C.aiOutfit({itemIds:['top-d','bottom','shoes']},s));assert.equal(C.aiOutfit({itemIds:['top-w','bottom','shoes']},s).itemIds.length,3);});
test('export excludes settings and supports YAML roundtrip',()=>{const s=fixture();s.settings.apiKey='secret';s.outfits.push(C.outfit({id:'o',itemIds:['top-r','bottom','shoes']}));const exported=C.exportData(s);assert(!('settings' in exported));assert.deepEqual(C.fromYAML(C.toYAML(exported)),exported);});
test('merge preview preserves omitted items and resolves conflicts',()=>{const s=fixture(),data=C.exportData(s);data.items=[{...data.items[0],name:'Updated'}];const p=C.validateImport(data,s);assert.equal(p.errors.length,0);assert.equal(C.applyImport(s,p).items.length,5);assert.equal(C.applyImport(s,p).items[0].name,'Updated');assert.equal(C.applyImport(s,p,{'items:top-r':'local'}).items[0].name,'Ready shirt');});
test('import rejects invalid states and missing references',()=>{const s=fixture(),d=C.exportData(s);d.items[0].status='UNKNOWN';d.outfits=[{id:'o',name:'bad',itemIds:['missing']}];assert(C.validateImport(d,s).errors.length>=2);});
test('metadata-only import preserves existing local images',()=>{const s=fixture();s.items[0].images=['data:image/png;base64,AAAA'];const d=C.exportData(s,false);d.items[0].name='new';const p=C.validateImport(d,s);assert.deepEqual(C.applyImport(s,p).items[0].images,s.items[0].images);});
test('exclude requested items and enforce include preference',()=>{const s=fixture();assert(!C.recommend(s,0,{avoidIds:['top-r']}).itemIds.includes('top-r'));});
test('real calendar dates reject rollover and support leap days',()=>{
 for(const date of ['2027-02-29','2026-02-31','2026-04-31','2026-00-01','2026-13-01','0000-01-01','2026-1-01','2026-01-01\n'])assert.equal(C.validDate(date),false,date);
 for(const date of ['2028-02-29','2026-12-31','0001-01-01'])assert.equal(C.validDate(date),true,date);
 const s=fixture(),o=C.recommend(s);assert.throws(()=>C.wear(s,o,{},'2027-02-31'),/valid wear date/);assert.equal(s.wears.length,0);assert.equal(s.items[0].status,'Ready');
 const d=C.exportData(s);d.outfits=[C.outfit({id:'o',itemIds:o.itemIds})];d.plans=[{id:'p',date:'2027-02-31',outfitId:'o'}];d.items[0].purchaseDate='2026-04-31';assert.equal(C.validateImport(d).errors.length,2);
});
test('garment deletion retains saved outfit photos, plans and wear history',()=>{
 const s=fixture(),o=C.outfit({id:'o',itemIds:['top-r','bottom','shoes'],photos:['data:image/png;base64,AAAA']});s.outfits.push(o);s.plans.push({id:'p',date:'2027-01-01',outfitId:o.id});C.wear(s,o);
 C.removeItem(s,'top-r');assert.equal(s.outfits.length,1);assert.deepEqual(s.outfits[0].photos,o.photos);assert.equal(s.plans.length,1);assert(s.wears[0].itemIds.includes('top-r'));assert.equal(C.availableOutfit(s.outfits[0],s),false);assert.throws(()=>C.wear(s,s.outfits[0]),/incomplete/);
 C.removeItem(s,'bottom');C.removeItem(s,'shoes');assert.deepEqual(s.outfits[0].itemIds,[]);const data=C.exportData(s);assert.equal(C.validateImport(data).errors.length,0);assert.deepEqual(C.applyImport(C.empty(),C.validateImport(data)).outfits[0].photos,o.photos);
});
test('import validates dates, unique references and typed history before mutation',()=>{
 const s=fixture(),before=JSON.stringify(s),data=C.exportData(s);data.outfits=[C.outfit({id:'o',itemIds:['top-r','top-r']})];data.wears=[{id:'w',date:'2026-02-30',outfitId:'o',itemIds:'top-r'}];data.feedback=[{id:'f',wearId:'missing',date:'2026-11-30',rating:[5],notes:{bad:true}}];
 const p=C.validateImport(data,s);assert(p.errors.length>=5);assert.throws(()=>C.applyImport(s,p));assert.equal(JSON.stringify(s),before);
 for(const field of ['items','outfits','plans','wears','feedback','drafts']){assert(C.validateImport({version:1,[field]:null}).errors.length);assert(C.validateImport({version:1,[field]:[{id:'same'},{id:'same'}]}).errors.some(e=>e.includes('duplicate ID')));}
 assert(C.validateImport({version:1,items:[{...s.items[0],notes:'x'.repeat(20001)}]}).errors.length);
});
test('final merge revalidates references after conflict choices and stale previews',()=>{
 const data={version:1,items:[C.item({id:'new',name:'New shirt',category:'Shirts'})],outfits:[C.outfit({id:'o',itemIds:['new']})]},s=C.empty(),p=C.validateImport(data,s);
 assert.equal(p.errors.length,0);assert.throws(()=>C.applyImport(s,p,{'items:new':'local'}),/missing item/);assert.deepEqual(s,C.empty());
 const live=fixture(),preview=C.validateImport({version:1,outfits:[C.outfit({id:'o',itemIds:['top-r']})]},live);C.removeItem(live,'top-r');assert.throws(()=>C.applyImport(live,preview),/missing item/);assert.equal(live.outfits.length,0);
});
test('metadata merge preserves current photos and omitted fields after preview',()=>{
 const s=fixture();s.items[0].images=['data:image/png;base64,AAAA'];s.items[0].notes='Keep me';s.outfits.push(C.outfit({id:'o',itemIds:['top-r','bottom','shoes'],photos:['data:image/png;base64,AAAA']}));
 const metadata=C.exportData(s,false),unchanged=C.validateImport(metadata,s);assert.equal(unchanged.changes.length,0);
 const data={version:1,items:[{id:'top-r',name:'Renamed',category:'Shirts',status:'Ready',images:[]}],outfits:[{id:'o',name:'Renamed look',itemIds:['top-r','bottom','shoes'],photos:[]}]},p=C.validateImport(data,s);
 s.items[0].images.push('data:image/jpeg;base64,BBBB');s.outfits[0].photos.push('data:image/jpeg;base64,BBBB');
 const result=C.applyImport(s,p);assert.deepEqual(result.items[0].images,s.items[0].images);assert.deepEqual(result.outfits[0].photos,s.outfits[0].photos);assert.equal(result.items[0].notes,'Keep me');assert.equal(result.items[0].name,'Renamed');
});
test('image guard rejects unsafe MIME, malformed base64 and oversized payloads',()=>{
 for(const src of ['https://example.com/photo.png','data:image/svg+xml;base64,AAAA','data:image/png;base64,','data:image/png;base64,A','data:image/png;base64,A===','data:image/png;base64,AA=A','data:image/png;base64,AAAA\n','data:image/png;base64,AAA\n','data:image/png;base64,'+'A'.repeat(16*1024*1024)])assert.equal(C.safeImage(src),false);
 for(const src of ['data:image/jpeg;base64,AA==','data:image/png;base64,AAA=','data:image/webp;base64,AAAA','data:image/jpeg;base64,'+'A'.repeat(1024*1024)])assert.equal(C.safeImage(src),true);
 const s=fixture();s.items[0].images=['data:image/svg+xml;base64,AAAA'];assert(C.validateImport(C.exportData(s)).errors.some(e=>e.includes('invalid images')));
});
test('YAML rejects duplicate and reserved keys in inline list mappings',()=>{
 for(const text of ['items:\n  - id: first\n    id: second\n','items:\n  - __proto__: x\n','items:\n  - id: first\n    constructor: x\n','items:\n  - id: first\n      name: wrong indent\n','items:\n\t- id: x\n','name: "unclosed\n'])assert.throws(()=>C.fromYAML(text),/YAML/);
 assert.deepEqual(C.fromYAML('items:\n  - id: first\n    name: Shirt\n'),{items:[{id:'first',name:'Shirt'}]});
 assert.deepEqual(C.fromYAML('drafts:\n  - item:\n      id: first\n    status: pending\n'),{drafts:[{item:{id:'first'},status:'pending'}]});assert.equal({}.polluted,undefined);
});
test('AI validation enforces include and avoid preferences, IDs and one item per slot',()=>{
 const s=fixture(),result={name:'Look',itemIds:['top-r','bottom','shoes']};
 assert.throws(()=>C.aiOutfit(result,s,{avoidIds:['top-r']}),/preferences/);assert.throws(()=>C.aiOutfit(result,s,{includeIds:['top-w']}),/preferences/);
 assert.throws(()=>C.aiOutfit({...result,itemIds:[...result.itemIds,'top-r']},s),/invalid/);assert.throws(()=>C.aiOutfit({...result,itemIds:[...result.itemIds,'top-w']},s),/slot/);
 assert.deepEqual(C.aiOutfit(result,s,{includeIds:['top-r'],avoidIds:['top-w']}).itemIds,result.itemIds);
});
test('recovery import restores pending, failed and reviewed photo drafts by stable IDs',()=>{
 const photo='data:image/png;base64,AAAA',s=fixture();s.drafts=[{id:'d',status:'pending',item:C.item({id:'draft-item',images:[photo]})},{id:'failed-d',status:'failed',error:'Offline',item:C.item({id:'failed-item',images:[photo]})},{id:'reviewed-d',status:'confirmed',item:C.item({id:'reviewed-item',name:'Reviewed shirt',category:'Shirts',images:[photo]})}];
 const data={...C.exportData(s),drafts:s.drafts},p=C.validateImport(data);assert.deepEqual(p.errors,[]);const result=C.applyImport(C.empty(),p);assert.deepEqual(result.drafts,s.drafts);assert(!('drafts' in C.exportData(result)));assert.deepEqual(C.fromYAML(C.toYAML(data)),data);
 result.drafts[0].item.images.push('data:image/jpeg;base64,BBBB');const update={version:1,drafts:[{...s.drafts[0],status:'failed',error:'Retry later',item:{...s.drafts[0].item,images:[]}}]};assert.deepEqual(C.applyImport(result,C.validateImport(update,result)).drafts[0].item.images,result.drafts[0].item.images);
});
test('recovery draft validation rejects malformed metadata and duplicate garment IDs',()=>{
 const draft={id:'d',status:'pending',item:C.item({id:'draft-item'})};
 for(const bad of [{...draft,status:'unknown'},{...draft,item:{...draft.item,images:['data:image/svg+xml;base64,AAAA']}},{...draft,error:{}},{...draft,item:{...draft.item,category:'Fake'}}])assert(C.validateImport({version:1,drafts:[bad]}).errors.length);
 assert(C.validateImport({version:1,drafts:[draft,{...draft,id:'other'}]}).errors.some(e=>e.includes('clothing ID')));assert(C.validateImport({version:1,items:[{...draft.item,name:'Saved'}],drafts:[draft]}).errors.some(e=>e.includes('clothing ID')));
});

test('version 1 state upgrades with unchanged originals, references, preferences and pending drafts',()=>{
 const original=fixture(),photo='data:image/png;base64,AAAA';
 original.version=1;delete original.captures;
 for(const garment of original.items){delete garment.fit;delete garment.warmth;delete garment.size;}
 original.items[0].style='Smart casual, مهمانی';
 original.items[0].images=[photo];original.items[0].originalImages=[photo];
 original.outfits.push(C.outfit({id:'old',name:'Old outfit',itemIds:['top-r','bottom','shoes'],photos:[photo]}));
 original.plans.push({id:'p',date:'2026-12-11',outfitId:'old'});
 original.drafts.push({id:'d',status:'pending',item:C.item({id:'new',images:[photo]})});
 original.settings.aiEnabled=true;
 const before=JSON.stringify(original),upgraded=C.hydrate(original);
 assert.equal(JSON.stringify(original),before);assert.equal(upgraded.version,2);assert.deepEqual(upgraded.captures,[]);
 assert.equal(upgraded.items[0].fit,'unspecified');assert.equal(upgraded.items[0].size,'');
 assert.equal(upgraded.items[0].style,'Smart casual, مهمانی');assert.deepEqual(upgraded.items[0].originalImages,[photo]);
 assert.deepEqual(upgraded.outfits,original.outfits);assert.deepEqual(upgraded.plans,original.plans);
 assert.deepEqual(upgraded.drafts,original.drafts);assert.deepEqual(upgraded.settings,original.settings);
});

test('dated style photos and blank outfit names round-trip and require valid references',()=>{
 const s=fixture(),image='data:image/jpeg;base64,AAAA';
 const o=C.outfit({id:'o',itemIds:['top-r','bottom','shoes']});s.outfits.push(o);
 s.captures=[{id:'photo-a',date:'2026-12-10',outfitId:o.id,image},{id:'photo-b',date:'2026-12-10',outfitId:null,image}];
 const full=C.fromYAML(C.toYAML(C.exportData(s))),restored=C.applyImport(C.empty(),C.validateImport(full));
 assert.equal(restored.outfits[0].name,'');assert.equal(C.outfitLabel(o,s),'Ready shirt + Jeans');assert.deepEqual(restored.captures,s.captures);
 const metadata=C.exportData(s,false);assert(!JSON.stringify(metadata).includes('data:image/'));
 metadata.captures[0].outfitId=null;
 const merged=C.applyImport(s,C.validateImport(metadata,s));assert.equal(merged.captures[0].outfitId,null);assert.equal(merged.captures[0].image,image);
 const withoutPhotos=C.validateImport(metadata);
 assert.match(withoutPhotos.warn.join(' '),/no image bytes/);assert.equal(C.applyImport(C.empty(),withoutPhotos).captures.length,0);
 assert(C.validateImport({...full,version:1}).errors.length);
 assert(C.validateImport({...full,captures:[{...full.captures[0],date:'2026-02-31',outfitId:'missing'}]}).errors.length>=2);
 assert.throws(()=>C.hydrate({...s,captures:[{...s.captures[0],image:null}]}),/damaged/);
});
