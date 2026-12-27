SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# NET-ROW-72-1 — Developer Sync Outbox says 0 ops while queued ops exist

## PART 1 — FOR HUMANS

After the network came back and work was queued offline, Developer's Sync Outbox showed 0 ops while 11 ops were waiting. Reload Sync Outbox State then showed the 11 ops. This is open and not fixed.

## PART 2 — FOR AI / DEVELOPERS

**Date:** 2026-12-27
**Status:** open, not fixed.
**Repo:** `AskKim/A3-5`, base `origin/main` `1ad7b214b`
**Build walked:** dev preview, `/build.json` `entry: "dev"`, `dev: true`, `appVersion` `0.1.0-alpha.4`, `builtAt` `2026-12-27T02:45:46.659Z`, `commit` `1ad7b214`, `repoHead` `1ad7b214`, `repoDirty: false`.
**Device and screen:** Cloud preview browser, Chrome/158 UA, viewport 390 × 844 (phone) and 1280 × 900 (desktop), fresh profile, one tab, same-origin Vite dev preview.
**Walk page:** [`../state/SHAPE-72-NETWORK-ROWS-2026-12-26.md`](../state/SHAPE-72-NETWORK-ROWS-2026-12-26.md)

## What happens

Shape 72 ordering 2: the network was cut, more than one save was queued offline, and the network was restored.

- IndexedDB `pedigree_sync_v1.sync_outbox` held 11 ops with 11 unique `op_id`s (`logical_counter` 1 to 11). An earlier pass held 5 ops when the same screen was checked.
- Developer → Runtime & Sync → `Sync Outbox, Cloud Gate & Native Events` showed `0 ops · 0 conflicts · 0 events` and inside `Delta Sync Outbox / Conflicts 0 ops · 0 conflicts`.
- The panel also showed `Cloud App-Folder Sync: Disabled (opt-in)` and `Backup Sync Folder: Not connected`.
- Pressing `Reload Sync Outbox State` then showed `11 ops · 0 conflicts · 0 events` and `Delta Sync Outbox / Conflicts 11 ops · 0 conflicts`.

The keeper is shown an empty outbox while saved work is waiting in it. This is the same screen behavior recorded in job 48 as `QUEUE-STALE-1`; this page keeps it under the shape 72 defect id.

## Not fixed

No code was changed. The panel initializes its live count from the (empty) cloud-sync prop and only reloads counters after the manual `Reload Sync Outbox State` button; see `src/components/DevelopmentScreen.tsx`. The missing keeper-build drain transport recorded as `QUEUE-STUCK-1` to `QUEUE-STUCK-8` is separate and still reports queued ops as not sent.
