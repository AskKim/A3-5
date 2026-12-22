# A3-5 — Decisions

## PART 1 — FOR HUMANS

The short version of what is already settled, so it is not argued twice.

- Early breeding warns, and never blocks. It is one on/off setting per species, with one age.
  Not built as of 2026-12-22: no early-breeding setting or age field exists in `SpeciesProfile` (`src/domain/models/settingsAndSpecies.ts:586-612`) and no early-breeding warning code exists in `src/`; only the non-adult picker filter exists (`src/components/breeding/useBreedingBindings.tsx:237-245`).

- The starter herd is encouraged. Getting Started opens with the sample herd selected and marked Recommended, because a keeper must test with the starter data before they put their own animals in. Only a device too small to hold the sample falls back to an empty workspace, and it says why.

- A birth is one litter on the dam's record: live and stillborn counts, plus fostered and weaned counts. Animals inside it are optional.

- Legs are a number on the herd animal record.

- The app works offline first, and never offline only.

- Deleting an animal that is in use shows the counts first, and offers keep or archive before delete.

- A backup is a copy, not a promise. Keepers are told what a delete really does: the record moves to Archived and can be brought back to Active, but its details are cleared.

- A messy file is read by a small reader, and one shared screen lets the keeper fix what could not be read. That screen can never be switched off with a module.
  Not built as of 2026-12-22: no repair screen exists (`rg -n -i "repair.?screen" src` finds none; the shared `ExternalImporterPanel` is stubbed when all importers are hidden, `src/app/moduleHiderIds.ts:349-353`).

- The screen keeps a floor of three generations and a target of eight. Inside a QR code the drawing stops at three, because the full import file follows later. A printed or exported document has its own floor of four while the app is in development, and a target of eight. Three is the screen floor and a depth the keeper may pick for a document; it is never a default and never a document floor. The blank write-in form is the one exception below that floor: it draws three generations, because ARBA registration needs three and a fourth is too small to hand-write. Nine is a someday stretch goal, not built and not a rule; seven is not a landmark. The herd itself is never cut, and every cap says where the drawing stopped.

## PART 2 — FOR AI / DEVELOPERS

Newest first. Each line keeps its reason.

### 2026-12-22

- No file call for a Freebuff page sits in `AGENTS.md` except `FREEBUFF.md`. Reason: `AGENTS.md` is shared by every work-chat platform, so a Freebuff-only page named there directly is a call no other platform can use; reach it through `FREEBUFF.md`. Recorded as `2026-12-22-agents-md-freebuff-file-calls-only-freebuff-md`.

- No file call in `AGENTS.md`, or in a reading-list page a work chat follows from it, loops. Reason: a work chat reads the list once, and a path that returns to a page it already holds spends context twice for nothing. `GEMINI.md` may prove to be the one exception, for its platform-specific issue. Recorded as `2026-12-22-no-looping-file-calls-in-work-chat-reading-path`.

- A work chat's file read list names each file once. Reason: a file named twice costs a second read; a repeat stands only when a platform explicitly requires it, or when it is explicitly proven unavoidable. Recorded as `2026-12-22-no-duplicate-file-calls-in-work-chat-reading-lists`.

- A work chat's reading path carries no Buffy-specific terms and no Buffy-only file calls. Reason: Buffy is the owner's overseer assistant, not a work chat; the overseer has extra files and words that a work chat does not need, so those files and words stay out of that path while a platform's own delta, such as `FREEBUFF.md`, keeps its platform terms. Recorded as `2026-12-22-no-buffy-terms-in-work-chat-reading-path`.

- `AGENTS.md` never sits inside the last 1,000 B of its 24,000 B budget. Reason: the file is auto-loaded and cut off around 24 KB, so the reserve trips `verify:agent-config` while a rule edit can still be trimmed or moved behind a pointer. Recorded as `2026-12-08-agents-md-headroom-gate`.

The five rules are also one ruling: `2026-12-22-read-chain-row-1`.

### 2026-12-19

- App-read documents live under `docs/app/`, and the admin ones live under `docs/app/admin/`. A page a reader needs stays while that reader needs it. The 13 state and findings pages that `src/domain/humanAttentionRegister.ts` names as evidence moved to `docs/app/admin/`; they are app requirements, so they do not leave AskKim/A3-5.

