from pathlib import Path
from playwright.sync_api import sync_playwright
import base64, json
from browser_support import app_origin, launch_browser, block_external_requests, open_app
ROOT=Path(__file__).resolve().parents[1]
PIC=base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLttAAAAABJRU5ErkJggg==')
with app_origin() as origin, sync_playwright() as p:
    browser=launch_browser(p)
    page=browser.new_page(viewport={'width':390,'height':844});page.set_default_timeout(7000)
    block_external_requests(page.context)
    errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
    # Real localhost origin; no real API requests.
    open_app(page,origin)
    page.get_by_role('button',name='Explore with sample wardrobe').click();page.get_by_text("Today's outfit",exact=True).wait_for()
    # Build a new outfit using actual independent slots and save.
    page.locator('#nav').get_by_role('button',name='Stylist').click();page.get_by_role('button',name='Build an outfit',exact=False).click()
    for slot,garment in [('Top','White Oxford shirt'),('Bottom','Blue straight jeans'),('Shoes','Cream sneakers')]:
        page.locator(f'[data-action=choose-slot][data-value={slot}]').first.click();page.get_by_role('button',name=garment,exact=False).click()
    page.get_by_label('Outfit name',exact=True).fill('My test outfit');page.get_by_role('button',name='Save outfit',exact=True).click();page.get_by_text('My test outfit',exact=True).wait_for();assert page.evaluate('state.outfits.find(o=>o.name==="My test outfit").itemIds.length===3')
    # Attach and move a real photo between outfit records.
    page.get_by_role('button',name='Add photo',exact=True).click();page.locator('input[data-file=attach]').set_input_files({'name':'test.png','mimeType':'image/png','buffer':PIC})
    page.get_by_role('button',name='Save photo',exact=True).click();page.wait_for_function('() => state.captures[0]?.outfitId===findOutfit(page.id)?.id && !interactionPending');page.locator('[data-action=style-photo]').first.click();page.get_by_label('Attach to a different outfit').select_option(index=1);page.get_by_role('button',name='Save photo details',exact=True).click();page.wait_for_function('() => state.captures[0]?.outfitId===state.outfits[0].id && !interactionPending')
    # Batch upload, edit one draft manually, save it while another remains.
    page.evaluate('setTab("wardrobe")');page.get_by_role('button',name='Add item',exact=True).click();page.locator('input[data-file=batch]').set_input_files([{'name':'one.png','mimeType':'image/png','buffer':PIC},{'name':'two.png','mimeType':'image/png','buffer':PIC}]);page.get_by_role('heading',name='Review clothing photos').wait_for();page.get_by_role('button',name='Review / edit').first.click();page.get_by_label('Name',exact=True).fill('Photo batch item');page.get_by_label('Category',exact=True).select_option('Shirts');page.get_by_role('button',name='Confirm item').click();page.get_by_role('button',name='Accept and save 1 valid items').click();assert page.evaluate('state.drafts.length===1 && state.items.some(i=>i.name==="Photo batch item")')
    page.wait_for_function('() => !interactionPending')
    # Generate structured outfit with mocked Groq HTTP response, exercise availability guard.
    page.evaluate('''() => {
        state.settings={provider:'groq',aiEnabled:true,groqFreeConfirmed:true,dailyAI:false};
        sessionKeys.groq='TEST_ONLY';
        window.fetch=async (url,options)=>{
            const body=JSON.parse(options.body),wardrobe=JSON.parse(body.messages.at(-1).content).wardrobe;
            window.lastAIRequest={url,body};
            const ids=['Top','Bottom','Shoes'].map(slot=>wardrobe.find(i=>C.slotOf(i.category)===slot).id);
            const content=JSON.stringify({outfits:[{name:'Mock AI look',itemIds:ids,reason:'Matched existing clothing'}]});
            return new Response(JSON.stringify({choices:[{message:{content}}]}));
        };
        setTab('stylist');
    }''')
    page.get_by_role('button',name='Generate outfits',exact=True).click();page.get_by_role('button',name='Generate with free AI').click();page.get_by_text('Mock AI look',exact=True).wait_for();assert page.evaluate('lastAIRequest.body.model==="openai/gpt-oss-20b"');assert page.evaluate('JSON.stringify(lastAIRequest.body).indexOf("data:image")===-1')
    # Check YAML format export and explicit privacy handling.
    assert page.evaluate('C.fromYAML(C.toYAML(C.exportData(state))).items.length===state.items.length')
    assert not errors,errors
    print('PASS: independent outfit slots, save outfit, attach and reattach real photo, batch manual review and partial save, mocked free-tier text request and structured AI output validation, YAML round-trip')
    browser.close()
