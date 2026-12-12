SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Alpha 3 release readiness

## PART 1 — FOR HUMANS

One bug is fixed: the Exporters tab no longer opens when every exporter module is off. The rest is the
same shape as before. Nothing that needs your decision was decided for you.

## PART 2 — FOR AI / DEVELOPERS

State of `main` at `aecd8cce`, after a fix pass and a second run of the release checklist.

### The gate, before and after this turn

```
before: WART_TOTAL crit=0 high=11 med=28 low=20 info=38  WARTS_NOT_RUN=0  WART_GATE: FAIL
after:  WART_TOTAL crit=0 high=12 med=28 low=20 info=38  WARTS_NOT_RUN=0  WART_GATE: FAIL
```

The count rose by one and the reason is plain: one high closed, one appeared, and one row is a second
step carrying a row another step already carries. Three of the 12 rows are that kind of duplicate —
`crawl-guide` repeats `crawl-setup`, `release-plan` repeats `release-check-p2`'s red, and both name the
same defect as the step they repeat. Counted once each, the gate holds **9 distinct high findings**: 6
yours, 3 unowned refactors, 2 code fixes. The export-door high is gone; a breeding bug on `main`
replaced it, and it is not this branch's doing — it fails the same way on a clean worktree of
`aecd8cce`.

### Finding 10, fixed

`kindling-records-csv` was added to `BUILTIN_NON_NATIVE_EXPORTERS` with no entry in
`EXPORTER_MODULE_IDS`. The hub falls back to the generic `importExport` module for an unmapped id, so that
one card stayed visible with every format module off — and it kept the whole `03 · Exporters` tab alive.
That is the breeder's dead door: click the tab, get a grid that cannot export.

Fixed in `src/components/ImportExportHubScreen.tsx`: `'kindling-records-csv': 'csv-exporter'`, the same
module as its sibling sheets. `EXPORTER_MODULE_IDS` is now exported, and a new guard test
`src/components/__tests__/exporterModuleMap.test.ts` fails when a registry exporter has no mapping, so the
next exporter cannot repeat this. The test asserted the right behaviour; the code was wrong. Nothing in a
threshold or a test was loosened.

### The 11 open high findings

| # | Finding | Label | Who closes it |
| --- | --- | --- | --- |
| 1 | Search Console and Bing verification plus sitemap submission is unevidenced (`crawl-setup`) | OWNER | You |
| 2 | The same row, counted again by `crawl-guide` | OWNER | You |
| 3 | 13 files over 2,000 lines | open refactor | nobody yet |
| 4 | 90 top-level functions over 250 lines | open refactor | nobody yet |
| 5 | `useWorkspaceStore` body is 1,375 lines | open refactor | nobody yet |
| 6 | Installed-client upgrade unverified — no tagged build in this tree | OWNER | You |
| 7 | `lightningcss` family, 12 MPL-2.0 build-time packages | OWNER | You |
| 8 | `ci.yml` failing step never read; no completed `main` run seen since the fix | OWNER | You |
| 9 | A new user lands on All Species after setup, the journey expects the Dashboard | OWNER | You |
| 10 | **New:** two breeding tests fail on `main` — a junior comes back without `status: 'Junior'` and a dam/tattoo link reads `D1-K2` where `''` is expected | FIX | a code fix, no decision |
| 11 | Sweep is 224 hours old against a 24-hour limit, with a full-tree scope delta | FIX | a 17-step sweep at this tree |
| 12 | Duplicate: `release-plan`'s record carries the same p2 red as rows 10 and 11 | duplicate | nothing — no second defect |

Closed this turn: the export-door high (fixed, proven by 18 passing tests) and the stale
`agent-optimization-audit` row (false, corrected to its own report).

### The two red tests, named exactly

Both fail on a clean worktree of `main` at `0008da54`, no local changes:

1. `src/hooks/__tests__/careAndBreedingWritesResiduals.test.ts` > `chore save and calendar export
   residuals` > **`registers junior offspring through the animals-batch facade`**, line 656:
   `AssertionError: expected { …(26) } to match object { status: 'Junior', damId: 'dam-1' }` — `damId`
   matches, `status` came back `'Kit'`.
2. `src/hooks/__tests__/useBreedingResiduals.test.ts` > `updateBreedingOutcomeAction — drafts and
   fees` > **`registers juniors from named drafts and floors a negative service fee at zero`**, line 258:
   `AssertionError: expected 'D1-K2' to be ''` — the second kit now carries the tattoo `D1-K2`.

Owner: the chat that landed the kit model on 2026-12-12 — `2bfc310e` "Call a newborn a Kit and make it
Junior at the ARBA age", `51170d9b` "Promote an aged kit on load and give Kits a Herd chip",
`919d6d71` "Save one animal per live kit, never a stillborn one". That chat updated
`src/hooks/__tests__/breeding.test.ts` for the new rule and left these two files on the old one. Both
assert a shape the model no longer has: a newborn is a `Kit`, and a kit now gets its own dam-scoped
tattoo. Fixing it here would encode a guess at the new rule in someone else's active code, so this run
stops at the report.

Deploy effect: the Pages run fails at **Run domain unit tests**, so every later step — build, upload,
deploy — is skipped. Nothing publishes from `main` until these two pass.

### The sweep stays stale, on purpose

A fresh sweep is 17 steps at this tree. That is a day, and stamping the timestamp without running them
would be a lie. The record stays `224 hours old, phase_a_stale, phase_a_scope_delta`, and
`release-check-p2` keeps reporting it. The tag conversation should treat it as a known, named gap.

### What is left, in order

1. Update the two stale tests in the kit chat (finding 10) — it is their model and their active code.
2. The sweep stays stale by decision, above (finding 11).
3. Your five items: findings 1 and 2 (one row), 6, 7, 8, 9.
4. Dispatch: Actions → **Release PWA & Android Bundle** on `main`, `release_version
   v0.1.0-alpha.3`, `publish_github_release` true, `mark_prerelease` true, `allow_warts` false. Check the
   summary, the archive and its SHA-256, the pre-release flag, the APK artifact, then Deploy Pages in
   `AskKim/Pedigree` and smoke the live site once in airplane mode.
