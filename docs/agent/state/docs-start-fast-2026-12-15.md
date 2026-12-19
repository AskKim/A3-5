SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — short cold-start page, 2026-12-15

**Last-Edited Timestamp:** 2026-12-15

**Chat:** Freebuff, chat folder `76ea3e02d5a6ef96ebe83198`.
**Branches:** `docs-start-fast-2026-12-15` (DOCS-START-FAST-1, cut from fresh `origin/main` `1c0f0cc79`) and `fix/start-fast-claims-2026-12-15` (START-FAST-CLAIMS-1, cut from fresh `origin/main` `8cf7ec86f`; `origin/main` is merged again before landing).
**Jobs:** `DOCS-START-FAST-1` (token roadmap item 1, staged by Bo on 2026-12-15) and `START-FAST-CLAIMS-1` (correct the four page lines that did not match the repo).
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
| After: new short first read (START-FAST-CLAIMS-1; 4,885 B, was 4,437 B at DOCS-START-FAST-1) | `wc -c docs/agent/rules/START_FAST.md` | 4,885 B |
| Updated `START_AS_A_NEW_ASSISTANT.md` after the one-line link | `wc -c docs/agent/rules/START_AS_A_NEW_ASSISTANT.md` | 14,204 B (+142 B) |

The first read drops from **14,062 B to 4,885 B** (−9,177 B, −65.3%). The long page is still 14,204 B and is now the detail reference; if a reader opens both, the total is 19,089 B. The short page is the required first read (about five minutes). The first landing made the short page 4,437 B; START-FAST-CLAIMS-1 adds 448 B for the four corrections and links.

### START-FAST-CLAIMS-1 corrections (2026-12-15)

The four lines that did not match the repo were corrected in place; no other sentence on `START_FAST.md` changed and no rule page wording changed.

| # | Before | After | Source quoted |
| --- | --- | --- | --- |
| 1 | `Bo (Buffy B) leads onboarding and memory.` | `Bo is Buffy B.` | `docs/agent/team/WIRE_HOWTO.md`: `docs/agent/team/wire/bo.md` — Bo (Buffy B); the long names `Buffy A` and `Buffy B` mean `bea` and `bo`. `docs/agent/team/README.md`: `Buffy B (Bo) has less time in this code base`. |
| 2 | `Bea has final say on most calls in the code.` | `Bea has final authority for taste-call disagreements after the three-step order (small calls stop at Bea and big ones still reach Kim), not for most code calls ([team/README.md](../team/README.md)).` | `docs/agent/team/README.md` § The ladder and § How a taste call ends (2026-12-14): `Big sticky things go to Bea.`; `Only if that fails does it go up, and the final authority for that class of decision is Bea.`; `small calls stop at Bea and big ones still reach Kim.` |
| 3 | `Push back once with a number and the command that made it, then follow the call.` | `Push back once with a number and the command that made it, then follow the call; a second round is wanted, especially when the thing could break something or could break a central tenet of the project ([team/README.md](../team/README.md)).` | `docs/agent/team/README.md` § The two-round rule on pushback (2026-12-14): `The rule is not "say it once, then follow the call" at every size.` and `So a second round is wanted, especially when the thing could break something or could break a central tenet of the project.` |
| 4 | `npm run start:here prints the state of the checkout.` | `A person at a terminal runs npm run start:here to print the state of the checkout ([START_HERE.md](./START_HERE.md)); an assistant reads START_AS_A_NEW_ASSISTANT.md instead.` | `docs/agent/rules/START_HERE.md`: `**For a human at a terminal.** An AI agent reads [START_AS_A_NEW_ASSISTANT.md](./START_AS_A_NEW_ASSISTANT.md) for the reading order and the rules; this page is the state of the checkout you are in.` and `Run one command before you touch anything: npm run start:here`. |

### Claim check against the repo

All named paths and commands the page tells a new assistant to use exist on this tree: `docs/agent/MEMORY_JOGGER.md`, `docs/agent/team/wake/`, `docs/agent/rules/AGENT_READING_MAP.md`, `docs/agent/rules/ASSISTANT_ROUND.md`, `docs/agent/team/{README,OWNERSHIP,STATE_OF_PLAY,DECISIONS,WIRE_HOWTO,CHANNEL,RECAP_TEMPLATE}.md`, `docs/agent/rules/RECAP.md`, `docs/agent/findings/MEMORY_MAP.md`, `docs/agent/memory-map/`, `docs/archive/agent/LESSONS_BUFFY_B_2026-12-13.md`, `ARCHITECTURE.md`, `AskKim/buffy` `ARCHITECTURE_GUIDE.md`, `MODULES.md` (with its summary), `docs/agent/team/LANDED.md`, `docs/decisions/decisions.json`, `scripts/agent-rules.ts`, and the `rules:load`, `start:here`, `plans:claim`, `wire:append`, `ask:append` and `land` scripts. The page's description of the app, the private repo rule, the reply shapes, the landing rule, the ceiling/gate rule, the hidden-module rule, ARBA/GC identity, and the docs halves/row rule matches the repo.

The four lines that did not match the repo were corrected in START-FAST-CLAIMS-1; the correction table above records the new wording and sources. All other named paths and commands remain true on this tree.

### Checks

Run on the final tree after the docs/README rows and this page:

- `npm run audit:docs -- --check` — PASS, exit 0: `OK`, 0 findings (3,964 files scanned, 69 READMEs, 360 documentation pages with both halves).
- `npm run verify:agent-doc-links` — PASS, exit 0: 1,964 Markdown links across 355 files and 216 fragments resolve.
- `npm run verify:gates` — PASS, exit 0: every gate in the static half is green (coverage is not run by this command).
- `git diff --check` — PASS, exit 0 (and `git diff --cached --check` after staging the docs change).

START-FAST-CLAIMS-1 re-ran all four checks on the merged tree: all PASS (exit 0). None of these is a keeper-facing gate, so nothing on screen changes.

### What is not proved

- The page is **not** inside the keeper build. It is a docs page under `docs/`; docs never ship in the app, so the entry chunk, boot set, precache and keeper screens are unchanged and no browser walk applies.
- No wire entry was written by this seat; the sender signs for this seat as instructed.
- START-FAST-CLAIMS-1 corrects the four page lines above; no other page sentence changed, and no app screen or rule page wording changed.

## PART 2 — FOR AI / DEVELOPERS

### Files changed

- `docs/agent/rules/START_FAST.md` (new in DOCS-START-FAST-1 at 4,437 B; 4,885 B after START-FAST-CLAIMS-1)
- `docs/agent/rules/START_AS_A_NEW_ASSISTANT.md` (+142 B one-line required-first-read link)
- `docs/README.md` (two rows: rules-table entry and this state-page entry)
- `docs/agent/state/docs-start-fast-2026-12-15.md` (this page; updated with the four corrections and sources)

### Commands for the numbers

```bash
git show origin/main:docs/agent/rules/START_AS_A_NEW_ASSISTANT.md | wc -c   # 14062
wc -c docs/agent/rules/START_FAST.md                                        # 4437 at DOCS-START-FAST-1; 4885 after START-FAST-CLAIMS-1
wc -c docs/agent/rules/START_AS_A_NEW_ASSISTANT.md                          # 14204
```

### Landing

DOCS-START-FAST-1 landed at `8cf7ec86f` through the merge train, queued as `queue-1797388149364-8ccbef433`. START-FAST-CLAIMS-1 landed through the merge train on 2026-12-15; the landing commit is named in the AR reply. No deployment path, workflow, gate script, prompt, code or existing rule wording was changed.
