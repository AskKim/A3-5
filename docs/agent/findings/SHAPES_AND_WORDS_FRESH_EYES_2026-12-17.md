SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Shapes and words fresh-eyes read — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This is a read-only check of [`docs/agent/rules/SHAPES_AND_WORDS.md`](../rules/SHAPES_AND_WORDS.md)
on fresh `origin/main` `defa3c4ca` (`defa3c4cabe3752fc31a3b39983fede9dff7ac02`). All 82 lines (42
non-blank) were read word for word. Every named shape, path, link, quote, count and claim was checked
against the tree and the pages it points to or overlaps: `MODULES_AND_OVERLAPS.md`, `HIDE_MODULE.md`,
`MODULE_KEEP_OFF.md`, `docs/decisions/decisions.json`, `docs/agent/team/DECISIONS.md`,
`BARN_UX_SPEC.md`, the module registry and build plugins, the backup archive, the health-reference
code and the calendar code. The source page was not edited; docs only. No code or copy changed.

**Result: 5 breaks.**

**Fix status (2026-12-17):** all 5 breaks fixed in `6b081535d` on
`docs/agent/rules/SHAPES_AND_WORDS.md`; none left open.

| Lines | What the page says | What the tree shows | Proposed wording |
| --- | --- | --- | --- |
| 18 | "Ten kinds of thing keep turning up in record-keeping apps." | The section lists eleven: Subject (20), Item (22), Event (24), Container event (26), Measurement (28), Document (30), Link (32), Party (34), Place (36), File (38), Setting (40). Both README index rows repeat "the ten groupings" (`docs/README.md:328,552`; `docs/agent/README.md:168`). | "Eleven kinds of thing keep turning up in record-keeping apps. The app has most of them, sometimes without naming them." |
| 42-48 | Heading "The two the engine is missing" above three paragraphs: Party with dated roles (44), Container event (46), and "Place can wait. It stays a label on the animal until a cage needs a history." (48). | `src/engine/` has no party, place or container-event shape (searched `Party`, `ContainerEvent`, `Place`, `ownerName`). An owner is `Animal.ownerName` (a string) with `ownershipType?: OwnershipType` (`src/domain/models/herdRecords.ts:67-68`; `src/domain/models/primitives.ts:168`), and a place is `cageLocation` (label) on the animal (`herdRecords.ts:65`). So the section names three shapes the engine does not have, one of them deferred, under a heading that says two. | "## The shapes the engine is missing" (keep "Place can wait" as the deferred one). |
| 60 | "Files the app owns go into the backup. Photos, generated PDFs, the local wiki's own pages." | The backup archive writes `pedigree-backup.json` (the workspace snapshot), `records/animals.csv`, `binder/<species>-binder.htm` (when `includeBinders` is on), `photos/manifest.json`, the photo files and `README.txt` (`src/domain/backupArchive.ts:433-529`; `WorkspaceSnapshot` at `src/domain/models/ledgerAndModules.ts:783-808`). It stores no PDFs and no wiki pages. The health library (`healthReference`, hidden in `MODULE_STATUS`) holds external health-wiki URLs (`HEALTH_WIKI_REFERENCES`, `src/domain/healthReference.ts:38-49,276-305`) and a pointer to the keeper's own vet PDF folder; `src/storage/vetDocsFolder.ts:1-13` says the app "Never uploads, mutates, or duplicates user PDF binaries into app backups". The companion page places wiki and vet files as references never copied into a backup (`MODULES_AND_OVERLAPS.md:46`). PDFs are generated on demand for Save PDF or print, not kept in the backup. | "Files the app owns go into the backup: the workspace records, photos and printable binder pages." |
| 78 | "Hidden means out of the menu, with the code still in place behind the existing module switch, never commented out and never deleted." | `HIDE_MODULE.md:8` says hiding removes screens, launchers, shortcuts and routes from the app and strips the screen code, stubbed panels and `public/` assets out of the production build (`dist/`) and offline precache. `MODULES_AND_OVERLAPS.md:62,84-86` and `docs/agent/team/DECISIONS.md:53` say the source and tests stay, the screen and payloads leave the keeper/release build, and nothing is commented out or deleted. The build plugins that do it are named in `HIDE_MODULE.md` Part 2 (`scripts/vite-plugin-omit-hidden-screens.ts`, `scripts/vite-plugin-omit-hidden-payloads.ts`). | "Hidden means out of the menu and every door, with the source and tests still in place behind the existing module switch; the screen, stubbed panels and `public/` payloads leave the keeper build. Nothing is commented out and nothing is deleted." |
| 80 | "The one exception to that rule is the pre-flight launcher prompts: those are kept as comments on purpose, because they are durable artefacts meant for another environment and a comment is what reminds Kim that they exist. They belong in real files later." | The launcher and its prompts are real files: `prompts/preflight/uni/pf-launcher-uni.md`, `pf-release-uni.md`, `manifest/preflight.manifest.json`, and 31 prompt files with 31 matching readmes under `prompts/preflight/uni/run/` and `run/read/`. No launcher prompt is kept as a comment; the only comments there are HTML markers and protocol notes (`pf-launcher-uni.md:1-12,52-96`; the SPDX and `DO_NOT_REMOVE_WITHOUT_CONFIRMATION` lines in `run/*.md`). A completed single-use step retires in place as a text line `[SINGLE-USE-COMPLETED: … \| AGENT_SKIP_LINE: …]` (`pf-launcher-uni.md:4-12,53-54`), not as a comment. | "The pre-flight launcher prompts live in real files under `prompts/preflight/uni/`; a completed single-use step retires in place with an `AGENT_SKIP_LINE` line, and nothing is commented out." |

