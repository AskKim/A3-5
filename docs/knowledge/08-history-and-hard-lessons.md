## 08 — History and hard lessons

The improvement registry is the project's memory: every deliberate fix becomes an entry with the
invariants that must keep holding. This chapter reads that history for the accidents that changed the
architecture, because the reason behind a rule is what stops it being "cleaned up" later.

### PART 1 — FOR HUMANS

**The theme is trust.** Most of the serious bugs in this project were not wrong numbers; they were ways
the app could appear fine while losing something. A phone browser crashing mid-save. A cached old
version that never updates. A restore that half-applies. A silent error that hides a failed backup. An
inbreeding calculation that loops forever on a corrupted family tree. A dependency that quietly
downloads code from the internet while the app says "on device".

Each of those is now a rule with a test. The list below is the short version of "why is the app so
careful about that?".

**A few worth knowing as a user.** The app keeps a rolling vault copy because browsers do clear
storage. It warns instead of silently starting empty. It refuses impossible parent links. It does not
trust a device clock when merging two copies. It makes you confirm a destructive restore and shows you
what conflicts first. It tells you when a new version is waiting rather than reloading under you.

### PART 2 — FOR AI / DEVELOPERS

The entries below are the load-bearing ones — the incidents that produced an invariant, a gate or a
structural rule still visible in the code. Each line names the entry, the failure, and what now prevents
it. The durable rules those incidents produced are rows in `docs/decisions/decisions.json`, and the
reasoning behind the largest ones lives in `docs/decisions/000N-*.md`.

| Entry | What went wrong | What now prevents it |
| --- | --- | --- |
| IMP-007 | Android Chrome tabs crashed during startup and bulk work; a corrupted lineage could make the COI recursion loop. | Cycle guard before a parent link, memoised COI, batch storage writes, and a boot that does less. |
| IMP-009 | A crash produced a blank page with no diagnosis, and a damaged database had no self-repair path. | `CrashErrorBoundary`, the persistent crash log and database health check/repair. |
| IMP-010 | Offline edits had no durable outbox, and a ZIP backup omitted full-resolution photos. | `sync_outbox` + conflict log, and a photo-complete archive built in the worker. |
| IMP-016 | A failed lazy chunk (usually after a deploy) left a blank screen. | `lazyRoute` retry, one-time reload recovery and a route-level error boundary. |
| IMP-018 | Browser-cleared storage looked like an empty barn; OPFS had no vault; an IndexedDB migration could strand data. | Wiped-storage detection and recovery, OPFS vault, cold store, migration guard. |
| IMP-019 | A crash loop could reload forever; an old service worker could pin an old app. | Crash-loop circuit breaker, manual/notified update governor, ES2018 fallbacks. |
| IMP-023 | Clock skew let an older edit win a merge, `updatedAt` alone was not monotonic, exports could be read in transit, and a restore could not be inspected first. | Monotonic `_rev` + skew-adjusted comparison, pre-restore archive inspector, encrypted export. |
| IMP-027 / IMP-032 | Deep pedigrees and large exports exhausted mobile memory. | Lazy branch viewport, virtualised lists, streamed exports staged through OPFS `/tmp`. |
| IMP-052 | A GitHub import could leave a non-booting tree; SQLite migrations were not atomic. | Post-import bootability checks, atomic version-gated migrations, bundle hygiene. |
| IMP-062 | A full disk silently failed writes; generated print HTML could execute script. | IndexedDB quota recovery, print-stage sanitisation, smaller boot chunks. |
| IMP-063 / IMP-065 | The mobile dev preview ran out of renderer memory; a stale chunk 404 looked like a crash. | Dev sourcemap stripping and per-icon ESM; pre-boot error separation and stale-chunk reload. |
| IMP-087 / IMP-257 / IMP-307 / IMP-427 | Dev passed while production built circular chunk imports; removing the IndexedDB migration hop and grouping modules created new cycles. | `verify:chunks` ratchet, explicit chunk groups with the cycle each prevents, and an allowlist that is now empty. |
| IMP-088 → owner decision | Diagnostics prose was precached for offline-first reasons, then reversed when the cost was measured. | Owner decision 2026-11-29 excludes the registry/prose chunks; `verify:chunks` caps the precache. A decision can be revisited — record why. |
| IMP-300 | Splitting the improvement-registry facade into two chunks threw "not iterable" at init. | The facade, types, contract and entry modules stay in one chunk; the parts hang off it. |
| IMP-310 | A browser could run a stale copy while claiming to be current. | `dist/build.json` names the emitted entry chunk; Settings compares and shows "Outdated copy". |
| IMP-618 | A deploy removed the route chunk an installed copy or an open tab still named, so opening Settings threw `TypeError: Failed to fetch dynamically imported module`, reached the React crash boundary as a `FATAL [react]` render crash, and reloaded back into the same stale shell (seen on Kim's phone, Android 16 Chrome, 23,661 rows, 2026-12-13). | The route loader throws a typed `RouteChunkError` that names the file, and its boundary shows a calm notice with one reload; `src/utils/staleShell.ts` compares the compiled build stamp with the deployed `/build.json` on load and stops the retry; the update card purges the old build before it reloads; and the worker asks the origin for a navigation before the precache, so a reload lands on the deployed shell. Tests: `src/utils/__tests__/staleShell.test.ts`, `src/utils/__tests__/lazyRouteStaleShell.test.tsx`, `src/storage/__tests__/pwaUpdateStaleShell.test.ts`, `src/__tests__/serviceWorker.test.ts`. |
| IMP-387 | A deep audit found the OCR engine fetching JS and 3 MB of data from `cdn.jsdelivr.net` while the UI said "on device"; the print iframe was unsandboxed; the share-target POST was uncapped; CI lacked `permissions:`; the release APK could be debug-signed but was named `-unsigned`. | Same-origin OCR assets with a CacheFirst route, sandboxed print iframe, 150 MB/300 MB share caps, read-only CI permissions, honest artefact naming, and the security checks written into the prompts. |
| Silent-catch ratchet | A failed backup or write could be swallowed by a bare `catch {}` with no trace. | `verify:silent-catches` requires every silent catch to report or carry a written reason, with a baseline that may only shrink. |
| Store contract (IMP-089/101) | The one store surface changed under screens during the slice decomposition. | 207 keys frozen in `storeContract.keys.json`, `verify:contract`, and a required changelog line. |
| Plan protocol | Two agents could claim the same handoff, or leave a finished plan as a permanent notice. | Claims live on the wire in `AskKim/staging` `claims/`, and a finished plan is deleted in the run that finishes it. |

**The recurring lesson.** Every one of these is a variant of "the app looked healthy while something
was lost". When adding a feature, ask what its failure looks like to the user, then make that failure
loud, recoverable and covered by a test. When a rule looks fussy, find its entry first: the fussiness is
usually a scar.

**The newest logged work (generated).**

<!-- KB:GENERATED:LEDGER_RECENT -->
