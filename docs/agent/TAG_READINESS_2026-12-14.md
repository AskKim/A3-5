SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Tag readiness — one honest page on what the tag rests on

**Tip read:** `origin/main` at `2d06dfbb19aa1978e083a46a27ad07e4e238cf73`, fetched fresh on 2026-12-15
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
| 1 | The CSV import lands the animals, the parent links, the weights and the pens. | Tag walk step 2, PASS at 390×844 and 1280×900 on `84e9bb3a6`: toast `…import complete: 5 new animals (6 parent links), 5 weights saved on the animals, 0 breedings, 0 care journal entries.`, hub `6 animals · 0 breedings`, herd `Active (6)`, `Bucks (2)`, `Does (4)`, `Viewing 1–6 of 6`. Release walk step 2 repeats it, PASS at both widths on `e09c6fa82`. V3 bar reproof 2026-12-15 on fresh main `3ec5f52e9` local build `assets/index-l11fCUVb.js` (live preview was older at `0aa97198`): mixed CSV with sample herd 4 read, 2 matched, 2 new, 1 skipped (receipt also `Removed 325 of the app's own starter Rabbit records`), empty workspace 4 read, 0 matched, 4 new, 1 skipped; exported 41-column, 4-row CSV re-imported 4 read, 0 matched, 4 new, 0 skipped, at 390×844 and 1280×900 ([state page](./state/v3-bar-reproof-2026-12-15.md)). |
| 2 | A messy keeper spreadsheet no longer breaks the import. | Seventeen file shapes were put through both readers; IMP-621 (a quote inside a note swallowed the file) is fixed, and IMP-622–625 are fixed, each with its check ([`findings/CSV_IMPORT_EDGE_CASES.md`](./findings/CSV_IMPORT_EDGE_CASES.md)). The two refusal and success messages (IMP-619, IMP-620) are fixed with them. |
| 3 | The receipt after an import tells the truth, and says nothing new on a second import. | F10-7, landed at `e09c6fa82` (ancestor of the tip). The toast counts what the herd gained; the hub line reads `Import worked: 5 animals and 5 weights added…`. The counting now sits in `src/domain/syncAndExports.ts` with 7 new tests ([`state/entry-chunk-room-2026-12-14.md`](./state/entry-chunk-room-2026-12-14.md)). |
| 4 | CSV out writes a real file. | 2026-12-13 keeper walk: `Herd Records Spreadsheet (.CSV)` downloaded `willow-bend-rabbitry-export-2026-12-13.csv` ([`reports/WALK_FINDINGS.md`](./reports/WALK_FINDINGS.md)). The button is on the tip at `src/components/hub/HubBackupPanel.tsx:354`. No 2026-12-14 walk pressed it. |
| 5 | A breeding reads back out of the month grid. | Tag walk step 3, PASS at both widths: `Logged Juniper × Maple and cascaded 6 chores.`; December `Bred: 1` with the pill `Bred` on the 14th; **Next month** → January 2027, `Due: 1`, `aria-label` `Thu, 14 January 2027, 1 event`. Release walk step 3 repeats it, PASS at both widths. V3 bar reproof 2026-12-15 on fresh main `3ec5f52e9` local build `assets/index-l11fCUVb.js` (live preview was older at `0aa97198`): loaded `v3-readback.ics` (5 entries, `3 matched · 3 ready · 2 skipped`) → `Created 3 breeding records. 2 entries skipped.`; Breeding Calendar December 2026 `Bred: 3` and January 2027 `Due: 3`, identical counts and day cells before and after reload at 390×844 and 1280×900 ([state page](./state/v3-bar-reproof-2026-12-15.md)). |
| 6 | A deleted animal comes back whole. | Release walk step 4, PASS at both widths: `Cedar is gone for good…`, counts `Active (5)` / `Archived (1)`, then `Restored 1 animal back to Active herd.` and `Active (6)`. |
| 7 | A backup goes out and comes back into an empty workspace. | Release walk step 5, PASS at both widths: `Saved pedigree-archive-2026-12-14-221840.zip (6 animals · 0 photo files · 4.7 KB).`; a second, empty workspace read `Animals 6 (6 active / 0 arch)` and then `Restored archive "backup-export.zip".` |
| 8 | A keeper is not silently overwritten when the main database is gone. | Browser run from base `7e8735e6a`: database deleted, marker and vault kept, the dialog read `(5 prior records)`, and `Restore Latest OPFS Backup (5 animals)` brought all five back with names and ear tags — `Restored 5 animals & 0 photos from OPFS Vault.` ([`findings/STORAGE_CLEARED_DIALOG.md`](./findings/STORAGE_CLEARED_DIALOG.md)). |
| 9 | Two tabs no longer lose the same animal in silence. | A second save on a field typed in both tabs writes nothing and says so; the whole-record one-click save is compared too (`993e02db6`, ancestor of the tip, +146 B in the entry chunk). Also walked in two real browser tabs at 390 × 844 on keeper build `2d06dfbb1` (2026-12-15): the weight conflict kept the typed `6.50` and said `This animal changed in another tab.` / `Changed here too: Weight.`, and the care-log notes and photo paths kept their values with `Another tab changed the data.` (the photo guard `62380b558` is on the tip; [state page](./state/two-tab-real-windows-2026-12-15.md)). Node checks remain in [`findings/TWO_TABS.md`](./findings/TWO_TABS.md). |
| 10 | The whole release walk passes. | Seven keeper paths, PASS at 390×844 and 1280×900 on `e09c6fa82` ([`RELEASE_WALK_2026-12-14.md`](./RELEASE_WALK_2026-12-14.md)). |
| 11 | The keeper build is inside every size ceiling at the measured tip. | `npm run build`, `npm run verify:chunks` at `d1533fa3a` (base `/`, keeper direction): entry chunk `index-9qcZZw68.js` **376,545 B** = 367.72 KiB against 372 KiB (380,928 B) — **4,383 bytes left** (about 4.3 KiB; not under 1 KiB); boot 25 chunks / 1,202 KiB against 29 / 1,213; precache 127 entries / 4,359 KiB against 132 / 4,488; 107 chunks against 112; 616 static edges against 641. `verify:chunks` PASS. |

