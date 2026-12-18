SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — `NETWORK-GAIN-LOSS-1-H` first-visit page ignores later controllerchange (2026-12-18)

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

A first visit boots with no service worker. The first worker claims the page, and that claim replaces nothing, so the page must not reload. Later, when an update waits and the keeper applies it, the new worker takes over the page. That takeover replaces the first worker, so the page must reload once.

Before this fix, `attachControllerChangeReloadGuard` captured `bootedWithController` once at startup. A page that booted with no worker ignored every later `controllerchange`. The update stayed on "applying" until the 10 second timeout and showed `Update did not finish. Try again or reload the page.`

The guard now remembers that the page has a controller after the first claim. The first claim still does not reload. A later takeover reloads once. Pages that booted with a controller behave as before.

## PART 2 — FOR AI / DEVELOPERS

- **Defect:** `NETWORK-GAIN-LOSS-1-H` from `docs/agent/findings/NETWORK_EDGE_CASES_2026-12-17.md` (idea 1).
- **Code anchor:** `src/storage/pwaUpdateManager.ts` `attachControllerChangeReloadGuard`.
- **Fix commit:** `92edddd1e` — `fix(network): reload on later controllerchange after first claim (NETWORK-GAIN-LOSS-1-H)`.
- **Red-first failing check:** `src/storage/__tests__/controllerChangeReloadGuard.test.ts` — `reloads once when a waiting worker takes over after a first claim (NETWORK-GAIN-LOSS-1-H)` failed before the fix with `expected "vi.fn()" to be called 1 times, but got 0 times` (reload called 0 times). The existing first-claim test was narrowed to one `controllerchange` event, because a second event is a later takeover.
- **Checks:** focused suites `controllerChangeReloadGuard.test.ts`, `pwaUpdateManager.test.ts`, `pwaUpdateRemainder.test.ts`, `updateApplyRecovery.test.ts`, `es2018AndPwaUpdate.test.ts` — 5 files, 55 tests pass; `npx tsc --noEmit` exit 0.
- **Behaviour kept:** a page that booted with a controller still reloads exactly once on takeover; a first claim on a page that booted with none still does not reload.
- **Files edited:** `src/storage/pwaUpdateManager.ts`, `src/storage/__tests__/controllerChangeReloadGuard.test.ts`, `docs/plans/workorder-network-gain-loss-1.yaml`, this page, README rows in `docs/README.md` and `docs/agent/README.md`, wire entry in `docs/agent/team/wire/chats.md` + `INDEX.md`.
- **Not touched:** rows I–V and the physical-phone row in the work order; gates, ceilings, scorecard, master prompt, boot-locked files and the live repo.
