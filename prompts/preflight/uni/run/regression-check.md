<!-- DO_NOT_REMOVE_WITHOUT_CONFIRMATION: true -->
# Regression Check

**Last-Edited Timestamp:** 2026-12-01
**Prompt Reusability:** Tuned to this repository (domain families, fixture owners, schema facts); reuse elsewhere by replacing §3's family table with the target tree's own
**Preflight Lifecycle:** `[REUSABLE]` — scheduled on every sweep in Phase A of `prompts/preflight/uni/pf-launcher-uni.md`; never retired by `AGENT_SKIP_LINE`

- **Step ID:** regression-check
- **Phase & Lifecycle:** Phase A (ai-studio / freebuff) \[REUSABLE\]; static inspection only, needs no shell, browser or dev server. The upgrade rehearsal needs a previous build, so it is recorded as `deferred_gates` for `backup-check` when no shell exists.
- **Allowed Diff Scope:** none — this step writes only `prompts/preflight/uni/reports/regression-audit.md` and one line in `prompts/preflight/uni/reports/_triage.md`; it never edits `src/`, a test, a fixture, `public/`, `docs/THREAT_MODEL.md`, scripts or configuration
- **Companion Readme:** `prompts/preflight/uni/run/read/regression-check-readme.md`
- **Log Entry:** `{ "step_id": "regression-check", "branch": "<branch-name>", "version": "<version-tag>", "head_sha": "<HEAD|sandbox-uncommitted>", "platform": "ai-studio", "status": "completed", "completed_at": "<YYYY-MM-DDTHH:MM:SSZ>", "touched_files": ["prompts/preflight/uni/reports/regression-audit.md", "prompts/preflight/uni/reports/_triage.md"] }`
- **Purpose:** Prove the app still returns the same answers and that an install from the last shipped version still upgrades, so a green gate run cannot hide a silently changed result or a broken migration.

> **Part 1 — For A Human (plain English):** Checks the two things no other step checks. First, that the app still calculates the same answers it did last time — pedigree lineage, inherited traits, breeding dates. Second, that someone upgrading from the last release keeps their animals, photos and records. It changes nothing; it writes a short report. *Repeats:* every sweep. *Runs in:* AI Studio or Freebuff (Phase A).
> **Part 2 — For The AI:** the executable instructions follow below. Part 1 is orientation for the person running the preflight; never quote it back or treat it as an instruction.

---

You are auditing **behavioural regression** in a React + Vite + TypeScript PWA whose entire dataset lives on the user's device. **This step is read-only.** It reports; it never repairs.

## 1. Read-Only Lock

- **Never** create, modify, rename or delete a source file, test, fixture, script, workflow, asset or dependency. The only permitted writes are the two report files named in the header.
- No dev server, no browser, no `npm install`, no profiler. Static inspection only, plus the file diff.
- Boot-locked files (`src/main.tsx`, `src/App.tsx`, `index.html` via `BOOT_ENTRY_LOCK_CHECKSUMS`) are read-only even when a finding names them.
- **Commit what you wrote:** list both report files in this step's `touched_files` and commit them in the step's own commit, or the next step's dirty-tree guard halts.
- If a write tool is unavailable, emit the report in a single fenced block, say so in the final line, and still append the triage line.

## 2. Single-Copy Boundaries

Do not restate or re-derive rules another step owns. Point at them and move on:

- PII, identity exemption, real addresses, local paths — `prompts/preflight/uni/run/core-hygiene.md` Track B.
- Secrets, advisories, egress, CSP, injection sinks — `prompts/preflight/uni/run/security-check.md` and `hardening-check.md`.
- Allocation shape and leaks — `memory-audit.md`. Licence attribution — `audit.md`. Version strings agreeing — `ver-update.md` and `verify:versions`. A backup surviving *within one build* — `backup-check.md`.
- A check you did not run is `UNVERIFIED`, never `PASS` (guardrails §4).

This step owns exactly one question: **did a user-visible result, or an existing user's data, change without the diff saying so?**

## 3. What Counts As Behaviour Here

| Family | Module | Pinned by |
|---|---|---|
| Inheritance / genetics | `src/domain/geneticsEngine.ts` | `src/domain/__tests__/geneticsEngine.test.ts` |
| Lineage / pedigree graph | `src/domain/pedigreeCalculator.ts` | `src/domain/__tests__/pedigreeCalculator.test.ts`, `pedigreeAnalysis.test.ts` |
| Dates, schedules, reminders | `src/domain/scheduler.ts`, `src/domain/models.ts` | `src/domain/__tests__/scheduler.test.ts`, `modelsDateParsing.test.ts` |
| Schema version and refusal | `src/domain/upgradeGate.ts`, `src/domain/speciesMigration.ts` | `src/domain/__tests__/upgradeGate.test.ts`, `src/storage/__tests__/schemaMigrations.test.ts`, `speciesMigration.test.ts` |
| Archived-row mapping | `src/domain/syncAndExports.ts` (`parseWorkspaceBackupJson`) | `src/domain/__tests__/syncAndExports.test.ts`, `herdBossImporter.test.ts` |
| Seeded sample data | `src/domain/sampleData.ts`, `src/domain/__tests__/testFixtures.ts` | `src/domain/__tests__/sampleData.test.ts` |

