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
  scored free, and is adopted by the next `claim`. (No plan is quiet on the 2026-12-04 tip after
  `handoff-coverage-close` was retired.)

**What only the owner can do** is in §5 of the developer half — real-account proofs, the licence and
release gate for V4, and keeping the Antigravity-only plan restricted to Antigravity. Do not decide
those inside a coding run.

## PART 2 — FOR AI / DEVELOPERS

**Provenance.** The ledger was refreshed on 2026-12-04 after deleting finished `handoff-coverage-close`
and superseded `handoff-landing-ruleset-verify`, and updating all five remaining plans to reflect the
decision ledger (`docs/decisions/decisions.json`), `npm run rules:load`, and the GitHub App Merge
Train (`npm run land`). `npm run verify:plans` and `npm run plans:claim -- list` report: **5 open plan
files, 29 rows (25 `[TODO]`, 4 `[DONE]`), 0 held, 0 quiet**. Re-run the three commands below before
trusting a count; a later tip invalidates the counts, not the commands.

**Re-derive this page's own ledger** (one command each, all cheap):

```bash
npm run verify:plans                      # held/open/quiet counts, WORKED-UNCLAIMED, legacy labels
npm run plans:claim -- list               # per-plan state plus heartbeat age
npm run verify:plan-freshness -- --verbose # which open rows quote numbers the tree no longer has
```

**Reading a row.** Each item below is `plan → row`. The plan's `constraints:` block still binds: the
no-gate-weakening rules, the boot-lock files (`src/main.tsx`, `src/App.tsx`, `index.html` in
`src/domain/bootEntryLocks.ts`), and the live-hosting surfaces (`release`, `release.yml`,
`deploy-pages.yml`, the Pages source) are unchanged by anything here. Every landing row in every plan
runs `npm run handoff:sync` at block boundaries, passes `npm run verify:gates`, `npm run verify:coverage`,
`npm run build`, `npm run verify:chunks`, and `npm run verify:hidden-omission`, and lands via
`npm run land` (GitHub App Merge Train `queue-* -> main`; direct pushes to `main` are blocked). Log a
`soft`/`rule`/`gated` row in `docs/decisions/decisions.json` (checked by `npm run verify:decisions`)
only when a landing settles a cross-cutting gate or rule — never for routine refactors or feature
slices; prompt revisions belong in `src/domain/promptRegistry.ts` (`npm run regen:ledgers`).

---

## 1. Holds — none live, none quiet

No plan file carries a live `held_by:` or a quiet claim on this tip (`handoff-coverage-close` and its
legacy `20b18cc` claim were deleted after confirming all four rows landed in `IMP-573`).

## 2. Open plans — free to claim

All **five open plan files** are free, one per subsection below. `handoff-antigravity-structural-debt`
remains Antigravity-only (and may show `WORKED-UNCLAIMED` until an Antigravity session claims it). §2.1
is ordinary agent work; §2.2 is Antigravity-locked; §2.3 and §2.4 are owner/release-gated; §2.5 waits on
owner approval and a Freebuff runner for `sites_*` deployment calls.

### 2.1 `handoff-calendar-import` — bring a keeper's calendar into the record book

Goal: species codes, an `.ics` read-in, and a review that shows what matched before anything is
written. Four rows are left; the settings, reader, matching grammar and review dialog are `[DONE]`.
**Free:** claim it with `npm run plans:claim -- claim --plan handoff-calendar-import --mine c<hex6>`
and run `npm run handoff:sync` before editing a row. All four rows still fail their own "why open"
test at this tip: `logBreedingWithCascade` 0 in `CalendarImportModal.tsx`, `CalendarImport` 0 in
`hub/HubImportsPanel.tsx`, and `speciesCode` / `calendarImport` 0 in `SpeciesEditorModal.tsx`.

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
  then the full verification and `npm run land` set.
- *Done when:* a confirmed row produces one breeding record whose bred date is the event date and
  whose due date matches the species profile rule; an unconfirmed suggestion writes nothing; the
  existing modal suite still passes; `npm run verify:decisions` stays green.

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