### 2. What is open

The sweep at [`AUDIT_SWEEP_2026-12-14.md`](./AUDIT_SWEEP_2026-12-14.md) judged every open row on
`1762f1b55`. Six rows open when this page was written have closed since, so they are listed once
here with their proof and left out of the table. Two more stale rows are closed in the floor
register: C2 and C7. Two follow-ups are added as open rows at the end of the table. An earlier
pass closed C20, C8 and C9 and added the Offline bar words owner row. On 2026-12-15 the night
pass closed C1, C4, C5, C10 and the two-tab leftovers, the morning pass closed C15 and C19, and this
pass closed C17, C18 and C21; every close names its commit and date. **7 open rows** remain in the
table: three owner rows (Four fields, Six generations, Offline bar words), three stated limits
or proposals (Memory reductions, Durability limit, Store limit), and V4 barrel gaps (V4 architecture
work). None of the seven is code work.

**Closed since this page was written, checked on `23380296f`:**

- **C3, the herd age-chip row** — fixed by `0f209f9a5` (ancestor): the row is grouped `Sex` / `Age` /
  `Flags`, with `Age Kits (0) Juniors (4) Adults (7)` on one line at 390 and 1280 px
  ([state page](./state/herd-age-filter-exclusive-2026-12-15.md)).
- **C13, the backup banner's directions** — fixed by `25880e461` (ancestor): it now names
  `Import / Export Hub → Complete Archive (.ZIP)` (`src/domain/backupStatus.ts:456,480`), checked by
  `src/domain/__tests__/backupStatus.test.ts`.
- **C14, `Developer` under Quick Launchers** — proved in a browser at 390 and 1280 px in
  [`RELEASE_WALK_2026-12-14.md`](./RELEASE_WALK_2026-12-14.md) step 7 (tip `e09c6fa82`, landed
  `1beac618c`): Settings → Developer → Open All Sections → Enable Manual Offline Mode.
- **Three screens, the owner register row** — `decision-three-open-screens-without-a-page` is deleted
  from `src/domain/humanAttentionRegister.ts`; the work landed in `05e4a3b15` and `cc1c9ad12` (both
  ancestors).
