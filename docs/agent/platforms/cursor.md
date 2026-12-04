SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Cursor platform delta

## PART 1 — FOR HUMANS

Cursor loads `.cursor/rules/project.mdc` on every request (`alwaysApply`); path-scoped rules sit beside it.

## PART 2 — FOR AI / DEVELOPERS

- Applies to Cursor inline, Ask and agent modes; the frontmatter above this file's body keeps it always-on.
- Path-scoped rules: `.cursor/rules/engine-and-features.mdc` and `.cursor/rules/android-wrapper.mdc`, each naming its `AGENTS.md` section.
- `AGENTS.md` is auto-loaded by Cursor, so this carrier adds only this delta.
