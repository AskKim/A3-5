SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Dev — Idle work: what an agent does when there is no standing order

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

For A3-5. Kim's list, in one place so it stops falling out of a chat buffer. Rewritten 2026-12-14 with six passes over it; refreshed against the tree on 2026-12-17.

The reusable form of this list — the job shapes, kept apart from today's examples — lives in the `AskKim/buffy` repository at `agent/IDLE_WORK_SHAPES.md`. This page keeps the dated jobs for today. The examples here age; the shapes do not.

Kim, 2026-12-14: "keep them pointed at meaningful work while we wait on that if they think we handed them b******* they're going to give us b*******." The real Evans and Everbreed files are weeks away at best, and an agent with no order invents one. This list is the answer: seventy jobs, each with a done-when.

### How to use this list

- Take a Tier B job first if one is open. Then a Tier A job. Never take a Tier C job without a recorded decision in `DECISIONS.md`.
- Do one job per turn.
- Write the done-when into your reply, with the number, the file or the failing check it asks for.
- If a job turns out to need a decision, stop and say so. Do not guess.
- If a job cannot be finished in one turn, stop at a written stopping point and say what is left.

The jobs marked **Done** below have proof in the repo, dated on each mark (2026-12-14, 2026-12-15 and 2026-12-16). Every other job is still open.

## PART 2 — FOR AI / DEVELOPERS

## Pass one: every job now has a done-when

The first version said what to look at. That is not a job, it is a mood. Every entry below says what must be true at the end, and most of them demand a number, a file or a failing check, because those are the only things that survive a lost chat.

## Pass two: jobs are sorted by what they touch

Tier A jobs change no code. They look, measure and write one file.

Tier B jobs fix a defect they just proved, with a failing check first.

Tier C jobs touch the shape of the app: a field, a seam, a build. These need Kim's decision recorded in `DECISIONS.md` before the work starts, and most of them are not idle work at all.

An idle agent takes Tier B first when one is open, because a proof without a fix is a lecture. Then Tier A. Never Tier C.

## Pass three: the rules that stop spaghetti

Kim's words: keep them working without letting them make a mess or drive us off a cliff. That is six rules.

No new dependency for a job on this list. If a job seems to need one, the job is wrong, or the answer is a smaller job.

No new abstraction with one consumer. A helper used in one place is a function in that place.

No new module, field, screen or setting unless a job's finding proves the app is broken without it, and then it goes in as a defect with a decision row.

No refactor that is not the fix. If the fix needs a tidy first, the tidy is its own job with its own check.

No change to a passing test to make it pass. A test that fails because the behaviour changed needs Kim's decision, not an edit.

No touching the live repo, the tag, a deploy or `main` directly. Branch, checks, merge train, done.

If a job cannot be finished inside one chat turn, it stops at a written stopping point and says what is left. It does not push on and hope.

## Pass four: every finding lands where it can be found again

A finding is written in three places or it is not real: the defect with an id in the repo, the failing check or the measured number, and one line in the ledger. A chat reply alone is not a record, because the chat is the first thing that gets closed.

Numbers get recorded in a file with the build stamp and the row count beside them, or they mean nothing a week later.

## Pass five: the list renews itself

Every job ends with one line: the next job it revealed. A durability test that finds a half-write names the next case to try. A coverage gap names the file that needs the check. That way the list cannot go stale, and an idle agent always has one job after this list runs out.

## Pass six: what is out of bounds even when idle

No formatting sweep, no rename for taste, no dependency upgrade, no mass edit across files, no new documentation page that repeats an existing one, no test that only asserts what the code already does, no feature nobody asked for. Kim reads a large diff as a risk, and she is right.

## Tier A — look, measure, write one file

1. **Done 2026-12-17.** Walk every screen at 390 and 1280 wide. Done when one file names the worst screen, the exact words on it, and why it is the worst. Proved by `docs/agent/findings/EVERY_SCREEN_390_1280_2026-12-17.md` at 390 × 844 and 1280 × 900 on production keeper build `assets/index-CndMgy28.js` (commit `1576d55a`, built `2026-12-17T06:44:10.449Z`, base `/`): all 11 keeper routes plus Getting Started steps 1–3 and the main dialogs/states walked with the Rabbit sample herd; worst screen is Pedigree — 14 card detail lines cut `oz` (`NZR-N301 · Red · 10 lb 4 …`) at both widths, and 30 elements outside the 339 px chart viewport (1,074 px content) at 390; smaller clipping on Development, Home, Dashboard, animal record, animal editor, Settings and the Blank Template dialog. Next job revealed: none named; the Pedigree card clip and 390 tree crop are candidates for a Tier B fix.

2. **Done 2026-12-17.** Reflow at 200 and 400 percent zoom on every screen that changed this week. Done when each clipped control is named with its screen. Proved by `docs/agent/findings/ZOOM_REFLOW_200_400_2026-12-17.md` at 200% (640 × 512 CSS at 2x) and 400% (320 × 512 CSS at 2x) on production keeper build `assets/index-Cnt-SPf0.js` (commit `44627bae`, built `2026-12-17T07:28:20.160Z`, base `/`): every screen that changed this week plus shared dialogs/states walked with the Rabbit sample herd; 30 clipped controls at 200% and 55 at 400%, each named with its screen and exact words — most on Settings all sections open (8 / 15), Edit animal (6 / 3), Import / Export Hub (2 / 4), Development (4 / 4), Add Rabbit (2 / 4), Herd 400 (7 card buttons), Dashboard (2 / 2), Animal record (2 / 3), Bench 400 (3), Breeding (1 / 3), Log Kindling (1 / 2), Birth Certificate preview (1 / 2), Tasks add form (1 / 1), Getting Started step 1 400 (1), Pedigree 400 (1); hidden changed modules unreachable and excluded. Next job revealed: none named; the clipped controls are candidates for a Tier B fix.

