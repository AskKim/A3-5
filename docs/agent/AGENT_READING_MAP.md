SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Agent reading map

## PART 1 — FOR HUMANS

Read this first if you are about to change code in this repository. It gives the short reading order:
the three rule files that bind every assistant, which rule file your platform loads, and which
generated logs to query instead of opening. It also says what you can safely skip.

Before the reading order, run `npm run start:here`. It prints this checkout's state from the repo's
own files, so you know what you are joining before you read anything. What it prints and where each
line comes from: [`START_HERE.md`](./START_HERE.md).

## PART 2 — FOR AI / DEVELOPERS

**Last-Edited:** 2026-12-08

The cheap route through this repository. Every file an assistant is *required* to read is listed in
§1 with its measured cost, so "I did not read everything" stops being a reasonable shortcut. Nothing
here replaces the rules it points at — it says which rule lives where, and what you may skip.

## 1. Read these three, in this order

1. `AGENTS.md` — canonical rules: layers, token discipline, status lines, landing. Loaded automatically by Codex, Freebuff and Antigravity.
2. `prompts/master_system_prompt.md` — binding on every platform: output protocol, execution and token rules, coding invariants.
3. `GEMINI.md` — the Gemini delta: a pointer to `WORK_ORDER_PROTOCOL.md` plus the Gemini-only notes. A Freebuff session adds `FREEBUFF.md`, which `AGENTS.md` §1 points to.

Run `npm run rules:load` once per session. It loads all three, prints the reply protocol they require,
and writes the receipt `npm run verify:agent-config` compares against the files — a session that
skipped the load is the one shortcut nothing else can see.

## 2. Your platform loads one of these; the rest are generated

Every carrier except `AGENTS.md` and the master prompt is written by `npm run regen:agent-config` from
`docs/agent/ENGINE_DIGEST.md` and `docs/agent/platforms/<name>.md` — edit those, never the carrier. The
table is generated too, so its byte figures cannot drift.

<!-- BEGIN:AGENT_SIZES -->
| File | Read by | Bytes |
| --- | --- | --- |
| [`AGENTS.md`](../../AGENTS.md) | Canonical rules; auto-loaded (cap 24,000 B) | 21,380 |
| [`prompts/master_system_prompt.md`](../../prompts/master_system_prompt.md) | Binding on every platform | 13,659 |
| [`GEMINI.md`](../../GEMINI.md) | Generated delta: work-order-protocol pointer and Gemini notes | 3,869 |
| `FREEBUFF.md` | Freebuff (reached from the pointer in `AGENTS.md` §1, not auto-loaded); generated delta only | 8,113 |
| `.cursor/rules/project.mdc` | Cursor; generated delta only | 932 |
| `CLAUDE.md` | Claude Code; generated digest + delta | 2,989 |
| `.github/copilot-instructions.md` | GitHub Copilot; generated digest + delta | 3,224 |
| `.windsurfrules` | Windsurf; generated digest + delta | 2,870 |
| `.clinerules` | Cline; generated digest + delta | 2,783 |
| `.roorules` | Roo Code (older releases); generated digest + delta | 2,908 |
| `.roo/rules/project.md` | Roo Code (current releases; byte-identical twin); generated digest + delta | 2,908 |
| Aider `read:` list | Both rule files together | 25,249 |

The per-request cost of the three-file route (`AGENTS.md` + `GEMINI.md` + `prompts/master_system_prompt.md`) is **38,908 B**; `AGENTS.md` alone must stay under 24,000 B.
<!-- END:AGENT_SIZES -->

Every copy names `AGENTS.md` as its canonical source. When a copy and `AGENTS.md` disagree,
`AGENTS.md` wins and the copy is the bug.

## 3. Skip these, and use the cheap command instead

Do not open a generated ledger to find one answer — they are renders, and together they are larger
than every source file in the project:

| File | Bytes | Ask it this way instead |
| --- | --- | --- |
| `EXTRACTION_INVENTORY.md` | 119,390 | grep the file path you care about |
| `MODULES.md` | 79,691 | `npm run list:modules` |
| `KNOWLEDGE_BASE.md` | 143,716 | `rg` it for one answer — never read the whole render; the prose lives in `docs/knowledge/01-system-overview.md` onward |

