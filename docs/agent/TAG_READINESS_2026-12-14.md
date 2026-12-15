SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Tag readiness — one honest page on what the tag rests on

**Tip read:** `origin/main` at `6a825bf74f6c47e9ae2a8a98a7329aef229e0eda`, fetched fresh on 2026-12-15
(`git fetch origin main`, then `git rev-parse origin/main`).
**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

This page reports. It does not fix anything, it opens no work order, and it adds no decision row. It
puts four things side by side: what is proven and by what, what is still open, what is not proven,
and what only Kim can decide.

The bar is [`V3_TAG.md`](./V3_TAG.md): CSV import works, and records read back out of the month grid
on the Breeding page. The Evans and Everbreed importers are not in this tag, and nothing on this page
counts them.

How to read a proof: a **walk step** is a path a person pressed through in a built app at 390 px wide
and at 1280 px wide. A **merge sha** is a commit on `main`, checked here by ancestry, not by reading a
page that says it landed. A **measured number** carries the command that printed it.

### 1. What is proven, and by what

| # | The claim | The proof |
| --- | --- | --- |
| 1 | The CSV import lands the animals, the parent links, the weights and the pens. | Tag walk step 2, PASS at 390×844 and 1280×900 on `84e9bb3a6`: toast `…import complete: 5 new animals (6 parent links), 5 weights saved on the animals, 0 breedings, 0 care journal entries.`, hub `6 animals · 0 breedings`, herd `Active (6)`, `Bucks (2)`, `Does (4)`, `Viewing 1–6 of 6`. Release walk step 2 repeats it, PASS at both widths on `e09c6fa82`. |
| 2 | A messy keeper spreadsheet no longer breaks the import. | Seventeen file shapes were put through both readers; IMP-621 (a quote inside a note swallowed the file) is fixed, and IMP-622–625 are fixed, each with its check ([`findings/CSV_IMPORT_EDGE_CASES.md`](./findings/CSV_IMPORT_EDGE_CASES.md)). The two refusal and success messages (IMP-619, IMP-620) are fixed with them. |
| 3 | The receipt after an import tells the truth, and says nothing new on a second import. | F10-7, landed at `e09c6fa82` (ancestor of the tip). The toast counts what the herd gained; the hub line reads `Import worked: 5 animals and 5 weights added…`. The counting now sits in `src/domain/syncAndExports.ts` with 7 new tests ([`state/entry-chunk-room-2026-12-14.md`](./state/entry-chunk-room-2026-12-14.md)). |
| 4 | CSV out writes a real file. | 2026-12-13 keeper walk: `Herd Records Spreadsheet (.CSV)` downloaded `willow-bend-rabbitry-export-2026-12-13.csv` ([`reports/WALK_FINDINGS.md`](./reports/WALK_FINDINGS.md)). The button is on the tip at `src/components/hub/HubBackupPanel.tsx:354`. No 2026-12-14 walk pressed it. |
| 5 | A breeding reads back out of the month grid. | Tag walk step 3, PASS at both widths: `Logged Juniper × Maple and cascaded 6 chores.`; December `Bred: 1` with the pill `Bred` on the 14th; **Next month** → January 2027, `Due: 1`, `aria-label` `Thu, 14 January 2027, 1 event`. Release walk step 3 repeats it, PASS at both widths. |
| 6 | A deleted animal comes back whole. | Release walk step 4, PASS at both widths: `Cedar is gone for good…`, counts `Active (5)` / `Archived (1)`, then `Restored 1 animal back to Active herd.` and `Active (6)`. |
| 7 | A backup goes out and comes back into an empty workspace. | Release walk step 5, PASS at both widths: `Saved pedigree-archive-2026-12-14-221840.zip (6 animals · 0 photo files · 4.7 KB).`; a second, empty workspace read `Animals 6 (6 active / 0 arch)` and then `Restored archive "backup-export.zip".` |
| 8 | A keeper is not silently overwritten when the main database is gone. | Browser run from base `7e8735e6a`: database deleted, marker and vault kept, the dialog read `(5 prior records)`, and `Restore Latest OPFS Backup (5 animals)` brought all five back with names and ear tags — `Restored 5 animals & 0 photos from OPFS Vault.` ([`findings/STORAGE_CLEARED_DIALOG.md`](./findings/STORAGE_CLEARED_DIALOG.md)). |
| 9 | Two tabs no longer lose the same animal in silence. | A second save on a field typed in both tabs writes nothing and says so; the whole-record one-click save is compared too (`993e02db6`, ancestor of the tip, +146 B in the entry chunk). The proof is Node tests, not two real windows ([`findings/TWO_TABS.md`](./findings/TWO_TABS.md)). |
| 10 | The whole release walk passes. | Seven keeper paths, PASS at 390×844 and 1280×900 on `e09c6fa82` ([`RELEASE_WALK_2026-12-14.md`](./RELEASE_WALK_2026-12-14.md)). |
| 11 | The keeper build is inside every size ceiling at this tip. | `npm ci`, `npm run build`, `npm run verify:chunks` at `6a825bf74`: entry chunk `index-NqNb761E.js` 380,920 B = 371.99 KiB against 372 KiB (380,928 B) — **8 bytes left**; boot 26 chunks / 1,195 KiB against 29 / 1,213; precache 130 entries / 4,391 KiB against 132 / 4,488; 110 chunks against 112; 631 static edges against 641. `verify:chunks` PASS. |

