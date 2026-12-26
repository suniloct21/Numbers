"""Browser-only fixture. No test identity or bypass is shipped in dist."""
CONFIG = """export const firebaseConfig={apiKey:'demo-key',projectId:'demo-numberverse',
authDomain:'demo-numberverse.firebaseapp.com',appId:'1:123:web:123'};
export const familyUids=['approved'];"""


def fixture(page):
    page.route('**/js/firebase-config.js', lambda route: route.fulfill(
        content_type='text/javascript', body=CONFIG))


def signed_in(page):
    fixture(page)
    page.route('**/js/firebase-client.js', lambda route: route.fulfill(
        content_type='text/javascript', body="""
        export function connect(){
          return {listen(next){next({uid:'approved', displayName:'Test family',
            emailVerified:true,providerData:[{providerId:'google.com'}]})}};
        }"""))