3. **Done 2026-12-15.** Phone width on the pedigree, certificate and print preview. Done when the file says what a keeper loses at that width, and whether it is one page or more. Proved by `docs/agent/findings/PHONE_WIDTH_PEDIGREE_CERTIFICATE_PRINT_2026-12-15.md` at 390 × 844 on production build `assets/index-Chh37PXg.js` (commit `bafa7ada`, built `2026-12-15T15:45:30.995Z`): the page never scrolls sideways, but the subject picker clips `Doe`, both dialog titles clip their last word, the chart opens on 3 of 15 cards, previews render the smallest text at about 3 px, and 16 of 16 Pedigree controls and 8 toolbar buttons in each dialog miss 44 px; the formal certificate and the 3G blank template each print one page (the 6G blank template also fits one page at 38%, as its warning says). Next job revealed: none named; the 12 open rows are design and wording calls for Bo or Kim.

4. **Done 2026-12-15.** Every empty state. Done when the file lists each screen whose empty state does not say why it is empty and what to do next. Proved by `docs/agent/findings/EMPTY_STATES_2026-12-15.md` in headless Chromium at 390 × 844 and 1280 × 900: 32 empty states on 11 screens, 24 pass and 8 fail, plus three branches that could not be reached; rows 7, 18 and 26 were fixed in `c21c7643e` and the rest are named with their screen and words. Next job revealed: none named; the remaining failing rows are wording fixes.

5. **Done 2026-12-15.** Every error message a keeper can reach. Done when each one that is not a plain sentence with a way out is named with the screen. Proved by `docs/agent/findings/ERROR_MESSAGES_2026-12-15.md` at 390 × 844 and 1280 × 900: 95 keeper-reachable error messages are named, 27 reached in a browser with screenshots and 68 read from source, and 29 are not a plain sentence with a way out. Next job revealed: none named; the 29 failing messages are wording fixes.

6. **Done 2026-12-15.** Tab order and focus on the add-animal form. Done when the file names every stop that is out of order or invisible. Proved by `docs/agent/findings/ADD_ANIMAL_TAB_ORDER_2026-12-15.md`: 82 unique Tab stops at 1280 × 900 and 390 × 844, all visible when focused; the breed list adds 57 option buttons so Tab takes 59 presses from `Breed` to `Variety / Color`; `Register Rabbit` opens focus on `Close modal`, and an emulated phone keyboard hides `Dam (Doe)`, `Sire (Buck)`, `Weight (decimal lbs)` and `Cage / Pen Location` behind the footer. Next job revealed: none named; the three focus and keyboard defects are separate fixes.

7. **Done 2026-12-17.** A new keeper's first ten minutes: import, add, breed, weigh, print, export. Done when the file lists every point where a keeper would stop and ask a question. Proved by `docs/agent/findings/NEW_KEEPER_FIRST_TEN_MINUTES_2026-12-17.md` on fresh `origin/main` `3cb8c957f631a1ce926f59605dc0c7c8cc94276c` (`assets/index-CVsTflH3.js`, `dev: false`): walked all six flows for real on one fresh workspace (3-animal CSV import, `Maple` added, Cedar × Clover bred, Clover weighed 5.5 lb, `pedigree-CP-1.pdf` saved, `Complete Archive (.ZIP)` and Herd Records CSV exported); 18 stopping points with exact words and novice guess vs truth; primary 1024 × 659 with key screens rechecked at 390 × 844; post-export `Protected & Current` confirmed; no app code or copy changed. Next job revealed: none named; the open wording and visual defects are separate jobs.

8. **Done 2026-12-16.** The same walk with the network cut and storage near full. Done when each stall is named with the screen and what the keeper saw. Proved by `docs/agent/findings/JOB_8_NETWORK_AND_FULL_STORAGE_2026-12-16.md` and `docs/agent/state/job-8-network-and-full-storage-2026-12-16.md` on fresh `origin/main` `10664298f` (audit build `assets/index-CdbpkXMJ.js`): the network-cut run had no stalls and reloaded offline in 137 ms; with storage loaded by `Find the edge` (41,074 rows, 2.0 GiB written, about 2.4% of quota, so the device was not near full), two saves stalled about 8.0 s (`Save Entry`) and 9.5 s (`Log Rabbit Breeding`) with a visible spinner and no lost typing; the slow saves were fixed in `5c9221a2c` (`docs/agent/findings/SLOW_SAVE_LOADED_STORE_2026-12-16.md`), and repeating the near-full walk on a smaller-quota phone stays an open decision for Bo or Kim. Next job revealed: `SLOW_SAVE_LOADED_STORE_2026-12-16.md` measured and fixed the two slow saves.

9. **Done 2026-12-16.** Messy data in, clean data out: duplicate tags, blank names, mixed date formats, one Evans file, one Everbreed file, one calendar file. Done when every wrong result is a defect with its input file attached. The Evans and Everbreed files are ours, not real exports (`docs/fixtures/import-samples/README.md`), so the result can prove the reader and never the import claim. Proved by `docs/agent/findings/MESSY_DATA_2026-12-16.md`, the invented fixtures under `docs/fixtures/import-samples/messy-2026-12-16/` and 28 screenshots under `docs/agent/state/messy-data-2026-12-16/`, walked at 390 × 844 on the live preview `https://askkim.github.io/A3-5/` (build `assets/index-Dx8aQzjY.js`, commit `b4c1ef55`, built `2026-12-16T11:36:03Z`) after first-run Rabbit sample setup, on fresh `origin/main` `81c95cd02`: six new defects `MESSY-1` to `MESSY-6` — `same-name-no-tag.csv` merges two Echo rows into one with `Left out: 0 rows`, `duplicate-tags.csv` turns rabbits into Cat because `duplicate` contains `cat`, `calendar-defects.ics` silently drops a no-SUMMARY and an unclosed VEVENT, saves a timed UTC entry as `Bred 2026-12-22T14:30:00Z · Due Unset` with no chores, and counts an impossible `20261232` date as `date window left out`, and `number-as-word.csv` stores Sex `3` as `Unknown` silently; right results: duplicate tags kept and warned, blank name named after its tag and counted (the `1 rows` wording is already on record), mixed dates read month-first with a warning, Everbreed 4 animals and 4 links with `Rabbit ID` and `Date Acquired` named not imported (known sample-purge `0 parent links`), Evans `.XPEDX` refused cleanly, folded SUMMARY and escaped punctuation handled; docs, fixtures and screenshots only, no code or copy changed.

