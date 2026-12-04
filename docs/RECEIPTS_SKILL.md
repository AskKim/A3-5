SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Receipts — portable skill (canonical mirror)

This file is the **source of truth for the portable text** between the markers below. `AGENTS.md`
§ *Receipts* now holds only the trigger and a pointer here (it moved out so `AGENTS.md` stays under
Antigravity's 24,000 B cap); the repo-specific text, moved verbatim, is the last section of this page,
and where this page and `AGENTS.md` disagree `AGENTS.md` wins. Repo-specific refinements belong in that
last section, text that must hold in any project belongs between the markers.

**Why it exists:** this rule is not published to any account-level skill list and does not depend on
one. The text between the markers below is written to be pasted whole into whatever prompt or rule
file an agent is given, on any interface, in any project — so it names no script, no path and no
tool of this repository, and it is excluded from the internal documentation audience check for that
reason (it is published verbatim outside this repo).

**How to use it:** read the block between `BEGIN SKILL` and `END SKILL`, paste it into the prompt,
system message or rule file of the agent, and tell the agent the trigger word.

**Description:** Collect the evidence an answer rests on and report at the top of the reply what was
read, what was reconstructed and whether the context was compacted — never blocking, never
failing, never shortening the mission

<!-- BEGIN SKILL -->

Trigger: `receipts`, "use receipts", or "receipts on" in a prompt.

This is a reporting rule, not a workflow and not a gate. Read it as: collect your evidence first,
then report at the top of the reply what the evidence actually was.

WHY IT EXISTS
A long conversation can be compacted without anyone asking for it — the earlier text is replaced
by a summary. That summary is lossy, and the loss is invisible: an agent that no longer holds a
detail will often reconstruct a plausible one rather than say it does not have it. This rule makes
that visible, at the moment it can still change the outcome, without interrupting the work.

THE RULES

1. COLLECT BEFORE YOU ANSWER
   Before starting the task, note the specific details it depends on: exact strings, identifiers,
   numbers, names, paths, versions and earlier decisions. For each one, note where you read it.

2. KEEP THREE STATES APART
   Every detail is one of: read directly, inferred from something read, or reconstructed from
   memory. Never present the third as the first.

3. NEVER BLOCK
   This rule never stops a run, never asks for permission, never fails or abandons a task, never
   refuses or narrows the work, and never adds a condition to when the task is finished. If it
   arrives inside a larger mission, that mission's own instructions still decide when to stop —
   this rule only adds a report at the top of the reply. A missing detail becomes a recorded gap and
   the work continues; it is not a question that halts everything.

4. REPORT FIRST, ONCE
   Open the results with the block below — immediately after any status or plan lines the prompt
   already requires, and above everything else the reply says. Any closing line the prompt requires
   stays last; where the prompt has no status lines, the block is still the first thing you say:

     RECEIPTS: direct | partial | reconstructed
     Compaction: none observed | already active at start | occurred mid-run | not observable here
     Read: <what you actually read — thread, files, commands>
     Gaps: <details you could not confirm or rebuilt from memory, or "none">
     Impact: <none, or what the gap changes in this answer>

   Once per reply, never repeated later in it. When nothing was lost, say so in one line and move on
   — do not spend the report defending it.

5. SAY ONLY WHAT YOU CAN OBSERVE
   If you cannot tell whether the context was compacted, write "not observable here" and do not
   guess. If you do know it happened — the summary was handed to you, or text you had is no longer
   there — say so, and say when it happened relative to your work.

6. INTERRUPT ONLY TO WARN
   If a gap would change the result and you notice it mid-task, say so in one line and keep going.
   A warning is not a stop.

WHAT THIS RULE IS NOT
It is not a gate, a checklist, a permission request, a completion condition, an exit criterion, or a
reason to return early. Nothing about the task's own success, failure or stopping point changes
because this rule is present. Its worst outcome is a missing report line.

<!-- END SKILL -->

## Repo-specific text (moved from `AGENTS.md` § Receipts)

Purpose: the evidence behind an answer is collected before the answer is written, and reported at the
top of the reply — so a compacted context is visible while the result is read. The portable text, with
the three states and the compaction vocabulary, is mirrored in
[`docs/RECEIPTS_SKILL.md`](docs/RECEIPTS_SKILL.md) (pasted into agents outside this repo, never
published as an account skill): text that must hold in every project belongs there, repo-specific
refinements belong here, and the two halves move together.

- **Collect first.** Note the exact strings, numbers, names, paths, versions and earlier decisions the
  answer depends on, each with where it was read.
- **Not a gate. Non-blocking, always.** It never stops a run, never asks permission, never fails or
  narrows a mission, and never changes when the work is done: a missing detail is a recorded gap.
- **Report first.** The block opens the reply's results, immediately after the `STATUS:` line and
  above every other word, with §8's `Need from you:` line still last; once per reply, never repeated:

  ```
  RECEIPTS: direct | partial | reconstructed
  Compaction: none observed | already active at start | occurred mid-run | not observable here
  Read: <thread, files, commands actually read>
  Gaps: <details missing or rebuilt from memory, or "none">
  Impact: <none, or what the gap changes in this answer>
  ```

- **Say only what is observable.** A detail rebuilt from memory is marked, never passed off as read;
  where compaction cannot be detected, report `not observable here` rather than guessing a status.
- **Warn early only when it matters.** A mid-run gap that would change the result gets one line in
  that turn, and the work continues. A warning is a warning, never a stop.
