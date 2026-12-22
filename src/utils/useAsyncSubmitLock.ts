/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Keeps the locked app shell connected to the shared submit-lock hook after the engine split.
 * PART 2 — FOR AI / DEVELOPERS: Boot-lock re-export shim for `src/App.tsx` pointing to `@engine/react/useAsyncSubmitLock`.
 */
export * from '@engine/react/useAsyncSubmitLock';