- **Restore refusal** — fixed by `25880e461` (ancestor): `describeUnreadableBackup` now names a newer
  version, an older version, a wrong file, a damaged archive and a vault envelope
  (`src/components/hub/backupSentences.ts:87-108`), proved by `importRestorePlainSentences.test.tsx`.
- **Breed spelling** — ruled on 2026-12-14 in `docs/decisions/decisions.json`
  (`2026-12-14-breed-alias-warns-on-the-form-first`, landed `e427e6403`): Option C, the Add form
  warns when a typed breed is a variety of a breed already in the herd; an alias table comes later.
  The warning itself is not in the source at this tip.
- **Floor register hygiene** — C2 now records `c79eb9eda` and `0f209f9a5` as its proof; C7 was a
  misread and is closed without a fix, since the `+21d` / `+42d` / `+56d` / `Custom` controls are the
  labelled `Litter Weight-Gain Milestones` card (`LitterOutcomeModal.tsx:516-574`), not under the
  date field (`:224-263`).

**Closed since that check, checked on `origin/main` `8db4012eb`:**

- **C11, the pedigree tree at phone width** — fixed by `c1f361c95` (below 1024 px the tree opens at
  `100%` instead of fitting; tablet follow-up `533a4e076`; landed `79b4fff7c`) and `f425e7e26` (at
  phone width the tree is the first block and the controls follow it; 640 px line `40cda0e88`): at
  390 × 844 the chart card starts at 184 px and the tree viewport at 422 px, and the opening zoom is
  `100%` instead of `35%` ([fit state page](./state/fix-pedigree-phone-fit-2026-12-14.md),
  [order state page](./state/fix-pedigree-order-2026-12-14.md)).
- **Breed warning** — fixed by `f7751df3f` (merge of `queue-1797303044413-f7751df3f`): the Add form
  shows `Did you mean New Zealand? Saving keeps New Zealand Red as typed.` under the Breed box
  (`suggestHerdBreedForTypedVariety` in `src/domain/breedSpelling.ts`), checked by
  `src/components/__tests__/animalEditorBreedDefault.render.test.tsx` and
  `src/domain/__tests__/breedSpelling.test.ts`; Save still stores the typed breed.
- **Herd-chips decision** — settled by the amended decision row in `docs/decisions/decisions.json`,
  landed at `e0ef595a8` (ancestor of the tip): `2026-12-14-herd-chips-are-filters-not-a-breakdown`
  now records that `0f209f9a5` grouped the chips under `Sex`, `Age` and `Flags`, replacing the single
  `Filter:` label, and that the chips still narrow (proof: `0f209f9a5` and the 2026-12-14 regression
  walk).

**Closed since that check, checked on `origin/main` `5976bf302`:**

- **C20, the Bench body-condition control** — fixed by `5976bf302` (ancestor of the tip; landed
  from branch `fix/next-open-row-b`): the Bench card now reads
  `Tap a 1–5 score, or type another scale in Custom.` above the same 1–5 quick buttons and the same
  `Custom (e.g. 1–9):` box ([state page](./state/row-fix-b-2026-12-14.md); landing entry in
  [`team/LANDED.md`](./team/LANDED.md)).
- **C8, weight and inbreeding cut by the bottom bar** — **not reproduced** on `5976bf302`, not
  fixed: another chat measured the sample animal page at 390 × 844 and found `Weight` and
  `Wright COI` both start at y 550, the `Inbreeding:` sentence ends at y 683, and the bottom bar
  starts at y 789, so both numbers are on the first screen. The measurement is kept here so a
  later walk can reopen the row if it shows on a real phone.
- **C9, the wool panel on a New Zealand Red** — settled by the existing decision
  `2026-12-12-wool-panel-stays-global-until-its-own-module` (`status: "active"`,
  `docs/decisions/decisions.json`): the Wool / Fiber and IAGARB panel stays on every animal page of
  every breed until wool has its own module id. The app is right as it stands.

**Closed on 2026-12-15, checked on `origin/main` `bafa7ada0`:**

