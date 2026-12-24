/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Turns a save notice into the offline truth sentence when the app is not
 * effectively online.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * App-layer helper shared by store actions and UI screens. It reuses `getEffectiveOnlineStatus()`
 * from `src/storage/storageProtection` and never copies the connectivity rule.
 */
import {
  clearStorageFullKnown,
  getEffectiveOnlineStatus,
} from '../storage/storageProtection';

/** The online and offline forms of one save notice, both taken from the same rule. */
export interface LocalSaveNoticeStates {
  online: string;
  offline: string;
}

/**
 * Pure form of `localSaveNotice`: returns the online and offline sentences together so docs can
 * show both without reading live connectivity.
 */
/** Count the sentence endings in a notice: a `.`, `!` or `?` run followed by whitespace or the
 * end of the text. Dots inside decimals, version numbers and `.ICS` are not sentence endings. */
function countSentences(message: string): number {
  return (message.trim().match(/[.!?]+(?=\s|$)/g) ?? []).length;
}

export function localSaveNoticeStates(message: string, offlineMessage?: string): LocalSaveNoticeStates {
  let offline: string;
  if (offlineMessage) {
    offline = offlineMessage;
  } else {
    const notice = message
      .replace(/[.\s]+$/, '')
      .replace(/ logged$/i, ' saved')
      .replace(/^logged\b/i, 'Saved');
    offline =
      countSentences(message) > 1
        ? `${notice}. Saved on this device only. Not sent.`
        : `${notice} on this device only. Not sent.`;
  }
  return { online: message, offline };
}

/**
 * Keeps an online save notice unchanged. When the app is not effectively online, says the work
 * stays on this device and was not sent, in the same words as the care-log notice.
 */
export function localSaveNotice(message: string, offlineMessage?: string): string {
  const states = localSaveNoticeStates(message, offlineMessage);
  clearStorageFullKnown();
  return getEffectiveOnlineStatus() ? states.online : states.offline;
}