### 2.2 `handoff-antigravity-structural-debt` — 8 rows (**Antigravity only**)

The plan's first constraint binds: *"Antigravity AI only. No other coding platform (Freebuff, Codex,
Claude, Cursor, Copilot, Gemini or AI Studio, Windsurf, Cline, Roo, Aider) may claim, adopt, split or
execute it. A platform that finds it leaves the file byte-identical and reports it untouched."* It is
also `WORKED-UNCLAIMED` until claimed by an Antigravity session. Everything below is documented for
that run; it is **not** an invitation to claim from another platform.

Rows are ordered cheapest-and-safest first, and each lands green via `npm run land` before the next
opens. Four earlier rows were dropped/closed on 2026-12-04: Node-26 `verify-sweep-hygiene` (declared
major moved to 24 in `b2d117a`; keeping drift as a warning avoids breaking Node 22 agent sandboxes),
`strictNullChecks` (already on by default in TypeScript 7.0.2 with 0 errors across 1,541 files),
`ShellModals.tsx` (`[DONE]`, and `handoff-component-decomposition` closed), and `regen:rationales` /
`rationales.ts` (deleted with the improvement registry in `a93e38d`).

**Row `scripts/verify-zero-coverage.ts` — fail a real zero.**
- *Why open:* the gate does not exist; the four aggregate floors cannot see a zero-coverage module.
- *Next action:* read `coverage/coverage-summary.json`, fail any `src/` file with ≥50 statements at
  0% (re-measure the zero-coverage count first), and wire it into `verify:coverage`,
  `.github/workflows/ci.yml`, `docs/agent/FULL_SWEEP_PHASES.md`, and `verify:sweep-parity`.
- *Files:* `scripts/verify-zero-coverage.ts` (new), `package.json`, `scripts/README.md`,
  `.github/workflows/ci.yml`, `docs/agent/FULL_SWEEP_PHASES.md`, `scripts/verify-sweep-parity.ts`.
- *Commands:* `npm run verify:coverage`, `npm run verify:sweep-parity`.
- *Done when:* a planted zero-coverage file fails, a genuinely small or unreachable file does not, no
  floor moved, and CI runs the same gate.

**Row `scripts/silent-catch-baseline.json` — prune dead entries and burn the baseline down.**
- *Why open:* the file still holds 280 entries across 96 files including 3 deleted-registry scripts
  (`scripts/improvement-id.ts` 4, `scripts/registry-entries.ts` 2, `scripts/verify-improvements.ts` 2),
  while `verify:silent-catches` measures 261 uncommented catches across 88 files.
- *Next action:* first prune the 3 deleted-registry keys and refresh the baseline, then add the
  missing one-line reason comments in bounded single-run slices, lowering counts with
  `--write-baseline` only in a diff that adds those comments; target `{}`.
- *Files:* `scripts/silent-catch-baseline.json` and each file it counts; classification notes belong in
  `docs/agent/SILENT_CATCH_REASONS.md`.
- *Commands:* `npm run verify:silent-catches`, `npm run verify:silent-catches -- --write-baseline`.
- *Done when:* the dead keys are gone, counts fall in every landing and never rise, and the end state
  is `{}` with `verify:silent-catches` green.

**Row `vitest.config.ts and package.json` — measure `scripts/`.**
- *Why open:* `coverage.include` is `src/**`, leaving gate scripts unmeasured.
- *Next action:* add a second Vitest project or a `coverage:scripts` shard over `scripts/**` under its
  own floors (never mixed into `src/` floors), starting with behavioural tests for
  `scripts/verify-indexability.ts` (465 lines), `scripts/verify-silent-catches.ts` (316), and
  `scripts/plan-claim.ts` (559); account for existing script tests under `src/domain/__tests__/`
  (`planClaims.test.ts`, `sweepParity.test.ts`, `mergeTrain.test.ts`, `verifyDecisions.test.ts`,
  `gateScriptsFailClosed.test.ts`).
