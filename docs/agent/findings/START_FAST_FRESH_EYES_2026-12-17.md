SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Start-fast fresh-eyes read — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This is a read-only check of [`docs/agent/rules/START_FAST.md`](../rules/START_FAST.md) on fresh
`origin/main` `7de6bfb3f`. All 82 lines (69 non-blank) were read word for word and each path,
command and rule was checked against the tree. The page was not edited; no code or copy changed.

**Result: 4 breaks in the page.**

**Follow-up (2026-12-17):** all four breaks are fixed in `22d7b39c5`; the read above is kept as written.

| Line | What the page says | What the tree shows | Fix in one sentence |
| --- | --- | --- | --- |
| 51 | "Land with `npm run land`, one branch at a time." | `docs/agent/rules/LANDING.md` Part 2 (line 87) says a cloud chat shell has no GitHub credentials, so `npm run land` cannot push its branch and the train never sees it; the chat pushes the `queue-*` branch through the connected GitHub push and checks `origin/main` by hand. `START_AS_A_NEW_ASSISTANT.md` line 137 now carries that cloud-chat path. | Add the cloud-chat push path or point to `LANDING.md` Part 2. |
| 53, 76 | "your wire entry and `LANDED.md` line" and "`LANDED.md` is big: grep it, do not open it", with no folder. | `LANDED.md` is at `docs/agent/team/LANDED.md`; there is no `LANDED.md` at the repo root. `START_AS_A_NEW_ASSISTANT.md` line 138 gives the full path. | Write `docs/agent/team/LANDED.md` in both lines. |
| 60-61 | "A plan claim is three commands (`npm run plans:claim -- claim` / touch / `release`)." | Bare `npm run plans:claim -- claim` exits 1 with `[plans:claim] claim needs --plan <plan-name>, e.g. workorder-<topic>`; `touch` and `release` take the same form (`docs/agent/rules/PLAN_LIFECYCLE.md` gives `npm run plans:claim -- claim\|touch\|release --plan workorder-<topic> --mine <label>`). | Show the full form with `--plan` and `--mine`, or point to `PLAN_LIFECYCLE.md`. |
| 63-64 | "Wire and ask: append with `npm run wire:append` / `npm run ask:append` in your own file." | Bare `npm run wire:append` and `npm run ask:append` both exit 1 with usage lines; `wire:append` needs `--author <author> [--chat "<label>"] "what I did" "what I claim" "what waits on whom"`, and `ask:append` needs `--author <author> --question "…"` (answer form in `docs/agent/team/ASK.md`). | Show the full forms, or point to `WIRE_HOWTO.md` and `ASK.md`. |

**Fix status (2026-12-17, commit `22d7b39c5`).**

- **Line 51 — fixed in `22d7b39c5`:** the rule now names the cloud-chat route: push the `queue-*` branch through the connected GitHub push and the train lands it (`LANDING.md` Part 2).
- **Lines 53 and 76 — fixed in `22d7b39c5`:** both lines now use `docs/agent/team/LANDED.md`.
- **Lines 60-61 — fixed in `22d7b39c5`:** the plan-claim line now gives the full `claim|touch|release --plan workorder-<topic> --mine <label>` form.
- **Lines 63-64 — fixed in `22d7b39c5`:** the wire and ask line now gives the full argument forms and points to `ASK.md` for the answer form.

### What matched

- Every other named path exists: `docs/agent/MEMORY_JOGGER.md`, `docs/agent/team/wake/`,
  `docs/agent/rules/START_AS_A_NEW_ASSISTANT.md`, `docs/agent/rules/START_HERE.md`,
  `docs/agent/rules/AGENT_READING_MAP.md`, `docs/agent/team/MISC_BRIDGE.md`,
  `docs/agent/rules/ASSISTANT_ROUND.md`, `docs/agent/team/README.md`, `OWNERSHIP.md`,
  `STATE_OF_PLAY.md`, `docs/agent/team/DECISIONS.md`, `docs/agent/team/RULINGS_2026-12-13.md`,
  `WIRE_HOWTO.md`, `CHANNEL.md`, `ARCHITECTURE.md`, `docs/ARCHITECTURE_GUIDE.md`, `MODULES.md`,
  `docs/agent/findings/MEMORY_MAP.md`, `docs/agent/memory-map/`, `docs/agent/rules/RECAP.md`,
  `docs/agent/team/RECAP_TEMPLATE.md`, `docs/decisions/decisions.json` and
  `docs/archive/agent/LESSONS_BUFFY_B_2026-12-13.md`.
