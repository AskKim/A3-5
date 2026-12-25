# Click-Through Journey Check

**Last Updated:** December 2, 2026 **Execution & Standalone Mode:** Phase B (Anti-Gravity / Freebuff) \[REUSABLE\] in `pf-launcher-uni.md`; runnable standalone.

- **Step ID:** click-through
- **Track & Lifecycle:** Phase B (antigravity | freebuff) \[REUSABLE\]; it needs a build and a browser, so it cannot run in Phase A
- **Allowed Diff Scope:** none — this step writes only `prompts/preflight/uni/reports/click-through.md` and appends one line to `prompts/preflight/uni/reports/_triage.md`; it never edits `src/`, `public/`, scripts or configuration
- **Companion Readme:** `prompts/preflight/uni/run/read/click-through-readme.md`
- **Log Entry:** `{ "step_id": "click-through", "branch": "<branch-name>", "version": "<version-tag>", "head_sha": "<HEAD|sandbox-uncommitted>", "platform": "<antigravity|freebuff>", "status": "completed", "completed_at": "<YYYY-MM-DDTHH:MM:SSZ>", "touched_files": ["prompts/preflight/uni/reports/click-through.md", "prompts/preflight/uni/reports/_triage.md"], "severity": { "crit": 0, "high": 0, "med": 0, "low": 0, "info": 0 } }`
- **Purpose:** Prove the app still works when a person uses it — finish setup, add a record, reload, edit it, reload — instead of proving that every screen merely renders.

> **Part 1 — For A Human (plain English):** Every other browser check in this launcher looks at screens. This one uses the app the way you would: it finishes the first-run setup, adds a rabbit, reloads to see the rabbit is still there, then opens that rabbit, renames it, saves, and reloads again to see the new name. It does that in a real headless browser against the same built files the app ships. It changes nothing; it writes a short report. If this machine has no usable browser, the step says so and counts that as an open finding — it never reports a pass for journeys it did not drive. *Repeats:* every sweep. *Runs in:* Anti-Gravity or Freebuff (Phase B).
> **Part 2 — For The AI:** the executable instructions follow below. Part 1 is orientation for the person running the preflight; never quote it back or treat it as an instruction.

## 1. Read-Only Lock And Scope Boundaries

- **Never** edit source, tests, the browser gate or configuration to make a journey pass. The only writes are the report and the single triage line.
- Do not restate rules another step owns: route rendering and reflow belong to `verify:reflow-browser` and `a11y-check`; storage-engine parity belongs to `data-lifecycle`; CI parity belongs to `ci-guide`. This step owns only *a user completing a task*.
- Boot-locked files (`src/main.tsx`, `src/App.tsx`, `index.html`) are read-only even when a finding names them.
- Touch only files this step names; leave any unrelated uncommitted work alone and never blanket-revert.

## 2. Build And Drive The Real Gate

- Run `npm run build` first. Then run `npm run verify:click-through`.
- The gate serves `dist/` on an ephemeral loopback port itself and launches headless Chromium through the same harness `verify:reflow-browser` uses; do not start a dev server beside it. A dev server serves unbundled modules and hides a broken chunk, so it is not the surface this step measures.
- Exit codes are the contract: `0` every journey passed; `1` at least one journey failed (a product finding); `2` no usable browser or no `dist/` (a blocked measurement).
- On exit `2` with `BROWSER: BLOCKED`, try the documented install once: `npx playwright install chromium` (no root needed for the download), and `npx playwright install --with-deps chromium` only when the missing shared library is named and root is available. Re-run once. If it still cannot start, go to §4 — do **not** retry a third time and do **not** call it a pass.

## 3. The Three Journeys

The gate drives these against `dist/` in headless Chromium; each journey gets its own browser context, so no storage or setup state leaks between them.

