SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Claude Code platform delta

## PART 1 — FOR HUMANS

Claude Code reads `CLAUDE.md`, not `AGENTS.md`, so its primer embeds the engine digest; this page adds the few Claude-specific notes.

## PART 2 — FOR AI / DEVELOPERS

- Claude Code auto-loads `CLAUDE.md` only; open `AGENTS.md` for the full rules before a non-trivial edit.
- The web target is ES2018. Store pure calendar dates as `"YYYY-MM-DD"` strings and compute offsets with `Date.UTC(y, m, d + offset)`.
- Never edit `/prompts/` files without a request that names them.
