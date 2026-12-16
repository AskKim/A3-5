SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Assistant-to-assistant rounds

## PART 1 — FOR HUMANS

Most rounds are the owner's rounds, and their reply carries the full owner-facing block.
Two briefs from another assistant change that shape: one that starts with `AR:` and one that starts with `WO:`.
Every other brief, including every brief from Kim herself, keeps the full block exactly as now.
Agents never drop it on their own initiative.
The owner-facing block is for the owner's rounds; on an assistant-to-assistant round it is tokens spent for nothing.

## PART 2 — FOR AI / DEVELOPERS

### Vary what briefs ask for

- Briefs must not all ask for the same shape of work. For example, do not send every brief as a request for a findings page.
- A chat that meets the same shape again stops reading each brief properly, so vary the shape from brief to brief: a fix with a failing test, a check script and its gate wiring, a rule or doc change, a walk with screenshots, a cleanup, a plan, a state page. Each brief still names its own deliverable and its own proof.
- If two briefs in a row ask for the same shape, the next brief asks for a different shape unless the work cannot be done another way. When it cannot, the brief says why in one sentence.
- This rule sits beside the reply shapes below and binds every brief from an assistant. The reading map points here; this page is the rule.

#### Same shape — what the last twenty briefs asked (do not send)

```text
AR: Walk the Herd screen again and write a findings page.
Files: src/components/herd/HerdScreen.tsx.
Same as the last twenty briefs: look only, name defects, change nothing.
Deliverable: docs/agent/findings/HERD_WALK_2.md with the worst screen and its exact words.
```

#### Different shape — same files, a different question (send this)

```text
AR: The Herd screen has no test that pins its empty-state sentence.
Same files: src/components/herd/HerdScreen.tsx and its render test.
Add one test that fails on today's sentence, then make the smallest copy fix.
Deliverable: the failing-then-passing test and the before and after sentence.
```

The owner-facing block is `ALIGNED`, `PLANS:`, `EXISTING INCOMPLETE:`, `STATUS:`, the `NOW:` clock line and `Need from you:`.

### `AR:` — assistant round

- The brief starts with `AR:` as its first line.
- On an `AR:` round the chat drops the whole owner-facing block: `ALIGNED`, `PLANS:`, `EXISTING INCOMPLETE:`, `STATUS:`, the `NOW:` clock line and `Need from you:`.
- It closes instead with these three short lines, repeated as many times as needed, and nothing else:

  ```
  DONE <row or thing>: <commit>
  OPEN <row or thing>: <the one blocker>
  NEED: <the one thing from the sender, or nothing>
  ```

- No prose summary and no owner-facing wording.
- Proof facts are still given when the brief asks for them (checks, counts, file lists).
- The wire entry and the state page are unchanged and still required.

### `WO:` — work-order round

- The brief starts with `WO:` as its first line.
- It is not a Q&A round: the chat writes the work-order file.
- It replies with only `ALIGNED`, the work-order name, and `complete`.
- `ALIGNED` is never dropped on a `WO:` round; the owner uses it as her drift check.

### Any other brief

- A brief with neither trigger, including every brief from Kim herself, keeps the full block exactly as now.
- Agents never drop it on their own initiative.
