# NumberVerse
A static, responsive mathematics playground with Google sign-in for approved family accounts. Learning history stays in this browser.

**Before running or deploying**, follow [Family sign-in setup](FIREBASE.md). The dooyeenumbers web app is configured. Access stays locked until Firebase Authentication is enabled and family UIDs are approved.

## Run locally (Windows, macOS, Linux)
1. Extract the ZIP.
2. Open a terminal in the extracted folder containing this README.
3. With Python 3 installed, run:
   - Windows: `py -m http.server 8000 --directory dist`
   - macOS/Linux: `python3 -m http.server 8000 --directory dist`
4. Open http://localhost:8000 in a browser. Do not double-click index.html; modules and the service worker require a web origin.
5. Press Ctrl+C in the terminal to stop the server.

Use localhost for local sign-in or an explicitly authorized HTTPS hostname on other devices.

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
Visit once successfully online over HTTPS or localhost to cache the app. Use the browser's install option, or on iOS Safari, Share > Add to Home Screen. The service worker caches the app and pinned Firebase SDK scripts. Sign in online first. Browser support varies. The signed-in header and offline cache use the same release number as `dist/js/version.js`.

### Release versioning
Start with v1.1.0 for family sign-in. Update APP_VERSION in that file and dist/sw.js (checked by npm test) once per release. Increment the patch for fixes (1.1.1), the minor for new features (1.2.0), or the major for breaking changes (2.0.0). This release number is independent of stored progress and backup formats.
Scores and up to 30 session summaries use localStorage. Each accepted answer and skip is saved immediately in IndexedDB (numberverse-history, attempts), linked by sessionId. responseMs counts elapsed milliseconds from question display, including idle time. History stays in this browser on this origin until reset, site data removal or browser eviction. Reset clears both stores. There is no automatic sync.

### Answer history and backups
Open Answer history to search by question and filter by topic, result, mode, difficulty or inclusive local dates. The newest saved records appear first, 20 per page. Mixed missions use the individual question topic. Export filtered CSV includes all matching pages with UTC timestamps and times in milliseconds.

In Settings, Download backup saves scores, sessions and all answers as JSON. Keep the file private. Restore backup replaces local data after confirmation. Save a current backup before replacing data and close other NumberVerse tabs. Export progress still saves summaries only and cannot be restored as a full backup.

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

### Learning dashboard
Choose practice, speed, mistakes, smart practice or all modes. The 7 and 30 day windows include today in local time and compare with the preceding equal number of calendar days. All time includes all available detailed history. Daily progress lists active dates only. Accuracy and average elapsed time exclude skips and include repeated attempts. Pauses count toward elapsed time.

The practice suggestion uses the most incorrect answers, breaking ties by skips. Questions to revisit groups identical prompts by actual topic, showing up to ten with the most incorrect answers and using the latest mistake to break ties. Earlier mistakes remain visible after a correct response.

### Practice my mistakes
Open Practice my mistakes from the home page or dashboard. The list uses all saved history, independent of dashboard filters. For each topic and exact question, the latest submitted answer determines whether it needs practice. Skips leave the list unchanged. A correct answer in any mode clears the question without deleting history.

Choose a topic or all topics and up to 5, 10, 20 or all available questions. Rounds are untimed and start with the oldest unresolved mistakes. Each retry keeps the original level, counts toward accuracy and XP, and appears under Mistakes in history and the dashboard. Adaptive difficulty stays unchanged.

### Smart practice
Choose one topic or all topics and an untimed round of 5, 10 or 20. The schedule uses saved answers from every mode, grouped by topic and exact question. It is rebuilt locally, including after backup restore. Skips have no effect.

A miss becomes eligible after five more submitted answers across topics or at the next local midnight, whichever comes first. A correct answer starts a one-day wait. Successful due reviews increase the gap to 3, 7, 14 and then 30 days, capped at 30. Early correct repeats do not advance the schedule. A miss resets it.

Each ten slots target four due mistakes, two due correct answers that took at least 10 seconds (including pauses), three new questions and one other due correct answer. In-round retries take priority. Empty categories use other due reviews or new questions. Reviews keep their original difficulty. New questions use the saved topic level or Explorer for a new topic. A round can end early if 120 generation attempts find no unseen question and nothing is due.

### Number Lab
Use Number Lab from the home page or navigation. Calculations run left to right. The four power and root keys apply immediately to the current entry. Swipe long values horizontally to see every digit. Input is limited to 100 characters. BigInt keeps whole numbers and finite decimal calculations exact within the display limits. Rounded results carry ≈ and require a new entry before calculating again.

Lab history starts off. Enabling it saves up to 2,000 local events in this browser. Each records a timestamp and event type (session start/end, operation, completed calculation, correction, error or clear). Completed calculations retain only operation, input size bands and pattern/retry flags. No exact operands, results or keystroke streams are stored. A session begins when enabled or entering Lab with history on and ends on pause, navigation or page hide. Abrupt browser termination may omit the final event. Parent observations and JSON export are aggregate only. Clear Lab history deletes these events and disables logging. Challenge backups and resets are independent.

Run npm test for logic tests. With Python Playwright and Chromium installed, run python3 tests/lab-mobile.py for the 360px layout and navigation checks.
