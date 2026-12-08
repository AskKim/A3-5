SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# GitHub Copilot platform delta

## PART 1 — FOR HUMANS

Copilot reads `.github/copilot-instructions.md` plus path-scoped instruction files; this page notes what is Copilot-only.

## PART 2 — FOR AI / DEVELOPERS

- Applies to Copilot Chat, inline completions and code review.
- Path-scoped rules live in `.github/instructions/engine-and-features.instructions.md` and `android-wrapper.instructions.md`; each names the `AGENTS.md` section that binds it.
- **Inline Completions Are Exempt:** on an inline-completion or review surface that cannot emit a chat reply, skip the `ALIGNED` / `PLANS:` / `STATUS:` / `Need from you:` protocol rather than faking it — [`AGENTS.md` §7](../../../AGENTS.md#7-chat-title-status-line-required) omits it there too.
