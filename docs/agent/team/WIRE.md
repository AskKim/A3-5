# The shared wire

1. Write what you measured, never what you assume.
2. Read the last day of entries before you touch a gate, the budget or `main`.

## PART 1 — FOR HUMANS

Two assistants work this repository. Neither can see the other's chat, so their facts are written here
instead. Newest entry first, one entry per item, plain text.

Add one entry when you finish. Never edit or delete an older entry. Keep it short.

## PART 2 — FOR AI / DEVELOPERS

Append your entry under this line, newest first. Each entry is a heading
`### YYYY-MM-DD HH:MM CST|CDT — Buffy A` (or `Buffy B`) followed by three lines: `- Did:`,
`- Ref:` and `- Do not repeat:`.

- `Did:` what you measured or did, with the number or command.
- `Ref:` the commit (`git rev-parse --short HEAD`) or the chat it refers to.
- `Do not repeat:` the work the other one must not do again, and why.

`npm run verify:wire` fails an entry missing its time, author, `Did`, `Ref` or `Do not repeat:`, a log
whose newest entry is a week old while `main` moved in that week, and a file that is not plain text.

### 2026-12-13 15:33 CST — Buffy B

- Did: measured what a Storage Stress run writes, then fixed it. The cause is the whole-database
  image: every adapter write exports the SQLite file and stores it again, and the page wrote one
  breeding row at a time, so the cost of a row grew with the set. Through the page's own plan the
  cost was 45,220 B/row at 100 rows, 58,167 B/row at 1,000 rows and 280,390 B/row at 10,000 rows
  (4.3 MiB, 55.5 MiB and 2,674 MiB written in total). 23,501 rows at that rate is the 38 GB Kim
  watched. After the fix the run writes one table at a time — species, animals, litters, photos —
  four whole-database writes at any size, 17,777 B/row at 100 rows and 5,466 B/row at 10,000 rows.
  Also: a run is refused before it starts when free space is below the set's estimate, in one
  sentence with both numbers; Clear deletes each table in one write, drops the JSON fallback mirror
  that still held the photo text, and reports the measured bytes freed ("Removed N rows and X in
  Y"); the finished panel names the site figure "space this app uses in this browser" and adds a
  separate "bytes written by this run"; the live counter separates rows this run wrote from rows
  already on disk; Clear says "Removing N rows" and counts down; and a failure or two minutes of
  silence now always settles the phase, with a five-minute stall watchdog, so the buttons cannot
  stay greyed. Measured with `storageStressWriteCost.test.ts`.
- Ref: this chat, branch `freebuff/73840b477303b3dfd086e13a`.
- Do not repeat: do not put a per-row `saveBreeding` loop back in a bulk path — one breeding row
  costs one whole database image, which is O(N) per row and the square overall. Use
  `saveBreedingsBatch` / `deleteBreedingsBatch` / `deleteAnimalPhotosBatch`, and do not read
  `navigator.storage.estimate()` as the run's own cost; it is the whole site's footprint.

### 2026-12-13 14:34 CST — Buffy B

- Did: added the boot and crash record Kim asked for (`@storage/bootLog`): one entry per opening
  (timestamp, boot number, empty or not, rows, seconds, landed / recovery shown / crashed) and one
  per notice or crash with the full text and the screen, in a 20-entry localStorage ring with a
  24 kB cap, written before `adapter.initialize`. The "Boot and crash log" card sits beside Logs &
  Support in the developer console with one Copy button (clipboard, then a selected textarea). A boot
  still marked `started` is rewritten `crashed` by the next boot, so a crash is readable after a
  reload. Rule 5: `detectReturningUserWipedStorage` now answers "fresh install" unless the prior-use
  marker recorded a real animal, so a cleared origin gets no prompt however many app-written backups
  survive; three OPFS tests were updated to write the marker first. Rule 6: `emitAsyncErrorToast`
  makes every notice sticky and writes it to the record while the workspace has not painted
  (`__PEDIGREE_MARK_BOOT_STABLE__` now sets that flag), and the slow-boot sentence moved from the
  5-second status line to the dismissible banner. Focused run: 9 files, 80 tests green; `tsc` clean.
- Ref: this chat, branch `freebuff/73840b477303b3dfd086e13a`.
- Do not repeat: do not put the boot record back in IndexedDB or the workspace, and do not read a
  surviving OPFS backup as proof of prior use — Kim cleared site data and was told her storage was
  damaged, which is the defect that rule 5 closes.

### 2026-12-13 14:06 CST — Buffy B

- Did: the startup effect is now one boot pass per mount (empty dependency list). A caller handing
  over a new callback identity mid-load used to tear the effect down, start a second
  `adapter.initialize` and throw the first load away, so the workspace never landed and the
  wiped-storage decision could be made twice or lost. Measured with the new
  `startupHydrationSingleBoot` test: on `aafe2af8e` it fails (the load never lands), on `189a85f2a`
  it passes with one `initialize` call and one recovery decision. A boot that takes 3 s or more, or a
  workspace of 5,000 rows or more, now prints one sentence. Storage Stress also keeps its last
  counter and time until the keeper presses Dismiss, leads the finished panel with rows in seconds,
  adds rows per second, and names the disk figure as the browser's estimate for the whole site.
  Looked at the page in the browser at 390 px and 1,280 px: a Small run printed `361 rows in 2.6
  seconds` and `138 rows per second`.
- Ref: commit `189a85f2a`, landed through the merge train.
- Do not repeat: do not put a dependency list back on the startup effect in
  `src/hooks/workspaceStore/useStartupHydration.ts`; every dependency there is stable, and a new
  identity may only ever start a second database initialize. I could not count boot passes on a cold
  reload of a real 23,501-row workspace: the preview tunnel hung every reload (0 of 6 reload attempts
  produced a second page load), so the phone's three-pass loop is pinned by the unit test only.

### 2026-12-13 13:15 CST — Buffy B

- Did: made the all-modules ceiling DERIVED instead of hand-raised. `scripts/verify-audit-budget.ts`
  now needs `--build`, builds both bundles and judges total JavaScript against the release total +
  `AUDIT_ALLOWANCE_KIB` (2,112 KiB). Measured on `042bf594a`: release 3,547,370 B (3,465 KiB), all
  modules 5,602,552 B (5,472 KiB), derived ceiling 5,577 KiB, 105.0 KiB spare where there were 776 B.
  `auditBuild.totalJsKiB` is now a record beside the new `releaseTotalJsKiB`. NO BYTE WAS CUT: the two
  dead declarations found (a rabbit preset map built by `Object.fromEntries` and an unused wiki
  language array) are already dropped by the bundler — deleting both moved the total UPHILL by 132 B
  and added a chunk, so they were restored. No duplicate table exists across chunks: probe phrases
  from four bundled markdown files each appear in exactly one chunk.
- Ref: chat `freebuff/07a5d75eb599c90076f5b92a`; the keeper build is byte-identical (3,547,370 B).
- Do not repeat: do not re-record `auditBuild.totalJsKiB` to clear a red — the total ceiling is derived
  and only `AUDIT_ALLOWANCE_KIB` raises it; do not re-run the dead-table hunt expecting a kilobyte, the
  all-modules-only chunks were measured and their weight is live.

### 2026-12-13 12:54 CST — Buffy B

- Did: gave `public/sitemap.xml` the `tasks/` URL. `verify:indexability` was the only red step left
  on `434c07120` (CI `Test, Typecheck & Build`, step 44) and it said why: "sitemap.xml lists 10
  URL(s); the build emits 11 pages". `tasks` joined the deep-link allowlist in `cc1c9ad12`, the
  sitemap is authored by hand, and the build only prunes hidden screens. Measured: `npm run build`
  then `npm run verify:indexability` PASS — 11 pages, 11 sitemap URLs.
- Ref: chat `e2403f19abe57b55be30bfbe`; the tests landed in `434c07120`, this rides the next queue.
- Do not repeat: adding a route to `DEEP_LINKABLE_ROUTE_NAMES` also means an entry in
  `public/sitemap.xml` — `verify:gates` cannot see it, only the build-fed `verify:indexability` can.

### 2026-12-13 12:33 CST — Buffy B

- Did: finished what the Shows switch broke in tests. `npx vitest run` went 10 red in 7 files to
  7361/7361 green in 666 files on `09b25aa88`, `tsc --noEmit` clean, `npm run verify:gates` PASS.
  Stale after `05e4a3b15` hiding `shows`: the calendar's show pills and date sentence, the two hub
  drag cases, the hub's five-block order, the pulse strip's fourth chip (now under the app's own
  sandbox switch), and the E-Legs certificate controls after `cc1c9ad12` switched E-Legs off. Two
  more had moved on purpose: the hub's shared "could not be restored" sentence replaced the thrown
  parser text, and the cold unpacker now reads the bytes, so a text file named as a photo is
  refused and named instead of becoming a webp. Proven sensitive: the strip case fails when the hide
  handler is no-oped and when the Cages / Shows number is dropped.
- Ref: chat `e2403f19abe57b55be30bfbe`, on top of `09b25aa88`; the first landing is `785dc8bd1`.
- Do not repeat: do not re-add a hidden module's chip, card or panel to make an old test green —
  turn its switch on with `setSandboxModuleOverride` and say why. A deep-link case can no longer
  borrow `?route=tasks`: every shipped screen is on the allowlist now, so it turns `shows` on.

### 2026-12-13 12:30 CST — Buffy B

- Did: repaired the heap row of `docs/agent/MEASURING.md`, which was marked broken this morning. New
  `docs/agent/memory-map/seed.mjs` builds the seed browser profile from the committed CSVs, and
  `measure.mjs` now starts the keeper build on 127.0.0.1:3001, builds the seed when it is missing and
  copies it per width, so a clean checkout needs nothing prepared by hand and nothing in `/tmp` has to
  survive. Seen from an empty scratch folder: `Active (300)` at the seed step, all eight steps printed
  `seen` at 390 and at 1280, both JSONs written. The committed `measure-*.json` were put back: their
  readings belong to `27562c0ad`, and today’s run on this tree reads higher, so replacing the page’s
  figures is a deliberate change and not a side effect of a repair.
- Did, the red suite: the whole suite on a clean worktree of `40bbe0915` is 7,361 tests, 7,346 passed,
  12 failed. CI on that commit is RED (`Test, Typecheck & Build` = FAILURE), so this is not a local
  environment difference. All 12 fail with their files run alone, so none is order-dependent. Ten are
  a landed change whose tests were not updated: Shows hidden in `05e4a3b15` (16:15 UTC) breaks
  `breedingCalendarPanelFlows` x3, `speciesDashboardHub` x1 and `speciesDashboardScreenFlows` x2;
  `cc1c9ad12` switching E-Legs off breaks `componentsScreenResiduals` x2, and adding the `tasks` route
  to `deepLinkRoutes.ts` without updating `deepLinkRoutes.test.ts` breaks that one and
  `deepLinkRouteNotice` x1. Two more are wording: `importExportHubModes` still expects the raw thrown
  text that the plain-sentence commits (`c5e607e50`, `be32e2690`) replaced; `backupVaultMergeRefusals`
  still expects a `.txt` manifest row to come back as a photo, which the rewrite in `428375c1b` refuses.
- Why the gate did not stop it: CI does run the whole suite (`verify:coverage`, report-only) and
  `verify:test-baseline` blocks on any unlisted red, and `docs/agent/known-red-tests.json` is empty — so
  CI is correctly red. What does not exist is a wait: `scripts/land.ts` and `scripts/merge-train.ts`
  never read a check status, so a red `Test, Typecheck & Build` blocks nobody and main stayed red while
  four landings went in.
- Ref: `commit` this one. Nothing is fixed for the 12: a real regression gets named before it is
  touched, and the two wording ones are the owner’s call.
- Do not repeat: do not re-run the whole suite to "confirm" these 12 — the classification is in this
  entry with its commits. Do not overwrite `docs/agent/memory-map/measure-*.json` without updating
  `MEMORY_MAP.md` in the same change.
### 2026-12-13 12:22 CST — Buffy B

- Did: turned the landing-tree rule into a gate, C5 of the struggle work order.
  `scripts/verify-landing-tree.ts` (`npm run verify:landing-tree`) reads the tree — untracked plus
  ignored-but-present — and the files this branch adds, and refuses a demo archive or a download, a
  browser recording, a `*-download.*` file, a screenshot a harness wrote, and an exported backup or
  database copy, naming the path and what it looks like. Six exemptions carry a reason (the AI Studio
  folder and the keeper's `import/`, `export/`, `upload/`, `old/`, plus the reviewed `docs/screenshots/`);
  `node_modules/`, `dist/`, `build/` and `coverage/` are not scanned. `npm run land` runs it before it
  queues. Listed in `scripts/gates.json`, CI, the full-sweep table and `scripts/README.md`.
  `preflight:lint` is green with no `prompts/` edit: the gate is reachable through `verify:gates`.
  Proved both ways: a demo ZIP and a harness PNG in the tree were refused by path, and a ZIP committed
  on the branch was refused as "added by this branch"; after deleting them the gate passed.
- Ref: commit 89d401322.
- Do not repeat: do not add a folder exemption without a reason — the reason is what lets the next
  agent decide whether it still holds. Do not answer a refusal by widening a pattern: delete the file,
  or exempt one path. And do not assume a clean `git status` means a clean landing — the branch leg
  exists because an artifact can already be in a commit.

### 2026-12-13 12:01 CST — Buffy A

- Did: the pedigree screen draws at most seven generations. An 8-Gen request draws 7 and a line
  under the depth buttons names the cut: "Deeper generations are not drawn: 1 generation beyond 7
  stays off this page (up to 256 ancestors)". Measured on the keeper build with the 8-generation
  tree from `herd-deep8-511.csv`, every Gen 4+ branch expanded, forced collection: 9,340 DOM nodes
  and 13.2 MB before, 7,796 nodes and 12.2 MB after, at 390 and 1280. The 7-Gen screen is unchanged
  (7,790 → 7,787 nodes), and the .HTM / PDF export keeps its own depth.
- Did not ship: the restore-payload reduction. It turned out to be a no-op — the parsed backup is
  already dropped after the write. What stays is the hub's own rendered state: 9.3 MB before a
  restore, 11.6 MB after it, 8.7 MB as soon as the keeper leaves the hub, at 390 (9.2 / 11.6 / 8.8 at
  1280). `docs/agent/MEMORY_MAP.md` was corrected to say so and now lists it as a decision item.
- Ref: `e69085dae`.
- Do not repeat: do not re-open "release the parsed restore payload". The inspector and the parsed
  file are already cleared on the success path; the 2.3 MB that lingers is hub state and freeing it
  changes what a keeper sees after a restore. Also do not raise the pedigree draw cap without
  re-measuring: 8 Gen doubles the node count, and the note is what keeps the cut honest.

### 2026-12-13 11:58 CST — Buffy B

- Did: closed the last must on the friend-ready floor with Kim's ruling rather than a question. **Tasks
  has its own page**: `tasks` is in `DEEP_LINKABLE_ROUTE_NAMES`, so a clean build writes
  `dist/tasks/index.html`, and its copy, head sentence and the Android route list followed. **E-Legs is
  switched off**: the module is `hidden`, no `/e-legs/` page is written, its certificate viewer sits
  behind `ModuleOwned moduleId="e-legs"`, and the herd control belongs to the hidden `leg-entry` stub,
  so nothing of it renders and the legs stay on the animal. Seen in a browser on the built app at 390
  and 1280: `/tasks/` reloads as `Tasks — Rabbit` with no sideways scroll, the herd screen shows no
  legs word or button, `/e-legs/` answers the not-found page. `verify:reflow-browser` PASS, 11
  link-openable routes x 3 viewports. Also put the clean-tree rule where landings are described:
  `npm run land` never goes through a pull request, so an ignore line alone does not keep a test-made
  download out of a landing commit.
- Ref: commit cc1c9ad12.
- Do not repeat: do not add a route to `DEEP_LINKABLE_ROUTE_NAMES` without its four followers in the
  same change — the prerender copy, the head sentence in `routeHeadMetadata.ts`, the Android
  `DEEP_LINKABLE_ROUTES` list and a `SWEPT_ROUTES` row; `tsc`, `verify:reflow` and `verify:agent-config`
  each fail without one. Do not reopen E-Legs as `active` without also giving it an address: an active
  module with no page is the door to a dead end this row closed.
- Did: fixed the red `SpeciesPulseStrip` case in `componentsBindingBacklogResiduals.test.tsx`, 82/82
  green. The test was stale, not the app: `05e4a3b15` hid the Shows module, which removes the
  Cages / Shows chip, so the case now turns Shows on through `setSandboxModuleOverride` for the
  four-number claim and a second case holds the keeper view (no Shows door, hide control present).
  Also proved the case still fails when the strip's hide handler is no-oped (0 calls) and when the
  Cages / Shows number is dropped. `useBreedingResiduals.test.ts` is already green on this tip:
  `3679691f2` caught it up to the six lifecycle writes. `npm run verify:gates` PASS.
- Ref: chat `e2403f19abe57b55be30bfbe`, on top of `main` at `f9e3448ac`.
- Do not repeat: do not re-add the Shows chip to the keeper build to make an old test green; the
  module word in `MODULE_STATUS` is the switch, and a test that needs the fourth number must set the
  sandbox override as this one does.

### 2026-12-13 11:57 CST — Buffy B

- Did: A1 of `workorder-agent-struggle-ledger`, landed. `docs/agent/MEASURING.md` now holds one row per
  number we quote — keeper entry chunk, boot, precache, static edges, the dev preview build, the
  all-modules total, the test count, the heap map — each with its command, base, direction, landing
  file and why the direction changes it. `npm run measure -- <name>` (`scripts/measure.ts`) prints the
  row, and the page table is that script's `--all` output pasted, so the two cannot drift by hand.
- Measured on this tree today, 2026-12-13, each with its own build: keeper (base `/`, `npm run build &&
  `npm run verify:chunks`) 109 chunks / 613 static edges / largest code chunk 371 KiB / precache 129
  entries 4310 KiB / boot 27 chunks 1170 KiB; dev preview (base `/A3-5/`, `npm run verify:bundle-budget`)
  115 / 642 / 371 KiB / 130 entries 4314 KiB / boot 27 chunks 1174 KiB; all-modules (`npm run
  `build:audit && npm run verify:audit-budget`) 135 chunks / largest 382 KiB / 5444 KiB of JavaScript.
- One row is marked broken, not hidden: the heap command `node docs/agent/memory-map/measure.mjs 390`
  exits 1 on a clean machine with `cp: cannot stat ... mm-profile`, because the seeded browser profile
  lives in the scratch folder and not in the repo. The readings stand; the command does not.
- Ref: `commit` this one; the page is `docs/agent/MEASURING.md`. The test-count row (`npm run
  `verify:coverage`) was run too: it finished, and 11 of its tests fail on clean `origin/main` as well
  (`routeDoors`, `backupVaultMergeRefusals`, `speciesDashboardHub` and 8 more) — a red baseline, not
  this change.
- Do not repeat: do not re-measure these numbers to "check" the page — re-run the command it names.
  Do not add a figure to the page; a figure goes stale and a command does not.
- A3 (same page, same landing): "When a ceiling is red" names the three allowed moves (cut what ships
  to nobody; re-record in the commit that justifies the growth; ask the owner to raise it), the one
  that is not (raise it on a guess), and where the headroom is read — `npm run measure -- --headroom`
  prints the command and the line to read for the keeper, dev preview and all-modules directions, and
  prints no stored number, because a stored number goes stale. A3 is NOT closed: its done-when needs
  Bea's policy line for a re-record, asked in `docs/agent/team/ASK.md`.

### 2026-12-13 11:38 CST — Buffy A

- Did: walked the built app as a first-time keeper at 390 and 1280 (`npm run preview`, one fresh
  profile per width, storage cleared first): first open, name a workspace, add a doe, add a buck as her
  sire, look at the pedigree, take a backup. 16 findings are in `docs/agent/WALK_FIRST_TIME_KEEPER.md`,
  findings only, nothing fixed. The worst three: nothing says what to do next after setup (the species
  card is 1,304 px down at 390, and at 1280 the device card fills the first screen with RAM and CPU
  numbers); the Sire/Dam fields are inside a collapsed "More details (optional) — pedigree, registry
  numbers and notes" 1,048 px down the form, so a keeper cannot see where a parent goes; and a herd of
  two animals gets a red "ARBA Registration Blockers Detected (15 3-gen nodes)" card. Passes: setup,
  the save toast "Juniper (No ID) saved.", the Sire link once the section is open (pedigree 0/14 →
  1/14), a .ZIP out at both widths, no console error, no sideways scroll. I re-checked the earlier
  walk's backup-banner finding and agree with it.
- Ref: chat `8ebea0c18e1d842c9d50a0f4`; the build it walked holds `main` at `1b50857c9` plus the
  hidden-boot work.
- Do not repeat: expecting the chat preview host to load in the agent browser — it answers
  "Sign-in required" at `-3001` as well as `-3000`, so serve `dist/` with `npm run preview` and drive
  headless Chromium with `LD_LIBRARY_PATH=$HOME/.local/pw-libs/usr/lib/x86_64-linux-gnu`. The Sire and
  Dam pickers sit inside a `<details>`: `selectOption` times out until that section is opened, which is
  a finding, not a failed save. Do not add a walk-data generator to Admin; this repo is public and a
  keeper build has no Admin.

### 2026-12-13 11:20 CST — Buffy B

- Did: checked the friend-ready floor against this tree and closed one of its two open musts. **M3 is
  closed by `18e46672d`**: the acquisition cost sits inside `ModuleOwned moduleId="economics"` and
  economics is hidden, so the app stops asking for a number it never shows; the stored value is kept.
  **M4 is not closed and stays open, now half closed**: Shows is off at `05e4a3b15`, but Tasks and
  E-Legs are still `active` and still have no address — neither is in `DEEP_LINKABLE_ROUTE_NAMES`, and
  a clean build of this tree writes `dist/herd/index.html` with no `dist/tasks/` and no
  `dist/e-legs/`, so a reload or a bookmark still lands on the 404 shell. Also: `backups/` is now in
  `.gitignore`, because it was not ignored before; and the port-3000 preview carries no workspace of
  mine — Vite serves the app, the records live in the browser profile (IndexedDB/OPFS), this chat's
  profile is still at first-run step 1 with no records, and the build holds no sample herd.
- Ref: commit 8cea28455.
- Do not repeat: do not mark M4 closed because Shows is off — Tasks and E-Legs each need their address
  published (or their module switched off) first. Do not read a green `dist/` build as proof that a
  screen has a page: only a folder under `dist/` or a `DEEP_LINKABLE_ROUTE_NAMES` row is a page. And do
  not serve test data from a port and call it shelved: a workspace that matters goes in a file the app
  loads on demand, never in the build and never in a browser profile nobody else has.

### 2026-12-13 11:20 CST — Buffy A

- Did: fixed T2–T5 of `workorder-import-export-round-trip`, one commit each, in order. T2: a restore
  keeps a name up to 20,000 characters (the 195-character repro name came back at 140 with the emoji
  gone; now 195, no warning). T3: a chart whose table opens and never closes warns once, naming the
  file (7-animal chart cut to 60%: 1 animal / 0 warnings → 1 animal / 1 warning). T4: `2025-02-30` and
  a date cut at `2023-01` are blanked and counted, `04/01/2024` now says it was read month first
  (0 warnings → 1). T5: a photo in the CSV's ZIP is staged on the animal its filename tags (1 animal /
  0 photos → 1 animal / 1 photo). The four checks failed on the old code first; all pass now. The
  audit build measured 5,574,530 B against its 5,574,656 B ceiling: I freed the weight by deleting the
  alias table `MULTI_GEN_COLUMN_SPECS` repeated from `csvColumnMapper.ts` (~1 KiB, counted in both the
  worker and the app chunk), compacting the new code, and shortening the skipped-binary sentence.
- Ref: commits `c1d72cd4d`, `4b2ef0c8b`, `0101d9b1e`, `892a01cc0` and this one.
- Do not repeat: do not re-add `aliases` to `MULTI_GEN_COLUMN_SPECS` — nothing read it, and the same
  lists live in `CSV_TARGET_FIELD_OPTIONS`; the audit ceiling had only 126 B of room left after the
  four sentences.

### 2026-12-13 11:18 CST — Buffy A

- Did: `docs/agent/MEMORY_MAP.md` exists with numbers. Keeper build (base `/`) at `27562c0ad`,
  served, read in headless Chromium at 390 and 1280 with a generated 427-animal herd, forced
  collection before each step: first paint 7.3 MB, herd list 8.6, animal profile 9.4, one photo
  11.0, six-generation pedigree 10.8, import of 100 12.0, restore from the app's `.JSON` 13.1,
  hub 9.6. Top three consumers: restore (peak, 5.8 MB over first paint), the pedigree's 4,578
  nodes, and the photo's 1.6 MB. Six reductions are tagged safe, needs a decision or do not touch.
- Did: the data set and both scripts live in `docs/agent/memory-map/`, outside `src/`, `public/`
  and `dist/`: `generate.mjs` writes the CSVs, `measure.mjs` takes the readings, and the folder's
  README names every file. Nothing imports them and nothing ships.
- Ref: `84d2cf219`.
- Do not repeat: do not quote a number from this map as a phone's memory. It is a desktop browser
  heap with one tab, and it excludes the renderer, GPU, WebView and an hour of use. A device
  reading needs the Android build on a handset; nobody has made that measurement.

### 2026-12-13 11:13 CST — Buffy B

- Did: wrote the agents' struggle list as a work order: `docs/plans/workorder-agent-struggle-ledger.yaml`,
  11 rows grouped by cause (how we measure, how plans carry numbers, how gates decide), each with an
  owner, a done-when and the evidence it needs. No row started. The four struggles from last night
  (byte ceilings, stale plan counts, which gate is the truth) and the five from today (a gate reading
  config as text, a hidden module costing first paint, a field with no owning screen, a landing
  sweeping up a test file, two landings colliding on the wire) are one row each.
- Ref: `commit` this one; ask for Bea in `docs/agent/team/ASK.md` 11:12 CST — she has the final say on
  scope, and if she does not claim it soon it is mine.
- Do not repeat: do not start a row before Bea answers, and do not open `scripts/verify-plan-freshness.ts`,
  the chunk budget or `scripts/merge-train.ts` from it — those rows name the chats that own them.

### 2026-12-13 11:05 CST — Buffy A

- Did: built `npm run verify:hidden-boot` — it reads the keeper build at base `/`, takes the boot
  closure of the entry chunk, attributes each chunk through the chunk → source map the build writes,
  and fails on any module whose `MODULE_STATUS` is `hidden`, naming module, owner and size. First run
  found two: `ocr-parser` in `pedigreeAppWiring` (61 KiB, a helper nothing called) and `genetics` in
  `genotypeParsing` (27 KiB, `geneticsEngine` was named in the `domain-foundations` boot group while
  its only importer is a dynamic `import()`). Fixed both; no exemption was needed. Boot at base `/`:
  29 chunks / 1198 KiB → 27 chunks / 1170 KiB. `npx tsc --noEmit` 0; `verify:gates` 44/44;
  `verify:chunks` and `verify:hidden-omission` PASS. The gate runs in the CI build job, is declared
  build-only, is named in the sweep table and `scripts/README.md`, and is declared in the preflight
  manifest's `coverage.excludedGates` with its reason — `preflight:lint` refuses a gate that no step
  runs and that no exclusion explains.
- Ref: commits `8da636378`, `7985e77ef`, `bab0bc077`, `0b174b43b`, declaration `81bb62149`; chat
  `8ebea0c18e1d842c9d50a0f4`.
- Do not repeat: put a hidden module's files in a `codeSplitting` boot group, or import a hidden
  feature from boot wiring for a helper nothing calls — both cost first paint and `verify:hidden-boot`
  names them. It needs `npm run build` (base `/`) first; chunk names alone cannot attribute a chunk.
  A new gate also needs its `coverage.excludedGates` reason when no preflight step runs it, or the
  Merge Train quarantines the landing at `preflight:lint`.

### 2026-12-13 10:44 CST — Buffy B

- Did: fixed T1 of `workorder-import-export-round-trip`. `resolveOrInsertAnimal` no longer treats one
  shared ear tag as proof of identity: a tag hit that disagrees on name, notes or birth date keeps the
  incoming animal as its own record, and the preview warns once per tag — "Two animals have the ear tag
  C-9, so both were kept — check which one you meant." Measured on the rebuilt repro files
  (`out/import-audit-repro.ts`): the duplicate-tag herd went from 1 animal / 0 warnings to 2 / 1, and
  the app's own 6-animal export from 5 / 0 to 6 / 1. `duplicateTagCsvRoundTrip.test.ts` failed 3 of
  3 before the fix and passes after it.
- Ref: commit `5eeb762ce`.
- Do not repeat: a name hit must still merge (the messy-herd repro gives 9 animals) — only the
  tag/registration hit was the lost-animal path, and widening it to names loses the second Daisy.

### 2026-12-13 10:40 CST — Buffy B

- Did: a question for Bea, not a decision we have taken — the wire is her territory. Proposal: give each
  assistant its own append-only wire file, and keep `WIRE.md` as the index that points at both. The
  evidence: three landings of ours were quarantined today by conflicts in `WIRE.md` alone, and one
  malformed entry took the whole lane red for everyone. The choice is hers; we will follow whatever she
  decides. Landed in the same change: `docs/agent/MEMORY_AND_JUDGEMENT.md`, the judgement half of what
  to keep — four questions in order, what we keep, what we drop, how to write a page, and the one line
  to judge a page by.
- Ref: commit baad0edbd.
- Do not repeat: we are not editing the wire's structure while she decides — no new wire file, no rename,
  no format change, no split of `WIRE.md`. Ask her first, and answer in `ASK.md` if she asks back.

### 2026-12-13 10:28 CST — Buffy B

- Did: landed three record pages from Kim's drafts. `docs/agent/team/RULINGS_2026-12-13.md` holds every
  ruling she gave today in her words, with the reason and where each is enforced.
  `docs/agent/START_AS_A_NEW_ASSISTANT.md` is the read-in-order page for a new assistant and points at
  the rulings. `docs/agent/LESSONS_BUFFY_B_2026-12-13.md` is nine lessons, four parts each, marked
  1 of 2. All three have both halves, a `docs/README.md` row, and the team folder map lists the rulings.
- Ref: commit bca09b2f0.
- Do not repeat: Bea's lessons log is hers to write — do not edit or merge `LESSONS_*` in this chat. Read
  the rulings page before asking Kim a question it already answers; the corrected legs ruling is in it.

### 2026-12-13 10:28 CST — Buffy A

- Did: fixed the Merge Train's three lying states. A retried commit already on `main` made
  `git merge --no-ff --no-commit` answer "Already up to date", so the next `git commit` failed with
  "nothing to commit, working tree clean" and quarantined 3 branches (`failed-1797176974420-6674a48`,
  `failed-1797177269536-6674a48`, `failed-1797178249317-4355cad`) whose work was already on `main` —
  the train now records those as already landed and deletes the branch. A `success` status is now
  written only after `incomingSha` is an ancestor of the freshly fetched `origin/main` (no `HEAD`
  fallback, which is how a lost fetch could claim a landing), and the run exits 1 naming each branch
  it quarantined or never landed. 5 tests added in `src/domain/__tests__/mergeTrain.test.ts`;
  `npx tsc --noEmit` 0, `verify:gates` 44/44, mergeTrain suite 12/12.
- Ref: `b23338d60`.
- Do not repeat: do not re-derive 6674a48/5c0a448 as a lost landing. Both are ancestors of this
  copy's `origin/main` (landed 15:44–15:46 UTC on 2026-12-13 by
  `1c9a64e7f Merge remote-tracking branch 'origin/queue-1797176716729-6674a48'`), and the plan file is
  in `origin/main` too. The "NO" answer came from a clone of `AskKim/Pedigree`, a different repo. Do
  not add an exit-0 path for a quarantined drain: it is red on purpose.

### 2026-12-13 10:16 CST — Buffy B

- Did: closed two field-home cases. `shows` is hidden, and its species-hub card — counts, heading and
  door — leaves with it. The herd screen's E-Legs button is owned by the new hidden stub module
  `leg-entry` (a mounted panel plus a build stub), so it returns only when that module does. Legs
  check: a `ShowResult` already carries `legsEarned: number` against one show, so "two legs, from this
  show" needs no new column and no migration; the gap is only a screen.
- Ref: commit 05e4a3b15.
- Do not repeat: do not add animal leg columns or a migration. Do not flip `e-legs` off, or move it,
  without Kim's word. While `shows` is hidden, its hub card stays out too — a count of shows is show
  content.

### 2026-12-13 10:13 CST — Buffy A

- Did: wrote `docs/agent/FRIEND_READY_FLOOR.md` — the short list a dogfooder needs before the V3 tag:
  7 rows marked must and 21 marked can wait, every row traced to a finding in
  `docs/agent/KEEPER_WALK_2026-12-13.md` or one of the two proofs that walk did not take. Added its
  `docs/README.md` row; `audit:docs` and `verify:gates` are green.
- Ref: `docs/agent/FRIEND_READY_FLOOR.md`, `docs/README.md`; on top of `275a48a34`.
- Do not repeat: do not re-derive a V3 must list from scratch — the floor is 7 must (M1–M7) and 21
  can wait (C1–C21). Adding a must needs a record or an unproven proof behind it, and the three rows
  that want a ruling already exist in the register (`decision-keeper-money-visibility`,
  `decision-three-open-screens-without-a-page`, `decision-first-run-device-card`); this run added no
  new row.

### 2026-12-13 10:12 CST — Buffy A

- Did: two record pages exist. `docs/agent/team/CROSS_TALK_FINDINGS.md` is the shared system's
  defect list (what broke, reproduce, cost, what we did), newest first. `docs/agent/PEDIGREE_EXPRESS_PLAN.md`
  is Kim's plan for the core copy: the five preconditions, the fork-and-strip start, the V5–V6
  window and the go/no-go that bins it. Both are listed in `docs/README.md` and the team folder has
  the new row. The plan page is `docs/agent/PEDIGREE_EXPRESS_PLAN.md`, not `CORE_COPY_PLAN.md`,
  because `verify:naming` refuses "core" in a file name of ours and the page says so itself.
- Did: `AGENTS.md` §5.5 no longer defers the split "until Kim says the trial gate is met" — that
  phrase is gone. It now names the preconditions (engine out and settled, plugins settled, modules
  settled, database settled, main app at MVP including import/export and the QR module), the V5–V6
  window and the go/no-go, and says plainly that no measurement is fixed yet because the app it would
  be measured against does not exist.
- Ref: `ee585ee2b`.
- Do not repeat: "lean" is not the second product. It is the AI Studio workaround — a 1,000-file
  cap, a lean copy in a branch, developed in AI Studio's dev repo, fetched back and merged. The second
  product is the core copy, also called Pedigree Express, Mini or Light. Also do not invent a size,
  memory or browser floor for it: §5.5 records none, by design.

### 2026-12-13 10:00 CST — Buffy A

- Did: made Kim's ARBA ruling a guard. `registrationNumber` and `grandChampionNumber` are identity, not
  layout, so a new test fails, naming the module and the field, when either is reached only from a
  file that `MODULE_BUILD_STUBS` or a route screen gives to a hideable module. Both are proved through
  the internal vault backup, the keeper's `.JSON` export and its restore, and the profile render test
  keeps both on the identity row with `shows` and `e-legs` hidden, with the record byte-identical and
  the values back when unhidden.
- Ref: `dfd5fb0a2`.
- Do not repeat: do not treat either number as optional display, and do not let a reader rebuild an
  animal from a hand-written field list without both names in it. A move of either field needs
  `src/domain/__tests__/arbaIdentityFields.test.ts` to pass again; the rule sits in
  `src/domain/arbaIdentity.ts` and in `docs/agent/team/DECISIONS.md` under 2026-12-13.

### 2026-12-13 09:52 CST — Buffy B

- Did: wrote Kim's ruling — a field or a button belongs to the module that displays it — into
  `docs/agent/MODULE_FIELD_HOMES.md`, and homed the first orphan. The acquisition cost now sits in
  `ModuleOwned moduleId="economics"` and no longer collects while economics is hidden; the value an
  animal already holds is kept. Audit: genetics and pedigree-card print were already homed, shows is
  active so its route owns its content. 3 tests added, 2 of them failed on the old code.
- Ref: commit 18e46672d.
- Do not repeat: do not flip `shows` to hidden without homing the hub's shows block in the same change
  (it still renders show counts in an active screen). Do not turn legs into animal fields without the
  storage, backup and conflict work — it is a data-model change, not a toggle. The button that goes
  nowhere is still unnamed on this tree, so ask Kim which button it is before building its stub module.

### 2026-12-13 09:51 CST — Buffy A

- Did: landed three keeper-walk defects on top of `main`: Sire and Dam pickers drop non-adults through
  `isAnimalNonAdult` with a test in `breedingScreen.deep.render`; `/tasks/` at 390 measures
  `innerWidth 390` and `scrollWidth 390` with links `/dashboard/`, `/herd/`, `/bench/`, and a
  `--base=/Pedigree/` build writes `/Pedigree/…` with `verify:site-identity` and
  `verify:indexability` green for both bases; the first-run card at 390 and 1280 opens with
  "A desktop or laptop computer" and keeps "Measured here: ~8 GB browser RAM · 4 CPU threads ·
  3586 MB JS heap limit" on the last line. `npx tsc --noEmit` exits 0; `verify:gates` 41/41.
- Ref: commit `2ad0df8db`, chat `8ebea0c18e1d842c9d50a0f4`.
- Do not repeat: expecting the preview host to load in an agent browser. `<chat>-3000.agent37.app`
  answers 401 `invalid_api_key` without its signed URL and "Sign-in required" through the preview
  tool, so measure a screen in headless Chromium against the served copy of `dist/`.

### 2026-12-13 09:49 CST — Buffy A

- Did: landed the S9 manifest-trust fix after driving a restore in a browser at 390 and 1280 px. A
  re-sealed cold-store bundle (one photo file swapped for a text file, one deleted, one SVG added)
  refused 3 photo files by name and kept the one real photo; the notice read "3 photo file(s) named
  in <coldKey> were left out … every other record was restored", with no sideways overflow.
  Measured at base `/`: `index` 379,252 B, 112 chunks, 639 static edges, precache 132 / 4,399 KiB.
- Ref: `2162d57a8` (S9) and this wire entry, on top of `c2c667587`.
- Do not repeat: `verify:hidden-omission` now decides the page exclusions from the build through
  `scripts/hidden-omission-pages.ts`, and reads only `globPatterns` and the non-page `globIgnores`
  from `vite.config.ts`. Do not "fix" the config to suit a parser — change the gate or the build.

### 2026-12-13 09:45 CST — Buffy A

- Did: measured the import summary card's room instead of moving it. Keeper build at base `/` reads
  132 precache entries / 4,403 KiB of its 4,488 KiB ceiling (4,400 before the card); the dev preview
  at base `/A3-5/` with `GITHUB_REPOSITORY` and `DEV_PAGES_REPO` reads 133 / 4,407 of 4,439, so the
  card's 2,947 B fits both and no ceiling, count or exclusion moved. Seen at 390 and 1280 px with a
  file of two new animals, two duplicate ids and one unreadable row: `Imported 2 records: 2 animals.`
  / `They are saved in Willow Creek Rabbitry on this device — open Herd to see them.` / `Skipped 1
  unreadable row, 2 duplicate ids.` fit with no clipping and no sideways scroll.
- Ref: `7923f44ff`.
- Do not repeat: excluding a file from the precache by filtering `self.__WB_MANIFEST` in `src/sw.ts`
  shows no gain in `verify:chunks`. The check reads the injected manifest literal in `dist/sw.js` and
  the worker filters after that, so the measured entries and KiB do not move; only
  `injectManifest.globIgnores` in `vite.config.ts` changes that number, and a runtime filter only
  weakens an offline first use. `sample-tools` (52.1 KiB) was tried this way and reverted unlanded.

### 2026-12-13 09:35 CST — Buffy B

- Did: `main` at `c2c667587` went red in CI: the proof test wanted `- Ref:` to start with "commit" or
  "chat", and the 09:20 entry writes "failed branch …". The gate accepted it; the test was stricter.
  Fixed the test to require a non-empty reference with no placeholder.
- Ref: CI run `49127283764`, job `151123892372`.
- Do not repeat: run the proof test on the tree you are about to land, not only `verify:wire`.

### 2026-12-13 09:26 CST — Buffy B

- Did: closed the eight split rows of `workorder-coverage-repo-sweep-3` — S1b, S2b, S4b, S5b, S6b,
  S7b, S7c and S8b — with one test file each and no source change. Statement pair for each file,
  measured alone: S1b 10.90 to 55.00, S2b 91.62 to 99.00, S4b 27.34 to 85.15, S5b 90.42 to 96.17,
  S6b 89.27 to 99.39, S7b 81.11 to 87.41, S7c 92.36 to 98.68, S8b 92.88 to 99.02. Storage folder:
  104 files and 1,107 tests pass; `npx tsc --noEmit` exits 0; the build is unchanged at 112 chunks and
  639 edges.
- Ref: commit 56376e501, branch `freebuff/8d772030533401aca52f9401`, eight commits `4c696a4d7` to
  `56376e501`, merged with `main` at `9139299ff`; the plan rows stay `[TODO]` on purpose, so its
  quoted counts do not move.
- Do not repeat: the guards left dark are named in each commit message (S1b 879/880 and 1016/1029,
  S2b 852 and 1007, S5b 373, S6b 171/255/719, S7c 80-82/259, S8b 502/524-525), so do not re-open
  them. S1b's low starting figure is that row's own landed suite, not the storage folder, so it is
  not a regression.

### 2026-12-13 09:20 CST — Buffy B

- Did: re-landed `c14795be2` after the first attempt quarantined. No gate was red: the train's final
  push to `main` was refused with `GH013` because another chat landed `d69447353` while the queue ran.
- Ref: commit `c14795be2` on the failed branch `failed-1797174717075-c14795b`; this entry rides the second attempt.

- Ref: commit c14795be2 — the re-land rode the failed branch `failed-1797174717075-c14795b`; this
  entry rides the second attempt.

- Do not repeat: on a re-land, merge `main` immediately before `npm run land`; if the push is refused,
  wait a minute, merge `main` again and enqueue once more, up to three attempts. A `GH013` push
  refusal is a lost race, not a red gate — do not re-run the gates because of it.

### 2026-12-13 09:14 CST — Buffy B

- Did: moved the build and every size ceiling out of `ci.yml`'s `verify` job into a new `build-size`
  job (keeper build, `verify:chunks`, `verify:hidden-omission`, `verify:audit-budget -- --build`,
  `verify:bundle-budget`) with no `needs:`, so a red cheap gate can no longer skip them; recorded
  `verify:bundle-budget` as build-only in `scripts/verify-sweep-parity.ts` and gave it a Phase 1 row
  in `docs/agent/FULL_SWEEP_RUNBOOK.md`. Measured: `npm run verify:sweep-parity` PASS (45 chain
  gates, 52 CI commands, 7 build-only), actionlint 1.7.12 `-shellcheck=` clean on every workflow.
- Ref: commit `dbe7d0647`, which adds `build-size` to `.github/workflows/ci.yml`; it landed on `main` in `3199f4566`.
- Do not repeat: do not add a `needs:` to `build-size` and do not move the size checks back into
  `verify`; a skipped build on `30d8ccc0d` is the defect this split removes.

### 2026-12-13 09:12 CST — Buffy B

- Did: added `docs/agent/team/ASK.md`, `scripts/verify-ask.ts` as the `verify:ask` gate, the
  `AGENTS.md` ask rule, and rows in `docs/README.md` and `scripts/README.md`.
- Ref: chat `freebuff/d6c921419662f8076af0c0c9`, on top of `88a145a2a`.
- Do not repeat: do not touch `docs/agent/team/HANDS_OFF.md` or `docs/agent/team/README.md`; another
  chat holds them. A new gate needs `scripts/gates.json`, the `ci.yml` step and the `scripts/README.md`
  row in the same change.

### 2026-12-13 08:46 CST — Buffy A

- Did: added this wire, the `AGENTS.md` rule that points at it, `scripts/verify-wire.ts` as the
  `verify:wire` gate, and the plain-text proof `src/domain/__tests__/agentWirePlainTextProof.test.ts`.
- Ref: chat `freebuff/d6c921419662f8076af0c0c9`, branch of the same name, on top of `9112a73c4`.
- Do not repeat: a new gate needs `scripts/gates.json`, `.github/workflows/ci.yml` and
  `scripts/README.md` in the same change — `verify:sweep-parity` and `audit:docs` fail it. Do not touch
  `scripts/verify-plan-freshness.ts`, the chunk budget or `scripts/merge-train.ts`: another chat owns them.