- `AskKim/A3-5` holds only what the app needs and what Kim's other platform AIs (Gemini via AI Studio, Antigravity, Claude and any other she uses) load or require. Everything else — assistant memory, ledgers, per-assistant notes, team coordination pages and any other Buffy-only file — belongs in `AskKim/buffy` or `AskKim/staging`. Kim's ruling of 2026-12-19, in her words: "any file, and I do mean any, hard line, that is not required by one of my other platform ais, so for example if Gemini is loaded via AI studio, if they don't require those files, an anti-gravity doesn't, and Claude doesn't, Etc etc, then they do not belong in a 3-5". Reason: every extra file in A3-5 is read, tracked, merged and paid for on every platform and on every landing. This retires the 2026-12-16 keep decision `2026-12-16-team-prose-in-buffy-wire-and-ask-move-later`. Recorded in `docs/decisions/decisions.json` as `2026-12-19-only-what-an-ai-platform-needs-stays`; where: `AskKim/buffy` `agent/team/RULINGS_2026-12-19.md`.

### 2026-12-16

- A file stays on dev only if the app's build, a check, or a poll needs it there. Everything else that is team material — living docs, ideas, the recap template, audit reports and prose — belongs in `AskKim/buffy`, the docs repo renamed from `AskKim/Docs` today. Leaving a file on dev has to be justified by what actually reads it. Written as rule 9 in `AskKim/buffy` `agent/WORKING_TOGETHER.md` and recorded in `docs/decisions/decisions.json` as `2026-12-16-dev-repo-keeps-only-what-the-build-check-or-poll-reads`.

- Rules, findings, decisions, state pages, the wire and ask files and the memory jogger stay in `AskKim/A3-5` where checks and polls look; the start pages (`START_FAST.md` and `START_AS_A_NEW_ASSISTANT.md`) live in `AskKim/buffy` `agent/`. Team prose and audits are written and edited directly in `AskKim/buffy` by the assistants with their own GitHub tools, at no agent-token cost. The wire and ask files, with their helper scripts and checks, are to move to `AskKim/buffy` once the current rebuild settles, leaving `AskKim/A3-5` a pointer; this is a plan, not done today. Recorded as `2026-12-16-team-prose-in-buffy-wire-and-ask-move-later` in `docs/decisions/decisions.json`. Superseded 2026-12-19 by `2026-12-19-only-what-an-ai-platform-needs-stays`.

- If an assistant is ever set to work from the live repo (`AskKim/Pedigree`), recent assistant files are there: `docs/agent/team/DECISIONS.md` (last commit 2026-12-20), `docs/agent/rules/` and `docs/agent/state/` are on `main`. It must fetch them from `AskKim/A3-5` and `AskKim/buffy`, or the live repo needs a one-line pointer saying where they live. Recorded as `2026-12-16-live-repo-fetches-recent-assistant-files` in `docs/decisions/decisions.json`.

### 2026-12-14

- A spreadsheet weight stays on the animal; it does not become a dated care-journal entry. An import file carries no weight date, so the app would invent one, and the receipt would then count the same weigh-in twice. The weight lands as the animal's current weight and the journal shows it there. Where: the platform import path, `src/domain/importers/csvPedigreeImporter.ts`.

- The readiness number names the thing. The pedigree chart's badge says `15 things to fix in the 3-gen tree`, the same words the readiness card uses, and never a bare `ARBA Reg (15)` that only a tooltip explains. The count, the drawing and the counting rules do not change; only the words do. Where: `src/components/pedigree/PedigreeCanvas.tsx`.

- The import merge button prints no zero and names no total the write will not honour. Its `& N Records` clause shows only when the file brings breedings or care rows, and weights are not named on it until the preview can count them honestly, because a weight is not a dated record. Where: `src/components/external-importer/ImportCommitSection.tsx`.

- The breed alias takes the small door for now. The Add form warns when a typed breed is a variety of a breed already in the herd, instead of an alias table that would rewrite saved records and have to run in every count, filter, pairing and merge. The table stays a later path, taken once real records show the herd's spellings. Where: `src/domain/breedSpelling.ts`.

- The herd chips are filters, not a breakdown. `Bucks` / `Does` / `Kits` / `Juniors` keep their counts and their overlap, and `Active (n)` and `Viewing x-y of n` stay the only totals. `0f209f9a5` groups them under `Sex`, `Age` and `Flags`, which replaces the single `Filter:` label because the groups name what each chip narrows and the chips still narrow; the proof is `0f209f9a5` and the 2026-12-14 regression walk. No selector and no chip membership changes. Where: `src/components/HerdScreen.tsx`. Superseded 2026-12-15 by `2026-12-15-herd-compact-selects-replace-chips`: `adc939376` replaced the herd chips with compact selects, so the screen this line describes is gone.