- *Files:* `vitest.config.ts`, `package.json`, new script test files.
- *Commands:* `npm run coverage:scripts` (new), `npm run verify:coverage` (unchanged),
  `npm run verify:sweep-parity`.
- *Done when:* the named scripts have behavioural tests, the shard reports its own coverage, and the
  `src/` floors are untouched.

**Row `scripts/verify-a11y-targets.ts` and `android-wrapper/` — widen the scan and cover Kotlin.**
- *Why open:* `SCAN_ROOTS` is still `['src/App.tsx', 'src/components']`, missing 5 `.tsx` files under
  `src/app/**` plus `src/features/**`, and no local gate type-checks `android-wrapper/**/*.kt`.
- *Next action:* widen `SCAN_ROOTS` and fail any `.tsx` under `src/` that renders a target outside
  them; separately close the Kotlin gap with either a JDK-only detekt/ktlint step or a sweep row in
  `docs/agent/FULL_SWEEP_PHASES.md` quoting the latest `build-android-apk.yml` conclusion.
- *Files:* `scripts/verify-a11y-targets.ts`, `android-wrapper/`, `docs/agent/FULL_SWEEP_PHASES.md`.
- *Commands:* `npm run verify:a11y-targets`, `npm run verify:android`.
- *Done when:* `src/app/**` and `src/features/**` are scanned, out-of-root `.tsx` targets fail, and
  the Kotlin surface has a check or dated CI conclusion instead of `BLOCKED`.

**Row `package.json` and a flat linter config — add a real JS/TS linter.**
- *Why open:* `"lint": "tsc --noEmit"` runs only TypeScript, with no JS/TS linter active.
- *Next action:* run a compatibility spike against `typescript@^7.0.2` (TS 7 exposes no JS compiler
  parser API, so confirm whether flat `@typescript-eslint` + `react-hooks` works or adopt a TS-7-safe
  linter such as syntax-only ESLint or `oxlint`), ratchet warn-only first, and wire into
  `verify:gates`, `verify:sweep-parity`, and `.github/workflows/ci.yml`. Note:
  `2026-12-04-strict-types-no-escapes` in `docs/decisions/decisions.json` (replacing retired `imp-266`)
  forbids TS escapes (`as any`/`@ts-ignore`/`@ts-expect-error`), not the two intentional
  `no-control-regex` sanitizers in `src/domain/speciesMemo.ts` and
  `src/features/document-export/printStagePresenters.ts`. If renaming `lint` → `typecheck`, update
  `docs/decisions/decisions.json` (`"gate": "lint"`), `ci.yml`, `verify:sweep-parity`, and
  `verify:agent-config` in the same diff.
- *Files:* `package.json`, flat linter config, `scripts/README.md`, `.github/workflows/ci.yml`,
  `docs/decisions/decisions.json` (if `lint` is renamed).
- *Commands:* `npm run lint`, `npm run verify:gates`, `npm run verify:sweep-parity`.
- *Done when:* the linter runs in the gate chain, findings are ratcheted rather than suppressed, and
  script names match every gate reference.

**Row `vitest.config.ts` and `src/domain/__tests__/modelsDateParsing.test.ts` — timezone isolation.**
- *Why open:* `modelsDateParsing.test.ts` still mutates `process.env.TZ` while running inside
  `node-shared` (`isolate: false` under `partitionTestProjects`).
- *Next action:* pass the timezone explicitly to the call under test instead of mutating
  `process.env.TZ`, benchmark `--pool=threads` against the forks pool, and record the measured wall
  time in `docs/agent/RULE_DETAILS.md` (not `AGENTS.md`, which is capped at 24,000 B).
- *Files:* `vitest.config.ts`, `src/domain/__tests__/modelsDateParsing.test.ts`,
  `docs/agent/RULE_DETAILS.md`.
