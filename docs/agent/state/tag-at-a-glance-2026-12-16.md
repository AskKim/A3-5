SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Tag at a glance — 2026-12-16

This page is a snapshot read from the [tag readiness page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/TAG_READINESS_2026-12-14.md). It is
not a new record. The readiness page stays the record.

## PART 1 — FOR HUMANS

**Tip read:** fresh `origin/main` `4ee4778410833003cce04e77c9efb14af67eb380` (`4ee477841`), fetched
2026-12-16.

**The bar:** CSV import works, and records read back out of the month grid on the Breeding page.
The Evans and Everbreed importers are not in this tag. (Readiness page, top of Part 1;
[V3_TAG](../V3_TAG.md) "What must work for the tag".)

## What is proven and on main

Each line is a claim on the readiness page. The row and date are its proof.

- **CSV import lands the animals, parent links, weights and pens.** Row 1, 2026-12-16
  ([release walk state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/release-walk-at-tip-2026-12-16.md); CSV review live proof
  [state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/csv-review-one-button-live-2026-12-16.md)).
- **A messy keeper spreadsheet no longer breaks the import.** All six messy-data fixes, MESSY-1 to
  MESSY-6, are on main (readiness header and row 2 pointer). Row 2, 2026-12-16
  ([MESSY-5 live proof state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/messy-5-live-preview-2026-12-16.md)).
- **The receipt after an import tells the truth, and says nothing new on a second import.** Row 3,
  2026-12-16 ([live proof state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/csv-review-one-button-live-2026-12-16.md)).
- **CSV out writes a real file.** Row 4, 2026-12-16
  ([release walk state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/release-walk-at-tip-2026-12-16.md)).
- **A breeding reads back out of the month grid on the Breeding page.** Row 5, 2026-12-16
  ([release walk state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/release-walk-at-tip-2026-12-16.md)).
- **A deleted animal comes back Active with its identity and links: name, ear tag, sex, breed, date
  of birth, registration number (if one was entered), breeding history, open chores, and kit and
  parent links. Weight, weight entries, care logs, notes, cage, owner and breeder stay cleared.**
  Row 6, 2026-12-16
  ([delete and restore state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/delete-restore-fresh-eyes-2026-12-16.md); that page notes the
  keeper build hides the cage field, so cage clearing was not exercised).
- **A backup goes out and comes back into an empty workspace.** Row 7, 2026-12-16
  ([release walk state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/release-walk-at-tip-2026-12-16.md)).
- **A keeper is not silently overwritten when the main database is gone.** Row 8, 2026-12-16
  ([release walk state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/release-walk-at-tip-2026-12-16.md)).
- **Two tabs no longer lose the same animal in silence.** Row 9, 2026-12-15
  ([two-tab state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/two-tab-real-windows-2026-12-15.md)).
- **The whole release walk passes: seven keeper paths at 390×844 and 1280×900, 0 console or page
  errors.** Row 10, 2026-12-16
  ([release walk state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/release-walk-at-tip-2026-12-16.md)).
- **The keeper build is inside every size ceiling at the measured tip.** Entry 378,394 B, 2,534 B
  left under 372 KiB. Row 11, 2026-12-16
  ([size reading state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/messy-1-4-6-fresh-eyes-2026-12-16.md); that page did not record new
  chunk counts).

## What is not proven yet on real phones or real browsers

Each line names the readiness place it waits on.

- **The four Storage Stress pass boxes are unticked.** The short chain on the Galaxy A16 did not run
  them. Waits on: readiness page section 3 "What is not proven", first bullet;
  `AskKim/buffy` `agent/PHONE_TEST_LIST.md`; [V3_TAG](../V3_TAG.md) "The device bar".
- **The iPhone 15 checks are not in the repo.** Bea holds the detail. One fixed crash is not a
  proven data-loss pass. Waits on: readiness page section 3, first bullet; V3_TAG "The device bar".
- **A real Chrome-on-Android clear is still not reproduced.** Seen on a Cricket Icon 5 screenshot.
  Waits on: readiness page section 3, the bullet "A full browser clear loses every browser-held
  copy; no recovery dialog appears".
- **Other browsers are not covered.** Readiness page section 3: "The phone, Safari and Firefox are
  not covered by either walk. Every figure on this page is Chromium at two widths."
- **On phones, only the herd CSV has been through a full export → re-upload → read-back loop.**
  Waits on: readiness page section 3, second bullet.
