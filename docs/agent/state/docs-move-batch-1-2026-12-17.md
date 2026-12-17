SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — docs move batch 1, 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

**Job:** DOCS-MOVE-BATCH-1-2026-12-17, the first move batch of the docs move Kim asked for under `docs/agent/rules/WORKING_TOGETHER.md` rule 8.
**Branch:** `docs-move-batch-1-2026-12-17`, cut from fresh `origin/main` `12ab1dc2e`.
**Scope:** docs only. No code, test, gate, prompt, deploy file, budget, ceiling, keep-off file or `AskKim/Pedigree` file changed. Nothing outside batch 1 was moved or touched.

## PART 1 — FOR HUMANS

### What moved

Three non-load-bearing team docs moved from `AskKim/A3-5` to `AskKim/buffy` in buffy commits `eab1e709b` and `ee2c035e4`:

- `docs/agent/team/CROSS_TALK_FINDINGS.md` -> `AskKim/buffy` `agent/CROSS_TALK_FINDINGS.md`.
- `docs/agent/team/RECAP_TEMPLATE.md` -> `AskKim/buffy` `agent/RECAP_TEMPLATE.md`. The A3-5 copy was newer (nine sections, updated through `c7fa81ed4`), so its shape was merged into the buffy copy and the shared-template note was kept. Only one copy remains.
- `docs/agent/HELP_DOC_MEANINGS.md` -> `AskKim/buffy` `agent/HELP_DOC_MEANINGS.md`.

The moved map is `AskKim/buffy` `agent/MOVED_FROM_A3_5.md`.

### Pointers rewired

- `docs/agent/rules/RECAP.md`
- `docs/agent/rules/START_FAST.md`
- `docs/agent/rules/START_AS_A_NEW_ASSISTANT.md`
- `docs/agent/rules/AGENT_READING_MAP.md`
- `docs/agent/team/README.md`
- `docs/agent/README.md`
- `docs/README.md` (the moved-file rows were removed and this state page row was added)

### What did not change

Rules wording, findings, decisions, other state pages, the wire and ask history, the memory jogger, the start pages, prompts, scorecard, deploy files, budgets, ceilings, keep-off files, `AskKim/Misc`, `AskKim/Pedigree` and the `export/`, `import/`, `upload/` and `old/` folders are unchanged. Batch 2, batch 3 and the `UNCLEAR` calls wait for later jobs and Kim's call.

## PART 2 — FOR AI / DEVELOPERS

### Files moved and deleted from A3-5

- deleted `docs/agent/team/CROSS_TALK_FINDINGS.md`
- deleted `docs/agent/team/RECAP_TEMPLATE.md`
- deleted `docs/agent/HELP_DOC_MEANINGS.md`

### Buffy commit

`eab1e709b8e7a6fe5c94e24b1c3d429db4ed52be` on `AskKim/buffy` `main`, author `Bo (Buffy B)` <AskKim@users.noreply.github.com>: adds `agent/CROSS_TALK_FINDINGS.md`, `agent/HELP_DOC_MEANINGS.md`, `agent/RECAP_TEMPLATE.md` (merged) and `agent/MOVED_FROM_A3_5.md`, and lists the pages in `README.md`. Follow-up `ee2c035e4af9d70fcb912be7ad61f10e153a0720` aligns the buffy `agent/RECAP_TEMPLATE.md` and the moved map with A3-5 `c7fa81ed4`.

### Files changed in A3-5

- `docs/README.md` — removed the rows for the three moved files, added this state page row.
- `docs/agent/README.md` — updated the `RECAP.md` row to the buffy template path, added this state page row.
- `docs/agent/rules/RECAP.md`, `docs/agent/rules/START_FAST.md`, `docs/agent/rules/START_AS_A_NEW_ASSISTANT.md`, `docs/agent/rules/AGENT_READING_MAP.md` — pointers to the moved paths now name `AskKim/buffy`.
- `docs/agent/team/README.md` — the two moved entries now point at `AskKim/buffy`.
- `docs/agent/state/docs-move-batch-1-2026-12-17.md` — this page.
- `docs/agent/team/wire/bo.md` and `docs/agent/team/wire/INDEX.md` — one `bo` wire entry added with `npm run wire:append`.

### Checks

Run on the tree before landing:

- `npm run audit:docs -- --check` — PASS, exit 0: 4,619 files scanned, 70 READMEs, 0 findings.
- `npm run verify:agent-doc-links` — PASS, exit 0: 3,311 Markdown links across 488 files and 216 fragments resolve.
- `npm run verify:wire-index` — PASS, exit 0: `INDEX.md` matches 7 author files holding 335 entries.
- `npm run verify:gates` — PASS, exit 0: every gate in the static half is green (after `npm run rules:load` wrote the session receipt).

### Not done

Batch 2, batch 3, the `UNCLEAR` calls, the `AskKim/Misc` staging folders and the wire/ask move to buffy were not touched. No file outside batch 1 was moved.
