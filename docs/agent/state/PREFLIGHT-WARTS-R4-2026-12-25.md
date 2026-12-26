SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Preflight warts — row R4 (2026-12-25 order, run 2026-12-26)

**Last-Edited Timestamp:** 2026-12-26

**Row:** `R4` of `AskKim/staging` `plans/workorder-preflight-warts-2026-12-25.yaml` (agent config, HIGH 1 / MED 3 / INFO 6), Bo-approved part only. Bo's decision (quoted in `plans/workorder-preflight-warts-2026-12-25-decisions.md`): "R4: the claim-protocol needle and invariant may be added to scripts/verify-agent-config.ts. The `AGENTS.md` trim is NOT approved and stays held." The source report `prompts/preflight/uni/reports/agent-optimization-audit.md` is gitignored (`.gitignore:46`) and was not present on this machine.

**Base:** `AskKim/A3-5` `main` `e0e8b3dc3`.

## PART 1 — FOR HUMANS

### Change

Added one invariant to `scripts/verify-agent-config.ts`: `id: 'claim'`, label `Plan claim protocol`, needle `claimed=<n>`. Nothing else in the tree changed. `AGENTS.md` was not edited; its trim stays held. No human-queue row was added here for that trim; the decisions file sends the held `AGENTS.md` trim to the human queue, and this run skipped it.

### Proof

- Before: `npm run verify:agent-config` exited 0 with 15 invariants.
- After: `npm run verify:agent-config` exited 0 with 16 invariants, the new `claim` invariant included.
- Negative proof: temporarily removing `claimed=<n>` from `docs/agent/rules/ENGINE_DIGEST.md` made the gate fail with `docs/agent/rules/ENGINE_DIGEST.md — Plan claim protocol missing ("claimed=<n>")`; the file was restored and the gate passed again.
- `npm run regen:agent-config -- --check` — PASS (11 generated files current).
- `npm run verify:agent-doc-links` — PASS.
- `npm run verify:live-docs` and `npm run audit:docs -- --check` — PASS with this page and its two index rows.

### Limits

- The gate checks presence of the needle only; it does not compare claim-protocol wording across copies.
- The delta-only primers (`GEMINI.md`, `FREEBUFF.md`, `.cursor/rules/project.mdc`) do not carry the needle and are still held only to `canonical` and `rules-load`, as before.
- The source report was not present, so its INFO observations could not be copied; none changed source.

## PART 2 — FOR AI / DEVELOPERS

**Why the needle:** the old `claim` invariant was removed with the retired `npm run plans:claim` command in `e41e35f0a` (`PLANS-RUN-DROP-1`). The live claim protocol now uses per-chat claim files under `AskKim/staging` `claims/`, and the `PLANS:` startup line's `claimed=<n>` count is the only report of live holds on the wire. The gate's remaining `protocol` invariant checked only `PLANS: mine=`, so a copy could drop `claimed=<n>` and still pass.

**What fails now:** any full-rule file or the engine digest that loses `claimed=<n>` fails `verify:agent-config` with `Plan claim protocol missing ("claimed=<n>")`. The `claim` invariant sits in `INVARIANTS` next to `protocol` and is applied to `fullTargets` like the others.

**Change surface:** `scripts/verify-agent-config.ts` only, plus this page and its rows in `docs/README.md` and `docs/agent/LIVE_DOCS.txt`, and the wire claim request in `docs/agent/team/wire/chats.md` (with rebuilt `INDEX.md`). The staging claim file was requested on the wire because a work chat cannot push `AskKim/staging`.