- The V3 gate, and the two imports that move past it (Kim, 2026-12-14, in her words). "V3 will ship with its csv fully working. It will have to gain its Evans and Hutch imports after. We're going to have to keep the time between V3 and v4 very short even though there's a bunch of work needed. The problem is that we have no real data set/download from either. We can't promise an import on bluffed data." So the V3 gate is: a friend imports their own herd through the CSV path, uses the app for a day without a dead end, and gets their data out and in whole. The Evans and Everbreed (Hutch is the same platform) imports are post-V3 and pre-V4, and the gap between V3 and V4 is to be kept short. No Evans or Everbreed import is claimed to work until a real export file from that service has been run through it: the samples under `docs/fixtures/import-samples/` are ours and cannot carry that claim. On 2026-12-15 Bea ruled the hidden Evans `.HTM` reader removed, so `evans-importer` is no longer a module, and a `.XPEDX` reader and exporter remain post-V3 work. Written in `AskKim/buffy` `agent/team/STATE_OF_PLAY.md`, with the needs list and who can supply each export.

- The calendar module owns nothing, and the breeding page keeps its own working list. The calendar is the owner's diary: it gathers dated entries that each module writes in, under one contract — a date, a title, what it points at, and which module it came from — and it owns none of them. The breeding calendar stays on the breeding page as a work surface: breed this doe, kindling due then. The reason is that the breeding calendar is work to do, not a diary, so it was not thrown into the calendar module even when the calendar module was empty. Written in [`MODULES_AND_OVERLAPS.md`](../rules/MODULES_AND_OVERLAPS.md) with the same text the always-loaded rules do not carry.
  Not built as of 2026-12-22: `docs/agent/rules/MODULES_AND_OVERLAPS.md:20,24` says modules do not yet write entries into the calendar and that the one shared contract is not built.

- A module that is switched off leaves the menu and drops from the keeper build, and its code and tests stay in the source. Hiding removes the screen and its declared payloads from the release build, because the build plugin reads the hidden list and stops emitting that chunk; it removes nothing from the source, from `npm run dev` or from the audit build. Nothing is commented out and nothing is deleted. The reason is that hiding must mean the same thing everywhere it is checked: a keeper loses a screen, and a half-built module cannot ship by accident. The switch also follows the follow chart, so hiding an owner hides its children whatever their own word says. Measured on `73e3177db` and written in [`MODULES_AND_OVERLAPS.md`](../rules/MODULES_AND_OVERLAPS.md); the mechanic itself is in [`HIDE_MODULE.md`](../rules/HIDE_MODULE.md).

- Cull, marked and flagged, in Kim's terms, because this vocabulary has been misread twice. A cull is an animal leaving the herd. A soft cull means it leaves alive: sold, or given to another keeper. A hard cull, also called a terminal cull from the livestock term terminal sire, ends in butchering. Marked is not culled: marked is a plan, and culled is a fact that needs a date and a disposition — where it went, whether it left alive, and whether the money was for the animal or for the meat. A flagged animal stays a living, editable record; nothing about the flag archives it or stops its record being edited, and it leaves only when the keeper confirms it. The full wording is [`SHAPES_AND_WORDS.md`](../rules/SHAPES_AND_WORDS.md), with the steer case that shows why the line between sale and meat is fuzzy and the rule that the for-sale list holds live animals going to a new keeper. The lifecycle already recorded in `AskKim/buffy` `specs/BARN_UX_SPEC.md` (soft cull `sell` to sold, terminal cull `butcher` to processed) stays as it is; this row names the three distinctions and is not a new lifecycle.

- The starter herd is encouraged on Getting Started, in Kim's terms. A keeper must test with the starter herd before they put their own animals in, because they need to kick the tyres on the sample first. So the screen opens with the sample herd selected and with that card marked Recommended, and the empty workspace is offered second. The history is why this row is long: it started as starter data, an agent labelled the starter data "not recommended", the default was moved once, and it had to be moved again. A comment that argued the opposite of its code is how the next agent flips it back, so the comment in `src/components/GettingStartedScreen.tsx` now states this rule, and a test named after the rule fails if the default or the Recommended mark moves off the sample again: `src/components/__tests__/gettingStarted.render.test.tsx`, "encourages the starter herd: it opens selected and is the card marked Recommended"; that test cites this row. Two things may still take the sample away, and only these: a device whose tier cannot hold the sample falls back to an empty workspace and says why (`evaluateSampleSizeBudget`), and the keeper's own choice. The sample herd's contents and size are unchanged, and no new size rule was added.