- **C1, the first herd row under the phone bottom bar — closed 2026-12-15** — fixed by `a081c803f` (ancestor of the
  tip). Re-measured on `origin/main` `a7a5843b1` at 390 × 844 in headless Chromium 159 with touch
  emulation, the backup banner showing, and `Willow Bend Copper Creek Firestorm` as the first
  animal (two lines: 40 px span, 20 px line height): the row runs 660–772 and the bottom bar
  starts at 788, a **16 px gap** (16.4 px measured). On base `19e375ded` the same row ran 762–874,
  a **−86 px gap** (−85.6 px measured). The state page records the same pair
  ([state page](./state/row-fix-2026-12-14.md)).
- **C4, `Add Rabbit` beside `Register First Rabbit` on an empty herd — closed 2026-12-15** — fixed by `020c15f5e`
  (ancestor of the tip): the empty herd has one add door, the card's `Register First Rabbit`,
  and no duplicate toolbar `Add Rabbit`; the empty `Archived` view keeps its toolbar button
  ([state page](./state/row-fix-d-2026-12-14.md)).
- **C5, the dashboard `Register First Rabbit` opened an empty herd with no form — closed 2026-12-15** — fixed by
  `5058efa40` (ancestor of the tip): the dashboard button writes the one-shot first-animal ask
  before it opens the herd, so the add form opens on arrival
  ([state page](./state/row-fix-e-2026-12-14.md)).
- **C10, the show-leg checkbox wording — closed 2026-12-15** — fixed by `f34b8d58e` (ancestor of the tip): the
  checkbox now reads `Earned Official Show Leg (+1 leg) — saved with this entry`
  ([state page](./state/row-fix-c-2026-12-14.md)).
- **Two-tab leftovers — closed 2026-12-15** — fixed by `ac21514e9` (ancestor of the tip) for the four paths it
  covers: a stale care-log, Bench, archive or cage save no longer builds its row from the old tab
  copy and reverts a field another tab saved, and the open tab says `Another tab changed the data.`
  ([state page](./state/two-tab-2026-12-14.md); four tests in
  `src/hooks/__tests__/twoTabsLeftovers.test.tsx`). The separate `AnimalPhoto` rows are covered
  too: the two-tab photo guard landed on 2026-12-15 in `62380b558` (ancestor of the tip; three
  tests in `src/hooks/__tests__/twoTabsPhotos.test.tsx`,
  [state page](./state/two-tab-photos-2026-12-14.md)), and two real tabs walked on `2d06dfbb1`
  show the caption, primary-cover and delete paths keep the other tab's change or say
  `Another tab changed the data.` ([state page](./state/two-tab-real-windows-2026-12-15.md)).
- **C15, `Select Livestock Herd` over Getting Started — closed 2026-12-15** — fixed by
  `a7a5843b1` (ancestor of the tip): the Herd tab no longer opens the species picker over Getting
  Started step 1; after setup the picker works as before
  ([state page](./state/row-fix-f-2026-12-14.md)).
- **C19, the three quick-selection presets — closed 2026-12-15** — fixed by `6d5207a49` (ancestor
  of the tip): the Growth & Survival Lab now says under `Multi-Weighed`, `Active Juniors` and
  `Largest Litter Cohort` what each one picks ([state page](./state/row-fix-g-2026-12-14.md)).

**Closed on 2026-12-15, checked on `origin/main` `d1533fa3a`:**

- **C17, species cards before the marketing on phone — closed 2026-12-15** — fixed by `ce1fa8fcc`
  (ancestor of the tip, checked by `git merge-base --is-ancestor ce1fa8fcc origin/main`, exit 0):
  at phone width `Your Livestock` now sits before the hero, pre-alpha note, stats strip and agenda;
  the first species card starts at y 353 instead of y 901 on a 390 × 844 screen, and the desktop
  order is unchanged. No C17 state page exists under `docs/agent/state/`, so the commit alone is
  cited; `ce1fa8fcc` changed the Home species screen, its test and the generated counts.
- **C18, the backups paragraph on the Memo screen — closed 2026-12-15** — fixed by `b7f2de2c8`
  and `f81d5d8aa` (the long paragraph moved to the backup screen), then finished by `451587a24`
  (ancestor of the tip, checked by `git merge-base --is-ancestor 451587a24 origin/main`, exit 0):
  on fresh main the screen had the short aside `Notes are saved on this device. Keep your own
  backup copy: Open Backup Hub.`; it now sits below the memo editor with the door unchanged
  ([state page](./state/device-words-and-memo-2026-12-15.md); earlier record
  [row-fix-i](./state/row-fix-i-2026-12-15.md)).
