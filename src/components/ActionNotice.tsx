/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The short confirmation that sits beside the button the keeper just used.
 * Success is sage with a tick; a real error is terracotta with a warning and stays until dismissed.
 * PART 2 — FOR AI / DEVELOPERS: Presentational companion to `useActionNotice`. The caller owns the
 * notice state and the pause flag, so the same component works in Bench, breeding and chore rows.
 */

import { AlertTriangle, CheckCircle2, X } from 'lucide-react';
import type { ActionNoticeState } from '@utils/useActionNotice';

export interface ActionNoticeProps {
  notice: ActionNoticeState | null;
  onDismiss: () => void;
  className?: string;
}

export function ActionNotice({ notice, onDismiss, className = '' }: ActionNoticeProps) {
  if (!notice) return null;
  const isSuccess = notice.tone === 'success';
  return (
    <div
      role={isSuccess ? 'status' : 'alert'}
      aria-live={isSuccess ? 'polite' : 'assertive'}
      data-notice-tone={notice.tone}
      className={`rounded-xl border px-3 py-2 text-xs flex flex-wrap items-center justify-between gap-2 ${
        isSuccess
          ? 'bg-[var(--workspace-sage-tint)] border-[var(--workspace-sage)] text-[var(--workspace-ink)]'
          : 'bg-[var(--workspace-terracotta-tint)] border-[var(--workspace-terracotta)] text-[var(--workspace-ink)]'
      } ${className}`}
    >
      <span className="inline-flex items-start gap-2 min-w-0 flex-1">
        {isSuccess ? (
          <CheckCircle2
            className="w-4 h-4 text-[var(--workspace-sage)] shrink-0 mt-0.5"
            aria-hidden="true"
          />
        ) : (
          <AlertTriangle
            className="w-4 h-4 text-[var(--workspace-terracotta)] shrink-0 mt-0.5"
            aria-hidden="true"
          />
        )}
        <span className="font-medium break-words">{notice.message}</span>
      </span>
      <button
        type="button"
        onClick={onDismiss}
        className="min-h-[44px] min-w-[44px] px-2 -my-1 rounded-lg border border-current/20 text-[11px] font-semibold inline-flex items-center justify-center gap-1 hover:bg-[var(--workspace-surface)]/60"
      >
        <X className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Dismiss</span>
      </button>
    </div>
  );
}

export function GoogleSignInNotice() {
  return (
    <div
      role="note"
      className="rounded-xl border border-[var(--workspace-terracotta)] bg-[var(--workspace-terracotta-tint)] p-2 text-xs"
    >
      <b>This copy needs your Google client ID before Google sign-in will work.</b>
      <br />
      Paste it below to connect. The rest of the app works without it.
    </div>
  );
}
