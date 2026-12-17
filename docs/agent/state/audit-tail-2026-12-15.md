SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Audit tail: C3, C9, C14, C20 and C21 measured on fresh main

**Last-Edited Timestamp:** 2026-12-15
**Author:** Casey
**Branch:** `fix/audit-tail-2026-12-15`
**Base:** `origin/main` at `dab4ad789bf431bb0b38ce42382a23b657e66695`, fetched fresh on 2026-12-15;
the branch then merged `origin/main` at `3c367f33b29d1ff6ead607cb773aaa1892fbf99b` (documentation only)
before landing.

## PART 1 — FOR HUMANS

The five remaining audit-sweep rows were treated as claims and measured in the built keeper app
from fresh `origin/main` `dab4ad789`, at **390 × 844** and **1280 × 900**, in the local preview
workspace `Audit Tail Walk` (species Rabbit only; sample herd accepted: 293 sample animals and
327 records; 11 active and 282 archived). No app code was changed: none of the five was a real
defect on a visible shipping screen that a keeper can reach. No navigation entry was added or
moved, and no ceiling, budget, gate or deploy file was touched.

| Row | Claim on the sweep | Verdict | Module / screen | Measured evidence |
| --- | --- | --- | --- | --- |
| C3 | `Juniors (0)` drops to a second line by itself | **Already fixed** on main by `adc939376`; no code change | `herd`, active and visible; Herd | No chip row and no `Juniors (0)` chip button exists. Age is `<select id="herd-age-select">` with `Adults (7)`, `Juniors (4)`, `Kits (0)` (`HerdScreen.tsx:1368`). At 390: status select x13 y195 w146 h44; sex x163 y195 w109 h44; age x13 y241 w115 h44; `Sample rabbits` button x132 y247 w95 h32 beside the age select on the same row. At 1280: status x29 y280 w112 h44; sex x145 y280 w87 h44; age x236 y280 w91 h44; `Sample rabbits` x331 y280 w95, all controls on one row at y280. |
| C9 | The wool panel asks for IAGARB scores on a New Zealand Red | **Not reachable by a keeper** — `wool` ships hidden; no code change | `wool`, hidden; animal profile (`herd` child) | Profile `Copper Creek Firestorm` (Buck · New Zealand Red · NZR-201) at 390 and 1280 showed 0 `[data-module-owner="wool"]` nodes, no `Wool / Fiber Harvests & IAGARB Scoring`, no `IAGARB` and no word `wool`; headings were `Herd` and `Copper Creek Firestorm` (name y187 at 390, y261 at 1280). Code: `AnimalProfileView.tsx:1376` wraps `WoolHarvestPanel` in `<ModuleOwned moduleId="wool" label="Wool & Fiber harvests">`; `ModuleOwned.tsx` returns null when hidden; `moduleHiderIds.ts:212` has `wool: 'hidden'` and `:475-479` stubs `WoolHarvestPanel` from the keeper build. The latent lack of a breed gate remains inside the hidden module only. |
| C14 | `Developer` under Quick Launchers does nothing | **Working as intended** — dev-only Development console; no code change | `development`, active; Settings Quick Launcher opens Development screen | `Developer` button visible at x235 y412 w110 h40 (390) and x251 y327 w110 h40 (1280), title `Open Development Developer & Diagnostic Console`. One press opened the Development screen: heading `Development`, body `Developer & Troubleshooting Console`, `Back to Settings`, `Open All Sections`, plus headings `Development`, `Device Tier & Memory Hierarchy Guidelines (Tiers 1–5)`, `Storage Protection & Quota Pre-Flight`, `OPFS Namespace & Canary Inspector`, `Database Collection Footprint & Rolling Mirrors`. URL stayed `/settings/` while the SPA content changed (development is not a deep-link path). Code: `SettingsOverviewPanel.tsx:225-235` (`onClick={onOpenDevelopment}` at `:228`), wired at `settingsScreenStoreProps.ts:121`, `SettingsRouteView.tsx:40` (`context.navigate('development')`), `moduleHiderIds.ts:172` `development: 'active'`. |
| C20 | Body condition offers `1`–`5` and `Custom (e.g. 1–9)` under them: two scales in one control | **Already fixed** on main by `a625acb27` and `09ee0df91`; no code change | `bench`, active and visible; Bench | `BENCH_BCS_PRESETS` is `[1,2,3,4,5,6,7,8,9]` (`src/domain/bench.ts:45`); label reads `1–9 scale: 1 = thin, 5 = ideal, 9 = obese` (`BenchScreen.tsx:1039`); preset group `aria-label="BCS quick presets"` (`:1042`) has nine buttons `1`..`9`; custom label reads `Custom (1–9):` (`:1071`). At 1280: scale line x660 y735 w543; group x660 y762 w543 h48; all nine buttons one row at y762 x660..1148; custom label x660 y831; input x738 y822 w112 h36. At 390: scale line x47 y1180; group x47 y1207 w286 h102 (two rows: `1`–`5` y1207, `6`–`9` y1261); custom label x47 y1330; input x125 y1321. Pressing preset `7` set `aria-pressed="true"` on `7` only and left the 1–9 scale line unchanged. Old untagged scores show their own `/5` scale (`09ee0df91`). |
| C21 | Bench, Growth, Memo and Import / Export are not in the top bar | **Already fixed** for Bench and Memo on main (`c29e01f9a`, `552e2bc1d`); Growth hidden; Import / Export deliberately left with its existing doors; no nav change here | shell (`PrimaryNav` / `MobileBottomNav`); `bench`, `memo`, `importExport` active; `growth`, `reports` hidden | At 1280: PrimaryNav visible y13 h30 from x388: `All Species` x388, `Dashboard` x481, `Herd` x575, `Bench` x628, `Breeding` x692, `Pedigree` x773, `Memo` x855. `Growth` is absent because `moduleHiderIds.ts:182` has `growth: 'hidden'`; `Reports` is hidden (`:187`); `Import / Export` is not in the nav. Pressing `Memo` opened `/memo/` with heading `Rabbit Memo Pad`. At 390: PrimaryNav `display:none`; MobileBottomNav visible y788 h56 with `All Species` x0, `Dashboard` x76, `Herd` x152, `Breeding` x228, `Pedigree` x304 (no Bench/Memo/Growth/Import Export). `Import / Export & Backup` in Settings Quick Launchers sits at x33 y412 w194 h40 (390) and x49 y327 w194 h40 (1280); pressing it opened `/import-export/` with heading `Import / Export Hub` (All Species also keeps its existing named door). Code: `PrimaryNav.tsx:21,23,25` lists Bench, Growth and Memo with `hidden xl:inline-block` at `:48-49`. |