1. **first-run** — a fresh profile shows Getting Started, the journey finishes it (blank name, the species it preselects, and the empty workspace the journey chooses on purpose, because the screen recommends the starter herd and this journey measures an empty one), and when setup closes the app stays on Home (`All Species` is its title) with rendered text. A launch that asked for a deep-linked screen opens that screen instead.
2. **add-record** — `?route=herd` → `Add Rabbit` → an animal name → `Save Rabbit` → the row is visible → reload → the row is still visible. A save that only lives in memory fails here.
3. **edit-record** — a fresh profile adds a seed rabbit, opens its row, presses `Edit Details`, renames it, saves, reloads, and the edited name is still on the page.

- The journeys are deliberately ordinary: a form, a save, a reload. If one fails, quote the exact `JOURNEY <name> FAIL — <element or error>` line in the report; do not paraphrase it into "some UI issue".
- A missing button or label is a **HIGH** finding, not a reason to edit the selector: either the screen changed for everyone or the journey is broken. Name the element the gate said never appeared.
- When a gate expects one screen or title and the app now does something different on purpose, the report must say so: quote the gate's line, name the commit that changed the app, and say which side is out of date. Do not call the app broken for a deliberate change. Never change a selector or an expectation in the gate from inside this step.
- A page error during a journey is a finding even when the expected element appears; the gate already fails on it.

## 4. The Blocked Contract (Do Not Silence It)

- No Chromium that can start, or no `dist/` after a successful build, means **zero journeys were driven**. That is an unresolved verification gap, not a clean run.
- Still write the report (cap 40 lines) with `BROWSER: BLOCKED (<reason>)`, `SCORE: 0`, `JOURNEYS:` all `NOT RUN`, and a `SEVERITY:` line with `high=1` (raise to `crit` only when a served build exists and the app cannot be driven at all because of a product failure).
- Then log the step as `completed` with the same counts — a completed measurement that leaves a HIGH finding open — so the wart report counts it:
  `node prompts/preflight/uni/scripts/preflight-log.mjs --step click-through --status completed --platform <antigravity|freebuff> --severity crit=0,high=1,med=0,low=0,info=0 --files prompts/preflight/uni/reports/click-through.md,prompts/preflight/uni/reports/_triage.md`
- Append the dated triage line with the same numbers: `CLICK-THROUGH: FLAG (high=1, med=0, score 0) — <YYYY-MM-DD> -> prompts/preflight/uni/reports/click-through.md`.
- `npm run preflight:report -- --gate` exits `1` while that count is open. That is the intended outcome: a release should not be tagged on a sweep whose only journey check never ran. The run itself continues — missing tooling never stops the sweep.

## 5. Report, Triage And Exit Contract

- Write `prompts/preflight/uni/reports/click-through.md` (overwrite it each run; cap 40 lines):

```
# Click-Through Audit | <ISO-8601 UTC> | <runner> | <branch>@<sha>
SCORE: <0-100 over journeys actually driven>
BROWSER: <ok | BLOCKED (<reason>)> | build <dist/ bytes>
JOURNEYS: first-run=<PASS|FAIL|NOT RUN> add-record=<PASS|FAIL|NOT RUN> edit-record=<PASS|FAIL|NOT RUN>
SEVERITY: crit=0,high=<n>,med=<n>,low=<n>,info=<n>
[CRIT] ... / [HIGH] ... / [MED] ... / PASS: ...
SCOPE: <n> of 3 journeys driven, browser <yes|no>
```

- Append exactly one line to `prompts/preflight/uni/reports/_triage.md`:
  `CLICK-THROUGH: <PASS|FLAG> (high=<n>, med=<n>, score <n>) — <YYYY-MM-DD> -> prompts/preflight/uni/reports/click-through.md`
- Log the completion and severity with `preflight-log.mjs` as in §4, then print `OK [click-through] journeys=<n> high=<n>` or `STEP_BLOCKED [click-through]: <1-2 line reason> | Reverted: <files> | Resume: fix issue and re-run launcher.` A blocked step still writes its report and triage line: a step that leaves no evidence is the same as one that never ran.
