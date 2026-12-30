SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

**Last-Edited Timestamp:** 2026-12-30

# MODULE-CHART-STORAGE-FORECAST — Storage Forecast row omits the card words and links and says it shows recent growth

**Status:** Open, not fixed.

## PART 1 — FOR HUMANS

Module-chart walk on the admin-on build from `origin/main` `d641b969d`. No app code, test, or gate changed.

**Row tested, in Admin → Hide Module Helper → Module reference:**

> `storage-forecast` — `Hidden by Kim’s rule of 2026-12-27 for a new feature beyond a small quality-of-life item. No route: while hidden the Settings Storage section omits the card and the card module is stubbed out of the keeper build. Nothing is deleted automatically, and stored sample history stays in localStorage untouched.`

`storage-forecast` ships hidden by default, so the walk used the all-modules audit build with dev preview on (`GITHUB_REPOSITORY=AskKim/A3-5 DEV_PAGES_REPO=AskKim/A3-5 npm run build:audit`), like the earlier rows, then switched it with **Test Show** and **Test Hide** in Admin → Hide Module Helper → `The switch`.

**Result: FAIL.** The row gets the hidden rule, the no-route fact, the Settings Storage section omission, the keeper stub, the no-auto-delete promise and the untouched stored history right. It says the card shows "recent growth", but the card shows no growth rate or bytes per day. It also omits the card's own words and controls: `Storage Forecast`, the quota usage bar, the used/free line, `Not enough growth history yet.`, the fill-up sentence, `TOP SPACE CONTRIBUTORS`, the contributor rows and estimate note, the `Backup Copies` button, the `Photo Management` link and the `Nothing is deleted automatically...` footer.

- **The card leaves and returns as claimed.** Hidden, the Device Storage, Photos & Memory section keeps its quota meter (`Space this site uses in this browser`, `Standard`) and no `Storage Forecast` card appears at 1280 × 900 or 390 × 844. Active, the card appears at both widths, between the quota meter and `Image Optimization Profile`. Its progress bar has accessible name `Storage forecast quota usage`.
- **The card words are not named.** With the sample herd the active card reads `Storage Forecast`, `9.26 MB used · 10240.00 MB free`, the forecast status sentence, `TOP SPACE CONTRIBUTORS`, `Records & other site data (327 records)` with `9.25 MB`, `Photos · Rabbit (1)` with `313 B`, `Record bytes are estimated as total site usage minus stored photos.`, `Backup Copies`, `Photo Management`, and `Nothing is deleted automatically. Use these links to trim photos or make a backup yourself.` The row names none of these words or controls.
- **No recent-growth value is shown.** With seeded history the status says `At the recent growth rate, this browser fills up around September 10, 2044 (about 6464 days).` With no history it says `Not enough growth history yet.` The card shows used and free space plus that status sentence only; it does not show a growth amount, rate or bytes per day.
- **The trim controls are generic in the row.** `Backup Copies` is a button that opens `/import-export/`; `Photo Management` is a link with `href="/development/#maintenance-repair"`. The row says only "safe trim links".
- **The stored history stays untouched.** The history key is `pedigree.storageForecast.samples.v1`. With two seeded readings the hidden Settings page left the stored string exactly as seeded. After **Test Show** mounted the card, a new current reading was appended; after **Test Hide** the stored readings stayed exactly as left.
- **Other surfaces do not change.** Home, the hub, hub quick-action `Customize` slots, Quick-Jump Finder (`forecast` gives `No matches for 'forecast'`; `storage` gives only `Settings`), Shortcuts Help, the Herd toolbar and list, the animal page, Bench and the phone More sheet have no Storage Forecast words in either state. `/storage-forecast/` shows `This page is not here` in both states.

**What goes:** the whole `Storage Forecast` card from Device Storage, Photos & Memory, with the `Storage forecast quota usage` progress bar, used/free line, forecast status, `TOP SPACE CONTRIBUTORS` list, estimate note, `Backup Copies` button, `Photo Management` link and no-auto-delete footer.

**What stays:** the Settings quota meter and every other Settings section; all other checked screens and controls; stored history in `pedigree.storageForecast.samples.v1`; and nothing is deleted.

**Row words can fix this:** the app's hiding behaves as the row says, apart from the "recent growth" claim. The row needs to name the card words and controls, say the card shows used/free space with a status sentence and no growth-rate value, and keep the no-route, stub, no-delete and stored-history facts. No app code change is needed.

**Switch back on:** `storage-forecast` was shown with **Test Show** and returned with **Test Hide** to its default hidden state. The override key ended `null` (removed), with no sandbox banner.

## PART 2 — FOR AI / DEVELOPERS

**Build stamp:** admin-on all-modules audit build (`GITHUB_REPOSITORY=AskKim/A3-5 DEV_PAGES_REPO=AskKim/A3-5 npm run build:audit`) from the branch tree at `d641b969d`. `dist/build.json`: entry `assets/index-BxnSeq6D.js`, `appVersion` `0.1.0-alpha.4`, `builtAt` `2026-12-30T17:27:44.651Z`, `commit` `d641b969`, `dev` false. `dist/hidden-omitted.json`: `omitted` `[]`, `auditBuild` true, `devPreview` true, `stubs` `[]`.

**Mode:** headless Chromium (Playwright) against the local preview on `http://127.0.0.1:3023/`; sample herd onboarding completed (`293 rabbits, 3 breedings, 7 tasks, 1 photo, 13 cages, 8 care logs, 2 shows`); desktop 1280 × 900 and phone 390 × 844. Browser-local overrides used `pedigree.dev.moduleStatusOverrides.v1`: active run `{"storage-forecast":"active"}`; hidden run `null`; final state `null` (key removed). The switches used **Test Show** / **Test Hide** on Admin → Hide Module Helper → `The switch`. Two seeded historical samples were written to `pedigree.storageForecast.samples.v1` to test the fill-up status and hidden-page preservation; the scratch browser profile was removed after the walk.