Also skip unless the task names them: `import/` and `old/` (never imported, never built), `export/`,
`docs/archive/`, `android-wrapper/` on an import-only boot, and `dist/` — read the source, not the
bundle.

## 4. Where each rule actually lives

| Rule | Canonical text |
| --- | --- |
| Three-layer boundaries, engine/feature/domain rules | `AGENTS.md` §3, `ARCHITECTURE.md` |
| Browser / WebView / Apple / desktop shells and bridge contracts | `AGENTS.md` §4.1, [`PLATFORM_SHELLS.md`](./PLATFORM_SHELLS.md) |
| Token discipline, diff-first edits, ledgers | [`AGENTS.md` §6](../../AGENTS.md#6-token-sparing-edit-discipline-required) |
| Status line and turn-end line | [`AGENTS.md` §7](../../AGENTS.md#7-chat-title-status-line-required), [`§8`](../../AGENTS.md#8-turn-end-handoff-line-required) |
| Plan claims, claim lifetimes, work-order files | [`WORK_ORDER_PROTOCOL.md` § *Startup Check*](./WORK_ORDER_PROTOCOL.md#startup-check-incomplete-plan--work-notice), [`AGENTS.md` §8](../../AGENTS.md#8-turn-end-handoff-line-required), [`PLAN_LIFECYCLE.md`](./PLAN_LIFECYCLE.md) |
| Live branches, Pages plumbing, blocked checks | [`AGENTS.md` §8](../../AGENTS.md#8-turn-end-handoff-line-required), [`LIVE_HOSTING_AND_TOPOLOGY.md` § *Live hosting is off-limits*](./LIVE_HOSTING_AND_TOPOLOGY.md#live-hosting-is-off-limits-unless-the-request-says-otherwise-owner-decision) |
| Generated files, ids and merges | [`AGENT_RULES_GENERATED_FILES.md`](../AGENT_RULES_GENERATED_FILES.md) |
| Full-sweep procedure | [`FULL_SWEEP_RUNBOOK.md`](./FULL_SWEEP_RUNBOOK.md), mirror [`FULL_SWEEP_SKILL.md`](../FULL_SWEEP_SKILL.md) |
| Receipts report (non-blocking) | [`RECEIPTS_SKILL.md`](../RECEIPTS_SKILL.md) (trigger in `AGENTS.md` "Receipts") |
| Writing a new module: how its code leaves the build when hidden | `src/app/moduleHiderIds.ts` header (route, payload, stub or `MODULE_SHARED_CODE` — `verify:module-hidability` fails an id with none) |
| UI work: look at the changed screen before landing | [`AGENTS.md` §5.3](../../AGENTS.md#53-strict-typescript-verification-and-drift-invariants) |
| Every gate | `npm run verify`; `.github/workflows/ci.yml` |

## 5. Budgets — keep them by moving detail, not by dropping rules

`AGENTS.md` is auto-loaded on every task and is gated at 24,000 B (decimal, raw UTF-8): Antigravity
truncates an auto-loaded rule file there, and Freebuff cuts at 32 KiB, so a rule past the cap is read
by nobody. The full-sweep routine, the AI Studio fast-boot facts, the receipts spec and the late-biting
detail now live in [`FULL_SWEEP_RUNBOOK.md`](./FULL_SWEEP_RUNBOOK.md),
[`AI_STUDIO_FAST_BOOT.md`](./AI_STUDIO_FAST_BOOT.md), [`RECEIPTS_SKILL.md`](../RECEIPTS_SKILL.md) and
[`RULE_DETAILS.md`](./RULE_DETAILS.md) behind one-line pointers. The pattern that keeps the budget
honest: a rule that must bite in the first few tool calls stays in the always-loaded file as one line;
its justification, tables and edge cases go to a page under `docs/` with a pointer.
`docs/AGENT_RULES_GENERATED_FILES.md`, [`PLAN_LIFECYCLE.md`](./PLAN_LIFECYCLE.md) and
[`LIVE_HOSTING_AND_TOPOLOGY.md`](./LIVE_HOSTING_AND_TOPOLOGY.md) all exist that way.
