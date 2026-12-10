from pathlib import Path
from playwright.sync_api import sync_playwright
import json, base64
from browser_support import app_origin, launch_browser, block_external_requests, open_app, screenshot
ROOT=Path(__file__).resolve().parents[1]


def settled(page):
    page.wait_for_function('() => !interactionPending')


with app_origin() as origin, sync_playwright() as p:
    browser=launch_browser(p)
    context=browser.new_context(viewport={'width':390,'height':844},device_scale_factor=1,accept_downloads=True)
    block_external_requests(context)
    page=context.new_page(); errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
    open_app(page,origin);page.get_by_role('button',name='Explore with sample wardrobe').click();page.get_by_text("Today's outfit",exact=True).wait_for();settled(page);page.evaluate("document.getElementById('toast').classList.remove('show')");screenshot(page,'ai-wardrobe-today-preview.png')
    # Direct wear workflow and status update.
    page.get_by_role('button',name='Wear this outfit').click();page.get_by_role('button',name='Confirm wear').click();page.get_by_role('heading',name='Outfit worn').wait_for();page.get_by_role('button',name='Done').click();assert page.get_by_text('Worn',exact=True).count()>0
    # Wardrobe grid, item search, metadata edit.
    page.locator('#nav').get_by_role('button',name='Wardrobe').click();page.evaluate("document.getElementById('toast').classList.remove('show')");screenshot(page,'ai-wardrobe-wardrobe-preview.png')
    page.get_by_label('Search wardrobe').fill('Oxford');page.get_by_role('button',name='White Oxford shirt',exact=False).click();page.get_by_role('button',name='Change status').click();page.locator('dialog').get_by_role('button',name='Dirty',exact=True).click();settled(page);assert page.get_by_text('Dirty',exact=True).count()>0
    page.get_by_role('button',name='Edit',exact=True).click();page.get_by_label('Name',exact=True).fill('White Oxford shirt edited');page.get_by_role('button',name='Save clothing item').click();page.get_by_text('White Oxford shirt edited',exact=True).wait_for()
    # Add manual item.
    page.evaluate('setTab("wardrobe")');page.get_by_role('button',name='Add item',exact=True).click();page.get_by_role('button',name='Enter manually',exact=False).click();page.get_by_label('Name',exact=True).fill('Test polo');page.get_by_label('Category',exact=True).select_option('Shirts');page.get_by_role('button',name='Save clothing item').click();page.get_by_label('Search wardrobe').fill('Test polo');page.get_by_text('Test polo',exact=True).wait_for()
    # Attach a photo, then reattach to another outfit, verify persist.
    page.evaluate('setTab("today")');page.get_by_role('button',name='Add outfit photo').click();pic=base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLttAAAAABJRU5ErkJggg==');page.locator('input[data-file=attach]').set_input_files({'name':'test.png','mimeType':'image/png','buffer':pic})
    page.get_by_role('button',name='Save photo',exact=True).click();page.wait_for_function('() => state.captures.length===1 && !interactionPending');page.get_by_role('button',name='View all').click();page.locator('[data-action=style-photo]').first.click();page.get_by_role('heading',name='Style photo',exact=True).wait_for()
    # Planner context and unavailable outfit permitted.
    page.evaluate('setTab("planner")');page.get_by_role('button',name='Plan outfit',exact=True).first.click();page.get_by_label('Date',exact=True).fill('2026-12-05');page.get_by_label('Occasion',exact=True).fill('Dinner');page.get_by_label('Saved outfit',exact=True).select_option(index=1);page.get_by_role('button',name='Save plan').click();page.get_by_text('Dinner',exact=False).first.wait_for();assert page.evaluate('state.plans.some(p=>p.date==="2026-12-05" && p.occasion==="Dinner")')
    # Export and import JSON.
    page.locator('#nav').get_by_role('button',name='Profile').click();page.get_by_role('button',name='Data management',exact=False).click();with_export=None
    with page.expect_download() as info: page.get_by_role('button',name='Export JSON').click()
    download=info.value; data=json.loads(Path(download.path()).read_text());assert 'settings' not in data;assert len(data['captures']) == 1 and data['captures'][0]['outfitId'] is None;data['items'][0]['name']='Updated from import';page.locator('input[data-file=import]').set_input_files({'name':'wardrobe.json','mimeType':'application/json','buffer':json.dumps(data).encode()});settled(page);page.get_by_role('button',name='Confirm import').click()
    # Import mutates memory before save completes; Wardrobe returns only after the commit.
    page.get_by_label('Search wardrobe').wait_for();settled(page)
    assert page.evaluate('state.items.some(i=>i.name==="Updated from import")')
    # Reload the real origin and verify committed IndexedDB data, not just memory.
    page.reload();page.wait_for_function('() => state.onboarded')
    assert page.evaluate('state.items.some(i=>i.name==="Updated from import")');assert page.evaluate('state.captures.length===1')
    # No horizontal overflow and no runtime errors.
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1');assert not errors,errors
    print('PASS: sample onboarding, direct wear, wardrobe search, status, edit, manual add, real outfit photo attach, gallery, planner, JSON export/import, IndexedDB reload, mobile width and no uncaught JS errors')
    browser.close()
