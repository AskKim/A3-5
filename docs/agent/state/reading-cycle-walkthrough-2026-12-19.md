SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Reading cycle walkthrough — 2026-12-19

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

I walked `docs/agent/rules/READING_CYCLE.md` as a brand-new assistant, in order from Day 1 morning
through Day 4 afternoon, on fresh `origin/main` `766fc1625` in `AskKim/A3-5` and `AskKim/buffy`
`main` `eead510`. I read every page each group names at its current path, checked its pointers,
checked it against the other pages in the cycle, and checked the on-demand list and the awareness
check. I changed no page in the cycle and fixed nothing.

Seven of the eight groups have at least one finding; Day 4 morning is clean. The on-demand list and
the awareness check are true. Main is red (`Test, Typecheck & Build` and `build` failed on
`766fc1625`), so this page is left on its branch and was not queued to the Merge Train.

## PART 2 — FOR AI / DEVELOPERS

**Base:** fresh `origin/main` `766fc1625` (A3-5) and `AskKim/buffy` `main` `eead510`.
**Scope:** report only; no cycle page, prompt, gate, budget, ceiling, `release.yml`, app code or
`AskKim/Pedigree` file changed.

| Group | Result |
| --- | --- |
| Day 1 morning — the core | **FINDINGS.** `AskKim/buffy` `agent/START_FAST.md`: "Team folder, who decides what: `AskKim/A3-5` `docs/agent/team/README.md`, `OWNERSHIP.md`, `STATE_OF_PLAY.md`" and "Rulings with reasons: `AskKim/A3-5` `docs/agent/team/DECISIONS.md`, `AskKim/A3-5` `docs/agent/team/RULINGS_*.md`" — `OWNERSHIP.md`, `STATE_OF_PLAY.md` and `RULINGS_*.md` are not in A3-5 `docs/agent/team/`; Batch 4 moved them to `AskKim/buffy` `agent/team/`. `AskKim/buffy` `agent/START_AS_A_NEW_ASSISTANT.md`: "the newest `AskKim/A3-5` `docs/agent/team/RULINGS_*.md` page" — same moved page, wrong repo. `AskKim/buffy` `agent/WORKING_TOGETHER.md`: "At the start of each poll read the memory jogger, your wake card, the wire index and your own wire file, the ask index, the state-of-play page, and the newest rulings page." — omits the four per-assistant files that `MEMORY_JOGGER.md` and `START_AS_A_NEW_ASSISTANT.md` require after the jogger and before the wake card; `START_FAST.md` "Read `AskKim/A3-5` `docs/agent/MEMORY_JOGGER.md`, then your wake card" has the same omission. |
| Day 1 afternoon — how a brief and a reply work | **FINDINGS.** `docs/agent/rules/AGENT_READING_MAP.md`: "On every poll, read [`MEMORY_JOGGER.md`](../MEMORY_JOGGER.md) first, then your own wake card under [`team/wake/`](../team/wake/README.md)" — omits the four per-assistant files (`memory.md`, `tasks.md`, `scratch.md`, `self.md`) that `MEMORY_JOGGER.md` and `START_AS_A_NEW_ASSISTANT.md` put between the jogger and the wake card. `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`: "on `docs/agent/findings/NETWORK_GAIN_LOSS_2026-12-17.md` or the page that replaces it" — that findings page does not exist in A3-5 (or in `AskKim/buffy`). |
| Day 2 morning — changes and landing | **FINDINGS.** `AskKim/buffy` `agent/RECAP.md`: "the recap's Agent churn items and its \"What to clarify, or guide better\" items are also written to two shared ledgers" — contradicts the linked `AskKim/buffy` `agent/RECAP_TEMPLATE.md`: "Two things do not go in a Recap. Agent churn ... Needs clarity ... write each item into its file, not into the Recap." `RECAP_TEMPLATE.md`: "The channel page (`docs/agent/team/CHANNEL.md`)" — `CHANNEL.md` is in `AskKim/buffy` `agent/team/CHANNEL.md`, not A3-5 `docs/agent/team/`. |
| Day 2 afternoon — who decides and where we stand | **FINDINGS.** `docs/agent/team/DECISIONS.md`: "Rules, findings, decisions, state pages, the wire and ask files, the memory jogger and the start page stay in `AskKim/A3-5` where checks and polls look." — the start pages (`START_FAST.md`, `START_AS_A_NEW_ASSISTANT.md`) moved to `AskKim/buffy` in Batch 4. `AskKim/buffy` `agent/team/RULINGS_2026-12-13.md`: "Five is the floor for every device in the app, so anyone's drawing can never be below five; the earlier four for super-weak devices is superseded." — contradicts `DECISIONS.md` 2026-12-13: "Three is the screen floor for every device in the app ... the earlier five floor and the four for super-weak devices before it are superseded by three." `RULINGS_2026-12-13.md`: "Legs gets its own module, created if it does not exist, and that module is hidden with the module hider" and "The herd control that opens legs inline becomes `leg-entry`, a stub module that owns the button and is hidden today." — contradicts `MODULE_FIELD_HOMES.md` ("Legs stays a field on the animal ... It is not a module of its own"; the E-Legs control is owned by `e-legs`) and `MODULES_AND_OVERLAPS.md` ("`evans-importer` and `leg-entry` are retired ... the Herd E-Legs button is owned by `e-legs`"). |
| Day 3 morning — proof and measuring | **FINDINGS.** `docs/agent/rules/MEASURING.md`: "It runs in CI after `npm run build` on the keeper build, which hides 32 modules at rest" — `MODULE_STATUS` in `src/app/moduleHiderIds.ts` has 27 hidden ids today (`herdboss`, `pedigree-cards`, `cage-cards`, `binder-export`, `report-dto`, `ocr-parser`, `p2p-sync`, `cloud-sync`, `documentation`, `growth`, `feed`, `economics`, `crm`, `reports`, `journal`, `judge`, `genetics`, `shows`, `e-legs`, `calendar`, `healthReference`, `binder`, `qr-codes`, `youth-4h-books`, `youth-ffa-books`, `wool`, `cages`). `AskKim/buffy` `agent/MEMORY_AND_JUDGEMENT.md`: "Working memory — the per-assistant `memory.md` and `tasks.md` in `AskKim/buffy`, recovery logs, the chat box and staging notes — is allowed and is not the record." — omits `scratch.md` and `self.md`, the other two per-assistant working files that `MEMORY_JOGGER.md` and `START_AS_A_NEW_ASSISTANT.md` require on every poll. |
| Day 3 afternoon — the team channels and bridges | **FINDING.** `AskKim/buffy` `agent/work-chat-guidance.md`: "Rule page: `docs/agent/rules/ASSISTANT_ROUND.md` in A3-5; its Q&A line is being repaired to match." — `ASSISTANT_ROUND.md` already carries the matching Q&A line ("a round that codes nothing and saves nothing is a Q&A round"), so "is being repaired" is stale. |
| Day 4 morning — the job rules | **PASS.** All seven pages exist at their named paths, their pointers land, and no contradiction with another cycle page was found. |
| Day 4 afternoon — the role and the lessons | **FINDINGS.** `docs/archive/agent/LESSONS_BUFFY_B_2026-12-13.md` lesson 11: "`docs/agent/team/STATE_OF_PLAY.md`, and the newest `docs/agent/team/RULINGS_*.md` page" — both moved to `AskKim/buffy` `agent/team/` in Batch 4; the A3-5 paths do not exist. `docs/agent/rules/MODULE_FIELD_HOMES.md`: "Legs stays a field on the animal ... It is not a module of its own." — contradicts its own table row "Leg entry, leg certificates | `ELegsScreen`, route `e-legs` | `e-legs` (hidden) | unchanged | owned by `e-legs`" and `RULINGS_2026-12-13.md` ("Legs gets its own module"). |
| On-demand list | **PASS.** All 22 A3-5 paths named in the on-demand list exist; `npm run verify:reading-cycle` reports PASS for all 51 A3-5 paths named by the cycle. All 17 `AskKim/buffy` paths named by the cycle exist in `AskKim/buffy` `main` `eead510`. |
| Awareness check | **PASS.** `docs/agent/README.md` and `docs/README.md` both carry state and findings rows; `AskKim/buffy` `agent/team/STATE_OF_PLAY.md` and the newest (only) `AskKim/buffy` `agent/team/RULINGS_2026-12-13.md` exist; both are pointed at from `MEMORY_JOGGER.md`. |

### Checks and landing

- `npm run verify:reading-cycle` — PASS (51 A3-5 paths; 17 buffy paths skipped as external).
- `npm run verify:agent-doc-links` — PASS.
- `npm run audit:docs -- --check` — PASS (0 findings).
- `npm run check:doc-index -- --dry-run` — exit 0, reports pre-existing missing rows for other pages; no finding against this page or its rows.
- `npm run check:doc-claims` — exit 1 with 36 pre-existing path claims in other pages; none in this page or the cycle pages.
- Main `766fc1625` is red (`Test, Typecheck & Build` and `build` failed), so the commit is left on branch `freebuff/8dd42d2a26ddaf95a69dd87a` and not queued to the Merge Train.
