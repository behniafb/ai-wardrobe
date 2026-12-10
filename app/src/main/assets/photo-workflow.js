'use strict';
const PA=WardrobeAnalysis;
let photoWorker=false,photoTimer=null,photoInitialized=false,viewer=null;
let photoSelection=null,expandedPhotoJob=null;
const photoRowVersions=new Map();
const photoLabels={name:'Name',category:'Category',color:'Main color',secondaryColors:'Secondary colors',material:'Material',pattern:'Pattern',style:'Style',season:'Season',formality:'Formality',occasions:'Occasions',brand:'Brand'};
function photoWork(){if(!state.photoAnalysis||state.photoAnalysis.version!==1)state.photoAnalysis={version:1,jobs:[],paused:true,threshold:.8,nextAt:0};return state.photoAnalysis;}
const photoSource=j=>j.kind==='draft'?(state.drafts.find(d=>d.id===j.target)?.item||findItem(j.itemId)):findItem(j.target);
const finishedPhotoJob=j=>['done','unchanged','canceled','dismissed','applied'].includes(j.status);
function compactPhotoJobs(){for(const j of photoWork().jobs)if(finishedPhotoJob(j)){delete j.source;delete j.image;delete j.next;delete j.proposal;if(j.base)j.base.images=[];}}
function draftPhotoUnchanged(d,job){return JSON.stringify(PA.snapshot(d.item))===JSON.stringify(job.base)&&!(d.status==='confirmed'&&job.draftStatus!=='confirmed');}
function workSummary(){const w=photoWork();return `${w.jobs.filter(j=>['pending','running','retry'].includes(j.status)).length} queued · ${w.jobs.filter(j=>j.status==='review').length} to review · ${w.jobs.filter(j=>j.status==='failed').length} failed`;}
function capturePhotoReviews(){
 app.querySelectorAll('form[data-form="photo-review"]').forEach(form=>{const job=photoWork().jobs.find(j=>j.id===form.elements.job?.value);if(job)job.reviewChoices=Object.fromEntries([...form.querySelectorAll('input[type="checkbox"]')].map(input=>[input.name,input.checked]));});
}
function photoQueueHeader(){const w=photoWork();return `<h2>${w.paused?'Queue paused':photoWorker?'Processing...':'Queue active'}</h2><p class="muted">${workSummary()}</p>${w.nextAt>Date.now()?note('Next online request after '+new Date(w.nextAt).toLocaleTimeString()+'. Short-term limits can reset; daily allowance cannot be bypassed.'):''}<div class="row wrap">${button('Choose clothes to analyze','reanalyze-all','primary')}${button(w.paused?'Resume queue':'Pause queue',w.paused?'resume-photo-queue':'pause-photo-queue','secondary')}${button('Retry failed','retry-photo-queue','secondary')}${button('Cancel pending','cancel-photo-queue','textbtn')}${button('Clear finished','clear-photo-history','textbtn')}</div><p class="muted">Processing continues while the app stays open. After reopening, resume explicitly. Pausing lets the current photo finish. No paid fallback.</p>`;}
function chooseExpandedPhoto(){if(!photoWork().jobs.some(j=>j.id===expandedPhotoJob&&j.status==='review'))expandedPhotoJob=photoWork().jobs.find(j=>j.status==='review')?.id||null;}
function photoJobRow(j){
 const i=photoSource(j),p=j.proposal,expanded=j.status==='review'&&j.id===expandedPhotoJob,checked=name=>j.reviewChoices?.[name]!==false?'checked':'';
 photoRowVersions.set(j.id,{status:j.status,message:j.message,nextAt:j.nextAt,proposal:j.proposal,expanded});
 return `<article class="panel stack" data-photo-job="${attr(j.id)}"><div class="row">${!expanded&&(i?.images?.[0]||j.base?.images?.[0])?`<div class="photo-job-thumb">${photo(i||j.base)}</div>`:''}<div class="grow"><h3>${txt(i?.name||j.base?.name||'Clothing photo')}</h3><p class="muted">${txt(j.status)}${j.message?' - '+txt(j.message):''}</p></div></div>${j.nextAt>Date.now()?`<p class="muted">Retry after ${txt(new Date(j.nextAt).toLocaleTimeString())}</p>`:''}${expanded&&p?`<form data-form="photo-review"><input type="hidden" name="job" value="${attr(j.id)}"><div class="comparison"><div><p>Current</p>${photo(j.base.images[0])}</div><div><p>Proposed</p>${photo(p.image||j.base.images[0])}</div></div>${p.diffs.length?p.diffs.map(d=>`<label class="diff-row"><input type="checkbox" name="field-${attr(d.key)}" ${checked('field-'+d.key)}><span><strong>${txt(photoLabels[d.key]||d.key)}</strong><del>${txt(d.before||'Empty')}</del><ins>${txt(d.after)}</ins></span></label>`).join(''):'<p class="muted">Metadata is similar; only the photo changed.</p>'}${p.image?`<label class="checkline"><input type="checkbox" name="useImage" ${checked('useImage')}>Use the background-free photo (keep original)</label>`:''}<div class="row wrap"><button class="primary" type="submit">Apply selected changes</button>${button('Keep current','dismiss-photo-proposal','secondary',j.id)}</div></form>`:j.status==='review'&&p?button('Review changes','expand-photo-review','secondary',j.id):''}</article>`;
}
function analysisPage(){chooseExpandedPhoto();photoRowVersions.clear();const jobs=photoWork().jobs.slice().reverse();return backbar('Photo processing')+note('Background removal runs locally. Online AI needs photo consent. Saved garments change only after your review.')+`<div class="panel stack" id="photo-queue-header">${photoQueueHeader()}</div><section class="section stack" id="photo-job-list">${jobs.length?WardrobeImages.collection('photo-jobs',jobs,photoJobRow):empty('No processing jobs','Choose the clothes you want to analyze.')}</section>`;}
function patchPhotoPage(){
 capturePhotoReviews();chooseExpandedPhoto();const header=$('photo-queue-header');if(header){const html=photoQueueHeader(),focused=header.contains(document.activeElement)?document.activeElement.dataset.action:null;if(header.innerHTML!==html){header.innerHTML=html;if(focused)header.querySelector('[data-action="'+CSS.escape(focused)+'"]')?.focus({preventScroll:true});}}
 app.querySelectorAll('[data-photo-job]').forEach(row=>{const j=photoWork().jobs.find(job=>job.id===row.dataset.photoJob);if(!j){row.remove();return;}const old=photoRowVersions.get(j.id),expanded=j.status==='review'&&j.id===expandedPhotoJob;if(!old||old.status!==j.status||old.message!==j.message||old.nextAt!==j.nextAt||old.proposal!==j.proposal||old.expanded!==expanded)row.outerHTML=photoJobRow(j);});mountPhotoImages();
}
function selectablePhotos(kind){return kind==='drafts'?state.drafts.filter(d=>['pending','failed'].includes(d.status)&&d.item.images.length).map(d=>({id:d.id,item:d.item})):state.items.filter(i=>i.images.length).slice().reverse().map(item=>({id:item.id,item}));}
function matchedPhotos(){const q=(photoSelection?.q||'').toLowerCase();return selectablePhotos(photoSelection?.kind).filter(({item})=>(!q||[item.name,item.category,item.color,item.brand].join(' ').toLowerCase().includes(q))&&(!photoSelection.category||item.category===photoSelection.category));}
function photoChecklistRows(){const rows=matchedPhotos();return rows.length?WardrobeImages.collection('photo-checklist',rows,({id,item})=>`<label class="tile photo-select-row"><input type="checkbox" data-photo-select="${attr(id)}" ${photoSelection.ids.has(id)?'checked':''}>${photo(item)}<div class="grow"><h3>${txt(item.name||'Unnamed garment')}</h3><p class="muted">${txt(item.category)} - ${txt(item.status)}</p></div></label>`):empty('No matching photos','Change the search or category.');}
function photoSelectionPage(){if(!photoSelection)photoSelection={kind:'inventory',ids:new Set(),q:'',category:''};return backbar('Choose clothes')+`<p class="muted">Select the clothes to process. Nothing is selected automatically.</p><div class="search">${icon('search')}<input id="photo-select-search" aria-label="Search photos" placeholder="Search clothes" value="${attr(photoSelection.q)}"></div><section class="section fields">${select('Category','photo-select-category',[['','All categories'],...C.categories],photoSelection.category)}<div class="row wrap">${button('Select all matching','select-all-photos','secondary')}${button('Clear selection','clear-photo-selection','textbtn')}</div><p class="muted" id="photo-selection-count">${photoSelection.ids.size} selected / ${matchedPhotos().length} matching</p><button class="primary wide" data-action="photo-selection-next" ${photoSelection.ids.size?'':'disabled'}>Next: processing options</button></section><section class="section list" id="photo-checklist">${photoChecklistRows()}</section>`;}
function startPhotoSelection(kind){WardrobeImages.reset('photo-checklist');photoSelection={kind,ids:new Set(),q:'',category:''};navigate('photo-select');}
function refreshPhotoSelection(rebuild=false){const available=new Set(selectablePhotos(photoSelection.kind).map(x=>x.id));for(const id of photoSelection.ids)if(!available.has(id))photoSelection.ids.delete(id);if(rebuild)$('photo-checklist').innerHTML=photoChecklistRows();$('photo-selection-count').textContent=`${photoSelection.ids.size} selected / ${matchedPhotos().length} matching`;app.querySelector('[data-action="photo-selection-next"]').disabled=!photoSelection.ids.size;WardrobeImages.mount(app);}
function processingOptions(kind,target,selectedIds){
 if(['inventory','drafts'].includes(kind)&&!selectedIds){startPhotoSelection(kind);return;}const count=selectedIds?.length||1;
 showModal(`<h2>Process selected garment photos</h2><p class="muted">${count} selected photo(s). Saved garments stay unchanged until you review the differences. Original images are retained.</p><form data-form="photo-options" class="fields"><input hidden name="kind" value="${attr(kind)}"><input hidden name="provider" value="${attr(state.settings.provider)}"><input hidden name="target" value="${attr(target||'')}"><input hidden name="selectedIds" value="${attr(JSON.stringify(selectedIds||[]))}"><label class="checkline"><input name="ai" type="checkbox" ${state.settings.aiEnabled?'checked':''}>Extract details with ${state.settings.provider==='groq'?'Groq':'OpenRouter'} (online)</label><label class="checkline"><input name="background" type="checkbox" checked>Remove background on this device</label>${select('Skip similar wording','threshold',[['0.7','70%'],['0.8','80%'],['0.9','90%']],String(photoWork().threshold))}<p class="muted">Colors, category, pattern, material and brand changes are always reviewed. Unknown values never erase details. Background removal can be imperfect; compare before applying.</p><p class="muted">Starting with online AI selected sends only these selected garment photos to the displayed provider. Real outfit-gallery photos are excluded. This is your consent for this queue.</p><button class="primary wide" type="submit">Start processing</button>${button('Cancel','close','textbtn wide')}</form>`);
}
async function enqueuePhotos(v){
 const w=photoWork();if(!v.ai&&!v.background)throw Error('Choose details extraction or background removal.');if(v.ai&&!state.settings.aiEnabled)throw Error('Enable online AI in AI settings first.');if(v.ai&&(!['groq','openrouter'].includes(v.provider)||v.provider!==state.settings.provider))throw Error('The AI provider changed. Reopen processing options and consent to the displayed provider.');let sources=[],requested=1;
 if(['inventory','drafts'].includes(v.kind)){const selected=typeof v.selectedIds==='string'?JSON.parse(v.selectedIds):v.selectedIds;if(!Array.isArray(selected)||!selected.length||selected.length>10000||!selected.every(id=>typeof id==='string'))throw Error('Select at least one garment photo first.');const ids=new Set(selected);requested=ids.size;sources=selectablePhotos(v.kind).filter(x=>ids.has(x.id)).map(x=>({kind:v.kind==='inventory'?'inventory':'draft',target:x.id,item:x.item,draftStatus:v.kind==='drafts'?state.drafts.find(d=>d.id===x.id)?.status:undefined}));}
 else {syncEditor();if(!editor?.item.images.length)throw Error('Add a garment photo first.');if(editor.existing)sources=[{kind:'inventory',target:editor.item.id,item:editor.item}];else {let d=state.drafts.find(d=>d.id===editor.draft);if(!d){d={id:C.id(),status:'pending',item:JSON.parse(JSON.stringify(editor.item))};state.drafts.push(d);editor.draft=d.id;}else d.item=JSON.parse(JSON.stringify(editor.item));sources=[{kind:'draft',target:d.id,item:d.item,draftStatus:d.status}];}}
 if(!sources.length)throw Error('The selected photos are no longer available. Choose again.');const threshold=[.7,.8,.9].includes(Number(v.threshold))?Number(v.threshold):.8;
 let added=0;for(const source of sources){if(w.jobs.some(j=>j.target===source.target&&['pending','running','retry','review'].includes(j.status)))continue;w.jobs.push({id:C.id(),kind:source.kind,target:source.target,itemId:source.item.id,draftStatus:source.draftStatus,base:PA.snapshot(source.item),source:(source.item.originalImages||[])[0]||source.item.images[0],ai:!!v.ai,provider:v.ai?v.provider:undefined,background:!!v.background,threshold,status:'pending',attempts:0,nextAt:0});added++;}
 w.threshold=threshold;w.paused=false;await save();closeModal();navigate('photo-analysis');toast(`${added} photos queued${requested>added?' - '+(requested-added)+' unavailable/already queued':''}`);schedulePhotos();
}
function schedulePhotos(){clearTimeout(photoTimer);const w=photoWork();if(w.paused||photoWorker||storageIssue)return;const readyAt=j=>Math.max(j.nextAt||0,j.ai&&!j.next?w.nextAt||0:0),jobs=w.jobs.filter(j=>['pending','retry'].includes(j.status));if(!jobs.length)return;const now=Date.now(),job=jobs.find(j=>readyAt(j)<=now)||jobs.reduce((a,b)=>readyAt(a)<=readyAt(b)?a:b);photoTimer=setTimeout(()=>processPhotoJob(job),Math.max(0,readyAt(job)-now));}
async function processPhotoJob(job){const w=photoWork();if(w.paused||photoWorker||storageIssue)return;photoWorker=true;const sourceDraft=job.kind==='draft'&&state.drafts.find(d=>d.id===job.target);if(sourceDraft){job.itemId=sourceDraft.item.id;if(job.draftStatus===undefined)job.draftStatus=sourceDraft.status;}job.status='running';job.message='Preparing photo';try{await save();refreshPhotoWork(job);if(!photoSource(job)){job.status='canceled';job.message='Garment/draft no longer exists.';return;}
 if(job.ai&&!job.next){if(!job.provider||job.provider!==state.settings.provider){for(const pending of w.jobs)if(pending.ai&&!pending.next&&['pending','running','retry','failed'].includes(pending.status)&&(!pending.provider||pending.provider!==state.settings.provider)){pending.status='canceled';pending.message='Online consent is missing or the provider changed. No photo sent. Start a new analysis from this photo or Analyze existing wardrobe and consent to the displayed provider.';}w.paused=true;return;}job.attempts++;job.message='Extracting details';refreshPhotoWork(job);job.next=await analyzeImage(job.source);w.nextAt=Date.now()+12000;await save();}
 if(job.background&&!job.image){job.message='Removing background locally';refreshPhotoWork(job);job.image=await WardrobePhotos.removeBackground(job.source);await save();}
 const next=job.next||{},diffs=PA.differences(job.base,next,job.threshold??w.threshold),image=job.image&&job.image!==job.base.images[0]?job.image:null;
 if(job.kind==='draft'){const d=state.drafts.find(d=>d.id===job.target),saved=!d&&findItem(job.itemId);
  if(saved){job.kind='inventory';job.target=saved.id;job.base=PA.snapshot(saved);job.proposal={next,diffs:PA.differences(saved,next,job.threshold??w.threshold),image};job.status=job.proposal.diffs.length||image?'review':'unchanged';job.message='Draft was saved; review proposed inventory changes';}
  else if(!d){job.status='canceled';job.message='Draft was removed; no changes applied';}
  else if(!draftPhotoUnchanged(d,job)||(page.name==='edit'&&editor?.draft===d.id)){job.base=PA.snapshot(d.item);job.proposal={next,diffs:PA.differences(d.item,next,job.threshold??w.threshold),image};job.status=job.proposal.diffs.length||image?'review':'unchanged';job.message='Draft edits kept; review the new suggestions';}
  else {for(const k of PA.fields)if(next[k])d.item[k]=next[k];if(image){d.item.originalImages=[...new Set([...(d.item.originalImages||[]),d.item.images[0]])];d.item.images=[image,...d.item.images.slice(1)];}d.status=job.ai?'suggested':'pending';delete d.error;job.status='done';job.message='Draft ready for review';}}
 else if(diffs.length||image){job.proposal={next,diffs,image};job.status='review';job.message='Changes await your approval';}
 else {job.status='unchanged';job.message='Similar to current details; no change proposed';}
 }catch(error){const retry=job.ai&&!job.next?PA.retry(error,job.attempts):null;job.message=error.message||'Processing failed';if(retry){job.nextAt=retry.at;w.nextAt=retry.at;job.status='retry';if(retry.pause){w.paused=true;job.message+=' Long quota window: resume after the displayed time.';}}else{job.status='failed';if(Number(error.status)===429){w.paused=true;job.message+=' Retry limit reached; wait for quota reset, then retry.';}}if([401,403].includes(Number(error.status)))w.paused=true;const d=job.kind==='draft'&&state.drafts.find(d=>d.id===job.target);if(d&&d.status!=='confirmed'&&draftPhotoUnchanged(d,job)){d.status='failed';d.error=job.message;}}
 finally{photoWorker=false;compactPhotoJobs();try{await save();}catch{}refreshPhotoWork(job);schedulePhotos();}}
