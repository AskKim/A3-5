# Documentation Index

Where to read and where to write. The top-level `README.md` is the front door; this page is the map
for everything behind it.

## PART 1 — FOR HUMANS

What the app is, and how to run it: [the front page](../README.md).

What ships in V3: [V3_SHIPPABLE_SURFACE.md](./V3_SHIPPABLE_SURFACE.md).

What still needs a person before V3: [FRIEND_READY_FLOOR.md](./agent/state/FRIEND_READY_FLOOR.md).

What only you can decide: [the owner queue](../src/domain/humanAttentionRegister.ts).

The rules every assistant follows: [the rules pages](./agent/rules/).

What the walks found: [WALK_FINDINGS.md](./agent/reports/WALK_FINDINGS.md).
## PART 2 — FOR AI / DEVELOPERS

## Read this first

| Document | What it answers |
| --- | --- |
| [`agent/MEMORY_JOGGER.md`](./agent/MEMORY_JOGGER.md) | **Read on every poll.** One line per thing a fresh assistant must never forget — the chat box is a channel, an artifact is scratch paper, the wire is a mailbox, the repo is the record, land with `npm run land`, a guess is declared, a fix names its defect — each line naming the page that says it in full. |
| [`agent/BUDGET_DIRECTIONS.md`](./agent/state/BUDGET_DIRECTIONS.md) | Which build a bundle number came from: the train measures the dev preview (118 chunks, base `/A3-5/`, `devPreview.largestChunkKiB` 372) while a local build measures the keeper (112 chunks, base `/`, 371), why the same 372 KiB passes one and fails the other, and the hole that leaves. |
| [`agent/WORKER_UPDATE.md`](./agent/rules/WORKER_UPDATE.md) | `npm run check:worker-update`: builds two versions, serves the first, then the second at the same address, and says whether a reload picks the new build up, whether the old one stays in the cache, which build opens the deep links offline, and what a first visit does when the worker cannot install. Not in the gates, and why. |
| [`agent/DOC_CLAIMS.md`](./agent/rules/DOC_CLAIMS.md) | `npm run check:doc-claims`: reads the docs and the checks' own pass lines and lists every path, `npm run` name, `?route=` value or page they promise that the tree does not have. Not in the gates, and why. |
| [`agent/OFFLINE_DEEP_LINKS.md`](./agent/rules/OFFLINE_DEEP_LINKS.md) | `npm run check:offline-deep-links`: from a real build, opens every deep-linkable route with the network cut and checks the page rendered, the title, the `page-title` heading and that nothing reached the network. Not in the gates, and why. |
| [`agent/NIGHT_RUN_2026-12-13.md`](./archive/agent/NIGHT_RUN_2026-12-13.md) | The night's record: what landed and what it changed for a keeper, what is red at rest and why, the open owner rows with their ids, the tools that now exist, and the numbers with the command each came from. |
| [`agent/CSV_IMPORT_EDGE_CASES.md`](./agent/findings/CSV_IMPORT_EDGE_CASES.md) | The spreadsheet import path on real keeper files: the seventeen shapes that were put through both readers, what each did, and the defects left open for Kim with their checks. |
| [`agent/IMPORT_RECEIPT_WORDS.md`](./agent/findings/IMPORT_RECEIPT_WORDS.md) | After a spreadsheet import, does the keeper see a true account of what landed: every count on that path with its exact words, the three that still name one thing and count another, and the two decisions left (name weights on the merge button; write a dated journal entry) with the facts and a recommendation each. |
| [`agent/DELETE_RESTORE_COUNTS_2026-12-14.md`](./agent/DELETE_RESTORE_COUNTS_2026-12-14.md) | Delete and restore at each step, the count the keeper is shown beside the count the store holds, measured on the real store hook: four gaps (a delete leaves a counted, listed row; that row can be restored as an empty animal; a restore sentence counts every species and every archived row; a post-delete backup restores the marker), the code path behind each, and what was not proved. |
| [`agent/DURABILITY_KILL_POINTS.md`](./agent/findings/DURABILITY_KILL_POINTS.md) | The kill test at a save, an import and an export: what the reopened app showed, the checks, defects DUR-1 and DUR-2 with their fixes, and the build stamp. |
| [`agent/STORAGE_WRITTEN_VS_HELD_2026-12-15.md`](./agent/findings/STORAGE_WRITTEN_VS_HELD_2026-12-15.md) | Why Storage Stress showed 1.3 GiB written and 170 MB held on the same Galaxy A16 run: the counter sums every full-image save (write amplification), the estimate reads current footprint, and both are true. |
| [`agent/STORAGE_STRESS_DETONATE_WHAT_IT_PROVES_2026-12-15.md`](./agent/findings/STORAGE_STRESS_DETONATE_WHAT_IT_PROVES_2026-12-15.md) | What Detonate really writes and proves: 23,501 real rows and a 107.21 MiB OPFS SQLite image in desktop Chromium, but each of the 1,500 photos was a 4-character repeating base64 pattern (32 MiB compresses to 84 KiB in IndexedDB), the 189 MiB promise was a 1.7x-padded estimate, and Clear's 0 B (1.4 MB on the A16) is a whole-site estimate change because the database file keeps its size — with the four measurements, the four hypotheses answered, and the honest fixes. |
| [`agent/EMPTY_STATES_2026-12-14.md`](./agent/EMPTY_STATES_2026-12-14.md) | Every empty state a keeper build can reach, read from source on 2026-12-14: the 35 states checked on 16 routes, the 10 that do not say why the screen is empty and what to do next (worst first, with the exact words and the file), the 25 that pass, the one near-miss, and the modules skipped as hidden. |
| [`agent/SAMPLE_ROW_COUNTS_2026-12-14.md`](./agent/SAMPLE_ROW_COUNTS_2026-12-14.md) | The sample-data card's two equal `327` rows, measured in a browser at 390 px with one species and then two: each species row is its own count (327 and 325), the last row is their sum (652), so the equal rows with one species are correct, plus the file and lines the count comes from. |
| [`agent/SAVE_FAILURE_VISIBILITY.md`](./agent/findings/SAVE_FAILURE_VISIBILITY.md) | Where a keeper can be when a save fails on each screen, the measured distance to the warning at phone width, the two worst screens, and one recommendation with Kim's three options. |
| [`agent/precache-count-132-2026-12-15.md`](./agent/state/precache-count-132-2026-12-15.md) | The dev preview precache count is 132, not the 134 the dev preview block recorded and not 133: the leaked route page and a net entry from the changed chunk set left. The keeper build is 130. |
| [`agent/dev-preview-chunk-count-and-boot-gap-2026-12-15.md`](./agent/state/dev-preview-chunk-count-and-boot-gap-2026-12-15.md) | The dev preview `chunkCount` is a record and now reads 116 after merging main's one-chunk detector fix (five dev preview builds at base `/A3-5/`, range 116–116, with a reason line; 117 on the earlier tip 90eba1239); the boot field (29 chunks against 26 measured) is a ceiling and was left at 29, with the gap and its hidden-set cause written on the page. |
| [`agent/device-capability-detector-one-chunk-2026-12-15.md`](./agent/state/device-capability-detector-one-chunk-2026-12-15.md) | The device-capability detector now ships as one chunk: the 145 B app port shared its chunk name with the 11,719 B detector, so the precache counted both; moving the database-lane wrapper to its own port drops one chunk and one precache entry in both directions with boot unchanged. |
| [`agent/install-hint-android-fallback-2026-12-15.md`](./agent/state/install-hint-android-fallback-2026-12-15.md) | The install reminder now shows on Android browsers that cannot fire an install prompt, with the 18-character fallback `Menu → Install app` replacing the 31-character line; WebViews and in-app browsers stay excluded, and iPhone, prompted Android, native/installed and desktop states are unchanged. |
| [`agent/FRIEND_READY_FLOOR.md`](./agent/state/FRIEND_READY_FLOOR.md) | The short list of defects that would waste a dogfooder's time: 7 that must be true before the V3 tag and 21 that can wait, each with the screen, how bad, and the walk finding or unproven proof it comes from. |
| [`agent/fix-herd-photo-door.md`](./agent/state/fix-herd-photo-door.md) | The animal profile's photo control was 1,142 px down a 390-wide screen, below the first screen; the header now offers `View photo`, which opens the same full-size viewer, measured before and after with `scripts/reachability.ts` and looked at at 390 and 1280. |
| [`agent/landing-backlog-2026-12-14.md`](./agent/state/landing-backlog-2026-12-14.md) | The five finished branches waiting on `main` on 2026-12-14, in landing order: what each one carries, its tip, its gates, the merge it became or the exact reason it stopped, and the one-branch-at-a-time routine that keeps the record current. |
| [`agent/keeper-build-2026-12-14.md`](./agent/state/keeper-build-2026-12-14.md) | The keeper build of `origin/main` `e09c6fa82`, measured on 2026-12-14: entry chunk 381,716 B = 372.77 KiB against its 373 KiB ceiling (236 B left), boot set 1,217,020 B = 1,188.50 KiB against 1,213 KiB, 110 chunks, precache 4,449,769 B = 4,345.48 KiB against 4,488 KiB — every check passes; plus the two warnings, today's 800 B cost and the commands. |
| [`agent/fix-hub-tabs-and-restore-focus.md`](./agent/state/fix-hub-tabs-and-restore-focus.md) | Findings 8, 11 and 12 of the 2026-12-14 keeper walk fixed in the Import / Export hub: one tab stop with arrow/Home/End movement and a `tabpanel` named by the selected tab, a refused backup that puts focus on its own sentence with Merge next in the Tab order, and a Pre-Restore Inspector that scrolls its confirm row into view at 390 and sends `Cancel` back to the door — the failing-first tests, the unchanged bundle figures and the 390 px walk. |
| [`agent/fix-kindling-empty-and-backup-restored-status.md`](./agent/state/fix-kindling-empty-and-backup-restored-status.md) | Findings 2 and 6 (Kindling part) of the 2026-12-14 keeper walk fixed: an empty Kindling herd gets `Nothing to export` and no file, and Backup Status reports a restored backup or local snapshot instead of resetting to `Never exported` — the failing-first tests, bundle cost and 390 px browser look. |
| [`agent/spaghetti-w3-copied-prop-shapes.md`](./agent/state/spaghetti-w3-copied-prop-shapes.md) | Row W3 of the spaghetti-shape residuals plan: CRM draft shapes and helpers plus the calendar modal's props now come from one declaration each; read and merged. |
| [`agent/spaghetti-w6-coat-explorer-allele-options.md`](./agent/state/spaghetti-w6-coat-explorer-allele-options.md) | Row W6 of the spaghetti-shape residuals plan: the Coat Explorer's two allele selects now share one local option renderer; ClientCrmScreen re-scanned and left as wiring only. |
| [`agent/exporter-filename-local-date.md`](./agent/state/exporter-filename-local-date.md) | Finding 6 of the import/export walk: every exporter file name now carries the keeper's local calendar day, not the UTC day that is already tomorrow after 6 PM Central. |
| [`agent/exporter-labels-match-files.md`](./agent/state/exporter-labels-match-files.md) | Finding 6 of the import/export walk: the Formal Pedigree card no longer names PDF and no longer lists `.HTM` twice, every exporter was run to read the file it makes, and a new test fails a heading, badge or button that disagrees with that file. |
| [`agent/wire-number-base-and-direction.md`](./agent/state/wire-number-base-and-direction.md) | Ledger row C1: `npm run verify:wire` now fails an entry that quotes a size without its base and its direction, the entries already on the wire are printed as `LEGACY` lines instead of failing, and the rule lives in `sizeClaimReport` with six tests. |
| [`agent/plan-freshness-commands.md`](./agent/state/plan-freshness-commands.md) | Ledger row B2: `npm run verify:plan-freshness` prints the commands each open plan cites and names an open row that quotes a figure with no command beside it, both as report lines, with the scratch plan that proved the named line. |
| [`agent/hidden-boot-eager-fixture.md`](./agent/state/hidden-boot-eager-fixture.md) | Ledger row C3: `npm run verify:hidden-builds` now judges the boot closure of every hidden build, the rule lives in `hidden-boot-closure.ts` with a fixture test that names an eager import, and the first full run found `ics-calendar` in boot — the task-to-feed adapter moved out of the boot wiring, with the runs that prove both directions. |
| [`agent/ci-unit-test-baseline-hidden-boot-fixture-2026-12-15.md`](./agent/state/ci-unit-test-baseline-hidden-boot-fixture-2026-12-15.md) | Why CI's known-red baseline failed on `35b29e4c6` and two later tips: commit `16b939aff`'s hidden-boot fixture assets sat under `dist/`, were ignored by `.gitignore`, and never reached CI; commit `46ae75784` tracks them with a narrow exception and the suite returns to 7,787 passed. |
| [`agent/ci-unit-test-baseline-backup-refusal-test-2026-12-15.md`](./agent/state/ci-unit-test-baseline-backup-refusal-test-2026-12-15.md) | The next red on the same baseline: `25880e461` gave the newer-version backup refusal its real reason and update step, leaving one stale expectation in `importExportHubBackupRestore.render.test.tsx`; commit `d542a177e` pins the real sentence and keeps the no-preview and no-write checks. |
| [`agent/fix-ics-dialog-focus.md`](./agent/state/fix-ics-dialog-focus.md) | Findings 2 to 6 of the 2026-12-14 keeper walk fixed in the `.ics` review dialog: focus into the dialog with a real Tab trap and an inert page behind, Escape closing it, focus back on `Review a calendar file (.ics)…`, a clean review on reopen, and a plain sentence for a file that is not a calendar — the failing-first tests, the measured bundle figures and the 390 px browser re-walk. |
| [`agent/fix-backup-directions-2026-12-14.md`](./agent/state/fix-backup-directions-2026-12-14.md) | The backup banner sent a keeper to Settings for a `.ZIP` button that lives on the Import / Export Hub, and a refused import or restore file named no reason: every keeper string that names a place for backup, save or restore with the one that was wrong, the four refusal reasons now given (newer version, not a backup, archive that will not open, vault envelope), the failing-first tests, the unchanged entry-chunk bytes and the 390 px look. |
| [`agent/fix-csv-roundtrip-1.md`](./agent/state/fix-csv-roundtrip-1.md) | Defect CSV-ROUNDTRIP-1: the app's own 41-column roster CSV imports back whole — `Updated_At_UTC` is read into the animal's stamp, the three derived columns are recognised and marked rebuilt by the app instead of `Not imported`, a check reads the export's own header list, and a 293-animal round trip compares every column animal by animal. |
| [`agent/fix-f10-3-settings-section-name.md`](./agent/state/fix-f10-3-settings-section-name.md) | The branch that fixes the Settings section a keeper is told to open, `Settings → Backups & Import`, a section that does not exist: the five keeper sentences that named a door Settings does not have, what each became, the check that now catches the next one, and the same-class names left alone because the right answer is a judgement call. |
| [`agent/fix-pedigree-phone-fit-2026-12-14.md`](./agent/state/fix-pedigree-phone-fit-2026-12-14.md) | C11, the pedigree tree at phone width: the opening zoom is decided at `usePedigreeScreenBindings.tsx:952`, which fitted a 902 px five-generation chart into a 339 px viewport and drew the box names at 3.7 px; a phone or tablet (below 1024 px) now opens at the drawn 100% and pans, desktop keeps the fitted view, the `Fit` button is unchanged, the four new tests, and the 390, 768 and 1280 px before/after screenshots. |
| [`agent/row-fix-b-2026-12-14.md`](./agent/state/row-fix-b-2026-12-14.md) | C20, the Bench body-condition control: the 1–5 quick buttons and the `Custom (e.g. 1–9)` box now say which scale each one is for, with the failing-first test, the unchanged entry-chunk bytes and the 390 × 844 before/after screenshots. |
| [`agent/fix-pedigree-order-2026-12-14.md`](./agent/state/fix-pedigree-order-2026-12-14.md) | C11, the other half: at 390 px the pedigree tree sat below the controls card (chart card 508 px, tree viewport 746 px); the phone layout now puts the tree first and the controls after it (184 px and 422 px), desktop keeps controls first, the red-first order tests, the unchanged 380,824 B entry chunk and the 390 px screenshots. |
| [`agent/fix-wizard-2026-12-14.md`](./agent/state/fix-wizard-2026-12-14.md) | The Getting Started wizard's step 3 opened at the page's maximum scroll on a phone, cutting its own header above the viewport; the step now scrolls in from its top with the same 20 px gap, the failing-first test, the unchanged entry chunk, and the 390/1280 before/after look. |
| [`agent/MEASURING.md`](./agent/rules/MEASURING.md) | One command per quoted number, with the base, the direction and the file it lands in. |
| [`agent/RED_TESTS.md`](./agent/state/RED_TESTS.md) | Which tests were red on `main`, what caused each one, and which reds are a worktree artifact rather than the app. |
| [`agent/fix-restore-prompt-stale-count.md`](./agent/state/fix-restore-prompt-stale-count.md) | The state page of the fix for the restore card that read "(20000 prior records)" off an old marker over an empty database: the count now comes only from a vault backup or a non-empty rolling snapshot, the test that proves an empty store shows no number, and the real-device look still owed. |
| [`agent/backup-binder-kinship-lookups.md`](./agent/state/backup-binder-kinship-lookups.md) | The complete backup's printable binder on the 427-animal herd: 39.3 ms of the file-building phase, of which the per-animal kinship walk rebuilt the same 427-entry map 427 times; the two lookups are built once per binder now, 39.3 → 32.4 ms (−18%) and the walk 6.6 → 2.4 ms, with the binder's HTML byte-identical, the entry chunk unchanged and +330 B in the two chunks that carry the binder. |
| [`agent/red-main-seven-tests.md`](./agent/state/red-main-seven-tests.md) | The state page of the job that cleared the red `main` on 2026-12-14: each of the seven named failing tests, which side was wrong (test or code) and what changed, plus the three more red files found in the same run. |
| [`agent/red-main-rule-duplication-sweep-parity.md`](./agent/state/red-main-rule-duplication-sweep-parity.md) | The two red test files that stopped the Pages deploy on 2026-12-14: the docs sort moved rule pages to `docs/agent/rules/`, the rule-duplication gate had stopped scanning that folder and the sweep-parity fixture created the wrong one; the reproduced failures, the fix commit, and the gate results. |
| [`agent/sample-row-counts.md`](./agent/state/sample-row-counts.md) | The sample-data card's row counts: each row is one species' sample records and the last row is the sum, so the two `327` rows with one species are correct (measured at 390 px with two species reading 327 and 325, total 652). |
| [`agent/storage-stress-edge-cap.md`](./agent/state/storage-stress-edge-cap.md) | `Find the edge` extended from 10 batches (7,695 animals, 27,231 rows) to 13 batches (25,973 animals, 93,031 rows) with the first ten unchanged, a stated cap of 100,000 rows or 2.0 GiB written by the run, the cap sentence, the A16 10-of-10 result, the new largest Clear test and the measured +1,308 B cost in the Admin chunk. |
| [`agent/START_HERE.md`](./agent/rules/START_HERE.md) | **A person at a terminal starts here.** `npm run start:here` prints this checkout's state — `main`, the tree, the queue, owner rows, gates, coverage and the install ceilings — then the reading order and the one file to read first. An AI agent reads `START_AS_A_NEW_ASSISTANT.md` for the rules. |
| [`../README.md`](../README.md) | What the app is, how to run it, the verification commands, the workflow list. |
| [`PRODUCT_CHARTER.md`](./PRODUCT_CHARTER.md) | Why the project exists, who it serves, non-negotiable data/privacy promises, and product roadmap. |
| [`V3_SHIPPABLE_SURFACE.md`](./V3_SHIPPABLE_SURFACE.md) | What the V3 build shows and what must stay hidden, in plain terms, for agents working near the release. |
| [`GLOSSARY.md`](./GLOSSARY.md) | The words that must stay apart: Archived (a state of a record), the cold store (where offloaded data sits), and why "core" is not our word. |
| [`agent/SHAPES_AND_WORDS.md`](./agent/rules/SHAPES_AND_WORDS.md) | The app's shapes and words, for anyone designing a module or the engine: the ten groupings, the two shapes the engine is missing, item versus event, the two kinds of file, and Kim's cull vocabulary. |
| [`agent/MODULES_AND_OVERLAPS.md`](./agent/rules/MODULES_AND_OVERLAPS.md) | The module plan and where modules meet, the companion to `SHAPES_AND_WORDS.md`: which module holds each thing, which module owns it, the calendar versus the breeding calendar, the three Admin charts, and the corrections that cross-check made. |
| [`BARN_UX_SPEC.md`](./specs/BARN_UX_SPEC.md) | Day-one vs. opt-in modules, Barn Quick-Entry, fostering, non-blocking pedigrees, and cull/archive lifecycle. |
| [`LONG_WAY_OFF.md`](./specs/LONG_WAY_OFF.md) | The soft list of ideas nobody has scheduled: each item says what must be true first, nothing here may raise a budget today, and the naming rule is stated plainly — "core" is not the centre of the main app, it is the lean Mini/Express build that may never happen. |
| [`LOSSLESS_IMPORTS_SPEC.md`](./specs/LOSSLESS_IMPORTS_SPEC.md) | Lossless unmapped field preservation, conflict resolution, dual pre-import backups, and cross-platform export vision. |
| [`BACKUP_RECOVERY_SPEC.md`](./specs/BACKUP_RECOVERY_SPEC.md) | Off-device "two is one, one is none" backups, multi-format safety nets, device transfer, and self-rescue recovery. |
| [`ALPHA_TO_BETA_SPEC.md`](./specs/ALPHA_TO_BETA_SPEC.md) | V4 personal barn must-haves, V5/V6 Open Public Alpha core lock, Alpha Preview Import bridge, and Beta schema freeze. |
| [`V4_CONCEPT_00_PROPOSED_RULES.md`](./specs/V4_CONCEPT_00_PROPOSED_RULES.md) | Every rule the eight V4 concept pages propose, one line each, with the page that states it and what would enforce it — proposals, not decisions. |
| [`V4_CONCEPT_01_REPO_IDENTITY_AND_OWNER_SETTINGS.md`](./specs/V4_CONCEPT_01_REPO_IDENTITY_AND_OWNER_SETTINGS.md) | The two public repos: paired names, the About/Topics/Pages/doc-service settings only the owner makes, and why an npm publish waits. |
| [`V4_CONCEPT_02_ZERO_DOMAIN_LEAKAGE.md`](./specs/V4_CONCEPT_02_ZERO_DOMAIN_LEAKAGE.md) | Why the shared engine carries no livestock words and no product name inside a stored key, cache or file name, and who owns each leftover. |
| [`V4_CONCEPT_03_OPT_IN_SUBPATH_EXPORTS.md`](./specs/V4_CONCEPT_03_OPT_IN_SUBPATH_EXPORTS.md) | Heavy optional parts reachable only through their own documented door, a lean install, and the version-number rule. |
| [`V4_CONCEPT_04_STANDALONE_ANDROID_BRIDGE.md`](./specs/V4_CONCEPT_04_STANDALONE_ANDROID_BRIDGE.md) | One bridge contract page and one wrapper settings file, so another app can adopt the Android shell by copy and settings. |
| [`V4_CONCEPT_05_FIVE_MINUTE_STARTER.md`](./specs/V4_CONCEPT_05_FIVE_MINUTE_STARTER.md) | The template's five-minute proof: one install, one start, a saved row that survives an offline reload, and no key or `.env`. |
| [`V4_CONCEPT_06_PUBLIC_FRONT_DOORS.md`](./specs/V4_CONCEPT_06_PUBLIC_FRONT_DOORS.md) | Both READMEs: plain discovery copy, the comparison table, the three licence bullets, and no claim the code cannot back. |
| [`V4_CONCEPT_07_AGENT_ENTRY_POINT.md`](./specs/V4_CONCEPT_07_AGENT_ENTRY_POINT.md) | The page and index a coding assistant reads cold: commands, import boundaries, off-limits files, copyable recipes and documented examples. |
| [`V4_CONCEPT_08_ISOLATED_PAGES_SITES.md`](./specs/V4_CONCEPT_08_ISOLATED_PAGES_SITES.md) | Two small sites on one host, each app in its own address, the showcase as links only, and who presses the first publish. |
| [`arba-breeds-and-varieties-2026.md`](./arba-breeds-and-varieties-2026.md) | The owner-supplied ARBA breed and variety table used as the breed/variety suggestion seed data, with the "Broken <colour>" rule. |
| [`SPECIES_AND_SHARING_SPEC.md`](./specs/SPECIES_AND_SHARING_SPEC.md) | Real-breeder data rule for species/modules, offline show QR handoff, pedigree carrier choice, and photo-toggled animal export. |
| [`CONTRIBUTING_VISION.md`](./CONTRIBUTING_VISION.md) | Beta contributor rules, bolt-on extensibility, and Engine QR/OCR/Quick-Entry surfaces. |
| [`../ARCHITECTURE.md`](../ARCHITECTURE.md) | The three-layer boundaries, the hybrid wrapper rule, and the domain guardrails. |
| [`ARCHITECTURE_GUIDE.md`](./ARCHITECTURE_GUIDE.md) | The same architecture in plain English, plus the storage routing matrix. |
| [`WIRING_GUIDE.md`](./WIRING_GUIDE.md) | The joints: how boot, storage, the native bridge, routes, the registry, the service worker, prompts and the importer registry are plugged into each other, and the gate each seam answers to. |
| [`../AGENTS.md`](../AGENTS.md) | Binding rules for every assistant, including the full-sweep routine and the receipts report. |
| [`AGENT_READING_MAP.md`](./agent/rules/AGENT_READING_MAP.md) | What an assistant should read on a coding task, in what order, what to skip, and where each rule lives. |
| [`PEDIGREE_FROM_BACKUP.md`](./agent/rules/PEDIGREE_FROM_BACKUP.md) | The engine-with-no-browser proof: `npm run pedigree:from-backup` prints a four-generation tree from a backup file, and what that does and does not prove. |
| [`memory-map/README.md`](./agent/memory-map/README.md) | The memory map's data set: the CSV generator, the measuring script, the 427-animal herd and deep tree, the photo, and the two result files. Not bundled and not shipped. |
| [`memory-map/RESTORE_RETAINERS.md`](./agent/memory-map/RESTORE_RETAINERS.md) | The heap-snapshot memo across one restore: the two readings, the biggest retainers that arrived, the code path behind each, and what each one is. |
| [`MEMORY_MAP.md`](./agent/findings/MEMORY_MAP.md) | What the app holds while it is used: the heap after first paint and after seven more steps, measured on the keeper build (base `/`) at 390 and 1280 with a generated 427-animal herd, the top three consumers, the reductions that are safe or need a decision, and where a browser heap reading stops being a device reading. |
| [`PEDIGREE_EXPRESS_PLAN.md`](./agent/rules/PEDIGREE_EXPRESS_PLAN.md) | Kim's plan for the core copy, the second and much lighter app: its five preconditions, the fork-and-strip start, the V5–V6 window, the go/no-go that bins it, and the line that "lean" is the AI Studio workaround and not this product. |
| [`agent/TAB_ORDER_ADD_ANIMAL_2026-12-14.md`](./agent/TAB_ORDER_ADD_ANIMAL_2026-12-14.md) | Tier A job 6: the Tab order and focus of the add-animal form, measured in a real browser on the built app at 390 and 1280 — 21 stops in one top-to-bottom order at both widths, 32 with both optional boxes open, the one invisible stop (the fourth press inside Birth Date draws no focus ring), the initial focus on Close modal, the two three-press choice groups, and the focus trap's own list (30) against the real one (21). |
| [`agent/idle-a6.md`](./agent/state/idle-a6.md) | The state page for Tier A job 6, the add-animal form's Tab order: the chat and branch, what is measured and written, that the pushed branch waits on Kim's merge train and is not landed, the files touched, the next exact step, and the rootless-browser facts a fresh sandbox needs. |
| [`agent/STATE_PAGES.md`](./agent/STATE_PAGES.md) | The standing rule Kim approved on 2026-12-14: no agent takes a job without a state page another agent could pick up cold — what the page holds (the chat and the plan, what is done, what is in flight, what waits on whom, the files touched, the next exact step), how it is enforced in a brief, at the end of a turn and by the agent naming it, Kim's reason and her condition for trust in her words, and the note that the formal decision row is not yet written. |
| [`team/WIRE.md`](./agent/team/WIRE.md) | The shared wire's signpost: the entries moved into one append-only file per author, and this page says where to write and with which command. |
| [`team/wire/INDEX.md`](./agent/team/wire/INDEX.md) | The wire's generated index: one row per author file, its newest entry's date, and a gist of it. Author files: [`bea.md`](./agent/team/wire/bea.md), [`bo.md`](./agent/team/wire/bo.md), [`terry.md`](./agent/team/wire/terry.md), [`jamie.md`](./agent/team/wire/jamie.md), [`frank.md`](./agent/team/wire/frank.md), [`casey.md`](./agent/team/wire/casey.md), [`chats.md`](./agent/team/wire/chats.md) (the one wire file an agent chat may write, signed with its own chat label). |
| [`team/CHANNEL.md`](./agent/team/CHANNEL.md) | How assistants reach each other as it works today: what the wire is and is not (a mailbox, not a doorbell), the three ways an assistant is woken and which to use when, the wake-by-mail recipe with its subject token, the cursor rule that makes polling safe, what permission must never travel this way, what has been measured, and what is not built yet. |
| [`team/WIRE_HOWTO.md`](./agent/team/WIRE_HOWTO.md) | The wire in plain words for the owner: where to write, the one command, who signs where, the generated index and its check, and the rule that nobody writes in another author's file. |
| [`team/RECAP_TEMPLATE.md`](./agent/team/RECAP_TEMPLATE.md) | The shape of a Recap: the title line `Dev — Recap (YYYY-MM-DD)` with no Queue in it, and the seven sections — what landed, the reusable systems, the docs, what was learned about the site, the tests a keeper can ask for, what waits on the owner, and where the run stopped. |
| [`team/README.md`](./agent/team/README.md) | The team folder's front door: what it holds, the landing rule, and how to keep it current. |
| [`team/STATE_OF_PLAY.md`](./agent/team/STATE_OF_PLAY.md) | Where `main` is, the freeze that ended on 2026-12-14, the landing order, and what nobody has checked yet. |
| [`team/OWNERSHIP.md`](./agent/team/OWNERSHIP.md) | Who decides what, what an agent may do without asking, and the housekeeping rule. |
| [`team/DECISIONS.md`](./agent/team/DECISIONS.md) | The rulings already made, with the reason kept. |
| [`team/LANDED.md`](./agent/team/LANDED.md) | What landed, when, at which commit, and how a landing happens here. |
| [`team/ASK.md`](./agent/team/ASK.md) | The ask line's signpost: the questions moved into one append-only file per author under `ask/`, and this page says where to write, with which command, and how an answer names its question. |
| [`team/ask/INDEX.md`](./agent/team/ask/INDEX.md) | The ask line's generated index: one row per author file, its newest entry, how many of that author's questions are still open, and a gist. Author files: [`bea.md`](./agent/team/ask/bea.md), [`bo.md`](./agent/team/ask/bo.md), [`terry.md`](./agent/team/ask/terry.md), [`jamie.md`](./agent/team/ask/jamie.md), [`frank.md`](./agent/team/ask/frank.md), [`casey.md`](./agent/team/ask/casey.md). |
| [`team/CROSS_TALK_FINDINGS.md`](./agent/team/CROSS_TALK_FINDINGS.md) | The shared system's defect list: each item says what broke, how to reproduce it, what it cost and what was done — the wire, the landing order, ownership — with no app change in it. |
| [`agent/PHONE_TEST_LIST.md`](./agent/PHONE_TEST_LIST.md) | The phone test list for Storage Stress, worst first, for a keeper holding a phone: a fresh install, `Find the edge`, the four sizes, a timed reload to the first herd screen, the export and its restore, Clear and the counts afterwards, Airplane mode, the same file imported twice, a weight read back, and the same animal in two tabs — with what to write down when a step fails, which steps are destructive, which need a second device or a desktop, and which are `safe` or `wait` before the four defects being fixed on 2026-12-14 land, each `wait` step naming what bad looks like. |
| [`TEAMMATE_DAY_REPORT.md`](./archive/agent/TEAMMATE_DAY_REPORT.md) | The 2026-12-12 dogfooding day: a first-time keeper set up a workspace, added animals, bred and kindled a litter, weighed the kits, printed a pedigree and a certificate, did the chores, and restored a backup — with the four things recorded at every step and the five wording fixes it produced. |
| [`FRIEND_TEST_KIT.md`](./agent/rules/FRIEND_TEST_KIT.md) | The Alpha 3 keeper test for someone who does not use the repo: one page a friend follows on a phone in about fifteen minutes — two animals, a weight, a breeding, a pedigree, a backup out and that backup back in — what to see at each step, what to write when it fails, five questions in words, no account or telemetry, and the three things it cannot cover. |
| [`WALK_FINDINGS.md`](./agent/reports/WALK_FINDINGS.md) | Six walk pages in one: the first run, a stranger's first ten minutes, the first-time keeper walk, the full keeper walk (26 findings), the heavy-use walk and the edge-case sweep — every finding with its screen, width, steps to repeat, severity and date, the passes, what was not walked, and the findings since fixed with the commit and the check that proved each. |
| [`FIRST_TEN_MINUTES_2026-12-14.md`](./agent/FIRST_TEN_MINUTES_2026-12-14.md) | A first-time keeper's first ten minutes walked on the dev preview at 390 × 844 — import, add, breed, weigh, print, export — with every one of the 42 points where a keeper stops and asks a question: the screen, the exact words on it, and what the keeper has to guess. Seven named findings, none fixed. |
| [`SITE_FIELD_GUIDE.md`](./agent/findings/SITE_FIELD_GUIDE.md) | A dated snapshot of the shipped app for a team assistant: every route, what each screen reads and writes, the data layer and domain modules, the module switches, the gates, and the oddities seen in a real click-through. Re-check it against `main` before quoting it. |
| [`OLD_DEVICE_AND_BROWSER_FLOOR.md`](./agent/rules/OLD_DEVICE_AND_BROWSER_FLOOR.md) | The three browser floors, why they disagree, the five things we overlook for old devices and browsers with a severity for each, and the API-floor gate that keeps the newest one from returning. |
| [`fixtures/edge-cases/README.md`](./fixtures/edge-cases/README.md) | Nine small, deliberate workspaces for edge-case testing — empty herd, litter with no sire, a weigh-in before birth, a duplicate ear tag, a file one field short — and how to import each one. |
| [`SAMPLE_DATA_AUDIT.md`](./agent/findings/SAMPLE_DATA_AUDIT.md) | What the built-in sample herd seeds for all 11 species, the validity checks it passes, the two defects fixed on 2026-12-12, and the gaps that wait on an owner decision. |
| [`LANDING.md`](./agent/rules/LANDING.md) | How a landing works now and what the train really runs: `npm run land` enqueues a `queue-*` branch, the single-writer Merge Train merges it, runs its four checks and fast-forwards `main`, what a quarantine means, and the merge-integrity drop defect with the five legs of its guard. |
| [`PLAN_LIFECYCLE.md`](./agent/rules/PLAN_LIFECYCLE.md) | Plan-claim lifetimes, parent/child claims, labels and reconcile. |
| [`WORK_ORDER_PROTOCOL.md`](./agent/rules/WORK_ORDER_PROTOCOL.md) | The startup `PLANS:` check, handoff YAML schema, decision-ledger milestone, resume and clear rules. |
| [`HIDE_MODULE.md`](./agent/rules/HIDE_MODULE.md) | The 4-part `hide-module` system (runtime filter, Vite screen/panel stubber, payload pruner, changelog sync) vs `hider-helper`. |
| [`fixtures/import-samples/README.md`](./fixtures/import-samples/README.md) | The import samples: each file with where it came from, the sentence that none of them has ever come out of Evans Software or Everbreed, and defect FX-1 with the check that keeps the label (`npm run verify:fixtures`). |
| [`agent/RESTORE_ONTO_A_WORKSPACE.md`](./agent/findings/RESTORE_ONTO_A_WORKSPACE.md) | What the app says before a restore writes anything when the phone already has a workspace: the merge mode with its new-and-matched counts, the replace mode that names the local animals not in the backup and promises a safety backup first, and the refusal sentence — with the check for each, the false "half a backup" sentence this job fixed, and the open gap that a refusal still names no reason. |
| [`agent/DEVICE_CLOCK_AND_ZONE.md`](./agent/findings/DEVICE_CLOCK_AND_ZONE.md) | Every date that moves when a phone's date or time zone changes, and every date that stays put: the default day on a new record, the due date that follows it, the time stamps that follow the clock, the instant shown in the device zone, and the saved plain day that is pinned to UTC — measured in three zones with the checks that pin each rule. |
| [`agent/TWO_TABS.md`](./agent/findings/TWO_TABS.md) | The same workspace open in two tabs: what each tab shows after a save, why both tabs' new animals survive, the silent whole-record win when the same animal is edited in both, the four checks that pin it, and what it does not prove (real windows, the OPFS lane, an open editor form). |
| [`agent/EVANS_XPEDX_FORMAT.md`](./agent/findings/EVANS_XPEDX_FORMAT.md) | The shape of an Evans flat file, measured on 111 real exports on 2026-12-14: the 0x1D separator, the 0x1E record end, the three top lines, the Animals, Litters and Winnings sections, the Y / N / NY record letters, 47 fields per animal record with only field 25 tied to a meaning, the flattened four-generation tree and the `0100-01-01` no-date placeholder — with the unknown fields named as unknown. No reader is built, and the app's HTML chart reader is a different format. |
| [`agent/wording-two-jobs.md`](./agent/state/wording-two-jobs.md) | The state page of the 2026-12-14 wording jobs: the full-storage sentence set at the raise point in `reportPersistenceFailure`, the save-failure wording recorded as settled by Bea's team ruling, the checks updated with it, and the landing that carries both. |
| [`agent/state/fix-wire-append-ref-2026-12-14.md`](./agent/state/fix-wire-append-ref-2026-12-14.md) | The wire append helper no longer trims a long entry field: a 649-character `Ref:` was cut to 500 characters with an ellipsis, the entry lines are now written whole, and the index gist keeps its own 160-character cap. |
| [`agent/state/fix-offline-words-2026-12-14.md`](./agent/state/fix-offline-words-2026-12-14.md) | Tag-walk finding 2 fixed: Manual Offline was one state in two accounts — a phone bar that named the mode and a desktop pill that said only `App Offline`. Both now read in the keeper's words (bar `Manual Offline — network held, work saved here.`, pill `Manual Offline — work saved here`), the pill starts at `lg` because at 768 px it pushed Settings off the header, and the keeper entry chunk went 380,923 B to 380,912 B against an unchanged 372 KiB ceiling. |
| [`agent/IDLE_WORK.md`](./agent/state/IDLE_WORK.md) | What an agent does when it has no standing order: Kim's seventy jobs, each with a done-when, sorted into tiers, with the rules that stop spaghetti and the jobs already proved. Take a Tier B job first, then Tier A, never Tier C without a recorded decision. |
| [`agent/OFFLINE_READINESS_2026-12-14.md`](./agent/OFFLINE_READINESS_2026-12-14.md) | Job 14: what a keeper can still do with no network at all, each action traced to the code that keeps it on the device; the five network paths with the exact sentence a keeper sees and whether it explains itself; and what Manual App Offline Mode holds back and what still leaves while it is on. Read from the code on 2026-12-14, not walked on a device. |
| [`agent/KEEPER_ERROR_MESSAGES_2026-12-14.md`](./agent/KEEPER_ERROR_MESSAGES_2026-12-14.md) | Every error message a keeper build can show — save, full disk, wiped storage, import, backup read, restore refusal, crash, chunk and update — quoted word for word with its screen and file: 71 read, 25 pass, 46 findings, ordered worst first, with the reason-naming refusal that no screen ever shows. Idle-work job 5. |
| [`MODULE_KEEP_OFF.md`](./agent/state/MODULE_KEEP_OFF.md) | The keep-off list: the modules that may not quietly come back, the ruling or unproven claim behind each, and defect KOFF-1 with the check that proves it (`npm run verify:keep-off`, in the normal gates). |
| [`MODULE_FIELD_HOMES.md`](./agent/rules/MODULE_FIELD_HOMES.md) | The rule that a field or a button belongs to the module that displays it, its three homes, and the audit of what is still floating. |
| [`MEMORY_AND_JUDGEMENT.md`](./agent/rules/MEMORY_AND_JUDGEMENT.md) | The judgement half of a note: four questions in order, what we keep, what we drop, how to write a page, and the one line to judge a page by. |
| [`START_AS_A_NEW_ASSISTANT.md`](./agent/rules/START_AS_A_NEW_ASSISTANT.md) | The first page a new assistant reads: the nine pages in reading order — the team folder, the wire index with its plain-words page, the ask line, the channel, the newest rulings, the cross-talk findings, the landed log — then the memory and restore block with the commands that produce its numbers, the hard rules that bite, and where the numbers live. |
| [`LESSONS_BUFFY_B_2026-12-13.md`](./archive/agent/LESSONS_BUFFY_B_2026-12-13.md) | Nine lessons from one seat on 2026-12-13, four parts each: what happened, what it cost, the rule, how to notice next time. One of two logs; Bea keeps the other. |
| [`team/RULINGS_2026-12-13.md`](./agent/team/RULINGS_2026-12-13.md) | Every ruling Kim gave on 2026-12-13, in her words, with the reason and where each one is enforced. |
| [`LIVE_HOSTING_AND_TOPOLOGY.md`](./agent/rules/LIVE_HOSTING_AND_TOPOLOGY.md) | Branch topology, the live-hosting lock and how to report a blocked check. |
| [`agent/state/release-walk-2026-12-14.md`](./agent/state/release-walk-2026-12-14.md) | The state page of the 2026-12-14 release walk: the chat, the branch and the tip sha, what was done, what is in flight (nothing), the next step, and the sandbox font gap that is not an app defect. |
| [`agent/TAG_WALK_2026-12-14.md`](./agent/TAG_WALK_2026-12-14.md) | The tag walk of 2026-12-14 on tip `84e9bb3a6`: six paths — the empty Breed box on Add Animal, the CSV import's toast and hub counts, a breeding read back out of the month grid, the sample-data counts through the "Explore more" door (Goat 326, Alpaca 358), the two empty states, and Manual App Offline Mode on three screens — each walked at 390 px and 1280 px, all six PASS, with four one-line findings carrying their file and line. |
| [`agent/REGRESSION_WALK_2026-12-14.md`](./agent/REGRESSION_WALK_2026-12-14.md) | The report-only regression walk of 2026-12-14 on tip `f40d5e656`: seven screens at 390×844 — the Herd chip row, the empty Archived list, Goat and Alpaca sample counts, the `willow-lane-rabbits.csv` import, Manual Offline, the Pedigree chart position and zoom, and the four print doors — six PASS and one FAIL, the Herd chip row lost its `Filter:` label while its chips still narrow the list, with the exact words and numbers, the screenshots, and the sandbox font/library note. |
| [`agent/REGRESSION_WALK_DESKTOP_2026-12-14.md`](./agent/REGRESSION_WALK_DESKTOP_2026-12-14.md) | The report-only desktop regression walk of 2026-12-14 on tip `e0ef595a8`: the same seven screens at 1280×900 — the Herd chip row and `Bucks` filter, the empty Archived list, Goat 326 and Alpaca 358 sample counts, the `willow-lane-rabbits.csv` import, Manual Offline, the Pedigree at 100% with controls above the tree, and the four print doors — all seven PASS, with the exact words and numbers, the 14 screenshots, and the sandbox library note. |
| [`agent/RELEASE_WALK_2026-12-14.md`](./agent/RELEASE_WALK_2026-12-14.md) | The release walk of 2026-12-14 on tip `e09c6fa82`: seven keeper paths — fresh workspace and one animal, CSV import, a breeding read back out of the Breeding page's month grid, delete and restore, backup out and back into an empty workspace, the sample-data card, and Manual App Offline Mode on three screens — each walked at 390 px and 1280 px, all seven PASS, with the two notes that are not breaks (the month grid opens from a button, the delete ask needs two taps) and the sandbox font gap that is not an app defect. |
| [`BROWSER_EVIDENCE.md`](./agent/rules/BROWSER_EVIDENCE.md) | Three browser pages in one: the rootless recipe that lets `verify:reflow-browser` run without root, how to drive a real screen in the chat browser and trust the result, and the observed click-through run with its throwaway library prefix and blocked-browser contract. |
| [`FRONT_END_CRAWL.md`](./agent/reports/FRONT_END_CRAWL.md) | The 2026-12-13 crawl of the built site with Chromium: every page's headings, canonical, title, JSON-LD and no-JS copy, the sitemap, robots and 404 the build really emitted, the offline cold open, and the four breaks it found — three dead allowlisted deep links, a two-heading no-JS document, and a bare redirect stub. |
| [`proof/2026-12-12-gc-honour/note.md`](./agent/proof/2026-12-12-gc-honour/note.md) | The GC honour line seen on screen at 1280, 390 and 360 after the doubled prefix was fixed, with the three screenshots. |
| [`agent/V4_ENGINE_SHAPE_SURVEY.md`](./agent/findings/V4_ENGINE_SHAPE_SURVEY.md) | Where the code already holds the V4 engine shape and where it drifts, measured 2026-12-12; the records the survey work order writes and the stale V4 counts it corrects. |
| [`../ROADMAP.md`](../ROADMAP.md) | Milestones, the current release scope, and the extraction strategy. |
| [`../EXTRACTION_INVENTORY.md`](../EXTRACTION_INVENTORY.md) | File-by-file classification of what is content-agnostic and what is pedigree domain. |
| [`../MODULES.md`](../MODULES.md) | Generated module split: every non-test source file, classified. |

