SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Windsurf platform delta

## PART 1 — FOR HUMANS

Windsurf truncates long rule files, so its carrier is generated to stay small.

## PART 2 — FOR AI / DEVELOPERS

- Windsurf caps `.windsurfrules` at 6,000 B; the generator fails any digest-plus-delta carrier above that, so keep this delta short.
- No path-scoped rules here: `AGENTS.md` stays the rulebook.
