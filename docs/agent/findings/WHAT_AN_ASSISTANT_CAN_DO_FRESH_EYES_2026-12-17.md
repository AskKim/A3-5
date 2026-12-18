SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# What an assistant can do fresh-eyes read — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This is a read-only check of [`docs/agent/rules/WHAT_AN_ASSISTANT_CAN_DO.md`](../rules/WHAT_AN_ASSISTANT_CAN_DO.md)
on fresh `origin/main` `d02029ba6` (`d02029ba61b72bdc5a458f2a4c3d3aaa2fcf13b1`). All 43 lines (35
non-blank) were read word for word. Every named path, command, link, quote, count and claim was checked
against the tree and the pages it points to or overlaps: `LANDING.md`, `BROWSER_EVIDENCE.md`,
`OFF_HOURS.md` (now `AskKim/buffy` `agent/TOKEN_FREE_WORK.md`), `docs/agent/platforms/`, `FREEBUFF.md`, `PLATFORM_RULES_FINDINGS.md`,
`AGENT_READING_MAP.md`, the landing workflow and scripts, the Merge Train, and the connected GitHub
and preview tools. The source page was not edited; docs only. No code or copy changed.

**Result: 3 breaks.**

| Lines | What the page says | What the tree shows | Proposed wording |
| --- | --- | --- | --- |
| 17-19 | "The GitHub app pushes commits to the branch this chat owns. That is a branch, not `main`: the Merge Train moves a branch onto `main`, and that is a landing with its own command." | `cloud_git` pushes the branch named on the call; the chat's own branch is `freebuff/<chat id>` (`docs/agent/rules/PLAN_LIFECYCLE.md:55-57`), and the Merge Train moves only `queue-*` branches: `.github/workflows/land-queue.yml:28,32-33,42` triggers on `queue-*` and `scripts/merge-train.ts:403,413` lists and filters `queue-*`; `scripts/land.ts:17` pushes `refs/heads/queue-<unix_ms>-<shortsha>`. Pushing the chat's branch does not make the Merge Train land it. | "The connected GitHub app pushes commits to a branch. To land, push a `queue-<unix_ms>-<shortsha>` branch: the Merge Train merges only `queue-*` branches onto `main`, and that is a landing with its own command." |
| 32-34 | "Commit with plain `git`, then push the chat's branch. `main` refuses a direct push; `npm run land` is the only door, and its rules are in [`LANDING.md`](../rules/LANDING.md)." | `LANDING.md:87-93` says the ruleset `Main` blocks direct pushes so the only writer of `main` is `askkim-merge-train[bot]`, and in a cloud chat the shell has no GitHub credentials, so `npm run land` cannot push its branch and the train never sees it: push the branch with the connected GitHub tools (`cloud_git push` to `refs/heads/queue-<unix_ms>-<shortsha>`) and check `origin/main` by hand. `docs/agent/platforms/freebuff.md` §5 (`FREEBUFF.md:68`) says a bare `git push` from the shell has no credentials. Observed here: `GIT_TERMINAL_PROMPT=0 git push --dry-run origin HEAD:refs/heads/queue-probe-readonly` fails with `fatal: could not read Username for 'https://github.com': terminal prompts disabled`, and `npm run land -- --dry-run` only prints a plan that would push to a `queue-*` branch. `npm run land` is the local landing script where the shell holds push credentials; in a cloud chat the connected GitHub push of a `queue-*` branch is the door. The link itself resolves. | "Commit with plain `git`, then push a `queue-*` branch: `cloud_git push` to `refs/heads/queue-<unix_ms>-<shortsha>` in a cloud chat, or `npm run land` where the shell has push credentials. `main` refuses a direct push and the Merge Train is its only writer; its rules are in [`LANDING.md`](../rules/LANDING.md)." |
| 39-40 | "Runner deltas: the tool names above are Freebuff's; each runner's own page is under [`docs/agent/platforms/`](../platforms/)." | The folder has 8 pages: `claude`, `cline`, `copilot`, `cursor`, `freebuff`, `gemini`, `roo` and `windsurf`, generated from `AGENT_PRIMERS` (`scripts/regen-agent-config.ts:180-197`; index at `docs/agent/README.md:252-263`). Codex CLI, Devin CLI and Aider are also listed platforms with no page there (`PLATFORM_RULES_FINDINGS.md:67,70,171,175,180`; `AGENT_READING_MAP.md:30,62`; `.aider.conf.yml` is checked separately by `verify-agent-config.ts`, not rendered from a platform page). Also, only `docs/agent/platforms/freebuff.md` §5 names `cloud_git` and the cloud-browser recipe; the other seven pages hold rule-loading deltas (for example `claude.md` says Claude Code reads `CLAUDE.md` only), not tool names or preview steps. The directory link resolves. | "Runner deltas: the tool names above are Freebuff's; the platform delta pages are under [`docs/agent/platforms/`](../platforms/), and Codex CLI, Devin CLI and Aider read the root rule files directly and have no page there." |

