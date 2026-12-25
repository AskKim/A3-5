SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Shape 70 — the menu read against the module status list (2026-12-25)

**Last-Edited Timestamp:** 2026-12-25

**Job:** idle work shape 70 from `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`: "The menu read against the module status list. Done when every screen a keeper sees has an active word, and every hidden word has a reason line." Look job: one state page, no app code changed, no test or gate added.

**Base used:** `AskKim/A3-5` `origin/main` **`639c1e37d473a5c83037935d0fd756cb47d9739c`** (`639c1e37`) on branch `freebuff/b5fc8b0177e4e071a4da7c84`; keeper build with `npm run build`; `packages/engine` at its pinned `c169fd134e9545969fc58eef957d659212bfaf93`; Node `24.22.1`. **Build stamp `639c1e37`:** `dist/build.json` → entry `assets/index-C-cM9W39.js`, sha256 `d7e68c49cdeefc410ea7cb211b15f2914e96595513a04171b1756600261fa765`, `builtAt` `2026-12-25T07:12:54.041Z`, `commit` `639c1e37`, `appVersion` `0.1.0-alpha.4`, `dev` false. `dist/hidden-omitted.json` → `omitted` 16, `stubs` 26, `payloads` 1, `devPreview` false. **Every number below is measured at stamp `639c1e37`.**

## PART 1 — FOR HUMANS

### Short answer

**Every module-backed screen a keeper can reach carries the word `Active` (`639c1e37`). Two keeper screens carry no word at all: `home` and `settings`, because they are shell routes with no module row and no chart row (`639c1e37`). Ten hidden rows have no written reason line (`639c1e37`).**

I read the route table (`27` route screens, `639c1e37`), the menu and doors, the keeper build output, and the `48`-row module status list (`ADMIN_MODULE_REFERENCE`, `639c1e37`). In the keeper build `11` route screens are reachable (`639c1e37`): `9` have an active module row (`639c1e37`) and `2` are shell routes with no module row (`639c1e37`). The other `16` route screens are omitted from the keeper build (`639c1e37`).

The chart has `48` rows (`639c1e37`): `19` carry the word `Active` (`639c1e37`), and `29` carry the word `Hidden` (`639c1e37`). A keeper cannot reach `33` modules (`639c1e37`): the `29` with the hidden word plus `4` rows that carry the active word but follow hidden `admin` (`639c1e37`). Of those `33` hidden rows, `23` have a written reason line and `10` have none (`639c1e37`). Part 2 names every reason line and its source.

A **reason line** here is a written sentence that says why a module is hidden, read from the module chart row (`summary` or `hideNote`), `docs/agent/state/MODULE_KEEP_OFF.md`, an active decision in `docs/decisions/decisions.json`, or the status comment beside its word in `src/app/moduleHiderIds.ts`. A line that only says what hiding removes is not a reason line.

### Screens with no active word (2 rows, `639c1e37`)

| Screen (route) | How a keeper reaches it | Module row behind it | Active word | Reachable but missing from the chart? |
| --- | --- | --- | --- | --- |
| All Species (`home`) | First screen after load; All Species top-nav link (`PrimaryNav.tsx:18`, `MobileBottomNav.tsx:18`); shortcut `h` (`App.tsx:521`) | none — shell route (`SHELL_ROUTE_IDS`, `moduleHiderIds.ts:481`) | none | **Yes** — no row in `ADMIN_MODULE_REFERENCE` |
| Settings (`settings`) | Header Settings button (`App.tsx:875-886`); shortcut `s` (`App.tsx:534`) | none — shell route (`SHELL_ROUTE_IDS`, `moduleHiderIds.ts:481`) | none | **Yes** — no row in `ADMIN_MODULE_REFERENCE` |

Both gaps are the same fact: `home` and `settings` are shell screens, not modules. Every other keeper screen has an active row. This is expected by `SHELL_ROUTE_IDS` (`moduleHiderIds.ts:481`) and by `docs/agent/state/SITE_FIELD_GUIDE.md` §9, but the chart has no shell row, so the menu and the chart do not line up for these `2` screens (`639c1e37`).

### Hidden rows with no reason line (10 rows, `639c1e37`)

