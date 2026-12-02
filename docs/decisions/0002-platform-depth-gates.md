# ADR 0002 — Every platform-depth guarantee has a gate that fails on its own regression

## PART 1 — FOR HUMANS

A quality promise only counts if something fails when it breaks. This decision pairs each platform
guarantee — quota recovery, migrations, the native bridge, sync, bundle size and so on — with a named
check that goes red when the guarantee goes away.

## PART 2 — FOR AI / DEVELOPERS

- **Status:** accepted (2026-11-28)
- **Context:** Alpha 3 added a run of adversarial suites over the parts that hurt when they break —
  quota recovery, schema migrations, the native bridge, the update governor, the crash-logger ring
  buffer and the support bundle — plus measured ratchets for the bundle and for coverage. Tests that
  nobody runs, and budgets nobody enforces, are documentation: the failure mode is not a wrong
  assertion, it is a suite that quietly disappears or a ceiling that quietly moves. This handoff
  therefore paired every guarantee with the thing that fails when the guarantee goes away.

## Decision

Each concern is enforced by a named gate, and each gate fails on its own subject rather than on a
proxy:

| Concern | Gate | Fails when |
| --- | --- | --- |
| Circular chunk imports | `scripts/verify-chunk-graph.ts` (data: `scripts/chunk-cycle-allowlist.json`) | a new cycle appears that is not on the allowlist |
| Bundle size | same script, data `scripts/chunk-budget.json` | chunk count, static-edge count, largest chunk, precache entry count or precache bytes grow past their measured ceilings; a boot chunk appears or disappears without the allowlist changing; a precache entry has no file behind it |
| Coverage | `vitest.config.ts` thresholds | the global figure or any area (`domain`, `components`, `storage`, `hooks`, `engine`) drops below its floor |
| Native bridge contract | `npm run verify:android` | `src/engine/bridge/__tests__/bridgeConformance.test.ts` is deleted, or stops naming the request framing and the origin guard |
| Suite deletion | `npm run verify:improvements` | an entry's `files`/`requiredSubstrings` invariant no longer matches: the redaction markers, the ring-buffer pressure paths, the PWA governor latches, the bridge spec, the migration fixtures, the quota-recovery paths, the coverage floors and area globs |
| Behaviour itself | `npm test` | quota recovery runs the wrong cleanup, a migration edits instead of re-adding, a bridge reply settles twice, the governor swaps on a revoked build, redaction leaks an address, or retention keeps an expired entry |

Two rules keep the ratchets honest:

1. **`--write-budget` is the only way a ceiling moves**, in the same commit as the change that needs
   it, with the diff read first. A raise is a decision, not a chore.
2. **The numeric floors and ceilings are pinned by the newest entry that moved them**, not by every
   historical entry. Older entries pin the gate's shape (`thresholds:`, the area globs, the spec
   path), so a later raise edits one place instead of teaching the next hand to rewrite history.

## Consequences

- A suite can no longer be deleted or gutted in silence: its registry invariant names the file and
  the substrings that carry the behaviour.
- A size or coverage regression fails on the next run, including the one that introduced it — the
  registry entry itself has twice tripped the chunk ceiling and forced a re-measure.
- Raising a floor or ceiling is deliberately manual. The automation catches drift; it does not decide
  that a rise is acceptable.
- Gates that need hardware (a real Android WebView, a second tab, an IndexedDB cap across 500 rows)
  stay device-gated; `verify:android` is the static stand-in and the plan files say which checks are
  still owed a device run.

## Alternatives considered

- **Warn instead of fail on size growth.** Rejected: a warning in a 600-line build log is not read,
  and every raise then arrives unnoticed.
- **Set floors exactly to the measurement.** Tried and rejected: two runs of the same suite differed
  by one covered function, which is harmless at a one-point margin and a red build at zero.
- **Pin the numbers in every entry that ever raised them.** Rejected after it produced five failures
  in one merge: each raise then requires editing historical records, which hides real drift.