### 2. What is open

The sweep at [`AUDIT_SWEEP_2026-12-14.md`](./AUDIT_SWEEP_2026-12-14.md) judged every open row on
`1762f1b55`. Five of its rows have closed since, so they are listed once here and then left out.

**Closed since the sweep, checked on the tip:**

- **F10-6, the four print doors** — fixed by `27a21fc59` (ancestor). The doors now read
  `Share Web Page`, `Save Web Page`, `Save PDF` and `Print`
  (`src/components/print-preview/PreviewToolbar.tsx:168,192,212`).
- **C2, the herd chip row** — fixed by the one word `Filter:` (`src/components/HerdScreen.tsx:1200`).
  No count changed.
- **The two-tab whole-record save** — closed at the store's save path (`993e02db6`).
- **The restore prompt's stale count** — the owner row was deleted from
  `src/domain/humanAttentionRegister.ts`, and the count now comes only from a real backup
  (`src/components/WipedStorageRecoveryModal.tsx:106`).
- **The Archived list that spoke as an empty herd** — fixed in `src/components/herd/HerdListCard.tsx`,
  which now reads the chosen status.

**Still open, one line each.** "Cost" is what a keeper loses or must guess. "Blocks?" is this page's
judgement of the two must-works in `V3_TAG.md`, with the reason.