- *Commands:* `npx vitest run src/domain/__tests__/modelsDateParsing.test.ts`,
  `npx vitest run --pool=threads`, `npm run verify:coverage`.
- *Done when:* the test passes under both pools in either order without mutating `process.env.TZ`, and
  the measured wall time is recorded in `RULE_DETAILS.md`.

**Row `scripts/chunk-budget.json` and boot closure — re-profile current budgets.**
- *Why open:* current budgets after the improvement-registry retirement (`a93e38d`) are 114 chunks,
  681 static edges, largestChunkKiB 371, precacheKiB 5582, boot.maxChunks 32 / boot.maxKiB 1291. The
  four heavy dialogs in `src/components/ShellModals.tsx` are already lazy-loaded via `lazyNamedRoute`.
- *Next action:* re-profile what drives boot/largest-chunk size today and tighten any confirmed bloat
  downward with `npx tsx scripts/verify-chunk-graph.ts --write-budget`. Only touch boot-locked
  `src/App.tsx` if profiling proves it is needed, and re-pin `src/domain/bootEntryLocks.ts` via
  `npm run relock:boot -- --write` in the same diff.
- *Files:* `scripts/chunk-budget.json`, profiled modules (and `src/App.tsx` +
  `src/domain/bootEntryLocks.ts` only if required).
- *Commands:* `npm run build && npm run verify:chunks`,
  `npx tsx scripts/verify-chunk-graph.ts --write-budget`, `npm run verify:hidden-omission`.
- *Done when:* confirmed bloat is reduced, budgets move downward only, and chunks/hidden-omission pass.

**Row `src/domain/models.ts`, `src/domain/geneticsEngine.ts`, and long function bodies — split giants.**
- *Why open:* `src/domain/models.ts` (3,571 lines) and `src/domain/geneticsEngine.ts` (2,723 lines)
  remain over 2,000 lines (`rationales.ts` was deleted with the registry; `src/domain/promptRegistry.ts`
  at 2,116 lines is a data ledger to leave intact), and the 2026-12-03 count of 90 function bodies over
  250 lines predates the `.tsx` splits and has no reproducible counter script.
- *Next action:* split `models.ts` by record family and `geneticsEngine.ts` by genetics step, keeping
  fixtures byte-identical against a merge-base worktree and regenerating `MODULES.md` and
  `EXTRACTION_INVENTORY.md`. Separately add a brace-matched span-counter script over `src/**` and
  extract the largest remaining `.ts` function bodies one commit per body.
- *Files:* `src/domain/models.ts`, `src/domain/geneticsEngine.ts`, new modules, span-counter script.
- *Commands:* `npx tsx scripts/list-modules.ts --write`, `npx tsx scripts/verify-inventory.ts --write`,
  the full verification and `npm run land` set.
- *Done when:* splits match merge-base fixtures byte-for-byte, the span counter is reproducible, and
  module/inventory renders stay green.

### 2.3 `handoff-oauth` — 2 rows (**owner-account blocked**)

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
  records is a defect to fix; once verified, delete this plan and land via `npm run land`.
- *Blocker:* owner — needs real Google and Microsoft accounts and two devices.

### 2.4 `handoff-v4-engine-extraction` — 8 rows (**release-gated, owner decisions**)

The plan is explicitly post-`0.1.0-alpha.3`: *"Do not start while 0.1.0-alpha.3 is unreleased."* The
tree is still on `0.1.0-alpha.3` (`package.json`), so this is not startable yet. Recorded so the
reasoning is not lost; the milestones are M1–M8 in the plan.

Each milestone is done only when `npm run verify:gates`, `npm run verify:coverage`, `npm run build`,
`npm run verify:chunks`, and `npm run verify:hidden-omission` are green and landed via `npm run land`,
plus its own condition:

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
- *M3 `src/engine/storage/sqliteOpfsVfsAdapter.ts`:* create the OPFS VFS driver behind the unchanged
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
- *M8 `docs/decisions/decisions.json` (log):* record the V4 extraction architecture and licence decision
  in `docs/decisions/decisions.json`, then run `npm run verify:decisions`, `npm run verify:gates`,
  `npm run verify:coverage`, `npm run build`, `npm run verify:chunks`, and
  `npm run verify:hidden-omission`, and land via `npm run land`.