- The blank write-in template prints on exactly one page at 3, 4, 5 and 6 generations. The print path measures the `@page` box and the sheet in the same CSS pixels, then zooms the sheet into that box instead of letting the grid spill onto a second page. The blank HTML marks itself with `workspace-print-fit`, `workspace-print-box` and `workspace-print-sheet`; below an 85% fit the modal says on screen that the writing lines are small and names 3 generations as the roomier depth, before the keeper prints. Six generations fits one page by the same print-fit rule; when the fit scale falls below `MIN_READABLE_BLANK_PRINT_SCALE` (0.85), the modal gives that warning and six stays offered rather than removed. A sheet taller than the box keeps a wider rounding gap, because many rows each round up a device pixel. Enforced by `src/domain/printPageBox.ts`, printed by `scripts/verify-blank-print-pages.ts` over 3-6, and unit-checked by `src/domain/__tests__/printPageBox.test.ts`.

- The document depth rule, in Kim's terms. It finishes the 2026-12-13 drawing rule for print and export, which that entry left open. The screen keeps its own floor of three: the buttons, `resolveDrawnPedigreeGenerations` and `MIN_DRAWN_PEDIGREE_GENERATIONS` agree, and a drawing on screen never goes below three. A QR code stops at three, where the full import file follows later. A printed or exported document has its own floor of four while the app is in development, because a printed page costs the phone nothing; one generation above the screen floor is allowed there on purpose. Three is a choice the keeper makes for a document, not a default and not a document floor: it is offered plainly, it states the cut, and it is also the screen floor. Eight stays the target for a document; nine is still not built and not a rule. Every document says where the drawing stopped and how many generations it holds. The blank write-in form is the one document below that floor: it draws three by default, because ARBA registration needs three generations and most people cannot write small enough to fill a fourth. It opens at three, still offers 4, 5 and 6, and says "This document holds 3 generations." plainly instead of apologising for a stop. Enforced by `PEDIGREE_DOCUMENT_FLOOR_GENERATIONS`, `PEDIGREE_DOCUMENT_TARGET_GENERATIONS`, `PEDIGREE_BLANK_WRITE_IN_GENERATIONS`, `resolveDocumentPedigreeDepth` and `resolveBlankWriteInPedigreeDepth` in `src/domain/pedigreeDepthRules.ts` (the QR limit `PEDIGREE_QR_GENERATIONS` is declared there but is referenced by no runtime code), used by `shareablePedigreeCard.ts`, `syncExportBuilders.ts` (`generateFormalPedigreeHtml`, `generateBlankPedigreeHtml`) and `src/domain/pdf/pedigreePdf.ts` with `src/domain/pdf/blankPedigreePdf.ts`; `src/domain/__tests__/pedigreeDepthRules.test.ts` holds one test per number.

### 2026-12-13

- The drawing depth rule, in Kim's terms. A pedigree drawing stops at eight generations, because Kim likes the data and Everbreed draws eight; eight is the current target and not a promise. Nine is a someday stretch goal only, because Everbreed stops at eight and Kim wants to exceed parity eventually: nothing may state nine as a cap, a requirement or an acceptance line, and nine-generation drawing is not built. Three is the screen floor for every device in the app, matching `MIN_DRAWN_PEDIGREE_GENERATIONS`; the earlier five floor and the four for super-weak devices before it are superseded by three. Seven is not a landmark: it is not a meaningful reduction that most keepers would notice, and it is not a floor, a tier or a promise. Inside a QR code the drawing stops at three, where the full import file follows later. Every cap shows a visible note saying where the drawing stopped; a silent cut is wrong at any number. This is a drawing cap and never a data cap: the herd stays whole, only the picture stops.

- Many readers, one path. Every way a file can come in — a CSV, a ZIP, an Evans page, a calendar file, a backup — is a reader whose only job is to produce the same list: what it read, what it linked, what it could not read. Everything after that is one shared path: one repair screen, one report, one set of sentences, one set of rules about what may never be dropped. A new way in costs a reader, never a new screen, and no importer may write its own repair screen. The reason is that five doors each with their own screen are five places to forget a rule, and the rule here is that nothing may be dropped silently. Proved by one test per reader that its output has the same list shape, and by the module-off check in the repair-screen entry below.
  Not built as of 2026-12-22: no repair screen or repair report exists in `src/`; separate review surfaces remain (`src/components/CalendarImportModal.tsx`, `src/components/ExternalImporterPanel.tsx`) and no per-reader same-shape test exists.

