SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — W6: one allele-option renderer for the coat picker's two selects

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

**Plan:** `docs/plans/workorder-spaghetti-shape-residuals.yaml`, row **W6**.
**Commit:** `ea404a5f3`. **Claim:** `cf605b3`, released.

The plan's `next_action` pointed at row **W1** (the workspace store split), which needs Buffy's
go-ahead and has none yet, so I did not take it. The next open row that is not gated is **W6**.
Its two files were re-read first:

- **`CoatExplorerSandbox.tsx`** listed the same allele options in both `<select>`s of each locus
  (the `_` option plus every allele of `locusDef`). One local `renderAlleleOptions()` now feeds
  both selects. The text, order and markup are the same.
- **`ClientCrmScreen.tsx`** has no removable duplicate today. Its only repeated 10-line window is
  the prop-name list in the function signature and the same names inside `bindings: CrmBindings`
  — two separate objects (the React props and the bindings passed to extracted sections). Left
  as is.

The plan row W6 is now `[DONE]`. Nothing user-visible changed.

## PART 2 — FOR AI / DEVELOPERS

### Evidence before and after

| Check | Before | After |
| --- | --- | --- |
| 10-line normalised window scan of `CoatExplorerSandbox.tsx` | 5 repeated windows (lines 406-410 = 435-439) | 0 |
| 10-line normalised window scan of `ClientCrmScreen.tsx` | 4 repeated windows (lines 184-187 = 698-701: props list and `bindings: CrmBindings`) | 4, same group — wiring, not a code copy |
| `coatExplorerSandboxFlows.render.test.tsx` + `geneticsScreen.render.test.tsx` | 19 tests pass | 20 pass (one new guard) |
| Shorthand genotype at 390 after picking allele 2 `A` in the Agouti select | — | `Aa B_ C_ D_ ee` → `AA B_ C_ D_ ee` |

The new guard in `src/components/__tests__/coatExplorerSandboxFlows.render.test.tsx` reads both
allele selects of the Agouti locus, asserts the same option list, and then picks `a` from allele 2.

### The change

| File | What changed |
| --- | --- |
| `src/components/CoatExplorerSandbox.tsx` | `SandboxGenotypeEditor` builds one local `renderAlleleOptions()` per locus (reads `locusDef` only); both selects call it. |
| `src/components/__tests__/coatExplorerSandboxFlows.render.test.tsx` | New test: both selects of a locus list the same options; picking allele 2 updates the shorthand. |
| `docs/plans/workorder-spaghetti-shape-residuals.yaml` | W6 `[DONE]` with this evidence; `next_action` moved to W3. |

### Proof seen on this branch

- `npx tsc --noEmit` 0; `npm run build` 0; `verify:chunks` PASS; `verify:gates` PASS;
  `audit:docs --check` 0 findings; `verify:wire` PASS; `verify:plan-freshness` PASS.
- No new module, no new dependency, no budget, gate, floor or allowlist moved. No function removed.
- **Browser look at 390** on the dev app, Breeding screen with the genetics module turned on
  (localStorage override `pedigree.dev.moduleStatusOverrides.v1` = `{"genetics":"active"}`; the
  module is hidden by default): the Coat Explorer sandbox rendered 9 loci, every locus's two
  selects listed the same options, and picking allele 2 `A` changed the shorthand from
  `Aa B_ C_ D_ ee` to `AA B_ C_ D_ ee`. Screenshot: `w6-coat-explorer-390.webp` beside this page.

### Row state

- W5: done. W6: **done** (this run). W2, W4, W7: wait on the owner's choice. W1: waits on Buffy's
  go-ahead (`decision-w1-store-split` in `src/domain/humanAttentionRegister.ts`).
- **Next open row that is not gated:** W3 — copied prop shapes in `ClientCrmScreen` /
  `client-crm/crmTypes` and `BreedingCalendarPanel` / `BreedingCalendarModal`; needs a per-site
  read of the draft helper copies before an interface is replaced.