### What was walked and where the pictures are

Screenshots are under `docs/agent/state/audit-tail-2026-12-15/`:

- C3 Herd filters: `c3-herd-filters-390.png`, `c3-herd-filters-1280.png`
- C9 animal profile: `c9-animal-profile-390.png`, `c9-animal-profile-1280.png`
- C14 Settings launchers and Development after click: `c14-settings-launchers-390.png`,
  `c14-settings-launchers-1280.png`, `c14-development-after-click-390.png`,
  `c14-development-after-click-1280.png`
- C20 Bench body condition: `c20-bench-bcs-390.png`, `c20-bench-bcs-1280.png`
- C21 top bar: `c21-top-bar-390.png`, `c21-top-bar-1280.png`

![Herd filters at 390: compact status, sex and age selects, with Sample rabbits beside the age select](./audit-tail-2026-12-15/c3-herd-filters-390.png)

![Herd filters at 1280: all filter controls on one row](./audit-tail-2026-12-15/c3-herd-filters-1280.png)

![Animal profile at 390: no wool panel on the New Zealand Red](./audit-tail-2026-12-15/c9-animal-profile-390.png)

![Settings Quick Launchers at 390: Import / Export & Backup, Developer and About](./audit-tail-2026-12-15/c14-settings-launchers-390.png)

![Development after one press at 390: the Development console is open](./audit-tail-2026-12-15/c14-development-after-click-390.png)

