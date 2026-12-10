/* Temporary personal images and per-request consent for the Android try-on pilot. */
const tryOnPhases={preparing:'Preparing the selected photos…',uploading:'Sending the two photos…',
 waiting:'Waiting for the free try-on service…',downloading:'Getting your preview…'};
const tryOnSupported=()=>typeof window.WardrobeNative?.startTryOn==='function';

function tryOnPreviewPhoto(src,label){
 // Personal try-on inputs and generated previews must bypass the persistent thumbnail cache.
 return C.safeImage(src)?`<div class="photo"><img alt="${attr(label)}" src="${attr(src)}"></div>`:'';
}

function tryOnItems(draft){
 const allowedOutfit=draft.look?.itemIds;
 return state.items.filter(i=>(allowedOutfit?allowedOutfit.includes(i.id):true)
  &&['Top','Bottom'].includes(C.slotOf(i.category))&&C.safeImage(i.originalImages?.[0]||i.images?.[0]));
}
function openTryOn(look=null,date=C.dateKey()){
 leaveTryOn();
 tryOn={look:look?{...look,itemIds:[...look.itemIds],photos:[]}:null,date,person:'',itemId:'',photoType:'flat-lay',phase:'choose',job:null,result:'',error:''};
 tryOn.itemId=tryOnItems(tryOn)[0]?.id||'';
 navigate('tryon');
}
function tryOnPage(){
 const title=backbar('Try on me');
 if(!tryOnSupported())return title+empty('Open AI Wardrobe on Android','Try-on uses the app’s Android photo bridge. You can still browse outfits and save real style photos here.');
 const draft=tryOn;
 if(!draft)return title+empty('Choose an outfit photo preview','Open a saved outfit or try on a garment from your wardrobe.','tryon','Choose garment');
 const items=tryOnItems(draft),garment=items.find(i=>i.id===draft.itemId);
 const context=draft.look?`<p class="muted">${txt(outfitName(draft.look))} · ${fmtDate(draft.date)}</p>`:'';
 if(draft.result){
  return title+context+`<div class="section"><h2>Your AI preview</h2><p class="muted">Approximate appearance of one garment. Actual size and fit may differ.</p></div>
   <div class="grid section tryon-photos"><div><h3>Original photo</h3>${tryOnPreviewPhoto(draft.person,'Original person photo')}</div>
   <div><h3>Generated preview</h3>${tryOnPreviewPhoto(draft.result,'Generated garment preview')}</div></div>
   <div class="stack section">${button('Save AI preview image','tryon-save','primary wide','','photo')}
   ${button('Try another garment','tryon-again','secondary wide')}${button('Back','back','textbtn wide')}</div>`;
 }
 if(draft.job)return title+context+`<section class="panel stack section" role="status"><h2>${txt(tryOnPhases[draft.phase]||tryOnPhases.waiting)}</h2>
   <progress class="tryon-progress" aria-label="Generating try-on preview"></progress><p class="muted">Free capacity varies. Keep this screen open while the preview is generated.</p>
   ${button('Cancel try-on','tryon-cancel','secondary wide')}</section>`;
 return title+context+`<p class="muted">Choose one top or bottom and a well lit photo of yourself to see a generated preview.</p>`+
  (draft.error?`<div class="section" role="status">${note(draft.error,true)}</div>`:'')+
  (items.length?`<div class="section fields">${select('Garment','tryon-item',items.map(i=>[i.id,i.name]),draft.itemId)}
   ${select('Garment photo shows','tryon-photo-type',[['flat-lay','Garment by itself'],['model','Garment on a person']],draft.photoType)}
   <div class="grid tryon-photos"><div><h3>Your photo</h3>${draft.person?tryOnPreviewPhoto(draft.person,'Selected person photo'):'<div class="photo placeholder">'+icon('user',48)+'</div>'}</div>
   <div><h3>Selected garment</h3>${garment?tryOnPreviewPhoto(garment.originalImages?.[0]||garment.images[0],garment.name):''}</div></div>
   <label class="secondary file-pick">${icon('photo')} ${draft.person?'Change my photo':'Choose my photo'}<input type="file" accept="image/*" data-file="tryon-person" hidden></label>
   <button type="button" class="primary wide" data-action="tryon-consent" ${draft.person&&garment?'':'disabled'}>Review photos and continue</button>
   <p class="muted">Free anonymous access through FASHN’s public demo on Hugging Face.</p></div>`:
   '<section class="section">'+empty('No supported garment photos',draft.look?'Add a clear photo to a top or bottom in this outfit.':'Add a photo of a top or bottom first.','add','Add clothing')+'</section>');
}

