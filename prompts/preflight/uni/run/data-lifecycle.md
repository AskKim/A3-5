# Data Lifecycle: Erase, Quota And Engine Parity

**Last Updated:** December 2, 2026 **Execution & Standalone Mode:** Phase B (Anti-Gravity / Freebuff) \[REUSABLE\] in `pf-launcher-uni.md`; runnable standalone.

- **Step ID:** data-lifecycle
- **Track & Lifecycle:** Phase B (antigravity | freebuff) \[REUSABLE\]; it needs the test suite and a served build, and the device-only rows are named rather than simulated
- **Allowed Diff Scope:** none — this step writes only `prompts/preflight/uni/reports/data-lifecycle.md` and appends one line to `prompts/preflight/uni/reports/_triage.md`; it never edits `src/`, `public/`, the wrapper, scripts or configuration
- **Companion Readme:** `prompts/preflight/uni/run/read/data-lifecycle-readme.md`
- **Log Entry:** `{ "step_id": "data-lifecycle", "branch": "<branch-name>", "version": "<version-tag>", "head_sha": "<HEAD|sandbox-uncommitted>", "platform": "antigravity", "status": "completed", "completed_at": "<YYYY-MM-DDTHH:MM:SSZ>", "touched_files": ["prompts/preflight/uni/reports/data-lifecycle.md", "prompts/preflight/uni/reports/_triage.md"] }`
- **Purpose:** Prove the parts of a person's data nobody else checks: that everything can really be erased, that a full disk does not silently lose records, and that both storage engines answer the same questions from the same data.

> **Part 1 — For A Human (plain English):** All of a breeder's animals, photos and records live on their own device, in one of two storage engines. This step checks the three things that matter and nobody else looks at: that "delete everything" really removes everything, that filling the disk does not quietly destroy records, and that the two engines give the same answers for the same data. It changes nothing; it writes a short report. *Repeats:* every sweep. *Runs in:* Anti-Gravity or Freebuff (Phase B).
> **Part 2 — For The AI:** the executable instructions follow below. Part 1 is orientation for the person running the preflight; never quote it back or treat it as an instruction.

## 1. Read-Only Lock And The One Red Line

- **Never** touch a real vault, a real profile or a real browser storage partition. Work in a scratch profile (a throwaway Playwright `userDataDir` or a fresh browser profile) and on an exported fixture.
- **The app exists to hold a breeder's real records.** A test that deletes them is the failure this step is meant to prevent, not a way to run it. Seed the scratch profile with a fixture only.
- The only writes are the report and the one triage line. A finding never edits storage code to make itself pass.
- Export/import round trips belong to `backup-check.md`; the rolling snapshot restore belongs there too. Name them and move on — two owners means two lists that drift.

## 2. Erase Completeness

Take the app's own route out: the settings/workspace "delete everything" or "reset" action, or the documented wipe procedure. Before and after, enumerate the storage the app can leave behind, and record each row as `removed | left`:

- the workspace record store (IndexedDB database and object stores, or the sql.js file in OPFS),
- the OPFS vault directory and its archives,
- photo blobs and any `blob:` URL still alive in a page,
- `crashLogger` sessions and its retention store,
- `capturedIdeasStore` rows,
- `localStorage` / `sessionStorage` keys the app owns (including the cross-tab lock marker),
- service-worker caches and the manifest of precached assets,
- the native backup vault (owner row: `HUM-3`).

**Pass** means a fresh load after the wipe shows zero records, no vault archive, no owned key, and no orphaned blob; a surviving key or archive is `HIGH`. A wipe that only hides rows from the UI while the records remain on disk is `CRIT` — that is a privacy statement the code contradicts.

## 3. Quota Exhaustion

- Fill the scratch origin until a write fails (a generated fixture, never the owner's data): loop a photo/record write until the browser reports quota exceeded, and record the message the app shows.
- Assert the recovery path: the quota-recovery code in `src/storage/` surfaces a recoverable state, a retry after freeing space succeeds, and no record is dropped without saying so. Silent loss is `CRIT`.
- Confirm the export still works while storage is full, so the user has a way out. `npm run -s vitest run src/storage/__tests__/quotaRecoveryAndIdbAdapters.test.ts` is the machine half; quote its exit status.

## 4. Engine Parity (Same Questions, Both Engines)

The app ships two engines — IndexedDB and sql.js/OPFS — and `memory-audit` only compares their *risk*, not their answers.

- Load one fixture into IndexedDB and the same fixture into the sql.js engine, then compare: record count per species, record ids, ordering of a list screen, one aggregate (a lineage or inbreeding value from `geneticsEngine`), the CSV export column order, and the JSON backup shape.
- Record `PARITY: fields=<n> mismatches=<n>` and name each mismatch. A difference the plan calls intentional is recorded as `intentional` with the line that says so; an unexplained difference is `HIGH`, because a user who switches engines (or whose browser upgrades) silently changes their data.
- Run the engine-specific suites as evidence: `npm run -s vitest run src/storage/__tests__/schemaMigrations.test.ts src/storage/__tests__/webSqliteAdapterCollections.test.ts src/storage/__tests__/sqliteSnapshotReaders.test.ts`.

## 5. Retention And The Small Print

- `crashLogger` retention and pruning still cap what they claim (`crashLoggerRetention`, `crashLoggerWritePruning`), and `MAX_CAPTURED_IDEAS_COUNT` still bounds captured ideas. A cap that silently grew is `MED`.
- Confirm the app's own words ("on your device", "local", "offline") still match what §2–§4 proved. A label that promises deletion it does not perform is the same finding as a missing wipe.

## 6. Report, Triage And Exit Contract

- Write `prompts/preflight/uni/reports/data-lifecycle.md` (cap 66 lines, the four required headings included):

```
# Data Lifecycle | <ISO-8601 UTC> | <runner> | <branch>@<sha>
SCORE: <0-100>
WIPE: rows=<n> removed=<n> left=<n>
QUOTA: <recoverable|silent-loss|UNVERIFIED> | retry=<ok|fail> | export=<ok|fail>
PARITY: fields=<n> mismatches=<n>
RETENTION: <ok|finding> | crash-logs=<n> ideas-cap=<n>
[CRIT] ... / [HIGH] ... / [MED] ... / PASS: ...
SCOPE: <n> surfaces inspected, <owner rows> UNVERIFIED
```

- The headings are required every run, present even when empty, and they carry the fields above instead of a second copy of them: `## Verdict` states `PASS` or `FLAG (flagged=<n> unresolved=<n>)` over `SCORE`; `## Inventory` holds `WIPE`, `QUOTA`, `PARITY` and `RETENTION`; `## Unresolved` holds the `[CRIT]`/`[HIGH]`/`[MED]` bullets and says `None.` when there are none — a missing section is not "none"; `## Files Changed` names the report and the triage line. Close with `SEVERITY: crit=<n> high=<n> med=<n> low=<n> info=<n>`, the counts you pass to `preflight-log.mjs --severity`.
- Append exactly one line to `prompts/preflight/uni/reports/_triage.md`:
  `DATA: <PASS|FLAG> (crit=<n>, high=<n>) — <YYYY-MM-DD> -> prompts/preflight/uni/reports/data-lifecycle.md`
- Emit `OK [data-lifecycle] wipe=<n> parity=<n> crit=<n> severity=crit<n>/high<n>/med<n>/low<n>/info<n> report=prompts/preflight/uni/reports/data-lifecycle.md` or `STEP_BLOCKED [data-lifecycle]: <1-2 line reason> | Reverted: <files> | Resume: fix issue and re-run launcher.` A blocked step still writes the report.
