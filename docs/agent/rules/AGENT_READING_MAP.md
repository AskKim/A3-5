SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Agent reading map

## PART 1 — FOR HUMANS

Read this first if you are about to change code in this repository. It names the pages to open only
when you need them, the pages you can skip, and where each rule lives.

## PART 2 — FOR AI / DEVELOPERS

**Last-Edited:** 2026-12-24

The runner loads `AGENTS.md` on its own. Read `prompts/master_system_prompt.md`,
`docs/user-terms/USER_TERMS.md` and `docs/user-terms/HOUSEKEEPING.md` in full, once each, then run
`npm run rules:load` once per session: it checks the three and writes a receipt. Do not open any of
these files again.
A Gemini session opens `GEMINI.md` directly. Run `npm run start:here` for the state of this checkout.
Freebuff does not load `FREEBUFF.md` on its own: a Freebuff chat opens it once when it follows the platform-file line in `AGENTS.md` §1, and holds it for the Freebuff delta alone.

## 1. Read these pages only when they apply

1. `docs/user-terms/USER_TERMS.md` — the owner's words for work orders, landing and full sweep.
2. `docs/agent/rules/ASSISTANT_ROUND.md` — reply shape, `AR:` and `WO:` rounds, brief variety.
3. `docs/user-terms/WORK_ORDER_PROTOCOL.md` — `PLANS:` line, plan claims, work-order files.
4. `docs/user-terms/LANDING.md` — the Merge Train, queue branches and landing checks.
5. `docs/user-terms/FULL_SWEEP_RUNBOOK.md` — full-sweep procedure; mirror `docs/FULL_SWEEP_SKILL.md`.
6. `docs/user-terms/HOUSEKEEPING.md` — branch cleanup and `failed-*` branches.

## 2. Skip these, and use the cheap command instead

Do not open a large ledger or render to find one answer — several are renders, and together they are
larger than every source file in the project:

| File | Bytes | Ask it this way instead |
| --- | --- | --- |
| `EXTRACTION_INVENTORY.md` | 86,002 | grep the file path you care about |
| `MODULES.md` | 122,511 | `npm run list:modules` |
| `KNOWLEDGE_BASE.md` | 152,451 | `rg` it for one answer — never read the whole render; the prose lives in `docs/knowledge/01-system-overview.md` onward |
| `docs/decisions/decisions.json` | 146,767 | grep the decision id you need; `docs/decisions/INDEX.md` lists the ids — measure it, never open the whole file |

Also skip unless the task names them: `import/` and `old/` (never imported, never built), `export/`,
`docs/archive/`, `android-wrapper/` on an import-only boot, and `dist/` — read the source, not the
bundle.

## 3. Where each rule actually lives

| Rule | Canonical text |
| --- | --- |
| Three-layer boundaries, engine/feature/domain rules | [`ARCHITECTURE.md`](../../../ARCHITECTURE.md) |
| Browser / WebView / Apple / desktop shells and bridge contracts | [`PLATFORM_SHELLS.md`](./PLATFORM_SHELLS.md) |
| Plan claims, claim lifetimes, work-order files | [`PLAN_LIFECYCLE.md`](./PLAN_LIFECYCLE.md) |
| Live branches, Pages plumbing, blocked checks | [`LIVE_HOSTING_AND_TOPOLOGY.md`](./LIVE_HOSTING_AND_TOPOLOGY.md) |
| Poll read list (lesson 11) | [`POLL_LIST.md`](./POLL_LIST.md), `npm run verify:poll-list` |
| Generated files, ids and merges | [`AGENT_RULES_GENERATED_FILES.md`](../../AGENT_RULES_GENERATED_FILES.md) |
| Receipts report (non-blocking) | [`RECEIPTS_SKILL.md`](../../RECEIPTS_SKILL.md) (trigger in `AGENTS.md` "Receipts") |
| Writing a new module: how its code leaves the build when hidden | `src/app/moduleHiderIds.ts` header (route, payload, stub or `MODULE_SHARED_CODE` — `verify:module-hidability` fails an id with none) |
| Team folder: what each team page is for | [`docs/agent/team/README.md`](../team/README.md) |
| Ask line: questions and answers, one file per author | [`docs/agent/team/ASK.md`](../team/ASK.md), `npm run verify:ask` |
| Decisions already settled, with their reasons | [`docs/decisions/decisions.json`](../../decisions/decisions.json), `npm run verify:decisions` |
| Files a chat holds before opening a gate, chunk budget, merge train or plan | [`docs/agent/team/HANDS_OFF.md`](../team/HANDS_OFF.md) |
| Every gate | `npm run verify`; `.github/workflows/ci.yml` |
