SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Architecture pass template

## PART 1 — FOR HUMANS

A pass looks for three things: something broken, something built but never connected, and something
connected but not working as it should. It runs in rounds over one layer at a time, and each round hands
the next one a short list. This page is the whole routine: where to look, what counts as a finding, how
to write it down, how to prove a fix, and how to close.

It adds those four things and nothing else. The gates, the guardrails, the browser look and the plan
schema already exist; the page points at them.

## PART 2 — FOR AI / DEVELOPERS

### What this page adds, and what to read instead

- Gates, guardrails, launcher steps and the report contract: [`FULL_SWEEP_RUNBOOK.md`](../../agent/rules/FULL_SWEEP_RUNBOOK.md). Run them; do not restate them.
- Read order for any coding task: [`AGENT_READING_MAP.md`](../../agent/rules/AGENT_READING_MAP.md). The layers: [`../../ARCHITECTURE.md`](../../../ARCHITECTURE.md) and [`../knowledge/05-engine-features-app.md`](../../knowledge/05-engine-features-app.md).
- What past sweeps already ruled out: [`SWEEP_ALREADY_RULED_OUT.md`](./SWEEP_ALREADY_RULED_OUT.md). Read it before reporting, so a round does not re-solve a settled one.
- Settled choices: [`../decisions/decisions.json`](../../decisions/decisions.json). A finding that contradicts a live row is a finding against the row, and the row wins until the owner changes it.
- What each screen reads and writes: [`SITE_FIELD_GUIDE.md`](../../agent/findings/SITE_FIELD_GUIDE.md), a dated snapshot — re-check it.
- Plan file, claim and row schema: [`WORK_ORDER_PROTOCOL.md`](../../agent/rules/WORK_ORDER_PROTOCOL.md), [`PLAN_LIFECYCLE.md`](../../agent/rules/PLAN_LIFECYCLE.md).

This page adds the layer order, the finding bar, the record shape, the proof and the round close.

### 1. The order a pass takes the layers

One layer per round, in this order. Stop a round when the layer is done; never carry a half-layer into
the next.

1. **Boot and entry** — `src/main.tsx`, `src/App.tsx`, `index.html`, `src/domain/bootEntryLocks.ts`. Does it boot cold, from a deep link, and with storage empty? The files are lock-guarded: a finding here is reported, never edited.
2. **Composition root** — `src/app/`: the route table, `moduleHiderIds.ts`, ports and store wiring. Is every route reachable, registered once, and tied to a module id?
3. **Domain** — `src/domain/`: pure logic, zero DOM. Is each calculator reachable from a screen, and are its inputs written by something?
4. **Storage and bridge** — `src/storage/`, `src/native/`, `@engine/bridge/*`: one adapter contract, migrations, quota, and the fallback path.
5. **Engine and features** — `src/engine/`, `src/features/`: no domain term in engine, no sibling import in features. Check the seam, not the internals.
6. **Screens** — `src/components/`: each screen's reads and writes against [`../contracts/store-contract.md`](../../contracts/store-contract.md), plus its empty, loading and error states.
7. **Build output** — `npm run build`, then `verify:chunks` and `verify:hidden-omission`: hidden modules, chunk weights, precache, prerendered pages.

A first pass starts at 1. A later round starts where the last one ended unless a fix touched boot.

### 2. What counts as a finding

A finding is a fact about this tree that costs a keeper something now or will, and that a named file can
fix. Four tests: it is true here; a person or a gate can reach it; the fix is code, a test or a doc
line; and no decision row or ruled-out entry already settles it.

**Counts:**

- A screen reads `settings.foo` that no action ever writes, so the control shows a default and saves nothing. Seen on the screen and in its store slice.
- A domain module imports `window` or a React hook, so it cannot be tested alone or moved to `@engine/*`.

**Does not count:**

- A style or naming preference with no behaviour behind it.
- A feature the roadmap or a decision row defers on purpose ([`../../ROADMAP.md`](../../../ROADMAP.md)).
- A console error already named as tunnel or CSP noise in [`platforms/freebuff.md`](../../agent/platforms/freebuff.md) §4.1.
- Anything listed in [`SWEEP_ALREADY_RULED_OUT.md`](./SWEEP_ALREADY_RULED_OUT.md) or closed in [`COVERAGE_DARK_LINES.md`](./COVERAGE_DARK_LINES.md): link the entry, do not re-litigate it.

### 3. How to record a finding

One block per finding, in the plan file that fixes it — one row per finding, schema in
[`WORK_ORDER_PROTOCOL.md`](../../agent/rules/WORK_ORDER_PROTOCOL.md). Four lines, in this order:

```
Symptom:  what a person sees, or what a gate reports.
Where:    file:line, route, and the width it was seen at.
Fix:      the smallest change that removes the symptom.
Simple:   the obvious small fix, and why it is not enough (only when a bigger fix is proposed).
```

- The symptom is observable, not a theory: "the ADG dash is green on a no-gain row", not "the tone logic feels off".
- "Smallest fix" is the fewest files that remove the cause, not the smallest diff that hides it.
- A fix bigger than the obvious one must carry the `Simple:` line. Without it, the finding is sent back, not reviewed.
- One finding, one row, one commit. Group a round's findings by layer, not by file.

### 4. How to prove a fix

A fix is proved when all four hold, and the report says them in one sentence:

- **The check** — the narrowest command that fails without the fix: a test file by name, a gate, a typecheck. Never "the full suite is green".
- **The screen** — the route the fix changed, opened in a browser.
- **The width** — phone and desktop (390 and 1280 unless the order names others), console open, no new error.
- **The sentence** — one line that says what was seen. Rule: `AGENTS.md` §5.4. Shape: "Opened `/growth/` at 390 and 1280: the axis ends at 98 days under the newest point, and a single-weigh row shows a grey dash."

A green gate alone is not the proof, and a screenshot with no console check is half a look.

### 5. How to close a round

1. Land the round's fixes in one landing (`AGENTS.md` §8, [`LANDING_WINDOW.md`](./LANDING_WINDOW.md)). Unlanded findings are invisible to the next chat.
2. Delete every plan file the round finished and release its claim ([`PLAN_LIFECYCLE.md`](../../agent/rules/PLAN_LIFECYCLE.md)).
3. Write the next round's start as at most five lines: `layer — symptom — file — next check`. Anything not taken moves to [`../plans/suggestions-backlog.md`](../../plans/suggestions-backlog.md) or is dropped.
4. Close with: the layer covered, findings in and out (counts only), what was fixed and proved, and those five lines.

### What this must not become

No score, dashboard, new gate, schema, severity scale or tool. `verify:gates` and `npm run verify`
already decide pass or fail; a pass decides what to fix next, and the plan files are its only record.
If a round needs something that is not here, say so in its closing report instead of adding it.
