# Documentation gap audit — READMEs and internal pages

**Status:** complete · **Audited:** 2026-12-02 · **Scope:** every README and every internal documentation page (`docs/**`)

## PART 1 — FOR HUMANS

This page is the record of a full documentation check: every folder README, every page under `docs/`,
and every source file's plain-English header. The good news is that the code itself was already
documented properly — all 1,403 source modules carry a plain-English half and a technical half. The
gaps were in the map around them: one component nobody's README mentioned, five real pages missing
from the documentation index, a link to a file that had been renamed, and a duplicated sentence that
made one budget paragraph read twice. Every internal page also now opens with a short plain-English
half before its technical half, so a reader who does not know the code can stop after the first
section. The audit is enforced by `npm run audit:docs` from now on, so the same drift fails the build
instead of waiting for the next sweep.

## PART 2 — FOR AI / DEVELOPERS

This is the working record of the audit: the method, the measured findings, what each fix changed, and
the decisions that deliberately did **not** change anything. Every number below was measured on the
merged tip; re-run the commands in §5 to reproduce it.

### 1. The specification, as the code defines it

| Rule | Defined by | Applies to | Measured state |
| --- | --- | --- | --- |
| Every source module and gate script carries `PART 1 — FOR HUMANS` then `PART 2 — FOR AI / DEVELOPERS` | `scripts/verify-dual-audience.ts` | `src/**/*.{ts,tsx}`, `scripts/*.ts` (tests and boot-locked entries exempt) | 1,403 converted, 0 allowlisted, 2 exempt (2026-12-02) |
| Every layer folder has a README that names its modules | `scripts/verify-readmes.ts` | `src/` and each immediate layer | 9 layers, 18 folder READMEs, 0 drift |
| Every module is named by its own or an ancestor README, every index is complete, every citation resolves | `scripts/audit-docs.ts` | whole repo, `docs/README.md`, `scripts/README.md` | 2,311 files, 63 READMEs |
| Every internal documentation page carries both halves, Part 1 first | `scripts/audit-docs.ts` (added by this audit) | Markdown under `docs/`, minus generated, portable, archive and plan files | 24 pages |

The code spec never covered Markdown, which is why the documentation pages could drift into a single
audience while the modules stayed compliant. Closing that hole is finding **D8/D9**.

### 2. Findings

