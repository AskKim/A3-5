/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Keeps the locked app shell connected to the shared accessible-dialog hook after the engine split.
 * PART 2 — FOR AI / DEVELOPERS: Boot-lock re-export shim for `src/App.tsx` pointing to `@engine/react/useAccessibleDialog`.
 */
export * from '@engine/react/useAccessibleDialog';
