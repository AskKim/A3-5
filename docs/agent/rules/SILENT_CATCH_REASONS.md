# Silent Catch Reasons (2026-12-01 audit, continued)

## PART 1 — FOR HUMANS

When code hits an error it can choose to ignore it. This page records, for each place that does, whether
ignoring it is deliberate and why, so a later cleanup starts from written reasons instead of
re-deriving them from scratch.

## PART 2 — FOR AI / DEVELOPERS

**Scope:** the backlog `handoff-error-logging` started from — the 2026-12-01 audit (recorded here
on 2026-12-02) found 663 `catch` clauses across 120 non-test files, 459 of which handed the failure
to nothing and 103 of which no test ever executed. This file is that classification made durable, so
a later sweep can start from reasons instead of re-deriving them, and so a "silent" catch that stays
silent is a decision with a written justification rather than an omission.

**Status:** rows 2–8 of the handoff are complete; the numbers below were measured on the landed tree
with the scan described in [§1](#1-how-the-number-was-measured).

## 1. How the number was measured

A brace-matching scan of every non-test `.ts`/`.tsx` under `src/` classifies a `catch` body as silent
when it contains none of: `logDiagnosticEvent`, `recordDiagnostic`, `logDiagnostic`, `console.*`,
`throw`, `reportLoggerSelfFailure`, `reportPersistenceFailure`, `postMessage`, `notify(`,
`setErrorMessage`, `emitAsyncErrorToast`, or the `onError`/`onReadError` reporter hooks this handoff
added.

Measured 2026-12-02: **494 silent catches across 92 files**. This is a static scan, not a coverage
run: it counts shape, not whether a test produces the error. [§5](#5-the-ratchet-that-holds-this-file-to-its-own-rule)
re-measured the same tree with the gate's reporter-aware token list (**472 silent, 231 without a
written reason**); that is the dated re-measurement, not the current count. The current gate reports
**679 silent catches across 177 files, 3 uncommented in `src/App.tsx`** (baseline measured
2026-12-05). The original pass therefore overlaps the audit's 459 without being identical (different
reach, and this handoff added reporters that the audit's regex did not know about).

## 2. What this handoff made observable

| Slice | Path | Now reports through |
| --- | --- | --- |
| Row 2 | crash-rescue snapshot read | `logDiagnosticEvent` + the omission reason in the support bundle |
| Row 3 | `crashLogStore` persistence, pruning and clear (re-exported by `crashLogger.ts`) | `reportLoggerSelfFailure` → captured `origConsoleError`, re-entrancy guarded |
| Row 4 | service-worker share intake | `[sw]` log line + `PEDIGREE_SHARE_INTAKE` message to open clients |
| Row 5 | `reportPersistenceFailure` quota/generic branches, post-outbox safeguard | diagnostics entry + on-screen message; the safeguard is tested to keep the committed write |
| Row 6 | HerdBoss JSON entry parse | per-entry `onParseError` → "N entries could not be read" warning |
| Row 7 | sync checkpoint/handle reads, index-known OPFS reads, captured ideas, rolling-backup delete | `logDiagnosticEvent`, or `onReadError` in the engine layer |
| Row 8 | platform bridge, native bridge listeners, reminder scheduler, incoming file | `logDiagnostic`/`recordDiagnostic`, `logDiagnosticEvent`, dropped-file diagnostic |

## 3. Reasons for the remainder, by file

"Comment-only" means the catch already carries a written reason in the source; the rest below are
absent-value returns (`return null` / `false` / `[]`) whose absence *is* the answer.

| File | Silent | Why it stays silent |
| --- | --- | --- |
| `src/storage/localSyncChannels.ts` | 7 | Sync **reads** now report ([§2](#2-what-this-handoff-made-observable)). The rest are localStorage/IndexedDB meta writes and OAuth-handle cleanup where the next read recreates the value; a failure loses nothing the user typed. |
| `src/storage/opfsStorage.ts` | 6 | Reads the index names now report. The remainder are index-rewrite and temp-file cleanup arms, plus `getOpfsSubdir` returning "OPFS unavailable", which is a capability answer, not a failure. |
| `src/storage/crashLogStore.ts` | 20 | The storage arms report ([§2](#2-what-this-handoff-made-observable), row 3). The rest are the console interceptor's own re-entrancy plumbing and ring-buffer formatting, which must not log back into the interceptor — reporting from them is the recursion the guard exists to prevent. |
| `src/storage/crashLogger.ts` | 1 | Heartbeat read only: malformed heartbeat is ignored with a written comment. |
| `src/storage/capturedIdeasStore.ts` | 17 | The OPFS read reports ([§2](#2-what-this-handoff-made-observable)). Others are per-store quota fallbacks: the save continues to the next store, and only an all-stores failure rejects (tested). |
| `src/storage/storageProtection.ts` | 17 | Rolling-backup read and delete report. The rest are IDB `db.close()` and connection-untrack arms — clean-up on a path that has already settled its promise. |
| `packages/engine/src/engine/storage/opfsStream.ts` | 19 | Read helpers accept `onReadError` and callers pass a reporter when the file should exist ([§2](#2-what-this-handoff-made-observable)). The remaining catches are `dir.values()` iteration probes, where a handle without a usable name is skipped by design. |
| `packages/engine/src/engine/storage/browserProbes.ts` | 20 | Capability probes by construction: `null`/`false` is the documented answer for "this API is unavailable". An `@engine` probe must not import a logger. |
| `src/storage/webSqliteAdapter.ts` | 15 | Comment-only arms on optional SQLite persistence: a failed optional close/cleanup leaves the primary IndexedDB path authoritative (see the adapter's own fallback tests). |
| `src/storage/vetDocsFolder.ts` | 14 | Optional folder/file enumeration for a legacy docs folder; a missing handle means "no docs folder yet". |
| `src/storage/deviceCapabilityDetector.ts` | 14 | Capability detection; absence is the measurement. |
| `src/utils/es2018Shims.ts` | 13 | Polyfill shims: a missing native API is the branch's purpose. |
| `src/storage/cloudAppFolderSync.ts` | 13 | The persisted-state read and write report ([§2 territory](#2-what-this-handoff-made-observable), already logged). The rest are OAuth PKCE/session-storage and `history.replaceState` clean-up; the caller returns a structured `{ handled: false }` or an `error` string. |
| `packages/engine/src/engine/storage/lifecycleCoordinator.ts` | 12 | Lifecycle event dispatch: a listener that throws must not stop the others, and the coordinator has no logger port (engine layer). |
| `packages/engine/src/engine/storage/crossTabSync.ts` | 11 | BroadcastChannel/postMessage delivery: a closed peer is not a data loss, and the channel has no logger. |
| `packages/engine/src/engine/storage/browserStorageAdapters.ts` | 11 | Quota estimate (`{ bytesUsed: 0 }` is explicitly advisory) and `indexedDB` factory probes. The batch path rethrows after rollback. |
| `src/storage/sqliteIdbPersistence.ts` | 6 | Optional mirror of the SQLite bytes into IndexedDB; the primary file write already reported. |
| `packages/engine/src/engine/bridge/platformBridge.ts` | 10 | The behavior-changing arms report ([§2](#2-what-this-handoff-made-observable), row 8). The rest are capability checks. |
| `src/components/HealthReferencePanel.tsx` | 9 | UI-only chart/lookup helpers that render a fallback view. |
| `src/storage/pwaUpdateManager.ts` | 13 | Update-check/registration probes; a failed check is retried on the next tick. |
| `src/utils/webFileActions.ts` | 6 | Feature-detected download paths that fall through to a plain anchor. |
| `src/hooks/workspaceStore/backupReminder.ts` | 7 | Reminder-meta reads where "absent" and "unreadable" both mean "no reminder due"; the read side is re-armed on the next boot. |
| `src/components/schedulerGantt/SchedulerGanttImplementation.tsx` | 8 | Layout measurement fallbacks. |
| `src/storage/reminderScheduler.ts` | 8 | The losing arms now report ([§2](#2-what-this-handoff-made-observable), row 8); the rest are presence checks whose false answer means "nothing to do". |
| `src/hooks/useWorkspaceStore.ts` | 6 | Comment-only arms around best-effort side effects (route memory, timers); the persistence reporter is now fully tested. |
| `src/components/DevelopmentScreen.tsx` | 5 | Debug-screen copy/export helpers with a visible failure state. |
| `src/storage/weatherForecast.ts` | 5 | Cache-only reads and writes; the forecast is fetched again, and the fetch arm returns a structured error. |
| `packages/engine/src/utils/canvasUtils.ts` | 5 | Canvas dimension probing with a documented fallback constant. |
| `packages/engine/src/engine/codecs/archiveAndCsvUtils.ts` | 4 | Malformed-input parsing returns "no rows" and the importers above it report per-entry failures (row 6). |
| `src/hooks/useLastRouteMemory.ts` | 5 | Route memory only: a lost value reopens the default screen. |
| `src/components/WipedStorageRecoveryModal.tsx` | 5 | Recovery-dialog actions surface failures through `setErrorMsg`; each catch carries a written comment. |
| `src/components/diagnostics/DiagnosticsCacheRecoveryCard.tsx` | 2 | Diagnostics cache-recovery controls show failures in the card's feedback line; each catch carries a written comment. |
| `src/sw.ts` | 6 | The share-intake catch reports ([§2](#2-what-this-handoff-made-observable), row 4); the rest are `clients.matchAll`/notification probes in the worker. |

Everything below the top of that list (the long tail across the remaining files) falls into the same
four classes: capability probe, cache read/write, best-effort cleanup, or absence-is-the-answer — and
each of those classes is represented above with its reason.

## 4. Standing rule

A new `catch` may stay silent only when it is one of the four classes above **and** the body carries a
one-line comment saying which. Anything else must record a diagnostic (or an injected reporter in
`@engine`), and a silent catch that hides a *write* failure — the case where the user believes data
was saved — is never acceptable. The next sweep should extend this table rather than restart the
count.

## 5. The ratchet that holds this file to its own rule

`npm run verify:silent-catches` runs in the `verify` chain and in CI. It is a static scan of tracked
non-test `.ts`/`.tsx` under `src/` and `scripts/` and it fails a `catch` that is **silent** (no reporter
call, no rethrow) and carries **no comment**. `scripts/` is in scope because the tooling that decides
whether a gate fails, a render is stale or a claim is live can swallow an error exactly like app code.

- A **reporting** body calls one of: `report*`, `logDiagnostic*`, `recordDiagnostic*`, a hook name
  (`onError`, `onReadError`, `onParseError`, `onDiagnosticEvent`), `console.*`, `notify(`, `postMessage`,
  `setErrorMessage`, `emitAsyncErrorToast`, or it rethrows.
- A **silent** body passes only with a `//` or `/* */` comment inside it — the [§4](#4-standing-rule) rule, enforced.
- `scripts/silent-catch-baseline.json` records the uncommented silent catches per file. A file may sit
  at or below its count, a new file may have none, and a count above the baseline fails with
  `file:line` and the remedy. `--write-baseline` is the only way to raise one, so the raise is a
  reviewed diff; a lowered count prints a reminder to record the shrink.

Measured on 2026-12-02 (landed tree, after `verify:coverage` on the same tip): **472 silent catches,
231 of them with no written reason across 75 files**; widening the scan to `scripts/` measured **527
silent catches, 281 of them without a reason across 95 files**, and that wider figure was the
recorded baseline then. That supersedes the [§1 figures](#1-how-the-number-was-measured) — those were
measured before the reporter-aware scan and before this gate existed, so they count shape the way the
older token list did.

`scripts/silent-catch-baseline.json` now says `"measuredOn": "2026-12-05"` and records only
`src/App.tsx: 3`; `npm run verify:silent-catches` now reports **679 silent catches across 177 files,
3 uncommented in `src/App.tsx`**.
