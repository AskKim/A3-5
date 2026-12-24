/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Checks how much space the browser really allows before the app relies on it.
 * PART 2 — FOR AI / DEVELOPERS:
 * Storage probe/quota measurement capability port.
 *
 * The browser implementation stays in `src/storage/storageProbes.ts`; the app layer owns that edge, so UI
 * components depend on this contract instead of importing a storage singleton directly. A host
 * shell or a test can substitute its own implementation at the composition layer without touching
 * the components.
 */
export * from '../../storage/storageProbes';
