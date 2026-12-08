SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Gemini / AI Studio / Antigravity platform delta

## PART 1 — FOR HUMANS

Gemini-family runners also read `AGENTS.md`. This page holds what only they need: the live-hosting reminder and a pointer to the handoff protocol.

## PART 2 — FOR AI / DEVELOPERS

Read [`docs/agent/HANDOFF_PROTOCOL.md`](../HANDOFF_PROTOCOL.md) before any plan, handoff, resume or clear request, and at the startup of a coding or handoff task — skip it, and `docs/agent/AGENT_READING_MAP.md`, on a pure read-only Q&A round (it holds the `PLANS:` line, claim, sync and landing-window rules, the handoff YAML schema, and the decision-ledger milestone). Home repo, **development copy** and framework-split caveat: [`AGENTS.md` §1 *Canonical Repository Home*](../../../AGENTS.md#1-system-rules-directive--canonical-references).

- **Background-wait yield turns:** When a command moves to the background and the runner harness requires ending the turn to wait for completion, batch any independent work first; when yielding, emit only a single terse wait line (for example, `Waiting on <task>.`) and omit the `ALIGNED` / `NOW` / `PLANS` / `STATUS` / `Need from you` blocks until the final reply.
- **Status lines get their own line:** Put a blank line before each opener line (`ALIGNED`, `PLANS:`, `EXISTING INCOMPLETE:`, `STATUS:`) and before each of `Verified:`, `Landed:`, and `Need from you:`, so each renders on its own line instead of wrapping into one paragraph.

## Live Hosting: Never Without A Request
- The lock — `release` and every branch a live site or installer serves, the Pages/release workflows and Pages source, the Bun-only manual `deploy-pages.yml`, and the owner-only tags and releases — is [`AGENTS.md` §8](../../../AGENTS.md#8-turn-end-handoff-line-required) and [`LIVE_HOSTING_AND_TOPOLOGY.md` § *Live hosting is off-limits*](../LIVE_HOSTING_AND_TOPOLOGY.md#live-hosting-is-off-limits-unless-the-request-says-otherwise-owner-decision); change it only when the current request names it, and a failing live-side check is reported, not repaired.
- **What only a Gemini reader adds:** AI Studio codes on `main` only, so a push trigger would publish half-finished work — never add one (`main` or `release`) without a request that names it, and a dev copy whose guard skips the deploy is not evidence the workflow is unused.