10. **Done 2026-12-16.** Delete and restore at each step. Done when the file shows the counts a keeper is shown beside the counts that are true. Proved by `docs/agent/findings/JOB_10_DELETE_RESTORE_COUNTS_2026-12-16.md` and `docs/agent/state/job-10-delete-restore-counts-2026-12-16.md` on fresh `origin/main` `25648a09c` (keeper build `assets/index-DbhMS5WQ.js`): seven steps walked at 390 × 844 with true counts read from the stored SQLite file; archive/restore, full backup replace, safety snapshot and task `Undo` matched, while delete leaves a counted stub in Archived (`Maple is gone for good` vs 5 stored rows), the pairing count does not go down, batch delete says `With them: none` after clearing two weights, and restore says `Restored 1 animal` while the weight and care log stay gone; open wording calls are listed for Bo or Kim. Next job revealed: none named; the wording gaps are for Bo or Kim.

11. **Done 2026-12-16.** One active module, one record, followed end to end. Done when every seam where two modules disagree about a field is named. Proved by `docs/agent/findings/MODULE_SEAMS_2026-12-16.md` and its state folder `docs/agent/state/module-seams-2026-12-16/` on fresh `origin/main` `d4e760e19` (audit build `assets/index-CEBDjok1.js`, `builtAt 2026-12-16T10:37:32.382Z`, `dev: false`; live preview `https://askkim.github.io/A3-5/` served keeper build `assets/index-BIkf6OoB.js` at `17cf3c13` and ran the first-run sample herd but hides Shows, E-Legs, Reports and Cages): one animal **Copper Creek Firestorm (NZR-201)** followed through Herd → record and Edit → Breeding → Weights and care journal → Tasks → Shows/E-Legs → Reports → Export/CSV → Pedigree at 390 × 844 and 1280 × 900, with a field table and 34 screenshots naming nine seams: `SEAM-11-1` legs 3 on record/E-Legs/Edit/CSV vs `+1 Leg` on Shows and `2 Legs` on the show card; `SEAM-11-2` Grand Champion number `GC-NZR-201` beside `GC #NZR-201` on one record card, `Grand Champion #GC-NZR-201` on Show Honors and E-Legs, `GC: NZR-201` on Pedigree; `SEAM-11-3` breed+variety merged `New Zealand Red` on Herd and record header vs `New Zealand` / `Red` split in Edit, Reports and CSV and breed omitted on Pedigree; `SEAM-11-4` Edit `Weight (decimal lbs)` `10.25` beside unit `lbs / oz` vs `10 lb 4 oz`; `SEAM-11-5` breeding row title Dam × Sire vs note/certificate/toast Sire × Dam; `SEAM-11-6` parent `[Archived]` on record/Edit vs `Status Retired` in Reports and CSV; `SEAM-11-7` six cage labels and keeper hidden record/Edit field vs CSV `Cage_Location`; `SEAM-11-8` birth date ISO / US numeric / written; `SEAM-11-9` tattoo/tag label only. Open for Bo or Kim: the leg-count rule already in the owner register, the breed+variety display and GC number format, the weight label, pair order and Archived vs Retired. Next job revealed: idle-work job 13 (the QR handoff), still open.

12. **Done 2026-12-16.** After a stress run, does every reader agree, and does Clear take only its own rows? Done when the reading counts from each screen are written side by side. Proved by `docs/agent/findings/COUNTS_AFTER_STRESS_2026-12-16.md` and its state page `docs/agent/state/job-12-counts-after-stress-2026-12-16.md` on fresh `origin/main` `6e538710` (audit build `assets/index-Plo9lZ8K.js`): one Storage Stress Small run wrote 361 rows and every screen read it without a reload, but the totals differed by scope — Storage Stress marked 361 (300 animals + 30 litters + 30 photos + 1 species row), Home and Settings → Storage 363 saved records (whole workspace), species hub Storage Stress 300 (300 active) / Delete All 360, Herd Active (300), Reports 300 rows; Rabbit hub 3 (2 active) vs Herd Active (2) / Archived (1) vs Reports `Filter: All · 2 rows` (active-only roster); Economics Per Litter (30) / Per Animal (0); Storage 30 photos / 363 saved records. Clear reported `Removed 361 rows`, `Rows Clear will remove now: 0`, and `Only rows with the stress- prefix were touched.`; all 3 real rabbits survived (Keeper One opened, Keeper Three in Archived) and saved records fell 363 → 3 with photos 30 → 0. Open for Bo or Kim: Reports `Filter: All` wording, one vocabulary for records vs animals and the 360 vs 361 species-row difference, and whether synthetic stress animals keep generated `legsCount`.

