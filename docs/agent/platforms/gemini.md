SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Gemini / AI Studio / Antigravity platform delta

## PART 1 — FOR HUMANS

Gemini-family runners also read `AGENTS.md`. This page holds what only they need: the live-hosting reminder and a pointer to the work-order protocol.

## PART 2 — FOR AI / DEVELOPERS

Read [`docs/user-terms/WORK_ORDER_PROTOCOL.md`](../../user-terms/WORK_ORDER_PROTOCOL.md) before any plan, work order, resume or clear request, and at the startup of a coding or work-order task — skip it, and `docs/agent/rules/AGENT_READING_MAP.md`, on a pure read-only Q&A round or inside a lean AI Studio dev repo (where `aistudio-io/WO-COMMON.md` governs work orders). Home repo, **development copy** and framework-split caveat: [`AGENTS.md` §1 *Canonical Repository Home*](../../../AGENTS.md#1-system-rules-directive--canonical-references).

- **Status lines get their own line:** Put a blank line before each opener line (`ALIGNED`, `PLANS:`, `EXISTING INCOMPLETE:`, `STATUS:`) and before each of `Verified:`, `Landed:`, and `Need from you:`, so each renders on its own line instead of wrapping into one paragraph.

## AI Studio Platform Rules (lean dev repo only)

Moved out of `AGENTS.md` §0, which is capped: these bind **ONLY when `.ai-studio-slim-meta.json` exists in the repository root** — inactive on the main repo, where that file is absent. On the lean AI Studio dev repo all three are mandatory:

- **Import Fast-Boot (no feature edits requested):** This repo is already a pre-normalized React + Vite + TypeScript PWA on Node 22 + npm (`vite.config.ts` binds `0.0.0.0:3000` and auto-allows `.run.app` preview hosts when `.ai-studio-slim-meta.json` exists). On initial GitHub import with no feature request:
  1. Skip full import-migration audits, package installs, `npm run rules:load`, and missing `docs/*` reads; never edit boot-locked files (`src/main.tsx`, `src/App.tsx`, `index.html`).
  2. Ensure `.ai-studio-commit-count.json` matches `.ai-studio-slim-meta.json`'s `sourceSha` (create/reset with `count: 0` only if missing or mismatched), confirm `http://127.0.0.1:3000/` returns `200` (restart dev server only if unreachable), and read the Central clock (`TZ=America/Chicago date '+%Y-%m-%d %H:%M %Z'`).
  3. Reply ONLY with the three fast-boot lines (`ALIGNED` / `Ready: The Free Pedigree Project (port 3000).` / `NOW: <YYYY-MM-DD HH:MM CST|CDT>`) followed by `AI Studio Commit Count: <count> / 50`.
- **Protect `.ai-studio-slim-meta.json`:** NEVER delete, rename, move, or modify `.ai-studio-slim-meta.json`. The sync-back workflow depends on its `sourceSha` field to anchor true 3-way merges.
- **Additive Commit Counter (`.ai-studio-commit-count.json`):**
  - **Initial Load / Auto-Reset:** When the site is initially loaded in AI Studio — or if `.ai-studio-commit-count.json` does not exist at the repo root, or its recorded `sourceSha` does not match `sourceSha` inside `.ai-studio-slim-meta.json` — create (or overwrite) `.ai-studio-commit-count.json` with `{"sourceSha": "<sourceSha from .ai-studio-slim-meta.json>", "count": 0}`.
  - **On Every Commit:** Increment `count` by `1` in `.ai-studio-commit-count.json` (creating the file first if missing, initialized from `.ai-studio-slim-meta.json` and incremented to `1`) and include `AI Studio Commit Count: <count> / 50` in your reply. That counter line is the **one explicit exception to §0's reply-only fast-boot rule**: it goes after the three fast-boot lines and adds nothing else. If `count` reaches `40` or higher, add a short warning to sync back before hitting the 50-commit clone-depth limit.
  - Keep `.ai-studio-commit-count.json` in the repo root (it is excluded from the runtime sync-back whitelist and will not be merged into `main`).

## Live Hosting: Never Without A Request
- The lock — `release` and every branch a live site or installer serves, the Pages/release workflows and Pages source, the Bun-only manual `deploy-pages.yml`, and the owner-only tags and releases — is [`AGENTS.md` §8](../../../AGENTS.md#8-turn-end-handoff-line-required) and [`LIVE_HOSTING_AND_TOPOLOGY.md` § *Live hosting is off-limits*](../rules/LIVE_HOSTING_AND_TOPOLOGY.md#live-hosting-is-off-limits-unless-the-request-says-otherwise-owner-decision); change it only when the current request names it, and a failing live-side check is reported, not repaired.
- **What only a Gemini reader adds:** AI Studio codes on `main` only, so a push trigger would publish half-finished work — never add one (`main` or `release`) without a request that names it, and a dev copy whose guard skips the deploy is not evidence the workflow is unused.
