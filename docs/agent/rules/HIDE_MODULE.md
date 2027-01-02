SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Hide Module (`hide-module`) & Hider Helper (`hider-helper`)

## PART 1 — FOR HUMANS

The **Hide Module** system (`hide-module`) is **not** a CSS/UI-only visibility toggle. Flipping a module to `'hidden'` in `src/app/moduleHiderIds.ts` removes its screens, launchers, shortcuts, and routes from the app **and** strips its screen code, stubbed panels, and `public/` assets out of the production build (`dist/`) and offline service-worker precache.

It has two distinct halves so hiding Admin never disables the hider itself:

1. **`hide-module` (permanent infrastructure, not hideable):** The switchboard and build/release machinery that reads `MODULE_STATUS` and acts on modules. It stays active in every build so it can keep `admin` and other hidden modules turned off.
2. **`hider-helper` (Admin-owned UI, hideable):** The **Hide Module Helper** page (`src/components/HideModuleHelperPage.tsx`, route `hider-helper`), linked from Admin. It never edits source code or stored records. It shows the copyable `MODULE_STATUS` and UI-item blocks, plus browser-local sandbox toggles (`Test Hide` / `Test Show`) and display switches saved on the device. When `admin` is hidden, `hider-helper` leaves the build while `hide-module` keeps running.

## PART 2 — FOR AI / DEVELOPERS

**Read this before claiming "hiding a module only hides UI."** The runtime switch and the build-time omission plugins work together across four parts:

1. **Switch List & Runtime Surface Filter** — `src/app/moduleHiderIds.ts` + `src/app/ModuleHider.ts`
   - `MODULE_STATUS` (`'active' | 'hidden'`) is the single source of truth; `moduleHiderIds.ts` uses only relative imports (through `./contentPluginManifest`), so Node/Vite build plugins can load it without `@engine/*` aliases.
   - `isAppRouteEnabled` / `isRouteVisibleIn` gate routes, navigation, keyboard shortcuts, dashboard cards, launchers, and `?route=` deep links.
   - `MODULE_OWNERS` ties `prompts`, `suggestions`, `hider-helper`, and `workflows` to `admin`. `hide-module` has no owner and `hideEffect: 'none'` (permanent infrastructure).
2. **Build-Time Screen & Panel Stubber** — `scripts/vite-plugin-omit-hidden-screens.ts` + `scripts/hidden-omission-plan.ts`
   - Runs with `apply: 'build'` during `vite build` (so `npm run dev` still serves all screens, and `npm run build:audit` with `PEDIGREE_HIDDEN_AUDIT=1` ships all modules for inspection).
   - Replaces hidden route screens (`src/components/routes/*.tsx`) and declared panels in `MODULE_BUILD_STUBS` and `MODULE_MOUNTED_PANELS` (including `whenAllHidden` shared panels and dynamic `import()` modals) with `export const Name = () => null` virtual stubs, and emits `dist/hidden-omitted.json`.
3. **Build-Time `public/` Payload Pruner** — `scripts/vite-plugin-omit-hidden-payloads.ts`
   - Runs in `closeBundle` during `vite build` and deletes `dist/`-relative folders/files declared in `MODULE_BUILD_PAYLOADS` (e.g. `ocr-parser` → `ocr/`) so Vite-copied static assets do not ship or precache.
4. **Release-Note Synchronizer** — `scripts/changelog-modules.ts` + `src/app/moduleChangelog.ts`
   - `A35_BASELINE_WRITE=1 npm run changelog:modules` strips feature bullets for hidden modules, manages `"Not in this release"` notes in `CHANGELOG.md` only, and strips matching lines from the newest file in `fastlane/metadata/android/en-US/changelogs/`.

### Five Ways a Module Declares How It Leaves the Build

Every `AppModuleId` in `src/app/moduleHiderIds.ts` must declare at least one of these, enforced statically by `npm run verify:module-hidability`:

1. **Route screen** (`src/components/routes/<id>.tsx`) — stubbed automatically by `omitHiddenScreensPlugin`.
2. **`MODULE_BUILD_PAYLOADS`** (`src/app/moduleHiderIds.ts`) — `public/` assets deleted from `dist/` by `omitHiddenPayloadsPlugin`.
3. **`MODULE_BUILD_STUBS`** (`src/app/moduleHiderIds.ts`) — exclusive panels/modals stubbed to `() => null` by `omitHiddenScreensPlugin`.
4. **`MODULE_MOUNTED_PANELS`** (`src/app/moduleHiderIds.ts`) — mounted panels stubbed to `() => null` by `omitHiddenScreensPlugin` together with `MODULE_BUILD_STUBS`; route-less `wool` and `cages` leave through this alone.
5. **`MODULE_SHARED_CODE`** (`src/app/moduleSharedCode.ts`) — shared helpers legitimately kept because a staying screen, boot path, or storage/backup path (`keptBy`) imports them.

### A Module That Is Switched Off Must Not Cost The First Paint

Hidden means **not loaded**, not loaded and then not shown. The screen stub removes a hidden route's
screen, but an import is not a stub: a hidden module that is still imported at start-up — directly by
the wiring, or through a `manualChunks`/`codeSplitting` group that forces its files into a boot chunk
— is fetched before the first paint and only then not rendered. `npm run verify:hidden-boot` fails
that: it reads the keeper build (base `/`), takes the boot closure of the entry chunk, attributes each
chunk through the chunk → source map the build writes, and names every hidden module in it with its
owner and the chunk's size.

Three answers, in order: load it at the click (a dynamic `import()` in the handler that opens it),
stop re-exporting it from a module on the boot path, or take its files out of the boot chunk group.
When the code genuinely must boot — a shared primitive many staying screens read — the answer is an
exemption, the boot half of `MODULE_SHARED_CODE`. A hidden-boot exemption is a named entry with a reason in `scripts/hidden-boot-allowlist.json`; the file holds one entry today
(`wool` in `woolFiber`), and `verify:hidden-boot` reads an absent allowlist as no exemptions. A stale or reasonless entry fails.

### Verification Gates

- Static: `npm run verify:module-hidability` (inside `npm run verify:gates`), and the changelog check in `scripts/changelog-modules.ts` (run without `--write`; there is no `verify:changelog-modules` npm script today, so it is not in `verify:gates`).
- Post-build: `npm run build && npm run verify:chunks && npm run verify:hidden-boot && npm run verify:hidden-omission` (verifies `dist/hidden-omitted.json`, asset/precache omission, chunk budgets, and that no hidden module costs boot).
- Hidden builds: the keeper build (`npm run build`) already hides modules, and CI's `build-size` job runs `npm run verify:hidden-boot` on it. `npm run verify:hidden-builds` makes extra hidden-build flips (`live-screens`, `all-content`, `stub-shapes`) and runs `verify:hidden-boot` on each; the all-modules audit build (`build:audit`) hides nothing and its budget gate does not run boot. `src/domain/__tests__/verifyHiddenBoot.test.ts` re-tests the rule on `scripts/fixtures/hidden-boot-eager/` without a production build.
- Stored user records in IndexedDB/OPFS/SQLite are never deleted when a module is hidden.
