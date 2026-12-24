/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Lets the app keep its workspace in a folder the owner chooses, where the
 * browser allows it.
 * PART 2 — FOR AI / DEVELOPERS:
 * Cloud app-folder sync capability port.
 *
 * The browser implementation stays in `src/storage/cloudAppFolderSync.ts`; the app layer owns that
 * edge, so UI components depend on this contract instead of importing the storage module directly.
 * A host shell or a test can substitute its own implementation at the composition layer without
 * touching the components.
 */
export * from '../../storage/cloudAppFolderSync';
