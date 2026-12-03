SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Click-Through Gate: Observed Run Record

**Last-Edited Timestamp:** 2026-12-02

## PART 1 — FOR HUMANS

Three real journeys were driven in a real browser — opening the app for the first time, adding a
rabbit, and editing it — and all three passed. This page records that evidence, how the browser was
made to run on a machine without root, and what happens when no browser exists: the step reports a
HIGH finding and fails the release gate instead of pretending it passed.

## PART 2 — FOR AI / DEVELOPERS

The commands, their output and the blocked-browser contract. The binding rule stays in
`prompts/preflight/uni/run/guardrails.md`; this page holds the evidence behind it.

The Phase B `click-through` step is proven, not proposed: its three journeys have run in real headless
Chromium against a served `dist/` build, and the blocked-browser path is a HIGH finding rather than a
silent pass. This file records that evidence so a later summary cannot quietly describe the journeys as
unexecuted.

## The run that was observed

Command `npm run verify:click-through` against `dist/` built from this tree, one browser per journey:

```
JOURNEY first-run PASS
JOURNEY add-record PASS
JOURNEY edit-record PASS
OK [verify:click-through] journeys=3 failed=0 passed=first-run,add-record,edit-record
   — a fresh profile finished Getting Started onto the Dashboard, a new rabbit survived a reload,
     and an edit survived a reload, in headless Chromium against dist/
```

Exit code `0`. The first-run journey walks Getting Started's documented defaults to the Dashboard; the
add-record journey creates a rabbit and reloads to prove the save reached storage; the edit-record
journey renames that record and reloads to prove the edit did too.

## How the browser was obtained here

The cloud runner has no root and Chromium installed but would not start: its shared libraries
(`libglib-2.0.so.0` and friends) were absent. For that run only, the needed Ubuntu packages were
downloaded with a user-writable APT state/cache, extracted under `/tmp/pwlibs/root`, and used through
`LD_LIBRARY_PATH` plus a `/tmp/pwfonts/fonts.conf` fontconfig. The prefixes and scratch files were
deleted afterwards. None of this is part of the committed gate: `npm run verify:click-through` needs
only a working browser, and on CI `npx playwright install --with-deps chromium` supplies one.

## The blocked-browser contract

With no browser available (`npm run verify:click-through` and `npm run verify:reflow-browser`, both
through `scripts/browser-harness.ts`), both gates exit `2` and print:

```
BROWSER: BLOCKED — system library libglib-2.0.so.0 is missing — …error while loading shared libraries…
```

That is the intended outcome, not a pass. The step then writes its report with `BROWSER: BLOCKED`,
`SCORE: 0` and `JOURNEYS: … NOT RUN`, adds `CLICK-THROUGH: FLAG (high=1, med=0, score 0)` to the
triage ledger, and logs the run with `--severity high=1`; `npm run preflight:report -- --gate` then
exits `1` with `WART_GATE: FAIL — critical or high findings are open`. A missing browser is always an
unresolved finding (`prompts/preflight/uni/run/guardrails.md`), never a silent pass.

## Re-observed on a newer `main`

On 2026-12-03 the same command was run again on a tree 170 commits newer than the first record, and
the gate did its job rather than replaying the old result: `first-run` and `add-record` passed and
`edit-record` failed, because `collectionRevKey` hashed only `id:_rev` and SQLite rows carry no
`_rev` — the rename saved, but the herd list kept its memoised pre-rename rows. `updatedAt` is now
part of the signature, with two regression tests in `src/hooks/__tests__/speciesSelectors.test.ts`,
and the rerun after that fix printed all three `JOURNEY … PASS` lines and exited `0`.

## Residual caveat

A browserless machine reproduces `BROWSER: BLOCKED` by design, so its sweep reports the journeys as
unexecuted and fails the report gate until a browser exists. That is the contract working, not the
gate being broken.