- **C21, Bench, Growth and Memo in the desktop top bar — closed 2026-12-15** — fixed by `c29e01f9a`
  (ancestor of the tip, checked by `git merge-base --is-ancestor c29e01f9a origin/main`, exit 0):
  the desktop top bar now has links to `Bench`, `Growth` and `Memo`; `Import / Export` stays in
  Settings and was left out of the bar ([state page](./state/row-fix-h-2026-12-14.md)).

**Closed since the sweep, checked on the tip:**

- **F10-6, the four print doors** — fixed by `27a21fc59` (ancestor). The doors now read
  `Share Web Page`, `Save Web Page`, `Save PDF` and `Print`
  (`src/components/print-preview/PreviewToolbar.tsx:168,192,212`).
- **C2, the herd chip row** — fixed by `c79eb9eda`, then relabelled as `Sex` / `Age` / `Flags` facets
  by `0f209f9a5` (`src/components/HerdScreen.tsx:1232-1267`). No count changed.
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
| Four fields | Owner name, cull kind, for-sale state and cost save and are read back by no screen a keeper can reach; the cost and for-sale inputs are now hidden with their modules. | The same silence on four fields. | No — each needs a yes or a no from Kim, not code. |
| Six generations | A blank write-in sheet prints at 49% portrait and 37% landscape at six generations. | Small, faint writing on paper. | No — the sheet prints. |
| Memory reductions | The reductions in [`findings/MEMORY_MAP.md`](./findings/MEMORY_MAP.md) are recommendations, not orders. | Nothing today; the heap readings are desktop readings. | No — they are proposals. |
| Durability limit | One path stops and says so when an image cannot be read (stated limit, not a defect). | A photo is refused, with a sentence. | No — it is a stated limit. |
| Store limit | The 23,501-row / 9.0 s / 392 MB reading is desktop only. | Nothing on a phone is promised by it. | No — a limit on a claim, not a defect. |
| V4 barrel gaps | Seven barrel gaps in the engine shape survey. | Nothing a keeper sees. | No — V4 architecture work. |
| Offline bar words | Owner row for wording: the desktop bar reads `Manual Offline — work saved here` while the phone bar reads `Manual Offline — network held, work saved here.`, because the phone sentence is `lg:hidden` at 1280. A keeper who uses both a phone and a desktop sees two different promises about the same state ([`REGRESSION_WALK_DESKTOP_2026-12-14.md`](./REGRESSION_WALK_DESKTOP_2026-12-14.md) step 5). | Two promises about one state. | No — the saved work is the same. |

**What is left, plainly.**

Seven rows remain open, and none is a code defect. Three wait on Kim: Four fields, Six
generations and Offline bar words. Three are stated limits or proposals: Memory reductions,
Durability limit and Store limit. One is V4 architecture work: V4 barrel gaps. No open row blocks
the tag.

**Money is settled.** Kim answered on 2026-12-15 14:08 CST: `Stud / Service Fee` is "a component of
the breeding itself, nothing to do with the litter". It sits on the Breeding screen and is hidden
with the economics module, like the other money fields.

### 3. What is not proven

- **The Galaxy A16 short chain is done; the iPhone 15 checks are not in the repo.** On 2026-12-15
  Kim ran the short chain on the Galaxy A16 and reported it fully done: open the app, add a sire and a
  dam, log a breeding, read Bred and Due on the calendar, add kits with both parents, check a kit's
  pedigree, close and reopen the app, and confirm it all survived. *Kim's word.* Separately, a
  different set of checks ran on the iPhone 15 on 2026-12-15 after the overnight patch made it stable.
  Kim gave one detail at 12:44 CST on 2026-12-15: the most recent iPhone 15 crash was a failed
  automatic backup, and that is now fixed. The rest of those checks were handed to Bea, so their
  detail is Bea's record and is not in the repo yet, and no other iPhone 15 check is named here. One
  fixed crash is not a proven data-loss pass on the iPhone 15. The four Storage Stress pass boxes in
  [`PHONE_TEST_LIST.md`](./PHONE_TEST_LIST.md) stay unticked, because the short chain did not run that
  list; build, state and time were not recorded. **The device bar in `V3_TAG.md` is therefore partly
  met at most: the A16 short chain shows the chain's records survived close and reopen on that phone,
  while the database failures and the iPhone 15 side are not proven in the repo. A desktop browser is
  not a phone.** Both 2026-12-14 walks are desktop Chromium 159 on Linux.