- **Two tabs were walked in desktop browser tabs, not on a phone.** Waits on: readiness page
  section 3, the two-tab bullet.
- **The monthly automatic vault backup is stale by design.** It held 1 animal while the herd had 5.
  Waits on: readiness page section 3, the vault bullet.
- **Not walked on purpose, outside the tag:** the Evans and Everbreed importers, the hidden Calendar
  screen, and the eleven keep-off modules (readiness page section 3; V3_TAG).
- **Not in the files:** whether a keeper expects a dated weight list; what a real Everbreed or Evans
  export carries in its weight column; whether the tax wording on the hidden economics screens is
  settled (readiness page section 3).

## What waits on Kim herself

Words from the readiness page and V3_TAG only. No agent can decide these.

- **The tag call.** "Whether to tag now ... is Kim's call, not an agent's" (readiness page section 4,
  "The device bar"; V3_TAG: "the tag call stays Kim's").
- **The tag itself.** No agent creates or pushes a release tag, and no run may call the tag made
  (readiness page section 4, "The tag itself").
- **The live deploy.** AskKim/Pedigree serves the live site from `release`, and agents have no
  write rights there (readiness page section 4, "The live deploy").
- **Import show fields.** Remove them or show them (readiness open row "Import show fields";
  section 4).
- **For-sale control.** Whether marking an animal for sale belongs to a staying module or screen
  while `pedigree-cards` is hidden, and what the Herd should show while the only control lives there
  (readiness open row "For-sale control"; section 4).
- **Six generations.** Whether the six-generation blank sheet stays a choice (readiness open row
  "Six generations"; section 4).
- **Offline bar words.** Desktop reads `Manual Offline — work saved here`; phone reads
  `Manual Offline — network held, work saved here.` Which words to use is an owner row (readiness
  open row "Offline bar words"; section 2).