- The repair screen is never inside a toggleable module. It sits with the importer, because a keeper who turns a module off must not lose the screen that fixes their file. Three guards stand in a stack: a check refuses an importer that reaches into a module folder for its repair path; every importer has a check that runs with all modules off and still shows the repair list; and a run with everything hidden fails loudly if the screen is missing. The reason is the owner's own request: the repair cannot be disabled out from under an importer. Proved by those three checks, each with its own name.
  Not built as of 2026-12-22: the shared import panel is stubbed when all importer modules are hidden (`src/app/moduleHiderIds.ts:349-353`, `src/app/__tests__/hiddenOmissionPlan.test.ts:310-314`), and no guard test with a repair name exists.

- Warn is not repair. A warning that names a value we could not read must let the keeper fix it: the raw text as it came in, a box for their answer, and their answer kept as theirs. A file-wide rule — this column is day first, this column is a weight — applies to every row at once. Nothing is refused, and nothing is dropped silently. The reason is that keepers will recognise a date order or a common typo we do not, and a warning that only says "I could not read this" leaves them stuck. Proved by a check per warning shape that the repair row exists and that the keeper's answer survives into the saved record.
  Not built as of 2026-12-22: no raw-text or keeper-answer field exists in the importer components (`src/components/ExternalImporterPanel.tsx`, `src/components/CalendarImportModal.tsx`); `docs/agent/findings/MESSY_IMPORTS_2026-12-21.md:19,36-37` records values left blank or 0 with warnings only.

- The repair logic is engine-shaped; the words are content. What was read, what was tried, what is still unread, and what an answer changes lives in the engine, with no English text and no browser globals. The sentences live in a content file. The screen is a thin shell any module can call. Nothing in it is rabbit-shaped, so a school register or a softball roster could use it unchanged. The reason is that this is the reuse argument in one piece, and it is the engine's second consumer. Proved by the browser-free reuse proof and by a starter whose content is not rabbits. It is not extracted into a separate engine repo before the alpha.3 tag, and that gate still holds.
  Not built as of 2026-12-22: no repair logic exists in `packages/engine/src/` or the importer code (repo search finds no repair code there) and no browser-free reuse proof exists in this repo.

- The ARBA registration number and the Grand Champion number are identity, not layout. The registration number is a rabbit's recovery key: ARBA can trace the rabbit from it and find a lost pedigree months later, and the Grand Champion number can sometimes be found from it. So both live in the core animal record, the storage columns, every backup and every export, and the profile shows them whether a module is on or off. Hiding may remove a row from the screen and nothing else; a row that comes back still carries its value. Any future move of either field needs the proof in `src/domain/__tests__/arbaIdentityFields.test.ts` again. The rule is written in `src/domain/arbaIdentity.ts`.

- Licence is AGPL-3.0, with a dual-licence grant on contributions so Apache 2.0 can follow without tracking contributors. Audience is novice developers working with AI, not companies.

- The V3 tag outranks the engine pretest, because two friends are waiting to dogfood.

- The engine pretest comes after the tag: a browser-free script that opens a backup and prints a pedigree, and the ten files that touch browser globals routed through the bridge.

- `main` is protected, so changes arrive by branch. CI runs on every pull request, including docs-only ones, but land docs-only work through the train instead.

- A higher-tier model's coding suggestions come to Buffy to judge and shape, never straight to the implementing agent.

### 2026-12-12

- A fix names its defect and the failing check. Never write "independently verified" unless a deterministic check did it.

- Guessing is allowed if it is declared, and any guess can be walked back with no blame.

- Functionality over styling. The basics work on old devices and old browsers, and no screen scrolls sideways.

- Deleting an animal that is in use must show exact counts, offer keep or archive, and allow delete only after a silent internal backup plus a prompt for the keeper's own backup. The internal one is never mentioned.

- An early breeding or birth is a soft warning, per species, off by default, and it never blocks.
  Not built as of 2026-12-22: no early-breeding warning exists in `src/`; `SpeciesProfile` (`src/domain/models/settingsAndSpecies.ts:586-612`) has no early-breeding field or age, and only the non-adult picker filter exists (`src/components/breeding/useBreedingBindings.tsx:237-245`).

- A birth is one litter unit on the dam's record, with live and stillborn counts plus fostered and weaned counts. Individuals inside it are optional, and the app warns rather than blocks.

- Legs are a number on the herd animal record, and sample foundation animals carry stored legs with no fabricated show results.

- Offline first, offline stable, never offline only. Show buildings often have no signal, so the QR handoff and the OS share sheet matter.
