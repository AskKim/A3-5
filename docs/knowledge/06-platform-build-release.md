## 06 — Build, offline shell, native wrappers and delivery

One source tree produces a GitHub Pages PWA, an Android APK and a set of native-shell contracts. The
build is heavily customised and the deployment path is deliberately narrow; changing either without
understanding this chapter is how a green local build ships a broken live app.

### PART 1 — FOR HUMANS

**The website.** A normal build produces a folder of files that a static host can serve. It includes
the app, a small worker that makes it work offline, a real page for each screen so search engines can
read them without JavaScript, a sitemap, a `robots.txt` and an `llms.txt` summary. GitHub Pages hosts it
at `askkim.github.io/Pedigree`.

**Offline.** The first visit downloads the app; after that it opens without a network. The worker also
accepts a backup file shared from the phone's share sheet and parks it for the import screen. Updates
are deliberate: the app checks, tells you, and reloads once with your consent (or automatically, if you
chose that).

**The Android app.** It is a thin Kotlin shell around the exact same web bundle — no second UI, no second
database. It serves the files from inside the APK, gives the page native printing, a native backup
vault, file save/open, notification reminders and the hardware back button.

**The iPhone/iPad and desktop folders.** These are blueprints: the storage and bridge contracts a native
container must implement (notably native SQLite, because WebKit deletes web storage after inactivity).
They are not store apps today, and they never contain a copy of the UI.

**Releasing.** The release workflow is started by hand. It checks that every version string agrees,
builds the PWA zip and the APKs, writes checksums and attaches them to a GitHub Release. Nothing is
published by pushing a tag.

### PART 2 — FOR AI / DEVELOPERS

#### The Vite build (`vite.config.ts`)

Server: `host: '0.0.0.0'`, port `3000` (overridable with `PORT`), `hmr: false`, `ws: false`, and
`watch: { ignored: ['**/node_modules/**', '**/.git/**', '**/dist/**'] }`. The switches are not
accidents: `hmr`/`ws` are what stop the preview flickering or reload-looping on a phone, and they keep
AI Studio from being prompted for environment variables. `watch` is deliberately **enabled** — it is
the only thing that invalidates Vite's in-memory transform cache, so `watch: null` makes the dev
server serve the code it transformed first and hides an edit until the next restart. `base` is hard-coded `/`; the Pages subpath is
passed on the CLI (`--base=/Pedigree/`) by the deploy workflow. `fs.deny` blocks `.env*`, certificates,
`.git`, and the `import`/`old` folders.

Custom plugins, in load order:

| Plugin | What it does |
| --- | --- |
| `devLucideDirectImportPlugin` | Dev only: rewrites `import { Icon } from 'lucide-react'` into per-icon ESM imports so the preview does not carry the whole icon barrel in memory. |
| `devInlineSourcemapStripPlugin` | Dev only: strips multi-megabyte inline base64 sourcemaps from JS/CSS responses so a mobile Chrome iframe stays under renderer RAM limits. |
| `stripViteHmrClientPlugin` / `stubViteHmrClientPlugin` | Dev only: removes the HMR client tag and serves a no-op `/@vite/client` (the React refresh runtime still imports it), so a disabled HMR produces no console errors. |
| `react()`, `tailwindcss()` | JSX transform; Tailwind v4. |
| `importFolderGuardPlugin`, `oldFolderGuardPlugin` | Refuse to resolve, serve or bundle `import/` and `old/` (read-only/parked code). |
| `omitHiddenScreensPlugin`, `omitHiddenPayloadsPlugin` | Build only: stub a hidden route's module and drop its payload folder (the OCR engine for `ocr-parser`), so hiding is a bundle decision, not only a runtime one. |
| `buildManifestPlugin` | Emits `dist/build.json` with the emitted entry chunk and version, so Settings can detect a stale running copy (IMP-310). Excluded from the precache. |
| `devServiceWorkerCleanupPlugin` | Dev only: serves a self-destructing `sw.js` and unregisters/clears caches once, so a production worker never serves a dev preview. |
| `promptsDirectoryPlugin` | Dev middleware + build asset: generates `assets/prompts-manifest.json` from `prompts/**` (outside the crawlable page root). |
| `siteIdentityPlugin` | Injects `%SITE_URL%`, `%SITE_BASE%`, `%SITE_LASTMOD%`, canonical/OG/JSON-LD ownership tags, `robots.txt`, `sitemap.xml`, `404.html`, `BingSiteAuth.xml` and the IndexNow key from build context. |
| `prerenderPlugin` | `writeBundle`: emits one real HTML page per deep-linkable route before the PWA globs `dist/`. |
| `cspMetaPlugin` | Build only: computes a `<meta http-equiv="Content-Security-Policy">` from the final HTML, hashing every inline script (boot guard, JSON-LD). `style-src` keeps `'unsafe-inline'` because React writes style attributes. `connect-src` names only Open-Meteo and the user's own Drive/Graph endpoints — the "nothing leaves the device" claim as a policy. |

