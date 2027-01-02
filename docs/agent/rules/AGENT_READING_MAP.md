SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Agent reading map

## PART 1 — FOR HUMANS

Read this first if you are about to change code in this repository. It names the pages to open only
when you need them, the pages you can skip, and where each rule lives.

## PART 2 — FOR AI / DEVELOPERS

**Last-Edited:** 2027-01-02

The runner loads `AGENTS.md` on its own. At startup, read `prompts/master_system_prompt.md`,
`docs/user-terms/USER_TERMS.md` and `docs/user-terms/HOUSEKEEPING.md` in full, once each, and open
`docs/agent/rules/GUARDRAILS.md` now; read `docs/user-terms/LANDING.md` before queuing and
`docs/agent/platforms/freebuff.md` §5 before saving. Run `npm run rules:load` once per session: it
hashes the five startup rule files and writes a receipt; `npm run rules:load -- --landing` does the
same for `docs/user-terms/LANDING.md`. Do not open a file again once read.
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
larger than every source file in the project:

| File | Bytes | Ask it this way instead |
| --- | --- | --- |
| `EXTRACTION_INVENTORY.md` | 144,449 | grep the file path you care about |
| `MODULES.md` | 186,470 | `npm run list:modules` |
| `KNOWLEDGE_BASE.md` | 1,366 | `rg` it for one answer — never read the whole render; the prose lives in `docs/knowledge/01-system-overview.md` onward |
| `docs/decisions/decisions.json` | 148,304 | grep the decision id you need; `docs/decisions/INDEX.md` lists the ids — measure it, never open the whole file |
| `HUMAN_QUEUE.md` | 125,214 | `npm run owner:queue` |
| `docs/agent/team/wire/chats.md` | 1,099,546 | read the newest lines only (`head -n 40 docs/agent/team/wire/chats.md`, newest first), never the whole file |
| `docs/agent/team/wire/bea.md` | 59,959 | read the newest lines only (`head -n 40 docs/agent/team/wire/bea.md`, newest first), never the whole author file |
| `docs/agent/team/wire/bo.md` | 460,571 | read the newest lines only (`head -n 40 docs/agent/team/wire/bo.md`, newest first), never the whole author file |
| `docs/agent/team/wire/casey.md` | 59,196 | read the newest lines only (`head -n 40 docs/agent/team/wire/casey.md`, newest first), never the whole author file |
| `docs/agent/team/wire/dana.md` | 297,150 | read the newest lines only (`head -n 40 docs/agent/team/wire/dana.md`, newest first), never the whole author file |
| `docs/agent/team/wire/frank.md` | 932 | read the newest lines only (`head -n 40 docs/agent/team/wire/frank.md`, newest first), never the whole author file |
| `docs/agent/team/wire/jamie.md` | 710 | read the newest lines only (`head -n 40 docs/agent/team/wire/jamie.md`, newest first), never the whole author file |
| `docs/agent/team/wire/nora.md` | 10,768 | read the newest lines only (`head -n 40 docs/agent/team/wire/nora.md`, newest first), never the whole author file |
| `docs/agent/team/wire/terry.md` | 710 | read the newest lines only (`head -n 40 docs/agent/team/wire/terry.md`, newest first), never the whole author file |
| `docs/agent/rules/COVERAGE.md` | 178,871 | `rg` it for one test or area — never read the whole page |
| `docs/agent/rules/SWEEP_RULED_OUT_AND_PHASES.md` | 94,635 | `rg` it for the finding or surface you care about |
| `docs/agent/rules/PLATFORM_RULES_FINDINGS.md` | 30,361 | `rg` it for one platform or finding |
| `src/components/README.md` | 131,788 | `rg` it for the component name |
| `src/domain/README.md` | 53,945 | `rg` it for the module name |
| `scripts/README.md` | 53,370 | `rg` it for the script or npm name |
| `scripts/SCRIPT_GATE_MAP.md` | 37,371 | `rg` it for the gate name |
| `src/app/adminDocs/team/LANDED.md` | 203,362 | `rg` it for the landing or topic you need |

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
| Writing a new module: how its code leaves the build when hidden | `src/app/moduleSharedCode.ts` header (route stub, payload, build stub or `MODULE_SHARED_CODE` — `verify:module-hidability` fails an id with none); id tables live in `src/app/moduleHiderIds.ts` |
| Team folder: what each team page is for | [`docs/agent/team/README.md`](../team/README.md) |
| Ask line: questions and answers, one file per author | [`docs/agent/team/ASK.md`](../team/ASK.md), folder `docs/agent/team/ask/`, `npm run ask:append` — no automated check today |
| Decisions already settled, with their reasons | [`docs/decisions/decisions.json`](../../decisions/decisions.json), `npm run verify:decisions` |
| Files a chat holds before opening a gate, chunk budget, merge train or plan | [`docs/agent/team/HANDS_OFF.md`](../team/HANDS_OFF.md) |
| Every gate | `npm run verify`; `.github/workflows/ci.yml` |
