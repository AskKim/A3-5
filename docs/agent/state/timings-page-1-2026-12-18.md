SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — Shared timings page (TIMINGS-PAGE-1)

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

The shared timings page is now a rule page in A3-5 at `docs/agent/rules/TIMINGS.md`. It names the
rhythms every assistant shares: poll timer, wake events, what every poll reads, claim heartbeat,
Merge Train wait, scheduled repo jobs and the human-facing rhythm. The memory jogger and the channel
page now say the wire and the Dev chat box are read at every poll, and the wake-by-mail recipe is
marked intended and untested. A new check, `verify:timings`, fails when a cron or the land-queue
triggers in the page disagree with `.github/workflows/`, or when a source path the page names is
gone.

## PART 2 — FOR AI / DEVELOPERS

- **Source:** `AskKim/staging` commit `21098b15e`, `staging/agent-timings/TIMINGS.md` (final page)
  and `REVIEW_DECISIONS.md` (Bo's calls and landing steps).
- **Landed files:**
  - `docs/agent/rules/TIMINGS.md` — the final page with the SPDX header lines; row added to
    `docs/agent/README.md`.
  - `docs/agent/MEMORY_JOGGER.md` — one line naming the shared timings page; the wire and Dev chat
    box line now says "read at every poll".
  - `docs/agent/team/CHANNEL.md` — the "couple of times a day" line rewritten to every poll; the
    wake-by-mail recipe heading and opening line marked intended, untested.
  - `scripts/verify-timings.ts` (`npm run verify:timings`) — compares every section 5 cron and the
    land-queue `queue-*` push trigger and `*/5 * * * *` cron against `.github/workflows/`, and fails
    when a repo path named in backticks in the page is gone. Wired into `package.json`,
    `scripts/gates.json`, `.github/workflows/ci.yml` and `scripts/README.md`.
  - `src/domain/__tests__/timingsPage.test.ts` — focused suite for the guard: real page passes;
    cron drift, missing scheduled workflow, land-queue trigger drift and a gone named path fail.
- **Not changed:** master prompt, ceilings and scorecard. **Gates changed:** landing commit `1c3a2b517` added `verify:timings` to `scripts/gates.json` and `.github/workflows/ci.yml`.
- **Checks:** `npm run verify:timings`, the focused vitest suite, `npm run verify:gates` and
  `npm run verify:agent-doc-links`.
