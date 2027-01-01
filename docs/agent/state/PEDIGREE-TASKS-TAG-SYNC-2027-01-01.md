SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — `@askkim/pedigree-tasks` trailing-tag sync plan (2027-01-01)

**Last-Edited Timestamp:** 2027-01-01
**Base:** `AskKim/A3-5` `origin/main` `e3a7ee750`.
**Scope:** sync checklist only. No app code, pin, version, published package or lockfile changed here.

## PART 1 — FOR HUMANS

The plugin branch `fix/task-title-species-tag` in `AskKim/pedigree-tasks` (SHA
`1152dbaed0ec7960362b218f47429a9679fcd451`) adds one shared helper that strips a trailing
`[Species]` or `(Species)` tag before two task titles are compared. The `.ics` export adds that tag,
so a saved chore such as `Wean kits: Daisy [Rabbit]` must still match the plain
`Wean kits: Daisy` chore on re-import.

A3-5 still pins `@askkim/pedigree-tasks` at `0.1.0-alpha.4` and its own `findCoveringTask` fix stays
app-side until cutover. This page records the one-step sync for the day Kim publishes a new plugin
version.

### Where A3-5 pins the plugin

| File | Current line | What it holds | How it changes |
| --- | --- | --- | --- |
| `package.json` | 154 (`"@askkim/pedigree-tasks": "0.1.0-alpha.4"`) | Exact pin | Set the exact published version |
| `package-lock.json` | 40 (`packages[""].dependencies`); 550-553 (`node_modules/@askkim/pedigree-tasks`: `version`, `resolved` tarball URL, `integrity`) | Locked copy and tarball hash | `npm install` or `npm ci` after the pin edit |
| `docs/knowledge/07-engineering-system.md` | 276 (table row `@askkim/pedigree-tasks` with `0.1.0-alpha.4`) | Generated dependency table | `npm run knowledge:write` |
| `THIRD_PARTY_NOTICES.md` | 44 (row); 9 (stamp date) | Generated notice table | `npm run verify:notices -- --write` |
| `public/privacy.html` | 153 (plain-text row `@askkim/pedigree-tasks 0.1.0-alpha.4 AGPL-3.0-or-later`); 242 (`Last updated`) | Static privacy notice table | Edit by hand; no script rewrites it |

`scripts/verify-plugin-packages.ts` line 48 names the package and its `tasks` module ID but holds no
version literal, so it does not change. `vite.config.ts` line 1135 names the package in the PWA
generate-sw-precache list, not a pin.

### Exact sync once a new version is published

Let `<new-version>` be the exact version Kim publishes (for example `0.1.0-alpha.5`). The published
package must report the same version in `package.json` and `src/pluginManifest.ts`.

1. Edit `package.json` line 154 to:
   `"@askkim/pedigree-tasks": "<new-version>",`
2. Update the lockfile and installed copy from the npm registry:
   ```bash
   npm install
   npm ci
   ```
   `npm install` rewrites `package-lock.json` line 40 and the `node_modules/@askkim/pedigree-tasks`
   entry at lines 550-553 (new `version`, new `resolved` tarball name, new `integrity` hash).
   `npm ci` proves a clean install from the committed lockfile. Never hand-edit the integrity hash.
3. Regenerate the version tables and notices:
   ```bash
   npm run knowledge:write
   npm run verify:notices -- --write
   ```
   This updates `docs/knowledge/07-engineering-system.md` line 276, the
   `THIRD_PARTY_NOTICES.md` row and its stamp date, and any regenerated size lines from the
   knowledge writer. Commit the regenerated files, not hand edits.
4. Edit `public/privacy.html` line 153 to
   `@askkim/pedigree-tasks\t<new-version>\tAGPL-3.0-or-later` and update its `Last updated` date.
5. Run the gates that prove the copy matches:
   ```bash
   npm run verify:plugin-packages
   npm run verify:notices
   npm run verify:knowledge-base
   ```
   `verify:plugin-packages` checks the exact pin, the installed
   `node_modules/@askkim/pedigree-tasks/package.json` name and version, and
   `dist/index.js` `PLUGIN_MANIFEST` `packageName`, `version` and `moduleId` (`tasks`). It runs in
   `.github/workflows/ci.yml` line 211 and is not in the local `verify:gates` list, so run it
   explicitly. Then run the normal app checks (`npm run verify:gates` and the focused tests below).