| Module id | Chart title | Word in chart | Hidden word at | Reason line found |
| --- | --- | --- | --- | --- |
| `herdboss` | HerdBoss transfer | Hidden | `moduleHiderIds.ts:127`; chart row `adminModuleReference.ts:272-282` | **None found** |
| `report-dto` | Normalized report DTO | Hidden | `moduleHiderIds.ts:140`; chart row `adminModuleReference.ts:338-348` | **None found** |
| `p2p-sync` | LAN device-to-device sync | Hidden | `moduleHiderIds.ts:144`; chart row `adminModuleReference.ts:250-260` | **None found** |
| `cloud-sync` | Cloud folder sync | Hidden | `moduleHiderIds.ts:145`; chart row `adminModuleReference.ts:261-271` | **None found** |
| `economics` | Economics & 4-H Ledger | Hidden | `contentPluginManifest.ts:92`; chart row `adminModuleReference.ts:447-457` | **None found** |
| `reports` | Reports | Hidden | `contentPluginManifest.ts:94`; chart row `adminModuleReference.ts:469-479` | **None found** |
| `healthReference` | Health Library | Hidden | `contentPluginManifest.ts:103`; chart row `adminModuleReference.ts:566-576` | **None found** |
| `binder` | Binder | Hidden | `contentPluginManifest.ts:104`; chart row `adminModuleReference.ts:577-587` | **None found** |
| `youth-4h-books` | 4-H project books | Hidden | `contentPluginManifest.ts:106`; chart row `adminModuleReference.ts:599-609` | **None found** |
| `youth-ffa-books` | FFA project books | Hidden | `contentPluginManifest.ts:107`; chart row `adminModuleReference.ts:610-620` | **None found** |

The other `23` hidden rows do have a reason line (`639c1e37`); Part 2 names each one. Only `7` of the `33` have their reason line in the chart row itself (`639c1e37`): `evans`, `prompts`, `suggestions`, `hider-helper`, `workflows`, `documentation` and `qr-codes`. The remaining `16` reasons live outside the chart (`639c1e37`).

### Next job this revealed

**Next job this revealed:** give the `10` hidden rows that have no reason line a written reason (`639c1e37`), starting with `herdboss`, and put a reason line in the chart row for the `16` hidden rows whose reason now lives only in `MODULE_KEEP_OFF.md`, `docs/decisions/decisions.json` or a code comment.

## PART 2 — FOR AI / DEVELOPERS

- **Build and method:** keeper build on `639c1e37`; `dist/build.json` entry `assets/index-C-cM9W39.js` (sha256 `d7e68c49cdeefc410ea7cb211b15f2914e96595513a04171b1756600261fa765`), `builtAt` `2026-12-25T07:12:54.041Z`, `dev` false; `dist/hidden-omitted.json` `omitted` 16, `stubs` 26, `payloads` 1, `devPreview` false. Read the route table (`src/components/routes/index.tsx`), the nav (`PrimaryNav.tsx`, `MobileBottomNav.tsx`), shortcuts (`App.tsx:517-535`), the Settings doors (`settings-sync/SettingsOverviewPanel.tsx:304-312,353-373`), the dashboard/hub doors, `ADMIN_MODULE_REFERENCE` (`src/app/adminModuleReference.ts`), `MODULE_STATUS` (`src/app/moduleHiderIds.ts:125-169`), `MODULE_OWNERS` (`:490-496`), `CONTENT_PLUGIN_MANIFEST` (`src/app/contentPluginManifest.ts:85-109`), `MODULE_KEEP_OFF.md` and `docs/decisions/decisions.json`. Not browser-walked; no browser click-through was run.
- **Counts at `639c1e37`:** `27` route screens; `11` reachable in the keeper build; `16` omitted (matches `dist/hidden-omitted.json`); `48` chart rows; `19` rows with the word `Active`; `29` rows with the word `Hidden`; `15` active rows reachable; `4` active-word rows unreachable because they follow hidden `admin`; `33` modules a keeper cannot reach; `23` of them with a reason line; `10` with none.
- **Reachable keeper screens (11, `639c1e37`):**
  - `home` — no module row; shell route (`SHELL_ROUTE_IDS`, `moduleHiderIds.ts:481`); **no active word, missing from chart** (Table 1).
  - `settings` — no module row; shell route (`moduleHiderIds.ts:481`); **no active word, missing from chart** (Table 1).
  - `dashboard` — row `dashboard`, word `Active` (`moduleHiderIds.ts:162`); doors: PrimaryNav/MobileBottomNav, shortcut `d`.
  - `herd` — row `herd`, word `Active` (`moduleHiderIds.ts:163`); doors: PrimaryNav/MobileBottomNav, shortcut `r`.
  - `bench` — row `bench`, word `Active` (`moduleHiderIds.ts:164`); doors: PrimaryNav (xl), dashboard pulse strip (`SpeciesPulseStrip.tsx:161`), shortcut `k`.
  - `breeding` — row `breeding`, word `Active` (`moduleHiderIds.ts:165`); doors: PrimaryNav/MobileBottomNav, dashboard (`SpeciesDashboardScreen.tsx:907`), shortcut `b`.
  - `pedigree` — row `pedigree`, word `Active` (`moduleHiderIds.ts:166`); doors: PrimaryNav/MobileBottomNav, shortcut `p`.
  - `memo` — row `memo`, word `Active` (`moduleHiderIds.ts:167`); doors: PrimaryNav (xl), dashboard (`SpeciesDashboardScreen.tsx:772`), shortcut in nav.
  - `tasks` — row `tasks`, word `Active` (`moduleHiderIds.ts:168`); doors: dashboard (`SpeciesDashboardScreen.tsx:792-795`), home pulse strip (`SpeciesPulseStrip.tsx:126-129`), deep link.
  - `importExport` — row `importExport`, word `Active` (`moduleHiderIds.ts:146`); doors: Settings Quick Launchers (`SettingsOverviewPanel.tsx:304-312`), shortcut `i`, deep link.
  - `development` — row `development`, word `Active` (`moduleHiderIds.ts:158`); door: Settings Tools for troubleshooting `Developer` button (`SettingsOverviewPanel.tsx:353-373`).
