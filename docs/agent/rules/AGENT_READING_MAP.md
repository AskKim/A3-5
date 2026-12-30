SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Agent reading map

## PART 1 — FOR HUMANS

Read this first if you are about to change code in this repository. It names the pages to open only
when you need them, the pages you can skip, and where each rule lives. It is a routing page only:
live file sizes are in the knowledge base.

## PART 2 — FOR AI / DEVELOPERS

**Last-Edited:** 2026-12-30

The runner loads `AGENTS.md` on its own. At startup, read `prompts/master_system_prompt.md`,
`docs/user-terms/USER_TERMS.md`, `docs/user-terms/HOUSEKEEPING.md`,
`docs/agent/rules/GUARDRAILS.md` and this map. Run `npm run rules:load` once per session: it hashes
those five files and writes the startup receipt. A chat that never lands does not need
`docs/user-terms/LANDING.md`. Read `docs/user-terms/LANDING.md` and run
`npm run rules:load -- --landing` only before queuing or landing; that writes a separate landing
receipt. Reporting rules live in `docs/agent/platforms/freebuff.md` (rendered into `FREEBUFF.md`).
Do not open a file again once read.
A Gemini session opens `GEMINI.md` directly. Freebuff does not load `FREEBUFF.md` on its own: a Freebuff chat opens it once when it follows the platform-file line in `AGENTS.md` §1, and holds it for the Freebuff delta alone.

## 1. Read these pages only when they apply

1. `docs/user-terms/USER_TERMS.md` — the owner's words for work orders, landing and full sweep.
2. `docs/agent/rules/ASSISTANT_ROUND.md` — reply shape, `AR:` and `WO:` rounds, brief variety.
3. `docs/user-terms/WORK_ORDER_PROTOCOL.md` — `PLANS:` line, plan claims, work-order files.
4. `docs/user-terms/LANDING.md` — the Merge Train, queue branches and landing checks.
5. `docs/user-terms/FULL_SWEEP_RUNBOOK.md` — full-sweep procedure; mirror `docs/FULL_SWEEP_SKILL.md`.
6. `docs/user-terms/HOUSEKEEPING.md` — branch cleanup and `failed-*` branches.

## 2. Skip these, and use the cheap command instead

Do not open a large ledger or render to find one answer — several are renders, and together they are
larger than every source file in the project. Live byte sizes are in the generated large-file table
in `docs/knowledge/07-engineering-system.md` (and in `KNOWLEDGE_BASE.md`).

| File | Ask it this way instead |
| --- | --- |
| `EXTRACTION_INVENTORY.md` | grep the file path you care about |
| `MODULES.md` | `npm run list:modules` |
| `KNOWLEDGE_BASE.md` | `rg` it for one answer — never read the whole render; the prose lives in `docs/knowledge/01-system-overview.md` onward |
| `docs/decisions/decisions.json` | grep the decision id you need; `docs/decisions/INDEX.md` lists the ids — measure it, never open the whole file |
| `HUMAN_QUEUE.md` | `npm run owner:queue` |
| `docs/agent/team/wire/chats.md` | read the newest lines only (`tail -n 40 docs/agent/team/wire/chats.md`), never the whole file |
| `docs/agent/team/wire/bea.md` | read the newest lines only (`tail -n 40 docs/agent/team/wire/bea.md`), never the whole author file |
| `docs/agent/team/wire/bo.md` | read the newest lines only (`tail -n 40 docs/agent/team/wire/bo.md`), never the whole author file |
| `docs/agent/team/wire/casey.md` | read the newest lines only (`tail -n 40 docs/agent/team/wire/casey.md`), never the whole author file |
| `docs/agent/team/wire/dana.md` | read the newest lines only (`tail -n 40 docs/agent/team/wire/dana.md`), never the whole author file |
| `docs/agent/team/wire/frank.md` | read the newest lines only (`tail -n 40 docs/agent/team/wire/frank.md`), never the whole author file |
| `docs/agent/team/wire/jamie.md` | read the newest lines only (`tail -n 40 docs/agent/team/wire/jamie.md`), never the whole author file |
| `docs/agent/team/wire/nora.md` | read the newest lines only (`tail -n 40 docs/agent/team/wire/nora.md`), never the whole author file |
| `docs/agent/team/wire/terry.md` | read the newest lines only (`tail -n 40 docs/agent/team/wire/terry.md`), never the whole author file |
| `docs/agent/rules/COVERAGE.md` | `rg` it for one test or area — never read the whole page |
| `docs/agent/rules/SWEEP_RULED_OUT_AND_PHASES.md` | `rg` it for the finding or surface you care about |
| `docs/agent/rules/PLATFORM_RULES_FINDINGS.md` | `rg` it for one platform or finding |
| `src/components/README.md` | `rg` it for the component name |
| `src/domain/README.md` | `rg` it for the module name |
| `scripts/README.md` | `rg` it for the script or npm name |
| `scripts/SCRIPT_GATE_MAP.md` | `rg` it for the gate name |
| `src/app/adminDocs/team/LANDED.md` | `rg` it for the landing or topic you need |

Also skip unless the task names them: `import/` and `old/` (never imported, never built), `export/`,
`android-wrapper/` on an import-only boot, and `dist/` — read the source, not the bundle.

## 3. Where each rule actually lives

| Rule | Canonical text |
| --- | --- |
| Three-layer boundaries, engine/feature/domain rules | [`ARCHITECTURE.md`](../../../ARCHITECTURE.md) |
| Browser / WebView / Apple / desktop shells and bridge contracts | [`PLATFORM_SHELLS.md`](./PLATFORM_SHELLS.md) |
| Plan claims, claim lifetimes, work-order files | [`WORK_ORDER_PROTOCOL.md`](../../user-terms/WORK_ORDER_PROTOCOL.md) |
| Live branches, Pages plumbing, blocked checks | [`LIVE_HOSTING_AND_TOPOLOGY.md`](./LIVE_HOSTING_AND_TOPOLOGY.md) |
| Poll read list (lesson 11) | [`POLL_LIST.md`](./POLL_LIST.md) — no automated check today |
| Generated files, ids and merges | [`AGENT_RULES_GENERATED_FILES.md`](../../AGENT_RULES_GENERATED_FILES.md) |
| Receipts report (non-blocking) | [`RECEIPTS_SKILL.md`](../../RECEIPTS_SKILL.md) (trigger in `AGENTS.md` "Receipts") |
| Writing a new module: how its code leaves the build when hidden | `src/app/moduleHiderIds.ts` header (route, payload, stub or `MODULE_SHARED_CODE` — `verify:module-hidability` fails an id with none) |
| Team folder: what each team page is for | [`docs/agent/team/README.md`](../team/README.md) |
| Ask line: questions and answers, one file per author | [`docs/agent/team/ASK.md`](../team/ASK.md), `npm run verify:ask-index` |
| Decisions already settled, with their reasons | [`docs/decisions/decisions.json`](../../decisions/decisions.json), `npm run verify:decisions` |
| Files a chat holds before opening a gate, chunk budget, merge train or plan | [`docs/agent/team/HANDS_OFF.md`](../team/HANDS_OFF.md) |
| Plugin packages under `packages/*` and the installed `@askkim/*` packages | each package's `package.json` and README; `npm run verify:plugin-packages` checks the extracted plugin set |
| Every gate | `npm run verify`; `.github/workflows/ci.yml` |