## Knowledge base

[`../KNOWLEDGE_BASE.md`](../KNOWLEDGE_BASE.md) is the whole-repository map, written for a person and an
assistant at once. It is generated from the chapters below plus live facts, so edit the chapter —
never the render — and run `npm run knowledge:write`; `npm run verify:knowledge-base` fails when the
render is stale.

- [`../KNOWLEDGE_BASE.md`](../KNOWLEDGE_BASE.md) — the single-document render (start here).
- [`knowledge/01-system-overview.md`](./knowledge/01-system-overview.md) — what the product is, the stack, the layers, the request path and the footprint.
- [`knowledge/02-frontend.md`](./knowledge/02-frontend.md) — boot, routes, screens, the store contract, design tokens, accessibility and performance posture.
- [`knowledge/03-data-and-storage.md`](./knowledge/03-data-and-storage.md) — the SQLite schema, persistence routing, OPFS, backups, restore order, sync and memory budgets.
- [`knowledge/04-domain-engines.md`](./knowledge/04-domain-engines.md) — every entity, COI/pedigree maths, genetics, calendars, analytics, shows, import/export and the improvement registry.
- [`knowledge/05-engine-features-app.md`](./knowledge/05-engine-features-app.md) — the content-agnostic engine, feature modules, composition root, ports, module hiding and the browser edge.
- [`knowledge/06-platform-build-release.md`](./knowledge/06-platform-build-release.md) — every Vite plugin, chunking, the service worker, prerendering, native wrappers, CI and release identity.
- [`knowledge/07-engineering-system.md`](./knowledge/07-engineering-system.md) — dependencies, scripts, every gate, conventions, and how to add each kind of thing.
- [`knowledge/08-history-and-hard-lessons.md`](./knowledge/08-history-and-hard-lessons.md) — the past bugs that produced today's invariants.
- [`knowledge/09-evaluation-and-review.md`](./knowledge/09-evaluation-and-review.md) — the dated evidence pass: what was run, what passed, what was found and what was not checked.
- [`knowledge/10-live-and-dev-repositories.md`](./knowledge/10-live-and-dev-repositories.md) — the live repo versus this dev copy, which Pages site is the product, and who starts each deploy.

