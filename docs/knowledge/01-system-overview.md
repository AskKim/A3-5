## 01 — The system at a glance

The Free Pedigree Project is a free, offline-first record book for livestock breeders: animals,
pedigrees, breedings, chores, feed, weights, sales, shows and the money around them. It is a single
React + Vite + TypeScript progressive web app with no account, no server and no upload. The database
is a real SQLite file that lives on the device, which is what makes the same records usable at
cage-side with no signal and portable to another device as a file.

### PART 1 — FOR HUMANS

**What it does.** You name your barn once, pick the species you keep, and the app gives each species
its own workspace: a herd list with an animal page, a breeding lab that predicts due dates and coat
colors, a pedigree explorer, a chore board that fills itself in when you log a breeding, a feed
ledger, a show record, a simple client list for buyers, a journal, and reports you can print.

**Where your data lives.** On your device. In a browser the app runs SQLite inside the page and keeps
the database file in the browser's own storage. In the Android app the same file is handed to the
native side so it survives the browser clearing its cache. There is no login, so there is nothing to
recover from a server: the app instead offers backups (a file you keep anywhere), a vault of rolling
copies, and a plain warning when a browser might clear storage.

**What it can and cannot do offline.** Everything works offline, including printing and exports. The
few things that ever touch the network are optional and off until asked for: a short weather strip on
the breeding calendar, the one-time download of the OCR engine the first time you scan a paper
pedigree (from the app's own address, then cached), and Google Calendar when the owner connects it.
Device-to-device sync works over your local network or a cloud folder you already own.

**Offline-first is not offline-only.** The promise is that no feature *needs* the network, not that the
app refuses it. The calendar is the clearest example: chores export to an `.ics` file with no
connection at all, and the same chores can be sent to Google Calendar — or read back — by pressing a
button, which is the only thing that opens Google's consent screen. Nothing on that path runs on
launch, on a reload, or in the background, so a device with no signal never leaves the page, and a
user who never connects still has every calendar feature through the file. When a feature does reach
the internet, it says what leaves the device before it does, and it acts as the account holder's own
Google account rather than through a server of ours, because there is none.

**What ships.** The live app is the GitHub Pages PWA; an Android APK is built from the same bundle by
a thin Kotlin WebView shell. The Apple (iOS/macOS) and desktop folders are contracts and blueprints,
not released apps — they exist so the storage and print bridges can be implemented without changing
the web app.

**What is deliberately not built.** There is no account, no telemetry, no analytics and no AI service.
Sending a whole herd phone-to-phone by scanning a QR code is planned, not implemented. Genetics output
is labeled a prediction because it is not signed off by a breed expert.

**Who it serves & how it grows (`PRODUCT_CHARTER.md`, `SPECIES_AND_SHARING_SPEC.md`).** Built for 4-H/FFA
youth, homesteaders, and small breeders in plain English (zero tech jargon in user-facing copy) under
`AGPL-3.0-or-later` with inbound `Apache-2.0` dual-licensing. Development is **rabbitry-first** (other
species slots exist so imports never drop records, without leading public copy with "11 species"). Under
the **Real-Breeder Data Rule**, new species (Goats via HerdBoss samples, then Cavies) and specialized
modules (Wool, Commercial Production) wait for real breeder sample records and an active tester.

### PART 2 — FOR AI / DEVELOPERS

**Stack and runtime.** React 19 + React DOM, Vite 8 (Rolldown-backed) + `@vitejs/plugin-react`,
TypeScript 7, Tailwind CSS 4 through `@tailwindcss/vite`, and `vite-plugin-pwa` in `injectManifest`
mode. Browser persistence is `sql.js` (SQLite compiled to WebAssembly) with the raw database image
stored through an `IStorageAdapter` — IndexedDB by default, native SQLite through the bridge in a shell.
There is no application backend, no database server and no required environment variable; `vite.config.ts`
hard-codes `base: '/'` and `0.0.0.0:3000` so an import never prompts for configuration.

**Shape of the source tree.** Four boundaries, enforced by `verify:layers` and the isolated typechecks:

1. `packages/engine/src/engine/` (`@engine/*`) — content-agnostic primitives, codecs, bridges, storage contracts and
   sync. It contains zero livestock vocabulary and may only import itself.
2. `packages/engine/src/features/` (`@features/*`) — self-contained engines (CSV import/export, backup vault, document
   export, ICS calendar, OCR parsing, reminders) that take their vocabulary from the caller. No
   sibling-feature imports, no React, no domain imports.
3. `src/domain/` (`@domain/*`) — the livestock and pedigree rules: records, genetics, COI, calendars,
   tasks, importers, exporters, reports and the improvement registry. Pure TypeScript: no DOM, no
   storage, no hooks.
4. `src/app/` (`@app/*`) — the only composition root. It builds the storage adapter, the platform
   bridge and the feature modules, and exposes them through ports; `src/hooks/` holds the single store
   hook the screens read, `src/components/` holds the React screens, `src/storage/` holds the browser
   implementations, `src/utils/` is the swappable browser edge and `src/native/` is the bridge surface
   the shells call.

**The request path, end to end.** `index.html` loads `src/main.tsx` (boot-locked by SHA-256 in
`BOOT_ENTRY_LOCK_CHECKSUMS`), which installs crash handlers, registers the service worker in a
production build and mounts `CrashErrorBoundary` around `src/App.tsx`. `App.tsx` reads the route from
`?route=`/path and renders `ROUTE_VIEWS[route]` from `src/components/routes/index.tsx`; each route is a
lazy module. Screens read `useWorkspaceStore()`, which was handed an adapter and a bridge by
`pedigreeAppWiring.ts`. A write goes through the store's queue into the SQLite adapter, which executes
SQL in the in-memory database and persists the resulting bytes; a read rebuilds a domain snapshot from
the tables. The native bridge, OPFS vault, workers and sync channels hang off the same store.

**Product surface.** Twenty-five routes: home (all-species landing), dashboard (one species), herd,
bench, breeding, growth, genetics, tasks, shows, calendar, pedigree, feed, economics, crm, reports,
memo, journal, judge, importExport, settings, development, prompts, suggestions, admin and workflows.
Each species owns its data; animals, breedings, tasks, cages, care logs and shows all carry a
`species` field and the store narrows to the active one.

**Version and release identity.** `package.json` `version` is `0.1.0-alpha.4`; `public/version.json`
carries `appVersion` 0.1.0-alpha.4, `schemaVersion` 6 and `minDirectUpgradeSchema` 4; `upgradeGate.ts`
holds `CURRENT_APP_VERSION`, and the Android `versionName` must match. `verify:versions` fails on any
drift, and `public/status.json` / `version.json` are fetched uncached so a stale cached shell cannot
claim to be current.

**Repository footprint (generated).**

<!-- KB:GENERATED:INVENTORY -->

- **Version:** `0.1.0-alpha.4` (check `public/version.json`, `src/domain/upgradeGate.ts` and the Gradle `versionName` agree).
- **Source files:** 1474 TypeScript/TSX/CSS files, 296,391 lines.
- **Tests:** 1154 test files, 329,607 lines, run by Vitest.
- **Module split:** 1573 non-test modules — 113 reusable framework modules (engine, features, reusable utils) and 1460 content-specific modules.
- **npm scripts:** 114 declared in `package.json`.

| Layer | Files | Lines |
| --- | --- | --- |
| `src/components/` | 746 | 132,962 |
| `src/domain/` | 386 | 93,234 |
| `src/storage/` | 114 | 27,117 |
| `src/hooks/` | 131 | 23,497 |
| `src/app/` | 74 | 10,363 |
| `src/utils/` | 14 | 2,841 |
| `src/index.css/` | 1 | 2,381 |
| `src/App.tsx/` | 1 | 1,660 |
| `src/native/` | 4 | 1,460 |
| `src/sw.ts/` | 1 | 750 |
| `src/main.tsx/` | 1 | 88 |
| `src/virtualModules.d.ts/` | 1 | 38 |

<!-- /KB:GENERATED:INVENTORY -->

**Module split (generated).**

<!-- KB:GENERATED:MODULE_SPLIT -->

Generated from the live tree with the same classifier as `MODULES.md` (`src/domain/moduleCatalog.ts`). `MODULES.md` remains the file-by-file index; this is the shape.

| Group | Modules | Share |
| --- | --- | --- |
| Engine foundation (`packages/engine/src/engine/`) | 62 | 3.9% |
| Non-content features (`packages/engine/src/features/`) | 30 | 1.9% |
| Reusable utilities (`packages/engine/src/utils/`) | 21 | 1.3% |
| Domain engines (`src/domain/`) | 386 | 24.5% |
| App composition (`src/app/`) | 74 | 4.7% |
| Storage adapters (`src/storage/`) | 114 | 7.2% |
| Native bridge (`src/native/`) | 4 | 0.3% |
| State hooks (`src/hooks/`) | 131 | 8.3% |
| UI screens (`src/components/`) | 746 | 47.4% |
| Root entry & styles (`src/`) | 5 | 0.3% |
| **Total** | 1573 | 100% |

<!-- /KB:GENERATED:MODULE_SPLIT -->

**Release staging & canonical specs (`ALPHA_TO_BETA_SPEC.md`, `PRODUCT_CHARTER.md`).**
- **V3–V4 (Alpha & Personal Barn):** Modularity baseline, V4 engine extraction, and isolated personal-barn dogfooding (4 day-one must-haves: Google Calendar import, basic breeding/nest-box tasks, minimal `name` + `earNumber` animal skeletons, and reliable CSV/backup export).
- **V5–V6 (Open Public Alpha):** Build-time `MODULE_STATUS` hiding keeps unfinished modules/tables out of the release; the **Alpha Preview Import** for Everbreed/Hutch and Evans (core fields only; unmapped fields left behind until Beta) is a planned guardrail, not a shipped import: the hidden Evans `.HTM` chart reader was removed on 2026-12-15, a `.XPEDX` reader and exporter remain post-V3 work, and the Everbreed/Hutch work sits after V3 and before V4.
- **Beta (Schema Lock):** Forward-compatible database schema freeze, full lossless import preservation, and post-V4 bolt-on extensibility (`CONTRIBUTING_VISION.md`).
- **Canonical `/grill-me` specs:** `AskKim/buffy` `PRODUCT_CHARTER.md`, `AskKim/buffy` `specs/BARN_UX_SPEC.md`, `AskKim/buffy` `specs/LOSSLESS_IMPORTS_SPEC.md`, `AskKim/buffy` `specs/BACKUP_RECOVERY_SPEC.md`, `AskKim/buffy` `specs/ALPHA_TO_BETA_SPEC.md`, `AskKim/buffy` `specs/SPECIES_AND_SHARING_SPEC.md`, `AskKim/buffy` `CONTRIBUTING_VISION.md`.

**Where to go next.** Chapter 02 explains the front end, 03 the data, 04 the domain engines, 05 the
engine/features/app layers, 06 the build and the shells, 07 the engineering system and every
dependency, 08 the bugs that shaped the rules, and 09 the evaluation this document was written from.
