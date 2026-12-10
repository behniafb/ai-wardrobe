"""Exercise the isolated design prototype, never the application's data or API."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import json
import sys
import threading

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / 'tests'))
from browser_support import launch_browser
from playwright.sync_api import sync_playwright

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass

def main():
    directory = Path(__file__).resolve().parent
    output = ROOT / '.verification/design-review/screenshots'
    output.mkdir(parents=True, exist_ok=True)
    server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=str(directory)))
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    errors = []
    try:
        with sync_playwright() as playwright:
            browser = launch_browser(playwright)
            context = browser.new_context(viewport={'width': 1280, 'height': 1040}, device_scale_factor=1)
            context.route('**/*', lambda route: route.continue_() if route.request.url.startswith('http://127.0.0.1:') else route.abort())
            page = context.new_page()
            page.on('pageerror', lambda error: errors.append(str(error)))
            page.goto(f'http://127.0.0.1:{server.server_port}/index.html')
            page.wait_for_function('window.DesignReview && document.querySelectorAll(".screen-link").length===18')
            page.evaluate("localStorage.setItem('wardrobe-v1','application-data-sentinel')")
            screens = page.evaluate('DesignReview.screens')
            for index, name in enumerate(screens, 1):
                page.evaluate('(name)=>DesignReview.jump(name)', name)
                page.wait_for_function('Array.from(document.querySelectorAll("#phone-screen img")).every(image=>image.complete)')
                assert page.locator('#phone-screen').inner_text().strip(), name
                assert page.evaluate('document.querySelector("#phone-screen").scrollWidth <= document.querySelector("#phone-screen").clientWidth'), name
                page.locator('.phone').screenshot(path=str(output / f'{index:02}-{name}.png'))

            page.locator('#reset-demo').click()
            page.locator('#phone-screen [data-action="photo-actions"][data-value="blacktop"]').click()
            assert page.locator('.sheet-item h2').inner_text() == 'Black knit top'
            page.locator('[data-action="view-image"]').click()
            page.locator('[data-action="zoom-in"]').click()
            assert page.locator('#zoom-value').inner_text() == '150%'
            page.locator('[aria-label="Close photo"]').click()
            assert page.locator('.sheet-item h2').inner_text() == 'Black knit top'
            page.locator('[data-action="replace"]').click()
            page.locator('[data-action="pick-replacement"][data-value="oxford"]').click()
            page.locator('[data-action="save-variation"]').click()
            page.locator('[name="outfitName"]').fill('')
            page.locator('[data-action="save-outfit"]').click()
            state = page.evaluate('DesignReview.getState()')
            assert len(state['outfits']) == 3
            assert state['outfits'][0]['itemIds'][0] == 'blacktop'
            assert state['outfits'][0]['photos'] == ['legacy-sample']
            assert state['outfits'][-1]['name'] == ''
            assert state['outfits'][-1]['itemIds'][0] == 'oxford'
            assert state['outfits'][-1]['photos'] == []

            page.evaluate("DesignReview.jump('edit')")
            page.locator('[name="size"]').fill('EU 42 / M')
            page.locator('[data-action="fit"][data-value="too-small"]').click()
            page.locator('[data-action="custom"][data-value="style"]').click()
            page.locator('[data-custom-input="style"]').fill('سبک خودم')
            page.locator('[data-action="add-custom"][data-value="style"]').click()
            page.locator('[data-action="tag"][data-group="season"][data-value="Spring"]').click()
            page.locator('[data-action="save-clothing"]').click()
            state = page.evaluate('DesignReview.getState()')
            edited = next(item for item in state['items'] if item['id'] == 'blacktop')
            assert edited['size'] == 'EU 42 / M'
            assert edited['fit'] == 'too-small'
            assert 'سبک خودم' in edited['style'] and 'Spring' in edited['season']
            assert edited['status'] == 'Worn'
            page.reload()
            assert next(item for item in page.evaluate('DesignReview.getState()')['items'] if item['id']=='blacktop')['size'] == 'EU 42 / M'
            page.evaluate("DesignReview.jump('today')")
            assert 'No suitable outfit right now' in page.locator('#phone-screen').inner_text()
            assert page.locator('#phone-screen [data-action="photo-actions"]').count() == 0
            page.locator('#toast').evaluate('(node)=>node.hidden=true')
            page.locator('.phone').screenshot(path=str(output / 'today-no-suitable.png'))
            assert page.evaluate('DesignReview.getState().outfits[0].itemIds[0]') == 'blacktop'
            page.locator('#phone-screen [data-action="edit"]').click()
            assert page.locator('[name="name"]').input_value() == 'Black knit top'

            page.evaluate("DesignReview.jump('capture')")
            page.locator('[data-action="pick-style-photo"]').click()
            page.locator('[name="captureDate"]').fill('2026-12-11')
            page.locator('[name="captureOutfit"]').select_option('')
            page.locator('[data-action="save-photo"]').click()
            state = page.evaluate('DesignReview.getState()')
            capture = state['captures'][-1]
            assert capture['date'] == '2026-12-11' and capture['outfitId'] is None
            page.locator(f'[data-action="match"][data-value="{capture["id"]}"]').click()
            page.locator(f'[data-action="match-new"][data-value="{capture["id"]}"]').click()
            page.locator('[data-action="use-name"]').click()
            page.locator('[data-action="save-outfit"]').click()
            state = page.evaluate('DesignReview.getState()')
            assert state['captures'][-1]['outfitId'] == state['outfits'][-1]['id']
            assert state['captures'][-1]['date'] == '2026-12-11'

            page.evaluate("DesignReview.jump('tryon')")
            page.locator('[data-action="pick-person"]').click()
            page.locator('[data-action="review-consent"]').click()
            assert page.locator('[data-action="start-tryon"]').is_disabled()
            page.locator('#tryon-consent').check()
            page.locator('[data-action="start-tryon"]').click()
            page.locator('[data-action="review-quota"]').click()
            assert 'Free capacity reached' in page.locator('#phone-screen').inner_text()
            page.locator('[data-action="review-result"]').click()
            assert 'No image has been generated' in page.locator('#phone-screen').inner_text()
            assert page.evaluate("localStorage.getItem('wardrobe-v1')") == 'application-data-sentinel'
            assert not errors, errors

            page.locator('#reset-demo').click()
            page.evaluate("DesignReview.jump('edit')")
            page.locator('#toast').evaluate('(node)=>node.hidden=true')
            page.locator('.phone').screenshot(path=str(output / 'edit-size-fit.png'))
            page.locator('#phone-screen').evaluate('(node)=>node.scrollTop=350')
            page.locator('.phone').screenshot(path=str(output / 'edit-tags.png'))
            page.evaluate("DesignReview.jump('garment')")
            page.locator('.phone').screenshot(path=str(output / 'garment-full.png'))
            page.set_viewport_size({'width': 390, 'height': 844})
            for name in screens:
                page.evaluate('(name)=>DesignReview.jump(name)', name)
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), 'mobile overflow: '+name
            browser.close()
            print(json.dumps({'screens':len(screens),'journeys':'PASS','errors':errors,'screenshots':str(output)}))
    finally:
        server.shutdown()
        server.server_close()
        thread.join()

if __name__ == '__main__':
    main()