### What matched

- Header and shape: the SPDX header, title `Dev — Shapes and words` and two parts match the docs
  contract; the file is 82 lines (42 non-blank). It has no `**Last-Edited Timestamp:**` line (noted
  below). Last change is `ad82a13d3` on 2026-12-14 16:24:22 UTC (the move to `docs/agent/rules/`);
  it was written in `e1c5ee42e` on 2026-12-14 04:57:12 UTC, which is 2026-12-13 22:57 CST — the same
  CST night as the talk, 13 minutes after the 22:44 end time the page gives. `MODULES_AND_OVERLAPS.md:8`
  calls itself the second half of the same 2026-12-13 design talk, and `docs/agent/team/DECISIONS.md:55`
  cites this page for the cull vocabulary.
- The groupings (lines 20-40, count in break 1): each named shape has a match in the tree. Subject is
  the `Animal` record (`src/domain/models/herdRecords.ts`); Item is `WorkspaceTask`, with state
  `completed` and `dueDateIso` (`herdRecords.ts:261-276`); Event is `BreedingRecord`, `CareLog` and
  `ShowEvent` in `WorkspaceSnapshot`; Container event is the show's dates, place, judge, exhibitors and
  entries (`MODULES_AND_OVERLAPS.md:38`); Measurement is weights (`weightGrams` on `Animal` and weight
  care logs); Document is the pedigree/certificate print path (`MODULES_AND_OVERLAPS.md:52`); Link is
  the parent links (`sireId`/`damId`) and a sale link; Party is `ownerName` today; Place is
  `cageLocation`; File is `AnimalPhoto`; Setting is the species profiles and workspace settings.
- The missing shapes and Place (lines 44-48, heading in break 2): there is no dated ownership link in
  the engine today (`Animal.ownerName`, `herdRecords.ts:67`), and `crm` is a registered hidden module
  (`src/app/moduleHiderIds.ts` `MODULE_STATUS`; `MODULE_KEEP_OFF.md` row `crm`). "First consumer ...
  not the owner" matches `MODULES_AND_OVERLAPS.md:36`. "Touches four groupings at once" matches
  companion line 38 (place, party, item and event at once). "Place can wait" matches companion line 50
  (the animal uses it as a label; the cage keeps being a label until it needs a history).