- *Blocker:* the alpha.3 release (owner procedure) and, for M6, the licence and repository decisions.

### 2.5 `handoff-hosted-servers` — the site's preview and production servers (**owner approval**, Freebuff runner)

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
- *Next action:* claim from a Freebuff session (`npm run plans:claim -- claim --plan handoff-hosted-servers --mine c<hex6>`),
  confirm replacement with the owner, rebuild and stage, deploy preview with `replaceChat`, read back
  `/build.json`, ask for production go-ahead, and after the phone restore delete this plan and land via
  `npm run land`.
- *Files:* `sites/deploy.json`, `sites/worker.js`, `sites/public/` (generated), the `sites_*` tools.
- *Constraints:* `sites_deploy`, `sites_inspect`, and `sites_set_published` are only available on the
  Freebuff runner (non-Freebuff agents can rebuild and stage only); `replaceChat` and the production
  publish are the owner's calls, never an agent's; build from a clean, green `main`; `sites/public/`
  is generated and never committed; GitHub Pages (`release`, `deploy-pages.yml`, the Pages source) stays
  untouched; no credential in the tree or chat; do not unpublish, delete or recreate the site to escape
  the refusal.
- *Blocker:* owner — replacement confirmation, production publish authorization, and Freebuff runner
  access for `sites_*` calls.

---

## 3. Quiet holds — none on this tip

A quiet hold is a claim whose heartbeat is older than the 8-hour window: the plan is scored free by
`verify:plans` and `claim` will adopt it. There are no quiet holds on this tip (`handoff-coverage-close`
and its legacy `20b18cc` claim were retired on 2026-12-04 after confirming all four rows landed in
`IMP-573`).

## 4. Ledger corrections and 2026-12-04 cleanup

1. **`handoff-coverage-close` and its `20b18cc` claim deleted (2026-12-04):** all four rows
   (`pwaUpdateFinalSeams.test.ts`, `pwaInstallDialog.render.test.tsx`, `COVERAGE_DARK_LINES.md`, and
   refreshed `vitest.config.ts` floors) had already landed in `IMP-573` (`pwaUpdateManager.ts` and
   `PWAInstallButton.tsx` both at 100% statements). Deleting both files cleared the stale quiet hold.
2. **`handoff-landing-ruleset-verify` deleted (2026-12-04):** all five rows were superseded by the
   live GitHub App Merge Train (`.github/workflows/land-queue.yml`, `scripts/merge-train.ts`, ruleset
   `28299945` with `askkim-merge-train[bot]` as bypass actor, and `npm run land`).
3. **`handoff-antigravity-structural-debt` refreshed to 8 rows (2026-12-04):** dropped the four
   closed/dead rows (Node-26 `verify-sweep-hygiene`, `strictNullChecks` which already has 0 errors under
   TS 7.0.2 defaults, `[DONE] ShellModals.tsx`, and dead `regen:rationales` / `rationales.ts`), updated
   module/catch/budget counts, and replaced direct-landing wording with `npm run land`.
4. **`handoff-calendar-import`, `handoff-v4-engine-extraction`, `handoff-hosted-servers`, and
   `handoff-oauth` updated (2026-12-04):** replaced retired `IMP-*` / `improvementRegistry.ts` /
   `IMPROVEMENTS.md` references with `docs/decisions/decisions.json` (`verify:decisions`),
   `src/domain/bootEntryLocks.ts`, `npm run plans:claim`, `npm run handoff:sync`, and `npm run land`;
   `handoff-v4-engine-extraction` M3 now includes `create` so `verify:plan-freshness` emits zero `ADVICE`.