### What matched

- Header and shape: the SPDX header, title, two halves and `**Last-Edited Timestamp:** 2026-12-14` match
  the docs contract. The file is 43 lines (35 non-blank), last changed in `9c19cb57f` on
  2026-12-14 20:50:53 UTC (14:50 CST), which is the Central date the page names. It carries no named
  commits and no quotes or counts beyond "three things" and the two parts.
- Three things (lines 8-12): PART 1 lists three capabilities — read the whole repo, commit files to a
  branch, open the preview and use it — inside one three-item bullet list; the count matches.
- Read facts (lines 14-16, 29-31): the repo is public, so a plain fetch needs no credentials —
  `GIT_ASKPASS=/bin/false GIT_TERMINAL_PROMPT=0 git ls-remote https://github.com/AskKim/A3-5.git HEAD`
  returns a SHA and `https://api.github.com/repos/AskKim/A3-5` answers HTTP 200 without auth. The
  checkout is not shallow and holds full history (`git rev-parse --is-shallow-repository` = `false`;
  10,247 commits reachable from the read-start tip), and `origin` has 245 heads; `git show
  origin/main:path`, `git log` and `git blame` are valid commands. PART 2's narrower wording, "every
  ref that has been fetched", matches the tree, and its stale-tracking-ref warning matches `LANDING.md`
  telling a cloud chat to fetch `origin/main` and check ancestry by hand.
- Paths, commands and links (lines 33-43): `npm run land` exists (`package.json:83`, `tsx
  scripts/land.ts`); `cloud_git` is a Freebuff tool; all four Markdown links resolve — `./LANDING.md`,
  `./BROWSER_EVIDENCE.md`, `../platforms/` and `./OFF_HOURS.md`.
- Landing facts that do hold: a direct push to `main` is refused by the ruleset `Main`
  (`LANDING.md:87`) and by `.githooks/pre-push`, which blocks a direct push to `refs/heads/main` unless
  `MERGE_TRAIN=1`; the Merge Train is the single writer (`scripts/merge-train.ts`,
  `.github/workflows/land-queue.yml`); `cloud_git` fetches, pulls and pushes commits; and `npm run
  land -- --dry-run` prints its plan and changes nothing without credentials. The additive README row
  resolution added to the train on 2026-12-17 (`docs/agent/rules/LANDING.md:97-106,188`) does not
  change the queue-only rule.