| Row | What it is | The cost to a keeper | Blocks the tag? |
| --- | --- | --- | --- |
| C1 | The first herd row starts about 770 px down at phone width. | The herd they just built is not on a 844 px screen. | No — scrolling reaches it, and no must-work depends on it. |
| C3 | `Juniors (0)` wraps to a line of its own. | The last chip reads as if it belongs to something else. | No — a shape, not a wrong word or a wrong number. |
| C4 | `Add Rabbit` and `Register First Rabbit` sit together and open the same form. | One wasted press on the first day. | No — both doors work. |
| C5 | `Register First Rabbit` on the dashboard goes to the herd and stops. | The very first action takes two presses and one guess. | No — the second button is on the screen it opens. |
| C8 | An animal's own facts start about 430 px down; weight and inbreeding are cut by the bottom bar. | The two numbers a keeper opens the page for are below the fold. | No — they are one scroll away and correct. |
| C9 | The wool panel asks for fleece weights and IAGARB scores on a New Zealand Red. | A keeper answers questions about a breed they do not keep. | No — it asks, it does not refuse. |
| C10 | `Earned Official Show Leg (+1 leg)` sits in the care form with nothing saying it saves with the entry. | One guess while logging a weight. | No — the entry saves either way. |
| C11 | The pedigree tree opens auto-fitted, so at 390 it is too small to read, and it sits below the banner, the picker, the inbreeding line, six chips and two buttons. | The keeper must zoom before reading one box, on the screen that exists to show ancestry. | No — a reading cost, and no must-work uses the tree. |
| C13 | The backup banner sends a keeper to Settings for a `.ZIP` button that lives in the Import / Export hub. | One search in the wrong room, at the moment they try to protect new records. | No — but see the first of the two biggest below. |
| C14 | `Developer` under Quick Launchers is wired but nobody has pressed it since the wiring; the last walk saw nothing happen. | If it is still dead, one dead button in Settings. | No — nothing a keeper needs is behind it. |
| C15 | `Select Livestock Herd` stacks over the setup card. | Two titles for one screen on day one. | No — both are readable. |
| C17 | A marketing line, the pre-alpha note and a stats strip all come before `Your Livestock`. | The thing they came to do is below the fold on the home screen. | No — the herd is one scroll or one tab away. |
| C18 | A six-line backups paragraph sits above a one-line memo. | Reading time on every memo visit. | No — words only. |
| C19 | `Multi-Weighed`, `Active Juniors`, `Largest Litter Cohort` carry no explanation. | Three buttons a keeper learns by pressing. | No — each one works. |
| C20 | Body condition offers `1`–`5` and, under them, `Custom (e.g. 1–9)`. | Two scales in one control, one wasted tap. | No — the saved value is right either way. |
| C21 | Bench, Growth, Memo and Import / Export are not in the top bar. | A desktop keeper finds them only by remembering a card. | No — the cards are reachable from the hub. |
| Money | The acquisition cost saves and appears on no screen, because economics is off. | A keeper types a figure and never sees it again. | No — it is a silent extra, not a lost record; the wording is Kim's. |
| Four fields | Owner name, cull kind, for-sale state and cost save and are read back by no screen a keeper can reach. | The same silence on four fields. | No — each needs a yes or a no from Kim, not code. |
| Six generations | A blank write-in sheet prints at 49% portrait and 37% landscape at six generations. | Small, faint writing on paper. | No — the sheet prints. |
| Three screens | `decision-three-open-screens-without-a-page` still sits in the register, but its work landed (`05e4a3b15`, `cc1c9ad12`, both ancestors). | Nothing: the row shows finished work as open. | No — it is a record error, not an app fault. |
| Restore refusal | A refused backup file still names no reason ([`findings/RESTORE_ONTO_A_WORKSPACE.md`](./findings/RESTORE_ONTO_A_WORKSPACE.md)). | The keeper cannot tell a wrong file from a damaged one, and may start over. | No — but see the two biggest below. |
| Breed spelling | `New Zealand` and `New Zealand Red` are still two breeds; Option A, B or C is Kim's. | Two spellings of one breed in one herd. | No — the default is fixed (F10-4), and a save folds the herd's spelling. |
| Memory reductions | The reductions in [`findings/MEMORY_MAP.md`](./findings/MEMORY_MAP.md) are recommendations, not orders. | Nothing today; the heap readings are desktop readings. | No — they are proposals. |
| Durability limit | One path stops and says so when an image cannot be read (stated limit, not a defect). | A photo is refused, with a sentence. | No — it is a stated limit. |
| Store limit | The 23,501-row / 9.0 s / 392 MB reading is desktop only. | Nothing on a phone is promised by it. | No — a limit on a claim, not a defect. |
| Two-tab leftovers | A care-log entry, a bench entry, an archive/cage write and a parent link still build their row from the tab's own copy, outside the save path. | A stale tab can still revert one field on another tab, with no sentence. | No — rare, one field, and the two must-works never touch it. |
| V4 barrel gaps | Seven barrel gaps in the engine shape survey. | Nothing a keeper sees. | No — V4 architecture work. |

**The two biggest, plainly.**

1. **The backup path (C13 and the refusal that names no reason).** This is the only open cluster that
   can cost a keeper the whole herd. The one copy that survives a full browser clear is the file the
   keeper saves *outside* the browser, and the app sends them to Settings for a button that lives in
   the hub, then says nothing at all when it refuses their file. It does not block the two
   must-works — CSV in and the breeding read-back do not use that door — but no tag copy may tell a
   keeper they are backed up unless the same words say: save the file outside the browser.
