/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The app's door to the saved display preferences (text size, Barn Sunlight, Calm Interface).
 * PART 2 — FOR AI / DEVELOPERS: @app port that re-exports the storage module so UI components do not import storage singletons directly.
 */
export {
  DISPLAY_PREFS_CHANGE_EVENT,
  getScopedDisplayPrefsStorageKey,
  readDisplayPrefs,
  updateDisplayPrefs,
} from '../storage/displayPrefsStorage';