| ID | Class | Finding | Evidence | Status |
| --- | --- | --- | --- | --- |
| D1 | README coverage | Five screen extractions arrived unnamed by any README while the audit ran: `SpeciesBreedingsBlock.tsx` (IMP-492) on the starting branch, then `SpeciesCagesHeader.tsx` (IMP-493), `CagesNewCageForm.tsx` (IMP-499), `SpeciesFeedBlock.tsx` (IMP-509) and `SpeciesShowsList.tsx` (IMP-510) after successive merges. The owning chat normally adds the row in the same change; the gate catches each case where it does not — the behaviour this audit relies on. | `npm run audit:docs` | partly fixed upstream in `f2d8f5bf`; rows for `CagesNewCageForm.tsx`, `SpeciesFeedBlock.tsx`, `SpeciesShowsList.tsx` and `SpeciesShowResultsEditor.tsx` added here |
| D2 | Docs index | Five real pages were absent from `docs/README.md`: `THREAT_MODEL.md`, `HUMAN_ACK.md`, `agent/FULL_SWEEP_PHASES.md`, `agent/IOS_STORAGE_ROUTING.md`, `agent/SILENT_CATCH_REASONS.md`. | index scan | fixed — indexed under their own sections |
| D3 | Docs index | Eight README programs had no entry in `docs/README.md`: `.github/`, the four wrapper folders, `fastlane/`, `prompts/`, `docs/agent/`. The root README linked the wrappers, but the documentation map did not. | index scan | fixed — “Tooling and wrapper READMEs” section added |
| D4 | Stale citation | `docs/code-spaghetti-audit.md` linked `../src/app/pedigreeAppConfig.ts`, deleted in `34098012` (“screens reach the store only through the facades”). The measured row is historical, so the link was repointed to the surviving modules rather than the row being deleted. | relative-link scan | fixed — row now names `appConfig.interface.ts` / `pedigreeAppWiring.ts` and the commit |
| D5 | Corrupted text | `docs/agent/AGENT_READING_MAP.md` §5 repeated a fragment of the budget sentence (“2026-12-02, 83.8% of the ceiling…”) after the complete one, and quoted `AGENTS.md` as 83.6% of its ceiling. | `sed -n '74,80p'` | fixed — duplicate removed, measured value `34,743 B` = 84.8% of 40,960 B |
| D6 | Metadata drift | `docs/WORKFLOW_DEPLOYMENT.md` said “Last Edited: November 22, 2026” while its body records owner decisions through 2026-11-30. | page header | fixed — last-edited date corrected to 2026-11-30 |
| D7 | Agent index | `docs/agent/README.md` listed five reference pages but omitted `SILENT_CATCH_REASONS.md`, which lives in the same folder and explains the silent-catch backlog. | folder table | fixed — row added |
| D8 | Dual audience | All 21 pages that predated this record were single-audience by the code spec. Two used “Part 1 / Part 2” headings for something else entirely: `ARCHITECTURE_GUIDE.md` for plain-English vs technical, `HOW_TO_CREATE_A_RELEASE.md` for two release procedures. | marker scan | fixed — every page, including this record, now has `PART 1 — FOR HUMANS` then `PART 2 — FOR AI / DEVELOPERS` |
| D9 | Gate blindness | `audit-docs.ts` checked `src/**` READMEs against `docs/README.md` but not the `docs/**` pages themselves, and had no Markdown audience check — the root cause of D2 recurring silently. | `scripts/audit-docs.ts` | fixed — index check widened and a sixth check added |
| D12 | Wiring guides | No page described how the app's own pieces are plugged together. The only wiring page in the tree, `prompts/preflight/uni/pf-launcher-uni-wiring.md`, covers the preflight launcher. Nine seams had no guide and no file-head pointer, so a contributor adding a storage backend, bridge verb, screen, format or worker had to read the composition root and the folders to infer the order. | seam survey across `src/app`, `src/storage`, `src/native`, `src/hooks`, `src/components/routes`, `src/domain`, `vite.config.ts` | fixed — [`WIRING_GUIDE.md`](./WIRING_GUIDE.md) documents every seam, is indexed here, linked from the owning READMEs and pointed at from each wiring file's head |
| D13 | Currency | Facts that were true when written no longer matched the tree: a 200-key store contract where the frozen snapshot holds 205, a restore path under the retired `barnStore/`, ledger byte sizes from an older render, a `uses:` count of 90 where the workflows hold 107, an ADR sending contributors to the frozen `registry-part-*` files, and a chunk-cycle row that still described the allowlist as populated after IMP-427 emptied it. | measured against `storeContract.keys.json`, `wc -c`, the workflow files, `verify:naming` and `chunk-budget.json` | fixed — every number re-measured in the commit that corrected it |
| D11 | Rationale prose | Five upstream entries landed without the `INVARIANT_RATIONALES` keys their invariants need — IMP-501…504, 509…512 — so `improvementRegistry.test.ts` (the "every invariant has an explanation" case) was red on main at each merged tip. | `npm run verify:coverage` | fixed here: the missing explanations are written; main is green on the landed tip |
| D10 | README labels | 35 folder READMEs do not repeat the marker pair. Each already opens with a plain-English paragraph before its technical tables, and `verify:readmes` owns their module coverage. | README heads | accepted, no change — rationale in §4 |

### 3. What changed