13. **Done 2026-12-16.** The QR handoff: what a buyer receives and what the importing phone shows. Done when the file says what arrives, what is missing, and at what generation count it stops. Proved by `docs/agent/findings/QR_HANDOFF_2026-12-16.md` and `docs/agent/state/job-13-qr-handoff-2026-12-16.md` on fresh `origin/main` `11d57db23`: share cards at 3, 5 and 8 generations hold 14, 38 and 45 ancestors and open offline, but the same single QR at every depth points to a local profile URL and carries no pedigree data; it does not stop at any depth (`PEDIGREE_QR_GENERATIONS = 3` is not read by `shareablePedigreeCard.ts`), a fresh buyer phone lands on Getting Started, a phone with its own workspace gets a 5-second not-found banner, and a fresh phone offline gets `ERR_INTERNET_DISCONNECTED`; open scope questions are listed for Bo or Kim. Next job revealed: the cage-card and 8-up QR path uses the same `buildAnimalProfileDeepLink` builder (`thermalCageCard.ts`, `batchPrint.ts`); walk that handoff when `qr-codes` is turned on.

14. **Done 2026-12-16.** What works with no network at all, and what fails with a message that explains itself. Done when both lists exist. Proved by `docs/agent/findings/OFFLINE_INVENTORY_2026-12-16.md` and its screenshots `docs/agent/state/offline-inventory-2026-12-16/` on the published keeper preview at `https://askkim.github.io/A3-5/` (build stamp `assets/index-BIkf6OoB.js`, commit `17cf3c13`, built `2026-12-16T09:41:51Z`) at 390 × 844 and 1280 × 900 with the network cut after one online load: 13 of 16 named routes work offline (Home, Herd, animal record, add animal — `Clover (OW-3) saved.`, breeding — `Logged Hazel × Bramble and cascaded 6 chores.`, weights/care journal — `Weight Check logged.`, Tasks, Pedigree, print preview, Import/Export hub — ZIP download and calendar `.ics` review, Settings, Storage, calendar import), QR handoff works only with hidden `qr-codes` switched on (`Batch Print — QR Cage Cards (8-Up)` rendered offline), Reports and Economics are not switched on in this keeper build (`Reports is not switched on in this build.`), and no route itself failed offline; three defects recorded and not fixed: `OFFLINE-1` Settings `Check for update` offline says `· up to date · checked just now`, `OFFLINE-2` Startup Recovery Guard purges cached offline bundles with `Next step: Reload now` that cannot fetch clean files offline, `OFFLINE-3` `Install app` offline gives no words; 35 screenshots.

15. **Done 2026-12-16.** The three most expensive standing checks: what each protects, and which protects nothing. Done when a removal is proposed with its evidence. Proved by `docs/agent/findings/STANDING_CHECK_COSTS_2026-12-16.md` and `docs/agent/state/standing-check-costs-2026-12-16.md` on fresh `origin/main` `ed12a6ca1`: `verify:coverage` 223.47 s, `verify:merge-integrity` 90.06 s and `verify:reflow-browser` 56.22 s are the three most expensive; each whole check has a dated catch, while the coverage floor inside `verify:coverage` has none and is the one proposed removal or cheapening, with three proposals written and nothing changed. Next job revealed: an approved cheapening becomes a separate job with its own branch and before/after measurements.

16. **Done 2026-12-16.** One cheap check that would have caught a defect found this week. Done when the check exists and fails on the old code. Proved by `docs/agent/state/cheap-check-calendar-window-2026-12-16.md`: the test `keeps fetched Google ISO date-time entries in the day window and still drops outside entries` in `src/domain/__tests__/calendarImportMatching.test.ts` (commit `77f97c149`) failed on pre-fix `945f1f4ae` (1 failed of 32) and passes on current main (32 of 32), pinning defect `CALENDAR-PICKER-COPY-1`. Next job revealed: none named.

17. **Done 2026-12-16.** Repeat questions an agent asked that a file should have answered. Done when each question has a file, and `AGENTS.md` links it. Proved by `docs/agent/state/repeat-questions-2026-12-16.md`: ten repeat questions from the ask files, wire and state/findings pages, each with its answering file and heading — nine were missing only a link or pointer (the wake-card shape in `docs/agent/team/wake/README.md`, wire sign-off in `docs/agent/team/WIRE_HOWTO.md` § Who signs where, ceiling re-record and number base in `docs/agent/rules/MEASURING.md`, hidden field homes in `docs/agent/rules/MODULE_FIELD_HOMES.md`, the keep-off list in `docs/agent/state/MODULE_KEEP_OFF.md`, and the job 12 roster, job 8 slow-save and job 19 ARBA badge questions answered by later fix pages), and one added a dated answer paragraph to `docs/agent/rules/MEASURING.md` (hidden modules are not cut for audit room; the 2,007 KiB dev-only weight is not a target). `AGENTS.md` §1 links the page and the standing answer files; docs only.

18. **Done 2026-12-17.** One untested area given a deterministic check, with a failing case first. Done when the check fails before the fix and passes after. Proved by `docs/agent/findings/UNTESTED_AREA_BACKUP_WORKER_2026-12-17.md` on fresh `origin/main` `0df4f93b8`: defect `BACKUP-WORKER-HALF-1`, a cut-short JSON backup through the real archive worker path; the worker failure reply dropped `SyntaxError`, so the client rebuilt a plain `Error` and the restore door could not say `is only half a backup`. Two tests failed first (`expected ... to match object { errorName: 'SyntaxError' }`; `expected Error: Unexpected end of JSON input to be an instance of SyntaxError`) and passed after the worker reply keeps `errorName` and the client rebuilds `SyntaxError`; 95 focused tests pass, `npx tsc --noEmit` exit 0, `npm run verify:gates` PASS, `npm run build` exit 0, `npm run verify:bundle-budget` PASS for both trees; no gate, ceiling or budget changed. Next job revealed: none named.

19. **Done 2026-12-16.** The defect list swept for anything marked done without a check. Done when each one says whether a keeper could still hit it. Proved by `docs/agent/findings/DONE_WITHOUT_CHECK_2026-12-16.md` and `docs/agent/state/done-without-check-2026-12-16.md` on fresh `origin/main` `fc3e775c1`: 25 closed items swept; 1 is still hittable (`ARBA Reg (15)` on the Pedigree chart toolbar — the wording decision row `2026-12-14-arba-reg-badge-names-the-thing` is not applied in `PedigreeCanvas.tsx:193`), 6 are closed with no check but handled by code, and 18 are proved closed by existing checks. Next job revealed: put `2026-12-14-arba-reg-badge-names-the-thing` to Bo or Kim (change the chart button wording with a red-first test, or retire the row), then re-sweep the 2026-12-16 landings.

