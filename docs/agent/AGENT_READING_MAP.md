SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Agent reading map

## PART 1 — FOR HUMANS

Read this first if you are about to change code in this repository. It gives the short reading order:
the three rule files that bind every assistant, which rule file your platform loads, and which
generated logs to query instead of opening. It also says what you can safely skip.

## PART 2 — FOR AI / DEVELOPERS

**Last-Edited:** 2026-12-03

The cheap route through this repository. Every file an assistant is *required* to read is listed in
§1 with its measured cost, so "I did not read everything" stops being a reasonable shortcut. Nothing
here replaces the rules it points at — it says which rule lives where, and what you may skip.

## 1. Read these three, in this order (about 16k tokens)

| # | File | Bytes | Why |
| --- | --- | --- | --- |
| 1 | [`../AGENTS.md`](../../AGENTS.md) | 39,648 | Canonical rules: layers, token discipline, status lines, landing. Loaded automatically by Codex / Freebuff. |
| 2 | [`../prompts/master_system_prompt.md`](../../prompts/master_system_prompt.md) | 13,706 | Binding on every platform: output protocol, execution and token rules, coding invariants. |
| 3 | [`../GEMINI.md`](../../GEMINI.md) | 15,605 | Handoff and plan protocol: the `PLANS:` line, claims, auto-handoff schema, resume/cleanup. |

The real per-request cost of this route is the sum of the three — **68,959 B**, not `AGENTS.md`
alone — and it is what a platform pays before its first edit, so it is the number to watch when a
rule grows.

Run `npm run rules:load` once per session. It loads all three, prints the reply protocol they require,
and writes the receipt `npm run verify:agent-config` compares against the files — a session that
skipped the load is the one shortcut nothing else can see.

## 2. Your platform loads one of these; the rest are copies

| Platform | File it reads | Bytes |
| --- | --- | --- |
<<<<<<< HEAD
| Codex / Freebuff / generic | `AGENTS.md` | 39,648 |
| Freebuff (runner page, reached through the pointer in `AGENTS.md` §1 — not auto-loaded) | `FREEBUFF.md` | 10,642 |
| Gemini / AI Studio | `GEMINI.md` | 15,605 |
| Claude Code | `CLAUDE.md` | 6,446 |
| GitHub Copilot | `.github/copilot-instructions.md` | 6,040 |
=======
| Codex / Freebuff / generic | `AGENTS.md` | 39,651 |
| Freebuff (runner page, reached through the pointer in `AGENTS.md` §1 — not auto-loaded) | `FREEBUFF.md` | 10,316 |
| Gemini / AI Studio | `GEMINI.md` | 15,608 |
| Claude Code | `CLAUDE.md` | 6,449 |
| GitHub Copilot | `.github/copilot-instructions.md` | 6,043 |
>>>>>>> origin/main
| Cursor | `.cursor/rules/project.mdc` | 4,906 |
| Windsurf | `.windsurfrules` | 4,755 |
| Cline | `.clinerules` | 5,351 |
| Roo Code | `.roorules` | 5,429 |
| Aider | `AGENTS.md` + `GEMINI.md` via `read:` | 55,253 |

Every copy names `AGENTS.md` as its canonical source. When a copy and `AGENTS.md` disagree,
`AGENTS.md` wins and the copy is the bug.

## 3. Skip these, and use the cheap command instead

Do not open a generated ledger to find one answer — they are renders, and together they are larger
than every source file in the project:

| File | Bytes | Ask it this way instead |
| --- | --- | --- |
| `IMPROVEMENTS.md` | 344,206 | `npm run verify:improvements`, or grep `src/domain/improvements/` |
| `EXTRACTION_INVENTORY.md` | 50,159 | grep the file path you care about |
| `MODULES.md` | 165,079 | `npm run list:modules` |
| `PROMPT_CHANGES.md` | 56,172 | `npm run verify:prompts` |

Also skip unless the task names them: `import/` and `old/` (never imported, never built), `export/`,
`docs/archive/`, `android-wrapper/` on an import-only boot, and `dist/` — read the source, not the
bundle.

## 4. Where each rule actually lives

| Rule | Canonical text |
| --- | --- |
| Three-layer boundaries, engine/feature/domain rules | `AGENTS.md` §3, `ARCHITECTURE.md` |
| Browser / WebView / Apple / desktop shells and bridge contracts | `AGENTS.md` §4.1, [`PLATFORM_SHELLS.md`](./PLATFORM_SHELLS.md) |
| Token discipline, diff-first edits, ledgers | `AGENTS.md` §6 |
| Status line and turn-end line | `AGENTS.md` §7, §8 |
| Plan claims, hold lifetimes, handoff files | `GEMINI.md` § *Startup Check*, [`PLAN_LIFECYCLE.md`](./PLAN_LIFECYCLE.md) |
| Live branches, Pages plumbing, blocked checks | `AGENTS.md` "Branch topology…", [`LIVE_HOSTING_AND_TOPOLOGY.md`](./LIVE_HOSTING_AND_TOPOLOGY.md) |
| Generated files, ids and merges | [`AGENT_RULES_GENERATED_FILES.md`](../AGENT_RULES_GENERATED_FILES.md) |
| Full-sweep procedure | `AGENTS.md` "Full sweep", [`FULL_SWEEP_SKILL.md`](../FULL_SWEEP_SKILL.md) |
| Receipts report (non-blocking) | `AGENTS.md` "Receipts", [`RECEIPTS_SKILL.md`](../RECEIPTS_SKILL.md) |
| Writing a new module: how its code leaves the build when hidden | `src/app/moduleHiderIds.ts` header (route, payload, stub or `MODULE_SHARED_CODE` — `verify:module-hidability` fails an id with none) |
| Every gate | `npm run verify`; `.github/workflows/ci.yml` |

## 5. Budgets — keep them by moving detail, not by dropping rules

`AGENTS.md` is auto-loaded on every task and is gated at 40,960 B; it measured 39,648 B on
2026-12-03, which is 96.8% of the ceiling with 1,312 B left. It had reached 99.2% (312 B left) as the
clock line took it from 97.9%, the Freebuff pointer from 98.4% and the landing-window rule from
96.9% of the ceiling; this change's required-check rule then added 140 B, which is why its recipe
lives in `LANDING_WINDOW.md` rather than here — and the receipts prose and the per-shell bridge
detail moved to [`RECEIPTS_SKILL.md`](../RECEIPTS_SKILL.md) and
[`PLATFORM_SHELLS.md`](./PLATFORM_SHELLS.md) behind their pointers.
`GEMINI.md` measured 15,605 B. The pattern that keeps both honest: a rule that must
bite in the first few tool calls stays in the always-loaded file as one line; its justification,
tables and edge cases go to a page under `docs/` with a pointer. `docs/AGENT_RULES_GENERATED_FILES.md`,
[`PLAN_LIFECYCLE.md`](./PLAN_LIFECYCLE.md) and
[`LIVE_HOSTING_AND_TOPOLOGY.md`](./LIVE_HOSTING_AND_TOPOLOGY.md) all exist that way.
