# NumberVerse 1.0
A static, responsive, space-themed mathematics playground for advanced young learners. No external dependencies, accounts, analytics, ads, or personal information fields.

## Run locally (Windows, macOS, Linux)
1. Extract the ZIP.
2. Open a terminal in the extracted folder containing this README.
3. With Python 3 installed, run:
   - Windows: `py -m http.server 8000 --directory dist`
   - macOS/Linux: `python3 -m http.server 8000 --directory dist`
4. Open http://localhost:8000 in a browser. Do not double-click index.html; modules and the service worker require a web origin.
5. Press Ctrl+C in the terminal to stop the server.

Use your computer's LAN IP instead of localhost to play from a device on the same Wi-Fi; allow the port on your private network only. Offline/PWA features require HTTPS or localhost, not ordinary HTTP LAN addresses.

## Deploy to Cloudflare Pages (free static hosting)
1. Create or sign into a Cloudflare account at https://dash.cloudflare.com/.
2. Open Workers & Pages, select Create application, Get started, then Drag and drop your files (Pages Direct Upload).
3. Choose an available project name and upload the **dist folder** (the folder with index.html directly inside).
4. Deploy site. Cloudflare provides a free HTTPS URL such as project-name.pages.dev (illustrative).
5. To update, create a new deployment and upload the revised dist folder. No build command or dependencies.
Alternatively, create a Git-integrated Pages project from a repository containing this source; choose no framework, leave build command empty, and set output directory to dist. Direct Upload and Git integration are separate project choices.
Official docs: https://developers.cloudflare.com/pages/get-started/direct-upload/ and https://developers.cloudflare.com/pages/functions/pricing/
Static requests are currently free; optional domain registration costs extra. No custom domain is required. A standalone Pages deployment is public by default; do not embed a child's name, photo or records. Cloudflare Access is optional if you want to restrict access.

## PWA and data
Visit once successfully online over HTTPS or localhost to cache the app. Use the browser's install option, or on iOS Safari, Share > Add to Home Screen. The service worker caches local assets only. Browser support varies. Bump the cache version in dist/sw.js on updates.
Scores and up to 30 session summaries use localStorage. Each accepted answer and skip is saved immediately in IndexedDB (numberverse-history, attempts), linked by sessionId. responseMs counts elapsed milliseconds from question display, including idle time. History stays in this browser on this origin until reset, site data removal or browser eviction. Settings exports summary progress only. Reset clears both stores. No sync or import is provided.

## Source
- dist/index.html — semantic shell and navigation
- dist/style.css — responsive design and theme
- dist/js/math.js — generators, validation, ranges, number exploration
- dist/js/storage.js — local progress, badges, speed bests
- dist/js/app.js — rendering, missions, timer, keypad, dashboard
- dist/sw.js — offline caching
- dist/manifest.webmanifest, dist/icons/ — PWA configuration
- tests/math.test.js — automated checks
- package.json — test and local server tasks

## Test
Install Node.js 20+ if necessary. No npm install is required. Run `npm test`.
Six automated test cases cover 4,000 generated questions across topics and levels, independent arithmetic verification, endpoints, prime/factor/Fibonacci exploration, adaptive rules, input validation, saving/loading, scoring badges and comparable speed personal bests. 
Browser smoke checks: landing page, square mission setup, answer 305² = 93025, scoring and review, live speed countdown and skipping, number laboratory, achievement dashboard, progress after reload. Desktop preview visually inspected. Mobile CSS and PWA assets included; physical-device installation and offline network-disconnect tests were not run.

## Design choices
Challenger defaults include squares 100–400, cubes 16–50, square roots with answers 21–100, and multiplication 10–99 × 100–999. Four levels; practice sessions offer 5/10/20 questions and optional adaptation after five answers (5 correct: increase; at most 2 correct: decrease). Speed sessions use fixed difficulty by default and 30/60/120 seconds. Personal bests are separated by topic, time, starting level and adaptive setting and only count completed timed rounds. Division questions use exact whole-number results in this version. Skipped questions are listed separately and not counted in accuracy.