## Disability and touch

20. **Done 2026-12-16.** Screen reader on, one flow walked. Done when every control that reads as a number, a letter or nothing is named. Proved by `docs/agent/findings/SCREEN_READER_FLOW_2026-12-16.md` and its 10 screenshots in `docs/agent/state/screen-reader-flow-2026-12-16/` on live preview build `e60b7ec8` (`assets/index-Ds7I8yup.js`, built 2026-12-16T10:41:54.836Z), walked at 390 × 844 on fresh `origin/main` `d4e760e19`: Species Hub → Herd → Add Rabbit → sample-before-add dialog → Add Rabbit Record (both optional panels and Breed list open) → saved `Screen Reader Walk` (`Active (12)`); 310 control occurrences, 0 number-only controls, 0 empty control names, 2 letter-only weight unit options (`g`, `kg`), 7 defects `SR-1` to `SR-7` with proposed names; docs and screenshots only.

21. **Done 2026-12-15.** Tap targets and contrast at phone width. Done when every control a thumb would miss is named with its size. Proved by `docs/agent/findings/TAP_TARGETS_AND_CONTRAST_2026-12-15.md` at 390 × 844 in the production keeper build: 246 distinct controls under 44 px on at least one side (269 occurrences across 22 screen states) and 17 contrast failures (6 text, 11 placeholder, 0 icons below 3:1); follow-up fixes landed in `9cec1c654` and `5a0fdb01d`; hidden modules were not measured. Next job revealed: an audit-build pass over the hidden modules the keeper build omits.

## Finding things

22. **Done 2026-12-16.** One animal among 2,000, by tag, by name and by tattoo. Done when the tap count for each route is written, and the no-result search says so. Proved by `docs/agent/findings/ONE_ANIMAL_AMONG_2000_2026-12-16.md` and `docs/agent/state/one-animal-among-2000-2026-12-16.md` on fresh `origin/main` `10664298f` (keeper build `assets/index-B49vioCb.js`): at 390 × 844 and 1280 × 900 every route found `Bulk Rabbit 1500` as the first row in 2 taps plus typing to the row and 3 taps to the record; 16 keystrokes by name, 6 by tag or tattoo (one stored field) and 10 by registration; `No rabbit records match this filter.` with `Clear Search “zzz-no-such-rabbit”`; 46 screenshots. Next job revealed: none named; three keeper-facing rows were left open.

23. **Done 2026-12-16.** One thing, two names: every keeper-facing term that means the same thing in two places. Done when the pairs are listed with the screen of each. Proved by `docs/agent/findings/ONE_THING_TWO_NAMES_2026-12-16.md` and `docs/agent/state/one-thing-two-names-2026-12-16.md` on fresh `origin/main` (`90ff630dd`, keeper build `assets/index-u8sLUt8e.js`): 23 pairs across 17 screens and 34 screenshots, 9 harmless and 14 misleading, worst three Archived/Retired/Cull, weight decimal lbs vs lbs/oz, and Kindling/Litter/Kits/Offspring; every wording choice is left open for Kim. Next job revealed: none named; the wording choices are for Kim.

## When it goes wrong

24. **Done 2026-12-14.** A V1 or V2 backup. Done when the app refuses it in one clear sentence, names the reason, and a check proves the refusal. There is no migration path, by Kim's decision. Proved by `assertSchemaNotFromBefore`, which refuses a file older than `OLDEST_READABLE_BACKUP_SCHEMA_VERSION` (v3) on all three backup readers — the JSON backup, the vault envelope and the cold-store bundle — with one sentence naming the schema the file was written in and the oldest this build reads. The checks are `refuses a v1 JSON backup in one sentence that names the reason` and `refuses a v2 vault envelope, and still restores a v3 one` in `src/domain/__tests__/schemaStampGuard.test.ts`; before the guard, both failed and a v1 file imported with defaulted fields. Open loose end: the sentence was proved by a throw and never seen on the restore screen, so nobody has read it there yet.

25. **Done 2026-12-14.** After a crash: a plain record a keeper could send, with no terminal. Done when a keeper can reach it in the app and the file it produces is readable. The crash screen offers `Download .ZIP` of the support bundle, `Logs Only (.TXT)`, and a mail draft (`src/components/CrashErrorBoundary.tsx`); the bundle is built by `src/domain/supportBundle.ts`, and `src/storage/__tests__/supportBundleRedaction.test.ts` proves it carries no address, phone number, path or passphrase.

26. A real diagnostics log from a phone, top three repeating errors fixed. Done when each fix has the error it removes and a check.

## At real size

27. **Done 2026-12-17.** 5,000 animals and 5,000 photos. Done when the first screen, the herd list and one search are timed and the numbers written with the build stamp. Proved by `docs/agent/findings/AT_REAL_SIZE_5000_ANIMALS_5000_PHOTOS_2026-12-17.md` on fresh `origin/main` `67d1228b5` production keeper build (`assets/index-BIT14fWI.js`, `builtAt 2026-12-17T09:08:39.152Z`, `dev: false`): 5,000 Active Rabbit animals and 5,000 1 × 1 PNG photo records at `Stored Photos 5000 photos · 332.0 KB`, SQLite 3,997,696 B; shared Ubuntu 24.04 Linux host, 4 CPUs, 7.8 GiB RAM, headless Chromium 159, 1280 × 900; median first screen 556 ms (544–576), Herd list 419 ms (411–425), search `Bulk Rabbit 3500` 147 ms (135–200), 0 errors; generated herd and all scratch removed; no code, copy, gate or budget changed. Next job revealed: none named; timings are desktop headless only and photo files were 1 × 1 placeholders.

