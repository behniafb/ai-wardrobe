"""Use the web UI, actual IndexedDB and a synthetic Android bridge."""
import base64
import json

from playwright.sync_api import sync_playwright
from browser_support import app_origin, block_external_requests, launch_browser, open_app, screenshot

PIC = base64.b64decode(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLttAAAAABJRU5ErkJggg=="
)
UPLOAD = {"name": "synthetic.png", "mimeType": "image/png", "buffer": PIC}


def button(page, name):
    return page.get_by_role("button", name=name, exact=True)


def settled(page):
    page.wait_for_function("() => !interactionPending && !storageIssue")


def action(page, name, value=None):
    selector = f'[data-action="{name}"]'
    if value is not None:
        selector += f'[data-value="{value}"]'
    return page.locator(selector)


def choose_slots(page, names):
    for slot, garment in zip(("Top", "Bottom", "Shoes"), names):
        action(page, "choose-slot", slot).first.click()
        page.get_by_role("button", name=garment, exact=False).click()


BRIDGE = """
(() => {
    let active;
    window.tryOnMode='waiting';
    window.bridgeEvents=[];
    const reply=(request,ok,result)=>setTimeout(()=>window.__wardrobeNativeResult(request,ok,result));
    window.WardrobeNative={
        startTryOn(request,id,person,garment,category,photoType) {
            active={id,person};
            bridgeEvents.push({kind:'start',id,category,photoType,
                jpeg:[person,garment].every(image=>image.startsWith('data:image/jpeg;base64,'))});
            reply(request,true,'Started');
        },
        pollTryOn(request,id) {
            const phase=tryOnMode==='quota'?'failed':tryOnMode==='waiting'?'waiting':'ready';
            const result=JSON.stringify({phase,message:phase==='failed'?'Free try-on capacity is full.':''});
            reply(request,true,result);
        },
        cancelTryOn(request,id) {bridgeEvents.push({kind:'cancel',id});reply(request,true,'Canceled');},
        takeTryOnResult(request,id) {
            bridgeEvents.push({kind:'take',id});
            const result=tryOnMode==='external'?'https://example.invalid/person.jpg':active.person;
            if(tryOnMode==='late')window.deliverLateResult=()=>reply(request,true,result);
            else reply(request,true,result);
        },
        saveTryOnImage(request,data) {
            bridgeEvents.push({kind:'save',longEnough:data.length>100});reply(request,true,'Saved');
        }
    };
})();
"""

