SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — Shared timings page (TIMINGS-PAGE-1)

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

The shared timings page moved out of A3-5. It now lives in `AskKim/buffy`
`agent/TIMINGS.md` (main, commit `c3f57f64f`). Kim ruled that the page is a Buffy team page,
not load-bearing for A3-5 or for non-Buffy agents. A3-5 no longer holds a copy of it.

The `verify:timings` check was dropped with the page. `scripts/verify-timings.ts`, its test, its
`package.json` script, its `scripts/gates.json` entry, its CI step and its `scripts/README.md`
row are gone. The workflows are their own source of truth for crons.

## PART 2 — FOR AI / DEVELOPERS

- **New home:** `AskKim/buffy` `agent/TIMINGS.md` on main, commit `c3f57f64f`, with the recap
  row corrected: each assistant's scheduled recap sits just before their own reset, and resets
  differ per assistant. Do not copy its content back into A3-5.
- **Removed from A3-5:** `docs/agent/rules/TIMINGS.md`, `scripts/verify-timings.ts`,
  `src/domain/__tests__/timingsPage.test.ts`, and the `verify:timings` entry in `package.json`,
  `scripts/gates.json`, `.github/workflows/ci.yml` and `scripts/README.md`.
- **Pointers rewired** to `AskKim/buffy` `agent/TIMINGS.md`:
  `docs/agent/MEMORY_JOGGER.md`, `docs/agent/team/CHANNEL.md`, `docs/agent/README.md`,
  `docs/README.md` and `docs/agent/findings/TIMINGS_RULE_FRESH_EYES_2026-12-18.md`.
- **Not changed:** the master prompt and every other rule page.
- **Checks:** `npm run verify:gates`, `npm run verify:agent-doc-links` and the focused tests.