- Preview capabilities (lines 20-22, 35-38): the loaded preview tools provide `preview {action:"open",
  mode:"browser"}` for the cloud browser, `preview_page` for `snapshot`, `click` and `type`, and
  `preview_debug` for `screenshot`; `cloud_show_dev_server` shows a running dev server in the Browser
  panel, and the sandbox reports its `previewHostname` and `previewPort` (bound to `0.0.0.0`). The
  single-origin claim matches `BROWSER_EVIDENCE.md:210-211` ("The Cloud browser reaches one origin
  only: the chat's preview hostname that `preview` opens, on the port the sandbox reports. It refuses
  `http://localhost:<port>`.") and `docs/agent/platforms/freebuff.md` §4.1. The click recipe and its
  traps match `BROWSER_EVIDENCE.md` Part 2: the two fixed banners that eat a click (`Reload app
  preview` and the install offer dismissed by `Dismiss install offer`, `:279-280`) and the dialogs
  that block one (`Browser Storage Cleared — Restore Your Herd?` blocks every click until answered,
  `:282-284`; a saving dialog that refuses and says why, `:285-287`).
- "What that does not buy" (lines 24-25): a write to `main` comes through the Merge Train, not a direct
  push (`LANDING.md:87`; `AGENTS.md` §8 Landing Authority); the live deploy is the owner's own
  procedure (`LIVE_HOSTING_AND_TOPOLOGY.md`, "Releases and tags are the owner's own procedures"); an
  answer from the owner matches the Ask Instead of Guessing rule. The dev Pages preview publishes on a
  landing (the train dispatches `deploy-pages.yml` once per drain, `LIVE_HOSTING_AND_TOPOLOGY.md`),
  which is a development preview, not the live deploy.
- Off-hours pointer (lines 41-43): `docs/agent/rules/OFF_HOURS.md` matches "what still works from a
  plain shell, and what has to wait for a window": plain-shell repo reads, `verify:gates`/`lint`/`build`
  and connected GitHub tools cost nothing, while writing to A3-5 (a branch and the merge train) and
  anything that needs a browser still need a chat (`OFF_HOURS.md:14-27`).
- Runner-delta facts that hold: `docs/agent/platforms/` exists with 8 platform delta pages indexed at
  `docs/agent/README.md:252-263`; `docs/agent/platforms/freebuff.md` names `cloud_git`, the
  five-minute shell, the sandbox reset and the single Cloud browser; the Freebuff page is rendered to
  `FREEBUFF.md` by `npm run regen:agent-config`.

### Notes and what could not be verified

- The live preview and cloud browser were not opened during this read (docs-only); the preview
  capabilities were checked against the loaded preview tool list and the tree docs, not by a browser
  run.
- The default preview mode is an iframe the assistant cannot inspect; reading the screen, clicking a
  control, typing in a field and taking a screenshot need full browser mode (`preview {action:"open",
  mode:"browser"}`), which the preview guide calls a paid cloud browser. The page's capability claim
  holds for that mode; the page does not say so.
- `FREEBUFF.md` §2 says the runner's background process type is unavailable and a long-lived server
  must be started detached from the shell; the page's "start the server on `0.0.0.0` in the
  background" matches the `&` server recipe in `BROWSER_EVIDENCE.md` but does not name that detail.
- `docs/agent/rules/PLATFORM_RULES_FINDINGS.md:224` still carries an older landing bullet (push a
  branch, wait for checks, fast-forward `main`, delete the branch) that disagrees with `LANDING.md`.
  It is outside the target page and is not counted here.
- The cloud-chat landing path was not exercised in this read (no branch was landed); the land dry run
  and the push dry run are read-only probes.
- During the read, `docs/agent/rules/WHAT_AN_ASSISTANT_CAN_DO.md` was not edited; code, copy, other
  pages and gates were not edited. Only this findings page and the two README index rows were added.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `d02029ba61b72bdc5a458f2a4c3d3aaa2fcf13b1` (`d02029ba6`), fetched at the
start of the read on 2026-12-17 11:02:12 UTC. `docs/agent/rules/WHAT_AN_ASSISTANT_CAN_DO.md` is 43
lines (35 non-blank), unchanged at the read tip and at the landing merge: last commit `9c19cb57f` on
2026-12-14 20:50:53 UTC. `origin/main` advanced while the read ran; the landing branch merged fresh
`origin/main` `7da411ad2` and then `68e7e8aba`. The first merge updated `LANDING.md`, `OFF_HOURS.md`,
`BROWSER_EVIDENCE.md` and `scripts/merge-train.ts`; the citations and line numbers below were
rechecked on the merged tree. The second merge added one state page and one README row, and its
`docs/README.md` conflict was resolved by keeping both rows. The
source page, code, copy and tests were left untouched; only this findings page and the two README
index rows were added.

**Commands and probes.**

| Check | Result |
| --- | --- |
| `npm run rules:load` | PASS; receipt `/tmp/pf-rules-receipt.bb26a9e0ec59.json` |
| `git fetch origin main`, `git rev-parse origin/main` | `d02029ba61b72bdc5a458f2a4c3d3aaa2fcf13b1` at read start (11:02:12 UTC); later `7da411ad28d0b1be130c57de3f0a8a47340ef588`, merged before landing |
| `wc -l`, non-blank count and last commit on target | 43 lines, 35 non-blank; `9c19cb57f` (2026-12-14T20:50:53+00:00) |
| Anonymous fetch probe | `GIT_ASKPASS=/bin/false GIT_TERMINAL_PROMPT=0 git ls-remote https://github.com/AskKim/A3-5.git HEAD` returns a SHA; `api.github.com/repos/AskKim/A3-5` and `/AskKim/Pedigree` both HTTP 200 |
| History and branch probes | `git rev-parse --is-shallow-repository` = `false`; `git rev-list --count HEAD` = 10,247; `git ls-remote --heads` = 245 heads |
| `npm run land -- --dry-run` | prints `[land] dry run — would push <sha> to refs/heads/queue-<ms>-<sha> ...`; no credentials needed, nothing changed |
| `GIT_TERMINAL_PROMPT=0 git push --dry-run origin HEAD:refs/heads/queue-probe-readonly` | fails with `fatal: could not read Username for 'https://github.com': terminal prompts disabled`; no branch pushed |
| Merge Train probes | `land-queue.yml:28,32-33,42` names and triggers on `queue-*`; `scripts/merge-train.ts:403,413` lists and filters `queue-*`; `scripts/land.ts:17` pushes `refs/heads/queue-<unix_ms>-<shortsha>`; `LANDING.md:87-93` states the cloud-chat path |
| Preview tool probe | tools `preview`, `preview_page`, `preview_debug` loaded; mode `preview` is an iframe the agent cannot inspect, mode `browser` is the full cloud browser; sandbox info carries `previewHostname` and `previewPort` |
| Platform page probe | `docs/agent/platforms/` holds 8 pages (`claude`, `cline`, `copilot`, `cursor`, `freebuff`, `gemini`, `roo`, `windsurf`); `AGENT_PRIMERS` (`scripts/regen-agent-config.ts:180-197`) has 9 carriers from those 8 sources; `PLATFORM_RULES_FINDINGS.md:67,70,171,175,180` lists Codex CLI, Devin CLI and Aider; `AGENT_READING_MAP.md:30,62` lists Codex and the Aider read list |
| Doc and code reads | `WHAT_AN_ASSISTANT_CAN_DO.md`, `LANDING.md`, `BROWSER_EVIDENCE.md`, `OFF_HOURS.md`, `FREEBUFF.md`, `docs/agent/platforms/*.md` (8 pages), `PLATFORM_RULES_FINDINGS.md`, `AGENT_READING_MAP.md`, `PLAN_LIFECYCLE.md`, `LIVE_HOSTING_AND_TOPOLOGY.md`, `docs/agent/README.md`, `docs/README.md`, `docs/agent/state/merge-train-additive-readme-rows-2026-12-17.md`, `scripts/land.ts`, `scripts/merge-train.ts`, `.github/workflows/land-queue.yml`, `.githooks/pre-push`, `package.json` |
| `npm run audit:docs -- --check` | PASS: 4,636 files scanned, 70 READMEs, 0 findings (on the merged tree with this page and index rows) |
| `npm run verify:agent-doc-links` | PASS: 3,417 Markdown links across 506 files, 216 fragments (on the merged tree with this page indexed) |
| `git diff --check` | PASS |

**Line-by-line coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-6 | SPDX header, title, Last-Edited date | match; `9c19cb57f` is 2026-12-14 14:50 CST |
| 8-12 | Part 1 heading, purpose, "three things" and the three capabilities | count and list match |
| 14-16 | Read the whole repo; every file, branch, commit; plain fetch no credentials; `git show`/`log`/`blame` | match; public repo, full history, fetch for other refs (Part 2 says "every ref that has been fetched") |
| 17-19 | Commit files to a branch; GitHub app pushes the branch this chat owns; Merge Train moves a branch onto `main`; landing command | break 1: the train drains only `queue-*`; the chat branch is `freebuff/<chat id>` |
| 20-22 | Open the preview and use it; `0.0.0.0`; port shown; panel opens cloud browser; read, click, type, screenshot | match; needs full browser mode (note) |
| 24-25 | What that does not buy: write to `main`, live deploy, another's account, owner's answer | match; dev preview auto-publishes on landing, live deploy is the owner's |
| 27-31 | Part 2 heading; Read bullet; fetch `origin/main` explicitly; stale tracking ref | match; `LANDING.md` check-by-hand rule |
| 32-34 | Write a branch: `cloud_git`; plain commit; push chat's branch; `main` refuses direct push; `npm run land` the only door; `LANDING.md` link | break 2: cloud chat has no shell push credentials; push a `queue-*` branch with `cloud_git`, Merge Train is the only writer; link resolves |
| 35-38 | Drive the preview; `0.0.0.0` in background; show port; open page; single origin; build served there; `BROWSER_EVIDENCE.md` link | match; banners, dialogs and click recipe confirmed; link resolves |
| 39-40 | Runner deltas; tool names are Freebuff's; each runner's own page under `docs/agent/platforms/` | break 3: 8 pages exist; Codex CLI, Devin CLI and Aider have none; only the Freebuff page names the tools |
| 41-43 | Off-hours pointer and description of `OFF_HOURS.md` | match; link resolves |

**Checks for this findings page.** On the merged tree: `npm run audit:docs -- --check` PASS (4,636
files scanned, 70 READMEs, 0 findings), `npm run verify:agent-doc-links` PASS (3,417 links across
506 files, 216 fragments) and `git diff --check` PASS. No page edit, code or copy change.

**Fix status (2026-12-17).** All 3 breaks fixed in `123c943c7` on
`docs/agent/rules/WHAT_AN_ASSISTANT_CAN_DO.md` (Last-Edited `2026-12-17`):
- Break 1 (lines 17-19): fixed in `123c943c7` — the page says the connected GitHub app pushes
  commits to a branch, and to land, push a `queue-<unix_ms>-<shortsha>` branch because the Merge Train
  merges only `queue-*` branches onto `main`.
- Break 2 (lines 32-34): fixed in `123c943c7` — the page says to push a `queue-*` branch: in a cloud
  chat, `cloud_git push` to `refs/heads/queue-<unix_ms>-<shortsha>` and check `origin/main` by hand;
  where the shell has push credentials, `npm run land`. `main` refuses a direct push and the Merge
  Train is its only writer, with rules in `LANDING.md`.
- Break 3 (lines 39-40): fixed in `123c943c7` — the page says the platform delta pages are under
  `docs/agent/platforms/`, and Codex CLI, Devin CLI and Aider read the root rule files directly and
  have no page there.