function tryOnConsent(){
 const draft=tryOn;
 if(!tryOnSupported()||!draft?.person||draft.job)return;
 const garment=tryOnItems(draft).find(i=>i.id===draft.itemId);
 if(!garment)return;
 draft.reviewed={person:draft.person,source:garment.originalImages?.[0]||garment.images[0],itemId:garment.id,slot:C.slotOf(garment.category),photoType:draft.photoType};
 showModal(`<h2>Send these two photos?</h2><p class="muted">FASHN’s public demo on Hugging Face receives your selected person photo and ${txt(garment.name)} to generate this preview. Server deletion time is not guaranteed. Canceling stops the app waiting and may not stop processing already underway.</p>
  <div class="grid section tryon-photos"><div><h3>Your photo</h3>${tryOnPreviewPhoto(draft.person,'Selected person photo')}</div><div><h3>${txt(garment.name)}</h3>${tryOnPreviewPhoto(draft.reviewed.source,garment.name)}</div></div>
  <form data-form="tryon-consent" class="fields"><label class="checkline"><input type="checkbox" name="consent" required>I agree to send these two photos for this preview.</label>
  <button type="submit" class="primary wide">Agree and generate free preview</button>${button('Cancel','close','textbtn wide')}</form>`);
}

function leaveTryOn(){
 const draft=tryOn;
 tryOn=null;
 if(draft?.job)cancelTryOn(draft);
}

modal.addEventListener('close',()=>{
 if(!modal.open&&modal.querySelector('[data-form="tryon-consent"]')){
  if(tryOn)tryOn.reviewed=null;
  modal.replaceChildren();
 }
});
function cancelTryOn(draft){
 const job=draft.job;
 draft.job=null;
 clearTimeout(draft.timer);
 draft.phase='choose';
 if(job)void nativeCall('cancelTryOn',job).catch(()=>{});
}
function redrawTryOn(draft){if(tryOn===draft&&page.name==='tryon')render();}
function errorTryOn(draft,job,error){
 if(tryOn!==draft||draft.job!==job)return;
 cancelTryOn(draft);
 draft.error=error.message||'Try-on could not finish. Try again later.';
 redrawTryOn(draft);
}
async function pollTryOn(draft,job){
 if(tryOn!==draft||draft.job!==job)return;
 try{
  const status=JSON.parse(await nativeCall('pollTryOn',job));
  if(tryOn!==draft||draft.job!==job)return;
  if(status.phase==='failed')throw Error(status.message||'Try-on could not finish.');
  if(status.phase==='ready'){
   const image=await nativeCall('takeTryOnResult',job);
   if(tryOn!==draft||draft.job!==job)return;
   if(!C.safeImage(image)||!image.startsWith('data:image/jpeg;base64,')||image.length>2_800_000)throw Error('The preview image is invalid.');
   draft.result=image;
   draft.job=null;
   redrawTryOn(draft);
   return;
  }
  if(!Object.hasOwn(tryOnPhases,status.phase))throw Error('Try-on was interrupted. Start again when ready.');
  if(draft.phase!==status.phase){draft.phase=status.phase;redrawTryOn(draft);}
  draft.timer=setTimeout(()=>void pollTryOn(draft,job),1000);
 }catch(error){errorTryOn(draft,job,error);}
}
function startTryOn(){
 const draft=tryOn;
 if(!tryOnSupported()||!draft?.person||draft.job)return;
 const garment=tryOnItems(draft).find(i=>i.id===draft.itemId);
 if(!garment){closeModal();draft.error='Choose a garment with a photo.';redrawTryOn(draft);return;}
 const slot=C.slotOf(garment.category);
 const job=C.id(),person=draft.person,source=garment.originalImages?.[0]||garment.images[0],
  category=slot==='Top'?'tops':'bottoms',photoType=draft.photoType;
 const reviewed=draft.reviewed;
 draft.reviewed=null;
 if(!reviewed||reviewed.person!==person||reviewed.source!==source||reviewed.itemId!==garment.id||reviewed.slot!==slot||reviewed.photoType!==photoType){
  closeModal();draft.error='The selection changed. Review the current photos before sending.';redrawTryOn(draft);return;
 }
 draft.job=job;draft.phase='preparing';draft.error='';
 closeModal();redrawTryOn(draft);
 void (async()=>{
  try{
   const photo=await jpegCopy(source);
   if(tryOn!==draft||draft.job!==job)return;
   await nativeCall('startTryOn',job,person,photo,category,photoType);
   if(tryOn!==draft||draft.job!==job){void nativeCall('cancelTryOn',job).catch(()=>{});return;}
   void pollTryOn(draft,job);
  }catch(error){errorTryOn(draft,job,error);}
 })();
}

document.addEventListener('change',event=>{
 const input=event.target;
 if(!tryOn||page.name!=='tryon'||tryOn.job)return;
 if(input.name==='tryon-item'){tryOn.itemId=input.value;tryOn.error='';render();}
 if(input.name==='tryon-photo-type')tryOn.photoType=input.value;
});
