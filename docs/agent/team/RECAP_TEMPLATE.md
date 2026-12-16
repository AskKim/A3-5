SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# A3-5 — Recap template

## PART 1 — FOR HUMANS

What shape is a Recap. A Recap is the short dated page that says what a stretch of work landed, what was learned about the site, what tests a keeper can ask for, and where the next run starts.

A Recap is titled `Dev — Recap (YYYY-MM-DD)`, the dates it covers. The word Queue never goes in that title: the queue is a different thing, and a Recap is not about it.

Keep this template, the newest Recap and the one before it. When a third is written, the oldest goes. First in, first out.

The seven sections below are the whole shape. Do not add an eighth.

## PART 2 — FOR AI / DEVELOPERS

Copy the block below into a new page, fill it in, and keep the seven sections in this order.

### The title line

    Dev — Recap (YYYY-MM-DD)

### 1. What Landed

One bullet per landing. Say what changed in the keeper's terms first, then the numbers if there are
numbers. Name the commit only if it matters. Keep every bullet worth reading on its own.

### 2. Architecture and Reusable Systems

What was built that a later piece of work will reuse: a rule with one name, a test that guards it, a
fixture set, a harness, a gate. Say the pattern, not the files.

### 3. Documentation for Agents and Other Buffies

What was written, where it lives, and what it lets the next agent skip rediscovering. One line each.

### 4. What I Learned About the Site

The things that were only found by doing the work. These are the most valuable lines in the Recap,
because they stop the next agent from learning them again.

### 5. Tests You Can Ask For

Each line: what the test is, what it proves, and the words to say to have it run. Plain words, no
command names.

- Full sweep. Runs every check the project has. Say: "run a full sweep".
- The gates. The standing checks that stop bad work landing. Say: "check the gates".
- Budgets. Boot size, chunk sizes, precache size, against their ceilings. Say: "check the budgets".
- Coverage. How much of the code the tests touch. Say: "what is coverage".
- Reflow. Every screen at 400% and 200% zoom. Say: "check the reflow".
- The fixtures. The edge-case data sets. Say: "run the fixtures".
- The import round trip. Export a herd, import it back, compare. Say: "run the import round trip".
- The sync harness. Thousands of conflicting edits through the real merge. Say: "run the sync harness".
- The security scan. No key or `.env` file tracked in git, and no high-severity dependency advisory. Say: "check for secrets".

### 6. Waiting on You

Three groups, never one long list.

- Settled since the last Recap, so no action.
- In your queue already, so not repeated here.
- Needs your hands, with the path into the app, so you can go straight to it.

### 7. Where It Stopped

What was running, what it was on, and what is first in line next. If the account hit a limit, say when
it resets.

### 8. Timer and watcher check

Proof the timer system is alive. Each assistant, at recap time, writes what its own timers are set to,
from its own watcher list, and when each last fired. If any timer is off, missing, or its next fire is
in the past, say so plainly at the top of this section. Do not read or write another assistant's
timers; each assistant checks only its own.

One line each:

- Wire poll. State, cron, next fire, and the time of the last poll marker.
- Evening recap and start-page recheck. State and next fire.
- Chat watchers. How many are waiting, and on which chats.
- App watchers. How many are on, and the last time each fired.

### 9. Where I was cold

Files from the reading schedule that I found I was not warm on: got wrong in the recall test, had
drifted in memory, or had not opened in a long time. One line each: the file, and what I had wrong or
forgot. If the reading schedule is not running yet, say so.
