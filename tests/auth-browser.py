"""Real modular Firebase SDK with simulated Google popup and Firebase HTTP responses."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from pathlib import Path
from threading import Thread
from shutil import which
from tempfile import TemporaryDirectory
from subprocess import run
import base64
import json
import time
from playwright.sync_api import sync_playwright, expect
from auth_fixture import fixture

dist = Path(__file__).resolve().parents[1] / 'dist'
server = ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=str(dist)))
Thread(target=server.serve_forever, daemon=True).start()
url = f'http://127.0.0.1:{server.server_port}'
sdk = 'https://www.gstatic.com/firebasejs/12.6.0/'
uid = 'outsider'


def encoded(data):
    return base64.urlsafe_b64encode(json.dumps(data).encode()).decode().rstrip('=')


def identity(route):
    now = int(time.time())
    claims = dict(sub=uid, user_id=uid, iat=now, exp=now+3600, auth_time=now,
                  firebase=dict(sign_in_provider='google.com'))
    user = dict(localId=uid, email=uid+'@example.invalid', emailVerified=True,
                displayName='Family member with a long display name',
                photoUrl='https://example.invalid/photo',
                providerUserInfo=[dict(providerId='google.com', rawId=uid)])
    if 'accounts:lookup' in route.request.url:
        response = dict(users=[user])
    else:
        response = dict(**user, providerId='google.com', expiresIn='3600', refreshToken='fixture',
                        idToken=encoded({'alg':'none'})+'.'+encoded(claims)+'.')
    route.fulfill(json=response, headers={'Access-Control-Allow-Origin':'*'})


def adapter(route):
    source = (dist/'js/firebase-client.js').read_text()
    source = source.replace('initializeAuth,', 'signInWithCredential, initializeAuth,')
    source = source.replace('signInWithPopup(auth, provider, browserPopupRedirectResolver)',
                            """window.testError ? Promise.reject({code:window.testError}) :
                            signInWithCredential(auth, GoogleAuthProvider.credential('fixture'))""")
    route.fulfill(body=source,content_type='text/javascript')


with TemporaryDirectory() as tmp, sync_playwright() as pw:
    for name in ['firebase-app.js','firebase-auth.js']:
        run(['curl','-fsSL',sdk+name,'-o',tmp+'/'+name],check=True)
    browser = pw.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page(viewport={'width':360,'height':740},is_mobile=True,has_touch=True,
                            service_workers='block')
    page.set_default_timeout(10000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.route(sdk+'*',lambda r:r.fulfill(path=tmp+'/'+r.request.url.split('/')[-1],
               content_type='text/javascript',headers={'Access-Control-Allow-Origin':'*'}))
    page.route('https://identitytoolkit.googleapis.com/**',identity)
    page.route('https://example.invalid/**', lambda r:r.fulfill(
        path=str(dist/'icons/icon-192.png'),content_type='image/png'))
    page.route('**/js/firebase-config.js', lambda r:r.fulfill(content_type='text/javascript',
        body='export const firebaseConfig={},familyUids=[];'))
    page.goto(url)
    expect(page.locator('#auth-message')).to_contain_text('configured')
    expect(page.locator('.shell')).to_be_hidden()
    page.unroute('**/js/firebase-config.js')
    fixture(page)
    page.route('**/js/firebase-client.js',adapter)
    page.reload()
    action = page.locator('#auth-action')
    expect(action).to_have_text('Sign in with Google')
    for width in [320,360,768,1280]:
        page.set_viewport_size(dict(width=width,height=740))
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    page.set_viewport_size(dict(width=360,height=740))
    for code,msg in [('popup-blocked','pop-ups'),('popup-closed-by-user','cancelled'),
                     ('network-request-failed','connection')]:
        page.evaluate('v=>window.testError=v','auth/'+code)
        action.click()
        expect(page.locator('#auth-message')).to_contain_text(msg)
    page.evaluate("window.testError=null;localStorage.setItem('numberverse.lab.v1','[]')")
    action.click()
    expect(page.locator('#auth-message')).to_contain_text('family list')
    expect(page.locator('.shell')).to_be_hidden()
    uid = 'approved'
    action.click()
    expect(page.locator('#profile-name')).to_contain_text('Family member')
    expect(page.locator('#profile-photo')).to_be_visible()
    version = page.evaluate("async () => (await import('./js/version.js')).APP_VERSION")
    page.click('nav [data-page=insights]')
    for width in [320,360,768,1280]:
        page.set_viewport_size(dict(width=width,height=740))
        expect(page.locator('#app-version')).to_have_text('v'+version)
        assert page.evaluate('''() => {
          const [name,version,logout] = ['profile-name','app-version','logout'].map(
            id => document.getElementById(id).getBoundingClientRect());
          return name.width > 0 && name.bottom <= version.top &&
            Math.max(name.right,version.right) <= logout.left && logout.right <= innerWidth;
        }''')
    page.set_viewport_size(dict(width=360,height=740))
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    page.reload()
    expect(page.locator('.shell')).to_be_visible()
    page.click('nav [data-page=speed]')
    page.eval_on_selector('#setup','e=>e.requestSubmit()')
    page.click('[data-key="7"]')
    page.click('#answerForm [type=submit]')
    page.click('#logout')
    expect(action).to_have_text('Sign in with Google')
    expect(page.locator('#content')).to_be_empty()
    page.reload()
    expect(action).to_have_text('Sign in with Google')
    expect(page.locator('.shell')).to_be_hidden()
    assert page.evaluate("localStorage.getItem('numberverse.lab.v1')") == '[]'
    action.click()
    page.click('nav [data-page=history]')
    expect(page.locator('.attempt')).to_have_count(1)
    expect(page.locator('.attempt')).to_contain_text('7')
    page.click('nav [data-page=progress]')
    expect(page.locator('.badges')).to_be_visible()
    assert not errors, errors
    browser.close()
server.shutdown()
print('Firebase lifecycle passed')