![Bench body condition at 390: one 1–9 scale with nine presets](./audit-tail-2026-12-15/c20-bench-bcs-390.png)

![Bench body condition at 1280: nine presets on one row, preset 7 pressed](./audit-tail-2026-12-15/c20-bench-bcs-1280.png)

![Top bar at 1280: All Species, Dashboard, Herd, Bench, Breeding, Pedigree, Memo](./audit-tail-2026-12-15/c21-top-bar-1280.png)

![Phone bar at 390: unchanged five-button bottom navigation](./audit-tail-2026-12-15/c21-top-bar-390.png)

## PART 2 — FOR AI / DEVELOPERS

### Files changed in this landing

Documentation only; no app source, test, budget, ceiling, gate or deploy file changed:

- `AskKim/buffy` `audits/AUDIT_SWEEP_2026-12-14.md` — C3, C9, C14, C20 and C21 rows updated with the measured
  verdicts and code lines, plus their five PART 1 bullets and the still-open summary.
- `docs/agent/state/audit-tail-2026-12-15.md` — this record.
- `docs/README.md` and `docs/agent/README.md` — index rows for this state page.

### Why nothing was fixed, and what stays latent

- **C3** is already fixed on main by `adc939376` (compact status/sex/age selects replace the chip
  row; `HerdScreen.tsx:1340,1355,1368`). The old proof line cited `HerdScreen.tsx:1219`, which is
  no longer the chip row.
- **C9** is behind the hidden `wool` module (`moduleHiderIds.ts:212`), with the component stubbed
  (`:475-479`) and wrapped by `ModuleOwned` (`AnimalProfileView.tsx:1376`). The row's cited
  `AnimalProfileView.tsx:1291` is stale. If wool is ever unhidden, the missing breed/species gate
  should be addressed then; it is not reachable in the keeper build now.
- **C14** is a dev-only screen (`development: 'active'`, `moduleHiderIds.ts:172`). The button works:
  `onOpenDevelopment` is bound and navigates to `development`; the URL staying `/settings/` is
  expected because `development` is not one of the `DEEP_LINKABLE_ROUTE_NAMES`.
- **C20** is already fixed on main by `a625acb27` (single 1–9 scale on Bench and animal record) and
  `09ee0df91` (old untagged scores labelled on their own `/5` scale). The old lines
  `BenchScreen.tsx:986`, `:1013-1031` and `bench.ts:40` are stale.
- **C21** is already fixed on main by `c29e01f9a` and `552e2bc1d` for the links the owner approved;
  Import / Export was deliberately left with its existing Settings quick launcher and All Species
  door because a fourth link did not fit at 1024 px. `Growth` is omitted at every width because
  `growth` is hidden (`moduleHiderIds.ts:182`). No navigation entry was added or moved in this job.

### Browser and checks

- Built keeper app from fresh `origin/main` `dab4ad789` (`npm run build`, exit 0), served on the chat
  preview host; walked at 390 × 844 and 1280 × 900 in one preview workspace with the Rabbit sample
  herd accepted.
- No red-first test was needed because no code was fixed. No app test was added or changed.
- `npm run build` — exit 0; keeper entry `dist/assets/index-CAZBN0dw.js` is **379,522 B** on the
  merged tree (same size as fresh main's `index-DVlyMpdX.js`).
- `npm run audit:docs -- --check` — OK, 3,962 files scanned, 69 README(s), 0 finding(s), exit 0.
- `npm run verify:gates` — PASS, exit 0.
- `npm run verify:chunks` — PASS, 108 chunks, 629 static edges, 0 cycles, largest code chunk
  371 KiB (`index-CAZBN0dw.js`), precache 129 entries / 4389 KiB, boot 25 chunks / 1212 KiB,
  exit 0.
- `npm run verify:bundle-budget` — PASS in both directions (dev preview base `/A3-5/` and keeper
  base `/`), exit 0.
- **Room:** keeper entry 379,522 B against the unchanged 380,928 B ceiling — **1,406 B room**,
  unchanged from fresh main because this landing changes documentation only.
