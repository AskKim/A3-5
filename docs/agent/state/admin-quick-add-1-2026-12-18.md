SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — Admin Quick Add (2026-12-18)

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

Findings page: [`docs/agent/findings/ADMIN_QUICK_ADD_1_2026-12-18.md`](../findings/ADMIN_QUICK_ADD_1_2026-12-18.md).

Work order `ADMIN-QUICK-ADD-1` adds an **Admin Quick Add** button on the Add Rabbit Record screen.
It belongs to the admin module, opens a small panel with 10 / 50 / 250 presets and a custom count,
and adds varied test rabbits with fresh seeds. Generated rows use `qadd-` animal ids and the
`admin-quick-add` tag; Clear removes only those rows and keeps the keeper's records. The optional
photo pack is a 263,429-byte same-origin JSON file with 8 varied JPEGs, downloadable from Admin →
Installer builds and cached in the browser for offline use; without it Quick Add still works with
text only and says so.

Backup and export keep generated rabbits as normal records because they save through the same
path as any rabbit and a backup should match what is in the workspace; Clear is the way to remove
them.

## PART 2 — FOR AI / DEVELOPERS

- **Base:** fresh `origin/main` `7a35e65e9`, branch `freebuff/3d56f59e483bf1b57191b504`.
- **Key files:** `src/domain/adminQuickAdd.ts`, `src/app/ports/adminQuickAdd.ts`,
  `src/components/AdminQuickAddButton.tsx`, `src/components/AnimalEditorModal.tsx`,
  `src/components/herd/HerdOverlays.tsx`, `src/app/moduleHiderIds.ts`,
  `src/components/AdminInstallerBuildsPage.tsx`, `src/app/ports/storageStress.ts`,
  `public/quick-add/quick-add-photo-pack.json`.
- **Ownership:** `MODULE_MOUNTED_PANELS.admin` includes `AdminQuickAddButton`; the keeper build
  stubs it and `MODULE_BUILD_PAYLOADS.admin` (`['quick-add']`) removes the pack. The button also
  checks `isAppRouteEnabled('admin')` at runtime.
- **Clear:** `selectQuickAddRows` requires both the `qadd-a-...` id shape and the tag for animals,
  and a matching generated animal id plus tag for photos/care logs; it never selects keeper rows
  even if a keeper row has a `qadd-` id or copied tag. Clear uses the existing active adapter through
  `getStorageStressAdapter()` and calls `onAfterClear` to refresh the snapshot.
- **Checks:** `npx tsc --noEmit` passed; focused 5 files / 61 tests passed; `npm run build`,
  `verify:chunks` (boot 25 chunks / 1,213 KiB, unchanged budget), `verify:hidden-omission`,
  `verify:modules`, `verify:module-hidability`, `verify:active-adapter`, `verify:layers`,
  `verify:readmes`, `verify:structure`, `verify:inventory`, `verify:licence` passed.
- **Pack:** 263,429 B (257.25 KiB) / 8 photos; not in PWA precache; same-origin fetch allowed by
  CSP `connect-src 'self'`; cached under `pedigree.adminQuickAdd.photoPack.v1`.
- **Docs:** findings page, this state page, rows in `docs/agent/README.md` and `docs/README.md`,
  `src/components/README.md`, `src/domain/README.md`, `src/app/ports/README.md`,
  `docs/agent/PHONE_TEST_LIST.md`, and wire entry in `docs/agent/team/wire/chats.md`.
- **Housekeeping:** the plan `docs/plans/workorder-admin-quick-add-1.yaml` and its claim file
  `docs/plans/claims/workorder-admin-quick-add-1.json` are released and removed on finish; scratch
  logs `.npm-ci.pid`, `.tmp-build.log`, `.tmpimg/`, `.pw-install.*` and temp pack scripts are
  removed; pre-existing kept `scratch/`, `proof/`, `out/` and other chats' worktrees are untouched.