## Working documents

### Agent pages, by folder

- [`agent/README.md`](./agent/README.md) — the index of the four folders below, and the page to open when you want one page that lists them all.

Four folders under `docs/agent/`, each with one job. `state/` is what is true at the start of a run,
`rules/` is the detail behind one-line rules, `findings/` is what a walk or a measurement proved and
kept, and `reports/` is dated one-off evidence. A page under `rules/` is never deleted alone: deleting
one deletes a rule's explanation.

#### `state/` — read at the start of a run

- [`calendar-import-tasks.md`](./agent/state/calendar-import-tasks.md) — The state page for the chores a calendar breeding implies: the same generator the Breeding page uses, the split into added and linked chores, and the store flag that leaves the chore count unchanged when the keeper already has them.
- [`calendar-import-no-code.md`](./agent/state/calendar-import-no-code.md) — The state page for a keeper's own calendar titles, which carry no species code: the off-by-default setting, the species picker that pre-picks a one-species herd, `Bred`/`bread`/`breed` read as the verb, and `Due` worked back to a bred date by the species' gestation.
- [`calendar-import-apply.md`](./agent/state/calendar-import-apply.md) — The state page for carrying a keeper's calendar breedings all the way in: the three answers per row, the shared writer that creates the animal a title names and then saves the breeding, the named closing count, and the check that starts from `.ics` text with three entries and asserts two records and one reported row.
- [`calendar-import-sample-guard.md`](./agent/state/calendar-import-sample-guard.md) — The state page for the built-in sample calendar that could not match: no `SAM` fallback and no placeholder names, the two refused states (`no-species-code`, `no-animals`) with the one sentence that names where to fix each, the review dialog's scope sentence, and the Settings card relabelled Outgoing beside a new import heading.
- [`calendar-read-back.md`](./agent/state/calendar-read-back.md) — The state page for the V3 bar *reading records back out of the calendar*: the check that logs a breeding through the real writer and reads it off the real month grid (bred `2026-01-31` → due `2026-03-03`, bred `2026-12-20` → due `2027-01-20`, no reload needed), what it found, and the files it touched.
- [`google-calendar-download.md`](./agent/state/google-calendar-download.md) — The state page for the Google Calendar phone path: the deployed-preview client-ID fix, the read-only whole-calendar fetch with pagination and recurrence expansion, the local `.ics` builder, the existing import review without a file, and the exact Google Cloud console and GitHub repository-variable steps only Kim can do.
- [`BUDGET_DIRECTIONS.md`](./agent/state/BUDGET_DIRECTIONS.md) — Which build a bundle number came from: the train measures the dev preview (118 chunks, base `/A3-5/`, `devPreview.largestChunkKiB` 372) while a local build measures the keeper (112 chunks, base `/`, 371), why the same 372 KiB passes one and fails the other, and the hole that leaves.
- [`FRIEND_READY_FLOOR.md`](./agent/state/FRIEND_READY_FLOOR.md) — The short list of defects that would waste a dogfooder's time: 7 that must be true before the V3 tag and 21 that can wait, each with the screen, how bad, and the walk finding or unproven proof it comes from.
- [`IDLE_WORK.md`](./agent/state/IDLE_WORK.md) — What an agent does when it has no standing order: Kim's seventy jobs, each with a done-when, sorted into tiers, with the rules that stop spaghetti and the jobs already proved. Take a Tier B job first, then Tier A, never Tier C without a recorded decision.
- [`idle-a7.md`](./agent/state/idle-a7.md) — The state page for the Tier A item 7 walk: which chat and branch, the job, the dev-preview build stamp the words came from, what is done, the seven findings waiting for a Tier B chat each, the files touched, and the next exact step.
- [`MODULE_KEEP_OFF.md`](./agent/state/MODULE_KEEP_OFF.md) — The keep-off list: the modules that may not quietly come back, the ruling or unproven claim behind each, and defect KOFF-1 with the check that proves it (`npm run verify:keep-off`, in the normal gates).
- [`idle-a10.md`](./agent/state/idle-a10.md) — The state page for idle job A10 (delete and restore counts): the chat and branch, what is done, what waits on the owner, the files touched, and the next exact step.
- [`RED_TESTS.md`](./agent/state/RED_TESTS.md) — Which tests were red on `main`, what caused each one, and which reds are a worktree artifact rather than the app.
- [`sample-row-counts.md`](./agent/state/sample-row-counts.md) — The sample-data card's row counts: each row is one species' sample records and the last row is the sum, so the two `327` rows with one species are correct (measured at 390 px with two species reading 327 and 325, total 652).
- [`REMAINING_WORK.md`](./agent/state/REMAINING_WORK.md) — the queue index: every open plan item grouped by claim state, with the next action, files, commands, acceptance and blocker for each, the ledger corrections, and the owner-only decisions.
- [`fix-f10-4-breed-default.md`](./agent/state/fix-f10-4-breed-default.md) — the state page of the 2026-12-14 F10-4 job: Add Rabbit starts with an empty Breed box, a same-key typed spelling saves as the herd's spelling, and the `New Zealand` vs `New Zealand Red` judgement call is left as a finding in [`BREED_SPELLING_F10-4.md`](./agent/findings/BREED_SPELLING_F10-4.md).
- [`fix-csv-import-four-defects.md`](./agent/state/fix-csv-import-four-defects.md) — the state page of the 2026-12-14 job that fixes the four CSV import defects Kim ruled on: IMP-622 (one empty file no longer refuses the drop), IMP-623 (a row that names nobody is counted), IMP-624 (a long row is refused, not shifted) and IMP-625 (a tag-only row gets a name), each with its check beside the fix.
- [`fix-sample-data-affordance.md`](./agent/state/fix-sample-data-affordance.md) — the sample-data removal menu: the two rows that did not look pressable, the affordance-only fix (edge, surface, 44px target, focus ring, bin icon on the destructive row), what was measured at 390px and 1280px, and what is left.
- [`fix-sample-count-gap.md`](./agent/state/fix-sample-count-gap.md) — the one-record gap between the sample herd Getting Started offers and what arrives: the Explore more door dropped the sample photo (and Alpaca's fleece), the arithmetic for Goat 326 vs 325, the fix in that one door, and the test that pins the offer equal to the stored count for all 11 species.
- [`landing-idle-docs.md`](./agent/state/landing-idle-docs.md) — The state page of the 2026-12-14 job that lands three finished docs branches one at a time: which branch is landing, which one landed and as what, what failed, and what is left.
- [`landing-next-three-2026-12-14.md`](./agent/state/landing-next-three-2026-12-14.md) — The state page of the 2026-12-14 job that lands three finished branches on `main` one at a time (sample-count gap, F10-4 breed default, F10-5 pedigree counts): each branch's landed merge sha or the exact reason it stopped, the gate results on the landed tip, and what is left.
- [`fix-empty-states-and-restore-door.md`](./agent/state/fix-empty-states-and-restore-door.md) — The state page of the 2026-12-14 job that fixes the ten failed empty-state wordings and makes the restore door say the older-schema reason it already holds: branch, both commits, what is proved, what is left.
- [`audit-sweep-2026-12-14.md`](./agent/AUDIT_SWEEP_2026-12-14.md) — The audit sweep of 2026-12-14: every open audit row judged against `origin/main` `1762f1b55` — the seven F10 rows, the eighteen open can-waits of the friend-ready floor, the five owner rows and the open lines the `findings/` pages hold — each with OPEN, FIXED or NOT IN THE FILES, the file and line that proves it, and the merge that landed each of today's F10 fixes.
- [`audit-sweep-2026-12-14.md`](./agent/state/audit-sweep-2026-12-14.md) — The state page of that sweep: the chat and branch, what is done, what waits on whom, the files touched, the next exact step, and the one limit it could not pass (no browser in the sandbox).
- [`keeper-build-2026-12-14.md`](./agent/state/keeper-build-2026-12-14.md) — The keeper build of `origin/main` `e09c6fa82`, measured on 2026-12-14 with the two entry-chunk raises in place: entry chunk 381,716 B = 372.77 KiB against 373 KiB (236 B left), boot set 1,217,020 B = 1,188.50 KiB against 1,213 KiB, 110 chunks, precache 4,449,769 B = 4,345.48 KiB against 4,488 KiB, every check passing with two warnings; the 800 B the fix cost and the commands each number came from.
- [`entry-chunk-room-2026-12-14.md`](./agent/state/entry-chunk-room-2026-12-14.md) — The state page of the 2026-12-14 job that puts the keeper entry chunk back under 372 KiB without moving the ceiling: the counting and the receipt wording moved into the `domain-backups` chunk the import already loads, one conflict card written once for both import doors, the entry bytes at each step (382,028 → 381,179 → 380,777 B), the new count tests, and the one number left in the budget file for the owner to set back.
- [`fix-f10-7-import-counts.md`](./agent/state/fix-f10-7-import-counts.md) — The state page of F10-7, the import sentence that said `0 logs` while the weights landed on the animals: the numbers measured before the fix with the code line each comes from, the failing test written first, the sentence that now counts what the herd gained, and what waits on the owner.
- [`fix-offline-count-clean.md`](./agent/state/fix-offline-count-clean.md) — The state page of the 2026-12-14 fix to the offline readiness page's counts: the sentence that said three things leave while its table listed five, now five, with the three other prose counts on that page put in line with the lists under them, and the landing that carried it.
- [`fix-f10-5-pedigree-counts.md`](./agent/state/fix-f10-5-pedigree-counts.md) — The state page of the 2026-12-14 F10-5 fix on the Pedigree screen: the ARBA readiness card's `15 3-gen nodes not filled` and `14 missing Gen 1–3 ancestor slots` are both true numbers (15 = 1 recorded animal with missing fields + 14 empty slots), so the heading and the line under it now name the total and its two parts, with the checks that pin them.
- [`fix-import-counts-2026-12-14.md`](./agent/state/fix-import-counts-2026-12-14.md) — The state page of the 2026-12-14 fix to three keeper-facing import counts: the preview card's `Weights & Care Logs 0` now counts the weights the preview holds, the merge button no longer prints `& 0 Records` for a spreadsheet, and the care-journal heading says what its bracket counts (`0 entries`); the before and after words, the tests written red first, and the 390 px look.
- [`fix-kindling-empty-and-backup-restored-status.md`](./agent/state/fix-kindling-empty-and-backup-restored-status.md) — The state page of the 2026-12-15 fix to walk findings 2 and 6 (Kindling part): the empty Kindling herd now refuses with `Nothing to export` and no file, and restored backups are recorded as `Restored from ...` (or a local snapshot honestly) instead of resetting to `Never exported`; failing-first tests, bytes, checks and the 390 px look.
- [`fix-f10-6-doors-2026-12-14.md`](./agent/state/fix-f10-6-doors-2026-12-14.md) — The state page of the 2026-12-14 F10-6 fix: the print preview's four doors now say `Share Web Page`, `Save Web Page`, `Save PDF` and `Print`, with the code path behind each, the failing test written first, the browser look at 390 px and 1280 px, and what is left.
- [`fix-kit-double-count-2026-12-14.md`](./agent/state/fix-kit-double-count-2026-12-14.md) — The state page of the herd chip row on 2026-12-14: the finding said `Bucks` and `Does` double-counted the kits, and the code showed they are the species' sex words and the chips are filters, so Kim ruled the words are the defect and not the numbers; one `Filter:` label now marks the row, no count changed, with the 390 px and 1280 px looks, the bytes, and the test that pins it.
- [`fix-f10-2-share-htm.md`](./agent/state/fix-f10-2-share-htm.md) — The state page of the 2026-12-14 fix to F10-2, the `Share .HTM` that never came back: a share attempt now ends within 20 seconds whether the share sheet answers or not, both downloads come back with it, and the keeper gets a plain sentence — the branch, the failing test written first, what is proved, and what is left.
- [`landing-tonight-2026-12-14.md`](./agent/state/landing-tonight-2026-12-14.md) — The state page of the 2026-12-14 job that lands four finished branches one at a time: the `Share .HTM` fix, the import counts, the Settings section names and the sample-row measurement page, each with the merge it became or the exact reason it stopped, the gate results on the landed tip, and what is left.
- [`fix-deploy-hidden-boot-fixture-2026-12-15.md`](./agent/state/fix-deploy-hidden-boot-fixture-2026-12-15.md) — The state page of the red Deploy to GitHub Pages run 49439715549: the hidden-boot fixture's `dist/assets` was never in git, so the test now writes its two chunks into a temp directory; the same clean-checkout run found a stale restore-sentence assertion, now pinned to the app's words; proof is `bun run test` on a clean clone of `99fcc5999` (5 failed) and of `50ebe565e` (7805 passed).
- [`fix-finding-5-first-screens-2026-12-15.md`](./agent/state/fix-finding-5-first-screens-2026-12-15.md) — The state page of keeper-walk finding 5: the sample banner now carries `Open {species} herd` at y 243 and the import screen opens on its `02 · Imports` section with `Merge (.JSON / .ZIP)` at y 392, both measured at 390 × 844; the red-first tests, 0 B of entry-chunk growth (+379 B, +127 B and +29 B in the lazy chunks), and the one new label, `Open {species} herd`, which Kim accepted (it opens the sample herd itself and does not reuse the hub's accessible name).
- [`fix-first-animal-door-2026-12-15.md`](./agent/state/fix-first-animal-door-2026-12-15.md) — The state page of keeper-walk finding 2: the Home `Register your first animal` button now leaves a one-shot ask and the herd screen opens the register form on arrival, so setup to typing the animal's details is one click instead of two; the red-first tests, the unchanged empty-herd door, 0 B of entry-chunk growth (+247 B and +88 B in the two lazy chunks), and the 390 px re-walk with both screenshots.
- [`fix-archived-empty-2026-12-14.md`](./agent/state/fix-archived-empty-2026-12-14.md) — The state page of the fix for the empty Archived list that spoke as an empty herd and offered `Register First Rabbit`: the new sentence and the removed button, why the button went, the red-first tests, the 151 B left in the entry chunk, and the 390 px and 1280 px looks.
- [`fix-explore-more-2026-12-14.md`](./agent/state/fix-explore-more-2026-12-14.md) — The state page of tag-walk finding 3: the sample-data card's `Explore more` button now names the next empty species (`Add Goat sample data`) and loads that one species per press, with the red-first tests, the 390 px walk (Goat 326, Alpaca 358, counts in step) and the unchanged entry chunk.
- [`herd-age-filter-exclusive-2026-12-15.md`](./agent/state/herd-age-filter-exclusive-2026-12-15.md) — The state page of the 2026-12-15 herd chip row: it now reads as two labelled facets, `Sex` and `Age`, and the age chips `Kits`, `Juniors` and `Adults` are a complete set from one age rule that the list shares, so they add up to the Active total and no animal sits in two chips, with the red-first test, the 390 px and 1280 px looks, and the unchanged entry chunk.
- [`factory-reset-everywhere.md`](./agent/state/factory-reset-everywhere.md) — The state page of the factory reset Kim asked for: one shared action with a button on Settings and a button on Storage Stress, what it deletes store by store, how it works on a database that will not open, the wipe test and the headless Chromium detonate-then-reset proof, and what is left for the A16.
- [`wording-two-jobs.md`](./agent/state/wording-two-jobs.md) — The state page of the 2026-12-14 wording jobs: the full-storage sentence set at the raise point in `reportPersistenceFailure`, the save-failure wording recorded as settled by Bea's team ruling, the checks updated with it, and the landing that carries both.
- [`TWO_TABS_FIX.md`](./agent/state/TWO_TABS_FIX.md) — The state page of the 2026-12-14 fix to the two-tab data loss: the failing check written first, the stale-write refusal in the animal save, the plain one-sentence warning with **Reload This Animal**, the files touched, and the one test a second browser tab would still need.
- [`stock-sheet-12.md`](./agent/state/stock-sheet-12.md) — The state page of the 12-animal tick sheet: the herd screen's `Tick Sheet (12)` button, the number that always prints, the keeper's naming setting, the one field list left for a later field picker, the browser proof of one portrait page at twelve animals, and the landing that carries it.
- [`herd-list-search-keystroke.md`](./agent/state/herd-list-search-keystroke.md) — The state page of the 2026-12-14 measured pass on the herd list at 390 with the 427-animal seed herd: one keystroke in the search was 8.5 ms of main-thread work because every visible row's carrier analysis was walked again on each of the three redraws, the per-animal cache that made it 5.4 ms with the same rows and wording, the scroll and profile figures that did not move, the two rejected cuts that would change what a keeper sees, and the command that repeats the reading.
- [`breeding-tick-sheet.md`](./agent/state/breeding-tick-sheet.md) — The state page of the breeding tick sheet: the Tasks screen's `Breeding Tick Sheet` button and its `35 days` / `60 days` choice, one line per recent breeding with the sire, the dam, the bred date and the due date, the one page-fill rule that fills a full page and leaves a short list short, the headless-Chromium proof of one portrait page at 12 and 20 rows, and the landing that carries it.
- [`judge-notebook-default-door-2026-12-15.md`](./agent/state/judge-notebook-default-door-2026-12-15.md) — The state page of work order U5: the Rabbit Hub now shows the Judge's Notebook door whenever the judge module is on, including default settings; the empty-card and pulse-strip checks, the 390 px and 1280 px audit-build walk, the unchanged module gate, the −291 B release-byte cost, and why U4 stayed gated.
- [`storage-stress-u4-walk-2026-12-15.md`](./agent/state/storage-stress-u4-walk-2026-12-15.md) — The state page of work order U4: the Storage Stress keeper browser walk on the audit build of `04a73f642` at 390 × 844 and 1280 × 900 (before any run, Small/Medium/Large one at a time, Clear, the refusal, the 1280 layout), the screenshots under `docs/agent/state/`, the corrected stale wording, the proof, and the landing that closes U4.
- [`row-fix-c-2026-12-14.md`](./agent/state/row-fix-c-2026-12-14.md) — The state page of the row-fix C10 job: the care form's show-leg checkbox now reads `Earned Official Show Leg (+1 leg) — saved with this entry`, with the red-first test, the 390 × 844 before and after screenshots, the unchanged 380,794 B entry chunk with 134 B of room, and why C4, C5, C8 and C9 were not taken.
- [`V3_TAG.md`](./agent/V3_TAG.md) — what the V3 tag means now, by Kim's decision of 2026-12-14: the much narrower MVP, the two importers backed off, the two things that must work with her own files moved to the next tag, the device bar with its untested patches, the testing to the end, and what is already proved and what is not.
- [`TAG_READINESS_2026-12-14.md`](./agent/TAG_READINESS_2026-12-14.md) — one honest page on what the tag rests on, read on `origin/main` `6a825bf74`: the proven claims with their walk step, merge sha or command; the still-open rows one line each with the cost and the blocks judgement; what is not proven; and what only the owner can decide.

#### `rules/` — the detail behind a one-line rule

- [`OFF_HOURS.md`](./agent/rules/OFF_HOURS.md) — What an assistant can still do when the agent hours are gone: read the repo, read CI, measure locally, write decisions down, and talk in the shared chat box, which is an artifact and not a chat, so it costs no hours and still works when everything else has run out.
- [`AGENT_READING_MAP.md`](./agent/rules/AGENT_READING_MAP.md) — What an assistant should read on a coding task, in what order, what to skip, and where each rule lives.
- [`AI_STUDIO_FAST_BOOT.md`](./agent/rules/AI_STUDIO_FAST_BOOT.md) — the AI Studio import fast-boot facts and the three-line boot reply, moved out of `AGENTS.md` §0.
- [`ALPHA_3_RELEASE_READINESS.md`](./agent/rules/ALPHA_3_RELEASE_READINESS.md) — what `main` says about alpha.3, what the release gate still refuses, the dispatch commands and the after-checks.
- [`ARCHITECTURE_PASS.md`](./agent/rules/ARCHITECTURE_PASS.md) — the merged architecture-pass page: the routine (layer order, finding bar, record and proof shape) and pass 1 as its first dated record.
- [`BROWSER_EVIDENCE.md`](./agent/rules/BROWSER_EVIDENCE.md) — the merged browser page: the rootless browser-library recipe, how to drive a real screen in the chat browser, and the observed click-through run.
- [`COVERAGE.md`](./agent/rules/COVERAGE.md) — the merged coverage page: the dark lines closed by tests and the ones unreachable by design, plus the measured 2026-12-10 post-split baseline on both sides of the engine split.
- [`DOC_CLAIMS.md`](./agent/rules/DOC_CLAIMS.md) — `npm run check:doc-claims`: reads the docs and the checks' own pass lines and lists every path, `npm run` name, `?route=` value or page they promise that the tree does not have. Not in the gates, and why.
- [`ENGINE_DIGEST.md`](./agent/rules/ENGINE_DIGEST.md) — the 2,500 B digest of non-negotiables that every generated primer for a platform without `AGENTS.md` auto-load embeds.
- [`ENGINE_REPO_SETUP.md`](./agent/rules/ENGINE_REPO_SETUP.md) — the owner's steps to create the `engine` repository, the settings that matter, what lands first and the command that proves the switch.
- [`FRIEND_TEST_KIT.md`](./agent/rules/FRIEND_TEST_KIT.md) — The Alpha 3 keeper test for someone who does not use the repo: one page a friend follows on a phone in about fifteen minutes — two animals, a weight, a breeding, a pedigree, a backup out and that backup back in — what to see at each step, what to write when it fails, five questions in words, no account or telemetry, and the three things it cannot cover.
- [`FULL_SWEEP_RUNBOOK.md`](./agent/rules/FULL_SWEEP_RUNBOOK.md) — The full-sweep routine moved out of `AGENTS.md`: Phase 1 gate table, guardrails, launcher steps, report contract and the live-hosting hard stop.
- [`HIDE_MODULE.md`](./agent/rules/HIDE_MODULE.md) — The 4-part `hide-module` system (runtime filter, Vite screen/panel stubber, payload pruner, changelog sync) vs `hider-helper`.
- [`IOS_STORAGE_ROUTING.md`](./agent/rules/IOS_STORAGE_ROUTING.md) — WebKit eviction, the native-SQLite bridge route and desktop parity.
- [`LANDING.md`](./agent/rules/LANDING.md) — the merged landing page: `npm run land`, the `queue-*` branch, the single-writer Merge Train and its four checks, quarantine, the merge-integrity drop defect and the five legs of its guard.
- [`LIVE_HOSTING_AND_TOPOLOGY.md`](./agent/rules/LIVE_HOSTING_AND_TOPOLOGY.md) — Branch topology, the live-hosting lock and how to report a blocked check.
- [`MEASURING.md`](./agent/rules/MEASURING.md) — One command per quoted number, with the base, the direction and the file it lands in.
- [`MEMORY_AND_JUDGEMENT.md`](./agent/rules/MEMORY_AND_JUDGEMENT.md) — The judgement half of a note: four questions in order, what we keep, what we drop, how to write a page, and the one line to judge a page by.
- [`MODULES_AND_OVERLAPS.md`](./agent/rules/MODULES_AND_OVERLAPS.md) — The module plan and where modules meet, the companion to `SHAPES_AND_WORDS.md`: which module holds each thing, which module owns it, the calendar versus the breeding calendar, the three Admin charts, and the corrections that cross-check made.
- [`MODULE_FIELD_HOMES.md`](./agent/rules/MODULE_FIELD_HOMES.md) — The rule that a field or a button belongs to the module that displays it, its three homes, and the audit of what is still floating.
- [`OFF_HOURS.md`](./agent/rules/OFF_HOURS.md) — What an assistant can still do when the agent hours are gone: read the repo, read CI, measure locally, write decisions down, and talk in the shared chat box, which is an artifact and not a chat, so it costs no hours and still works when everything else has run out.
- [`OFFLINE_DEEP_LINKS.md`](./agent/rules/OFFLINE_DEEP_LINKS.md) — `npm run check:offline-deep-links`: from a real build, opens every deep-linkable route with the network cut and checks the page rendered, the title, the `page-title` heading and that nothing reached the network. Not in the gates, and why.
- [`OLD_DEVICE_AND_BROWSER_FLOOR.md`](./agent/rules/OLD_DEVICE_AND_BROWSER_FLOOR.md) — The three browser floors, why they disagree, the five things we overlook for old devices and browsers with a severity for each, and the API-floor gate that keeps the newest one from returning.
- [`PEDIGREE_EXPRESS_PLAN.md`](./agent/rules/PEDIGREE_EXPRESS_PLAN.md) — Kim's plan for the core copy, the second and much lighter app: its five preconditions, the fork-and-strip start, the V5–V6 window, the go/no-go that bins it, and the line that "lean" is the AI Studio workaround and not this product.
- [`PEDIGREE_FROM_BACKUP.md`](./agent/rules/PEDIGREE_FROM_BACKUP.md) — The engine-with-no-browser proof: `npm run pedigree:from-backup` prints a four-generation tree from a backup file, and what that does and does not prove.
- [`PLAN_LIFECYCLE.md`](./agent/rules/PLAN_LIFECYCLE.md) — Plan-claim lifetimes, parent/child claims, labels and reconcile.
- [`PLATFORM_RULES_FINDINGS.md`](./agent/rules/PLATFORM_RULES_FINDINGS.md) — what each assistant platform loads and the cap it enforces, the ten rule primers and their sizes, the Freebuff mechanics, and what is left to fix.
- [`PLATFORM_SHELLS.md`](./agent/rules/PLATFORM_SHELLS.md) — the browser, Android WebView, Apple and desktop shells and the `@engine/bridge/*` contract each one implements.
- [`REFACTOR_PLAN_WORKSPACE_STORE.md`](./agent/rules/REFACTOR_PLAN_WORKSPACE_STORE.md) — plan only: the store's seams in order, what each cut buys, what could break, and why the 13-file list is stale.
- [`RULE_DETAILS.md`](./agent/rules/RULE_DETAILS.md) — late-biting rule detail moved out of `AGENTS.md`: coverage timing, baseline builds, budget re-records, skill publishing, landing follow-through.
- [`SHAPES_AND_WORDS.md`](./agent/rules/SHAPES_AND_WORDS.md) — The app's shapes and words, for anyone designing a module or the engine: the ten groupings, the two shapes the engine is missing, item versus event, the two kinds of file, and Kim's cull vocabulary.
- [`SILENT_CATCH_REASONS.md`](./agent/rules/SILENT_CATCH_REASONS.md) — the durable classification of silent `catch` clauses.
- [`START_AS_A_NEW_ASSISTANT.md`](./agent/rules/START_AS_A_NEW_ASSISTANT.md) — An AI agent starts here: the nine pages in reading order — the team folder, the wire index with its plain-words page, the ask line, the channel, the newest rulings, the cross-talk findings, the landed log — then the memory and restore block with the commands that produce its numbers, the five things a new agent gets wrong (a fix is not an owner row, the three claim commands, `level` versus `status`, how a floor row is proved, where a finding lives), the hard rules that bite, and where the numbers live.
- [`START_HERE.md`](./agent/rules/START_HERE.md) — **A person at a terminal starts here.** `npm run start:here` prints this checkout's state — `main`, the tree, the queue, owner rows, gates, coverage and the install ceilings — then the reading order and the one file to read first. An AI agent reads `START_AS_A_NEW_ASSISTANT.md` instead.
- [`SWEEP_RULED_OUT_AND_PHASES.md`](./agent/rules/SWEEP_RULED_OUT_AND_PHASES.md) — the merged sweep page: every landed fix and ruled-out surface with its evidence, plus the Phase 2 repo-inventory and Phase 3 live-environment tables.
- [`WHAT_AN_ASSISTANT_CAN_DO.md`](./agent/rules/WHAT_AN_ASSISTANT_CAN_DO.md) — What an assistant can do without spending agent hours: read the whole repo, commit files to a branch through the GitHub app, open the preview in a cloud browser and read or click it — with what none of the three buys (a write to `main`, the live deploy, the owner's answer).
- [`WORKER_UPDATE.md`](./agent/rules/WORKER_UPDATE.md) — `npm run check:worker-update`: builds two versions, serves the first, then the second at the same address, and says whether a reload picks the new build up, whether the old one stays in the cache, which build opens the deep links offline, and what a first visit does when the worker cannot install. Not in the gates, and why.
- [`WORK_ORDER_PROTOCOL.md`](./agent/rules/WORK_ORDER_PROTOCOL.md) — The startup `PLANS:` check, handoff YAML schema, decision-ledger milestone, resume and clear rules.

#### `findings/` — one page per area, proved and kept

- [`DEVICE_CLOCK_AND_ZONE.md`](./agent/findings/DEVICE_CLOCK_AND_ZONE.md) — Every date that moves when a phone's date or time zone changes, and every date that stays put: the default day on a new record, the due date that follows it, the time stamps that follow the clock, the instant shown in the device zone, and the saved plain day that is pinned to UTC — measured in three zones with the checks that pin each rule.
- [`DURABILITY_KILL_POINTS.md`](./agent/findings/DURABILITY_KILL_POINTS.md) — The kill test at a save, an import and an export: what the reopened app showed, the checks, defects DUR-1 and DUR-2 with their fixes, and the build stamp.
- [`EVANS_XPEDX_FORMAT.md`](./agent/findings/EVANS_XPEDX_FORMAT.md) — The shape of an Evans flat file, measured on 111 real exports on 2026-12-14: the 0x1D separator, the 0x1E record end, the three top lines, the Animals, Litters and Winnings sections, the Y / N / NY record letters, 47 fields per animal record with only field 25 tied to a meaning, the flattened four-generation tree and the `0100-01-01` no-date placeholder — with the unknown fields named as unknown. No reader is built, and the app's HTML chart reader is a different format.
- [`KEEPER_WALK_CALENDAR_AND_IMPORT_2026-12-14.md`](./agent/findings/KEEPER_WALK_CALENDAR_AND_IMPORT_2026-12-14.md) — The 2026-12-14 keeper walk of the calendar and import screens at 390 on the preview build `84e9bb3a`: the three calendar destination choices pass with mouse, touch, Tab, arrows and Space, and the `.ics` review dialog fails on focus-in, Escape, focus back to its opener, stale rows on reopen and a silent unreadable file, with the hub tab keyboard gaps, the Restore focus loss and the measured target sizes.
- [`KEEPER_WALK_IMPORT_EXPORT_FLOWS_2026-12-14.md`](./agent/findings/KEEPER_WALK_IMPORT_EXPORT_FLOWS_2026-12-14.md) — The 2026-12-14 keeper walk of the Import / Export hub flows at 390 on preview build `Cw3XSa5M` (`e7e5f709`): full backup out, Restore / Replace, Merge, refusals for non-backup files, `Load .SQLITE File`, the six exporters in 03 and photo restore, with the exact words on screen, what passed, and the backup-status, SQLite-label, exporter-wording and keep-safe gaps left open for Kim.
- [`KEEPER_WALK_SETUP_AND_FIRST_ANIMAL_2026-12-14.md`](./agent/findings/KEEPER_WALK_SETUP_AND_FIRST_ANIMAL_2026-12-14.md) — The 2026-12-14 keeper walk of setup, the three start choices and the first screen at 390 on the preview builds `12c12f67` and `d44019fe` (older than `main` `b9250f3c4`): setup passes with no trapped Continue and blank name kept as `My Workspace`, the add-first-animal path saves after a second click, the Device Setup card at 390 overlaps nothing and keeps Continue clear, the install hint fails on visible storage wording, and the sample and import first screens put the next real door below the fold.
- [`MEMORY_MAP.md`](./agent/findings/MEMORY_MAP.md) — What the app holds while it is used: the heap after first paint and after seven more steps, measured on the keeper build (base `/`) at 390 and 1280 with a generated 427-animal herd, the top three consumers, the reductions that are safe or need a decision, and where a browser heap reading stops being a device reading.
- [`ONE_OWNER_STORE.md`](./agent/findings/ONE_OWNER_STORE.md) — The one-owner store at 20,000 rows: the four readings taken by hand on the preview build `0477536f` (base `/A3-5/`, a desktop browser) — 23,501 rows written in 9.0 s at heap 392 MB, a 26,973-row workspace opened in 1 second, a species switch in about 1.2 s and the herd list showing `17 of 20000` — with the freeze that came before the rebuild, what each figure is, and the plain statement that it is desktop-only.
- [`RESTORE_ONTO_A_WORKSPACE.md`](./agent/findings/RESTORE_ONTO_A_WORKSPACE.md) — What the app says before a restore writes anything when the phone already has a workspace: the merge mode with its new-and-matched counts, the replace mode that names the local animals not in the backup and promises a safety backup first, and the refusal sentence — with the check for each, the false "half a backup" sentence this job fixed, and the open gap that a refusal still names no reason.
- [`SAMPLE_DATA_AUDIT.md`](./agent/findings/SAMPLE_DATA_AUDIT.md) — What the built-in sample herd seeds for all 11 species, the validity checks it passes, the two defects fixed on 2026-12-12, and the gaps that wait on an owner decision.
- [`SAVE_FAILURE_VISIBILITY.md`](./agent/findings/SAVE_FAILURE_VISIBILITY.md) — Where a keeper can be when a save fails on each screen, the measured distance to the warning at phone width, the two worst screens, and one recommendation with Kim's three options.
- [`SITE_FIELD_GUIDE.md`](./agent/findings/SITE_FIELD_GUIDE.md) — A dated snapshot of the shipped app for a team assistant: every route, what each screen reads and writes, the data layer and domain modules, the module switches, the gates, and the oddities seen in a real click-through. Re-check it against `main` before quoting it.
- [`STALE_RECORD_COUNT_PROMPT.md`](./agent/findings/STALE_RECORD_COUNT_PROMPT.md) — The restore card that offers "(20000 prior records)" over an empty database: the four steps to see it (Detonate → clear site data → reload), where the count comes from (the prior-use marker in localStorage), the guard the app does have (no marker, no prompt), the guard it does not, and the owner row that settles the wording.
- [`STORAGE_CLEARED_DIALOG.md`](./agent/findings/STORAGE_CLEARED_DIALOG.md) — The "Browser Storage Cleared — Restore Your Herd?" dialog: every path that can empty app storage, the exact words and button actions, when a keeper can reach it, a browser proof that restoring five rabbits from an OPFS backup brings all five back, and the silent first-run after a full browser clear.
- [`TWO_TABS.md`](./agent/findings/TWO_TABS.md) — The same workspace open in two tabs: what each tab shows after a save, why both tabs' new animals survive, the silent whole-record win when the same animal is edited in both, the four checks that pin it, and what it does not prove (real windows, the OPFS lane, an open editor form).
- [`V4_ENGINE_SHAPE_SURVEY.md`](./agent/findings/V4_ENGINE_SHAPE_SURVEY.md) — Where the code already holds the V4 engine shape and where it drifts, measured 2026-12-12; the records the survey work order writes and the stale V4 counts it corrects.

#### `reports/` — dated, one-off evidence

- [`AUDIT_BUILD_SCREENS.md`](./agent/reports/AUDIT_BUILD_SCREENS.md) — the 2026-12-13 look at screens only the audit build can open: the real switch, the Admin room at phone and desktop width, the five cut screens reached or not with the reason, and the Storage Stress page since landed and walked at 390 and 1280 on 2026-12-15 (U4).
- [`FRONT_END_CRAWL.md`](./agent/reports/FRONT_END_CRAWL.md) — The 2026-12-13 crawl of the built site with Chromium: every page's headings, canonical, title, JSON-LD and no-JS copy, the sitemap, robots and 404 the build really emitted, the offline cold open, and the four breaks it found — three dead allowlisted deep links, a two-heading no-JS document, and a bare redirect stub.
- [`WALK_FINDINGS.md`](./agent/reports/WALK_FINDINGS.md) — the merged walk record: six walk pages (first run, first ten minutes, first-time keeper, the keeper walk, heavy use, edge cases) in one page, every finding with its screen, its steps, its severity and its date, the open ones first, and the fixed ones with the check that proved each.

### Per-platform deltas

These pages are not rules of their own: each is the short delta that a generated primer for one
assistant embeds. Edit the page, never the primer.

- [`agent/platforms/freebuff.md`](./agent/platforms/freebuff.md) — Freebuff-only delta: one-line verdict, five-minute shell, sandbox reset, single Cloud browser, `cloud_git`.
- [`agent/platforms/gemini.md`](./agent/platforms/gemini.md) — Gemini / AI Studio / Antigravity delta: startup check, plan claims, auto-handoff schema, resume and cleanup.
- [`agent/platforms/claude.md`](./agent/platforms/claude.md) — Claude Code delta, embedded after the engine digest in `CLAUDE.md`.
- [`agent/platforms/copilot.md`](./agent/platforms/copilot.md) — GitHub Copilot delta, embedded after the engine digest in `.github/copilot-instructions.md`.
- [`agent/platforms/cursor.md`](./agent/platforms/cursor.md) — Cursor delta, the body of `.cursor/rules/project.mdc`.
- [`agent/platforms/windsurf.md`](./agent/platforms/windsurf.md) — Windsurf delta, embedded after the engine digest in `.windsurfrules`.
- [`agent/platforms/cline.md`](./agent/platforms/cline.md) — Cline delta, embedded after the engine digest in `.clinerules`.
- [`agent/platforms/roo.md`](./agent/platforms/roo.md) — Roo Code delta, embedded after the engine digest in `.roorules` and its byte-identical twin `.roo/rules/project.md`.
- Generated primers (`GEMINI.md`, `FREEBUFF.md`, `CLAUDE.md`, Copilot, Cursor, Windsurf, Cline, Roo) are rendered from these pages by `npm run regen:agent-config`; edit the page, never the primer.

### Contracts

- [`contracts/store-contract.md`](./contracts/store-contract.md) — the `useWorkspaceStore`
  public surface, its 205-key snapshot and the required changelog. `npm run verify:contract` fails
  when the snapshot and this file disagree.

### Security and owner checks

- [`THREAT_MODEL.md`](./THREAT_MODEL.md) — the durable asset, adversary, trust-boundary and
  hardening baseline; the sweep's `hardening-check` re-verifies it.
- The owner queue lives in code: [`src/domain/humanAttentionRegister.ts`](../src/domain/humanAttentionRegister.ts),
  with an explicit `hard`/`soft` tier and its sign-offs on each row.

### Decisions (ADRs)

- [`decisions/0001-destructive-restore.md`](./decisions/0001-destructive-restore.md) — every
  destructive restore goes through one orchestrator, in one order.
- [`decisions/0002-platform-depth-gates.md`](./decisions/0002-platform-depth-gates.md) — what each
  depth gate fails on, and the two rules that keep its ceilings honest.
- [`decisions/0003-retire-pre-rename-storage-names.md`](./decisions/0003-retire-pre-rename-storage-names.md)
  — the old names are retired outright: no compatibility readers, no copy migration.
- [`decisions/0004-defer-history-rewrite.md`](./decisions/0004-defer-history-rewrite.md) — the
  historical spelling stays in git history; deferred indefinitely, for stated reasons.
- [`decisions/decisions.json`](./decisions/decisions.json) — the decision ledger: every settled
  cross-cutting choice as a `soft`, `rule` or `gated` row, seeded from the four ADRs above plus the
  repo-wide boundaries. `gated` rows name the npm gate that fails when the decision is undone, and
  `npm run verify:decisions` checks the whole file (schema, ids, dates, `supersededBy`, paths, gates
  and the on-disk invariants). Build-excluded: only `tsx` reads it.

### Audit records

- [`code-spaghetti-audit.md](./code-spaghetti-audit.md) — evidence-backed map of the structural
  tangles found in `src/` (measurements, duplicate sites, corrections, clean list) and what each fix
  changed. Complete: the Q1→Q7 queue landed as IMP-274…282, and the ratchet rows hold the post-fix
  numbers, and Round 7 mapped every chunk cycle the allowlist then held; IMP-427 has since emptied
  `scripts/chunk-cycle-allowlist.json`, so the ratchet now runs with no exceptions.
- [`antigravity-qa-run-a.md`](./archive/antigravity-qa-run-a.md) — Run A empirical Q&A from an Antigravity
  session on which rule files auto-load, the 24,000-byte truncation boundary, precedence, and
  unverified `.agents/rules/` behavior.
- [`ai-studio-qa-run-a.md`](./archive/ai-studio-qa-run-a.md) — Run A empirical Q&A from an AI Studio
  session on what it auto-loads, its own 24 KB cut and visible marker, platform-over-repo
  precedence, and the `.agents/` discovery it could not verify from inside a session.

### Plans and handoffs

- [`plans/suggestions-backlog.md`](./plans/suggestions-backlog.md) — the owner's scratch pad of
  unimplemented suggestions, worked one entry at a time.
- `plans/handoff-<topic>.yaml` — an in-progress feature. Its `status:` list is the checkpoint; a
  handoff is deleted once every item and every verification check passes. Do not start new backlog
  work while one is open.

### Release and operations

- [`HOW_TO_CREATE_A_RELEASE.md`](./HOW_TO_CREATE_A_RELEASE.md) — cutting a version.
- [`HOW_TO_UPDATE_RELEASE_FROM_MAIN.md`](./HOW_TO_UPDATE_RELEASE_FROM_MAIN.md) — promoting `main`
  to the frozen `release` presentation branch.
- [`WORKFLOW_DEPLOYMENT.md`](./WORKFLOW_DEPLOYMENT.md) — every GitHub Actions workflow, its trigger
  and which local gate it mirrors.
- [`DEPLOY_WHAT_PUBLISHES_WHAT.md`](./DEPLOY_WHAT_PUBLISHES_WHAT.md) — the three copies of
  `deploy-pages.yml` side by side: what starts each, what each publishes, its URL, whether search
  engines may index it, its base path, and the rule that the live `release` and `main` stay Kim-only.
- [`../.github/WORKFLOWS_GUIDE.md`](../.github/WORKFLOWS_GUIDE.md) — the same workflows as a
  beginner's click-by-click guide.
- [`FULL_SWEEP_SKILL.md`](./FULL_SWEEP_SKILL.md) — the portable audit routine mirrored by
  `AGENTS.md` §"Full sweep".
- [`RECEIPTS_SKILL.md`](./RECEIPTS_SKILL.md) — the portable, non-blocking evidence-report rule
  mirrored by `AGENTS.md` §"Receipts" and pasted into prompts outside this repo.
- [`AGENT_RULES_GENERATED_FILES.md`](./AGENT_RULES_GENERATED_FILES.md) — the ledger merge plumbing,
  the claim pairing and the entry-id procedure that used to sit in `AGENTS.md` §6.

## Generated files: never hand-edit

| File | Regenerate with |
| --- | --- |
| `../MODULES.md` | `npx tsx scripts/list-modules.ts --write` |
| `../src/app/adminPlanRunSummary.ts` | `npm run plan-run-summary` (its staleness test re-runs it on every gate run) |
| `../dist/robots.txt`, `../dist/sitemap.xml` | `npm run build` (values come from `package.json#homepage`) |

`npm run verify` re-renders the generated documents from their sources and reports every line that
drifts, so a hand edit cannot survive a gate run. A prompt guardrail or an app-wide decision is a row
in [`decisions/decisions.json`](./decisions/decisions.json), gated by `npm run verify:decisions`.

## Operator pages shown in Admin

[`PRE_RELEASE_DEVICE_VERIFICATION.md`](../src/app/adminDocs/PRE_RELEASE_DEVICE_VERIFICATION.md) is the pre-release browser and
device sweep: the external test tools, the legacy engine matrix, the offline and storage round-trip
checks, and the sign-off gate before merging to `release`. It is the owner's process document and is
shown at **Admin → Pre-release verification**, bundled with the Admin chunk only.

The Admin **Run** page (`src/components/RunPage.tsx`) reads three short pages from the same folder:
[`RUN_RULES.md`](../src/app/adminDocs/RUN_RULES.md) (what one run does, and the two facts the decision
table does not hold), [`SOURCES_AND_TRAPS.md`](../src/app/adminDocs/SOURCES_AND_TRAPS.md) (the source
ladder and the traps), and [`RUN_PERMISSIONS.md`](../src/app/adminDocs/RUN_PERMISSIONS.md) (whose
permissions the page talks about, and where each list lives). They point at
`decisions/decisions.json` instead of copying it.

## Agent expectations

[`AGENT_EXPECTATIONS.md`](../src/app/adminDocs/AGENT_EXPECTATIONS.md) is the one-page how-to for picking up work —
where the queue is, how to claim an order and read its heartbeat, the four commands in order, landing on
`main` and looking at the changed screen, which repo is live, and what needs the owner (the V3 pin and the
`[OWNER]` rows) — plus the two rules every agent here is held to: verification is reported as one line, and
pushback is expected rather than tolerated. The binding text is in `../prompts/master_system_prompt.md` §1 and `../AGENTS.md` §1, pinned
by `PRM-015` and `PRM-016`; the Admin screen shows this page in a modal, so it ships with the Admin
chunk and stops being requested when the admin module is hidden.

[`MISSION_GOALS.md`](./MISSION_GOALS.md) is the paste-ready goal template for `/mission` runs: the
handoff it names, the gates and the landing that close a block, the self-solve default and the
conditions that still stop a run, and why the claim comes after the branches are clean.

## Module-level documentation

The layer and folder READMEs describe the code inside them:

- [`../sites/README.md`](../sites/README.md) — the hosted-build staging folder: manifest, Worker and the gitignored `public/` copy of `dist/`.
- [`../src/README.md`](../src/README.md) — the source root, the boot-locked entry files, and every layer.
- [`../src/app/README.md`](../src/app/README.md) — composition root and wiring.
- [`../src/app/ports/README.md`](../src/app/ports/README.md) — the capability ports screens are allowed to use.
- [`../src/components/README.md`](../src/components/README.md) — screens and shared UI pieces.
- [`../src/domain/README.md`](../src/domain/README.md) — the livestock and pedigree domain.
- [`../src/domain/importers/README.md`](../src/domain/importers/README.md) — import formats and their registry.
- [`../src/domain/exporters/README.md`](../src/domain/exporters/README.md) — export formats and their registry.
- [`../src/domain/genetics/README.md`](../src/domain/genetics/README.md) — coat-colour genetics steps (species specs, parsing, inference, simulation).
- [`../src/engine/README.md`](../src/engine/README.md) — content-agnostic engine rules and map.
- [`../src/features/README.md`](../src/features/README.md) — reusable feature modules.
- [`../src/hooks/README.md`](../src/hooks/README.md) — the workspace store and its actions.
- [`../src/hooks/workspaceStore/README.md`](../src/hooks/workspaceStore/README.md) — the workspace-store slices.
- [`../src/native/README.md`](../src/native/README.md) — the bridge surface the Android shell calls.
- [`../src/storage/README.md`](../src/storage/README.md) — browser storage, SQLite split, workers.
- [`../src/utils/README.md`](../src/utils/README.md) — the swappable browser-edge helpers.
- [`../android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/README.md`](../android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/README.md) — the Kotlin bridges.
- [`../prompts/preflight/uni/scripts/readme.md`](../prompts/preflight/uni/scripts/readme.md) — the preflight tooling scripts.
- [`../scripts/README.md`](../scripts/README.md) — what each verification gate does.

### Tooling, wrappers and storefront

- [`../.github/README.md`](../.github/README.md) — what the CI workflows, guardrails and assistant instructions are.
- [`../prompts/README.md`](../prompts/README.md) — which prompt file binds an agent and which copies are superseded.
- [`../fastlane/README.md`](../fastlane/README.md) — the Play Store listing copy the APK ships with.
- [`../android-wrapper/README.md`](../android-wrapper/README.md) — the thin Android WebView shell and its bridges.
- [`../apple-wrapper/README.md`](../apple-wrapper/README.md) — the iOS/macOS `WKWebView` contract blueprint.
- [`../ios-wrapper/README.md`](../ios-wrapper/README.md) — the placeholder for future iOS build files.
- [`../desktop-wrapper/README.md`](../desktop-wrapper/README.md) — the Windows/macOS/Linux desktop blueprint.

## Archive

[`archive/`](./archive/) holds superseded material (AI Studio export dumps, screenshots) kept for
history only. Nothing in the archive is build input; `npm run verify` does not read it.