5. **Earlier closed plans (`2026-12-03`):** `handoff-coverage-gaps-9` (`9dbb5a16`),
   `handoff-sweep-red-tip-and-rescan`, `handoff-coverage-gaps-10` (`4b7574df`),
   `handoff-component-decomposition` (`22d079d6`), and `handoff-antigravity-verify-coverage` (475 files,
   4,600 tests) are closed and deleted.
6. **`handoff-oauth` and `handoff-v4-engine-extraction` are not ordinary agent queue items** — one
   needs owner accounts, the other waits on the alpha.3 release and a licence decision.
7. **A merge can re-add a deleted plan file.** `4b7574df` was the second deletion of
   `handoff-coverage-gaps-10.yaml` after a sibling merge kept its older side; after a merge, check
   `git ls-files docs/plans` before reading the ledger.

`npm run verify:plan-freshness` checks open `[TODO]`/`[WIP]` rows against `scripts/chunk-budget.json`
and verifies named paths.

---

## 5. Owner-only decisions

Nothing below is an agent decision, and none of it should be silently resolved by a coding run:

| Decision | Why only the owner can take it | Where |
| --- | --- | --- |
| Google and Microsoft two-device AppFolder/AppRoot proofs | Needs real accounts and two devices; no agent environment has either | `handoff-oauth` |
| Whether V4 work starts, and under which licence | The plan is post-`0.1.0-alpha.3` and publishing needs a licence call (AGPL-3.0-or-later today) plus new repos | `handoff-v4-engine-extraction` M6/M7 |
| The alpha.3 release itself | Tags and the release workflow are the owner's procedure; agents stop at a green gate row | `docs/HOW_TO_CREATE_A_RELEASE.md` |
| The Antigravity-only plan platform lock | Owner confirmed on 2026-12-04 to keep `handoff-antigravity-structural-debt` Antigravity-only; other platforms leave it byte-identical | §2.2 |
| Four campaign-level calls recorded by the sweep handoff (conflict-supersede wording, CSV locale for a lone dot triplet, weight round-trip exactness, what a permission-less write 403 means) | Each changes visible behaviour for real records; the measured evidence and both directions are already written down | `docs/agent/SWEEP_ALREADY_RULED_OUT.md` § *Still open* |

---

## 6. Re-verify this page's own claims

```bash
npm run verify:plans                       # 5 open / 0 held / 0 quiet
npm run plans:claim -- list                # the holds and their ages
npm run verify:plan-freshness              # open rows quoting numbers the tree contradicts
test -e src/domain/models.ts && wc -l src/domain/models.ts src/domain/geneticsEngine.ts
find src -name '*.tsx' | xargs wc -l | awk '$1>2000 && $2!="total"'
```

A path this page names that does not resolve is a stale row here, not a missing feature, unless the row
says it is a creation target (`src/engine/storage/sqliteOpfsVfsAdapter.ts` is one).

## 7. Boundaries that still apply to every item above

- No gate, floor, include list, threshold or allowlist may move to make a row pass; a ratchet may only
  tighten. No `as any`, `@ts-ignore` or `@ts-expect-error`.
- Boot-locked files (`src/main.tsx`, `src/App.tsx`, `index.html`) change only with
  `BOOT_ENTRY_LOCK_CHECKSUMS` regenerated in the same commit via `npm run relock:boot -- --write` — and
  `App.tsx` only when the request or the row names it.
- `release`, `release.yml`, `deploy-pages.yml`, the Pages source and tags stay untouched.
- Never hand-edit a generated file: `npm run regen:ledgers`, `npm run regen:agent-config`,
  `npx tsx scripts/list-modules.ts --write`, `npx tsx scripts/verify-inventory.ts --write`,
  `npm run knowledge:write`.
- Settle cross-cutting choices in `docs/decisions/decisions.json` (`npm run verify:decisions`), never
  routine refactors; prompt revisions belong in `src/domain/promptRegistry.ts`.
- A finished plan is deleted with its claim in the run that finishes it, and its line here goes with
  it, landed via `npm run land`.
