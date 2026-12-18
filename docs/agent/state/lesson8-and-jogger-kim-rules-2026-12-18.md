SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — Lesson 8 email-wake limits and jogger priority lines (2026-12-18)

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

Lesson 8 in the lessons log now names the limits of email wake and keeps the reminder to use it.
The memory jogger now has Kim's priority order and the quiet-teammate rule as two short lines.
The older duplicate per-assistant line is gone; the fuller later line stays.

## PART 2 — FOR AI / DEVELOPERS

- **Sources:** `AskKim/buffy` `agent/email-wake-shortcut.md` and `agent/work-chat-guidance.md`.
- **Changed:**
  - `docs/archive/agent/LESSONS_BUFFY_B_2026-12-13.md`: the Lesson 8 rule paragraph now adds
    that email wake is for simple needs as well as emergencies and skips the polling wait; that
    it is not set up or monitored yet, so do not plan work around it and do not build
    self-maintenance on it; and that you still never hesitate to use it when a teammate is
    stuck or quiet. The Last-Edited Timestamp line is now 2026-12-18. Nothing else in the file
    changed.
  - `docs/agent/MEMORY_JOGGER.md`: two new one-line rules beside the work-chat rules (the
    priority order, and the quiet-teammate extreme priority with ping and the email shortcut).
    The `verify:wake-cards` gate allows only one jogger line with the word "wake", so the
    email-wake-shortcut page reference sits on that single wake pointer line. Dropped the
    earlier short per-assistant folder line; kept the fuller later per-assistant files line.
  - `docs/agent/state/lesson8-and-jogger-kim-rules-2026-12-18.md` (this page), plus its state
    rows in `docs/README.md` and `docs/agent/README.md`.
- **Untouched:** `prompts/`, the master prompt, the scorecard, deploy files, gates and budgets.
- **Proof:** `npm run verify:gates`, `npm run verify:agent-doc-links` and
  `npm run verify:landing-tree` pass on the tree merged with fresh `origin/main` `b6da6ced7`.
  No generated index needed a refresh.
- **Landing:** Main was red at the time, at `b6da6ced7` (CI `Test, Typecheck & Build` failed
  at `Verify no unit test fails that is not on the known-red list`, and `build` failed). The
  work is committed on branch `freebuff/b04dc56fff7214a86da69c9a` (merge `a9e959339` of
  `origin/main` `b6da6ced7` into `488c37cad`), merged with `origin/main` as `852bc4545`, was
  pushed, and landed by the Merge Train as merge `6ceaab355`. The exact landed commit
  `852bc4545` is an ancestor of `origin/main` (`git merge-base --is-ancestor 852bc4545
  origin/main` is true).
