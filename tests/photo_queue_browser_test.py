"""Local-only regression for concurrent edits, queue cooldown and asset cleanup."""
from playwright.sync_api import sync_playwright
from browser_support import app_origin, launch_browser, block_external_requests, open_app


with app_origin() as origin, sync_playwright() as p:
    browser = launch_browser(p)
    context = browser.new_context(viewport={"width": 390, "height": 844})
    block_external_requests(context)
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    open_app(page, origin)
    page.get_by_role("button", name="Explore with sample wardrobe").click()
    page.wait_for_function("() => state.onboarded && !interactionPending")
    page.evaluate("""() => {
      window.beginDraftJob=async function(id){
        clearTimeout(photoTimer);photoWork().jobs=[];photoWork().paused=false;photoWork().nextAt=0;
        const d={id,status:'pending',item:C.item({name:'Manual shirt',category:'Shirts',color:'Blue',notes:'Keep my notes',images:[DEMO_IMAGES[0]]})};
        state.drafts=[d];
        const j={id:'job-'+id,kind:'draft',target:id,itemId:d.item.id,draftStatus:d.status,base:PA.snapshot(d.item),source:d.item.images[0],ai:true,provider:state.settings.provider,background:false,status:'pending',attempts:0,nextAt:0};
        photoWork().jobs=[j];await save();navigate('photo-analysis');
        analyzeImage=()=>new Promise((resolve,reject)=>{window.resolveAnalysis=resolve;window.rejectAnalysis=reject;});
        void processPhotoJob(j);
      };
    }""")
    # Changes and confirmation during an in-flight call must survive until explicit review.
    page.evaluate("beginDraftJob('edited-draft')")
    page.wait_for_function("() => typeof resolveAnalysis === 'function'")
    page.evaluate("""async () => {
      const d=state.drafts[0];d.item.color='Green';d.item.images=[DEMO_IMAGES[1]];d.status='confirmed';
      await save();resolveAnalysis({name:'AI shirt',color:'Red',secondaryColors:'White'});
    }""")
    page.wait_for_function("() => !photoWorker && photoWork().jobs[0].status === 'review'")
    assert page.evaluate("state.drafts[0].item.color") == "Green"
    assert page.evaluate("state.drafts[0].status") == "confirmed"
    assert page.evaluate("state.drafts[0].item.images[0] === DEMO_IMAGES[1]")
    page.locator('[name="field-name"]').uncheck()
    page.get_by_role("button", name="Apply selected changes").click()
    page.wait_for_function("() => !interactionPending")
    assert page.evaluate("state.drafts[0].item.color") == "Red"
    assert page.evaluate("state.drafts[0].item.name") == "Manual shirt"
    assert page.evaluate("state.drafts[0].status") == "confirmed"
    assert page.evaluate("state.drafts[0].item.notes") == "Keep my notes"
    assert page.evaluate("photoWork().jobs[0].base.images.length") == 0
    assert page.evaluate("!('source' in photoWork().jobs[0]) && !('proposal' in photoWork().jobs[0])")
    # Saving a draft while analysis runs transfers its result to inventory review.
    page.evaluate("() => {delete window.resolveAnalysis;return beginDraftJob('saved-draft');}")
    page.wait_for_function("() => typeof resolveAnalysis === 'function'")
    page.evaluate("""async () => {
      window.savedItemId=state.drafts[0].item.id;state.drafts[0].status='confirmed';
      await action('save-batch');resolveAnalysis({name:'AI replacement',color:'Navy'});
    }""")
    page.wait_for_function("() => !photoWorker && photoWork().jobs[0].status === 'review'")
    assert page.evaluate("findItem(savedItemId).name") == "Manual shirt"
    assert page.evaluate("photoWork().jobs[0].kind === 'inventory' && photoWork().jobs[0].target === savedItemId")
    assert page.evaluate("state.items.filter(i=>i.id===savedItemId).length") == 1
    # A failed call must not downgrade a draft confirmed during processing.
    page.evaluate("() => {delete window.resolveAnalysis;return beginDraftJob('confirmed-failure');}")
    page.wait_for_function("() => typeof resolveAnalysis === 'function'")
    page.evaluate("""async () => {
      state.drafts[0].status='confirmed';state.drafts[0].item.color='Green';await save();
      const error=Error('Provider rejected request');error.status=401;rejectAnalysis(error);
    }""")
    page.wait_for_function("() => !photoWorker && photoWork().jobs[0].status === 'failed'")
    assert page.evaluate("state.drafts[0].status") == "confirmed"
    assert page.evaluate("state.drafts[0].item.color") == "Green"
    assert page.evaluate("!state.drafts[0].error")
    # An online cooldown must not hold up an independently queued local cleanup.
    page.evaluate("""async () => {
      clearTimeout(photoTimer);window.onlineCalls=0;analyzeImage=async()=>{onlineCalls++;return {name:'Should wait'};};
      WardrobePhotos.removeBackground=async()=>DEMO_IMAGES[1];const i=state.items[0];
      const common={kind:'inventory',target:i.id,itemId:i.id,base:PA.snapshot(i),source:i.images[0],status:'pending',attempts:0,nextAt:0};
      photoWork().jobs=[{...structuredClone(common),id:'online',ai:true,provider:state.settings.provider,background:false},{...structuredClone(common),id:'local',ai:false,background:true}];
      photoWork().nextAt=Date.now()+600000;photoWork().paused=false;await save();navigate('photo-analysis');schedulePhotos();
    }""")
    page.wait_for_function("() => !photoWorker && photoWork().jobs.find(j=>j.id==='local').status === 'review'")
    assert page.evaluate("onlineCalls") == 0
    assert page.evaluate("photoWork().jobs[0].status") == "pending"
    page.get_by_role("button", name="Apply selected changes").click()
    page.wait_for_function("() => !interactionPending")
    assert page.evaluate("photoWork().jobs[1].base.images.length") == 0
    assert page.evaluate("!('image' in photoWork().jobs[1]) && !('source' in photoWork().jobs[1])")
    assert page.evaluate("state.items[0].originalImages.length") == 1
    # Clearing finished history retains pending/failed work, including retry assets.
    page.evaluate("""async () => {
      await action('pause-photo-queue');const original=photoWork().jobs[0];
      photoWork().jobs.push({...original,id:'failed',status:'failed'});await save();
      await action('clear-photo-history');
    }""")
    assert page.evaluate("photoWork().jobs.map(j=>j.id)") == ["online", "failed"]
    assert page.evaluate("photoWork().jobs.every(j=>j.source && j.base.images.length)")
    page.reload()
    page.wait_for_function("() => state.onboarded")
    assert page.evaluate("photoWork().paused && photoWork().jobs.length === 2")
    assert page.evaluate("state.items[0].originalImages.length") == 1
    # A provider switch or legacy job without bound consent cannot transmit a photo.
    page.evaluate("""async () => {
      clearTimeout(photoTimer);window.onlineCalls=0;analyzeImage=async()=>{onlineCalls++;return {name:'Authorized result',color:'Purple'};};
      state.settings.aiEnabled=true;state.settings.provider='openrouter';const i=state.items[1];
      const common={kind:'inventory',target:i.id,itemId:i.id,base:PA.snapshot(i),source:i.images[0],status:'pending',ai:true,background:false,attempts:0,nextAt:0};
      photoWork().jobs=[{...structuredClone(common),id:'legacy-consent'},{...structuredClone(common),id:'changed-consent',provider:'groq'}];
      photoWork().paused=false;photoWork().nextAt=0;await save();schedulePhotos();
    }""")
    page.wait_for_function("() => !photoWorker && photoWork().paused && photoWork().jobs.every(j=>j.status==='canceled')")
    assert page.evaluate("onlineCalls") == 0
    assert page.evaluate("photoWork().jobs.every(j=>j.message.includes('No photo sent'))")
    page.evaluate("async () => {await action('retry-photo-queue');await new Promise(r=>setTimeout(r,30));}")
    assert page.evaluate("onlineCalls") == 0
    assert page.evaluate("photoWork().jobs.every(j=>j.status==='canceled')")
    # The named provider in an already-open consent form cannot silently change.
    page.evaluate("() => processingOptions('inventory',null,[state.items[0].id])")
    assert page.locator('#modal [name="provider"]').input_value() == "openrouter"
    page.evaluate("() => {state.settings.provider='groq';}")
    page.get_by_role("button", name="Start processing", exact=True).click()
    page.wait_for_function("() => !interactionPending")
    assert page.evaluate("onlineCalls") == 0
    assert page.evaluate("photoWork().jobs.length") == 2
    assert page.locator('#modal').evaluate("element=>element.open")
    page.get_by_role("button", name="Cancel", exact=True).click()
    # New explicit consent binds new jobs without erasing a provider cooldown.
    page.evaluate("""() => {
      photoWork().nextAt=Date.now()+60000;window.savedCooldown=photoWork().nextAt;
      processingOptions('inventory',null,[state.items[0].id]);
    }""")
    assert page.locator('#modal [name="provider"]').input_value() == "groq"
    page.locator('#modal [name="background"]').uncheck()
    page.get_by_role("button", name="Start processing", exact=True).click()
    page.wait_for_function("() => !interactionPending && photoWork().jobs.some(j=>j.status==='pending')")
    assert page.evaluate("photoWork().jobs.filter(j=>j.status==='pending').every(j=>j.provider==='groq')")
    assert page.evaluate("photoWork().nextAt===savedCooldown")
    assert page.evaluate("onlineCalls") == 0
    page.evaluate("() => {photoWork().nextAt=0;schedulePhotos();}")
    page.wait_for_function("() => !photoWorker && photoWork().jobs.some(j=>j.status==='review')")
    page.evaluate("() => action('pause-photo-queue')")
    assert page.evaluate("onlineCalls") == 1
    # Metadata already obtained needs no retransmission or renewed provider consent.
    page.evaluate("""async () => {
      clearTimeout(photoTimer);const i=state.items[2];
      photoWork().jobs=[{id:'completed-ai',kind:'inventory',target:i.id,base:PA.snapshot(i),source:i.images[0],status:'pending',ai:true,background:false,next:{name:'Completed suggestion',color:'Purple'},attempts:1,nextAt:0}];
      photoWork().nextAt=Date.now()+600000;photoWork().paused=false;await save();schedulePhotos();
    }""")
    page.wait_for_function("() => !photoWorker && photoWork().jobs[0].status==='review'")
    assert page.evaluate("onlineCalls") == 1
    assert not errors, errors
    print("PASS: draft protection; saved-draft transfer; local cooldown bypass; compact history/restart; provider-bound consent and renewed consent")
    browser.close()
