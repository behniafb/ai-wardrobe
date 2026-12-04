"""Large local photos: incremental rendering, disposable thumbnails and selective processing."""
import json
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
    metrics = page.evaluate("""() => {
      clearTimeout(photoTimer);photoWork().paused=true;
      state=C.empty();state.onboarded=true;
      const canvas=document.createElement('canvas');canvas.width=400;canvas.height=500;
      const ctx=canvas.getContext('2d'),pixels=ctx.createImageData(400,500);let seed=123456;
      for(let i=0;i<pixels.data.length;i+=4){seed=(1664525*seed+1013904223)>>>0;pixels.data[i]=seed&255;pixels.data[i+1]=(seed>>>8)&255;pixels.data[i+2]=(seed>>>16)&255;pixels.data[i+3]=255;}
      const photos=[];for(let i=0;i<8;i++){pixels.data[0]=i;ctx.putImageData(pixels,0,0);photos.push(canvas.toDataURL('image/png'));}
      state.items=Array.from({length:200},(_,i)=>C.item({id:'perf-'+i,name:'Synthetic '+i,category:'Shirts',images:[photos[i%8]]}));
      const start=performance.now();setTab('wardrobe');
      window.firstCard=document.querySelector('#wardrobe-list .item-card');window.firstThumb=firstCard.querySelector('img');
      return {fixtureKiB:Math.round(photos[0].length/1024),renderMs:Math.round(performance.now()-start),htmlBytes:app.innerHTML.length};
    }""")
    assert page.locator("#wardrobe-list .item-card").count() == 8
    assert metrics["htmlBytes"] < 100000, metrics
    assert page.locator('#app img[src^="data:"]').count() == 0
    page.wait_for_function("() => document.querySelectorAll('#wardrobe-list img[src^=\"blob:\"]').length >= 4")
    assert page.evaluate("firstThumb.naturalWidth <= 320 && firstThumb.naturalHeight <= 320")
    assert page.evaluate("WardrobeImages.source(firstThumb) === state.items[199].images[0]")
    # Explicit fallback appends exactly eight; existing image/card nodes survive.
    page.evaluate("document.querySelector('[data-image-more]').click()")
    assert page.locator("#wardrobe-list .item-card").count() == 16
    assert page.evaluate("firstCard === document.querySelector('#wardrobe-list .item-card') && firstThumb.isConnected")
    page.evaluate("window.scrollTo(0,document.documentElement.scrollHeight)")
    page.wait_for_function("() => document.querySelectorAll('#wardrobe-list .item-card').length > 16")
    loaded_count = page.locator("#wardrobe-list .item-card").count()
    assert loaded_count % 8 == 0
    assert page.evaluate("firstCard.isConnected && WardrobeImages.stats().maximumActive <= 2")
    # Fullscreen opens the original, not the small cached thumbnail.
    page.evaluate("firstCard.click()")
    page.locator("#app .photo img[role=button]").first.click()
    assert page.evaluate("document.querySelector('#full-garment-photo').getAttribute('src') === findItem('perf-199').images[0]")
    page.get_by_role("button", name="Close", exact=True).click()
    page.evaluate("back()")
    assert page.locator("#wardrobe-list .item-card").count() == loaded_count
    # Keep persistence fixture modest; 200-image rendering above is in memory only.
    page.evaluate("() => {state.items=state.items.slice(0,20);setTab('wardrobe');}")
    page.get_by_role("button", name="Analyze / clean wardrobe").click()
    assert page.locator("[data-photo-select]").count() == 8
    assert not page.locator("[data-photo-select]:checked").count()
    assert page.get_by_role("button", name="Next: processing options").is_disabled()
    page.get_by_role("textbox", name="Search photos").fill("Synthetic 1")
    page.get_by_role("button", name="Select all matching", exact=True).click()
    assert page.evaluate("photoSelection.ids.size") == 11
    page.get_by_role("textbox", name="Search photos").fill("Synthetic 0")
    assert page.evaluate("photoSelection.ids.size") == 11
    page.get_by_role("button", name="Clear selection", exact=True).click()
    page.get_by_role("textbox", name="Search photos").fill("")
    page.locator("[data-photo-select]").nth(0).check()
    page.locator("[data-photo-select]").nth(1).check()
    selected = page.evaluate("[...photoSelection.ids].sort()")
    page.get_by_role("button", name="Next: processing options").click()
    assert page.locator('#modal [name="selectedIds"]').input_value() == json.dumps(page.evaluate("[...photoSelection.ids]"), separators=(",", ":"))
    page.evaluate("""() => {window.cleanupCalls=0;WardrobePhotos.removeBackground=async()=>{cleanupCalls++;if(cleanupCalls===2)await new Promise(resolve=>window.finishSecondCleanup=resolve);return DEMO_IMAGES[1];};}""")
    page.get_by_role("button", name="Start processing", exact=True).click()
    page.wait_for_function("() => typeof finishSecondCleanup === 'function' && photoWork().jobs[0].status === 'review'")
    assert page.evaluate("photoWork().jobs.map(j=>j.target).sort()") == selected
    assert page.evaluate("photoWork().jobs.every(j=>j.threshold === .8 && !j.ai)")
    # A second job's progress must not reset unchecked choices or rebuild this form.
    page.locator('[name="useImage"]').uncheck()
    page.evaluate("window.reviewForm=document.querySelector('form[data-form=\"photo-review\"]');finishSecondCleanup()")
    page.wait_for_function("() => !photoWorker && photoWork().jobs.every(j=>j.status==='review')")
    assert page.evaluate("reviewForm === document.querySelector('form[data-form=\"photo-review\"]')")
    assert not page.locator('[name="useImage"]').is_checked()
    page.get_by_role("button", name="Review changes", exact=True).click()
    page.get_by_role("button", name="Review changes", exact=True).click()
    assert not page.locator('[name="useImage"]').is_checked()
    assert page.evaluate("cleanupCalls") == 2
    assert page.evaluate("state.items.every(i=>!i.originalImages)")
    page.evaluate("() => {photoWork().paused=true;return save();}")
    page.reload()
    page.wait_for_function("() => state.onboarded && !storageIssue")
    page.evaluate("navigate('photo-analysis')")
    assert page.evaluate("photoWork().jobs.length") == 2
    assert not page.locator('[name="useImage"]').is_checked()
    assert not errors, errors
    print("PASS: 200-photo initial8/incremental scroll; small local thumbnails/full original; selection-only queue; stable review choices; restart", json.dumps(metrics))
    browser.close()
