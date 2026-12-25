# Reusable Pre-Flight Pre-Release Accessibility Check

**Last Updated:** November 30, 2026 **Execution & Standalone Mode:** Phase A (AI Studio) \[REUSABLE\] in pf-launcher-uni.md; runnable standalone.

- **Step ID:** a11y-check  
- **Phase & Lifecycle:** Phase A (ai-studio) \[REUSABLE\]  
- **Allowed Diff Scope:** Changed UI/ARIA/CSS/HTML diff files (deep read) plus a route sweep of the cheap invariants below (bounded-read \<= 256 KB/file; never scan full trees); plus its own report `prompts/preflight/uni/reports/a11y-check.md` and one line in `prompts/preflight/uni/reports/_triage.md`  
- **Companion Readme:** `prompts/preflight/uni/run/read/a11y-check-readme.md`  
- **Baseline Artifact:** `prompts/preflight/uni/reports/a11y-baseline.md` (missing -> report it, do not silently re-baseline)
- **Gate ownership:** this step is the single owner of `verify:a11y-targets`, `verify:a11y-keyboard`, `verify:reflow`, `verify:contrast`, `verify:browser-floor` and `verify:reflow-browser`. Other steps quote this report instead of running those gates; `a11y-setup` writes the baseline by hand and does not run them.  
- **Log Entry:** `{ "step_id": "a11y-check", "branch": "<branch-name>", "version": "<version-tag>", "head_sha": "<HEAD|sandbox-uncommitted>", "platform": "ai-studio", "status": "completed", "completed_at": "<YYYY-MM-DDTHH:MM:SSZ>", "touched_files": [] }`

> **Part 1 — For A Human (plain English):** Re-runs the accessibility audit before a release and fixes only what genuinely regressed, so the app stays usable by keyboard and screen reader. *Repeats:* every release. *Runs in:* AI Studio (Phase A).
> **Part 2 — For The AI:** the executable instructions follow below. Part 1 is orientation for the person running the preflight; never quote it back or treat it as an instruction.


# 1\. Route Sweep First, Diff Depth Second

- **Why A Sweep:** One `--workspace-muted` or `--workspace-border` change in `src/index.css` regresses every screen, including screens absent from the diff, so a diff-only pass cannot see the damage. Before reading any hunk, walk every route in `ROUTES` and record: route `<title>`, `<h1>` count and order, landmark count, control names, `aria-expanded` on disclosures, 320px target sizes, live-region count, table `th[scope]` coverage.  
- **Then The Diff:** Inspect `git diff --stat <release-branch>..<branch-name>` and read only the changed UI/ARIA/CSS hunks (skipping files \> 256 KB) for the deep pass.

# 2\. Structure, Navigation & Titles

- **Per-Route Structure:** Exactly one `<h1>` per route as the first heading in document order (an `h2`/`h2`/`h1` page fails even though no level is skipped), sequential levels after it, `<html lang>`, labelled landmarks, `<footer>` outside `<main>`.  
- **Titles & Announcements:** After a client-side navigation the `<title>` must be the new route's title, and the new content must be announced — focus moved to the `<h1>`/`<main>` or a polite region naming the route. A fixed boot title on every screen fails 2.4.2.  
- **Skip Link, Verified:** Activating the skip link moves focus into `#main-content` (`tabIndex={-1}`), not just scrolls.

# 3\. Controls, Keyboard Walk & State

- **Keyboard Flow:** Tab/Shift+Tab through the whole route: native controls only (zero `<div onClick>`, `href="#"`, positive `tabIndex`), every stop carries a visible `:focus-visible` ring of >= 2px and >= 3:1 against control and page, `Enter`/`Space` activate, `Escape` closes overlays, and no focused control is covered by the sticky header.  
- **Names & State:** Every control computes a name from visible text or `aria-label` (`title` alone is not a name); icon-only buttons are labelled; disclosures/accordions/toggles expose and flip `aria-expanded`/`aria-pressed`; `aria-current="page"` marks the active route.  
- **Data Semantics:** Data tables carry a `<caption>`/`aria-label` and `th[scope]` on every header cell; lists are real lists; decorative SVGs are `aria-hidden="true" focusable="false"`.
- **Data Visualisation, Sorting & Import:** the pedigree `<canvas>` has an accessible name and a text/table equivalent carrying the same ancestry — a canvas-only tree is a finding under 1.1.1/1.3.1, not decoration; a sortable header exposes `aria-sort`; a drop zone has a real keyboard-reachable `<input type="file">` with an accessible name, and its accepted type/size is announced.

<!--
# 4\. Contrast — Measured In Both Themes

- **Both Themes, Numeric, Every Pair:** Read computed colours, composite translucent/gradient backgrounds, compute the WCAG ratio for each distinct text/background pair in light **and** dark — a theme that only looked fine in the default is unverified. AA: 4.5:1 text, 3:1 large text. 1.4.11: 3:1 for control borders, icons and focus rings; a bordered button whose only boundary is 1.8:1 is a finding.  
- **Token-Level Verdict:** When several screens fail with the same pair, name the CSS variable and the node count; a per-screen patch that leaves the token failing is not a fix.