- **Memory reductions.** The ones needing a word wait on Kim (readiness section 4, "The memory
  reductions"; open row "Memory reductions").
- **Save-failure wording.** `Not saved. Open the warning.` is a team ruling by Bea, not Kim's
  approval (V3_TAG "What is already proved, and what is not" and Part 2).
- **Old branch to delete.** Not in the files: the readiness page and V3_TAG do not name one.

**Settled, in Kim's words:**

- **Money.** "a component of the breeding itself, nothing to do with the litter" (readiness page
  section 2 and section 4, 2026-12-15 14:08 CST).
- **Her own records.** "I have some records in my files." Her records are Evans files. They are not
  a bar for this tag; they load in the next one, with Evans (V3_TAG "What must work for the tag").

## PART 2 — FOR AI / DEVELOPERS

- **Sources read:** [`TAG_READINESS_2026-12-14.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/state/TAG_READINESS_2026-12-14.md) and
  [`V3_TAG.md`](../V3_TAG.md) only, on fresh `origin/main`
  `4ee4778410833003cce04e77c9efb14af67eb380` (`4ee477841`), fetched 2026-12-16. The readiness page
  was not edited.
- **Scope:** snapshot page only, no verdict change, no new claim and no promise. Every line names the
  readiness row, readiness section or linked state page that already says it; where those pages are
  silent, the page says `not in the files`.
- **Files changed:** this page, `docs/README.md` and `docs/agent/README.md`. No `TAG_READINESS`, app
  code, test, gate, budget, decision, deploy file or wire entry changed.

### Independent check — 2026-12-16

**Closed (2026-12-16):** the row 6 and row 11 lines now match readiness rows 6 and 11, and the check is closed.

Read-only fresh-eyes check on fresh `origin/main`
`b009393d11e17a3a5ceddda70136af1b0abc3592` (`b009393d1`). The claims above were not edited. The
page's recorded tip `4ee477841` is an ancestor of this fresh main (`git merge-base --is-ancestor`
exit 0).

**Links.** All 18 links on the page (9 unique targets) resolve on fresh `origin/main`:
`../TAG_READINESS_2026-12-14.md`, `../V3_TAG.md`, `../PHONE_TEST_LIST.md`,
`./release-walk-at-tip-2026-12-16.md`, `./csv-review-one-button-live-2026-12-16.md`,
`./messy-5-live-preview-2026-12-16.md`, `./delete-restore-fresh-eyes-2026-12-16.md`,
`./two-tab-real-windows-2026-12-15.md` and `./messy-1-4-6-fresh-eyes-2026-12-16.md`. No link has a
`#fragment`.

**Lines that match their row or section.** No mismatch found for rows 1, 3, 4, 5, 7, 8, 9 and 10,
or for the "What is not proven yet" lines on the Storage Stress boxes, the iPhone 15 checks, other
browsers, the herd CSV phone loop, the two desktop-browser tabs, the vault backup, the out-of-tag
items and the "Not in the files" list. Row 9's date `2026-12-15` matches row 9 and its cited walk
(`2d06dfbb1`); the 2026-12-16 release walk also passed a two-tab weight conflict, but the page does
not claim that for row 9. Row 6's cage caveat matches the cited fresh-eyes page ("cage field hidden
in the keeper build so clearing a set cage was not exercised"). The "What waits on Kim herself" and
"Settled" lines match readiness section 4 and `V3_TAG` (one dropped part is listed below).

**Mismatches found (reported, not fixed):**

- **Row 6 line drops "weight entries" and a condition.** Page: "A deleted animal comes back Active
  with its identity and links. Weight, care logs, notes, cage, owner and breeder stay cleared." Row
  6: "A deleted animal comes back Active with its identity and links: name, ear tag, sex, breed,
  date of birth, registration number (if one was entered), breeding history, open chores, and kit and
  parent links. Weight, weight entries, care logs, notes, cage, owner and breeder stay cleared." The
  page drops `weight entries` from the cleared list, and the short "identity and links" omits the
  itemized list and the `(if one was entered)` condition on registration number.
- **Row 11 line drops the "at the measured tip" qualifier and the chunk caveat.** Page: "The keeper
  build is inside every size ceiling. Entry 378,394 B, 2,534 B left under 372 KiB." Row 11 says "The
  keeper build is inside every size ceiling at the measured tip." and notes of the cited newest
  reading page `messy-1-4-6-fresh-eyes-2026-12-16.md`: "that page did not record new chunk counts."
  That page records only the entry size at `6da6b5985`; the `verify:chunks` PASS over all ceilings in
  row 11 is the older `7ff1c8c49` reading. The size pointer is the right page for the newest entry
  reading, and 378,394 B with 2,534 B left matches row 11.
- **Chrome-on-Android line adds "restore".** Page: "A real Chrome-on-Android clear and restore is
  not reproduced. Seen on a Cricket Icon 5 screenshot." Readiness section 3 says only: "a real
  Chrome-on-Android clear was still not reproduced (seen on a Cricket Icon 5 screenshot)". The word
  `restore` is not in that readiness line.
- **Row 2 citation covers MESSY-5 only.** Page: "All six messy-data fixes, MESSY-1 to MESSY-6, are on
  main. Row 2, 2026-12-16 ([MESSY-5 live proof state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/messy-5-live-preview-2026-12-16.md))."
  The linked page walks MESSY-5 only; the "all six ... on main" sentence is the readiness header and
  row 2 pointer. The claim itself matches.
- **For-sale open question drops its second half.** Page: "Where marking an animal for sale belongs
  while `pedigree-cards` is hidden (readiness open row "For-sale control"; section 4)." Readiness
  section 4: "Whether marking an animal for sale belongs to a staying module or screen while
  `pedigree-cards` is hidden, and what the Herd should show while the only control lives there". The
  page drops "what the Herd should show".

**"Not in the files" lines are true.** The dated weight list, Everbreed or Evans weight column and
hidden-economics tax wording line is readiness section 3's own "Not in the files" bullet (quoted
word for word); `V3_TAG` does not state them. For the old branch to delete: neither
`TAG_READINESS_2026-12-14.md` nor `V3_TAG.md` names one, and no repo docs page names an old branch
waiting on Kim's delete. The only branch-delete items in the repo are the settled automatic
`failed-*` cleanup (`docs/agent/state/failed-branch-cleanup-2026-12-16.md`,
`docs/agent/findings/QUARANTINE_BRANCH_PILE_2026-12-16.md`, Kim's option 2), whose two named
branches `failed-1797174786868-2df7169` and `failed-1797425408934-022acf1` are always kept, not
deleted.

**Text note.** The "Her own records" line has an extra space: `a   bar for this tag` (three spaces
between `a` and `bar`). Not changed here.

**Follow-up fix.** The Chrome-on-Android line, the row 2 pointer, the for-sale line and the stray
spacing were fixed in this commit (2026-12-16).