**Chunk strategy.** `build.rolldownOptions.output.codeSplitting.groups` names the chunks the budgets are
measured against: `vendor-react`, `vendor-icons`, `vendor-sql`, `vendor-zip`, `storage-sqlite`,
`storage-sync`, `domain-backups`, `domain-foundations`, `prompts-prose`, the five
`improvement-registry-part-0N` chunks, `ledger-prose` and `improvement-registry`. Each grouping comment
records the cycle or boot-chunk regression it prevents; `verify:chunks` ratchets boot chunk count,
largest chunk, precache size and the data-chunk ceilings derived from source size. The budget file is
`scripts/chunk-budget.json`; the cycle ratchet is `scripts/chunk-cycle-allowlist.json` (currently empty).
Three groups — `storage-sqlite` (`storageAdapter.interface.ts`), `storage-sync` (`crossTabSync.ts`) and
`domain-foundations` (`htmlDocument.ts`, `appConfig.ts`) — match both their physical
paths under `packages/engine/src/engine/` and `@engine/*` paths outside `packages/engine/src/engine/` (widened in V4 B7), and
`.github/workflows/ci.yml`'s `reusable-schema-guard.yml` names
`packages/engine/src/engine/storage/sqliteWasmStorageAdapter.ts` and `packages/engine/src/engine/storage/sqliteOpfsVfsAdapter.ts`,
so extracting `@engine/*` into a submodule or package keeps the storage chunk cycle and boot chunks
under control.

