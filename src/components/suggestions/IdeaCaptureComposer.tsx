/** @license SPDX-License-Identifier: AGPL-3.0-or-later */
/**
 *
 * PART 1 — FOR HUMANS: The idea capture composer: draft input, validation, add and cancel actions and save status.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Presentational component module; state and handlers stay in its host or hook.
 */

import { Check, Lightbulb, X } from 'lucide-react';
import React, { memo, useEffect, useId, useRef, useState } from 'react';
import type { AdminSuggestionsServices } from '../../domain/adminPluginTypes';
import { type CapturedIdeaEntry, MAX_CAPTURED_IDEA_LENGTH, MIN_CAPTURED_IDEA_LENGTH, sanitizeIdeaInput } from '../../domain/suggestionsBacklog';
import { useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
import { CLASSES, fieldLengthHint } from './shared';

export interface IdeaCaptureComposerProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenRecoveryBackups?: () => void;
  services: AdminSuggestionsServices;
  onIdeaSaved: (result: {
    entry: CapturedIdeaEntry;
    ideas: CapturedIdeaEntry[];
    truncated: boolean;
  }) => void;
}

/**
 * Isolated composer component so typing in the idea input never re-renders the
 * master suggestion backlog or pending ideas list.
 */
export const IdeaCaptureComposer = memo(function IdeaCaptureComposer({
  isOpen,
  onClose,
  onOpenRecoveryBackups,
  services,
  onIdeaSaved,
}: IdeaCaptureComposerProps) {
  const inputId = useId();
  const helpId = useId();
  const submitLock = useAsyncSubmitLock({ postSettleCooldownMs: 200 });
  const {
    ideasBacklog,
    storageFullBannerMessage,
    isQuotaExceededError,
    reportStorageWriteFailure,
  } = services;
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const isMountedRef = useRef(true);

  const [draftText, setDraftText] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const raf = window.requestAnimationFrame(() => {
      textareaRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(raf);
  }, [isOpen]);

  if (!isOpen) {
    return null;
  }

  const trimmedLen = draftText.trim().length;
  const isOverLimit = draftText.length > MAX_CAPTURED_IDEA_LENGTH;

  const handleCancel = () => {
    setDraftText('');
    setFormError(null);
    onClose();
  };

  const submitSuggestion = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const check = sanitizeIdeaInput(draftText, MAX_CAPTURED_IDEA_LENGTH);
    if (!check.ok) {
      setFormError(check.error);
      return;
    }

    await submitLock.runLocked(async () => {
      try {
        const result = await ideasBacklog.save(draftText);
        if (!isMountedRef.current) return;
        setDraftText('');
        setFormError(null);
        onIdeaSaved(result);
        onClose();
      } catch (err) {
        // Surfaced to user via setFormError when still mounted.
        if (!isMountedRef.current) return;
        if (isQuotaExceededError(err)) {
          reportStorageWriteFailure('save idea', err);
          setFormError(storageFullBannerMessage);
          return;
        }
        setFormError(
          err instanceof Error
            ? err.message
            : 'Could not save idea to offline storage. Try freeing space or exporting existing ideas.'
        );
      }
    });
  };

  return (
    <section aria-label="Capture New Suggestion Idea" className="bg-[var(--workspace-surface)] border border-[var(--workspace-sage)] rounded-2xl p-5 sm:p-6 space-y-4">
      <div className={CLASSES.j}>
        <div className={CLASSES.m}>
          <h2 className="font-display text-lg font-semibold text-[var(--workspace-ink)] flex items-center gap-2">
            <Lightbulb className={CLASSES.k} aria-hidden="true" />
            <span>Capture New Idea</span>
          </h2>
          <p id={helpId} className="text-xs text-[var(--workspace-muted)]">
            Entries are sanitized (HTML stripped/escaped, whitespace normalized, max{' '}
            {MAX_CAPTURED_IDEA_LENGTH.toLocaleString()} characters) and saved offline to your
            ongoing pending ideas list.
          </p>
        </div>

        <button
          type="button"
          onClick={handleCancel}
          aria-label="Close new idea form"
          className="min-h-[44px] min-w-[44px] sm:min-h-[44px] sm:min-w-[36px] rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] inline-flex items-center justify-center text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      <form onSubmit={(e) => void submitSuggestion(e)} className="space-y-3">
        <div>
          <label htmlFor={inputId} className="sr-only">
            Describe your suggestion or feature idea
          </label>
          <textarea
            ref={textareaRef}
            id={inputId}
            rows={4}
            value={draftText}
            maxLength={MAX_CAPTURED_IDEA_LENGTH + 200}
            aria-describedby={helpId}
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            onChange={(e) => {
              setDraftText(e.target.value);
              if (formError) setFormError(null);
            }}
            placeholder="Describe a workflow improvement, bug fix, or domain feature idea..."
            className="w-full rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] px-3.5 py-2.5 text-sm text-[var(--workspace-ink)] placeholder:text-[var(--workspace-muted)]/80 leading-relaxed"
          />
          <p className="mt-1 text-[11px] text-[var(--workspace-muted)] tabular-nums">
            {fieldLengthHint(draftText, MAX_CAPTURED_IDEA_LENGTH + 200)}
          </p>
        </div>

        {formError && (
          <div role="alert" className={`${CLASSES.c} space-y-2`}>
            <p>{formError}</p>
            {formError === storageFullBannerMessage && onOpenRecoveryBackups && (
              <button type="button" onClick={onOpenRecoveryBackups} className="min-h-11 sm:min-h-[44px] max-w-full px-2.5 py-1 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-[11px] font-semibold">
                Open Recovery &amp; Backups
              </button>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className={`font-mono text-[11px] tabular-nums ${ isOverLimit ? 'text-[var(--workspace-terracotta)] font-semibold' : CLASSES.l }`} >
            {draftText.length.toLocaleString()} / {MAX_CAPTURED_IDEA_LENGTH.toLocaleString()} chars
            {isOverLimit ? ' (will be trimmed cleanly on save)' : ''}
          </span>

          <div className={CLASSES.i}>
            <button
              type="button"
              onClick={handleCancel}
              disabled={submitLock.isSubmitting}
              className="min-h-[44px] sm:min-h-[44px] flex-1 sm:flex-initial px-4 py-2 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold text-[var(--workspace-ink)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitLock.isSubmitting || trimmedLen < MIN_CAPTURED_IDEA_LENGTH}
              aria-busy={submitLock.isSubmitting}
              className="min-h-[44px] sm:min-h-[44px] flex-1 sm:flex-initial px-4 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
            >
              <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{submitLock.isSubmitting ? 'Saving Offline...' : 'Submit Idea'}</span>
            </button>
          </div>
        </div>
      </form>
    </section>
  );
});