28. The installed app left idle for a day on a charged phone, then the diagnostics page read. Done when the memory line is written for each day.

## Where things live

29. **Done 2026-12-16.** The data dictionary: every field, which module owns it, where it is stored. Done when the file exists and one seam from job 11 is easier to see against it. Proved by `docs/agent/findings/DATA_DICTIONARY_2026-12-16.md` and its state page `docs/agent/state/DATA_DICTIONARY_2026-12-16.md` on fresh `origin/main` `a43235e35`: 628 field rows across 23 SQLite tables (schema v18, 465 columns), including JSON keys, type-only fields and 24 browser-store keys (652 rows total), with keeper names, owning module, SQLite table and column, backup/CSV/restore/migration survival and screens spot-checked in the live preview at 390 × 844; prior flags re-checked — 7 orphans found then assigned by Kim's 2026-12-16 decision to their table owners (0 `NONE` rows now), 300 hidden-module field rows, 13 rows over 7 stored fields dropped on restore (defect `DD-RESTORE-1`, not fixed in this branch), 410 rows with no CSV (earlier brief said 412; corrected), 28 rows with no SQLite column or never written (earlier brief said six; corrected, recorded internal); `SEAM-11-1` legs and `SEAM-11-2` Grand Champion number accepted with `herd` as one owner and one shared Grand Champion display format; 9 decision rows added to `docs/decisions/decisions.json`; 8 removal candidates listed and kept; docs-only checks pass.

## Durability — the app must never half-write

30. **Done 2026-12-14.** Close the tab during a save, an import and a backup, then reopen. Done when each of the three opens in either the old state or the new one, and the file says which. Proved by `docs/agent/findings/DURABILITY_KILL_POINTS.md` and its harness `src/storage/__tests__/durabilityKillPoints.test.ts` (18 checks): kill points 1, 2 and 3 are the save, the import and the backup export, each with what the reopened app showed.

31. **Done 2026-12-14.** Fill the disk to the edge, then add an animal. Done when the app says what happened, keeps what it had, and gives a way out. Proved on `docs/agent/findings/DURABILITY_KILL_POINTS.md` under *Job 31 — the full disk*: every primary-image write is refused with `QuotaExceededError`, the save stops at the write, the three animals reopen and no fourth does, and the same animal saves once there is room. The check is `the full disk — refuses the save, keeps the complete old herd, and saves the same animal once there is room` in `src/storage/__tests__/durabilityKillPoints.test.ts`, with `says the device is full when an animal cannot be saved, and gives a way out` in `src/hooks/__tests__/pauseReportingAndHeapCeiling.test.tsx`. No app code changed: the store already did this, and the proof was what was missing.

32. **Done 2026-12-14.** The same workspace in two tabs, edited in both. Done when the file says exactly what each tab shows and whether one silently wins. Proved by `docs/agent/findings/TWO_TABS.md`: a save in one tab appears in the other with no reload, both tabs' different animals survive because every write syncs under the cross-tab lock first, and the same animal edited in both ends as the later save's version — a silent whole-record win, now pinned by `shows a silent last-write win when the same animal is edited in two tabs` in `src/storage/__tests__/crossTabLockAndReload.test.ts`. Not proved: two real browser windows, the OPFS lane, and an open editor form holding unsaved text.

33. **Done 2026-12-14.** Save twice fast; submit a breeding twice. Done when no duplicate row appears, or the duplicate is a defect with its check. Proved by the checks `keeps one row when Save is pressed twice quickly` and `keeps one breeding row when the same submission is written twice` in `src/storage/__tests__/durabilityKillPoints.test.ts`.

34. **Done 2026-12-14.** Change the phone's date and time zone, then add a breeding and a weight. Done when every date that moved is listed. Proved by `docs/agent/findings/DEVICE_CLOCK_AND_ZONE.md`, measured on the real helpers in three zones: the day a new weigh-in or breeding starts on moves with the phone's own day (`2026-12-14` in UTC, `2026-12-13` in Los Angeles at `02:00Z`), its due date moves only because that day moved, and the time stamps follow the clock but never the zone. A saved plain day is pinned to UTC and never slides.

35. **Done 2026-12-14.** Restore a backup onto a phone that already has a workspace. Done when the app says before it acts whether it merges, overwrites or refuses. Proved by `docs/agent/findings/RESTORE_ONTO_A_WORKSPACE.md`: the preview names the mode, the replace impact counts the local animals not in the backup and promises the safety backup that the replace path really takes, and a refused file writes nothing. The missing proof was the replace warning — every fixture had 0 local animals at risk — now pinned by `names the local animals a replace would drop, and the safety backup, before it acts`. One defect fixed: a whole backup refused for its schema was called "only half a backup", and the new refusal check failed on it before the fix. Open: a refusal still names no reason, which is a wording decision for Kim.

