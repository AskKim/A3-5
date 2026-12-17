SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Offline switch update decision — state — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

The job 44 walk (`docs/agent/findings/OFFLINE_SWITCH_BUILD_UPDATE_2026-12-17.md`) showed that Manual App Offline Mode does not stop the app updating on the reload path. With the switch on and build B deployed, a reload at `/settings/` updated the app from build A to build B and auto-reloaded it (`OFFLINE-BUILD-UPDATE-ON-1`). With the switch still on, a stale-shell 404 on Developer forced a `?fresh=` reload from build B to build C (`OFFLINE-STALE-FRESH-RELOAD-ON-1`). With the switch off the app updated exactly once.

One hard owner row now asks Kim to choose: should the switch stop the app updating and reloading on a new build (gate the service worker and reload paths), or should its on-screen promise say that an update can still arrive? The two defect ids are recorded and no code changed.

- **Row added:** `decision-offline-switch-stops-updates` (tier `hard`) in `src/domain/humanAttentionRegister.ts`, in the Decisions section.
- **Evidence:** [`docs/agent/findings/OFFLINE_SWITCH_BUILD_UPDATE_2026-12-17.md`](../findings/OFFLINE_SWITCH_BUILD_UPDATE_2026-12-17.md).
- **No code changed:** no application code, copy, gate, rule, prompt, scorecard, deploy file, budget, ceiling, `verify:*` threshold or protected folder was edited.

## PART 2 — FOR AI / DEVELOPERS

- **Register row:** `decision-offline-switch-stops-updates`, tier `hard`, in `HUMAN_REGISTER_SECTIONS` → `decisions`, after `decision-backup-branches-and-screenshot-rule`.
- **Evidence anchors:** `the done condition is NOT met on the reload path` and `OFFLINE-STALE-FRESH-RELOAD-ON-1` in `docs/agent/findings/OFFLINE_SWITCH_BUILD_UPDATE_2026-12-17.md`.
- **Checks:** `npm run verify:human-register`, `npm run owner:queue`, `npm run verify:gates`, `npm run verify:landing-tree`, `npm run audit:docs -- --check` and `npm run verify:agent-doc-links`.
- **Related pages:** `docs/agent/state/offline-switch-build-update-2026-12-17.md`, `docs/agent/findings/OFFLINE_SWITCH_BUILD_UPDATE_2026-12-17.md`.
