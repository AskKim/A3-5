SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Remaining-work handoff — every open plan item, its next action and its acceptance

## PART 1 — FOR HUMANS

This page is the queue. `docs/plans/*.yaml` is the ledger — one file per handoff, claimed by whichever
chat is working it — and until now no single page answered "what is actually left, who owns it, and
what does done mean". This is that page: every open plan item on `main`, grouped by hold state, each
with the work it names, why it is still open, the next concrete action, the files and commands it
touches, the acceptance criteria that make it done, and any blocker.

It is a standing handoff, not a plan: it is never claimed, it holds no `[TODO]` row of its own, and
the work it describes lives in the plan files. A plan is the unit of work; this page is the index of
units, so a reader can choose one without opening eight YAML files.

**How to take work.** Read the group you are allowed to take (a *held* plan belongs to the chat named
on it), open the plan file, claim it with the command in its `constraints:` block, then work one row
per landing. A finished plan is deleted in the run that finishes it, with its claim, and its line is
removed from this page in the same landing. If a row here disagrees with its plan file, the plan file
wins for the work and this page is the bug — fix the page.

**The three states** (they are the repo's own vocabulary, from [`PLAN_LIFECYCLE.md`](./PLAN_LIFECYCLE.md)):

- **held** — a claim file exists and its heartbeat is inside the 8-hour window. Another chat is on it;
  do not take it, do not edit its rows, do not "just fix" a stale number in it.
- **open** (free) — no claim, or a claim whose heartbeat has lapsed. `verify:plans` scores it free and
  `plans:claim -- claim` will adopt it; `WORKED-UNCLAIMED` means it was edited inside the window with
  no claim, so read that plan's recent commits before you re-solve its rows.
- **quiet** — a hold whose heartbeat is older than 8 hours. It appears on its own `QUIET` line, is
  scored free, and is adopted by the next `claim`. One plan is quiet on the tip this page was written at — `handoff-coverage-close`, §3.1.

**What only the owner can do** is in §5 of the developer half — real-account proofs, the licence and
release gate for V4, and the two Antigravity-only plans nobody else may execute. Do not decide those
inside a coding run.

## PART 2 — FOR AI / DEVELOPERS

**Provenance.** The ledger was read on 2026-12-03 on the tip this page lands with, with `npm run verify:plans` and
`npm run plans:claim -- list`: **7 open plan files, 41 open rows, 0 held, 1 quiet**, measured at
`a846c6d2`. The ledger moves under sibling landings — seven plans closed and seven opened while this
page was being written — so re-run the three commands below before trusting a count; a later tip
invalidates the counts, not the commands. Every "present on
`main`" claim below was checked against that tree with `grep`, `wc -l`, `test -e`, `git log
--diff-filter=A` or a test run, and the evidence is quoted with the item. Gates at that tip:
`verify:gates` PASS; `verify:coverage` PASS (475 files, 4,600 tests, floors held); `build`,
`verify:chunks` and `verify:hidden-omission` PASS — all re-run for this page's landing, and every path
claim below was checked against that tree. Re-measure before quoting a number
from this page — a later tip invalidates the figures, not the commands.

**Re-derive this page's own ledger** (one command each, both cheap):

```bash
npm run verify:plans                      # held/open/quiet counts, WORKED-UNCLAIMED, legacy labels
npm run plans:claim -- list               # per-plan state plus heartbeat age
npm run verify:plan-freshness -- --verbose # which open rows quote numbers the tree no longer has
```

**Reading a row.** Each item below is `plan → row`. The plan's `constraints:` block still binds: the
no-gate-weakening rules, the boot-lock files (`src/main.tsx`, `src/App.tsx`, `index.html`), and the
live-hosting surfaces (`release`, `release.yml`, `deploy-pages.yml`, the Pages source) are unchanged
by anything here. Every landing row in every plan ends the same way: `npm run verify:gates`,
`npm run build`, `npm run verify:chunks`, `npm run verify:hidden-omission`, merge `origin/main`, land
on `main`, and log one `src/domain/improvements/entries/imp-<NNN>.ts` row with `npm run regen:ledgers`
when behaviour or a rule changed.

---

## 1. Holds — none live at this tip, one quiet

No plan file carries a live `held_by:` on the tip this page lands with. `plans:claim -- list` reports
seven free plan files and one claim: `handoff-coverage-close`, under the legacy label `20b18cc`, whose
heartbeat is outside the 8-hour window — the quiet hold in §3.1, which the next `claim` adopts.

The two plans this section named at the base read are finished and deleted, with their claims, by their
own holders: `handoff-coverage-gaps-10` at `4b7574df` and `handoff-component-decomposition` at
`22d079d6`. §4 records what of the tree still bears on them. The importer plan that was handed off here
now leads §2 as the one ordinary agent-takeable plan.

## 2. Open plans — free to claim

Six of the seven plan files are free, one per subsection below; the seventh is the quiet hold in §3.
Three are `WORKED-UNCLAIMED` — edited inside the 8-hour window with no claim file
(`handoff-calendar-import`, `handoff-hosted-servers`, `handoff-antigravity-structural-debt`) — so read a
plan's recent commits before re-solving a row, and claim it first. §2.1 is ordinary agent work; §2.2 and
§2.3 are platform-locked, §2.4 and §2.5 are owner-side, §2.6 waits on the owner's deployment call.

### 2.1 `handoff-calendar-import` — bring a keeper's calendar into the record book

Goal: species codes, an `.ics` read-in, and a review that shows what matched before anything is
written. Four rows are left; the settings, reader, matching grammar and review dialog are `[DONE]`.
**Free:** the 2026-12-03 `--reason handed-off` release left no claim file and no `held_by:`, so claim it
with the command in its own `constraints:` block before editing a row. All four rows still fail their
own "why open" test at this tip, re-measured here: `logBreedingWithCascade` 0 in
`CalendarImportModal.tsx`, `CalendarImport` 0 in `hub/HubImportsPanel.tsx`, and `speciesCode` /
`calendarImport` 0 in `SpeciesEditorModal.tsx`.

**Row `apply` — create breeding records from confirmed rows.**
- *What:* the review dialog shows matches but confirming a row still writes nothing.
- *Why open:* `logBreedingWithCascade` appears 0 times in `src/components/CalendarImportModal.tsx` at
  the tip, so the write path the row names does not exist yet.
- *Next action:* call `logBreedingWithCascade` for each confirmed row, with the calendar event's date
  as the bred date and the species profile's due-date rule applied as it already is for a manual
  breeding.
- *Files:* `src/components/CalendarImportModal.tsx`, `src/domain/calendarImportMatching.ts`,
  `src/hooks/workspaceStore/useBreeding.ts` (the cascade entry point).
- *Commands:* `npx vitest run src/components/__tests__/calendarImportModal.render.test.tsx`,
  then the full landing set.
- *Done when:* a confirmed row produces one breeding record whose bred date is the event date and
  whose due date matches the species profile rule; an unconfirmed suggestion writes nothing; the
  existing modal suite still passes; one IMP entry records the write path.

**Row `google` — feed the account fetch into the same review.**
- *What:* the Settings Google fetch is not wired into the review, and one account's multiple
  calendars cannot be chosen between.
- *Why open:* the review is opened from the settings sections, but the fetch path itself is a separate
  control that never yields review rows.
- *Next action:* route fetched events through the same matching/review surface, and add a calendar
  chooser when the account returns more than one.
- *Files:* `src/components/settings-sync/CalendarSection.tsx`,
  `src/components/CalendarImportModal.tsx`, the Google client already used by the settings section.
- *Commands:* `npx vitest run src/components/__tests__/CalendarIntegrationModals.render.test.tsx`
  `src/components/__tests__/calendarImportModal.render.test.tsx`.
- *Done when:* fetched events appear as review rows with the same matching as `.ics`; a multi-calendar
  account can pick which calendar to read; nothing hits the network on launch; the `.ics` path still
  works with no account connected.

**Row `species page` — move the code editor onto the species page.**
- *What:* species codes are edited in Settings; the row wants them on `SpeciesEditorModal`.
- *Why open:* measured on the tip, `speciesCode` / `calendarImport` appear 0 times in
  `src/components/SpeciesEditorModal.tsx`, so the editor is still Settings-only.
- *Next action:* render the code editor in `SpeciesEditorModal`, writing the same
  `calendarImportSettings` storage the Settings section writes, and remove the duplicate editor from
  Settings.
- *Files:* `src/components/SpeciesEditorModal.tsx`, `src/domain/calendarImportSettings.ts`,
  `src/components/settings-sync/CalendarSection.tsx`.
- *Commands:* `npx vitest run src/components/__tests__/speciesEditorModal.deep.render.test.tsx`
  `src/components/__tests__/settingsAndSyncScreenFlows.render.test.tsx`.
- *Done when:* a species code is editable from the species page and survives reload/backup through the
  existing settings extra JSON; two species still cannot share a code (case-insensitive); Settings no
  longer offers a second editor.

**Row `hub entry` — expose the review from the Import/Export hub.**
- *What:* the hub's calendar card offers only the `.ics` export; the review has no entry point there.
- *Why open:* no hub module references `CalendarImport` at the tip.
- *Next action:* add the review action to the hub calendar card, beside the export.
- *Files:* `src/components/hub/HubImportsPanel.tsx` (or the card module it composes),
  `src/components/CalendarImportModal.tsx`.
- *Commands:* `npx vitest run src/components/__tests__/hubImportsPanel.render.test.tsx`.
- *Done when:* the hub card opens the same review, with the same no-write-until-confirmed rule, and
  the export beside it is unchanged.

### 2.2 `handoff-antigravity-structural-debt` — 12 rows (**Antigravity only**)

The plan's first constraint binds: *"Antigravity AI only. No other coding platform (Freebuff, Codex,
Claude, Cursor, Copilot, Gemini or AI Studio, Windsurf, Cline, Roo, Aider) may claim, adopt, split or
execute it. A platform that finds it leaves the file byte-identical and reports it untouched."* It is
also `WORKED-UNCLAIMED` — edited about two hours before the ledger read, with no claim file — so the owner
has to settle whether an Antigravity run is on it or it is abandoned. Everything below is documented
for that run; it is **not** an invitation to claim from another platform.

Rows are ordered cheapest-and-safest first, and the plan's own sequencing rule is that each lands
green before the next opens.

**Row `scripts/verify-sweep-hygiene.ts` — make the Node-26 rule bite.**
- *Why open:* the mismatch is `console.warn` (line 70) and `ALLOW_NODE_DRIFT` does not exist yet, so a
  green local run on Node 24 is never failed by the one check that notices.
- *Next action:* exit non-zero outside CI with one named escape hatch (`ALLOW_NODE_DRIFT=1`), keep it a
  warning inside CI, and update `AGENTS.md` §5.3 so the rule and the gate agree that it bites now.
- *Files:* `scripts/verify-sweep-hygiene.ts`, `AGENTS.md` (budget-checked at 40,960 B — it measured
  39,511 B, so the sentence has to fit).
- *Commands:* `npm run verify:sweep-hygiene` on Node 24 (must fail), `ALLOW_NODE_DRIFT=1 npm run
  verify:sweep-hygiene` (must pass), `npm run verify:agent-config`.
- *Done when:* the local run fails naming the drift, the escape hatch passes, CI on Node 26 is
  unaffected, and a test covers both branches.

**Row `scripts/verify-zero-coverage.ts` — fail a real zero.**
- *Why open:* the gate does not exist; the four aggregate floors cannot see one 64-statement module at
  0%.
- *Next action:* read the `coverage/coverage-summary.json` the run already writes, fail any `src` file
  with ≥50 statements at 0%, wire it into `verify:coverage` and into CI parity
  (`verify:sweep-parity`).
- *Files:* `scripts/verify-zero-coverage.ts` (new), `package.json`, `scripts/README.md`,
  `.github/workflows/ci.yml`, `scripts/verify-sweep-parity.ts`'s source of truth.
- *Commands:* `npm run verify:coverage`, `npm run verify:sweep-parity`.
- *Done when:* a planted zero-coverage file fails, a genuinely small or unreachable file does not, no
  floor moved, and CI runs the same gate.

**Row `scripts/silent-catch-baseline.json` — burn the baseline down.**
- *Why open:* the baseline legitimises **93 files / 277 uncommented catches** at the tip (the plan's 197 is
  stale), each reasonless catch passing up to its recorded count.
- *Next action:* add the missing one-line reasons file by file, lowering counts with
  `--write-baseline` only in a diff that also adds those comments; the target is an empty baseline and
  a raised one is never acceptable.
- *Files:* `scripts/silent-catch-baseline.json` and each file it counts; classification notes belong in
  `docs/agent/SILENT_CATCH_REASONS.md`.
- *Commands:* `npm run verify:silent-catches`, `npm run verify:silent-catches -- --write-baseline`.
- *Done when:* the count falls in every landing and never rises, and the end state is baseline
  `{}` with `verify:silent-catches` still green.

**Row `vitest.config.ts and package.json` — measure `scripts/`.**
- *Why open:* `coverage.include` is `src/**`, so the gates that decide every verdict are unmeasured.
- *Next action:* add a second vitest project or a `coverage:scripts` shard over `scripts/**` with its
  own floors, starting with `verify-indexability`, `verify-silent-catches` and `plan-claim`, and keep it
  out of the `src` floors.
- *Files:* `vitest.config.ts`, `package.json`, new tests under `scripts/__tests__/` or the repo's
  existing script-test location.
- *Commands:* `npm run coverage:scripts` (new), `npm run verify:coverage` (must be unchanged),
  `npm run verify:sweep-parity`.
- *Done when:* the three named scripts have behavioural tests, the shard reports its own coverage, and
  the `src` floors are untouched.

**Row `scripts/verify-a11y-targets.ts` and the Kotlin wrapper — widen the scan.**
- *Why open:* `SCAN_ROOTS` is still `['src/App.tsx', 'src/components']` (line 41), and no local gate
  type-checks `android-wrapper/**/*.kt`.
- *Next action:* widen the roots and fail any `.tsx` under `src/` that renders a target outside them;
  for Kotlin add either a JDK-only detekt/ktlint step or a sweep row that quotes the last
  `build-android-apk.yml` conclusion (needs `actions:read`).
- *Files:* `scripts/verify-a11y-targets.ts`, `android-wrapper/`, the sweep table in
  `docs/agent/FULL_SWEEP_PHASES.md` if the remote-conclusion route is taken.
- *Commands:* `npm run verify:a11y-targets`, `npm run verify:android`, and the Android workflow
  dispatch only when a `GH_TOKEN` with `actions:write` is present.
- *Done when:* a target added under `src/app/**` or `src/features/**` is scanned, a `.tsx` outside the
  roots fails, and the Kotlin surface has a check (or a recorded, dated conclusion) instead of
  `BLOCKED`.

**Row `package.json and a new flat eslint config` — add a real linter.**
- *Why open:* there is no linter at all (`"lint": "tsc --noEmit"`), no `eslint.config.*` at the tip,
  while two live `eslint-disable-next-line no-control-regex` directives sit in
  `src/domain/speciesMemo.ts` and `src/features/document-export/printStagePresenters.ts` and `imp-266`
  forbids a suppression nothing can catch.
- *Next action:* add a flat `@typescript-eslint` + `react-hooks` config, warn-only first, ratcheted the
  way the silent-catch baseline works, run it inside `verify:gates`, and rename the existing script to
  `typecheck` so one name stops meaning two checks.
- *Files:* `package.json`, `eslint.config.mjs` (new), the two files carrying the live suppressions,
  `scripts/README.md`.
- *Commands:* `npm run lint` (new linter), `npm run typecheck` (renamed), `npm run verify:gates`,
  `npm run verify:sweep-parity`.
- *Done when:* the linter runs in the gate chain, its findings are ratcheted rather than dropped, the
  two suppressions are either resolved or explained, and both names do one thing each.

**Row `tsconfig.json` — `strictNullChecks`.**
- *Why open:* `grep strictNullChecks tsconfig.json` is 0 and `npx tsc --showConfig` confirms no
  `strict`, so `null`/`undefined` are accepted everywhere while the storage layer returns `T | null`
  by design.
- *Next action:* turn the one flag on, then fix area by area (engine, domain, storage, hooks,
  components) with `verify:engine` and `verify:layers` green after each; `strictPropertyInitialization`
  and `noUncheckedIndexedAccess` are later steps, never bundled with a feature commit.
- *Files:* `tsconfig.json` and the files each area's error list names.
- *Commands:* `npx tsc --showConfig`, `npm run lint`, `npm run verify:engine`, `npm run verify:layers`.
- *Done when:* `strictNullChecks` is on, `tsc --noEmit` is clean with no `as any` / `@ts-ignore` /
  `@ts-expect-error` added, and the layer/engine gates are green.
- *Blocker:* the error count is unmeasured; it sets the row's size once measured — record it in the
  plan before starting.

**Row `vitest.config.ts` and `src/domain/__tests__/modelsDateParsing.test.ts` — un-pin the pool.**
- *Why open:* the forks pool stays because a `--pool=threads` trial surfaced an order-dependent
  timezone failure that mutates `process.env.TZ`; the config's own comment still calls it "a real
  defect, not a knob".
- *Next action:* pass the zone to the call under test instead of mutating the environment, re-try
  `--pool=threads`, and record the measured wall in `AGENTS.md` §5.3 as a fresh number.
- *Files:* `vitest.config.ts`, `src/domain/__tests__/modelsDateParsing.test.ts`, `AGENTS.md`.
- *Commands:* `npx vitest run src/domain/__tests__/modelsDateParsing.test.ts`,
  `npx vitest run --pool=threads`, `npm run verify:coverage`.
- *Done when:* the test passes under both pools in either order, the config's comment is gone with the
  pin, and the measured wall is written down.

**Row `scripts/chunk-budget.json` and the boot closure — undo the re-record.**
- *Why open:* the largest-chunk/precache/boot budgets were raised across the shell-overlay extraction
  (the row records each raise and the commit that caused it) and `src/App.tsx` imports
  `AppShellModals` eagerly, so the whole overlay group rides the boot closure.
- *Next action:* lazy-load the overlays per route or split the eager barrel so the largest-chunk budget
  can return to its pre-extraction value; `src/App.tsx` is boot-locked, so the same diff must update
  `BOOT_ENTRY_LOCK_CHECKSUMS`.
- *Files:* `src/App.tsx`, `src/components/AppShellModals.tsx`, `src/domain/improvementRegistry.ts`
  (lock checksums), `scripts/chunk-budget.json`.
- *Commands:* `npm run build && npm run verify:chunks`,
  `npx tsx scripts/verify-chunk-graph.ts --write-budget` only for a measured reduction, `npm run
  verify:hidden-omission`.
- *Done when:* the budget is re-recorded **downward** with the measured delta named in the commit, the
  boot checksums are regenerated in the same diff, and chunks/hidden-omission are green.
- *Blocker:* the row says not to take it while the chat that extracted the overlays is still landing —
  coordinate before touching `App.tsx`.

**Row `scripts/ and the entry scaffolder` — derive the rationale keys.**
- *Why open:* nothing derives `INVARIANT_RATIONALES` from the registry, so an entry landing without its
  keys leaves the registry test failing while `verify:improvements` stays green.
- *Next action:* add a `regen:rationales` step that appends a key for every invariant the registry
  knows and prunes the dead ones, wire it beside `regen:ledgers` in the pre-commit/CI path, and keep
  the derived text a placeholder the author replaces in the same diff.
- *Files:* `scripts/` (the new step), `src/domain/improvements/rationales.ts`,
  `docs/AGENT_RULES_GENERATED_FILES.md`, the `package.json` script list and `scripts/README.md`.
- *Commands:* `npm run regen:rationales` (new), `npm run regen:ledgers`,
  `npm run verify:improvements`.
- *Done when:* a newly landed entry without hand-written rationales still passes, a dead key is pruned
  by the step rather than by hand, and `verify:improvements` is green.

**Row `src/domain/models.ts` 3,568 / `src/domain/geneticsEngine.ts` 2,723 /
`src/domain/improvements/rationales.ts` 3,858 — the three non-component giants.** (Tree at the tip:
3,571 / 2,723 / 4,028 — the numbers in the label are the plan's, see §4.4.)
- *Why open:* all three exceed 2,000 lines at the tip and no other plan owns them
  (`handoff-component-decomposition` stops at `.tsx` and its own cluster list).
- *Next action:* split by concern, not by line count — `models.ts` by the record families it carries
  (animals, breeding, chores, finance, client registers), `geneticsEngine.ts` by step (locus tables,
  genotype inference, COI and relationship maths, breeding-outcome sampling) — and let `rationales.ts`
  shrink through the `regen:rationales` row instead of being carved, since it is a derived map.
- *Files:* the three files, plus one new module per concern with its `MODULES.md` and
  `EXTRACTION_INVENTORY.md` lines.
- *Commands:* `npx tsx scripts/list-modules.ts --write`, `npx tsx scripts/verify-inventory.ts --write`,
  the full landing set.
- *Done when:* each split keeps a scripted fixture set byte-identical against a merge-base worktree,
  logs one IMP entry, and leaves the module/inventory renders current.

**Row `the 90 function bodies over 250 lines` — make the count re-derivable, then burn it down.**
- *Why open:* the audit's second HIGH is spans rather than files, and its 90 came from a one-off brace
  match nobody can re-run.
- *Next action:* first make the count reproducible — brace-matched spans over `src/**` printed as a
  top-N table with file, name and line count, wired in beside the audit's size bands — then extract the
  largest bodies that live in `.ts` files, one per commit, recording the count after each.
- *Files:* the audit script that prints size bands (`prompts/preflight/uni/reports/spaghetti-audit.md`
  is the source of the findings), plus each `.ts` file a body is extracted from.
- *Commands:* the audit's own re-run command, then the full landing set per extraction.
- *Done when:* the count can be re-derived by a command, every extraction is behaviour byte-identical
  against a worktree, the count is recorded after each landing, and no commit bundles two bodies.

### 2.3 `handoff-antigravity-verify-coverage` — 8 rows (**Antigravity only**)

Same Antigravity-only constraint; free, no claim, no claim file by design. Its premise has moved: the
plan exists because a previous run stopped before `verify:coverage`, and coverage is **green** at this
tip (473 files / 4,587 tests, floors held). Rows 2–7 are conditional work ("fix what the run
names", "tests added for the fix", "gates", "build and chunk gates", "registry entry", "landing on
main"), so with no failure there is nothing to fix.

- *What:* finish the half-done verification run, then delete the temporary sandbox note and the plan.
- *Why still open:* the file has not been closed out, and `docs/agent/SANDBOX_GIT_REFS.md` (plus its
  row in `docs/agent/README.md`) is still present at the tip.
- *What each row asks for,* in the plan's order: (1) `verify:coverage on main` — run it on Node 26
  and record the failing files, assertion lines and four totals; (2) `failures it names` — fix each at
  its cause, never by silencing, skipping, moving a floor or narrowing an include; (3) `tests added for
  the fix` — behaviour tests, not render smoke; (4) `verify:gates` green on the fixed tree; (5) `build
  and chunk gates` — `build`, `verify:chunks`, `verify:hidden-omission`, re-recording only a
  merge-caused delta; (6) `registry entry` — one IMP row when the fix changes behaviour or a rule;
  (7) `landing on main` — merge, land, confirm the SHA; (8) `docs/agent/SANDBOX_GIT_REFS.md` — delete
  the note and its `docs/agent/README.md` row, delete this plan and release its claim. Rows 2–6
  collapse to "nothing to do" while row 1 is green, which it is.
- *Next action:* record the green coverage run in row 1, mark rows 2–7 as satisfied-by-no-failure with
  the command output, then do row 8. Keep the note only if `git config --get remote.origin.fetch` is
  still empty in a freshly provisioned workspace, and then say so with that evidence.
- *Files:* `docs/agent/SANDBOX_GIT_REFS.md`, `docs/agent/README.md`,
  `docs/plans/handoff-antigravity-verify-coverage.yaml`.
- *Commands:* `npm run verify:coverage` on Node 26, `npm run verify:gates`, `npm run plans:claim --
  release --plan handoff-antigravity-verify-coverage --mine <label>`.
- *Done when:* the plan and its claim are gone, the temporary page and its index row are gone, and the
  landing commit says why.
- *Blocker:* none for the close-out; **platform-locked** — only an Antigravity run may execute it.

### 2.4 `handoff-oauth` — 2 rows (**owner-account blocked**)

Both rows are real-account proofs an agent sandbox cannot run: no account, no credential, no second
device. `verified:` records the transports' suites as green and the proofs as owner-side.

- *Row `(blocked: owner-account) src/storage/cloudAppFolderSync.ts` (Google Drive AppFolder):* connect a Google account on two
  devices, push a delta from A, read it on B, restore from it. **Done when** a delta written on one
  device appears on the second and restores cleanly against a real account.
- *Row `(blocked: owner-account) src/components/CloudAppFolderSyncPanel.tsx` (OneDrive AppRoot):* the same two-device cycle with
  a Microsoft account, then take the connection offline mid-sync (or exhaust quota) and confirm local
  records are intact. **Done when** the cycle works end to end and an injected offline/quota failure
  leaves local records untouched.
- *Constraints:* no secret, token or client id in the tree or in chat; do not soften the panel's
  "local saves commit first" promise to make a failure disappear — a failure that damages local
  records is a defect to fix.
- *Blocker:* owner — needs real Google and Microsoft accounts and two devices.

### 2.5 `handoff-v4-engine-extraction` — 8 rows (**release-gated, owner decisions**)

The plan is explicitly post-`0.1.0-alpha.3`: *"Do not start while 0.1.0-alpha.3 is unreleased."* The
tree is still on `0.1.0-alpha.3` (`package.json`), so this is not startable yet. Recorded so the
reasoning is not lost; the milestones are M1–M8 in the plan.

Each milestone is done only when `npm run verify`, `npm run build` and `npm run verify:chunks`
are green (the plan's own constraint), plus its own condition:

- *M1 `scripts/audit-layers.ts + scripts/rehearse-engine-extraction.ts + scripts/list-modules.ts`
  (re-baseline):* run `verify:layers`, `verify:engine`, `verify:extraction`, `verify:modules`;
  recount framework vs content modules and LOC; confirm
  `src/engine/storage/sqliteWasmStorageAdapter.ts` still routes every write through `persistDatabase()`;
  correct the plan if a number moved. **Done when** the four gates are green and the recounted numbers
  are written into the plan.
- *M2 `src/utils/` disposition (12 files):* per-file verdict — adopt an existing library
  (`useAccessibleDialog`, `useVirtualWindow`), keep in Pedigree (`useSpeciesReset`, the web bridge
  hooks, `googleCalendarClient`, web/DOM helpers), or fold into the engine. **Done when** all twelve
  carry a recorded verdict and nothing has moved or been deleted before its verdict exists.
- *M3 `src/engine/storage/sqliteOpfsVfsAdapter.ts`:* OPFS VFS driver behind the unchanged
  `IStorageAdapter`, worker boundary for sync access handles, one-time migration from the whole-image
  blob, sql.js kept as the no-OPFS fallback. Reconcile the VFS choice with
  `src/engine/storage/crossTabSync.ts` (a PWA opens in two tabs). **Done when** the storage suite passes
  through the OPFS VFS in a Worker, the migration runs once against an existing blob, the sql.js
  fallback still passes with OPFS absent, and `verify:layers`/`verify:engine` stay green.
- *M4 `package.json (framework)`:* exports map for the 38 external `@engine/*` / `@features/*`
  specifiers, `fflate` plus an optional `sql.js` peer, `@utils` alias, and the relative `../utils`
  sweep. **Done when** every external specifier resolves through the exports map, the package builds
  with the declared peers, and `tsc --noEmit` plus `verify:layers` pass.
- *M5 gate split:* `src/domain/__tests__/modularLayerArchitecture.test.ts` plus repointing
  `verify:layers`, `verify:engine`, `verify:extraction`, `verify:readmes`, the `MODULES.md`
  generator and `EXTRACTION_INVENTORY.md`. **Done when** each half gate runs its own side,
  `verify:sweep-parity` still lists every gate, and both renders come from their writers.
- *M6 `(new repo) engine`:* shared checkout/submodule first, versioned npm releases only with a second
  adopter. **Owner:** settle the licence before publishing (AGPL-3.0-or-later today). **Done when** the
  separate repo compiles the extracted package, Pedigree consumes it from that shared checkout, and the
  licence is recorded.
- *M7 `(new repo) starter template`:* offline PWA shell, manifest, router, storage wiring.
  **Done when** a fresh clone reaches a running offline PWA with one documented command and its
  manifest, router and storage are wired.
- *M8 `src/domain/improvements/registry-part-*.ts` (log):* IMP entry with the ledger fields, then
  `npm run regen:ledgers`. **Done when** the entry is in the ledger, `IMPROVEMENTS.md` is the fresh
  render, and the landing set is green.
- *Blocker:* the alpha.3 release (owner procedure) and, for M6, the licence and repository decisions.

### 2.6 `handoff-hosted-servers` — the site's preview and production servers (**owner approval**, not code)

The two Freebuff Sites environments of project `ab3a665d-3756-4893-9df0-110e9418154b` are not serving
this tree. The preview is **published but frozen** on the 2026-12-01 deployment — `/build.json` names
`assets/index-5FOmHT3y.js`, built `2026-12-01T21:15:38Z`, `/version.json` says `0.1.0-alpha.3` — and a
redeploy from a different chat is refused with `site_deployed_from_another_chat`. Production has
**never been deployed**: `deployed_at` is null, `published` is false, and
`https://a3-5-26wjz8.freebuff.site/` answers 404. So the owner's phone still runs a build without the
restore-checksum fix that landed as `1c5e16a8`.

- *Rows:* **preview** — rebuild and stage `main` (`npm ci`, `npm run build`, `npm run sites:stage`),
  then deploy `sites/deploy.json` with `replaceChat` naming the chat that owns the current deployment
  (`00e46e3e-76e8-4f63-8b51-fc8527ef32f6`) and read `/build.json` back. **production** — deploy the
  same staged manifest, then `sites_set_published` once the preview checks out. **phone** — load the
  redeployed preview and restore the same rolling backup without the checksum error.
- *Why open:* the code is landed and green; what is missing is a deployment, and the preview's belongs
  to another chat, so `sites_deploy` refuses this one by name.
- *Next action:* the owner confirms the replacement; then rebuild, stage, deploy the preview with
  `replaceChat`, read the build back, and ask for the production go-ahead before publishing it.
- *Files:* `sites/deploy.json`, `sites/worker.js`, `sites/public/` (generated), the `sites_*` tools.
- *Constraints:* `replaceChat` and the production publish are the owner's calls, never an agent's;
  build from a clean, green `main`; `sites/public/` is generated and never committed; GitHub Pages
  (`release`, `deploy-pages.yml`, the Pages source) stays untouched; no credential in the tree or
  chat; do not unpublish, delete or recreate the site to escape the refusal.
- *Blocker:* owner — the replacement confirmation and the production publish authorization. An agent
  can rebuild and stage, not replace either environment. The live state above is the last recorded observation: `sites_inspect` is not available on this runner's backend, so it was not re-checked at this tip.

---

## 3. Quiet holds — one on this tip

A quiet hold is a claim whose heartbeat is older than the 8-hour window: the plan is **scored free** by
`verify:plans` and `claim` will adopt it, but the holder named on the file is still the last chat that
worked it. On this tip that is `handoff-coverage-close`, held as `20b18cc` (a pre-`c<hex6>` legacy
label) with a heartbeat of 22.8h, so it appears as `QUIET coverage-close (20b18cc, 23h)`. Its rows are coverage work of the same kind as `handoff-coverage-gaps-10`, and it is the only plan here
whose hold a chat may adopt without waiting for a release — claim it (the command records the adoption)
or ask its holder to confirm it abandoned.

### 3.1 `handoff-coverage-close` — close the coverage ratchet (quiet)

Goal: cover three named seam lines, re-check the residual `src/domain/geneticsEngine.ts` arms, record
every dark line no honest caller can reach in `docs/agent/COVERAGE_DARK_LINES.md` with its reason, and
refresh the coverage floors from a measured run. Four rows, none of them started:

| Row | What it asks for | Acceptance |
| --- | --- | --- |
| `src/storage/__tests__/pwaUpdateFinalSeams.test.ts` | Drive `checkForPwaUpdateNow` with a registration whose `update()` throws (the catch arm that answers `unavailable`) and `initPwaUpdater`'s `onRegisteredSW` with no registration at all — exported functions only. | Both arms are covered through the public API; the test fails if either branch stops answering `unavailable` / no-registration. |
| `src/components/__tests__/pwaInstallDialog.render.test.tsx` | Add the Escape-key close, the only public render path that invokes the install dialog hook's `onClose`. | Rendered output shows the dialog closing on Escape, with no direct hook call. |
| `docs/agent/COVERAGE_DARK_LINES.md` | Measure every remaining dark line in the ratchet backlog and record the ones no public caller can reach, each with its concrete reason. | Every dark line is either covered by a test in this plan or listed with a reason a later agent can check; no line is left unaccounted. |
| `vitest.config.ts` | Refresh the floors and their documented measurement from the final full run. | Floors are the measured values of that run (never hand-rounded) and `npm run verify:coverage` is green at the new numbers. |

- *Why still open:* all four rows are `[TODO]` and the plan's `verified:` and `next_action:` both read
  `pending`; its claim has not been touched since 2026-12-02T20:13Z.
- *Files:* the two test files above, `docs/agent/COVERAGE_DARK_LINES.md`, `vitest.config.ts`, and the
  sources they exercise (`src/storage/pwaUpdateManager.ts`, `src/components/PWAInstallButton.tsx`,
  `src/domain/geneticsEngine.ts`).
- *Commands:* `npx vitest run <the row's test file>`, `npm run verify:coverage`, then the landing set.
- *Constraints the plan sets:* no test may call a private helper or fabricate module state; no
  snapshots, guessed expectations or lowered floors; every live hold is left alone; the boot-lock files
  stay untouched.
- *Blocker:* the hold is quiet, not live — adopt it with
  `npm run plans:claim -- claim --plan handoff-coverage-close --mine <label>` (the command reports the
  adoption), or confirm with `20b18cc` that it is abandoned. Do not tick its rows under another chat's
  live hold, and do not edit the file without claiming it.

## 4. Ledger corrections this audit found

These are recorded rather than fixed, because the plan files are held by other chats and a held file is
its holder's to edit. Each one means the plan reads staler than the tree does:

1. **`handoff-coverage-gaps-9` closed while this page was written.** All eight test files landed at
   `9dbb5a16` and pass (113 tests), and the base commit no longer carries the plan file or its claim —
   the audit's finding was that the rows were done, and the holder closed it. It is kept here as the
   worked example of this page's job, not as a queue item.
2. **`handoff-sweep-red-tip-and-rescan` closed while this page was written.** Its first three rows
   were already present in the code when this audit read them (`knowledge:write` in the merge hook,
   `staleRenders()` refusing in the pre-merge check, the hook witness asserting it), and the base commit
   no longer carries the plan file or its claim — its holder finished the page refresh and closed it.
3. **`handoff-coverage-gaps-10` and `handoff-component-decomposition` closed after this page's base
   read**, each with its claim: `4b7574df` deleted the coverage plan "again after a merge re-added it",
   and `22d079d6` closed the cluster row and deleted its handoff. Their rows were done, so §1.2 and §1.3
   are gone from this page. What the tree shows at this tip: `ExternalImporterPanel.tsx` 2,243 → 44
   lines and `DiagnosticsAndSupportPanel.tsx` 2,043 → 201, so the splits landed;
   `AnimalEditorModal.tsx` is 2,001 and is the only `.tsx` still over 2,000, and `MainActivity.kt` is
   961.
4. **`handoff-antigravity-structural-debt` numbers drifted:** `rationales.ts` is 4,111 lines and
   `models.ts` 3,571 (the plan says 3,858 and 3,568), `geneticsEngine.ts` is 2,723, and the silent-catch
   baseline is 96 files / 280 uncommented catches (the plan says 197). Re-measured at this tip;
   re-measure again before quoting any of them.
5. **`handoff-antigravity-verify-coverage`'s premise is satisfied:** coverage is green (475 files,
   4,600 tests at this tip), so rows 2–7 have no failure to fix and only the close-out remains.
6. **`handoff-oauth` and `handoff-v4-engine-extraction` are not agent work at all** — one needs owner
   accounts, the other waits on the alpha.3 release and a licence decision. They are listed so a
   reader does not mistake "free" for "takeable".
7. **`handoff-v4-engine-extraction` row 7 trips a freshness `ADVICE`.** It names
   `src/engine/storage/sqliteOpfsVfsAdapter.ts`, which does not exist and which the row does not say it
   creates; the plan's M3 row is the one that creates it (§6), so the advice is noise rather than a
   stale path. Recorded here rather than re-worded, because the file is its own plan's, not this page's.
8. **A merge can re-add a deleted plan file.** `4b7574df` is the second deletion of
   `handoff-coverage-gaps-10.yaml`: a sibling merge resolved a conflict by keeping its older side, the
   finished plan reappeared, and `verify:plans` fails a plan whose rows are all `[DONE]` while the file
   exists. After a merge, check `git ls-files docs/plans` before reading the ledger.

`npm run verify:plan-freshness` is the machine check behind point 4; it fails an open row that quotes a
budget the tree contradicts and advises on stale test totals. It cannot see points 1–3 or 8, which is why
they live here.

---

## 5. Owner-only decisions

Nothing below is an agent decision, and none of it should be silently resolved by a coding run:

| Decision | Why only the owner can take it | Where |
| --- | --- | --- |
| Google and Microsoft two-device AppFolder/AppRoot proofs | Needs real accounts and two devices; no agent environment has either | `handoff-oauth` |
| Whether V4 work starts, and under which licence | The plan is post-`0.1.0-alpha.3` and publishing needs a licence call (AGPL-3.0-or-later today) plus new repos | `handoff-v4-engine-extraction` M6/M7 |
| The alpha.3 release itself | Tags and the release workflow are the owner's procedure; agents stop at a green gate row | `docs/HOW_TO_CREATE_A_RELEASE.md` |
| The two Antigravity-only plans: keep the platform lock, or open them to other platforms | Their own constraint forbids any other platform from claiming or executing them, and one is `WORKED-UNCLAIMED` (edited before the ledger read, no claim) | §2.2, §2.3 |
| Four campaign-level calls recorded by the sweep handoff (conflict-supersede wording, CSV locale for a lone dot triplet, weight round-trip exactness, what a permission-less write 403 means) | Each changes visible behaviour for real records; the measured evidence and both directions are already written down | `docs/agent/SWEEP_ALREADY_RULED_OUT.md` § *Still open* |

---

## 6. Re-verify this page's own claims

```bash
npm run verify:plans                       # 7 open / 0 held / 1 quiet, measured at a846c6d2
npm run plans:claim -- list                # the holds and their ages
npm run verify:plan-freshness              # open rows quoting numbers the tree contradicts
npx vitest run \
  src/domain/__tests__/universalPedigreeImporterFlows.test.ts \
  src/engine/__tests__/archiveAndCsvUtilsBranches.test.ts \
  src/hooks/__tests__/useBreedingResiduals.test.ts \
  src/storage/__tests__/localSyncChannelsBranches.test.ts \
  src/engine/__tests__/platformBridgeBranches.test.ts \
  src/storage/__tests__/vetDocsFolderBranches.test.ts \
  src/storage/__tests__/crashLoggerBranches.test.ts \
  src/domain/__tests__/backupArchiveBranches.test.ts   # 113 tests, the coverage-gaps-9 close-out (§4.1)
test -e src/domain/models.ts && wc -l src/domain/models.ts src/domain/geneticsEngine.ts \
  src/domain/improvements/rationales.ts
find src -name '*.tsx' | xargs wc -l | awk '$1>2000 && $2!="total"'
```

A path this page names that does not resolve is a stale row here, not a missing feature, unless the row
says it is a creation target (`src/engine/storage/sqliteOpfsVfsAdapter.ts` is one).

## 7. Boundaries that still apply to every item above

- No gate, floor, include list, threshold or allowlist may move to make a row pass; a ratchet may only
  tighten. No `as any`, `@ts-ignore` or `@ts-expect-error`.
- Boot-locked files (`src/main.tsx`, `src/App.tsx`, `index.html`) change only with
  `BOOT_ENTRY_LOCK_CHECKSUMS` regenerated in the same commit — and `App.tsx` only when the request or
  the row names it.
- `release`, `release.yml`, `deploy-pages.yml`, the Pages source and tags stay untouched.
- Never hand-edit a generated file: `npm run regen:ledgers`, `npx tsx scripts/list-modules.ts --write`,
  `npx tsx scripts/verify-inventory.ts --write`, `npm run knowledge:write`.
- A finished plan is deleted with its claim in the run that finishes it, and its line here goes with
  it.