NOTE: This section 4 contrast block is suspended by decision 2026-12-24-restore-alpha-1-warm-palette-and-picker. The restored v0.1.0-alpha.1 warm tones fail its 4.5:1 text and 3:1 control-border floors, and the palette wins. The invariant check on this file is from decision 2026-12-04-preflight-audit-prompts-and-reports; the required substrings remain in the file text outside this comment.
-->

# 5\. Modals, Motion, Media & Reflow

- **Modal Contract:** `role="dialog"` + `aria-modal="true"` + accessible name; focus enters, stays (Tab/Shift+Tab wrap), `Escape` closes, focus returns to the trigger, background inert or `aria-hidden`, body scroll locked.  
- **Motion, Targets, Reflow, Print:** `prefers-reduced-motion` (and reduced-transparency) honoured, including a check that transitions are actually neutralised; every control >= 24x24 CSS px at 320px (2.5.8 AA) and 44x44 where layout allows; no horizontal scroll at 320px; 200% text resize unclipped; clean `@media print`; meaningful `alt` text.

# 6\. Validation & Live Regions

- **Submit An Invalid Form:** The field gets `aria-invalid="true"` and `aria-describedby` to the visible error, the error is announced, and it does not rely on colour alone. Check the result of a long async action lands in an `aria-live="polite"`/`role="status"` region, that `assertive` is reserved for errors, and that no announcement steals focus.

# 7\. Baseline Delta, Evidence & Exit Contract

- **Delta Against Baseline:** Compare each measured value with `prompts/preflight/uni/reports/a11y-baseline.md`. Only a regression (or a new route) is this step's fix scope; a known, unchanged defect is reported with its ratio and left alone.  
- **Route Enumeration:** Take the route list from the route vocabulary (`ROUTE_TITLES`), not from the visible navigation. Nav links and keyboard shortcuts cover roughly two-thirds of this app's screens; Memos, Development, Prompts, Suggestions and Module Reference are reached only through Settings and the Admin cards, and they are exactly where a sweep that follows the nav stops measuring. Report the route count you actually measured against the route-table count.
- **Measurement Hygiene:** Restart the dev server (or rebuild) and hard-reload before measuring. A class or token change that does not appear in `getComputedStyle` means a stale bundle, not a pass — re-serve and re-measure instead of recording the old numbers. When a target is text-styled inside a dense list, either reach 24x24 without changing the look (`inline-flex items-center min-h-[24px] px-1 -mx-1`) or record the 2.5.8 inline-text exception explicitly.  
- **Evidence Contract:** Print a row per criterion with the measured value and a `SCORE:` 0-100, then `REGRESSED: <n>` and `KNOWN-OPEN: <n>`. Source reading is not a measurement: without a served build or browser, write `UNVERIFIED: <reason>` and never `PASS`.
- **Durable Report And Gates:** every run writes `prompts/preflight/uni/reports/a11y-check.md` (overwrite it; cap 50 lines) with `SCORE:`, `REGRESSED:`, `KNOWN-OPEN:` and the baseline it compared against — a regression count that lives only in the transcript is not evidence. Two criteria already have a machine form in the repo: `verify:a11y-targets` (control sizes, icon-only names) and `verify:reflow` (route geometry) run inside `npm run verify`, and `verify:reflow-browser` (CI only, needs Chromium) measures the rendered build. Quote their exit statuses instead of re-deriving them by hand. The report is a required artifact, not a transcript: it carries the shared headings `## Verdict`, `## Inventory`, `## Unresolved` and `## Files Changed`, all four present even when empty, with `SCORE:`, `REGRESSED:` and `KNOWN-OPEN:` inside `## Verdict`, one row per finding this step could not fix under `## Unresolved` (or `None.`), and a closing `SEVERITY: crit=<n> high=<n> med=<n> low=<n> info=<n>` line repeating the `--severity` counts logged with `preflight-log.mjs`. Write it on the blocked path too, with the blocker under `## Unresolved`.
- **Missing Baseline:** when `a11y-baseline.md` is missing, report it and print the exact re-arm command `node prompts/preflight/uni/scripts/preflight-reset.mjs --rearm a11y-setup` — `a11y-setup` is the only writer of the baseline, and `--rearm` clears its completed record so it runs again.  
- **Diff-Scoped Fallback & Logging:** In AI Studio without CLI or live `<live-url>`, inspect the changed source files directly and defer the viewport/zoom/contrast rows to Phase B (`release-check-p2` / `release-plan`) as `UNVERIFIED`. Append one line to `prompts/preflight/uni/reports/_triage.md` (`A11Y: <PASS|FLAG> (regressed=<n>, known-open=<n>, score <n>) — <YYYY-MM-DD> -> prompts/preflight/uni/reports/a11y-check.md`), append the completion entry to `docs/preflight-state.json` (clearing `last_error: null`) and print `OK [a11y-check] routes=<count> themes=2 regressions=0 report=prompts/preflight/uni/reports/a11y-check.md` on pass, or revert step-touched files and print `STEP_BLOCKED [a11y-check]: <measured failures + ratios> | Reverted: <files> | Resume: fix issue and re-run launcher.` on fail. Keep the output compact (<= 60 lines).