- Items and events (lines 50-56): a task has a state and a due date (`WorkspaceTask.completed` and
  `dueDateIso`, `herdRecords.ts:261-276`), and a breeding is a `BreedingRecord`. The Calendar screen
  reads every date from `buildBreedingCalendarMonth` fed with `shows`, `tasks` and `breedings` and is
  read-only (`src/components/CalendarScreen.tsx:5-14,64-92`; `BreedingCalendarEvent` kinds include
  `task`, `show`, `show_deadline` and `breeding_*` at `src/domain/breedingCalendar.ts:93-110`). The
  breeding page keeps its own month grid (`BreedingScreen.tsx:18,311`, `BreedingCalendarModal`). The
  calendar module is hidden at rest (`MODULE_KEEP_OFF.md` row `calendar`; decision
  `2026-12-14-five-hidden-modules-are-not-a-bundle`) and the emit contract with module origin is still
  not built (`MODULES_AND_OVERLAPS.md:20-24`); the page states it as a need ("needs one small
  contract").
- Files (lines 58-62, backup list in break 3): the reference rule matches `vetDocsFolder.ts:1-13`
  (folder pointer and metadata only; PDF binaries never enter app backups) and
  `MODULES_AND_OVERLAPS.md:46`; photos are packed into the backup (`backupArchive.ts:5,433-529`).
  "Both shapes need naming in the engine, and the backup must say which is which" is stated as a need;
  `src/engine/` holds no file-shape type today (searched, none).
- Cull words (lines 64-72): match `docs/agent/team/DECISIONS.md:55` in wording and direction. Code has
  `Animal.culled`, `cullKind?: CullKind` (`'Soft' | 'Hard'`), `cullDateIso` and `cullReason`
  (`herdRecords.ts:69-73`; `primitives.ts:102-107`); `isAnimalCullPending` and `isAnimalInHerd` carry
  the pending-versus-finished rule (`src/domain/models/helpers.ts:375-415`); the hard cull arms a
  two-press confirmation (`src/components/herd/AnimalProfileView.tsx:244,752`); `ProcessingLog` is
  the meat and pelt log (`ledgerAndModules.ts:169-190`); the pelt grade `Cull / Damaged` is a
  separate meaning (`ledgerAndModules.ts:132-138`); `forSale` and `buyerName` sit beside the cull
  fields (`herdRecords.ts:76-80`); `docs/specs/BARN_UX_SPEC.md:12` states soft `sell` to sold and
  hard `butcher` to processed. The steer paragraph is Kim's example recorded in `DECISIONS.md:55`.
- Modules and the V3 trim (lines 74-78, hidden wording in break 4): modules keeping unfinished work
  with accepted overlaps matches `MODULES_AND_OVERLAPS.md:58,64-66`. The list of what is off and why
  exists: `docs/agent/state/MODULE_KEEP_OFF.md` (11 rows) with `verify:keep-off` in
  `scripts/gates.json:7`, plus the Admin charts `MODULE_STATUS`, `ADMIN_MODULE_REFERENCE` and
  `MODULE_OWNERS`. The cull-screen hiding is a plan: there is no cull module (cull fields sit on the
  active herd screens, and there is no meat module, `MODULES_AND_OVERLAPS.md:92-98`).
- Companion link (line 82): `./MODULES_AND_OVERLAPS.md` resolves to
  `docs/agent/rules/MODULES_AND_OVERLAPS.md`, and its sections match the description: which module
  holds each thing, which module owns it, and where two modules meet.

### Notes and what could not be verified

- The page has no `**Last-Edited Timestamp:**` line; `npm run audit:docs -- --check` passes without
  it, as on `docs/agent/rules/OFF_HOURS.md` (now `AskKim/buffy` `agent/TOKEN_FREE_WORK.md`). Not counted as a break.
- The talk times 21:57 to 22:44 are not recorded in the tree (the conversation is outside it); the
  `e1c5ee42e` write time of 22:57 CST is consistent with them. Statements read as design intent —
  the grouping boundaries, the steer example, the two file shapes, the emit contract, the deferred
  Place and the cull-screen hiding plan — have no separate executable contract beyond the companion
  page, so they were checked as design statements against it.
- Both existing README index rows repeat "the ten groupings" and "the two shapes the engine is
  missing" (`docs/README.md:328,552`; `docs/agent/README.md:168`); they were not edited in this read.
- The calendar module is hidden at rest (`MODULE_KEEP_OFF.md`; decision
  `2026-12-14-five-hidden-modules-are-not-a-bundle`), and the emit contract with module origin and a
  separate item shape is still not built (`MODULES_AND_OVERLAPS.md:20-24`); "shows both" and "needs
  one small contract" were read as the screen's behaviour and the design need.
- During the read, `docs/agent/rules/SHAPES_AND_WORDS.md` was not edited; code, copy, other pages
  and gates were not edited. Only this findings page and the two README index rows were added.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `defa3c4cabe3752fc31a3b39983fede9dff7ac02` (`defa3c4ca`), fetched at
the start of the read on 2026-12-17. `docs/agent/rules/SHAPES_AND_WORDS.md` is 82 lines (42
non-blank), unchanged at the read tip and at the landing merge: last commit `ad82a13d3` on
2026-12-14 16:24:22 UTC (the move to `rules/`), written in `e1c5ee42e` on 2026-12-14 04:57:12 UTC
(2026-12-13 22:57 CST). Before landing, the branch merged fresh `origin/main` `e627ac7c9`; its
`docs/README.md` row conflict was resolved by keeping both rows, and the counts below were
rechecked on the merged tree. Read-only on the source page; docs only; no code, copy, gate or test
changed.

### Fix status

All 5 breaks are fixed in commit `6b081535d`; none left open, and no other page or code changed.

- Break 1 (line 18) — fixed in `6b081535d`: the intro says "Eleven kinds of thing" above the eleven groupings.
- Break 2 (lines 42-48) — fixed in `6b081535d`: the heading is "The shapes the engine is missing"; "Place can wait" stays as the deferred one.
- Break 3 (line 60) — fixed in `6b081535d`: the backup list reads "the workspace records, photos and printable binder pages".
- Break 4 (line 78) — fixed in `6b081535d`: hidden means out of the menu and every door; source and tests stay; screen, stubbed panels and `public/` payloads leave the keeper build; nothing is commented out and nothing is deleted.
- Break 5 (line 80) — fixed in `6b081535d`: the pre-flight launcher prompts live in real files under `prompts/preflight/uni/`; a completed single-use step retires in place with an `AGENT_SKIP_LINE` line; nothing is commented out.

**Commands and probes.**

| Check | Result |
| --- | --- |
| `npm run rules:load` | PASS; receipt `/tmp/pf-rules-receipt.bb26a9e0ec59.json` |
| `git fetch origin main`, `git rev-parse origin/main` | `defa3c4cabe3752fc31a3b39983fede9dff7ac02` at read start |
| `wc -l`, non-blank count and last commit on target | 82 lines, 42 non-blank; `ad82a13d3` (2026-12-14 16:24:22 UTC); written in `e1c5ee42e` (2026-12-14 04:57:12 UTC) |
| Grouping count probe | 11 grouping paragraphs at lines 20-40; line 18 says "Ten kinds of thing" |
| Engine shape probe | no `Party`, `ContainerEvent` or `Place` type in `src/engine/`; `ownerName` and `ownershipType?` on `Animal` (`herdRecords.ts:67-68`); `cageLocation` label (`herdRecords.ts:65`) |
| Backup probe | `buildCompleteBackupZipFiles` writes `pedigree-backup.json`, `records/animals.csv`, `binder/<species>-binder.htm` behind `includeBinders`, `photos/manifest.json`, photos and `README.txt` (`backupArchive.ts:433-529`); no PDF or wiki file; `vetDocsFolder.ts:1-13` never copies vet PDFs into backups; `healthReference.ts:38-49,276-305` holds external wiki URLs |
| Hidden-module probe | `HIDE_MODULE.md:8`; `MODULES_AND_OVERLAPS.md:62,84-86`; `DECISIONS.md:53`; hidden ids in `src/app/moduleHiderIds.ts`; plugins in `scripts/vite-plugin-omit-hidden-screens.ts` and `scripts/vite-plugin-omit-hidden-payloads.ts` |
| Preflight prompt probe | `prompts/preflight/uni/run/` has 31 `.md` prompt files and `run/read/` 31 readmes; `pf-launcher-uni.md`, `pf-release-uni.md`, `manifest/preflight.manifest.json`; no prompt kept as a comment; retired steps are `[SINGLE-USE-COMPLETED: … \| AGENT_SKIP_LINE: …]` lines |
| Calendar and task probe | `WorkspaceTask.completed`/`dueDateIso` (`herdRecords.ts:261-276`); `CalendarScreen.tsx:5-14,64-92`; `breedingCalendar.ts:93-110`; `BreedingScreen.tsx:18,311` |
| Cull probe | `primitives.ts:102-107`; `herdRecords.ts:69-80`; `helpers.ts:375-415`; `ledgerAndModules.ts:132-138,169-190`; `DECISIONS.md:55`; `BARN_UX_SPEC.md:12` |
| Doc and code reads | `SHAPES_AND_WORDS.md`, `MODULES_AND_OVERLAPS.md`, `MODULES_AND_OVERLAPS_FRESH_EYES_2026-12-17.md`, `HIDE_MODULE.md`, `MODULE_KEEP_OFF.md`, `MODULE_KEEP_OFF_FRESH_EYES_2026-12-17.md`, `DECISIONS.md`, `RULINGS_2026-12-13.md`, `BARN_UX_SPEC.md`, `docs/decisions/decisions.json`, `docs/README.md`, `docs/agent/README.md`, `src/domain/models/herdRecords.ts`, `src/domain/models/primitives.ts`, `src/domain/models/ledgerAndModules.ts`, `src/domain/models/helpers.ts`, `src/domain/backupArchive.ts`, `src/domain/healthReference.ts`, `src/storage/vetDocsFolder.ts`, `src/domain/breedingCalendar.ts`, `src/components/CalendarScreen.tsx`, `src/components/BreedingScreen.tsx`, `src/components/herd/AnimalProfileView.tsx`, `src/app/moduleHiderIds.ts`, `src/app/adminModuleReference.ts`, `src/app/moduleChangelog.ts`, `prompts/preflight/uni/pf-launcher-uni.md`, `pf-release-uni.md`, `pf-launcher-uni-readme.md`, `prompts/preflight/uni/run/` (31 prompts and 31 readmes), `prompts/README.md`, `scripts/gates.json`, `package.json` |
| `npm run audit:docs -- --check` | PASS: 4,636 files scanned, 70 READMEs, 0 findings (on this branch with this page and index rows) |
| `npm run verify:agent-doc-links` | PASS: 3,260 Markdown links across 504 files, 140 fragments (on this branch with this page indexed) |
| `git diff --check` | PASS |

**Line-by-line coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-6 | SPDX header, title, Part 1 heading | match; no Last-Edited line (note) |
| 8 | Talk date and times, purpose | date matches `MODULES_AND_OVERLAPS.md:8` and `e1c5ee42e` (22:57 CST); exact times not in tree (note) |
| 10-14 | Part 2 heading, Why this exists, "Tonight's talk" | match; write time 2026-12-13 22:57 CST same night as talk |
| 16-18 | Groupings intro and count | break 1: eleven groupings listed, text says ten |
| 20-40 | Eleven grouping paragraphs | match each shape to the models/pages named above; count in break 1 |
| 42-48 | "The two the engine is missing"; Party, Container event, Place can wait | break 2: three shapes under a two heading; Party/CRM, four groupings and Place content match companion |
| 50-56 | Item vs event; calendar shows both; breeding page's own list; emit contract | match task state/due date, calendar read model, breeding calendar, need wording; contract not built (note) |
| 58-62 | Two kinds of files; backup contents; references | break 3: backup has records, photos and binder HTM, no PDFs or wiki pages; reference rule matches `vetDocsFolder.ts` |
| 64-72 | Cull, marked vs done, steer, flagged animal | match `DECISIONS.md:55`, code fields, pending/finished helpers, two-press confirm, `ProcessingLog`, `Cull / Damaged` pelt grade, `BARN_UX_SPEC.md:12` |
| 74-80 | Modules, hidden wording, keep-off list, pre-flight launcher prompts | break 4 on hidden wording (`HIDE_MODULE.md:8`, companion `:62,84-86`); break 5 on prompts kept as comments; keep-off list and overlap rule match |
| 82 | Companion link and description | link resolves; description matches `MODULES_AND_OVERLAPS.md` |

**Checks for this findings page.** On the merged tree: `npm run audit:docs -- --check` PASS (4,636
files scanned, 70 READMEs, 0 findings), `npm run verify:agent-doc-links` PASS (3,260 links across
504 files, 140 fragments) and `git diff --check` PASS. No source-page edit, code or copy change.

**Fix-phase checks (2026-12-17).** `npm run audit:docs -- --check` PASS (4,645 files scanned, 70
READMEs, 0 findings), `npm run verify:agent-doc-links` PASS (3,280 links across 510 files, 140
fragments) and `git diff --check` PASS. Fix commit `6b081535d` edits only
`docs/agent/rules/SHAPES_AND_WORDS.md`; the status commit edits only this findings page.
