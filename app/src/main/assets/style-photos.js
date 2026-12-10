/* Local dated photos. Legacy outfit photos keep their original bytes and unknown dates. */
let captureDraft=null;

function stylePhotoEntries(outfitId){
 const records=state.captures.filter(c=>outfitId===undefined||c.outfitId===outfitId).map(c=>({...c,ref:'capture:'+c.id})).reverse();
 records.sort((a,b)=>(b.date||'').localeCompare(a.date||''));
 for(const outfit of state.outfits.slice().reverse()){
  if(outfitId!==undefined&&outfitId!==outfit.id)continue;
  for(let i=outfit.photos.length-1;i>=0;i--)records.push({ref:'legacy:'+outfit.id+'|'+i,outfitId:outfit.id,date:null,image:outfit.photos[i]});
 }
 return records;
}
function findStylePhoto(ref){
 if(ref.startsWith('capture:')){
  const record=state.captures.find(c=>c.id===ref.slice(8));
  return record&&{...record,ref};
 }
 if(!ref.startsWith('legacy:'))return null;
 const [id,index]=ref.slice(7).split('|'),o=findOutfit(id),i=Number(index);
 if(!o||!Number.isInteger(i)||i<0||!o.photos[i])return null;
 return {ref,image:o.photos[i],outfitId:id,date:null,legacyIndex:i};
}
function matchStylePhoto(ref,outfitId,date){
 const current=findStylePhoto(ref);
 if(!current)throw Error('This style photo is no longer available.');
 if(outfitId!==null&&!findOutfit(outfitId))throw Error('Choose an existing outfit.');
 if(date!==null&&!C.validDate(date))throw Error('Choose a valid date.');
 const id=current.id||C.id(),record={id,date,outfitId,image:current.image};
 if(current.legacyIndex!==undefined){
  findOutfit(current.outfitId).photos.splice(current.legacyIndex,1);
  state.captures.push(record);
 }else state.captures[state.captures.findIndex(c=>c.id===id)]=record;
 return 'capture:'+id;
}
function removeStylePhoto(ref){
 const current=findStylePhoto(ref);
 if(!current)throw Error('This style photo is no longer available.');
 if(current.legacyIndex!==undefined)findOutfit(current.outfitId).photos.splice(current.legacyIndex,1);
 else state.captures=state.captures.filter(c=>c.id!==current.id);
}
function detachOutfitPhotos(id){
 const outfit=findOutfit(id);
 if(!outfit)return;
 for(const record of state.captures)if(record.outfitId===id)record.outfitId=null;
 for(const image of outfit.photos)state.captures.push({id:C.id(),date:null,outfitId:null,image});
}
function stylePhotoButton(record,card=false){
 const outfit=findOutfit(record.outfitId),name=outfit?outfitName(outfit):'Needs matching',date=record.date?fmtDate(record.date):'Date not set';
 return `<button type="button" class="${card?'item-card':'style-photo-thumb'}" data-action="style-photo" data-value="${attr(record.ref)}" aria-label="${attr(name+' · '+date)}">
  ${photo(record.image,true)}${card?`<h3>${txt(name)}</h3><span class="muted">${txt(date)}</span>`:''}</button>`;
}
function photoGallery(){
 const entries=stylePhotoEntries(),unmatched=entries.filter(c=>!c.outfitId),showUnmatched=page.filter==='unmatched';
 const visible=showUnmatched?unmatched:entries;
 return backbar('My style photos')+`<div class="row between"><p class="muted">${entries.length} photos · On this device</p>${button('Add photo','attach-start','primary','','plus')}</div>
  <div class="tag-options section">${button('All photos','photos-filter','chip '+(!showUnmatched?'active':''),'all')}
  ${button('Needs matching · '+unmatched.length,'photos-filter','chip '+(showUnmatched?'active':''),'unmatched')}</div>
  <div class="grid section style-journal">${WardrobeImages.collection('style-journal:'+showUnmatched,visible,r=>stylePhotoButton(r,true))||
   empty(showUnmatched?'All photos are matched':'No style photos yet',showUnmatched?'New unmatched photos will appear here.':'Save what you wore and link it to an outfit when you’re ready.','attach-start','Add photo','photo')}</div>`;
}
function syncCapture(form=$('style-photo-form')){
 if(!captureDraft||!form)return;
 const values=formValues(form);
 captureDraft.date=values.date;captureDraft.outfitId=values.outfitId;
}
function attachStart(look=null,date=C.dateKey()){
 if(!captureDraft?.images.length){
  const saved=findOutfit(look?.id);
  captureDraft={date,outfitId:saved?.id||'',images:[],look:look&&!saved?{...look,photos:[]}:null};
 }
 navigate('capture');
}
function capturePage(){
 const draft=captureDraft;
 if(!draft)return backbar('Save your style')+empty('No photo selected','Choose a photo to start.','attach-start','Add photo','photo');
 const options=[['','Match later'],...state.outfits.map(o=>[o.id,outfitName(o)])];
 if(draft.look)options.push(['@current','Save and link this outfit']);
 return backbar('Save your style')+`<p class="muted">Save photos for a day and match them to an outfit whenever you’re ready.</p>
  <form id="style-photo-form" data-form="save-style-photos" class="fields section">
  <label class="secondary file-pick">${icon('photo')} ${draft.images.length?'Add more photos':'Choose photos'}<input type="file" accept="image/*" multiple data-file="attach" hidden></label>
  ${draft.images.length?`<p class="muted">${draft.images.length} selected</p><div class="grid">${WardrobeImages.collection('capture-draft',draft.images.map((src,i)=>({src,i})),({src,i})=>`<div>${photo(src,true)}${button('Remove selection','capture-remove','textbtn',String(i))}</div>`)}</div>`:''}
  ${field('Date worn','date',draft.date,'date','required')}${select('Matching outfit (optional)','outfitId',options,draft.outfitId)}
  <button type="submit" class="primary wide" ${draft.images.length?'':'disabled'}>Save ${draft.images.length===1?'photo':'photos'}</button>
  <p class="muted">Your real photos stay on this device.</p></form>`;
}
async function saveStylePhotos(form){
 syncCapture(form);
 const draft=captureDraft;
 if(!draft?.images.length||!C.validDate(draft.date))throw Error('Choose photos and a valid date.');
 const target=draft.outfitId;
 let outfitId=null;
 if(target==='@current'&&draft.look){
  if(C.itemsOf(draft.look,state).length!==draft.look.itemIds.length)throw Error('An outfit garment was removed. Save the photos without an outfit or choose another one.');
  outfitId=ensureSaved(draft.look).id;
 }
 else if(target){
  if(!findOutfit(target))throw Error('Choose an existing outfit or Match later.');
  outfitId=target;
 }
 state.captures.push(...draft.images.map(image=>({id:C.id(),date:draft.date,outfitId,image})));
 captureDraft=null;
 await save();
 back();
 toast(outfitId?'Style photos saved and matched':'Style photos saved. Match them any time.');
}
function stylePhotoPage(){
 const record=findStylePhoto(page.ref);
 if(!record)return backbar('Style photo')+empty('Photo unavailable','Return to your style photos.');
 const match=findOutfit(record.outfitId);
 return backbar('Style photo')+`<p class="muted">${txt(record.date?fmtDate(record.date):'Date not set')} · ${txt(match?outfitName(match):'Needs matching')}</p>
  <section class="section panel stack"><button class="style-photo-expanded" data-action="view-style-large" aria-label="View photo full screen">${photo(record.image,true)}</button>
  <form id="style-photo-match" data-form="match-style-photo" class="fields">
  ${field('Date worn','date',record.date||'','date')}
  ${select('Attach to a different outfit','outfitId',[['','Match later'],...state.outfits.map(o=>[o.id,outfitName(o)])],record.outfitId||'')}
  <button type="submit" class="primary wide">${match?'Save photo details':'Match or save details'}</button></form>
  ${button('Create an outfit for this photo','build-for-photo','secondary wide')}${button('Remove photo','delete-style-photo','danger wide',record.ref)}</section>`;
}