with app_origin() as origin, sync_playwright() as p:
    browser = launch_browser(p)
    context = browser.new_context(viewport={"width": 390, "height": 844}, accept_downloads=True)
    block_external_requests(context)
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    open_app(page, origin)
    button(page, "Explore with sample wardrobe").click()
    settled(page)
    seed = page.evaluate("""async () => {
      state.items.push(
        C.item({id:'sized-shorts',name:'Shorts for warm weather',category:'Shorts',images:[DEMO_IMAGES[0]]}),
        C.item({id:'poor-fit',name:'Small green shirt',category:'Shirts',images:[DEMO_IMAGES[0]]})
      );
      state.outfits[0].photos=[DEMO_IMAGES[3]];
      state.drafts=[{id:'review-draft',status:'pending',item:C.item({id:'draft-item',images:[DEMO_IMAGES[4]]})}];
      state.wears=[{id:'old-wear',outfitId:state.outfits[0].id,itemIds:state.outfits[0].itemIds.slice(),date:C.dateKey()}];
      const tomorrow=new Date();tomorrow.setDate(tomorrow.getDate()+1);
      state.plans=[
        {id:'today-short-plan',date:C.dateKey(),outfitId:'shorts-look',occasion:'Everyday',notes:''},
        {id:'future-plan',date:C.dateKey(tomorrow),outfitId:state.outfits[0].id,occasion:'Work',notes:'Keep plan notes'}
      ];
      state.outfits.push(C.outfit({id:'shorts-look',name:'A warm-day outfit',itemIds:[state.items[0].id,'sized-shorts',state.items[2].id]}));
      const old=structuredClone(state);old.version=1;delete old.captures;
      for(const item of [...old.items,...old.drafts.map(d=>d.item)]){delete item.size;delete item.fit;delete item.warmth;}
      await new Promise((resolve,reject)=>{
        const tx=db.transaction('store','readwrite');tx.objectStore('store').put(old,'data');
        tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);
      });
      return old;
    }""")
    # Abort the first migration after the checkpoint put. Both writes must roll back.
    page.add_init_script("""if(sessionStorage.getItem('fail-upgrade')==='yes'){
      const put=IDBObjectStore.prototype.put;
      IDBObjectStore.prototype.put=function(value,key){
        const request=put.call(this,value,key);
        if(key==='data'&&value.version===2)this.transaction.abort();
        return request;
      };
    }""")
    page.evaluate("sessionStorage.setItem('fail-upgrade','yes')")
    page.reload()
    page.get_by_role("heading", name="Changes have not been saved").wait_for()
    assert page.evaluate("readStorage('data')") == seed
    assert page.evaluate("readStorage(CHECKPOINT_KEY,true)") is None
    page.evaluate("sessionStorage.removeItem('fail-upgrade')")
    page.reload()
    page.wait_for_function("() => state.onboarded && state.version===2 && hasUpgradeCheckpoint")
    assert page.evaluate("readStorage(CHECKPOINT_KEY)") == seed
    assert page.evaluate("state.outfits[0].photos") == seed["outfits"][0]["photos"]
    assert page.evaluate("state.wears") == seed["wears"]
    assert page.evaluate("state.drafts[0].item.images") == seed["drafts"][0]["item"]["images"]
    # Fit, size and chips persist independently of availability and retain custom Unicode.
    page.locator("#nav").get_by_role("button", name="Wardrobe").click()
    action(page, "item", "poor-fit").click()
    action(page, "edit-item", "poor-fit").click()
    page.get_by_label("Size", exact=True).fill("EU 42")
    page.get_by_text("Too small", exact=True).click()
    season = page.locator('[data-tag-family="season"]')
    season.get_by_role("button", name="Winter", exact=True).click()
    season.get_by_role("button", name="Spring", exact=True).click()
    season.get_by_role("button", name="Spring", exact=True).click()
    season.locator("summary").click()
    season.get_by_label("Custom season").fill("نوروز")
    season.get_by_role("button", name="Add", exact=True).click()
    button(page, "Save clothing item").click()
    settled(page)
    saved = page.evaluate("findItem('poor-fit')")
    assert (saved["fit"], saved["status"], saved["size"], saved["season"]) == ("too-small", "Ready", "EU 42", "Winter, نوروز")
    action(page, "edit-item", "poor-fit").click()
    assert season.get_by_role("button", name="نوروز", exact=True).get_attribute("aria-pressed") == "true"
    button(page, "Back").click()

    # Today sends the actual local date and stays usable when free capacity is exhausted.
    page.evaluate("""() => {
      state.profile.temperature='14.9';
      state.settings={provider:'groq',aiEnabled:true,groqFreeConfirmed:true,dailyAI:true};
      sessionKeys.groq='SYNTHETIC_TEST_ONLY';
      window.aiRequests=[];window.aiMode='valid';
      window.fetch=async (url,options)=>{
        const body=JSON.parse(options.body),input=JSON.parse(body.messages.at(-1).content);
        aiRequests.push(input);
        if(aiMode==='quota')return new Response('',{status:429,headers:{'Retry-After':'60'}});
        if(input.pieces)return new Response(JSON.stringify({choices:[{message:{content:JSON.stringify({name:'City layers'})}}]}));
        const ids=['Top','Bottom','Shoes'].map(slot=>input.wardrobe.find(i=>C.slotOf(i.category)===slot).id);
        const content=JSON.stringify({outfits:[{name:'AI city outfit',itemIds:ids,reason:'Matched to the weather'}]});
        return new Response(JSON.stringify({choices:[{message:{content}}]}));
      };
      setTab('today');activeDate=state.plans[1].date;
      planContext={date:activeDate,occasion:'Work'};
    }""")
    page.get_by_text("AI city outfit", exact=True).wait_for()
    request = page.evaluate("aiRequests[0]")
    assert request["preferences"]["date"] == page.evaluate("C.dateKey()")
    assert request["preferences"]["temperature"] == 14.9
    assert not {"sized-shorts", "poor-fit"} & {i["id"] for i in request["wardrobe"]}
    assert page.locator("#today-suggestion-source").inner_text() == "AI suggestion"
    page.evaluate("""() => {
        window.actualDateKey=C.dateKey;
        C.dateKey=(date)=>date?actualDateKey(date):activeDate;
        aiMode='quota';refreshToday();
    }""")
    page.get_by_text("Free quota reached.", exact=False).wait_for()
    assert page.evaluate("aiRequests.at(-1).preferences.date") == seed["plans"][1]["date"]
    assert not page.evaluate("currentSuggestion().itemIds.includes('sized-shorts')")
    assert page.locator("#today-suggestion-source").inner_text() in ("From your plan", "Local suggestion")
    page.evaluate("() => {C.dateKey=actualDateKey;aiMode='valid';state.settings.dailyAI=false;setTab('planner');}")

    # Save the selected planner day's photo without a matching outfit or a wear record.
    assert action(page, "attach-date").get_attribute("data-value") == seed["plans"][1]["date"]
    action(page, "attach-date").click()
    assert page.get_by_label("Date worn").input_value() == seed["plans"][1]["date"]
    page.locator('input[data-file="attach"]').set_input_files(UPLOAD)
    button(page, "Save photo").click()
    page.wait_for_function("() => state.captures.length===1 && !interactionPending")
    capture = page.evaluate("state.captures[0]")
    assert capture["outfitId"] is None
    action(page, "style-photo").click()
    button(page, "Create an outfit for this photo").click()
    choose_slots(page, ("Black turtleneck", "Blue straight jeans", "Cream sneakers"))
    page.get_by_label("Outfit name").fill("My own name")
    button(page, "Suggest another with AI").click()
    page.get_by_text("City layers", exact=True).wait_for()
    assert page.get_by_label("Outfit name").input_value() == "My own name"
    button(page, "Use AI name").click()
    assert page.get_by_label("Outfit name").input_value() == "City layers"
    page.get_by_label("Outfit name").fill("")
    button(page, "Save outfit and match photo").click()
    settled(page)
    matched = page.evaluate("state.captures[0]")
    assert matched == {**capture, "outfitId": matched["outfitId"]} and matched["outfitId"]
    assert page.evaluate("findOutfit(state.captures[0].outfitId).name") == ""
    assert page.evaluate("state.wears") == seed["wears"]

    # Replace the top from an existing plan and keep the original photos and history.
    button(page, "Back").click()
    action(page, "open-plan", "future-plan").first.click()
    button(page, "View selected outfit").click()
    original_id = seed["outfits"][0]["id"]
    shirt_id = seed["outfits"][0]["itemIds"][0]
    action(page, "outfit-piece", shirt_id).first.click()
    button(page, "View larger").click()
    button(page, "Zoom in").click()
    assert "scale(1.5)" in page.locator("#full-garment-photo").get_attribute("style")
    button(page, "Close").click()
    action(page, "replace-item", shirt_id).click()
    page.get_by_role("button", name="Black turtleneck", exact=False).click()
    page.get_by_role("heading", name="Review replacement").wait_for()
    page.wait_for_function("""() => [...document.querySelectorAll('#app .replacement-compare img, #app .garments img')]
        .every(image=>image.complete&&image.naturalWidth>0)""")
    screenshot(page, "planner-garment-replacement.png")
    assert page.evaluate("state.outfits.length") == 3
    button(page, "Choose a different garment").click()
    assert page.evaluate("state.plans[1].outfitId") == original_id
    page.get_by_role("button", name="Black turtleneck", exact=False).click()
    button(page, "Use variation in this plan").click()
    page.get_by_role("heading", name="Plan an outfit", exact=True).wait_for()
    assert page.locator('#plan-form textarea[name="notes"]').input_value() == "Keep plan notes"
    assert page.get_by_label("Date", exact=True).input_value() == capture["date"]
    assert page.evaluate("state.plans[1].outfitId") == original_id
    button(page, "Save plan").click()
    settled(page)
    assert page.evaluate("state.plans[1].outfitId") not in (original_id, matched["outfitId"])
    assert page.evaluate("state.outfits[0].photos") == seed["outfits"][0]["photos"]
    assert page.evaluate("state.wears") == seed["wears"]
    page.evaluate("id=>navigate('outfit',{id})", matched["outfitId"])
    button(page, "Delete outfit").click()
    button(page, "Confirm").click()
    settled(page)
    assert page.evaluate("state.captures[0]") == capture
    assert page.evaluate("state.wears") == seed["wears"]
    assert not errors, errors
    context.close()

    # The Android-side JS contract: no upload before consent, quota/late/invalid replies,
    # and generated bytes are saved separately from wardrobe backups and real photos.
    context = browser.new_context(viewport={"width": 390, "height": 844})
    context.add_init_script(BRIDGE)
    block_external_requests(context)
    page = context.new_page()
    page.on("pageerror", lambda error: errors.append(str(error)))
    open_app(page, origin)
    button(page, "Explore with sample wardrobe").click()
    settled(page)
    button(page, "Try on me").click()
    top = page.evaluate("tryOnItems(tryOn).find(item=>C.slotOf(item.category)==='Top').id")
    page.get_by_label("Garment", exact=True).select_option(value=top)
    page.locator('input[data-file="tryon-person"]').set_input_files(UPLOAD)
    button(page, "Review photos and continue").click()
    assert page.evaluate("bridgeEvents.length") == 0
    assert "Hugging Face" in page.locator("#modal").inner_text()
    assert page.locator("#modal .tryon-photos img").count() == 2
    assert page.locator("#modal .tryon-photos img[data-photo]").count() == 0
    button(page, "Cancel").click()
    assert page.evaluate("bridgeEvents.length") == 0

    def generate(mode):
        page.evaluate("mode=>tryOnMode=mode", mode)
        button(page, "Review photos and continue").click()
        page.get_by_role("checkbox").check()
        button(page, "Agree and generate free preview").click()

    generate("quota")
    page.get_by_text("Free try-on capacity is full.", exact=True).wait_for()
    event = page.evaluate("bridgeEvents.find(e=>e.kind==='start')")
    assert event["jpeg"] and event["category"] == "tops" and event["photoType"] == "flat-lay"
    generate("external")
    page.get_by_text("The preview image is invalid.", exact=True).wait_for()
    generate("late")
    page.wait_for_function("() => bridgeEvents.filter(e=>e.kind==='take').length===2")
    button(page, "Cancel try-on").click()
    page.evaluate("deliverLateResult()")
    page.wait_for_function("() => Object.keys(pending).length===0")
    assert page.locator("h2").filter(has_text="Your AI preview").count() == 0
    assert page.evaluate("tryOn.result === '' && tryOn.person.startsWith('data:image/jpeg;base64,')")
    generate("valid")
    page.get_by_role("heading", name="Your AI preview").wait_for()
    assert page.locator(".tryon-photos img[data-photo]").count() == 0
    screenshot(page, "try-on-preview-flow-synthetic.png")
    button(page, "Save AI preview image").click()
    page.wait_for_function("() => bridgeEvents.some(e=>e.kind==='save'&&e.longEnough) && !interactionPending")
    portable = page.evaluate("JSON.stringify(C.exportData(state,true,true))")
    assert not json.loads(portable)["captures"]
    assert page.evaluate("tryOn.result") not in portable
    button(page, "Back").first.click()
    assert page.evaluate("tryOn===null")
    assert not errors, errors
    browser.close()

print("PASS: atomic v1 upgrade, fit and tags, dated AI and quota fallback, photo journal and plan variation, try-on consent and cancel")
