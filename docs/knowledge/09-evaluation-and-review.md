## 09 — Evaluation and review

This chapter is the evidence pass behind the rest of the knowledge base: what was actually run on the
tree, what passed, what was found, what was fixed, and what was not checked. It is dated so a later
reader can tell which claims were observed and which were inherited from the repository's own
documentation.

### PART 1 — FOR HUMANS

**What this pass did.** It installed the project from its lockfile on the runtime the project asks for,
typechecked it, built it, ran the checks, opened the built app in a browser and read the code layer by
layer. It then wrote this knowledge base and made the repository keep it current automatically.

**What it found.** The build, the typecheck and the whole test suite are healthy, and the app is
unusually well defended against the failure modes that matter here (storage eviction, stale caches,
half-restores, silent errors). One real defect surfaced only in the browser: the development preview
served every screen with no stylesheet at all. The cause was the dev-only stand-in for Vite's HMR
client, whose `updateStyle` had been made a no-op; every dev CSS import injects through it, so the app
rendered as an unstyled document while the production build (which links a real stylesheet) was fine.
The stub now keeps real style injection, and a reload showed the intended dark paper-and-forest theme,
Fraunces headings and Plus Jakarta body text. Smaller findings were a build-time optimisation that no
longer splits anything and a documented runtime requirement the default environment did not meet.

**What it did not do.** It did not test on a real phone, did not run the Android Gradle build (the SDK
is several gigabytes and not installed here), did not sign in anywhere (there is no account), and did
not exercise every form and modal in every screen. It walked the twenty routes and the onboarding flow
in a real browser, not every interaction. The checks that need those environments are named below.

### PART 2 — FOR AI / DEVELOPERS