2. **C11, the pedigree at phone width.** It is the worst thing a keeper meets in normal use: the tree
   opens fitted, and at 390 px the fit is too small to read one box, on the screen whose only job is
   ancestry. It blocks nothing — the record is right and the zoom button works — but the owner reads
   the app on a small screen, and this is the screen that fails her first.

### 3. What is not proven

- **No real-phone pass is recorded today.** The four tick boxes in
  [`PHONE_TEST_LIST.md`](./PHONE_TEST_LIST.md) are empty. `V3_TAG.md` says the patches for the
  2026-12-13 data-loss and database failures went out and were not retested on the phones. Both
  2026-12-14 walks are desktop Chromium 159 on Linux. **The device bar in `V3_TAG.md` is therefore
  not met, and a desktop browser is not a phone.**
- **The sample-data counts moved between the two walks and no page explains why.** The release walk
  saw Rabbit 326 / Goat 325; the tag walk, one landing later, saw Rabbit 327 / Goat 326 / Alpaca 358.
  Both walks' arithmetic is right (`653 = 327 + 326`; `1,011 = 327 + 326 + 358`), and
  [`state/fix-sample-count-gap.md`](./state/fix-sample-count-gap.md) records the one-record gap that
  closed. Also from the walk: **`Explore more` loads every empty species in one press, with no
  chooser**, and the release walk captured no toast for a sample removal.
- **A full browser clear loses everything and shows no dialog.** Seen in the browser at base
  `7e8735e6a`: with every store cleared together, the marker goes too, so the app opens as a new
  install with 0 records and no warning ([`findings/STORAGE_CLEARED_DIALOG.md`](./findings/STORAGE_CLEARED_DIALOG.md)).
  Only an exported file kept outside the browser recovers it.
- **The automatic vault backup is stale by design.** In the same run the monthly OPFS copy held
  **1 animal while the herd had 5**, because it ran right after the first save and does not run again
  for 30 days (`useIdleMaintenance.ts:106-118`). The rolling copy kept up, but it lives in the same
  browser storage as the database.
- **Two tabs were proven in Node tests, not in two real windows**, and the care log, the bench, the
  archive/cage writes and the parent link are still outside that guard.
- **The phone, Safari and Firefox are not covered by either walk.** Every figure on this page is
  Chromium at two widths.
- **The size margin is 8 bytes.** The ceilings are 372 KiB (keeper) and 373 KiB (dev preview), and the
  next keeper change must find its own room before it can land.
- **Whether the month grid behind one tap meets "on the Breeding page" is a product call**, not a
  proven fact; the release walk records it as a note, not a break. Kim's reading of that bar is marked
  unconfirmed in `V3_TAG.md`.
- **Not in the files:** whether a keeper expects a dated weight list; what a real Everbreed or Evans
  export carries in its weight column; whether the tax/Money wording is settled.
- **Not proven and not walked, on purpose:** the Evans and Everbreed importers, the Calendar screen,
  and the ten keep-off modules. They are outside the tag.

### 4. What only the owner can decide

- **The tag itself.** No agent creates or pushes a release tag, and no run may call the tag made.
- **The live deploy.** `AskKim/Pedigree` is the live repo; its `release` branch serves the site and
  agents have no write rights there. Nothing on this page touches it.
- **The device bar.** Whether to tag with no phone pass recorded is Kim's call, not an agent's.
- **Money.** Where a cost shows, if it shows at all (`decision-keeper-money-visibility`).
- **Four saved fields.** Owner name, cull kind, for-sale state and cost: a yes or a no each
  (`defect-animal-fields-with-no-screen`).
- **The six-generation blank sheet.** Whether six generations stays a choice
  (`decision-blank-print-six-generations`).
- **The stale register row.** `decision-three-open-screens-without-a-page` holds work that has landed;
  deleting it is a housekeeping call. This page does not change it.
- **The breed spelling.** `New Zealand` against `New Zealand Red`: Option A, B or C
  ([`findings/BREED_SPELLING_F10-4.md`](./findings/BREED_SPELLING_F10-4.md)).
