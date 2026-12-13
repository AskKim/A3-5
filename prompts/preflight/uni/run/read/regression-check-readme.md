# Regression Check

This readme is **dual-audience**: **Part 1** explains the step in plain English for whoever is running the preflight; **Part 2** is the technical record for an AI agent or developer.

---

## Part 1: Plain-English Guide

**In plain terms:** every other audit asks whether the code is well-shaped. This one asks whether it still gives the right answers, and whether somebody upgrading from the last release keeps their animals, photos and records. It changes nothing; it writes a short report.

- **You need this step when:** every sweep, and always after a change to genetics, pedigree maths, dates or scheduling, the storage schema, the backup importer, or the seeded sample data.
- **How often:** every sweep (Phase A, `[REUSABLE]`). The duplicate guard only skips it within the same branch, version and `HEAD`, so new work re-runs it.
- **Which assistant runs it:** AI Studio or Freebuff — it needs no browser, dev server or device, and on a shell it runs one `git fetch` plus one `git diff` against the run's diff base.
- **How you know it worked:** `OK [regression-check] high=<n> med=<n> low=<n> upgrades=<n>`, with a report carrying a `BEHAVIOUR:` row and an `UPGRADE:` row. `UNVERIFIED` in either row is an honest result; a `PASS` you could not measure is not.
- **What it is not:** it is not the test run (`npm run verify` owns that), not a backup round trip (`backup-check` owns that), and not a device profile. It reads the diff and the fixtures; the upgrade rehearsal needs a previous build and is handed to `backup-check` when this runner has no shell.

---

## Part 2: Technical Reference

- **Prompt:** `prompts/preflight/uni/run/regression-check.md`
- **Step ID:** `regression-check` | **Type:** `REUSABLE` | **Phase:** A | **Runners:** `ai-studio`, `freebuff`
- **Writes:** `prompts/preflight/uni/reports/regression-audit.md` (overwrite, ≤ 60 lines) and exactly one line appended to `prompts/preflight/uni/reports/_triage.md`
- **Reads:** the diff, `src/domain/{geneticsEngine,pedigreeCalculator,scheduler,models,upgradeGate,speciesMigration,syncAndExports,sampleData}.ts`, the `__tests__` tree, `public/version.json`, `src/storage/__tests__/schemaMigrations.test.ts`
- **Defers:** `expectation-diff` (no shell to diff against) and `upgrade-rehearsal` (no previous build) as `deferred_gates` for `ci-guide` / `backup-check` — never as a pass

### The three tracks

| Track | Question | Depth |
|---|---|---|
| A — expectation integrity | Did an expected value change while the code that produces it did not? | Diff-scoped; changed/deleted tests, regenerated snapshots, loosened assertions, new type escapes in tests |
| B — golden values | Does each domain family still have an independent expected value, and does it match the previous run? | Recorded fixture hash + one pinned input→expected pair per family |
| C — upgrade path | Does an install from the last shipped version still upgrade, and is a newer-schema refusal still a refusal? | Schema facts read in Phase A; rehearsal on a shell, else `UPGRADE: UNVERIFIED (<what is missing>)` |

### Why it exists

Structure audits (`modularity-check`, `spaghetti-audit`, `memory-audit`, `reusability-check`) all pass on a codebase that quietly computes the wrong coefficient, and `backup-check` passes on a build that upgrades nothing — it round-trips a backup within one build. The two failures this step exists for are: a test expectation regenerated to match a bug, and a `schemaVersion` bump shipped without its migration test.

### Single-copy boundaries

PII belongs to `engine-hygiene.md` Track B, secrets/egress/advisories to `security-check.md`, allocation shape to `memory-audit.md`, licences to `audit.md`, version-string agreement to `ver-update.md` and `verify:versions`, within-build backup round trips to `backup-check.md`. This step names no rule of its own outside Track A/B/C.

- **Triage line:** `REGRESSION: FLAG (<crit> CRIT, <high> HIGH) -> prompts/preflight/uni/reports/regression-audit.md`, or `REGRESSION: PASS` when `ISSUES` is zero
- **Non-blocking by design:** a finding never halts the launcher; the release gates are what stop a release.
- **Honesty requirement:** `BEHAVIOUR: verified=<n> derived=<n>` must be the rows actually measured; `expect(f(x)).toBe(f(x))`, a value regenerated from the current build and a snapshot the run just wrote are `UNVERIFIED: derived`, not evidence.