**Where boot stands (2026-12-13).** The deploy build (`vite build --base /A3-5/`) measures a boot
closure of **1,198 KiB against the 1,213 KiB cap** — about 15 KiB of room. That came from
`geneticsEngine` no longer re-exporting allele inference and the Punnett simulation; the recorded
boot list in `chunk-budget.json` now names `genotypeParsing` where it named `pairingSimulation`, and
the cap and chunk count never moved. A screen that runs a Punnett simulation fetches
**`alleleInference` at 15,334 bytes with the Breeding screen**, so the simulator costs one fetch on
first use and nothing before the first paint. On 2026-12-22 B6 briefly raised the keeper ceiling to
1218 KiB for the Google Calendar app binding; AR-9 rejected that raise ("a row does not raise a
ceiling"), restored the 1213 KiB ceiling and took the binding out of boot with an on-demand hooks
loader. Keeper boot now measures 23 chunks / 1,200 KiB, with 127 precache entries / 4,641 KiB
(unchanged ceiling 4,643 KiB).

#### PWA and the service worker

`vite-plugin-pwa` runs in `injectManifest` mode with `src/sw.ts` because the manifest declares a
`share_target` with `method: POST`, which a generated Workbox worker cannot answer. The manifest names
`Pedigree`, theme `#141814` (light `#f2e9da` in the page metas), standalone display, scope/start_url
`./`, maskable icons, install screenshots, three `?route=` shortcuts (dashboard, herd, importExport),
`file_handlers` for `.json`/`.zip`/`.sqlite` (opens the import hub), the share target, and
`launch_handler: navigate-existing` so a QR link reuses the installed window.

`src/sw.ts` owns, in precedence order: the share-target POST handler (parks accepted files in the Cache
API under a slot key, caps 150 MB/file and 300 MB total, notifies open clients and redirects to the
import hub), precache from `self.__WB_MANIFEST` plus outdated-cache cleanup, a CacheFirst route for the
same-origin OCR engine, and the navigation fallback with a denylist. No cross-origin request is made or
cached: fonts are self-hosted and loaded when online, not precached (Kim 2026-01-02). `globIgnores` excludes install screenshots, `social-card.png`,
`splash/**` (iOS launch plates the app never fetches), `privacy.html`, `desktop-print.html`/`.js`,
`ocr/**` (6.8 MiB fetched on first scan), and the prerendered screen pages (`<screen>/index.html`):
those pages are served for crawlers, which are online, so they are not precached — an offline cold
open of a screen answers with the precached landing shell and the app resolves the route from the
path (2026-12-11: −9 pages, −170 KiB of install). On 2026-12-17 (ADMIN-DEV-BULLETPROOF-1) the
Admin cluster and `DevelopmentRouteView` were taken out of `globIgnores` under Kim's ruling, so the
dev preview build precached **136 entries / 4,910 KiB** and the keeper build **129 entries /
4,562 KiB** (keeper has no Admin cluster because `admin` is hidden there).

**Admin is owner-only, but no longer online-only (Kim ruled 2026-12-17).** Kim ruled that Admin and
Developer must be reachable offline and after an update: "admin and dev have to be bullet proof, we
can't do a rescue if we can't get in." The Admin cluster (`AdminScreen`, `AdminWorkflowsScreen`,
`HideModuleHelperPage`, `SuggestionsBacklogScreen`, `PromptsDirectoryScreen`) and the Developer
screen (`DevelopmentRouteView`) are precached in both build directions that emit them. Admin stays
hidden from keepers through `MODULE_STATUS` (`admin` is `hidden` in the keeper build); this change
only makes its files available offline, not visible. The Developer console keeps its
`on-demand-chunks` runtime route as a fallback. The service-worker fresh-precache refresh never
deletes the old precache: the old copy is the only offline copy if the device reports online but the
network is unreachable, and the new worker fills its own precache on install (option 4 of the
findings page). The six install icons were
also precached twice (once by `globPatterns`, once by `includeAssets`, and the manifest icons again
by the plugin default); a
duplicate is not a size problem but a broken install, so `verify:chunks` now fails on any repeated
precache URL.

The worker is built separately (`dist/sw.js`, ≈21 KiB / 7.4 KiB gzip). `pwaUpdateManager.ts` is the
governor: `auto` / `notify` / `pinned`, an uncached `version.json`/`status.json` check, and a
single-reload handshake. `verify:indexability` fails if the soft-404 wiring disappears from `sw.js`.

#### Crawl surface and hosting

`scripts/prerender.ts` writes a real page for each deep-linkable screen the build emits. `src/domain/deepLinkRoutes.ts` holds **14 deep-linkable names**
(`dashboard`, `herd`, `bench`, `breeding`, `growth`, `tasks`, `shows`, `pedigree`, `economics`,
`reports`, `memo`, `journal`, `importExport`, `settings`); the module hider prunes a hidden screen's
page in this build, so only deep-linkable screens that are not hidden are emitted, plus the landing
page and the legacy `/importExport/` alias. The allowlist is narrow on purpose: a screen that needs a
selected record is not deep-linkable. Pages carry self-referential canonicals, a
no-JS content floor, anchors, `WebPage`/`BreadcrumbList`/`WebApplication` JSON-LD with unique `@id`s,
and a not-found page that names the address and never redirects. `verify:indexability` checks all of it against `dist/`, and
`verify:site-identity --base` checks the subpath build's canonicals, sitemap and 404. `robots.txt`,
`sitemap.xml`, `llms.txt` and the ownership meta tags are emitted from `package.json#homepage` and build
secrets, never hand-edited in `dist/`.

`sites/` stages the same `dist/` for a hosted copy (`npm run sites:stage` →
`sites/public`, gitignored) with `deploy.json` and `worker.js`. Nothing in `sites/` is imported by the
app or the build.

#### Native wrappers