- **Only the herd CSV has been through a full export → re-upload → read-back loop.** On 2026-12-15
  12:44 CST Kim said the full round trip — export a file, re-upload it, read it back — has only been
  done with the herd CSV; no other export or backup file has been through that loop. She said plainly
  that she is not saying she will do it this cycle; it is a note, not a job or a commitment from her.
  No keeper-facing defect falls out of it, so no open row is added. *Kim's word.*
- **The sample-data counts moved between the two walks and no page explains why.** The release walk
  saw Rabbit 326 / Goat 325; the tag walk, one landing later, saw Rabbit 327 / Goat 326 / Alpaca 358.
  Both walks' arithmetic is right (`653 = 327 + 326`; `1,011 = 327 + 326 + 358`), and
  [`state/fix-sample-count-gap.md`](./state/fix-sample-count-gap.md) records the one-record gap that
  closed. Also from the walk: the old **`Explore more` press that loaded every empty species in one
  press with no chooser is fixed (2026-12-15)**. Both sample doors now ask first through one chooser
  (`Choose a species to load sample data`) and load only the picked species: `Load a sample herd` on
  an empty workspace, and `Explore more` on a card beside an already-loaded species (the fresh-main
  `Add Goat sample data` label from the interim one-species press was replaced by this fix). See
  [`state/explore-more-chooser-2026-12-15.md`](./state/explore-more-chooser-2026-12-15.md). The
  release walk captured no toast for a sample removal.
- **A full browser clear loses everything and shows no dialog.** Seen in the browser at base
  `7e8735e6a`: with every store cleared together, the marker goes too, so the app opens as a new
  install with 0 records and no warning ([`findings/STORAGE_CLEARED_DIALOG.md`](./findings/STORAGE_CLEARED_DIALOG.md)).
  Only an exported file kept outside the browser recovers it.
- **The automatic vault backup is stale by design.** In the same run the monthly OPFS copy held
  **1 animal while the herd had 5**, because it ran right after the first save and does not run again
  for 30 days (`useIdleMaintenance.ts:106-118`). The rolling copy kept up, but it lives in the same
  browser storage as the database.
- **Two tabs were walked in two real windows on 2026-12-15, at 390 × 844, on keeper build
  `2d06dfbb1`** (`origin/main` `2d06dfbb19aa1978e083a46a27ad07e4e238cf73`, entry
  `index-BEpy-hFc.js`, 376,545 B). On one workspace, one animal and three photos: the weight edited
  in both tabs kept `6.50` and said `This animal changed in another tab.` / `Changed here too:
  Weight.`; two care-log journal notes (`Care Note A`, `Care Note B`) and two care-log weight
  entries both survived; a photo caption saved in one tab appeared in the other with `Another tab
  changed the data.` and the later save said the same to the first tab; the photo cover choice did
  the same; a delete in one tab while the other typed `Caption B edit` removed the photo in both,
  told the other tab `Another tab changed the data.`, and left `Animal Photos (2)`. No case silently
  overwrote or lost a value. **The photo caption, primary-cover and delete paths are covered on
  the landed tree:** the guard landed on 2026-12-15 in `62380b558` (ancestor of the tip; tests in
  `src/hooks/__tests__/twoTabsPhotos.test.tsx`). The care-log, Bench, archive and cage writes stay
  covered by the Node tests named above. Proof:
  [state page](./state/two-tab-real-windows-2026-12-15.md) and 12 screenshots under
  `docs/screenshots/two-tab-real-windows-2026-12-15/`. These are desktop cloud-browser tabs with a
  Windows user agent, not a real phone.
- **The phone, Safari and Firefox are not covered by either walk.** Every figure on this page is
  Chromium at two widths.