**Source note:** the card is mounted inside `StorageMemorySection` behind `isModulePanelOn('storage-forecast')` (`src/components/settings-sync/StorageMemorySection.tsx:128-136`); the card words and links are in `src/components/settings-sync/StorageForecastCard.tsx:98-265`; the pure label and ranking logic is in `src/domain/storageForecast.ts`; the keeper stub is `storage-forecast` in `src/app/moduleHiderIds.ts:298-303`, covered by `src/app/__tests__/hiddenOmissionPlan.test.ts:218-220` (`StorageForecastCard`) and `src/components/__tests__/StorageForecastCard.render.test.tsx`. The card reads and writes the 30-entry history at `pedigree.storageForecast.samples.v1`, capped to one reading per UTC day, and never deletes records.

### Numbered walk results

| # | Module | Place checked | Width | Exact words with `storage-forecast` active | Exact words after hiding `storage-forecast` | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `storage-forecast` | Admin → Hide Module Helper → `The switch` | 1280 × 900 and 390 × 844 | **Test Show** → active override `{"storage-forecast":"active"}`; hidden row shows `Test Show` before the click. | **Test Hide** → override key removed (`null`); row shows `Test Show` again; no banner. | PASS — switch state; overrides restored. |
| 2 | `storage-forecast` | Home, hub quick actions and `Customize`, Quick-Jump Finder, Shortcuts Help, Herd toolbar/list, animal page, Bench, phone More sheet, `/storage-forecast/` | 1280 × 900 and 390 × 844 | No `Storage Forecast` or `forecast` words on Home, hub, Herd, animal page or Bench; hub slots stay `Bench`, `Herd`, `Breeding`, `Tasks`, with Slot 1–4 lists `Bench`, `Herd`, `Breeding`, `Pedigree`, `Tasks`, `Memo`; Quick-Jump `forecast` `0 matches`, `storage` `1 match` (`Settings`); Shortcuts Help has no forecast words; phone More sheet lists `Find (quick jump search) All Species Tasks Bench Memo Import Settings Customize bar Reset to default`; `/storage-forecast/` shows `This page is not here`. | Same results; no forecast words; no route. | PASS — other surfaces and no-route fact unchanged. |
| 3 | `storage-forecast` | Settings → Device Storage, Photos & Memory | 1280 × 900 and 390 × 844 | Card present between quota meter and `Image Optimization Profile`: `Storage Forecast`; `9.26 MB used · 10240.00 MB free`; progress bar accessible name `Storage forecast quota usage`; `Not enough growth history yet.`; `TOP SPACE CONTRIBUTORS`; `Records & other site data (327 records)` `9.25 MB`; `Photos · Rabbit (1)` `313 B`; `Record bytes are estimated as total site usage minus stored photos.`; `Backup Copies`; `Photo Management`; `Nothing is deleted automatically. Use these links to trim photos or make a backup yourself.` | Card absent at both widths; section keeps `Space this site uses in this browser` and `Standard`; no `Storage Forecast`, progress bar, contributor list, `Backup Copies`, `Photo Management` or auto-delete footer. | **FAIL** — card leaves, but the row names none of these card words or controls (`StorageMemorySection.tsx:128-136`; `StorageForecastCard.tsx:98-265`). |
| 4 | `storage-forecast` | Settings card with seeded history and with cleared history | 1280 × 900 | Seeded readings show `At the recent growth rate, this browser fills up around September 10, 2044 (about 6464 days).`; cleared history shows `Not enough growth history yet.` and stores one current reading. Card shows used/free and a status sentence only; no growth rate, bytes-per-day or growth amount is shown. | Hidden page leaves the stored history string unchanged; no status sentence or card. | **FAIL** — row says the card shows `recent growth`, but no growth-rate value is displayed and the two status sentences are not named (`storageForecast.ts:160-232`). |
| 5 | `storage-forecast` | Card links and click behavior | 1280 × 900 | `Backup Copies` is a button; clicking it opens `/import-export/`; `Photo Management` is a link with `href="/development/#maintenance-repair"`. | Both controls absent with the card. | PASS — controls are links to safe destinations; **FAIL** — row says only `safe trim links` and does not name them (`StorageForecastCard.tsx:222-255`). |
| 6 | `storage-forecast` | Stored history key while hidden and after shown | 1280 × 900 and 390 × 844 | `pedigree.storageForecast.samples.v1` holds the saved reading(s); mounting the card appends or replaces today's reading; nothing is deleted. | Hidden Settings page leaves the key exactly as seeded; hiding after active leaves the active value unchanged; no auto-deletion. | PASS — stored history and no-delete facts hold. |

### Why the `storage-forecast` row fails

The row says the module is hidden by Kim's rule, has no route, omits the Settings Storage card with the module stubbed out of the keeper build, deletes nothing automatically, and leaves stored history untouched. Those facts hold. The row is wrong to say the card shows `recent growth` because it shows used/free space and a status sentence only, with no growth-rate value. It also does not name the card's own words: `Storage Forecast`, the quota usage bar, the used/free line, `Not enough growth history yet.`, the fill-up sentence, `TOP SPACE CONTRIBUTORS`, the contributor rows and estimate note, `Backup Copies`, `Photo Management`, and the no-auto-delete footer. No app code change is needed: the row can name these losses and correct the growth wording.