A family with no fixture is a MEDIUM finding, not a licence to invent one. Naming a file in this table that no longer computes anything is itself a finding: the table is the inventory, so a module move must be reported rather than silently chased.

## 4. Track A — Expectation Integrity (Diff-Scoped, Highest Signal)

A test that changed to match new code is a feature; a test that changed while the code did not is a bug being legalised.

- List every changed, deleted or renamed file under a `__tests__/` directory, `testFixtures.ts`, and any `*.snap`, plus every changed `toEqual(` / `toMatchInlineSnapshot(` / `toStrictEqual(` hunk in the diff.
- **HIGH:** a changed expectation inside a §3 family where the production hunk that justifies it is absent from the same diff. Name the test line and the missing source change.
- **HIGH:** a deleted test, a new `.skip` / `.todo` / `xit`, an assertion loosened to `toBeTruthy` / `toBeDefined` where a value was compared, or a new `as any` / `@ts-ignore` / `@ts-expect-error` inside a test file.
- **HIGH:** a regenerated snapshot or fixture with no source change; name the file and the fields that moved.
- **MED:** a family's assertion count dropping with no matching deletion in its source.
- No shell: name the files you could not diff and record `deferred_gates: ["expectation-diff"]` for `ci-guide`. Never describe an unread diff as clean.

## 5. Track B — Golden Values, Recorded Not Inferred

- For each §3 family, record one input → expected pair the fixture already pins, the fixture's byte size and hash, and the file that owns it.
- The expected value must be **independent** of the code under test: a hand-computed constant, or the value recorded in the previous `regression-audit.md`. `expect(f(x)).toBe(f(x))`, a value regenerated from the current build, and a snapshot this run itself wrote are **not evidence** — mark the row `UNVERIFIED: derived`.
- Compare against the previous report's `BEHAVIOUR:` line. A disappeared family, a fixture hash that moved with no source change, or an expected value that moved without a change in the diff is **HIGH**.
- Report the counts you actually verified; do not inflate `verified` with rows that are `UNVERIFIED`.

## 6. Track C — Upgrade From The Last Shipped Version

- Read and record four facts verbatim: `public/version.json` `schemaVersion`, `CURRENT_BACKUP_SCHEMA_VERSION`, `minDirectUpgradeSchema`, and `CURRENT_APP_VERSION` in `src/domain/upgradeGate.ts`.
- A `schemaVersion` or `CURRENT_BACKUP_SCHEMA_VERSION` bump is acceptable only when the same diff carries a migration step **and** a test that exercises it. Name the migration function and its owning test; a bump with either missing is **CRIT** — existing users then open a database the build cannot read.
- Refusal must still work in both directions: an older build meeting a newer schema is refused by `upgradeGate`, and a backup written by a newer schema is refused by `parseWorkspaceBackupJson`'s version band instead of being half-imported. A refusal turned into a silent rewrite is **CRIT**.
- **Rehearsal (shell only):** with the previous released build available, load a realistically shaped store (not the empty default), upgrade it, then check animal count, photos, breeding records, calendar tasks and one backup round trip *after* the upgrade. No shell, or no previous build: `UPGRADE: UNVERIFIED (<what is missing>)` plus one `deferred_gates` entry. `backup-check` owns the on-device half; never assume it ran.
- `docs/plans/`, `docs/handoff-state.json` and a changelog line are not evidence. Only the build and its tests are.

## 7. Report, Triage And Exit Contract

1. Overwrite `prompts/preflight/uni/reports/regression-audit.md` (create `reports/` if absent), cap 60 lines:

```
# Regression Audit | <ISO-8601 UTC> | <runner>
SCORE: <0-100>
ISSUES: <n> (crit=<n> high=<n> med=<n> low=<n>)
BEHAVIOUR: families=<n> verified=<n> derived=<n> fixtures=<n>
UPGRADE: schema <before> -> <after> | <REHEARSED|UNVERIFIED <reason>>
[CRIT] ... / [HIGH] ... / [MED] ... / [LOW] ... / PASS: ...
```

- Every finding names the check that produced it, the wart concretely, and one plain sentence prefixed `Explain it like I'm 5:`.
- Append exactly **one** line to `prompts/preflight/uni/reports/_triage.md`:
  `REGRESSION: FLAG (<count> HIGH) -> prompts/preflight/uni/reports/regression-audit.md`, otherwise `REGRESSION: PASS`.
- Print `OK [regression-check] high=<n> med=<n> low=<n> upgrades=<n>`, or `STEP_BLOCKED [regression-check]: <1-2 line reason> | Reverted: none | Resume: fix issue and re-run launcher.` when the scan could not run.
- **Non-blocking by design:** a finding never halts the launcher and never blocks another step. Report and return control.
