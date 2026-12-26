/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The exact install tap line and the note that takes the bar's place under the header.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * One copy set for candidate (b), shared by the banner, header button and Settings install card.
 * The note stays in the page flow inside <main> (or the Settings card), never fixed over the header;
 * the install banner swaps it in for the bar it explains, so two install panels never show at once.
 */
import { X } from 'lucide-react';

export const ANDROID_INSTALL_PROMPT_LINE =
  'Installing the app adds it to your Home screen and helps this browser keep your herd. It also works offline. The browser can still clear its storage, so keep an exported backup.';
export const IPHONE_INSTALL_LINE =
  'Tap Share, then Add to Home Screen. Opening from the icon helps Safari keep your herd; Safari clears site data for a tab it has not seen for about 7 days. It also works offline. Safari can still clear its storage, so keep an exported backup.';
export const ANDROID_INSTALL_MENU_LINE =
  'Open the browser menu and choose Install app (or Add to Home screen → Install). Installing helps Chrome keep your herd and works offline. The browser can still clear its storage, so keep an exported backup.';

export function InstallTapNotice({
  line,
  onDismiss,
}: {
  line: string;
  onDismiss: () => void;
}) {
  return (
    <div
      role="status"
      className="w-full mx-auto max-w-xl flex items-start gap-2 rounded-xl border border-(--workspace-border) bg-(--workspace-surface) p-2.5 text-xs text-(--workspace-ink) shadow-lg"
    >
      <p className="flex-1">{line}</p>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss install note"
        title="Dismiss install note"
        className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-lg p-1 text-(--workspace-muted) hover:bg-(--workspace-subtle) sm:min-h-0 sm:min-w-0"
      >
        <X className="w-3.5 h-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}
