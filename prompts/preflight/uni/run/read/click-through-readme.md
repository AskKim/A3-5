# Click-Through Check Readme

**Step prompt:** `prompts/preflight/uni/run/click-through.md` · **Phase:** B · **Runs in:** Anti-Gravity or Freebuff

## Part 1: Plain-English Guide

Most of this project's checks look at screens: does this route render, does that layout fit, does this capability exist. None of them use the app the way a person does. This step does.

It finishes the first-run setup the way the screen recommends, adds a rabbit through the real form, reloads the page to confirm the rabbit is still there, then opens that rabbit, renames it, saves, and reloads again to confirm the new name survived. It runs against the same built files the app ships, in a real headless browser, so a save that only works in a test double fails here.

If the machine has no usable browser, the step does not pretend the journeys passed. It writes `BROWSER: BLOCKED`, counts that as a high finding, and the preflight's final report stays red until someone drives the journeys on a machine that has a browser. That is deliberate: "we could not check it" and "it works" are different answers.

## Part 2: Technical Reference

- **Gate:** `npm run verify:click-through` (`scripts/click-through-browser.ts`). Build-only: it reads `dist/` and launches headless Chromium, so it never sits inside `npm run verify` or `npm run verify:build`.
- **Shared harness:** `scripts/browser-harness.ts` holds the `dist/` server, launch flags, fontconfig fallback, decisive-error reader and Getting Started presses that `verify:reflow-browser` also uses. One copy, so both gates measure the same surface.
- **Journeys:** `first-run` (Getting Started → Home, titled `All Species`), `add-record` (`Add Rabbit` → name → `Save Rabbit` → reload → row still there), `edit-record` (row → `Edit Details` → rename → save → reload → new name still there). Each gets its own browser context; the service worker is blocked to avoid the precache race the reflow gate documents.
- **Exit codes:** `0` all journeys passed, `1` a journey failed (product finding), `2` no browser or no `dist/` (blocked measurement). Under `CI` a launch failure is a hard failure, because CI installs Chromium.
- **Missing browser is a finding:** the step writes `BROWSER: BLOCKED` plus `SCORE: 0`, a `CLICK-THROUGH: FLAG` triage line and `preflight-log --severity high=1`, so `npm run preflight:report -- --gate` exits 1. It is logged `completed` because the report exists and the measurement has a verdict — completed with an open HIGH, never a silent pass.
- **Install:** `npx playwright install chromium` downloads the binary without root; `--with-deps` adds the shared libraries and needs root (or an image that ships them).
- **Boundaries:** route geometry/reflow belongs to `verify:reflow-browser`/`a11y-check`; storage-engine parity belongs to `data-lifecycle`; CI parity belongs to `ci-guide`. This step owns task completion only.
- **Exit:** `OK [click-through] journeys=<n> high=<n>`, one dated `CLICK-THROUGH:` triage line, and one report at `prompts/preflight/uni/reports/click-through.md`.
