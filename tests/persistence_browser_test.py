"""P0 persistence, transaction failure and real-photo lifecycle regression tests."""
import base64
import json
from pathlib import Path
import tempfile

from playwright.sync_api import sync_playwright
from browser_support import app_origin, browser_options, block_external_requests, open_app

PIC = base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLttAAAAABJRU5ErkJggg==')


def settled(page):
    page.wait_for_function('() => !interactionPending')


def add_manual(page, name):
    settled(page)
    page.evaluate('setTab("wardrobe")')
    page.get_by_role('button', name='Add item', exact=True).click()
    page.get_by_role('button', name='Enter manually', exact=False).click()
    page.get_by_label('Name', exact=True).fill(name)
    page.get_by_label('Category', exact=True).select_option('Shirts')


with app_origin() as origin, tempfile.TemporaryDirectory(prefix='wardrobe-browser-') as profile, sync_playwright() as p:
    options = browser_options(p)
    context = p.chromium.launch_persistent_context(profile, viewport={'width': 390, 'height': 844}, accept_downloads=True, **options)
    block_external_requests(context)
    page = context.pages[0]
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    open_app(page, origin)
    page.get_by_role('button', name='Explore with sample wardrobe').click()
    settled(page)
    # Reject duplicate taps while the actual transaction is committing.
    page.get_by_role('button', name='Wear this outfit').click()
    page.get_by_role('button', name='Confirm wear').evaluate('(button) => { button.click(); button.click(); }')
    page.get_by_role('heading', name='Outfit worn').wait_for()
    settled(page)
    assert page.evaluate('state.wears.length === 1')
    page.get_by_role('button', name='Done').click()
    # Opaque synthetic photo-sized fixtures contain no private image data.
    large_photos = page.evaluate("""() => [[1600,2400,'#426d53'],[2400,1600,'#d79845']].map(([width,height,color])=>{
      const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
      const ctx=canvas.getContext('2d');ctx.fillStyle=color;ctx.fillRect(0,0,width,height);
      ctx.fillStyle='#eee4cc';ctx.fillRect(width/4,height/4,width/2,height/2);
      return canvas.toDataURL('image/png').split(',')[1];
    })""")
    page.get_by_role('button', name='Add outfit photo').click()
    source_id = page.evaluate('state.outfits[0].id')
    page.get_by_label('Matching outfit (optional)').select_option(source_id)
    page.locator('input[data-file=attach]').set_input_files([
        {'name':'portrait.png','mimeType':'image/png','buffer':base64.b64decode(large_photos[0])},
        {'name':'landscape.png','mimeType':'image/png','buffer':base64.b64decode(large_photos[1])},
        {'name':'unrelated.png','mimeType':'image/png','buffer':PIC},
    ])
    page.get_by_role('button', name='Save photos', exact=True).click()
    page.wait_for_function('() => state.captures.length === 3 && !interactionPending')
    ids = page.evaluate('state.captures.map(c=>c.id)')
    initial_photos = page.evaluate('(id) => state.captures.filter(c=>c.outfitId===id).map(c=>c.image)', source_id)
    dimensions = page.evaluate("""async id => Promise.all(state.captures.filter(c=>c.outfitId===id).map(c=>c.image).map(src=>new Promise((resolve,reject)=>{
      const image=new Image();image.onload=()=>resolve([image.naturalWidth,image.naturalHeight]);
      image.onerror=reject;image.src=src;
    })))""", source_id)
    assert dimensions == [[800,1200],[1200,800],[1,1]], dimensions
    assert all(src.startswith('data:image/jpeg;base64,') for src in initial_photos)
    # Duplicate through the UI to create a different saved outfit with independent photos.
    page.evaluate('(id) => navigate("outfit",{id})', source_id)
    page.get_by_role('button', name='Duplicate outfit', exact=True).click()
    page.get_by_label('Outfit name', exact=True).fill('Photo destination')
    page.get_by_role('button', name='Save outfit', exact=True).click()
    settled(page)
    target_id = page.evaluate('state.outfits.find(o=>o.name === "Photo destination").id')
    page.evaluate('setTab("profile")')
    page.get_by_role('button', name='My style photos', exact=False).click()
    page.locator(f'[data-action="style-photo"][data-value="capture:{ids[0]}"]').click()
    page.get_by_role('button', name='View photo full screen').click()
    page.locator('dialog img').wait_for()
    assert page.locator('dialog img').get_attribute('src') == initial_photos[0]
    page.get_by_role('button', name='Close', exact=True).click()
    page.get_by_label('Attach to a different outfit').select_option(target_id)
    page.get_by_role('button', name='Save photo details', exact=True).click()
    settled(page)
    assert page.evaluate('(id) => state.captures.filter(c=>c.outfitId===id).map(c=>c.image)', target_id) == [initial_photos[0]]
    assert page.evaluate('(id) => state.captures.filter(c=>c.outfitId===id).map(c=>c.image)', source_id) == initial_photos[1:]
    page.locator('[data-action=back]').click()
    page.locator(f'[data-action="style-photo"][data-value="capture:{ids[1]}"]').click()
    page.get_by_role('button', name='Remove photo', exact=True).click()
    page.get_by_role('button', name='Confirm', exact=True).click()
    settled(page)
    assert page.evaluate('(id) => state.captures.filter(c=>c.outfitId===id).map(c=>c.image)', source_id) == [initial_photos[2]]
    assert page.evaluate('(id) => state.captures.filter(c=>c.outfitId===id).map(c=>c.image)', target_id) == [initial_photos[0]]
    assert page.evaluate('state.captures.length') == 2
    # The final associations, removal and unrelated attachment survive both restart checks below.
    add_manual(page, 'Persisted garment')
    page.get_by_role('button', name='Save clothing item').click()
    settled(page)
    page.get_by_role('button', name='Add item', exact=True).click()
    page.locator('input[data-file=batch]').set_input_files({'name': 'pending.png', 'mimeType': 'image/png', 'buffer': PIC})
    page.wait_for_function('() => state.drafts.length === 1 && !interactionPending')
    page.evaluate('''async () => {
      state.profile.name = 'Local persistence fixture';
      state.settings = {provider:'openrouter', aiEnabled:false, groqFreeConfirmed:false};
      state.plans.push({id:'persistence-plan',date:'2027-01-03',outfitId:state.outfits[0].id,occasion:'Offline plan',notes:'Retained'});
      state.feedback.push({id:'feedback-test',wearId:state.wears[0].id,date:C.dateKey(),rating:'4',notes:'Offline feedback'});
      await save();
    }''')
    snapshot = page.evaluate('JSON.stringify(state)')
    page.reload()
    page.wait_for_function('() => state.profile.name === "Local persistence fixture"')
    assert page.evaluate('JSON.stringify(state)') == snapshot
    # Close the entire browser and reopen the same profile: IndexedDB must survive.
    context.close()
    context = p.chromium.launch_persistent_context(profile, viewport={'width': 320, 'height': 640}, accept_downloads=True, **options)
    block_external_requests(context)
    page = context.pages[0]
    page.on('pageerror', lambda e: errors.append(str(e)))
    open_app(page, origin)
    assert page.evaluate('JSON.stringify(state)') == snapshot
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
    context.close()
    browser = p.chromium.launch(**options)
    context = browser.new_context(viewport={'width': 390, 'height': 844}, accept_downloads=True)
    block_external_requests(context)
    page = context.new_page()
    page.on('pageerror', lambda e: errors.append(str(e)))
    open_app(page, origin)
    page.evaluate('async snapshot => { state=JSON.parse(snapshot); await save(); render(); }', snapshot)
    # Simulate transaction abort, including an apparently successful put request.
    add_manual(page, 'Unsaved recovery garment')
    page.evaluate('''() => {
      window.originalPut = IDBObjectStore.prototype.put;
      IDBObjectStore.prototype.put = function(...args) {
        const result = originalPut.apply(this,args); this.transaction.abort(); return result;
      };
    }''')
    page.get_by_role('button', name='Save clothing item').click()
    page.get_by_role('heading', name='Changes have not been saved').wait_for()
    settled(page)
    assert page.evaluate('app.inert && nav.inert && editor.item.name === "Unsaved recovery garment"')
    stored = page.evaluate('''() => new Promise((resolve,reject) => {
      const tx=db.transaction('store'),req=tx.objectStore('store').get('data');
      req.onsuccess=()=>resolve(JSON.stringify(req.result));req.onerror=()=>reject(req.error);
    })''')
    assert stored == snapshot
    with page.expect_download() as downloaded:
        page.get_by_role('button', name='Export recovery backup').click()
    recovery = json.loads(Path(downloaded.value.path()).read_text())
    assert any(i['name'] == 'Unsaved recovery garment' for i in recovery['items'])
    assert len(recovery['drafts']) == 1
    assert len(recovery['captures']) == 2
    assert not any(initial_photos[1] == c['image'] for c in recovery['captures'])
    assert 'settings' not in recovery
    settled(page)
    page.evaluate('() => { IDBObjectStore.prototype.put = originalPut; }')
    page.get_by_role('button', name='Retry', exact=True).click()
    settled(page)
    assert page.locator('#storage-status').is_hidden()
    page.reload()
    page.wait_for_function('() => state.items.some(i=>i.name === "Unsaved recovery garment")')
    # A failed read must never become an empty wardrobe, even with readable fallback.
    before_read_error = page.evaluate('JSON.stringify(state)')
    page.evaluate('''async () => {
      window.originalTransaction = IDBDatabase.prototype.transaction;
      IDBDatabase.prototype.transaction = function(...args) {throw Error('Injected read failure');};
      await load(); render();
      IDBDatabase.prototype.transaction = originalTransaction;
    }''')
    page.get_by_role('heading', name='Your saved wardrobe could not be opened').wait_for()
    assert page.evaluate('JSON.stringify(state)') == before_read_error
    page.get_by_role('button', name='Retry', exact=True).click()
    settled(page)
    assert page.locator('#storage-status').is_hidden()
    assert page.evaluate('JSON.stringify(state)') == before_read_error
    assert not errors, errors
    browser.close()
    # Recover a valid fallback into an otherwise empty IndexedDB database.
    browser = p.chromium.launch(**options)
    context = browser.new_context()
    block_external_requests(context)
    page = context.new_page()
    open_app(page, origin)
    page.evaluate('''async () => {
      const fallback=C.empty();fallback.onboarded=true;fallback.profile.name='Fallback recovery';
      fallback.items.push(C.item({name:'Fallback garment',category:'Shirts'}));
      localStorage.setItem('wardrobe-v1',JSON.stringify(fallback));await load();render();
    }''')
    assert page.evaluate('state.profile.name === "Fallback recovery" && !!db')
    page.reload()
    page.wait_for_function('() => state.profile.name === "Fallback recovery"')
    # A previous IndexedDB success must prevent stale fallback reuse on open failure.
    page.evaluate('''async () => {
      const stale=C.empty();stale.profile.name='Stale fallback';
      localStorage.setItem('wardrobe-v1',JSON.stringify(stale));
      window.originalOpen=indexedDB.open;indexedDB.open=()=>{throw Error('Injected IDB unavailable');};
      await load();render();indexedDB.open=originalOpen;
    }''')
    page.get_by_role('heading', name='Your saved wardrobe could not be opened').wait_for()
    assert page.evaluate('state.profile.name !== "Stale fallback"')
    page.get_by_role('button', name='Retry', exact=True).click()
    settled(page)
    page.evaluate('async () => { await save(); }')
    assert page.evaluate('localStorage.getItem("wardrobe-v1") === null')
    # Damaged persisted data is shown as a recoverable opening error, not overwritten.
    page.evaluate('''async () => {
      await new Promise((resolve,reject)=>{const tx=db.transaction('store','readwrite');
        tx.objectStore('store').put({version:999},'data');tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);});
    }''')
    page.reload()
    page.get_by_role('heading', name='Your saved wardrobe could not be opened').wait_for()
    assert page.evaluate('app.inert && nav.inert && storageIssue === "load"')
    damaged = page.evaluate('''() => new Promise(resolve=>{const tx=db.transaction('store'),r=tx.objectStore('store').get('data');r.onsuccess=()=>resolve(r.result.version);})''')
    assert damaged == 999
    # Nested corruption at the supported schema version must also lock existing data.
    page.evaluate('''async () => {
      const bad=C.empty();bad.items.push(C.item({name:'Corrupt garment',category:'Shirts'}));
      bad.items[0].status='Invalid status';
      await new Promise((resolve,reject)=>{const tx=db.transaction('store','readwrite');
        tx.objectStore('store').put(bad,'data');tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);});
    }''')
    page.reload()
    page.get_by_role('heading', name='Your saved wardrobe could not be opened').wait_for()
    assert page.evaluate('storageIssue === "load" && app.inert')
    context.close()
    context = browser.new_context(accept_downloads=True)
    block_external_requests(context)
    page = context.new_page()
    open_app(page, origin)
    page.get_by_role('button', name='Import existing data', exact=True).click()
    settled(page)
    page.locator('input[data-file=import]').set_input_files({'name':'recovery.json','mimeType':'application/json','buffer':json.dumps(recovery).encode()})
    page.get_by_role('button', name='Confirm import', exact=True).click()
    settled(page)
    assert page.evaluate('state.drafts.length === 1 && state.captures.length===2 && state.items.some(i=>i.name === "Unsaved recovery garment")')
    page.reload()
    page.wait_for_function('() => state.drafts.length === 1 && state.captures.length===2')
    assert page.evaluate('state.wears.length === 1 && state.plans.some(p=>p.id === "persistence-plan")')
    assert page.evaluate('state.captures') == recovery['captures']
    browser.close()
    print('PASS: multiple photo attach/view/move/remove, 1600x2400 and 2400x1600 PNG compression to JPEG <=1200px, unrelated photo preservation; drafts/plans/history/settings across reload and full browser restart; duplicate wear protection; aborted transaction retains memory/durable snapshot and exports recovery; retry commit; recovery file import with drafts/photos/history; failed read preservation; localStorage recovery; schema/nested corrupt data protection; stale fallback prevention; 320px layout')
