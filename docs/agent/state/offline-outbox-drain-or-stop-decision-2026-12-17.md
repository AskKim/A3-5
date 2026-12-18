SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Offline outbox drain or stop decision — state — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

The job 48 cloud-browser walk (`docs/agent/findings/NETWORK_BACK_AFTER_QUEUE_CLOUD_WALK_2026-12-17.md`) and the defect-job outcome page (`docs/agent/state/queue-stuck-1-8-outcome-2026-12-17.md`, landed `2f64f5ba2`) show that in the keeper build the outbox is a local change log, not an automatic send queue. `p2p-sync` and `cloud-sync` are hidden and the Sync panel is stubbed out, so no drain transport is reachable and Cloud App-Folder Sync stays disabled by default. Queued offline operations stay in IndexedDB `pedigree_sync_v1.sync_outbox` after the network returns and the switch is turned off, and QUEUE-STALE-1, QUEUE-STALE-2 and QUEUE-UI-3 stay recorded.

Kim has since given her leaning in the Buffy thread, recorded in `AskKim/buffy` `ideas/keeper-outbox-design-2026-12-17.md` (commit `b93e9f718`). The hard row now carries that leaning instead of the open drain-or-clear-or-stop question:

- The keeper gets settings rather than a hard stop, possibly more than one: one to turn the outbox on or off, and one to see and clear it, each with good description text in keeper words.
- Default prune after 30 days, keeper can change it, because of memory, with a line that older devices have less room.
- Two gentle timed notices when offline a long while, and a third by situation if storage pressure or failed saves appear; all easy to dismiss and never blocking; the third offers fixes and encourages a real backup.
- The warning must say it is not data loss yet. A purge keeps the phone's data, but the keeper needs a fresh cloud backup next time.
- The phone must track how likely stale data is to overwrite current data.
- This area needs aggressive testing from many angles.

- **Row updated:** `decision-offline-outbox-drain-or-stop` (tier `hard`) in `src/domain/humanAttentionRegister.ts`, in the Decisions section; the ask text now carries Kim's leaning and the `note` links the ideas page path in the AskKim/buffy repo.
- **Evidence:** [`docs/agent/findings/NETWORK_BACK_AFTER_QUEUE_CLOUD_WALK_2026-12-17.md`](../findings/NETWORK_BACK_AFTER_QUEUE_CLOUD_WALK_2026-12-17.md), anchors unchanged.
- **No code changed:** no application code, copy, gate, rule, prompt, scorecard, deploy file, budget, ceiling, `verify:*` threshold or protected folder was edited.

## PART 2 — FOR AI / DEVELOPERS

- **Register row:** `decision-offline-outbox-drain-or-stop`, tier `hard`, in `HUMAN_REGISTER_SECTIONS` → `decisions`, after `decision-offline-switch-stops-updates`.
- **Evidence anchors:** `all 16 outbox operations queued by 8 offline items stayed in IndexedDB` and `QUEUE-UI-3` in `docs/agent/findings/NETWORK_BACK_AFTER_QUEUE_CLOUD_WALK_2026-12-17.md`.
- **Leaning source:** `AskKim/buffy` `ideas/keeper-outbox-design-2026-12-17.md` (commit `b93e9f718`); the row carries it in `action`, `doneWhen` and `note`.
- **Checks:** `npm run verify:human-register`, `npm run owner:queue`, `npm run verify:gates`, `npm run verify:landing-tree`, `npm run audit:docs -- --check`, `npm run verify:agent-doc-links` and `npm run verify:wire-index`.
- **Related pages:** `docs/agent/state/queue-stuck-1-8-outcome-2026-12-17.md`, `docs/agent/findings/NETWORK_BACK_AFTER_QUEUE_CLOUD_WALK_2026-12-17.md`.