function refreshPhotoWork(job){
 if(page.name==='photo-analysis')patchPhotoPage();
 else {const summary=$('photo-work-summary');if(summary)summary.textContent=workSummary();if(page.name==='batch'&&job?.kind==='draft'&&!photoWorker&&typeof window.refreshWardrobeDraft==='function')window.refreshWardrobeDraft(job.target);}
}
function initializePhotos(){if(photoInitialized||!state.onboarded)return;photoInitialized=true;const w=photoWork();w.paused=true;for(const j of w.jobs){if(j.threshold===undefined)j.threshold=w.threshold;if(j.status==='running'){j.status='pending';j.message='Interrupted; resume to continue';}}}
function decoratePhotoImages(scope=app){scope.querySelectorAll('.photo img').forEach(img=>{if(['edit','item','batch','photo-analysis'].includes(page.name)&&img.alt!=='Outfit photo'&&!img.closest('button')){img.tabIndex=0;img.setAttribute('role','button');img.setAttribute('aria-label','View full photo: '+img.alt);}});}
function mountPhotoImages(){decoratePhotoImages();WardrobeImages.mount(app);}
document.addEventListener('wardrobe-collection-append',e=>decoratePhotoImages(e.detail.scope));
const photoOriginalRender=render;
render=function(){
 capturePhotoReviews();initializePhotos();
 if(state.onboarded&&['photo-analysis','photo-select'].includes(page.name)){app.innerHTML=page.name==='photo-analysis'?analysisPage():photoSelectionPage();nav.hidden=true;mountPhotoImages();return;}
 photoOriginalRender();if(!state.onboarded)return;
 if(page.name==='home'&&tab==='wardrobe'){const row=app.querySelector('.labelrow');if(row)row.insertAdjacentHTML('afterend',`<div class="row wrap photo-actions">${button('Analyze / clean wardrobe','reanalyze-all','secondary')}${button('Photo processing','photo-queue','textbtn')}</div>`);}
 else if(['add','batch'].includes(page.name))app.insertAdjacentHTML('beforeend',`<section class="section">${button('Photo processing','photo-queue','secondary wide')}<p class="muted" id="photo-work-summary">${workSummary()}</p></section>`);
 if(page.name==='edit'&&editor?.item.originalImages?.length)app.insertAdjacentHTML('beforeend',`<section class="section"><h2>Original photos</h2><div class="photo-strip">${editor.item.originalImages.map(src=>photo(src)).join('')}</div>${button('Restore original photo','restore-photo-original','secondary')}</section>`);mountPhotoImages();
};
function fullPhoto(src,label='Garment photo'){
 if(!C.safeImage(src))return;
 showModal(`<div class="viewer-toolbar"><strong>${txt(label)}</strong>
  <button type="button" class="iconbutton" aria-label="Zoom out" data-action="photo-zoom-out">−</button>
  <button type="button" class="iconbutton" aria-label="Zoom in" data-action="photo-zoom-in">+</button>
  ${button('Close','close','secondary')}</div>
  <div class="viewer-scroll" tabindex="0" aria-label="Full-size photo. Pinch or double tap to zoom."><img id="full-garment-photo" alt="${attr(label)}" src="${src}" draggable="false"></div>
  <p class="viewer-scale" aria-live="polite">100%</p>`);
 modal.classList.add('fullscreen-photo');
 const canvas=modal.querySelector('.viewer-scroll'),image=$('full-garment-photo'),points=new Map();
 viewer={canvas,image,scale:1,x:0,y:0};
 let distance=0,start=null,lastTap=0;
 const toggle=()=>zoomPhoto(viewer.scale===1?2:1);
 canvas.addEventListener('dblclick',e=>{if(e.sourceCapabilities?.firesTouchEvents)return;toggle();});
 canvas.addEventListener('pointerdown',e=>{
  canvas.setPointerCapture(e.pointerId);
  points.set(e.pointerId,{x:e.clientX,y:e.clientY});
  start=points.size===1?{x:e.clientX,y:e.clientY}:null;distance=0;
 });
 canvas.addEventListener('pointermove',e=>{
  const previous=points.get(e.pointerId);if(!previous)return;
  points.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(points.size===2){
   const [a,b]=[...points.values()],next=Math.hypot(a.x-b.x,a.y-b.y);
   if(distance&&next)zoomPhoto(viewer.scale*next/distance);
   distance=next;
  }else if(points.size===1&&viewer.scale>1){viewer.x+=e.clientX-previous.x;viewer.y+=e.clientY-previous.y;zoomPhoto(viewer.scale);}
 });
 canvas.addEventListener('pointerup',e=>{
  if(e.pointerType==='touch'&&start&&Math.hypot(start.x-e.clientX,start.y-e.clientY)<12){
   if(e.timeStamp-lastTap<320&&lastTap){lastTap=0;toggle();}else lastTap=e.timeStamp;
  }
  points.delete(e.pointerId);start=null;distance=0;
 });
 canvas.addEventListener('pointercancel',e=>{points.delete(e.pointerId);start=null;distance=0;});
 canvas.addEventListener('keydown',e=>{
  if(e.key==='+'||e.key==='-'||e.key==='0'){
   e.preventDefault();zoomPhoto(e.key==='0'?1:viewer.scale+(e.key==='+'?.5:-.5));return;
  }
  if(e.key.startsWith('Arrow')&&viewer.scale>1){
   e.preventDefault();viewer.x+=(e.key==='ArrowLeft'?40:e.key==='ArrowRight'?-40:0);viewer.y+=(e.key==='ArrowUp'?40:e.key==='ArrowDown'?-40:0);zoomPhoto(viewer.scale);
  }
 });
}
function zoomPhoto(value){
 if(!viewer?.canvas.isConnected)return;
 viewer.scale=Math.max(1,Math.min(4,value));
 const limitX=viewer.canvas.clientWidth*(viewer.scale-1)/2,limitY=viewer.canvas.clientHeight*(viewer.scale-1)/2;
 viewer.x=Math.max(-limitX,Math.min(limitX,viewer.x));viewer.y=Math.max(-limitY,Math.min(limitY,viewer.y));
 viewer.image.style.transform=`translate(${viewer.x}px, ${viewer.y}px) scale(${viewer.scale})`;
 const scale=modal.querySelector('.viewer-scale'),text=Math.round(viewer.scale*100)+'%';
 if(scale.textContent!==text)scale.textContent=text;
}
modal.addEventListener('close',()=>{if(!modal.open){modal.classList.remove('fullscreen-photo');viewer=null;}});
document.addEventListener('click',e=>{const img=e.target.closest('.photo img[role=button]');if(img&&img.alt!=='Outfit photo'){e.preventDefault();e.stopImmediatePropagation();fullPhoto(WardrobeImages.source(img),img.alt);}},true);
document.addEventListener('keydown',e=>{if(['Enter',' '].includes(e.key)&&e.target.matches('.photo img[role="button"]')){e.preventDefault();fullPhoto(WardrobeImages.source(e.target),e.target.alt);}});
const photoOriginalAction=action;
action=async function(name,value){
 if(storageIssue&&!['retry-storage','export-recovery'].includes(name))return photoOriginalAction(name,value);
 switch(name){
 case 'reanalyze-all':startPhotoSelection('inventory');return;
 case 'photo-queue':navigate('photo-analysis');return;
 case 'analyze-batch':startPhotoSelection('drafts');return;
 case 'analyze-editor':processingOptions('editor');return;
 case 'select-all-photos':matchedPhotos().forEach(x=>photoSelection.ids.add(x.id));refreshPhotoSelection(true);return;
 case 'clear-photo-selection':photoSelection.ids.clear();refreshPhotoSelection(true);return;
 case 'photo-selection-next':if(!photoSelection.ids.size)throw Error('Choose at least one garment.');processingOptions(photoSelection.kind,null,[...photoSelection.ids]);return;
 case 'expand-photo-review':capturePhotoReviews();expandedPhotoJob=value;patchPhotoPage();return;
 case 'pause-photo-queue':photoWork().paused=true;clearTimeout(photoTimer);await save();refreshPhotoWork();return;
 case 'resume-photo-queue':photoWork().paused=false;await save();refreshPhotoWork();schedulePhotos();return;
 case 'retry-photo-queue':for(const j of photoWork().jobs)if(j.status==='failed'){j.status='pending';j.attempts=0;}photoWork().paused=false;await save();refreshPhotoWork();schedulePhotos();return;
 case 'cancel-photo-queue':photoWork().paused=true;clearTimeout(photoTimer);for(const j of photoWork().jobs)if(['pending','retry'].includes(j.status))j.status='canceled';compactPhotoJobs();await save();refreshPhotoWork();return;
 case 'dismiss-photo-proposal':{const j=photoWork().jobs.find(j=>j.id===value);if(j)j.status='dismissed';compactPhotoJobs();await save();refreshPhotoWork();return;}
 case 'clear-photo-history':photoWork().jobs=photoWork().jobs.filter(j=>!finishedPhotoJob(j));await save();render();return;
 case 'restore-photo-original':syncEditor();if(editor?.item.originalImages?.length){editor.item.images=[editor.item.originalImages[0],...editor.item.images.slice(1)];render();}return;
 case 'photo-zoom-in':case 'photo-zoom-out':if(viewer)zoomPhoto(viewer.scale+(name==='photo-zoom-in'?.5:-.5));return;
 }
 return photoOriginalAction(name,value);
};
const photoOriginalSubmit=submit;
submit=async function(form,submitter){if(form.dataset.form==='photo-options'){await enqueuePhotos(formValues(form));return;}if(form.dataset.form==='photo-review'){const v=formValues(form),job=photoWork().jobs.find(j=>j.id===v.job),draft=job?.kind==='draft'&&state.drafts.find(d=>d.id===job.target),item=draft?draft.item:job&&findItem(job.target);if(!item||!job.proposal)throw Error('The garment or proposal is no longer available.');if(v.useImage&&!C.safeImage(job.proposal.image))throw Error('Invalid processed photo.');const chosen=job.proposal.diffs.filter(d=>v['field-'+d.key]).map(d=>d.key),next=PA.apply(item,{...job.proposal,base:job.base},chosen,!!v.useImage);if(draft)draft.item=next;else state.items=state.items.map(i=>i.id===next.id?next:i);job.status='applied';compactPhotoJobs();await save();refreshPhotoWork();toast('Selected changes saved; original photo retained');return;}return photoOriginalSubmit(form,submitter);};
const photoOriginalRequest=aiRequest;
aiRequest=async function(messages,vision=false,options={}){try{return await photoOriginalRequest(messages,vision,options);}catch(error){if(error.message.startsWith('AI_HTTP:')){try{const info=JSON.parse(error.message.slice(8));error.message=info.message;error.status=info.status;error.retryAfterMs=retryDelay(info.retryAfter);}catch{}}if(/Enable online AI|Confirm your Groq|Enter an API key/.test(error.message))error.status=401;throw error;}};
function retryDelay(value){if(value==null)return 0;const seconds=Number(value);return Number.isFinite(seconds)?Math.max(0,seconds*1000):Math.max(0,Date.parse(value)-Date.now())||0;}
analyzeImage=async function(src){const content=await aiRequest([{role:'system',content:'Analyze ONLY the garment in the photo. Return one JSON object only: name, category, color (dominant garment color), secondaryColors (array of all other visibly distinct garment colors, empty only for a genuinely single-color garment), material, pattern, style, season, formality, occasions, brand. All fields except secondaryColors must be strings. Ignore background, skin, hangers, shadows and highlights when identifying colors. Describe multicolor prints/stripes accurately. Never guess a brand or material that is not identifiable. Unknown attributes must be empty. Category must be one of: '+C.categories.join(', ')+'. Do not infer identity or body attributes.'},{role:'user',content:[{type:'text',text:'Extract garment details, including secondary colors when more than one color is visible on the garment.'},{type:'image_url',image_url:{url:src}}]}],true);try{return PA.metadata(safeJson(content),C.categories);}catch(error){error.retryable=false;throw error;}};
const photoOriginalLoad=load;
load=async function(){await photoOriginalLoad();if(!storageIssue){const w=photoWork();w.paused=true;for(const j of w.jobs)if(j.status==='running'){j.status='pending';j.message='Interrupted; resume to continue';}}};

document.addEventListener('input',e=>{if(e.target.id==='photo-select-search'&&photoSelection){photoSelection.q=e.target.value;refreshPhotoSelection(true);}});
document.addEventListener('change',e=>{
 if(e.target.dataset.photoSelect&&photoSelection){if(e.target.checked)photoSelection.ids.add(e.target.dataset.photoSelect);else photoSelection.ids.delete(e.target.dataset.photoSelect);refreshPhotoSelection();}
 else if(e.target.name==='photo-select-category'&&photoSelection){photoSelection.category=e.target.value;refreshPhotoSelection(true);}
 else if(e.target.closest('form[data-form="photo-review"]')){capturePhotoReviews();void save().catch(()=>{});}
});