- **The memory reductions.** The safe ones and the ones needing a word are recommendations
  ([`findings/MEMORY_MAP.md`](./findings/MEMORY_MAP.md)).

## PART 2 — FOR AI / DEVELOPERS

### The tip, and the ancestry of every named commit

```
git fetch origin main
git rev-parse origin/main        # 6a825bf74f6c47e9ae2a8a98a7329aef229e0eda
git merge-base --is-ancestor <sha> origin/main   # exit 0 = on main
```

| Sha | On `main`? | What it is |
| --- | --- | --- |
| `84e9bb3a6` | yes | the tag walk's tip |
| `e09c6fa82` | yes | the release walk's tip, and F10-7 |
| `1762f1b55` | yes | the audit sweep's tip |
| `1aa753f32` | yes | F10-2, `Share .HTM` timeout |
| `dfc0e6aed` | yes | F10-3, the Settings section name |
| `ae455c3b2` | yes | F10-4, the breed default |
| `ce6dfd4fc` | yes | F10-5, the pedigree readiness heading |
| `27a21fc59` | yes | F10-6, the four print doors |
| `993e02db6` | yes | the one-click two-tab guard |
| `05e4a3b15`, `cc1c9ad12` | yes | the three-screens row's work |
| `b97cc27e5`, `23705c4ce` | yes | the two 2026-12-14 entry-ceiling raises |
| `7e8735e6a` | yes | the base of the storage-cleared browser run |

### The size measurement, this run

```
npm ci                # from the lockfile, no upgrades
npm run build         # keeper direction: base /, DEV_PAGES_REPO unset
npm run verify:chunks
```

```
[verify:chunks] 110 chunks, 631 static edges, 0 distinct cycle(s)
[verify:chunks] budget — 110 chunks, 631 static edges, largest code chunk 372 KiB (index-NqNb761E.js), precache 130 entries / 4391 KiB, data prompts-prose 0 KiB of 352 KiB derived ceiling / 0 KiB precached, boot 26 chunks / 1195 KiB
[verify:chunks] WARNING — boot closure chunks: 26 is well under the 29 budget — tighten it with --write-budget
[verify:chunks] WARNING — boot allowlist no longer matches the build; remove: deviceCapability, genotypeParsing, primitives — allowed because 27 module(s) are hidden (...)
[verify:chunks] PASS — no new circular chunk imports, every bundle budget held.
```

`stat -c%s dist/assets/index-NqNb761E.js` → `380920` (371.99 KiB). 372 KiB is 380,928 B, so the
margin is **8 B**. The recorded 380,777 B / 151 B in
[`state/entry-chunk-room-2026-12-14.md`](./state/entry-chunk-room-2026-12-14.md) and
[`state/keeper-build-2026-12-14.md`](./state/keeper-build-2026-12-14.md) is the reading before the
one-click two-tab guard added its 146 B, which `findings/TWO_TABS.md` records as leaving 5 B. The 8 B
is what the tip measures now; the two pages are stale by one landing on that one line, and this run
does not edit them.

`scripts/chunk-budget.json` still reads `largestChunkKiB: 372` (line 51) and
`devPreview.largestChunkKiB: 373` (line 43). This run changed no budget, ceiling, gate or deploy file.

### What this run did and did not do

- It read the tip's own source for every code claim, and the dated pages for every walk claim. Where a
  page and the tip disagreed, the tip wins and the page is named as stale: F10-6, C2, the two-tab
  whole-record save, the restore prompt's count, the Archived empty state, the 151 B margin.
- It took no screenshot and pressed no screen. Every row that only a screen can settle is carried as
  the sweep carried it, with the reason a re-look was not possible in this sandbox.
- It fixed nothing, opened no work order, added no decision row, and wrote nothing under
  `docs/agent/team/wire/` or `docs/agent/team/ask/`.
- Docs only: this page and two index rows. No file under `src/`, `scripts/`, `public/`,
  `package*.json`, `vite.config.ts` or `tsconfig*.json` was touched.
- Checks: `npm run audit:docs -- --check` and `npm run verify:gates`, both on the branch tip.