- **The size margin is 4,383 bytes (about 4.3 KiB).** `npm run build` and
  `npm run verify:chunks` at `origin/main` `d1533fa3ad5e939e1b9ce91f7cf2d7a1ac41affb` measured entry
  `index-9qcZZw68.js` at **376,545 bytes** against the 372 KiB ceiling (**380,928 bytes**), leaving
  **4,383 bytes** of room; `stat -c%s dist/assets/index-9qcZZw68.js` printed `376545`. The room is
  not under 1 KiB, but it is small: the next keeper change must find its own room before it can
  land. The ceilings are 372 KiB (keeper) and 373 KiB (dev preview).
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
- **The device bar.** Whether to tag now, with the Galaxy A16 short chain done on 2026-12-15 and the iPhone 15 checks detailed only in Bea's record (not in the repo yet), is Kim's call, not an agent's.
- **Money (settled).** Kim answered on 2026-12-15 14:08 CST: `Stud / Service Fee` is "a component
  of the breeding itself, nothing to do with the litter". It sits on the Breeding screen and is
  hidden with the economics module; the open money row is closed.
- **Four saved fields.** Owner name, cull kind, for-sale state and cost: a yes or a no each
  (`defect-animal-fields-with-no-screen`).
- **The six-generation blank sheet.** Whether six generations stays a choice
  (`decision-blank-print-six-generations`).
- **The memory reductions.** The safe ones and the ones needing a word are recommendations
  ([`findings/MEMORY_MAP.md`](./findings/MEMORY_MAP.md)).

## PART 2 — FOR AI / DEVELOPERS

### The tip, and the ancestry of every named commit

```
git fetch origin +refs/heads/main:refs/remotes/origin/main
git rev-parse origin/main        # 2d06dfbb19aa1978e083a46a27ad07e4e238cf73
git merge-base --is-ancestor <sha> origin/main   # exit 0 = on main
```

| Sha | On `main`? | What it is |
| --- | --- | --- |
| `2d06dfbb1` | yes | the tip read and built for the two-tab real-window walk |
| `62380b558` | yes | the two-tab photo caption and primary guard |
| `d1533fa3a` | yes | the tip read by the earlier closing pass |
| `7a003bec9` | yes | the earlier tip read by this pass |
| `ce1fa8fcc` | yes | C17, species cards before marketing on phone |
| `b7f2de2c8` | yes | C18, Memo backup note shortened and instruction moved |
| `c29e01f9a` | yes | C21, Bench, Growth and Memo in the desktop top bar |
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
| `0f209f9a5` | yes | C3, the herd age chips as labelled facets |
| `25880e461` | yes | C13 and the restore refusal reasons |
| `c79eb9eda` | yes | C2's first label fix |
| `18e46672d` | yes | M3, the acquisition-cost field hidden with economics |
| `e427e6403` | yes | the breed-spelling ruling row |
| `f7751df3f` | yes | the Add-form breed warning (merge of `queue-1797303044413-f7751df3f`) |
| `c1f361c95`, `533a4e076`, `79b4fff7c` | yes | C11, the tree opens at the drawn size on phone and tablet |
| `f425e7e26`, `40cda0e88` | yes | C11, the tree is the first block at phone width |
| `a659ae946` | yes | the first tip read by this pass |
| `e0ef595a8` | yes | the amended herd-chips decision row |
| `8db4012eb` | yes | the prior tip read by this pass |
| `5976bf302` | yes | the tip read by the earlier pass, and C20 (merge of `queue-1797306618790-796e18f`) |
| `a081c803f` | yes | C1, the first herd row clears the phone bottom bar |
| `f34b8d58e` | yes | C10, the show-leg checkbox says it saves with the entry |
| `ac21514e9` | yes | the two-tab leftovers fix (four queued writes) |
| `e2ad10555` | yes | the earlier tip read by this pass |
| `020c15f5e` | yes | C4, one add door on an empty herd |
| `5058efa40` | yes | C5, the dashboard's Register First door opens the form |
| `a7a5843b1` | yes | C15, the Getting Started picker fix; the earlier tip read |
| `6d5207a49` | yes | C19, the three quick-selection presets are explained |
| `bafa7ada0` | yes | the earlier tip read by this pass |
| `0391d7301`, `31b974315` | yes | the first-screen doors (C5, C17 cost changes) |
| `b97cc27e5`, `23705c4ce` | yes | the two 2026-12-14 entry-ceiling raises |
| `7e8735e6a` | yes | the base of the storage-cleared browser run |