`android-wrapper/` is a thin AndroidX WebView shell. It serves the bundle at
`https://appassets.androidplatform.net/` through `WebViewAssetLoader`, and implements the bridges as
separate Kotlin classes: `MainActivity`, `PedigreeAssetPathHandler`, `PrintBridge` (offscreen render +
system print), `NativeBackupVault` (five-snapshot rotation under `filesDir/pedigree-vault/`),
`BackNavigationBridge` (250 ms correlated reply, 2 s double-back exit), `FileAndExportBridge` (SAF),
`IncomingFileBridge`, `ExternalNavigationBridge`, `ReminderScheduleBridge`/`ReminderWorker`/
`ReminderNotifications`, `DiagnosticRingBuffer`, `DeveloperPanelDialog`. It contains no screens, no
genetics and no schema of its own. `verify:android` statically checks file completeness, version
alignment, manifest flags and forbidden dependencies (Firebase, Play Services, Capacitor, Crashlytics,
analytics SDKs); the APK itself needs JDK 17 + the Android SDK (~3–4 GB), which is why the real build
runs in `build-android-apk.yml` (or `scripts/android-build-remote.mjs` with an `actions:write` token).

`apple-wrapper/` and `ios-wrapper/` are the `WKWebView` contracts: `nativeStorage` /
`pedigreeNative` message handlers routed to `NativeBridgeStorageAdapter`, because WebKit ITP purges
IndexedDB and `localStorage` after seven unvisited days. `desktop-wrapper/` is the Electron/Tauri
contract over `DesktopBridgeAdapter`. The web app never assumes a shell exists: it feature-detects and
keeps a complete browser fallback.

`src/native/pedigreeBridge.ts` is the JavaScript half: request/reply envelopes with correlated ids
(late or unknown replies are dropped), the back-navigation stack, print hand-off, vault delegation and
file-import delivery, all dispatched into app ports. Adding a verb means changing that union, the port,
both wrappers and their contract pages, then running `verify:android`.

#### CI, release and version identity

`.github/workflows/` has `ci.yml` (tests with coverage floors, then every gate as its own step, then the
build and the dist-reading gates), `preflight.yml`, `guardrails.yml`, `security-audit.yml`,
`repo-ops.yml`, `deploy-pages.yml` (Bun-only, deliberately untouched; manual in this repo, while its
live `release` copy also starts on a push — [what publishes what](../DEPLOY_WHAT_PUBLISHES_WHAT.md)), `release.yml` (manual
dispatch only — never a tag push), `build-android-apk.yml`, `export_repo_to_md.yml`, plus a
family of `reusable-*.yml` called by those. `verify:sweep-parity` compares the local `verify` chain, CI's
steps, the full-sweep table in `AGENTS.md` and the shipping workflows, so a new gate cannot exist in one
place only. `release.yml` and `build-android-apk.yml` must run `npm run verify:gates`; they may not pick
gates individually.

Version identity is four coordinated values plus Android's `versionCode`: `package.json#version`,
`public/version.json` (`appVersion`, `schemaVersion`, `minDirectUpgradeSchema`), `CURRENT_APP_VERSION`
in `src/domain/upgradeGate.ts`, and the Gradle `versionName`. `verify:versions` also checks the Fastlane
changelog for the code and the `releaseNotes`/`status.json` contracts. `upgradeGate.ts` is pure: it
evaluates `revokedVersions`, a schema delta of 2+ (pre-upgrade backup required) and a safe-harbour
floor against uncached `version.json`/`status.json`, and returns a decision rather than performing one.

**Runtime requirement.** The repository runs on **Node 22** (`.nvmrc` `22`, `engines.node >= 22`); CI
installs `22.x`. Keeping both declarations major-only, with no `engine-strict=true` in `.npmrc`, keeps
platforms on varied `22.x` minors compatible; `verify:sweep-hygiene` fails a minor/patch pin in either
file or `engine-strict=true`, and warns when the running Node is a different major — a green run on
Node 24 is not the runtime that ships. Install is `npm ci` from
the committed lockfile; `prepare` installs the git hooks that keep rendered ledgers in step.
