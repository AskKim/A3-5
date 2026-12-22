SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# ALIGN-RULES-3 — Landing Authority pinned to the clean wording — 2026-12-22

**Last-Edited Timestamp:** 2026-12-22
**Job:** `ALIGN-RULES-3`. Replace the double-negative Landing Authority heading in `AGENTS.md:171` with the clean wording, and update the two gates that still pinned the old claim first, so they pin the new sentence instead.
**Base:** fresh `origin/main` `fa6dd1296`. `DOCS-TRUTH-1` had already rewritten the bullet body in `AGENTS.md` there; that body is kept word for word.
**Rule pages untouched:** `docs/agent/rules/LANDING.md` and `prompts/master_system_prompt.md` already say the truth and were not edited.

## PART 1 — FOR HUMANS

All three parts landed in one commit:

1. **`scripts/verify-agent-config.ts:175`** — the `landing` invariant now requires `Landing Authority` and the new sentence `land through the Merge Train: push a `queue-*` branch and run `npm run land`; no one pushes to `main``. Its statement pattern now requires `no one pushes to `main`` instead of `may commit, push and merge`. Check shape, label and failure messages are unchanged.
2. **`docs/decisions/decisions.json`** — gated row `2026-12-04-agent-protocol-doc-pins` now pins `land through the Merge Train: push a `queue-*` branch and run `npm run land`; no one pushes to `main`` in place of `may commit, push and merge to `main``. No row was added; no other row changed.
3. **`AGENTS.md:171`** — heading is now, verbatim: **Landing Authority — land through the Merge Train: push a `queue-*` branch and run `npm run land`; no one pushes to `main`.** The rest of the bullet is word for word as it stood on `fa6dd1296`; no other `AGENTS.md` bullet was touched.

The `landing` invariant also applies to the digest primers that embed `docs/agent/rules/ENGINE_DIGEST.md`, so that digest's Landing Authority line now carries the same clean sentence and `npm run regen:agent-config` regenerated its primers (`CLAUDE.md`, `.github/copilot-instructions.md`, `.windsurfrules`, `.clinerules`, `.roorules`, `.roo/rules/project.md`) plus the reading map and platform findings ledgers. Without that, the gate would fail on those copies.

`AGENTS.md` is 22,966 B, under the 24,000 B cap with more than 1,000 B headroom.

## PART 2 — FOR AI / DEVELOPERS

- Edited: `scripts/verify-agent-config.ts:175-176` (gate needle and statement), `docs/decisions/decisions.json:725` (existing gated row pin), `AGENTS.md:171` (heading only), `docs/agent/rules/ENGINE_DIGEST.md:19` (digest copy of the rule), and the generated primers/ledgers from `npm run regen:agent-config`.
- Checks: `npm run verify:agent-config`, `npm run rules:load`, `npm run verify:decisions`, `npm run verify:wire`.
- No source, test, feature, ceiling, `vite.config.ts`, `release`, `deploy-pages.yml` or Pages source changed. No new tests.
