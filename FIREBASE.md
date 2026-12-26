# Family sign-in setup

This is a review branch. The [active web configuration](dist/js/firebase-config.js) targets dooyeenumbers. A [blank template](dist/js/firebase-config.example.js) is provided for other projects. A missing configuration keeps the interface locked. An empty family list lets Google authenticate but admits nobody.

## Configure Firebase Console

1. Open [dooyeenumbers Authentication](https://console.firebase.google.com/project/dooyeenumbers/authentication/providers) and click Get started if prompted. For a separate installation, create or select a dedicated Firebase project on the no-cost Spark plan. Leave Google Analytics disabled. Register a Web app under Project settings → General → Your apps. Skip Firebase Hosting. Keep the existing Cloudflare Pages static site and its `dist` output.
2. Under Authentication → Sign-in method, enable **Google** only, choose the support email and save. If the OAuth consent screen is in testing, add each intended Google account as a test user in Google Auth Platform. Keep the Firebase-provided OAuth handler and authDomain.
3. In Authentication → Settings → Authorized domains, add `numbers.dooyee.uk`. Add `localhost` for local checks and only exact trusted staging hostnames when needed. Use HTTPS outside localhost. Avoid a strict same-origin Cross-Origin-Opener-Policy that cuts off login popups. If required, use same-origin-allow-popups.
4. For a different project, copy apiKey, authDomain, projectId and appId from the Firebase Web SDK settings to dist/js/firebase-config.js. These browser identifiers are public. Never include an OAuth client secret, private key, access token, password or service account JSON.
5. Run `npm start` and open http://localhost:8000. With familyUids still empty, let each intended user sign in once. Expect a family-list refusal and immediate sign-out. Firebase creates an Authentication user even for someone the interface refuses. Verify the Google identity in Authentication → Users before copying its **Firebase UID** into familyUids as an exact, case-sensitive string. Use the UID from this project, not a Google ID or email. The list is public. Keep real values out of public Git history by supplying the configured file in a private static build if preferred.
6. Reload online. Check an approved account, a separate unapproved account, cancellation, popup blocking, profile display, refresh, another tab and sign-out. Confirm previously saved scores and Lab data still appear after signing back in. Test mobile Safari and Chrome with popups allowed. Keep this branch out of production until approved. Deploy only a configured build after approval. Revisit online after changing the family list.

## Boundaries and privacy

Firebase Authentication identifies users. **The client-side family list and interface guard do not provide server-enforced authorization.** Static assets are public, client code can be modified, and local browser records remain readable by someone with device access. Approval does not prevent a Firebase user record from being created. To remove access, remove the UID, disable the user in Firebase, and publish the updated configuration. Open tabs and offline devices may retain old sessions or rules until refreshed online. There is no remote wipe. Before adding cloud data, enforce access in Firebase Security Rules or a trusted backend using verified identities and server-controlled membership.

Existing browser history belongs to the browser profile on this origin. All approved family members using that profile share scores, attempts, backups and optional Lab history. Use separate browser profiles for separation. Logout preserves learning data and ends the app session, without signing out of Google globally. No learning data goes into Firebase. Google and Firebase receive normal authentication traffic, SDK requests and profile image requests. No analytics, database, new worker, or backend is required.

The modular SDK manages persistence through IndexedDB with SDK-managed browser local persistence as fallback. Browser privacy settings can limit persistence. First sign-in needs connectivity. The service worker caches static files and the two versioned SDK modules, never OAuth or token responses. A previously approved browser can work offline if both the cache and session remain available. Configuration refresh uses the network first. Bump the service worker cache on releases and keep SDK URLs in sync.

## Repeatable checks

Run `npm test`. Install Python Playwright and Chromium for the following optional browser tests. The Firebase lifecycle test also needs curl and network access to the pinned public SDK files.

- `python3 tests/auth-browser.py` runs the real SDK with a simulated popup credential and local HTTP response fixtures. It does not contact a real Firebase project.
- `python3 tests/lab-mobile.py` supplies an approved test identity in the browser test harness and checks module navigation, Number Lab and challenge controls.

Only publish dist. The application contains no test login switch.
