/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Lets a screen read text aloud with the device's own speech engine, without reaching into browser code itself.
 * PART 2 — FOR AI / DEVELOPERS:
 * Read Aloud capability port.
 *
 * The browser implementation stays in `src/storage/readAloud.ts`; the app layer owns that edge, so UI
 * components depend on this contract instead of importing a storage singleton directly. A host
 * shell or a test can substitute its own implementation at the composition layer without touching
 * the components.
 */
export * from '../../storage/readAloud';
