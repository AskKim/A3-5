# Data Lifecycle Readme

**Step prompt:** `prompts/preflight/uni/run/data-lifecycle.md` · **Phase:** B · **Runs in:** Anti-Gravity or Freebuff

## Part 1: Plain-English Guide

A breeder's animals, photos and records never leave the device — they live in one of two storage engines the app ships. This step checks the three things that matter about that data and that nothing else looks at.

**Can it be erased?** It takes the app's own "delete everything" route and then looks everywhere the app could have left something: the record store, the photo vault, saved photos, crash logs, captured ideas, saved settings, the offline cache and the phone's own backup copy. A leftover is a real problem: the app says the data is gone.

**Does a full disk lose records?** It fills a scratch copy until the browser refuses another write, then checks the app warns clearly, lets the user retry after freeing space, and still lets them export everything.

**Do the two engines agree?** The same data is loaded into both, and the same questions are asked of each — counts, ordering, one calculated pedigree value, the export columns. A difference nobody documented means a user's data quietly changes when their browser upgrades.

It never touches your real vault: it uses a throwaway browser profile and an exported copy. Device-only checks, like the phone's encrypted backup, are named for you to sign, not claimed.

## Part 2: Technical Reference

- **Read-only audit.** Writes only `prompts/preflight/uni/reports/data-lifecycle.md` plus one `_triage.md` line; it never edits storage code, fixtures or the wrapper. The report is written every run, a blocked one included, with the required headings `## Verdict`, `## Inventory`, `## Unresolved` (an explicit `None.` when clear), `## Files Changed` and a closing `SEVERITY:` line matching the counts passed to `preflight-log.mjs --severity`.
- **Scratch only:** a throwaway Playwright profile / fresh origin and a seeded fixture. A destructive restore against the owner's real vault is the exact failure this step prevents.
- **Erase:** the app's own reset route, then enumeration of the IndexedDB/sql.js store, the OPFS vault, photo blobs, `crashLogger`, `capturedIdeasStore`, owned `localStorage`/`sessionStorage` keys (including the cross-tab lock marker) and the service-worker caches. A hidden-but-present record is `CRIT`.
- **Quota:** fill to failure, record the app's message, retry after freeing space, and confirm export still works; `quotaRecoveryAndIdbAdapters.test.ts` is the machine half.
- **Parity:** one fixture, both engines (`webSqliteAdapter*`, IndexedDB), compared on counts, ids, list ordering, one `geneticsEngine` aggregate, CSV column order and backup shape. Only a documented intentional difference is not a finding.
- **Retention:** `crashLoggerRetention` / `crashLoggerWritePruning` and `MAX_CAPTURED_IDEAS_COUNT` still hold; device rows are `HUM-3`.
- **Not owned here:** export/import round trips and the rolling-restore exercise belong to `backup-check`; allocation shape belongs to `memory-audit`.
- **Exit:** `OK [data-lifecycle] wipe=<n> parity=<n> crit=<n> severity=crit<n>/high<n>/med<n>/low<n>/info<n> report=prompts/preflight/uni/reports/data-lifecycle.md`, and one dated `DATA:` triage line.