- **`src/components/README.md`** — added rows for `speciesDashboard/CagesNewCageForm.tsx` (IMP-499),
  `speciesDashboard/SpeciesFeedBlock.tsx` (IMP-509) and `speciesDashboard/SpeciesShowsList.tsx`
  (IMP-510), each of which landed without one. `main` had already added `SpeciesCagesHeader.tsx` and
  `CageOccupantChips.tsx` in `f2d8f5bf`; the gate caught the gap on every merged tip.
- **`docs/README.md`** — added the five missing pages, a “Security and owner checks” section, an
  “Agent reference pages” section, the tooling/wrapper READMEs, and this audit under audit records;
  the page now carries both halves.
- **`docs/code-spaghetti-audit.md`** — repointed the deleted `pedigreeAppConfig.ts` row at the modules
  that replaced it and named the removing commit.
- **`docs/agent/AGENT_READING_MAP.md`** — removed the duplicated budget fragment and corrected the
  measured budget percentage.
- **`docs/agent/README.md`** — added `SILENT_CATCH_REASONS.md` to the page table and both halves.
- **`docs/WORKFLOW_DEPLOYMENT.md`** — corrected the last-edited date to match the decisions recorded.
- **Every internal page** — `PART 1 — FOR HUMANS` summary first, `PART 2 — FOR AI / DEVELOPERS` before
  the existing technical body. Content below the marker was not rewritten; only orientation was added.
- **`scripts/audit-docs.ts`** — a sixth check (docs-page dual audience, Part 1 first) and a widened
  index check (every `docs/**` page must be linked from `docs/README.md`).
- **`src/domain/improvements/rationales.ts`** — the explanations IMP-501…504 and IMP-509…512 landed
  without, written in the registry's own one-sentence-per-invariant style. The gate half does not
  evaluate that rule; the coverage half's `improvementRegistry.test.ts` does, which is why each
  merged tip was red until the prose existed.
- **`scripts/README.md`** — the `audit:docs` row now states both new behaviours.

### 4. Decisions and pushback

- **READMEs are not relabelled (D10).** They are maps, not essays: each opens with a plain-English
  paragraph, then tables that both audiences read. Adding a second copy of the same structure to 35
  files would cost readers more than it explains. `verify:readmes` keeps them complete and
  `audit:docs` keeps their citations honest; the marker pair stays on pages whose body is technical.
- **`docs/FULL_SWEEP_SKILL.md` is excluded from the audience gate.** It is the source text published
  verbatim as the account-level `full-sweep` skill; structural headings added for this repository
  would be published outside it. It remains governed by `verify:sweep-parity` and `audit:docs`.
- **Generated and transient files are excluded.** `docs/HUMAN_ACK.md` is rendered by
  `human-ack.mjs --render`; `docs/archive/**` is superseded material; `docs/plans/**` is a claim-
  managed working area. A hand edit in any of them is drift, not documentation.
- **`docs/contracts/store-contract.md` gained a human half but its machine-read lines were left
  byte-identical.** `verify:contract` matches `## Changelog`, `- Keys: <n>` and `- SHA-256: <hash>`
  exactly; only orientation text was added above them.
- **`prompts/**` was not touched.** Those files are governed by `verify:prompts` and already carry
  their own “Part 1 — For A Human / Part 2 — For The AI” blocks.

### 5. Re-running the audit

```bash
npm run audit:docs            # the report; findings are the gap list
npm run audit:docs -- --check # what `npm run verify` runs: exit 1 on any finding
npm run verify:readmes        # folder README coverage
npm run verify:dual-audience  # source-module headers
```

The remaining known limitation is deliberate: Markdown outside `docs/` and READMEs (for example the
root `ARCHITECTURE.md` or `ROADMAP.md`) are not audience-gated, because they are project narrative
rather than internal reference pages. A future sweep can widen the gate by adding their paths to the
same check.

**Verified:** every finding above is closed by the change named beside it, and `npm run audit:docs
-- --check` is green on the tip that carried the closing commit. Numbers in the tables are the ones that
run measured (`2,311` files, `63` READMEs, `24` pages); re-run the commands in §5 rather than quoting
these as current forever.
