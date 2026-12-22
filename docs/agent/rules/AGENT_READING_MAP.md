SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Agent reading map

## PART 1 — FOR HUMANS

Read this first if you are about to change code in this repository. It gives the short reading order:
the three rule files that bind every assistant, which rule file your platform loads, and which
generated logs to query instead of opening. It also says what you can safely skip.

## PART 2 — FOR AI / DEVELOPERS

**Last-Edited:** 2026-12-22

The cheap route through this repository. Every file in this tree that an assistant is *required* to
read is listed in §1 with its measured cost, and the two required pages outside this tree are named
as unmeasured, so "I did not read everything" stops being a reasonable shortcut. Nothing here
replaces the rules it points at — it says which rule lives where, and what you may skip.

## Reply shape — read the brief's first line

The full rule is [`ASSISTANT_ROUND.md`](./ASSISTANT_ROUND.md); if the two pages ever disagree, that one wins.

- `AR:` brief → `ALIGNED` on line 1, the work order name, `complete`; the rest of the owner block is dropped.
- `WO:` brief → the content report the brief asks for; the owner block is dropped.
- any other brief → the full owner block (`ALIGNED`, `PLANS:`, `EXISTING INCOMPLETE:`, `STATUS:`, `NOW:`, `Need from you:`), except a read-only Q&A round that codes nothing and saves nothing, which answers directly and drops the whole block.
- **Self-check:** if the reply would drop `ALIGNED` from an `AR:` brief, or start with a closing block on a brief without a trigger that is not a read-only Q&A round, it is wrong.
- **Vary briefs:** vary the shape of work each brief asks for — never every brief a findings page — or chats stop reading them. Full rule: [`ASSISTANT_ROUND.md` § *Vary what briefs ask for*](./ASSISTANT_ROUND.md#vary-what-briefs-ask-for).

## 1. Read these three, in this order

1. `AGENTS.md` — canonical rules: layers, token discipline, status lines, landing. Loaded automatically by Codex, Freebuff and Antigravity.
2. `prompts/master_system_prompt.md` — binding on every platform: output protocol, execution and token rules, coding invariants.
3. `GEMINI.md` — the Gemini delta: a pointer to `WORK_ORDER_PROTOCOL.md` plus the Gemini-only notes. Gemini opens this file; every other platform opens the one its platform-file line in `AGENTS.md` §1 names.

Also required are the two guidance pages in `AskKim/buffy`: `agent/work-chat-guidance.md` for how the team briefs and manages the A3-5 work chats, and `agent/chat-with-buffy-guidance.md` for how Bea, Bo and Casey talk with Kim in the Buffy chat. Neither page is in this tree, so its byte cost is not measured here.

Run `npm run rules:load` once per session. It loads all three, prints the reply protocol they require,
and writes the receipt `npm run verify:agent-config` compares against the files — a session that
skipped the load is the one shortcut nothing else can see.

On every poll, read all four per-assistant files in your own `AskKim/buffy` `agent/per-assistant/<your name>/` folder — `memory.md`, `tasks.md`, `scratch.md` and `self.md` — then your own wake file in `AskKim/buffy` `agent/team/wake/<your seat>.md`, one append-only ping file per seat: newest line at the bottom, `date time — who — what`, never rewrite an old line, no work in it. A line there wakes that seat through a GitHub `Repository Content Changed` watcher on that path. The per-chat wake card under [`docs/agent/team/wake/`](../team/wake/README.md) was retired on 2026-12-20; that folder holds no cards. `npm run verify:wake-cards` still gates the retired card shape. Work chats read no jogger, because the jogger is the Buffy team's page.

## 2. Your platform loads one of these; the rest are generated

Every carrier except `AGENTS.md` and the master prompt is written by `npm run regen:agent-config` — edit
`docs/agent/platforms/<name>.md`, never the carrier. The carriers that embed the engine digest also read
`docs/agent/rules/ENGINE_DIGEST.md`; the three delta-only carriers (`GEMINI.md`, `FREEBUFF.md` and
`.cursor/rules/project.mdc`) use only the platform page. The table is generated too, so its byte figures
cannot drift.

<!-- BEGIN:AGENT_SIZES -->
| File | Read by | Bytes |
| --- | --- | --- |
| [`AGENTS.md`](../../../AGENTS.md) | Canonical rules; auto-loaded (cap 24,000 B) | 22,934 |
| [`prompts/master_system_prompt.md`](../../../prompts/master_system_prompt.md) | Binding on every platform | 12,672 |
| [`GEMINI.md`](../../../GEMINI.md) | Generated delta: work-order-protocol pointer and Gemini notes | 3,893 |
| `FREEBUFF.md` | Freebuff (routed by the platform-file line in `AGENTS.md` §1); generated delta only | 8,221 |
| `.cursor/rules/project.mdc` | Cursor; generated delta only | 932 |
| `CLAUDE.md` | Claude Code; generated digest + delta | 2,510 |
| `.github/copilot-instructions.md` | GitHub Copilot; generated digest + delta | 2,745 |
| `.windsurfrules` | Windsurf; generated digest + delta | 2,391 |
| `.clinerules` | Cline; generated digest + delta | 2,304 |
| `.roorules` | Roo Code (older releases); generated digest + delta | 2,429 |
| `.roo/rules/project.md` | Roo Code (current releases; byte-identical twin); generated digest + delta | 2,429 |
| Aider `read:` list | Both rule files together | 26,827 |

The per-request cost of the three-file route (`AGENTS.md` + `GEMINI.md` + `prompts/master_system_prompt.md`) is **39,499 B**; `AGENTS.md` alone must stay under 24,000 B.
<!-- END:AGENT_SIZES -->

Every copy names `AGENTS.md` as its canonical source. When a copy and `AGENTS.md` disagree,
`AGENTS.md` wins and the copy is the bug.

## 3. Skip these, and use the cheap command instead

Do not open a generated ledger to find one answer — they are renders, and together they are larger
than every source file in the project:

| File | Bytes | Ask it this way instead |
| --- | --- | --- |
| `EXTRACTION_INVENTORY.md` | 144,369 | grep the file path you care about |
| `MODULES.md` | 93,069 | `npm run list:modules` |
| `KNOWLEDGE_BASE.md` | 150,364 | `rg` it for one answer — never read the whole render; the prose lives in `docs/knowledge/01-system-overview.md` onward |

Also skip unless the task names them: `import/` and `old/` (never imported, never built), `export/`,
`docs/archive/`, `android-wrapper/` on an import-only boot, and `dist/` — read the source, not the
bundle.

## 4. Where each rule actually lives

| Rule | Canonical text |
| --- | --- |
| Three-layer boundaries, engine/feature/domain rules | `AGENTS.md` §3, `ARCHITECTURE.md` |
| Browser / WebView / Apple / desktop shells and bridge contracts | `AGENTS.md` §4.1, [`PLATFORM_SHELLS.md`](./PLATFORM_SHELLS.md) |
| Token discipline, diff-first edits, ledgers | [`AGENTS.md` §6](../../../AGENTS.md#6-token-sparing-edit-discipline-required) |
| Status line and turn-end line | [`AGENTS.md` §7](../../../AGENTS.md#7-chat-title-status-line-required), [`§8`](../../../AGENTS.md#8-turn-end-handoff-line-required) |
| Plan claims, claim lifetimes, work-order files | [`WORK_ORDER_PROTOCOL.md` § *Startup Check*](./WORK_ORDER_PROTOCOL.md#startup-check-incomplete-plan--work-notice), [`AGENTS.md` §8](../../../AGENTS.md#8-turn-end-handoff-line-required), [`PLAN_LIFECYCLE.md`](./PLAN_LIFECYCLE.md) |
| Live branches, Pages plumbing, blocked checks | [`AGENTS.md` §8](../../../AGENTS.md#8-turn-end-handoff-line-required), [`LIVE_HOSTING_AND_TOPOLOGY.md` § *Live hosting is off-limits*](./LIVE_HOSTING_AND_TOPOLOGY.md#live-hosting-is-off-limits-unless-the-request-says-otherwise-owner-decision) |
| Poll read list (lesson 11) | [`POLL_LIST.md`](./POLL_LIST.md), `npm run verify:poll-list` |
| Generated files, ids and merges | [`AGENT_RULES_GENERATED_FILES.md`](../../AGENT_RULES_GENERATED_FILES.md) |
| Full-sweep procedure | [`FULL_SWEEP_RUNBOOK.md`](./FULL_SWEEP_RUNBOOK.md), mirror [`FULL_SWEEP_SKILL.md`](../../FULL_SWEEP_SKILL.md) |
| Receipts report (non-blocking) | [`RECEIPTS_SKILL.md`](../../RECEIPTS_SKILL.md) (trigger in `AGENTS.md` "Receipts") |
| Writing a new module: how its code leaves the build when hidden | `src/app/moduleHiderIds.ts` header (route, payload, stub or `MODULE_SHARED_CODE` — `verify:module-hidability` fails an id with none) |
| A recap: who writes one, when, and where it is kept | `AskKim/buffy` `agent/RECAP.md`, shape in `AskKim/buffy` `agent/RECAP_TEMPLATE.md` |
| No standing order: what an idle agent does | `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md` — the job shapes with a done-when each; Tier B first, then Tier A, never Tier C without a recorded decision |
| A3-5 work chats: briefs, round forms, replies, keeping chats full | `AskKim/buffy` `agent/work-chat-guidance.md` |
| Talking with Kim in the Buffy chat | `AskKim/buffy` `agent/chat-with-buffy-guidance.md` |
| UI work: look at the changed screen before landing | [`AGENTS.md` §5.3](../../../AGENTS.md#53-strict-typescript-verification-and-drift-invariants) |
| Team folder: what each team page is for | [`docs/agent/team/README.md`](../team/README.md) |
| Ask line: questions and answers, one file per author | [`docs/agent/team/ASK.md`](../team/ASK.md), `npm run verify:ask` |
| Decisions already settled, with their reasons | [`docs/agent/team/DECISIONS.md`](../team/DECISIONS.md) |
| Files a chat holds before opening a gate, chunk budget, merge train or plan | [`docs/agent/team/HANDS_OFF.md`](../team/HANDS_OFF.md) |
| Seat wake files; retired per-chat card | [`docs/agent/team/wake/README.md`](../team/wake/README.md), `AskKim/buffy` `agent/team/wake/<seat>.md`, `npm run verify:wake-cards` |
| Every gate | `npm run verify`; `.github/workflows/ci.yml` |

## 5. Budgets — keep them by moving detail, not by dropping rules

`AGENTS.md` is auto-loaded on every task and is gated at 24,000 B (decimal, raw UTF-8): Antigravity
truncates an auto-loaded rule file there, and Freebuff cuts at 32 KiB, so a rule past the cap is read
by nobody. The full-sweep routine, the AI Studio fast-boot facts, the receipts spec and the late-biting
detail now live in [`FULL_SWEEP_RUNBOOK.md`](./FULL_SWEEP_RUNBOOK.md),
[`AI_STUDIO_FAST_BOOT.md`](./AI_STUDIO_FAST_BOOT.md), [`RECEIPTS_SKILL.md`](../../RECEIPTS_SKILL.md) and
[`RULE_DETAILS.md`](./RULE_DETAILS.md) behind one-line pointers. The pattern that keeps the budget
honest: a rule that must bite in the first few tool calls stays in the always-loaded file as one line;
its justification, tables and edge cases go to a page under `docs/` with a pointer.
`docs/AGENT_RULES_GENERATED_FILES.md`, [`PLAN_LIFECYCLE.md`](./PLAN_LIFECYCLE.md) and
[`LIVE_HOSTING_AND_TOPOLOGY.md`](./LIVE_HOSTING_AND_TOPOLOGY.md) all exist that way.
