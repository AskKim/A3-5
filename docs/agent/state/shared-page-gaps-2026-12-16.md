SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — shared-page gaps, 2026-12-16

**Last-Edited Timestamp:** 2026-12-16
**Job:** SHARED-PAGE-GAPS-2026-12-16
**Branch:** `proof/shared-page-gaps-2026-12-16`, cut from fresh `origin/main` `799aa9f99f45acb44ac34daa956fed47dd08cb1b` and merged with fresh `origin/main` `3eda570f149b4463cdbdfb679b38b374493fbe2c` and `ea6e931f7fde2f4716599f0cc88b427c67dd8880` before queueing
**Chat and plan:** this seat's chat; no plan file — Casey's brief for Kim governs.

## PART 1 — FOR HUMANS

This docs-only pass fixes four shared-page gaps that were still true on fresh `origin/main` at
`799aa9f99`. No app code changed.

### Changed

- `docs/agent/MEMORY_JOGGER.md` — added the same fallback sentence already on
  `docs/agent/rules/START_AS_A_NEW_ASSISTANT.md`: on a fresh sandbox `npm run rules:load` can fail
  for want of a rules receipt, and `npx tsx scripts/agent-rules.ts --load` works and writes the same
  receipt. Added Bea's hour-marker rule (2026-12-16 08:10) in her words, and one short line that the
  free-model daily limit can stop several chats at once, the error names the time until reset, and
  on 2026-12-16 it reset about 08:45 Central.
- `docs/agent/team/CHANNEL.md` — removed the stale "assistant-side weekly logs are still unwritten"
  bullet and added a "What exists now" paragraph: assistant recovery logs live in the public
  `AskKim/Misc` repo under `logs/<assistant>/<ISO week>.md`, with their rules in
  [`logs/README.md`](https://github.com/AskKim/Misc/blob/main/logs/README.md): four weekly files,
  append only, sanitized digests, never read on a poll.
- `docs/agent/rules/START_AS_A_NEW_ASSISTANT.md` — added Bea's hour-marker rule in her words:
  "when a reply to Kim is the first one in a new Central-time hour, start it with a short hour
  marker such as `8am`; skip the marker when the chat is not moving."
- `docs/agent/state/shared-page-gaps-2026-12-16.md` — this page.
- `docs/README.md`, `docs/agent/README.md` and `docs/agent/team/LANDED.md` — index and landing rows.

### Sources

- Casey's brief for Kim, 2026-12-16.
- `docs/agent/rules/START_AS_A_NEW_ASSISTANT.md` line 76 for the `rules:load` fallback wording.
- `AskKim/Misc` `logs/README.md` for the recovery-log rules and path.
- Kim via Bea, 2026-12-16 08:10, for the hour-marker rule.

### Checks

- `npm run verify:decisions` — PASS
- `npm run audit:docs -- --check` — PASS
- `npm run verify:agent-doc-links` — PASS
- `npm run verify:gates` — PASS
- `npm run check:doc-claims` — PASS
- `git diff --check` — PASS

## PART 2 — FOR AI / DEVELOPERS

- Files changed: `docs/agent/MEMORY_JOGGER.md`, `docs/agent/team/CHANNEL.md`,
  `docs/agent/rules/START_AS_A_NEW_ASSISTANT.md`, `docs/agent/state/shared-page-gaps-2026-12-16.md`,
  `docs/README.md`, `docs/agent/README.md`, `docs/agent/team/LANDED.md`.
- No app code, test, gate, workflow, deploy file, prompt, budget, ceiling, decision row, keeper data,
  live origin or Kim's record was touched.
- No wire entry was signed; Casey signs for this seat.
- The recovery-log link points to the public `AskKim/Misc` repo `logs/README.md` on `main`.
- The branch is queued through the connected GitHub push route as a `queue-*` branch.
