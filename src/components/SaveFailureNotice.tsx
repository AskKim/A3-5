/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: When a save fails, this short line stands next to the control that was
 * tapped: "Not saved. Open the warning." It takes the keeper to the full message in the banner at
 * the top of the page. Before this, a keeper scrolled down a long screen saw nothing at all.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * One helper, mounted once per save area (see `SaveFailureScope` in `./saveFailureScope`). The store
 * reports the failure; this component draws it in the
 * area that owns the action, and only in that area, so the line is never duplicated and never
 * drawn above the keeper's screen. Wording and weight match the animal editor's own save alert,
 * which already does this correctly.
 *
 * It sticks to the bottom of the viewport *inside its own area* (`sticky bottom-2`): an area can
 * hold its save control at the top and a long list under it, so a line in normal flow at the end
 * of the area can still be under the fold. Sticky keeps the line in the area where the save was
 * made and in front of the keeper at the same time, without covering the page header.
 */
import { useSyncExternalStore } from 'react';
import {
  getSaveFailureNotice,
  subscribeSaveFailureNotice,
} from '../app/saveFailureNoticeStore';
import { saveFailureScopeFor, type SaveFailureScope } from './saveFailureScope';

const BANNER_SELECTOR = '[data-save-failure-banner]';

/** Scrolls the full message into view and focuses it, so the buttons are one tap away. */
function focusSaveFailureNotice(): void {
  const banner = document.querySelector<HTMLElement>(BANNER_SELECTOR);
  if (!banner) return;
  banner.scrollIntoView?.({ block: 'center' });
  banner.focus();
}

export function SaveFailureNotice({ scope }: { scope: SaveFailureScope }) {
  const notice = useSyncExternalStore(subscribeSaveFailureNotice, getSaveFailureNotice);
  if (!notice || saveFailureScopeFor(notice.action) !== scope) return null;

  return (
    <div
      role="alert"
      className="save-failure-line z-(--z-sticky) p-3 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-base font-medium text-[var(--workspace-ink)] shadow-sm"
    >
      Not saved.{' '}
      <button
        type="button"
        onClick={focusSaveFailureNotice}
        className="underline font-semibold break-words"
      >
        Open the warning
      </button>
    </div>
  );
}