### The size measurement, on `d1533fa3a` (fresh, 2026-12-15)

This pass ran `npm run build` and `npm run verify:chunks` on `origin/main`
`d1533fa3ad5e939e1b9ce91f7cf2d7a1ac41affb` (keeper direction, base `/`).

```
npm run build         # keeper direction: base /, DEV_PAGES_REPO unset
npm run verify:chunks
stat -c%s dist/assets/index-9qcZZw68.js
```

```
[verify:chunks] 107 chunks, 616 static edges, 0 distinct cycle(s)
[verify:chunks] budget — 107 chunks, 616 static edges, largest code chunk 368 KiB (index-9qcZZw68.js), precache 127 entries / 4359 KiB, data prompts-prose 0 KiB of 352 KiB derived ceiling / 0 KiB precached, boot 25 chunks / 1202 KiB
[verify:chunks] WARNING — boot closure chunks: 25 is well under the 29 budget — tighten it with --write-budget
[verify:chunks] WARNING — boot allowlist no longer matches the build; remove: calendarImportSettings, deviceCapability, genotypeParsing, primitives — allowed because 28 module(s) are hidden (...)
[verify:chunks] PASS — no new circular chunk imports, every bundle budget held.
```

`stat -c%s dist/assets/index-9qcZZw68.js` → `376545` (367.72 KiB). 372 KiB is 380,928 B, so the
room is **4,383 B** (about 4.3 KiB) — not under 1 KiB, but small enough that the next keeper change
must find its own room. This replaces the earlier carried reading at `6a825bf74` (380,920 B, 8 B
left) and the prior fresh reading at `7a003bec9` (376,537 B, 4,391 B left). The recorded 380,777 B / 151 B in
[`state/entry-chunk-room-2026-12-14.md`](./state/entry-chunk-room-2026-12-14.md) and
[`state/keeper-build-2026-12-14.md`](./state/keeper-build-2026-12-14.md) is an earlier reading;
this page records the fresh build at `d1533fa3a`.

`scripts/chunk-budget.json` still reads `largestChunkKiB: 372` and `devPreview.largestChunkKiB:
373`. This run changed no budget, ceiling, gate or deploy file.

### What this run did and did not do

- It read `origin/main` at `d1533fa3a` and checked C17, C18 and C21 against the landed commits by
  `git merge-base --is-ancestor`: C17 is closed on `ce1fa8fcc`, C18 on `b7f2de2c8` and C21 on
  `c29e01f9a`, each exit 0. **8 rows remain open**, all owner rows, stated limits or proposals, or
  V4 architecture work.
- It measured the keeper entry chunk (`npm run build`, `npm run verify:chunks`, keeper direction,
  base `/`) at `d1533fa3a`: `index-9qcZZw68.js` is 376,545 B against 380,928 B, leaving 4,383 B.
- It kept the earlier closes and the C1 re-measurement on the page, and took no screenshot and
  pressed no screen this pass.
- The proofs are the landed commits and the state pages `docs/agent/state/row-fix-i-2026-12-15.md`
  and `docs/agent/state/row-fix-h-2026-12-14.md`; C17 has no state page and is cited by commit alone.
- It fixed nothing, changed no wording, opened no work order, added no decision row, and wrote
  nothing under `docs/agent/team/wire/` or `docs/agent/team/ask/`.
- Docs only: this page. No file under `src/`, no test, and no file under `scripts/`, `public/`,
  `package*.json`, `vite.config.ts` or `tsconfig*.json` was touched.
- Checks: `npm run verify:gates`, `npm run audit:docs -- --check` and `npm run check:doc-claims`,
  all on the branch tip.
- Later on 2026-12-15 the two-tab walk ran on `2d06dfbb1` in two real browser tabs at 390 × 844,
  pressed the weight, care-log and photo controls, and wrote 12 screenshots under
  `docs/screenshots/two-tab-real-windows-2026-12-15/`; it changed no code, register, wire, ask or
  deploy file ([state page](./state/two-tab-real-windows-2026-12-15.md)).
