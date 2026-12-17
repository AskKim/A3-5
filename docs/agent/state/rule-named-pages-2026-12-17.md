SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — rule-named pages (2026-12-17)

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

The doc index check found 5 rule references to 3 old page paths. Bo asked to update each
mention so it names the real page and keeps the old name as history.

The old names and where they live now:

- `COVERAGE_DARK_LINES.md` is now `docs/agent/rules/COVERAGE.md`.
- `SWEEP_ALREADY_RULED_OUT.md` is now `docs/agent/rules/SWEEP_RULED_OUT_AND_PHASES.md`.
- `HUMAN_ACK.md` was retired on 2026-12-09.

Changes made:

- `docs/agent/rules/DOC_CLAIMS.md`: `COVERAGE_DARK_LINES.md` and
  `SWEEP_ALREADY_RULED_OUT.md` keep their old names as history and name the current
  rule pages.
- `docs/agent/rules/LANDING.md`: the `HUMAN_ACK.md` render is named by its plain page
  name and kept as retired on 2026-12-09.
- `docs/agent/rules/SWEEP_RULED_OUT_AND_PHASES.md`: both `HUMAN_ACK.md` mentions are
  named by the plain page name and marked retired on 2026-12-09.

All 5 findings are cleared. No finding was left.

## PART 2 — FOR AI / DEVELOPERS

**Branch:** `docs/rule-named-pages-2026-12-17`, cut from fresh `origin/main`
`143c6d31b`; newest `origin/main` is merged again before queueing through the Merge
Train.

**Why these edits clear the finding.** `scripts/check-doc-index.ts` `checkRuleNamedPages`
scans `docs/agent/rules/*.md` for explicit `docs/...md` path tokens and relative Markdown
links. The old page names now carry no `docs/` prefix, so they are history text, not a
path claim. The current `docs/agent/rules/COVERAGE.md` and
`docs/agent/rules/SWEEP_RULED_OUT_AND_PHASES.md` paths exist in the tree. The script and
its sources were not changed.

**Files changed.** `docs/agent/rules/DOC_CLAIMS.md` (2 mentions),
`docs/agent/rules/LANDING.md` (1 mention),
`docs/agent/rules/SWEEP_RULED_OUT_AND_PHASES.md` (2 mentions),
`docs/agent/state/rule-named-pages-2026-12-17.md` (this page), `docs/README.md` and
`docs/agent/README.md` (state-page rows), one `chats` wire entry and the rebuilt wire
index.

**Checks.** `npm run check:doc-index -- --dry-run` reports 0 findings;
`npm run audit:docs -- --check` 0 findings; `npm run verify:agent-doc-links` PASS;
`npm run verify:gates` PASS.

**Not touched.** No prompt, scorecard, deploy file, budget, ceiling, `verify:*` threshold,
`AskKim/Pedigree` or `AskKim/buffy` file was changed. No rule wording, history or meaning
was deleted.