- **Hidden rows with a reason line (23, `639c1e37`):**
  - `evans` — reason line: "Hidden until a real Evans XML export proves the import (Bea, 2026-12-21, under Kim's 2026-12-14 rule)" (`adminModuleReference.ts:283-293` hideNote; `MODULE_KEEP_OFF.md:26`; `moduleHiderIds.ts:128-133`).
  - `pedigree-cards` — reason line: "The sales/showcase documents were never proven on a device, and the core promise is the ordinary pedigree" (decision `2026-12-08-pedigree-cards-hidden-standard-pedigree-stays`).
  - `cage-cards` — reason line: "The printed card surface has not been verified against a real thermal printer or sheet cut" (decision `2026-12-08-cage-cards-hidden`).
  - `binder-export` — reason line: "no ruling took it off; it is a scope cut" (`MODULE_KEEP_OFF.md:88`; note: no ruling or date).
  - `ocr-parser` — reason line: "an OCR module hidden for its payload size" (`moduleHiderIds.ts:210`; code comment, not the chart row).
  - `admin` — reason line: "Admin stays a framework module on purpose — it is the dev team's tool and is meant to be hidden out of a release build" (decision `2026-12-07-hide-module-helper-owns-both-halves`; build split in decision `2026-12-13-dev-preview-two-build-split`).
  - `prompts`, `suggestions`, `hider-helper`, `workflows` — reason lines: "Follows Admin: its own status is only half the answer — hiding Admin removes this screen" / "Owned by Admin, so it leaves with it" (`adminModuleReference.ts:141-195`; `MODULE_OWNERS` at `moduleHiderIds.ts:491-494`). Their chart State badge reads `Active`, but a keeper cannot reach them because their owner is hidden.
  - `documentation` — reason line: "The guides are not written yet, so the section ships hidden and no door opens it" (`adminModuleReference.ts:130-140` summary).
  - `growth` — reason line in `MODULE_KEEP_OFF.md:37` (HIDE-GROWTH-1, Kim 2026-12-15).
  - `feed`, `crm`, `judge`, `genetics`, `calendar` — reason lines in `MODULE_KEEP_OFF.md:27-31` (decision `2026-12-14-five-hidden-modules-are-not-a-bundle`).
  - `journal` — reason line in `MODULE_KEEP_OFF.md:34` (Kim 2026-12-12; off by choice for the lean V3 release).
  - `shows`, `e-legs` — reason lines in `MODULE_KEEP_OFF.md:32-33` (Kim 2026-12-13; return with legs and judges).
  - `wool`, `cages` — reason lines in `MODULE_KEEP_OFF.md:35-36` (WOOL-HIDE-1 and HIDE-CAGES-1, Kim 2026-12-15).
  - `qr-codes` — scope line in `adminModuleReference.ts:588-598` hideNote: "qr-codes is not in the V3 tag. Three scope questions wait for Kim when qr-codes is next worked on" (scope line, open questions, not a dated ruling).
- **Hidden rows with no reason line (10, `639c1e37`):** `herdboss`, `report-dto`, `p2p-sync`, `cloud-sync`, `economics`, `reports`, `healthReference`, `binder`, `youth-4h-books`, `youth-ffa-books`. Their chart rows describe only what hiding removes, and no keep-off row, active decision or status comment states why they are hidden. Table 2 lists their hidden-word anchors.
- **Chart-copy observation:** `ModuleReferenceScreen` renders `row.status` in its State badge (`src/components/ModuleReferenceScreen.tsx:140-149`) and groups the four Admin-owned rows under "Travels with Admin", so the chart does explain those `4` rows (`639c1e37`), even though the word on each row stays `Active`. The `2` shell screens have no chart row at all.
- **No source change:** no app code, test, gate, cap, ceiling, prompt, `AGENTS.md`, engine file or deploy file changed. This page is the only file written; `npm run build` was run to measure the build stamp and output.
- **Checks run:** `npm run build` passed on `639c1e37`; `npm run verify:gates` and `npm run verify:landing-tree` run on the docs-only tree before landing (named in the wire entry).
