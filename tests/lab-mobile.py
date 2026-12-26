"""Optional browser regression test. Run with python3 tests/lab-mobile.py."""
from auth_fixture import signed_in
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from pathlib import Path
from threading import Thread
from shutil import which
from playwright.sync_api import sync_playwright

dist = Path(__file__).resolve().parents[1] / 'dist'
server = ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=str(dist)))
Thread(target=server.serve_forever, daemon=True).start()
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page(viewport={'width':360, 'height':740}, is_mobile=True, has_touch=True, service_workers="block")
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    signed_in(page)
    page.goto(f'http://127.0.0.1:{server.server_port}')
    page.set_default_timeout(5000)

    def nav(name):
        page.locator(f'.sidebar [data-page="{name}"]').click()

    def press(key):
        page.locator(f'.lab [data-key="{key}"]').tap()

    nav('lab')
    buttons = page.locator('.lab-row button')
    assert buttons.all_text_contents() == 'x² x³ √ ∛ + − × ÷ Clear ⌫ 7 8 9 4 5 6 1 2 3 0 . ='.split()
    boxes = [b.bounding_box() for b in buttons.all()]
    assert all(min(b['width'], b['height']) >= 44 for b in boxes)
    assert min(b['height'] for b in boxes[10:]) > max(b['height'] for b in boxes[:10])
    last = page.locator('.lab-screen').bounding_box()['y']
    for start, length in [(0,4),(4,4),(8,2),(10,3),(13,3),(16,3),(19,3)]:
        row = boxes[start:start+length]
        assert len({b['y'] for b in row}) == 1 and row[0]['y'] > last
        assert all(a['x']+a['width'] <= b['x'] for a,b in zip(row,row[1:]))
        last = row[0]['y']
    assert page.evaluate('document.documentElement.scrollWidth') <= 360
    assert not page.locator('.topstats').is_visible()
    assert page.locator('.lab input').count() == 0
    page.click('#lab-toggle')
    for k in ['1','2','x²','√','+','3','=']:
        press(k)
    assert page.inner_text('.lab output') == '15'
    page.click('.lab summary')
    assert 'Square then square root — 1' in page.inner_text('#lab-summary')
    page.click('#lab-toggle')
    page.once('dialog',lambda dialog: dialog.accept())
    page.click('#lab-delete')
    assert page.evaluate("localStorage.getItem('numberverse.lab.v1')") is None
    for name, selector in [('explore','#number'),('smart','#smartSetup'),('mistakes','#retrySetup'),
                           ('insights','#insights'),('history','#reviewHistory'),('settings','#backup'),
                           ('speed','#setup'),('arena','#setup')]:
        nav(name)
        page.wait_for_selector(selector)
    page.select_option('#topic','square')
    page.eval_on_selector('#setup','e=>e.requestSubmit()')
    assert page.get_attribute('#answer','inputmode') == 'none'
    page.click('[data-key="7"]')
    page.click('#answerForm [type=submit]')
    assert not page.is_visible('.keypad')
    page.click('#next')
    assert page.is_visible('.keypad') and page.is_visible('.topstats')
    assert not errors, errors
    browser.close()
server.shutdown()
