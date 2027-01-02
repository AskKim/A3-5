SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Assistant-to-assistant rounds

## PART 1 — FOR HUMANS

Most rounds are the owner's rounds, and their reply carries the full owner-facing block.
Two briefs from another assistant change that shape: one that starts with `AR:` and one that starts with `WO:`.
Every other brief, including every brief from Kim herself, keeps the full block, except a round
that codes nothing and saves nothing: that is a Q&A round, and it answers directly and drops the
whole block.
The owner-facing block is for the owner's rounds; on an assistant-to-assistant round it is tokens spent for nothing.

## PART 2 — FOR AI / DEVELOPERS

### Vary what briefs ask for

- Briefs must not all ask for the same shape of work. For example, do not send every brief as a request for a findings page.
- A chat that meets the same shape again stops reading each brief properly, so vary the shape from brief to brief: a fix with a failing test, a check script and its gate wiring, a rule or doc change, a walk with a text report, a cleanup, a plan. Each brief still names its own deliverable and its own proof.
- If two briefs in a row ask for the same shape, the next brief asks for a different shape unless the work cannot be done another way. When it cannot, the brief says why in one sentence.
- This rule sits beside the reply shapes below and binds every brief from an assistant. The reading map points here; this page is the rule.
- No automated check reads this rule: briefs are not stored in the repo, so no gate can see what shape of work they ask for. It stays unenforced and is kept by reading each brief.

#### Same shape — what the last twenty briefs asked (do not send)

```text
WO: Walk the Herd screen again and write a findings page.
Files: src/components/HerdScreen.tsx.
Same as the last twenty briefs: look only, name defects, change nothing.
Deliverable: a new findings page with the worst screen and its exact words.
```

#### Different shape — same files, a different question (send this)

```text
AR: The Herd screen's empty-state sentence is pinned by a test and should name the Add Rabbit button.
Same files: src/components/HerdScreen.tsx and src/components/__tests__/herdScreenBulkAndFilters.render.test.tsx.
Update the pinned sentence and its test; the updated test must fail before the copy fix.
Deliverable: the before and after sentence and the passing test.
```

The owner-facing block is `ALIGNED`, `PLANS:`, `EXISTING INCOMPLETE:`, `STATUS:`, the `NOW:` clock line and `Need from you:`.

### `AR:` — work-order round

- The brief starts with `AR:` as its first line.
- It is a work order: the reply is `ALIGNED`, the order name, and `complete`; the rest of the owner-facing block is dropped.
- `ALIGNED` is never dropped on an `AR:` round; the owner uses it as her drift check.
- The wire entry is unchanged; a job saves no state page in this repo ([Freebuff reporting rules](../platforms/freebuff.md#5-reporting-rules-what-a-work-chat-saves-and-reports)).

### `WO:` — docs and small jobs round

- The brief starts with `WO:` as its first line.
- It is a docs or small-job round, not a work order.
- Its reply ends with the content report the brief asks for; the owner-facing block is dropped.

### Any other brief

- A brief with neither trigger, including every brief from Kim herself, usually keeps the full block exactly as now.
- The usual case has one exception: a round that codes nothing and saves nothing is a Q&A round. The chat answers directly and drops the whole status block (`ALIGNED`, the `NOW:` clock line, `PLANS:`, `EXISTING INCOMPLETE:` and `STATUS:`), as `AGENTS.md` §7 and `docs/user-terms/WORK_ORDER_PROTOCOL.md` say.
- A Q&A round does not skip reading the rules it needs. If the round turns out to need a save, stop and say so; do not drop the block on a round that saves.
- Agents never drop the block on their own initiative.