**Environment.** The image ships Node 24.22.1; the repository requires Node 26 (`.nvmrc` 26,
`engines.node >= 26`). Node **26.14.0** was installed for this pass and put first on `PATH`, so the
typecheck, build and gates ran on the runtime CI uses. `npm ci` installed 438 packages from the
committed lockfile and ran the `prepare` hook (git merge mechanics). Two install scripts
(`esbuild`, `tesseract.js`'s donation notice) were reported as not allow-listed by the environment's
npm wrapper; neither affects the build, which succeeded.

**Checks run.**

| Check | Result |
| --- | --- |
| `npm ci` | Passed, 438 packages, lockfile honoured. |
| `npm run lint` (`tsc --noEmit`, TS 7) | Passed. |
| `npm run build` (Vite 8, Node 26) | Passed: the main bundle, the hidden-payload removal (`ocr`, 6,800 KiB), the service worker and the precache were all produced. Exact sizes are in the build log; the chunk gate below is the one that enforces them. |
| `npm run verify:gates` | Passed: 32 chain gates, including the new `verify:knowledge-base`. |
| `npm run verify:coverage` | Passed on Node 26.14.0 both on this pass's tree and on the landed tip (351 files first, 361 after the merges that arrived while it ran; the gate reports the live count): statements 83.00%, branches 71.17%, functions 74.86%, lines 85.01% — above every floor. |
| `verify:chunks` | Passed: no new circular chunk import, and every bundle budget held (boot chunks/KiB, largest chunk, precache and the derived data-chunk ceilings). |
| `verify:hidden-omission` | Passed: 151/151 precache entries and 120/120 chunks accounted for; the hidden `ocr` payload (6,800 KiB) is absent. |
| `verify:indexability` | Passed: 12 pages, 12 sitemap URLs, text and anchors above the floors, valid structured data, no large non-page artifact reachable. |
| Dev server | Started on `0.0.0.0:3006` (Node 26), `/` served `200 text/html`, `/version.json` `200 application/json`; the authenticated preview origin (see below) loaded the real app. |
| Prerendered pages (DOM) | Parsed `dist/index.html`, `dist/herd/index.html` and `dist/pedigree/index.html` with jsdom: correct titles, self-referential canonicals on the public origin, unique JSON-LD `@id`s (website/webpage/breadcrumb), 12 internal links and 690–970 characters of no-JS text per page. |
| Browser render (cloud browser) | Passed after the IMP-566 fix: onboarding steps 1–3 completed on the documented defaults, sample herd seeded (161 animals / 180 records), dark theme and both brand faces applied, and 20 routes loaded at 1024×768 with **zero console errors, zero page errors and zero horizontal overflow**. Herd, Pedigree, Breeding and Dashboard were re-measured at 390×844 with no horizontal overflow; a few sub-24px inline controls appeared on Breeding and Dashboard, but the static `verify:a11y-targets` gate is green and none was an unlabelled icon-only button. |
| `verify:reflow-browser` | **Not run.** No Chromium system libraries are present (the headless shell cannot load `libglib-2.0.so.0`) and the sandbox has no root/sudo to install them. The real-browser pass above exercised the same routes manually at one narrow width, but not at the gate's two exact viewports with its fresh-profile defaults; report it as not run, not as a pass. |
| Android Gradle build | Not run: JDK 17 + Android SDK (~3–4 GB) and a licence acceptance are required; `verify:android` is the static stand-in and runs in the gate chain. |
| Real-device / iOS / desktop shells | Not run: no device, no Xcode, no native desktop project to launch. The Apple and desktop folders are contracts, not apps. |

**Code findings.**

1. **Ineffective dynamic import (real, harmless).** The production build reports
   `[INEFFECTIVE_DYNAMIC_IMPORT] src/domain/onboarding.ts is dynamically imported by
   src/hooks/workspaceStore/useSpeciesDataActions.ts but also statically imported by src/App.tsx,
   src/components/GettingStartedScreen.tsx, src/components/HerdScreen.tsx,
   src/components/SampleDataNotice.tsx`, so the dynamic import cannot move the module into its own
   chunk. It is not a bug — the module is small and boot-resident by design — but the `import()` in
   `useSpeciesDataActions.ts` is a split that never happens. Left as-is: changing it is a behaviour-neutral
   refactor outside this request's scope, and the build already reports it.
2. **Runtime requirement vs default image.** The default Node 24 produces `EBADENGINE` warnings on
   install and is explicitly "unsupported, not merely different" by the repository's own rule. This is
   an environment fact, not a repository defect; the knowledge base records it so the next runner does
   not misread a Node 24 pass as a shipping-runtime pass.
3. **Declared-but-vendored dependency.** `tesseract.js` is a runtime dependency but no app module
   imports its bundle: the worker, WASM core and English data are served from `public/ocr/` through
   `src/storage/ocrEngineAssets.ts` (the IMP-387 fix), and the package is the source of those files.
   The dependency table marks this rather than calling it unused.
4. **Generated-document freshness is the real drift risk.** `MODULES.md`, `IMPROVEMENTS.md`,
   `EXTRACTION_INVENTORY.md` and the human-ack register are renders. They are gated, so they cannot
   silently drift, but they must never be hand-edited. This knowledge base follows the same pattern.
5. **One merged test tripped its own layer gate (real, fixed).** A test that arrived with
   `origin/main` in `src/features/ics-calendar/__tests__/icsLineFolding.test.ts` imported its subject
   through `'../icsBuilder'`. The cross-feature rule in `alpha3ModularWiring.test.ts` forbids every
   `../` import from a feature (except the shared `featureModule.interface`), so the check reported a
   sibling-feature import that was really the feature's own builder. The import now uses the feature's
   public barrel (`@features/ics-calendar`), which the rule allows by design; the check was correct to
   fire and the test was the thing out of convention. `origin/main` was red on this one file before
   this pass landed; nothing else failed.
6. **The dev preview was unstyled (real, fixed).** `stubViteHmrClientPlugin` in `vite.config.ts`
   answers `/@vite/client` with a hand-written module so the deliberately disabled HMR client cannot
   open dead WebSockets. Its `updateStyle`/`removeStyle` were `noop`, but Vite's dev CSS transform
   injects every imported sheet through exactly that function, so the document kept only
   `/boot/first-paint.css`. The stub now maintains a `Map` of `<style data-vite-dev-id>` elements and
   updates/removes them. Production was never affected, which is why the build, the tests and the
   dist-reading gates all stayed green while the preview looked broken; the lesson is that a
   dev-only compatibility shim is part of the runtime, not a comment. IMP-566 records the fix with a
   forbidden-substring invariant so a no-op cannot come back.

**Fresh-eyes second pass.** After the first draft, the whole tree was re-read against the chapters and
the following were missing or thin, and were added:

- the **improvement registry mechanism** (claim → entry → prose → ledger, invariants as anti-regression
  checks), which is the project's actual memory and deserves its own explanation;
- the **module hider** as both a runtime and a build switch, including `MODULE_SHARED_CODE` and the
  hidden-omission proof;
- the **prerender / crawl surface** (11 deep-linkable pages, JSON-LD, soft-404, `llms.txt`,
  `verify:indexability`) — the "site" is more than the SPA shell;
- **ports** as the capability boundary and the empty UI-storage coupling budget;
- **memory and chunk budgets** as first-class constraints (photo cache tiers, boot chunks, data chunks);
- the **CSP** and what `connect-src` actually permits, which turns the privacy claim into a policy;
- the **silent-catch ratchet**, the store-contract changelog and the plan/claim protocol;
- **`sites/`** staging and the manual, Bun-only Pages workflow that must not be "tidied";
- the difference between the **PWA (real)**, the **Android APK (built)** and the **Apple/desktop
  blueprints (contracts)**, which the README states but is easy to misread as three shipped apps;
- **deep-linkable vs in-app-only routes and hidden modules** — the generated route table now carries
  both columns, because `?route=crm` landing on the dashboard looks like a defect until the allowlist
  and `MODULE_STATUS` explain it;
- **dev/production differences** that make the preview untrustworthy as a production oracle: no
  hidden-screen stubbing, no CSP, no prerender, no service worker, a compile-on-first-visit cost, and
  the HMR stub whose style helpers turned out to be load-bearing (the defect this pass fixed).

**What the merge required.** `origin/main` moved twice while this pass ran. The tree merged here already
carries its own fixes for the two structural reds an earlier merge surfaced: the print-preview gesture
wiring now lives in `src/components/printPreviewGestures.ts` (a component may touch the DOM, a feature
may not), and the HerdBoss run-state type lives in `herdBossRunState.ts`, which removes the
`herdBossImporter <-> herdBossTables` static cycle without moving the index step. This pass therefore
landed on that tree as-is and added only the knowledge base, its generator and its gate; `verify:layers`
and the modularity suite pass on the base without further changes.

**What was changed in this pass.** Added `KNOWLEDGE_BASE.md` and its nine source chapters; added
`scripts/knowledge-base.ts` with `knowledge:write` and `verify:knowledge-base`; wired the gate into
`verify:gates` and a `ci.yml` step; indexed the chapters in `docs/README.md`, the generator and gate in
`scripts/README.md`, and the knowledge base in `README.md`. The generated route table gained the
deep-link and module-status columns, and `vite.config.ts`'s dev HMR stub was fixed to inject CSS
(IMP-566). No dependency, schema or product UI was changed; the production bundle is byte-for-byte the
same shape (the fix is `apply: 'serve'`).

**Why the knowledge base was not put in `AGENTS.md`.** The always-loaded rule file is a gated budget
(37,128 B of 40,960 B) and its measurements are pinned by an existing invariant; a 322-byte pointer
broke that invariant, so the entry point is the root README, the docs index and the scripts index
instead. Detail belongs in `docs/`, which is exactly what the repository's own budget rule says.

**Not checked, stated plainly.** The renders inspected were cloud-browser screenshots at 1024×768 and
390×844, not a local build; the reflow gate that measures the built app itself first reported BLOCKED
here for missing Chromium libraries, and ran only after the rootless recipe in
`docs/agent/BROWSER_GATES_ROOTLESS.md` (24 measurements on the built `dist/`). No Android APK build, no
iOS/macOS or desktop launch, no physical device, no signed-in third-party calendar/cloud flow (there is
no account), no exhaustive click-through of all twenty routes, and no accessibility audit beyond the
repository's static target/reflow gates. Those remain the owner's device checks in `docs/HUMAN_ACK.md`
and the pre-release sweep.

**Follow-ups, and what the next pass did with them.** The six gaps this pass named were closed in
IMP-577; none is still open:

- **Dev-only CSS.** The HMR stub now lives in `src/app/devHmrClientStub.ts` and
  `devHmrClientStub.test.ts` evaluates the exact string Vite serves, so a no-op `updateStyle` fails a
  test instead of serving the preview unstyled.
- **The reflow gate on a rootless host.** `docs/agent/BROWSER_GATES_ROOTLESS.md` records the private-apt
  / deb-extraction recipe; with it `verify:reflow-browser` ran here (12 link-openable routes × 2
  viewports, PASS) instead of reporting BLOCKED. The libraries live in `/tmp`, so a restored sandbox
  repeats the recipe; CI still enforces the gate with its own install.
- **The Node gap.** It was not a missing pin — `.nvmrc` is 26 and `engines.node` is `>=26`; the break was
  tests spawning `npx tsx`, which fails on 26. They now run the local `node_modules/.bin/tsx`.
- **The ineffective dynamic import** in `src/domain/onboarding.ts` is reported, not fixed: it is a warning,
  not a failure, and changing a boot-time boundary is a separate decision.
- **Deep links into hidden or non-linkable screens.** `src/hooks/workspaceStore/deepLinkRouteNotice.ts`
  now explains a refused `?route=` (switched off, or needs a preselected record) through the startup
  status message, so the fallback no longer looks like a broken link.
- **Vendored `tesseract.js`.** `scripts/hidden-payload-manifest.ts` records owner, bytes and SHA-256 for
  every file a hidden module owns under `public/`, `payloads:write` regenerates it, and
  `verify:module-hidability` fails on a changed, unlisted or stale file; the dependency table renders the
  same rows.
