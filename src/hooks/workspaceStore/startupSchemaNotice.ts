/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The warning about a database written by a newer app belongs in the same banner
 * as other startup trouble, but it must not behave like one: a real error must still win, dismissing
 * one must not silently swallow the other, and the warning is back on the next launch because the risk
 * is still there.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The banner's precedence rule, pure so it can be tested without a store: `resolveBannerMessage`
 * decides what one banner slot shows, and `resolveBannerDismissal` decides what a single Dismiss press
 * clears. The store keeps the real error and the startup schema notice in separate state and composes
 * them through these two functions, so `errorMessage` stays the error channel and the schema notice can
 * never be overwritten by an unrelated error and lost for the session.
 */

/** What the one visible error/notice slot should show right now. */
export function resolveBannerMessage(input: {
  errorMessage: string | null;
  schemaNotice: string | null;
  schemaNoticeDismissed: boolean;
}): string | null {
  if (input.errorMessage) return input.errorMessage;
  if (input.schemaNotice && !input.schemaNoticeDismissed) return input.schemaNotice;
  return null;
}

/**
 * One Dismiss press clears what is on screen and nothing else: a live error first, and when no error
 * is showing, the schema notice. The notice is never persisted as dismissed, so a database that is
 * still newer than the build warns again on the next launch.
 */
export function resolveBannerDismissal(hasVisibleError: boolean): {
  clearError: boolean;
  dismissSchemaNotice: boolean;
} {
  return hasVisibleError
    ? { clearError: true, dismissSchemaNotice: false }
    : { clearError: false, dismissSchemaNotice: true };
}
