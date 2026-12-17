SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Agent reading map

## PART 1 — FOR HUMANS

Start with [`START_FAST.md`](./START_FAST.md) — the first five minutes — then read this map before you
change code in this repository. It gives the short reading order: the three rule files that bind every
assistant, which rule file your platform loads, and which generated logs to query instead of opening.
It also says what you can safely skip.

## PART 2 — FOR AI / DEVELOPERS

**Last-Edited:** 2026-12-17

The cheap route through this repository. §1 lists the three binding rule files and the poll first
reads, while the §2 table holds each carrier's measured cost, so "I did not read everything" stops
being a reasonable shortcut. [`START_AS_A_NEW_ASSISTANT.md`](./START_AS_A_NEW_ASSISTANT.md) gives the
full 12-page reading order. Nothing here replaces the rules it points at — it says which rule lives
where, and what you may skip.

## Reply shape — read the brief's first line

- `AR:` brief → `ALIGNED`, the order name, `complete`; no other owner block.
- `WO:` brief → the content report the brief asks for; no owner block.
- any other brief → the full owner block (`ALIGNED`, `PLANS:`, `EXISTING INCOMPLETE:`, `STATUS:`, `NOW:`, `Need from you:`).
- **Self-check:** if the reply would start with `ALIGNED` on a `WO:` brief, or drop it on an `AR:` brief, it is wrong.
- **Vary briefs:** vary the shape of work each brief asks for — never every brief a findings page — or chats stop reading them. Full rule: [`ASSISTANT_ROUND.md` § *Vary what briefs ask for*](./ASSISTANT_ROUND.md#vary-what-briefs-ask-for).

## 1. Read these three, in this order

1. `AGENTS.md` — canonical rules: layers, token discipline, status lines, landing. Loaded automatically by Codex, Freebuff and Antigravity.
2. `GEMINI.md` — the Gemini delta: a pointer to `WORK_ORDER_PROTOCOL.md` plus the Gemini-only notes. A Freebuff session adds `FREEBUFF.md`, which `AGENTS.md` §1 points to.
3. `prompts/master_system_prompt.md` — binding on every platform: output protocol, execution and token rules, coding invariants.

Run `npm run rules:load` once per session. It loads all three, prints the reply protocol they require,
and writes the receipt `npm run verify:agent-config` compares against the files — a session that
skipped the load is the one shortcut nothing else can see.

On every poll, read [`MEMORY_JOGGER.md`](../MEMORY_JOGGER.md) first, then your own wake card under
[`team/wake/`](../team/wake/README.md): one file per chat named by its chat label, holding exactly
three single-line fields — wire mark, next step, proof line. `npm run verify:wake-cards` gates it.
Also read the wire ([`wire/INDEX.md`](../team/wire/INDEX.md) and your own author file), the ask index
([`ask/INDEX.md`](../team/ask/INDEX.md)), [`STATE_OF_PLAY.md`](../team/STATE_OF_PLAY.md) and the
newest `RULINGS_*.md` page. For the rest of the poll reads and the reading order, see
[`START_FAST.md`](./START_FAST.md) and [`START_AS_A_NEW_ASSISTANT.md`](./START_AS_A_NEW_ASSISTANT.md).

## 2. Your platform loads one of these; the rest are generated

Every carrier except `AGENTS.md`, the master prompt and the Aider `read:` list is written by
`npm run regen:agent-config` from `docs/agent/rules/ENGINE_DIGEST.md` and
`docs/agent/platforms/<name>.md` — edit those, never the carrier. `.aider.conf.yml` is maintained
separately, not generated, and `npm run verify:agent-config` checks that its `read:` list names
`AGENTS.md` and `GEMINI.md`. The table is generated too, so its byte figures cannot drift.

<!-- BEGIN:AGENT_SIZES -->
| File | Read by | Bytes |
| --- | --- | --- |
| [`AGENTS.md`](../../../AGENTS.md) | Canonical rules; auto-loaded (cap 24,000 B) | 22,987 |
| [`prompts/master_system_prompt.md`](../../../prompts/master_system_prompt.md) | Binding on every platform | 13,664 |
| [`GEMINI.md`](../../../GEMINI.md) | Generated delta: work-order-protocol pointer and Gemini notes | 3,893 |
| `FREEBUFF.md` | Freebuff (reached from the pointer in `AGENTS.md` §1, not auto-loaded); generated delta only | 8,115 |
| `.cursor/rules/project.mdc` | Cursor; generated delta only | 932 |
| `CLAUDE.md` | Claude Code; generated digest + delta | 3,007 |
| `.github/copilot-instructions.md` | GitHub Copilot; generated digest + delta | 3,242 |
| `.windsurfrules` | Windsurf; generated digest + delta | 2,888 |
| `.clinerules` | Cline; generated digest + delta | 2,801 |
| `.roorules` | Roo Code (older releases); generated digest + delta | 2,926 |
| `.roo/rules/project.md` | Roo Code (current releases; byte-identical twin); generated digest + delta | 2,926 |
| Aider `read:` list | Both rule files together | 26,880 |

The per-request cost of the three-file route (`AGENTS.md` + `GEMINI.md` + `prompts/master_system_prompt.md`) is **40,544 B**; `AGENTS.md` alone must stay under 24,000 B.
<!-- END:AGENT_SIZES -->

The Aider `read:` list row is those two rule files, `AGENTS.md` + `GEMINI.md`, not the master prompt.

Every copy names `AGENTS.md` as its canonical source. When a copy and `AGENTS.md` disagree,
`AGENTS.md` wins and the copy is the bug.

## 3. Skip these, and use the cheap command instead

Do not open a generated ledger to find one answer — they are renders, and together they are larger
than every source file in the project:

| File | Bytes | Ask it this way instead |
| --- | --- | --- |
| `EXTRACTION_INVENTORY.md` | 131,848 | grep the file path you care about |
| `MODULES.md` | 86,072 | `npm run list:modules` |
| `KNOWLEDGE_BASE.md` | 149,245 | `rg` it for one answer — never read the whole render; the prose lives in `docs/knowledge/01-system-overview.md` onward |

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
| Generated files, ids and merges | [`AGENT_RULES_GENERATED_FILES.md`](../../AGENT_RULES_GENERATED_FILES.md) |
| Housekeeping during and after work; "Good Housekeeping" final pass | [`HOUSEKEEPING.md`](./HOUSEKEEPING.md) |
| Full-sweep procedure | [`FULL_SWEEP_RUNBOOK.md`](./FULL_SWEEP_RUNBOOK.md), mirror [`FULL_SWEEP_SKILL.md`](../../FULL_SWEEP_SKILL.md) |
| Receipts report (non-blocking) | [`RECEIPTS_SKILL.md`](../../RECEIPTS_SKILL.md) (trigger in `AGENTS.md` "Receipts") |
| Writing a new module: how its code leaves the build when hidden | `src/app/moduleHiderIds.ts` header (route's screen stub, `MODULE_BUILD_PAYLOADS`, `MODULE_BUILD_STUBS`), `src/app/moduleSharedCode.ts` header (`MODULE_SHARED_CODE`), and `MODULE_MOUNTED_PANELS` — `verify:module-hidability` fails an id with none of these ways out |
| A recap: who writes one, when, and where it is kept | [`RECAP.md`](./RECAP.md), shape in [`team/RECAP_TEMPLATE.md`](../team/RECAP_TEMPLATE.md) |
| No standing order: what an idle agent does | [`IDLE_WORK.md`](../state/IDLE_WORK.md) — Kim's seventy jobs with a done-when each; Tier B first, then Tier A, never Tier C without a recorded decision |
| UI work: look at the changed screen before landing | [`AGENTS.md` §5.3](../../../AGENTS.md#53-strict-typescript-verification-and-drift-invariants) |
| Per-chat poll state: wire mark, next step, proof line | [`docs/agent/team/wake/README.md`](../team/wake/README.md), `npm run verify:wake-cards` |
| Every gate | `npm run verify`; `.github/workflows/ci.yml` |

## 5. Budgets — keep them by moving detail, not by dropping rules

`AGENTS.md` is auto-loaded by the platforms that read it natively (Codex, Freebuff, Antigravity and
others); the rest read generated primers. It is gated at 24,000 B (decimal, raw UTF-8): Antigravity
truncates an auto-loaded rule file there, and Freebuff cuts at 32 KiB, so on those platforms a rule
past the cap is read by nobody. The full-sweep routine, the AI Studio fast-boot facts, the receipts spec and the late-biting
detail now live in [`FULL_SWEEP_RUNBOOK.md`](./FULL_SWEEP_RUNBOOK.md),
[`AI_STUDIO_FAST_BOOT.md`](./AI_STUDIO_FAST_BOOT.md), [`RECEIPTS_SKILL.md`](../../RECEIPTS_SKILL.md) and
[`RULE_DETAILS.md`](./RULE_DETAILS.md) behind one-line pointers. The pattern that keeps the budget
honest: a rule that must bite in the first few tool calls stays in the always-loaded file as one line;
its justification, tables and edge cases go to a page under `docs/` with a pointer.
`docs/AGENT_RULES_GENERATED_FILES.md`, [`PLAN_LIFECYCLE.md`](./PLAN_LIFECYCLE.md) and
[`LIVE_HOSTING_AND_TOPOLOGY.md`](./LIVE_HOSTING_AND_TOPOLOGY.md) all exist that way.
