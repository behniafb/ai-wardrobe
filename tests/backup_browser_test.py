"""A large synthetic recovery backup crosses the Android bridge in bounded chunks."""
import json

from playwright.sync_api import sync_playwright
from browser_support import app_origin, block_external_requests, launch_browser, open_app

BRIDGE = """
(() => {
    window.backupCalls=[];
    window.backupChunks=[];
    window.backupMode='success';
    const reply=(request,ok,value)=>setTimeout(()=>window.__wardrobeNativeResult(request,ok,value));
    window.WardrobeNative={
      beginBackup(request,job,filename,mime) {
        backupCalls.push({kind:'begin',job,filename,mime});
        backupChunks=[];
        reply(request,true,'Ready');
      },
      appendBackup(request,job,chunk) {
        backupCalls.push({kind:'append',length:chunk.length});
        if(backupMode==='fail'&&backupChunks.length===4)reply(request,false,'Synthetic disk full');
        else {backupChunks.push(chunk);reply(request,true,'Written');}
      },
      finishBackup(request,job) {
        backupCalls.push({kind:'finish'});
        window.backupText=backupChunks.join('');
        reply(request,true,'Saved');
      },
      abortBackup(request,job) {backupCalls.push({kind:'abort'});reply(request,true,'Canceled');}
    };
})();
"""

with app_origin() as origin, sync_playwright() as p:
    browser = launch_browser(p)
    context = browser.new_context(viewport={"width": 390, "height": 844})
    context.add_init_script(BRIDGE)
    block_external_requests(context)
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    open_app(page, origin)
    page.get_by_role("button", name="Explore with sample wardrobe").click()
    page.wait_for_function("() => state.onboarded && !interactionPending")
    page.evaluate("""async () => {
      const photo='data:image/jpeg;base64,'+'A'.repeat(600000);
      state.captures=Array.from({length:20},(_,i)=>({
        id:'synthetic-'+i,date:'2026-12-17',outfitId:null,image:photo
      }));
      state.items[0].images=[photo];
      state.items[0].originalImages=[photo];
      state.outfits[0].photos=[photo];
      state.drafts=[{id:'pending-photo',status:'pending',
        item:C.item({id:'draft-photo',name:'',category:'Shirts',images:[photo]})}];
      await save();
      setTab('profile');
      navigate('data');
    }""")
    original = page.evaluate("JSON.stringify(state)")
    page.get_by_role("button", name="Full recovery backup").click()
    page.wait_for_function("() => backupCalls.some(call=>call.kind==='finish') && !interactionPending")
    exported = json.loads(page.evaluate("backupText"))
    assert exported["version"] == 2 and len(exported["captures"]) == 20
    assert exported["captures"][19]["image"] == exported["captures"][0]["image"]
    assert exported["items"][0]["images"] == exported["items"][0]["originalImages"]
    assert exported["outfits"][0]["photos"] and len(exported["drafts"]) == 1
    assert "settings" not in exported and "photoAnalysis" not in exported
    assert len(page.evaluate("backupText")) > 12_000_000
    assert max(page.evaluate("backupCalls.filter(c=>c.kind==='append').map(c=>c.length)")) <= 32_768
    assert page.evaluate("JSON.stringify(state)") == original
    assert page.evaluate("""() => {
      const data=C.exportData(state,false,false);
      const yaml=[...exportSegments(data,'yaml')].join('');
      return JSON.stringify(C.fromYAML(yaml))===JSON.stringify(data);
    }""")
    page.get_by_label("Include local photos in the export").uncheck()
    page.get_by_role("button", name="Export JSON").click()
    page.wait_for_function("() => backupCalls.filter(call=>call.kind==='finish').length===2 && !interactionPending")
    plain = json.loads(page.evaluate("backupText"))
    assert not plain["items"][0]["images"] and not plain["outfits"][0]["photos"]
    assert all("image" not in capture for capture in plain["captures"])
    page.evaluate("backupMode='fail'")
    page.get_by_role("button", name="Full recovery backup").click()
    page.wait_for_function("() => backupCalls.some(call=>call.kind==='abort') && !interactionPending")
    assert page.evaluate("JSON.stringify(state)") == original
    assert not errors, errors
    browser.close()

print("PASS: 20 photo recovery backup streamed intact, metadata export and interrupted transfer preserve saved data")
