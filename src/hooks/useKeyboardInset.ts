/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Keeps the keyboard-height helper reachable while the locked app entry still
 * points here.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Re-export shim for `src/hooks/useKeyboardInset.ts` -> `src/utils/useKeyboardInset.ts`.
 * `src/App.tsx` is SHA-256 locked in `BOOT_ENTRY_LOCK_CHECKSUMS` and imports `./hooks/useKeyboardInset`,
 * so this shim remains until a sanctioned boot-file update.
 */
export * from '../utils/useKeyboardInset';
