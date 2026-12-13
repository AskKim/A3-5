# Pre-Release Browser & Device Verification

- **Created / last edited:** 2026-11-30
- **Project:** The Free Pedigree Project ([askkim.github.io/Pedigree/](https://askkim.github.io/Pedigree/))
- **Purpose:** human visual and functional verification on a development-repo GitHub Pages preview before merging to `release` and dispatching the release that creates the version tag.

This is the operator copy, linked from **Admin → Pre-release verification**, and it ships with the Admin
chunk only. It is a process document, not app behaviour: hiding the admin module removes the link, and
excluding the admin chunk from the build removes the page.

## Tool directory

- **Storage Stress (Admin → Storage Stress)** — the app's own device test. Four buttons write a named amount of generated herd data into its own species — Small 300 animals, Medium 1,500, Large 5,000, Detonate 20,000 plus photo blobs — with Clear, Export and a report that names quota, a refused contiguous block or a crash. Run it on the tightest phone first: it is the only way to see where a real database stops working.
- **BrowserStack Open Source Program** — [BrowserStack Open Source](https://www.browserstack.com/open-source): free lifetime access to real legacy Android devices (Android 8+), older iPhones/iPads and older desktop browsers for public open-source repositories.
- **TestingBot Open Source Program** — [TestingBot Open Source](https://testingbot.com/open-source): free forever for active open-source projects (AGPL-3.0 qualifies); 2 parallel sessions across 6,100+ browsers and physical iOS/Android devices with video, screenshots and console/network logs.
- **Browserling** — [Browserling](https://www.browserling.com/): instant, zero-signup 3-minute live virtual machines in older desktop browsers (Chrome, Firefox, Edge, Safari) to verify no white-screen crashes occur.
- **TestMu AI (formerly LambdaTest)** — [TestMu AI](https://www.testmuai.com/): free tier monthly minutes for live interactive cloud sessions and multi-device static screenshot sweeps.
- **Sauce Labs Free Account** — [Sauce Labs](https://saucelabs.com/sign-up): free 28-day trial (60 live/automated minutes, real devices, Sauce Connect local tunnel, no credit card), useful as temporary overflow for targeted legacy checks.
- **Responsive Viewer** — [Responsive Viewer Chrome Extension](https://chromewebstore.google.com/detail/responsive-viewer/inmopeiepgfljkpkidclfgbgbmfcennb): side-by-side multi-viewport canvas with synced clicks and scrolling across small mobile (320–360px), tablet and desktop widths.
- **WebPinch Responsive Tester** — [WebPinch Responsive Tester](https://www.webpinch.com/tools/responsive-tester): zero-signup browser-tab switcher for quick desktop, laptop, tablet and mobile breakpoint checks.
- **Am I Responsive** — [Am I Responsive](https://ui.dev/amiresponsive): quick zero-signup visual mockup generator showing desktop, laptop, tablet and phone viewports side by side in one frame.
- **PWABuilder** — [PWABuilder](https://www.pwabuilder.com/): free web-based manifest and service-worker validator; drop in the live preview URL to inspect icon sizing, display modes and offline readiness.
- **Google PageSpeed Insights** — [PageSpeed Insights](https://pagespeed.web.dev/): free URL-based Lighthouse audit to verify PWA manifest installability, Core Web Vitals, accessibility contrast and mobile CPU throttling without desktop DevTools.
- **Scanverra Browser Audit** — [Scanverra](https://www.scanverra.com/): headless loading filmstrip and console-error sweep across desktop and mobile sizes.

## Phase 1 — Development preview prep and guardrails

Before pasting the development preview URL into any external tool:

- **Confirm subpath routing:** Vite base paths, manifest icons and relative asset links resolve cleanly under the development repo's `/RepoName/` subpath, just as production resolves under `/Pedigree/`.
- **Prevent search-engine indexing:** add `<meta name="robots" content="noindex, nofollow">` (or a `robots.txt` disallow) on the development preview repo, so Google does not index staging builds or compete with the live production PWA.
- **Verify clean build output:** the production bundle compiles with no unhandled TypeScript or bundler warnings that would trip strict legacy parsers.
- **Use synthetic test data only:** never load real breeder records or personal data into public cloud VMs or third-party screenshot tools.
- **PWA manifest and service-worker audit:** run the preview URL through PWABuilder and PageSpeed Insights before device testing, to catch broken icon paths, wrong `start_url` scopes under the dev-repo subpath, or missing offline fallback headers.

## Phase 2 — Multi-viewport layout sweep (desktop, tablet, small mobile)

Open the development preview URL in Responsive Viewer or WebPinch Responsive Tester and inspect layout geometry simultaneously:

- **320–360px small-phone floor:** pedigree trees, navigation tabs, forms and action buttons show no horizontal overflow, clipped text or overlapping touch targets.
- **768px tablet and 1280px+ desktop:** multi-column layouts, modals and data tables scale cleanly without awkward stretching or hidden scrollbars.
- **Print and export layout:** trigger browser print preview (`@media print`) to confirm printable pedigrees and HTML sale listings format cleanly on standard page sizes, with no UI chrome bleeding onto the page.

## Phase 3 — Legacy browser and engine verification (cloud VMs)

Open the development preview URL in Browserling (immediate 3-minute desktop checks) and BrowserStack Live (real legacy mobile devices).

### Target legacy matrix

| Target engine / OS | Architecture | Primary test target | Key risk area |
| --- | --- | --- | --- |
| Android 8.0 / 9.0 / 10.0 | Blink / System WebView | Older Android phone floor | ES syntax support, local storage quotas |
| Legacy iOS Safari | WebKit | Older iPhone & iPad | Viewport unit quirks, standalone PWA state |
| Legacy desktop Firefox | Gecko | Older desktop systems | CSS grid rendering, print stylesheet output |
| Legacy desktop Chrome | Blink | Older desktop systems | JavaScript bundle parsing, polyfill gaps |

- **White-screen and JS syntax check:** the root React app mounts cleanly with no silent syntax failures, such as unsupported `Array.prototype.at()`, `structuredClone()` or un-transpiled ES syntax.
- **Viewport-height fallback check:** modals, drawers and bottom bars render at full height on browsers without modern `dvh` or `svh` CSS units, confirming the `vh` fallbacks work.

## Phase 4 — Local-first PWA, storage and offline parity (on-device + legacy VM)

Iframe-based previewers run under a third-party origin and block service workers, so complete these checks directly on physical devices (Samsung Galaxy A16 with Chrome and Firefox for Android, the test iPhone in Safari, the Lenovo IdeaPad) as well as inside a BrowserStack real-device session:

- **Service worker and manifest install:** open the standalone preview URL directly, verify "Add to Home Screen" / the PWA install prompt works, and confirm the app launches in standalone display mode without a browser URL bar.
- **Offline cold boot:** turn on Airplane Mode, force-close the PWA and reopen it, to verify the service worker serves the full app shell and assets offline.
- **IndexedDB and backup round-trip:** add a test rabbit record, trigger a JSON/CSV backup export, wipe site storage, reload offline and re-import the backup, to confirm local-first data recovery works across WebKit, Gecko and Blink.
- **External link and `mailto` handling:** outbound links (GitHub, licence) open cleanly in an external browser tab rather than trapping the user inside a standalone PWA window or Android WebView.
- **Service-worker cache-busting:** updating from an older cached service-worker version to V3 purges stale assets cleanly rather than serving a broken mixed V1/V3 bundle.
- **Keyboard, screen reader and voice input:** focus rings, tab order and label associations on form inputs work so mobile voice-to-text and assistive navigation do not get trapped by modals.
- **Memory and low-RAM devices:** on older low-RAM Android devices, opening a large pedigree tree and triggering an export/import does not reload or crash the tab from memory spikes.

## Phase 5 — Release gate sign-off

- Document any visual or engine regression found during Phases 2–4 and resolve it in the development repo before merging to the production `release` branch.
- Remove any temporary `noindex` override if files are transferred directly, deploy to `askkim.github.io/Pedigree/`, smoke-test the live production URL once, then create the version tag by pressing **Actions → Release PWA & Android Bundle → Run workflow** with **Also create an official GitHub Release & tag** ticked. Never pin it with a pushed tag: `release.yml` also triggers on `v*.*.*` tag pushes, so a pushed tag starts a release you did not dispatch.
