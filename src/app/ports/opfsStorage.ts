/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Lets the app keep archives and backups in the browser file system, where the browser allows it.
 * PART 2 — FOR AI / DEVELOPERS:
 * Cold store/vault storage capability port.
 *
 * The browser implementation stays in `src/storage/opfsStorage.ts`; the app layer owns that edge, so UI
 * components depend on this contract instead of importing a storage singleton directly. A host
 * shell or a test can substitute its own implementation at the composition layer without touching
 * the components.
 */
export * from '../../storage/opfsStorage';