- `npm run rules:load` passed and wrote its receipt; its fallback `npx tsx scripts/agent-rules.ts
  --load` is the same command. `npm run start:here -- --no-gates` exited 0 and printed the checkout
  state. `npm run land -- --dry-run` exited 0 and would push `7de6bfb` to a `queue-*` branch.
- The team facts match `docs/agent/team/README.md`, `OWNERSHIP.md`, `WIRE_HOWTO.md` and
  `START_AS_A_NEW_ASSISTANT.md`: Kim owns the undoable calls; Bea has final authority for taste-call
  disagreements after the three-step order, not for most code calls; Casey, Terry, Jamie and Frank
  work the queue; Bo is Buffy B; the six person signers are `bea`, `bo`, `terry`, `jamie`, `frank`
  and `casey`; pushback has the 2026-12-14 second-round exception.
- The reply shapes match `ASSISTANT_ROUND.md` and `AGENT_READING_MAP.md`: `AR:` gives `ALIGNED`, the
  order name and `complete`; `WO:` gives the content report the brief asks for; any other brief keeps
  the full owner block.
- The `failed-*` cleanup rule matches `.github/workflows/cleanup-failed-branches.yml` and
  `scripts/cleanup-failed-branches.ts`: delete only when `git cherry` shows no `+` line, keep any
  branch with a `+` line, a fetch or ref error, the two protected branches
  (`failed-1797174786868-2df7169` and `failed-1797425408934-022acf1`) or one younger than the
  24-hour grace period; never force-push or rewrite one.
- The remaining rules match the tree: `audit:docs` gates docs pages (both halves and a
  `docs/README.md` row), a number carries its command and base, hidden modules must not cost the
  first paint, the ARBA and Grand Champion numbers stay identity, and a fix is not an owner row
  (`START_AS_A_NEW_ASSISTANT.md` line 130).

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `7de6bfb3f` (`7de6bfb3fda8ac7dfa373996324457cc35268d33`). The rule
pages and code/workflow files read here were unchanged through `55d0b5f6e` when this branch was
prepared. `docs/agent/rules/START_FAST.md` is 82 lines (69 non-blank) and was not edited. Docs
only; no rule-page edit, code or copy change.

**Commands run.**

| Command | Result |
| --- | --- |
| `npm run rules:load` | PASS; receipt written to `/tmp/pf-rules-receipt.4ccd4d6d4a38.json` |
| `npm run start:here -- --no-gates` | exit 0; printed branch, tree, plans, owner rows, gates, coverage and install numbers |
| `npm run land -- --dry-run` | exit 0; would push `7de6bfb` to `refs/heads/queue-1797490256120-7de6bfb` and poll |
| `npm run plans:claim -- claim` | exit 1: `[plans:claim] claim needs --plan <plan-name>, e.g. workorder-<topic>` |
| `npm run wire:append` | exit 1: usage line with `--author <bea\|bo\|terry\|jamie\|frank\|casey\|chats> [--chat "<label>"] "what I did" "what I claim" "what waits on whom"` |
| `npm run ask:append` | exit 1: usage lines with `--author <bea\|bo\|terry\|jamie\|frank\|casey> --question "your question"` and the answer form |

**Line-by-line coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-2 | SPDX header | match |
| 4-11 | title, `Last-Edited` date, human intro, `START_AS_A_NEW_ASSISTANT.md` link | match |
| 13-18 | app description, `AskKim/A3-5` dev copy, `AskKim/Pedigree` live-adjacent copy, never-touch list | match |
| 20-23 | two duties, private repo `AskKim/pedigree-private` | match |
| 25-32 | `rules:load` and fallback, `MEMORY_JOGGER.md`, wake card, `start:here`, both start pages | match |
| 34-42 | team roles, taste-call authority, closed signer roster, coffee-shop and two-round pushback rule, a fix is not an owner row | match |
| 44-48 | reply shapes for `AR:`, `WO:` and any other brief | match |
| 50-54 | main writer and `npm run land`, `LANDED.md` path, `failed-*` cleanup rule | breaks at 51, 53 and 76 (path continues below); cleanup rule matches |
| 55-59 | number with command and base, never move a ceiling, hidden module and identity numbers | match |
| 60-61 | plan claim commands | break |
| 62 | docs halves, `docs/README.md` row, `audit:docs` | match |
| 63-64 | wire and ask append commands | break |
| 66-82 | remaining paths, team and rulings pages, `ARCHITECTURE.md`, `ARCHITECTURE_GUIDE.md`, `MODULES.md`, `LANDED.md`, `MEMORY_MAP.md`, memory-map folder, recaps, lessons log, closing | break at 76 (`LANDED.md` path); all other paths exist |

**Checks for this findings page.** `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links` and `git diff --check` run on this branch before landing; results
are in the landing report. No rule-page edit, code or copy change.
