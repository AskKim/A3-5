SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Offline outbox drain or stop decision — state — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

The job 48 cloud-browser walk (`docs/agent/findings/NETWORK_BACK_AFTER_QUEUE_CLOUD_WALK_2026-12-17.md`) and the defect-job outcome page (`docs/agent/state/queue-stuck-1-8-outcome-2026-12-17.md`, landed `2f64f5ba2`) show that in the keeper build the outbox is a local change log, not an automatic send queue. `p2p-sync` and `cloud-sync` are hidden and the Sync panel is stubbed out, so no drain transport is reachable and Cloud App-Folder Sync stays disabled by default. Queued offline operations stay in IndexedDB `pedigree_sync_v1.sync_outbox` after the network returns and the switch is turned off, and QUEUE-STALE-1, QUEUE-STALE-2 and QUEUE-UI-3 stay recorded.

One hard owner row now asks Kim to choose: should the keeper get a reachable way to drain or clear the offline outbox, or should the app stop queueing when no transport exists? The defects are recorded and no code changed.

- **Row added:** `decision-offline-outbox-drain-or-stop` (tier `hard`) in `src/domain/humanAttentionRegister.ts`, in the Decisions section.
- **Evidence:** [`docs/agent/findings/NETWORK_BACK_AFTER_QUEUE_CLOUD_WALK_2026-12-17.md`](../findings/NETWORK_BACK_AFTER_QUEUE_CLOUD_WALK_2026-12-17.md).
- **No code changed:** no application code, copy, gate, rule, prompt, scorecard, deploy file, budget, ceiling, `verify:*` threshold or protected folder was edited.

## PART 2 — FOR AI / DEVELOPERS

- **Register row:** `decision-offline-outbox-drain-or-stop`, tier `hard`, in `HUMAN_REGISTER_SECTIONS` → `decisions`, after `decision-offline-switch-stops-updates`.
- **Evidence anchors:** `all 16 outbox operations queued by 8 offline items stayed in IndexedDB` and `QUEUE-UI-3` in `docs/agent/findings/NETWORK_BACK_AFTER_QUEUE_CLOUD_WALK_2026-12-17.md`.
- **Checks:** `npm run verify:human-register`, `npm run owner:queue`, `npm run verify:gates`, `npm run verify:landing-tree`, `npm run audit:docs -- --check` and `npm run verify:agent-doc-links`.
- **Related pages:** `docs/agent/state/queue-stuck-1-8-outcome-2026-12-17.md`, `docs/agent/findings/NETWORK_BACK_AFTER_QUEUE_CLOUD_WALK_2026-12-17.md`.