36. **Done 2026-12-17.** A backup taken in the middle of a stress run. Done when the file is whole and imports back with the same counts. Proved by `docs/agent/findings/BACKUP_DURING_STRESS_RUN_2026-12-17.md` on fresh `origin/main` `2a5af072a`, audit build `assets/index-BFsBiI2l.js` (`builtAt 2026-12-17T09:27:42.846Z`, `dev: false`, base `/`, all hidden modules, `admin` on in browser; keeper build hides Storage Stress): clicked `Timestamped Full Backup (.JSON)` during Detonate at 20,001 of 23,501 rows (`Writing the rows`, 4.875 s before finish); file 128,171,305 B, whole JSON ending in `}`, 20,000 animals, 2,000 breedings, 1,500 photos, 2 species profiles (23,501 stress rows); imported through Hub Restore / Replace into a fresh workspace (inspector 1.806 s, commit 40.978 s) and after reload read back the same counts; 12/12 checks, 0 console/page errors; shared Ubuntu 24.04.5 Linux host, 4 CPUs, 7.8 GiB RAM, headless Chromium 159.0.8154.6, 1280 × 900, loopback port 42005; no phone, no power loss/process kill, no partial in-flight snapshot (backup file's `exportedAtIsoUtc` was 3.6 s after run end); synthetic stress photos; generated data and scratch removed; no code, copy, gate or budget changed. Next job revealed: none named; a partial snapshot during the first write and a phone killed during backup remain unproved.

37. **Done 2026-12-14.** A deliberately corrupted backup: one byte cut, then the tail cut. Done when both are refused cleanly and nothing is half imported. Proved by DUR-2 on `docs/agent/findings/DURABILITY_KILL_POINTS.md`, with the check `a backup file missing one byte — refuses a byte cut from the end, and a byte cut from the middle`.

38. **Done 2026-12-17.** Kill the app during the database migration, then reopen. Done when it either finishes or falls back, and a keeper can tell which. Proved by `docs/agent/findings/DATABASE_MIGRATION_KILL_2026-12-17.md` on fresh `origin/main` `9819eb66c`, production keeper build `assets/index-CyYfMxAJ.js` (`builtAt 2026-12-17T09:53:24.327Z`, `dev: false`, base `/`, entry sha256 `cee599d7d81f`): SIGKILLed the headless Chrome process while paused inside `applySchemaMigrations` (v17 → v18) before `PRAGMA user_version = 18`/`COMMIT`; disk stayed v17 520,192 B; reopen finished migration in memory with 293 animals / 327 records, no recovery banner, Hub showed `Automatic pre-upgrade snapshot (SQLite schema v17 → v18)`; after saving a workspace-name preference the DB was v18 with `body_condition_scale`, all 8 old care logs 0, counts unchanged, second reopen added no pre-upgrade snapshot; a companion blocked migration fell back to IndexedDB JSON mirror with a visible recovery banner naming the error and 293 animals; 20/20 checks, 0 console/page errors; shared Ubuntu 24.04.5 Linux host, 4 CPUs, 7.8 GiB RAM, Node v24.22.1, Playwright 1.65.2, headless Chrome for Testing 159.0.8154.6, 1280 × 900, loopback port 43138, service workers blocked; no phone/installed PWA/power cut/random-time kill, v17 fixture down-stamped from a real sample workspace, fallback trigger a deliberate schema conflict, migrated DB persists on next save, no dedicated finished banner (normal open plus pre-upgrade line); generated profiles, databases, screenshots, scripts and logs removed; no code, copy, gate or budget changed. Next job revealed: none named; a dedicated finished notice and the separate one-time IndexedDB → OPFS `/db` file copy remain unproved.

39. **Done 2026-12-17 — done condition NOT met as a general guarantee.** An app update arriving during a save. Proved by `docs/agent/findings/APP_UPDATE_DURING_SAVE_2026-12-17.md` on fresh `origin/main` `3c91f9423`, production keeper build `assets/index-CWUSZItw.js` (`builtAt 2026-12-17T10:21:56.190Z`, `dev: false`, base `/`, entry sha256 `3d59c094c5a1`), compared with a same-origin second build `assets/index-BxJQWoYl.js` (`builtAt 2026-12-17T10:31:50.167Z`, marker words only): natural workspace-name save (40 ms) and Add Rabbit save (100 ms) finished before automatic update takeover (`controllerchange` +486 / +687 ms, reload +1,581 / +1,770 ms) and both survived; with the OPFS save close slowed to 3,000 ms, the new worker installed and claimed and the page reloaded at +1,472 / +1,506 ms while the close was still pending, losing the new workspace name `Job39 Slow Lost` and the new rabbit `Job39 Slow Lost Rabbit`; the old database stayed 293 animals, 8 care logs, 520,192 B; an open Add Rabbit dialog did not stop the automatic reload, and the automatic path has no pending-write guard (only the manual `Apply Update & Reload` button checks a dialog); 9/9 measurement checks, 0 console/page errors, `doneConditionMet: false`; shared Ubuntu 24.04.5 host, 4 CPUs, 7.8 GiB RAM, Node v24.22.1, Playwright 1.65.2, headless Chrome for Testing 159.0.8154.6, 1280 × 900, service workers allowed, loopback 43155; limits: slow save injected by wrapping browser OPFS writable close, focus event script-dispatched, loopback same-origin build with same version/schema, no phone/installed PWA/real deploy/manual Apply/periodic check; generated data and scratch removed; no code, copy, gate or budget changed. Next job revealed: none named; job 40 remains open.

40. **Done 2026-12-17.** A file that is not an image, and one that is huge, added as a photo. Done when neither breaks the animal's record. Proved by `docs/agent/findings/PHOTO_NON_IMAGE_AND_HUGE_2026-12-17.md` on fresh `origin/main` `959e2e081`, production keeper build `assets/index-Bb-Tbr5C.js` (`builtAt 2026-12-17T11:48:42.067Z`, `dev: false`, base `/`, entry sha256 `94bd1c70d8564c9e6d24cadea06b737c3ddeea82e49eadff4d3c51991ef4c63c`): text/PDF renamed `.jpg`/`.png` and plain `.txt`/`.pdf` chosen directly were refused with alerts in the Add Rabbit dialog and record gallery, no photo staged or stored; the animal saved, reopened after reload with `Animal Photos (0)`, and the database stayed unchanged; a 36.01 MB 4096 × 3072 PNG was accepted and stored as a 1280 × 960 WebP of 450,540 B through both paths, survived reload with `Animal Photos (1)` and `Stored footprint: 440.0 KB · Saved 99% (from 36.01 MB)`; a 55 MB file was refused by the 50 MB limit and 20,000 × 300 / 12,000 × 8,500 (102 MP) PNGs by the 16,384 px / 100 MP limit, and the records saved and reopened with 0 photos and intact databases; done condition MET; one minor wording defect recorded, `PHOTO-GALLERY-DIM-1` (record gallery shows generic decode/HEIC hint for a huge-dimension PNG instead of the pixel limit); 0 console/page errors; shared Ubuntu 24.04.5 host, 4 CPUs, 7.8 GiB RAM, Node v24.22.1, Playwright 1.65.2, headless Chrome 159.0.8154.6, 1280 × 900, loopback 43156; headless file input set directly, no phone/PWA/native picker, synthetic PNGs, Startup Recovery Guard keys cleared; generated files and scratch removed; no code, copy, gate or budget changed. Next job revealed: none named; job 41 remains open.

41. The fire drill: back up, wipe, restore, compare counts. Done when the counts and the phone are named.

42. The app left open three days, memory read each day. Done when the three readings are written and the trend named.

## The network drop

The app has Manual App Offline Mode, a switch in Development backed by `src/storage/storageProtection.ts`, that holds network actions locally and stops updates. Almost nothing has been tested against it.

43. Offline mode on, a keeper's day walked: breeding, a litter, weights, a photo, print, export. Done when every stall and every message is written.

44. With the switch on and a newer build deployed, the app must not update; off, it must update once. Done when both are observed and written.

45. With the switch on, nothing reaches the network. Done when each thing that still does is a defect with its request named.

46. Airplane mode in the middle of a save. Done when the file says which action loses what was typed, and whether the app admits the save failed.

47. Offline cold boot: one online load, airplane mode, force-close, reopen. Done when the app opens fully and a keeper can add an animal and print.

48. Network back after a queue. Done when anything that arrived twice is named.

## Reusability — the engine promise

49. A second consumer that is not a pedigree: a script that opens a backup and prints the breeding due list or the species roster. Done when it runs from a fresh checkout and the engine changed not at all.

50. The empty-repo test: the engine folder in a fresh repository, used there with nothing else. Done when every file it needed is listed, and the docs either said so or are corrected.

51. The stranger test: the engine docs followed word for word. Done when each break is named with the line that broke.

52. English keeper-facing sentences inside the engine. Done when each is counted and its file named.

53. Every browser global on the engine's import graph. Done when each one either goes through the platform bridge or is named with what it needed.

54. The engine with zero dependencies, or the list of what it needs and why each is unavoidable. Done when the list is written.

55. A backup with a bumped schema version. Done when the engine refuses a newer one in a clear sentence and still reads its own.

56. The licence travelling: SPDX header on every file and the dual-licence text in the copy. Done when a copy is checked file by file.

57. Add one field to a model in the copy, and count the files that must change. Done when the number is written: that is the real cost of reuse.

58. The engine's vocabulary: how many of its names are about animals, and how many are general. Done when the count is written with examples of each.

59. Could one record type hold a subject that is not an animal? Done when the file says what is animal-shaped about the model, and whether that is the model or only the screens.

60. The engine's tests, run outside this repo's harness. Done when they pass or the harness they need is named.

61. A data version policy at engine level, not only the backup schema. Done when what it refuses and what it promises are both written.

62. Locale and time assumptions: US dates, a time zone, 12-hour clocks, English month names. Done when each is named with its file.

63. How a stranger obtains it: a release, a tag, a folder. Done when the route is named and so is what happens when the engine changes under them.

64. The contribution path: the dual-licence grant a contributor must make. Done when the file exists or its absence is written as the reason a company would decline.

65. A page written for a novice's AI assistant: what to point at, in what order, what never to touch. Done when a stranger's first hour is covered by it.

66. Two targets, one source: current Node and a browser bundle. Done when each is run and anything that works in only one is named.

## The module charts, added 2026-12-13

67. Every row in the Admin module chart says what hiding that module removes. Done when one row is tested against the build: hide it, build, and confirm the screen and its chunk are gone.

68. The follow chart: hide breeding and confirm the growth lab leaves with it; hide admin and confirm prompts, suggestions, workflows and the helper leave. Done when both are observed and written.

69. Every module marked tested in the chart driven by its suite once, on a clean checkout. Done when any module whose suite does not actually drive it is named.

70. The keeper build's menu read against `MODULE_STATUS`. Done when every screen a keeper sees has an `active` word, and every `hidden` word has a reason line. `npm run verify:keep-off` already holds the keep-off list (`docs/agent/state/MODULE_KEEP_OFF.md`) to its word and its reason; this job is the wider sweep of every hidden module.

## Where to stop

These are the jobs that look like idle work and are not: changing a coverage ceiling, adding a storage lane, renaming a public term, touching the scorecard prompts, moving the live site, or anything that decides what V3 contains. Those are Kim's.

## Found by the durability job, 2026-12-13 23:15

DUR-1: on a browser whose OPFS handle has no `createWritable`, a save truncated the database before writing, so a kill mid-save destroyed the last good image. Fixed: the previous complete image is kept beside the file on that lane and read only when the primary is short. Check proves it.

DUR-2: a backup with its last byte cut off imported without an error, because the missing byte sits in the unused tail of the last page. Fixed: the header check refuses a file shorter than its stated page count.

DUR-3, fixed and proved 2026-12-14. The finding stands as written: a failed import left the imported database in memory, so the next unrelated save could write the imported data. The keeper was told one thing and the app did another. The fix puts the previous database back when the import's write fails, and the two checks are `keeps the keeper’s own herd when a later save follows a refused import` and `keeps the first import’s animals when a second import fails part way` on `docs/agent/findings/DURABILITY_KILL_POINTS.md`. The same job then found and fixed DUR-4, DUR-5 and DUR-6, so that page holds six numbered defects and 18 checks; the next durability job it revealed is job 31, the full disk, which is still open.
