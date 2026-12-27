SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Shape 46 — airplane mode in the middle of nine saves: no action loses typed data and every save succeeds

## PART 1 — FOR HUMANS

Shape 46 walked nine keeper saves while airplane mode cut the network in the middle. No action lost typed data, every save succeeded, and every record stayed after a reload.

## PART 2 — FOR AI / DEVELOPERS

**Date:** 2026-12-27
**Repo:** `AskKim/A3-5`, base `origin/main` `46ff0a652`
**Build walked:** production keeper build, entry `assets/index-CVsEnHKD.js`, `appVersion` `0.1.0-alpha.4`, `builtAt` `2026-12-27T00:32:22.506Z`, `commit` `46ff0a65`, `dev: false`, base `/`, 121 precache entries.
**Device and screen:** Cloud preview browser, viewport 390 × 844, fresh profile, sample Rabbit workspace, one tab, same-origin static server on port 3006, service worker active and controlling.
**Switch and network:** Manual Offline Mode OFF (`localStorage["pedigree_manual_offline_v1"]` is null). Each action started online from a working screen. At the save, the network was cut with CDP `Network.emulateNetworkConditions` offline and `navigator.onLine` forced false with an `offline` event fired. A test fetch under the same cut failed with `TypeError: Failed to fetch`. No save showed a failure message, no save left typed text in a dialog without a record, and every record below was read again after a reload with the network restored.

A first pass with only the network sockets blocked (and `navigator.onLine` left true) gave the same results with the normal online wording. The rows below are from the airplane-mode pass, where the app knew the device was offline.

## Results, one row per action

| # | Action and what was typed | Exactly what the app said | Stayed after reload? |
| --- | --- | --- | --- |
| 1 | Add animal, name `Air Add 46` | `Air Add 46 (No ID) saved on this device only. Not sent.` | Yes. Herd row: `Air Add 46 Doe · Active Unweighed COI 0.0% · 0/14`. |
| 2 | Edit animal name, `Copper Creek Blaze` → `Air Edit 46 Blaze` | `Air Edit 46 Blaze (NZR-302) saved on this device only. Not sent.` | Yes. Herd row: `Air Edit 46 Blaze NZR-302 Sample Buck · New Zealand — Broken Red · Junior 6 lb 6 oz COI 12.5% · 14/14`. |
| 3 | Add photo `air46.png` to `Air Add 46` | `Added 1 photo to Air Add 46 on this device only. Not sent.` | Yes. `Animal Photos (0)` → `Animal Photos (1)`; after reload still `Animal Photos (1)`. |
| 4 | Save a Journal Note in Memo Pad, appended `Air Memo 46 journal note` | No failure toast. The `Save Memo` button changed to `Saved`; page text `Saved automatically on this device.` and `Last saved Dec 26, 2026`. | Yes. Note was still in the Memo Pad textarea after reload. |
| 5 | Log a Breeding, `Copper Creek Crimson Clover × Cut Edit 46 Firestorm`, notes `Air Breeding 46 note` | `Saved Copper Creek Crimson Clover × Cut Edit 46 Firestorm and scheduled 6 tasks on this device only. Not sent.` An existing unrelated banner also showed `1 kit is not accounted for. What happened to the missing kit? Record the death, record the foster-out, or set Weaned to 0 if still nursing.` | Yes. Ledger `(4)` → `(5)`; `Air Breeding 46 note` was still on the ledger row after reload. |
| 6 | Add Task, title `Air Task 46 water check` | `Task Air Task 46 water check saved. Next due 2026-12-26. Saved on this device only. Not sent.` | Yes. `18 open · 2 done` → `19 open · 2 done`; task was still listed after reload. |
| 7 | Save Bench weight `10#9` and mark Nail Trim / Grooming Done for `Air Add 46` | `Saved Air Add 46 on this device only. Not sent.` Saved fields line: `Weight · Nail Trim`. | Yes. After reload: `Current: 10 lb 9 oz`, `Last: Dec 26, 2026`. |
| 8 | Change farm name in Settings, `Cut Farm 46` → `Air Farm 46`, save on blur | `Preferences saved successfully on this device only. Not sent.` | Yes. Settings input value was `Air Farm 46` after reload. |
| 9 | Export the herd CSV with `Herd (.CSV)` | `Saved air-farm-46-export-2026-12-26.csv to your browser's Downloads folder — 295 animal row(s) as a spreadsheet. A CSV opens in any spreadsheet app but cannot restore the workspace; keep a .JSON or .ZIP backup for that.` The download event fired with filename `air-farm-46-export-2026-12-26.csv`. | No record is created by an export; the workspace was unchanged after reload (`Air Add 46` still present, Active `(13)`). |

## Defects

None. No action lost what was typed, no record vanished, and no save failed. Every save is local on the device, so cutting the network did not stop it; the app said so in plain words for actions 1, 2, 3, 5, 6, 7 and 8. Memo Pad showed `Saved` for its autosave (action 4). The CSV export (action 9) kept its own longer message and did not add the offline suffix, but it still downloaded the file and reported it saved.

The only extra warning seen, in action 5, was the existing breeding ledger banner about an unrelated sample litter with one kit unaccounted for; it did not come from the save and the new breeding record still saved and stayed.

## Checks

`npm run verify:gates`, `npm run verify:live-docs`, `npm run verify:landing-tree` and `git diff --check` PASS. No app code, copy, gate, ceiling, budget, dependency, deploy file, prompt or protected file changed.
