"""Photo processing, review and legacy-state regression using synthetic/demo images."""
import json
from playwright.sync_api import sync_playwright
from browser_support import app_origin,launch_browser,block_external_requests,open_app,screenshot

with app_origin() as origin,sync_playwright() as p:
    browser=launch_browser(p);context=browser.new_context(viewport={'width':390,'height':844});block_external_requests(context)
    page=context.new_page();page.set_default_timeout(15000);errors=[];page.on('pageerror',lambda e:errors.append(str(e)));open_app(page,origin)
    page.get_by_role('button',name='Explore with sample wardrobe').click();page.wait_for_function('() => !interactionPending && state.onboarded')
    # Real bundled WASM/model inference; no external service or secret is used.
    result=page.evaluate('''async () => {window.cutout=await WardrobePhotos.removeBackground(DEMO_IMAGES[0]);const im=await WardrobePhotos.loadImage(cutout);const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;const x=c.getContext('2d');x.drawImage(im,0,0);const a=x.getImageData(0,0,c.width,c.height).data;let transparent=0,opaque=0;for(let i=3;i<a.length;i+=4){if(a[i]<20)transparent++;if(a[i]>230)opaque++;}return {png:cutout.startsWith('data:image/png;base64,'),transparent,opaque};}''')
    assert result['png'] and result['transparent']>0 and result['opaque']>0,result
    # Once loaded, inference stays off the main thread. The UI can keep handling events.
    result=page.evaluate('''async () => {let ticks=0;const timer=setInterval(()=>ticks++,10);try{await WardrobePhotos.removeBackground(DEMO_IMAGES[0]);return ticks;}finally{clearInterval(timer);}}''')
    assert result>0, 'Local inference blocked the UI event loop'
    # Exercise the actual transport/parser with synthetic provider responses only.
    details=page.evaluate('''async () => {state.settings={...state.settings,aiEnabled:true,groqFreeConfirmed:true,provider:'groq'};sessionKeys.groq='synthetic-test-key';const original=fetch;try{window.fetch=async()=>new Response('',{status:429,headers:{'Retry-After':'7'}});let limited;try{await analyzeImage(DEMO_IMAGES[0]);}catch(e){limited={status:e.status,wait:e.retryAfterMs};}window.fetch=async()=>new Response(JSON.stringify({choices:[{message:{content:JSON.stringify({name:'Striped shirt',category:'Shirts',color:'Navy',secondaryColors:['White','Red','Navy'],material:'Unknown'})}}]}),{status:200});const details=await analyzeImage(DEMO_IMAGES[0]);return {limited,details};}finally{window.fetch=original;sessionKeys.groq='';}}''')
    assert details['limited']=={'status':429,'wait':7000},details
    assert details['details']['secondaryColors']=='White, Red',details
    assert details['details']['material']=='',details
    page.evaluate('''() => {editorOpen(C.item({name:'Multicolor shirt',category:'Shirts',images:[DEMO_IMAGES[0]]}));}''')
    page.get_by_role('button',name='View full photo: Clothing photo',exact=True).first.click() if page.get_by_role('button',name='View full photo: Clothing photo',exact=True).count() else page.locator('#app .photo img').first.click()
    assert page.locator('#modal').get_attribute('class')=='fullscreen-photo'
    page.get_by_role('button',name='Close',exact=True).click()
    # Review never changes inventory before approval; stale fields are protected.
    page.evaluate('''async () => {setTab('wardrobe');const i=state.items[0];window.target=i.id;const job={id:'review-job',kind:'inventory',target:i.id,base:PA.snapshot(i),status:'review',proposal:{next:{secondaryColors:'Red, White'},diffs:[{key:'secondaryColors',before:i.secondaryColors,after:'Red, White'}],image:cutout}};photoWork().jobs=[job];await save();navigate('photo-analysis');}''')
    assert page.evaluate('findItem(target).secondaryColors')==''
    screenshot(page,'ai-wardrobe-photo-review.png')
    page.get_by_role('button',name='Apply selected changes').click();page.wait_for_function('() => !interactionPending')
    assert page.evaluate('findItem(target).secondaryColors')=='Red, White'
    assert page.evaluate('findItem(target).originalImages.length')==1
    page.reload();page.wait_for_function('() => state.onboarded')
    assert page.evaluate('state.items.some(i=>i.secondaryColors === "Red, White" && i.originalImages.length === 1)')
    # Resume a saved queue, pause a 429 behind a provider cooldown, retain completed work.
    page.evaluate('''async () => {window.calls=0;analyzeImage=async()=>{calls++;if(calls===1){const e=Error('Free quota reached');e.status=429;e.retryAfterMs=600000;throw e;}return {name:'Recovered shirt',category:'Shirts',secondaryColors:'White'};};const i=state.items[1];photoWork().jobs=[{id:'retry-job',kind:'inventory',target:i.id,base:PA.snapshot(i),source:i.images[0],ai:true,provider:state.settings.provider,background:false,status:'pending',attempts:0,nextAt:0}];photoWork().paused=false;photoWork().nextAt=0;await save();navigate('photo-analysis');schedulePhotos();}''')
    page.wait_for_function('() => photoWork().paused && photoWork().jobs[0].status === "retry" && !photoWorker')
    assert page.evaluate('calls')==1
    assert page.evaluate('photoWork().jobs[0].nextAt > Date.now()')
    page.reload();page.wait_for_function('() => state.onboarded')
    assert page.evaluate('photoWork().paused && photoWork().jobs[0].status === "retry"')
    # Explicit resume after the provider window recovers the saved job without
    # resending completed jobs or replacing inventory before review.
    page.evaluate('''async () => {window.recoveredCalls=0;analyzeImage=async()=>{recoveredCalls++;return {name:'Recovered shirt',category:'Shirts',secondaryColors:'White'};};photoWork().jobs[0].nextAt=0;photoWork().nextAt=0;await action('resume-photo-queue');}''')
    page.wait_for_function('() => !photoWorker && photoWork().jobs[0].status === "review"')
    assert page.evaluate('recoveredCalls')==1
    assert not errors,errors
    print('PASS: real worker segmentation and responsive UI; secondary colors; HTTP429 cooldown; fullscreen; reviewed updates/originals; restart and quota recovery')
    browser.close()