6. Run the A3-5 tests that cover title matching and export tags:
   ```bash
   npx vitest run src/domain/__tests__/calendarImportTasks.test.ts \
     src/domain/__tests__/seasonalTaskPacks.test.ts \
     src/domain/__tests__/calendarExport.test.ts
   ```
   `calendarImportTasks.test.ts` has the `findCoveringTask` cases, including the tagged-title case
   (`Wean kits: Daisy (× Copper Creek Buck) [Rabbit]` covers the plain chore). `seasonalTaskPacks.test.ts`
   covers duplicate skipping by case and whitespace. `calendarExport.test.ts` checks that exports
   still append `[Rabbit]`, which must not change.

### What could break

- **Old exact-title tests:** the app tests still expect the app-side tagged-title fix to match. The
  export tests still expect the `[Rabbit]` tag to be present. If a test now fails, do not loosen the
  assertion; check whether the installed plugin copy is still the old version or the app-side strip
  was removed.
- **App-side fix must stay:** `src/domain/taskMaster.ts` lines 263-275 hold A3-5's own
  `stripTrailingSpeciesTag` inside `findCoveringTask`. It stays app-side until cutover; the pin bump
  alone does not switch A3-5 to the plugin helper. Do not delete it in the sync.
- **App-side seasonal copy is still old:** `src/domain/seasonalTaskPacks.ts` lines 107-109 normalize
  only case and whitespace. It does not strip `[Rabbit]` on main yet. A tagged saved seasonal task
  will still not be skipped app-side until the app uses the plugin helper or ports it. The plugin
  has its own regression test (`test/speciesTag.test.mjs`) for this case.
- **`node_modules` copy:** `npm install` can leave the old `0.1.0-alpha.4` copy if the lockfile or
  install fails. `verify:plugin-packages` then fails on installed version or manifest mismatch, and
  the Vite build can bundle the old copy. Check the installed package version and compile from a
  clean `npm ci`.
- **Generated docs:** skipping `knowledge:write` or `verify:notices -- --write` fails
  `verify:knowledge-base` or `verify:notices`; hand-editing only `docs/knowledge/07` or the notices
  row drifts the stamp or generated block.

## PART 2 — FOR AI / DEVELOPERS

- Plugin fix: `AskKim/pedigree-tasks` branch `fix/task-title-species-tag`,
  `1152dbaed0ec7960362b218f47429a9679fcd451`; helper `normalizeTaskTitleForMatch` in
  `src/plugin/src/domain/taskTitleMatch.ts`, used by `taskMaster.ts` `findCoveringTask` and
  `seasonalTaskPacks.ts` `normalizeTitle`.
- Current pin inventory: `package.json:154`, `package-lock.json:40` and `550-553`,
  `docs/knowledge/07-engineering-system.md:276`, `THIRD_PARTY_NOTICES.md:9,44`,
  `public/privacy.html:119,153,242`.
- Pin gate: `scripts/verify-plugin-packages.ts:48` (`tasks` module ID), checks at lines 80-125;
  CI step `.github/workflows/ci.yml:208-211` runs `verify:framework-manifest` then
  `verify:plugin-packages`.
- `public/privacy.html` is a static page with no generator script; edit its table row and date by
  hand. `public/THIRD_PARTY_NOTICES.txt` is not present on current `origin/main`; the notices gate
  checks `THIRD_PARTY_NOTICES.md`.
- App title tests: `src/domain/__tests__/calendarImportTasks.test.ts` (`findCoveringTask`, tagged
  case at lines 165-172), `src/domain/__tests__/seasonalTaskPacks.test.ts` (duplicate skip at lines
  32-54; no tagged-title case yet in A3-5), `src/domain/__tests__/calendarExport.test.ts`
  (tag-appending assertions). Plugin tests: `test/speciesTag.test.mjs` in the plugin repo.
- Required from Kim: merge/publish the plugin branch under a new exact version (or tell the sync
  agent the version), with `package.json` and `PLUGIN_MANIFEST.version` matching; then authorise the
  A3-5 pin bump and lockfile refresh. No app-side follow-up (replacing `findCoveringTask` /
  `seasonalTaskPacks` local copies with the plugin helper) is part of this sync.
