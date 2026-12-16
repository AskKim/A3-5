SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — short cold-start page, 2026-12-15

**Last-Edited Timestamp:** 2026-12-15

**Chat:** Freebuff, chat folder `76ea3e02d5a6ef96ebe83198`.
**Branch:** `docs-start-fast-2026-12-15`, cut from fresh `origin/main` `1c0f0cc79` (the brief's `bc1ddba4d` was followed by `e39d22769` and `1c0f0cc79` before this job started; `origin/main` is merged again before landing).
**Job:** `DOCS-START-FAST-1` (token roadmap item 1, staged by Bo on 2026-12-15).
**Scope:** docs only. No code under `src/`, no prompt, deploy file, workflow file, gate script, prompt or keeper data was touched.

## PART 1 — FOR HUMANS

### What was added

- `docs/agent/rules/START_FAST.md`: the staged short cold-start page copied byte for byte, with its `Last-Edited Timestamp` at the landing date `2026-12-15`.
- `docs/agent/rules/START_AS_A_NEW_ASSISTANT.md`: one line near the top, after the intro, telling the reader to read `START_FAST.md` first (about five minutes), then this page when a rule is needed in detail. No existing rule wording changed; the long reading list stays as the reference.
- `docs/README.md`: a rules-table row beside `START_AS_A_NEW_ASSISTANT.md`, and this state page row at the top of the read-first table.
- This state page.

### Start read before and after

| Measure | Command | Bytes |
| --- | --- | --- |
| Before: old first page on fresh `origin/main` `1c0f0cc79` | `git show origin/main:docs/agent/rules/START_AS_A_NEW_ASSISTANT.md \| wc -c` | 14,062 B |
| After: new short first read | `wc -c docs/agent/rules/START_FAST.md` | 4,437 B |
| Updated `START_AS_A_NEW_ASSISTANT.md` after the one-line link | `wc -c docs/agent/rules/START_AS_A_NEW_ASSISTANT.md` | 14,204 B (+142 B) |

The first read drops from **14,062 B to 4,437 B** (−9,625 B, −68.4%). The long page is still 14,204 B and is now the detail reference; if a reader opens both, the total is 18,641 B. The short page is the required first read (about five minutes).

### Claim check against the repo

All named paths and commands the page tells a new assistant to use exist on this tree: `docs/agent/MEMORY_JOGGER.md`, `docs/agent/team/wake/`, `docs/agent/rules/AGENT_READING_MAP.md`, `docs/agent/rules/ASSISTANT_ROUND.md`, `docs/agent/team/{README,OWNERSHIP,STATE_OF_PLAY,DECISIONS,WIRE_HOWTO,CHANNEL,RECAP_TEMPLATE}.md`, `docs/agent/rules/RECAP.md`, `docs/agent/findings/MEMORY_MAP.md`, `docs/agent/memory-map/`, `docs/archive/agent/LESSONS_BUFFY_B_2026-12-13.md`, `ARCHITECTURE.md`, `docs/ARCHITECTURE_GUIDE.md`, `MODULES.md` (with its summary), `docs/agent/team/LANDED.md`, `docs/decisions/decisions.json`, `scripts/agent-rules.ts`, and the `rules:load`, `start:here`, `plans:claim`, `wire:append`, `ask:append` and `land` scripts. The page's description of the app, the private repo rule, the reply shapes, the landing rule, the ceiling/gate rule, the hidden-module rule, ARBA/GC identity, and the docs halves/row rule matches the repo.

Points where the prose is not backed by, or is narrower than, the repo (left unchanged in the page as instructed):

- **Bo's role:** the page says `Bo (Buffy B) leads onboarding and memory`. No repo page found says this. `docs/agent/team/OWNERSHIP.md` gives Buffy the run plan, work-order loop, landing order and human queue; `docs/agent/team/README.md` only ranks Buffy A (Bea) senior, Buffy B (Bo) with less time in the code base, and Buffy C (Casey) junior.
- **Bea's final say:** the page says `Bea has final say on most calls in the code`. The repo's team README gives Bea final authority for the taste-call/disagreement class after the three assistants try to settle it, and says big sticky things go to Bea; it does not say "most calls in the code".
- **Pushback:** the page says `Push back once ... then follow the call`. `docs/agent/rules/START_AS_A_NEW_ASSISTANT.md` says the same, but `docs/agent/team/README.md` adds the 2026-12-14 two-round rule: a second round is wanted when a tenet or a break is at stake.
- **`start:here` audience:** the page lists `npm run start:here` in the AI session start order. `docs/agent/rules/START_HERE.md` calls itself the page for a human at a terminal and says an AI agent reads `START_AS_A_NEW_ASSISTANT.md` instead. The command does exist and does print the checkout state.

### Checks

Run on the final tree after the docs/README rows and this page:

- `npm run audit:docs -- --check` — PASS, exit 0: `OK`, 0 findings (3,964 files scanned, 69 READMEs, 360 documentation pages with both halves).
- `npm run verify:agent-doc-links` — PASS, exit 0: 1,964 Markdown links across 355 files and 216 fragments resolve.
- `npm run verify:gates` — PASS, exit 0: every gate in the static half is green (coverage is not run by this command).
- `git diff --check` — PASS, exit 0 (and `git diff --cached --check` after staging the docs change).

None of these is a keeper-facing gate, so nothing on screen changes.

### What is not proved

- The page is **not** inside the keeper build. It is a docs page under `docs/`; docs never ship in the app, so the entry chunk, boot set, precache and keeper screens are unchanged and no browser walk applies.
- No wire entry was written by this seat; the sender signs for this seat as instructed.
- The page's factual gaps above were not corrected in prose; only the landing timestamp was set.

## PART 2 — FOR AI / DEVELOPERS

### Files changed

- `docs/agent/rules/START_FAST.md` (new, 4,437 B)
- `docs/agent/rules/START_AS_A_NEW_ASSISTANT.md` (+142 B one-line required-first-read link)
- `docs/README.md` (two rows: rules-table entry and this state-page entry)
- `docs/agent/state/docs-start-fast-2026-12-15.md` (this page)

### Commands for the numbers

```bash
git show origin/main:docs/agent/rules/START_AS_A_NEW_ASSISTANT.md | wc -c   # 14062
wc -c docs/agent/rules/START_FAST.md                                        # 4437
wc -c docs/agent/rules/START_AS_A_NEW_ASSISTANT.md                          # 14204
```

### Landing

Landed through the merge train with `npm run land` on 2026-12-15; the landing commit is named in the AR reply. No deployment path, workflow, gate script, prompt, code or existing rule wording was changed.
