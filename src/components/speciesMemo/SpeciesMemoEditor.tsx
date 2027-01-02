/** @license SPDX-License-Identifier: AGPL-3.0-or-later */
/**
 *
 * PART 1 — FOR HUMANS: The Species Memo editor: formatting toolbar, inline token preview, checklist blocks and save and pin controls.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Presentational component module; state and handlers stay in its host or hook.
 */
import { lazy, Suspense } from 'react';
import { Bold, Italic, Heading2, List, CheckSquare, Calendar, Smile, FilePlus2, Pin, Trash2 } from 'lucide-react';
import type { FeedBatch } from '../../domain/models';
import { formatReadableDate, localDayIso, todayDateIso } from '../../domain/models';
import { MEMO_STARTER_TEMPLATES } from '../../domain/memoTemplates';
import { MAX_SPECIES_MEMO_CHARS, MEMO_EMOJI_PALETTE } from '../../domain/speciesMemo';
import { CLASSES, fieldLengthHint } from './shared';
import { SpeciesMemoList } from './SpeciesMemoList';
import type { SpeciesMemoScreenState } from './useSpeciesMemoScreen';
const MemoLazy = lazy(() => import('../../app/ports/voiceInput'));
export function SpeciesMemoEditor(state: SpeciesMemoScreenState, feedBatches?: readonly FeedBatch[]) {
  const [speciesProfile, isAllSpecies, targetName, , draft, viewMode, , runListOpen, setRunListOpen, pinToDashboard, , , flushSaveNow, persistedUpdatedAt, showEmojiBar, setShowEmojiBar, confirmClear, setConfirmClear, templateMenuOpen, setTemplateMenuOpen, templateNotice, setTemplateNotice, textareaRef, templateButtonRef, templateMenuWrapRef, wasConfirmClearRef, handleDraftChange, handleFormat, handleMemoKeyDown, handleTogglePreviewChecklist, handleInsertTemplate, handleTogglePin, handleClearMemo] = state;
  const todayLabel = formatReadableDate(todayDateIso());
  return (
    <section className={`${CLASSES.b} ${CLASSES.a} rounded-2xl overflow-hidden`}>
      <div
        role="toolbar"
        aria-label={`${targetName} memo formatting toolbar`}
        className="px-3 sm:px-4 py-2.5 border-b border-[var(--workspace-border)] bg-[var(--workspace-canvas)]/60 space-y-2"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={() => handleFormat({ type: 'bold' })}
              title="Bold (**text**)"
              aria-label="Bold"
              className={`min-h-[34px] min-w-[34px] px-2.5 py-1 rounded-lg ${CLASSES.a} ${CLASSES.b} ${CLASSES.d} text-xs font-semibold inline-flex items-center gap-1`}
            >
              <Bold className={CLASSES.l} aria-hidden="true" />
              <span className={CLASSES.n}>Bold</span>
            </button>
            <button
              type="button"
              onClick={() => handleFormat({ type: 'italic' })}
              title="Italic (*text*)"
              aria-label="Italic"
              className={`min-h-[34px] min-w-[34px] px-2.5 py-1 rounded-lg ${CLASSES.a} ${CLASSES.b} ${CLASSES.d} text-xs font-medium inline-flex items-center gap-1`}
            >
              <Italic className={CLASSES.l} aria-hidden="true" />
              <span className={CLASSES.n}>Italic</span>
            </button>
            <button
              type="button"
              onClick={() => handleFormat({ type: 'heading' })}
              title="Heading (## )"
              aria-label="Heading"
              className={CLASSES.h}
            >
              <Heading2 className={CLASSES.l} aria-hidden="true" />
              <span className={CLASSES.n}>Heading</span>
            </button>
            <button
              type="button"
              onClick={() => handleFormat({ type: 'bullet' })}
              title="Bullet list (- )"
              aria-label="Bullet List"
              className={CLASSES.h}
            >
              <List className={CLASSES.l} aria-hidden="true" />
              <span className={CLASSES.n}>List</span>
            </button>
            <button
              type="button"
              onClick={() => handleFormat({ type: 'checklist' })}
              title="Checklist item (- [ ] )"
              aria-label="Checklist Item"
              className={CLASSES.h}
            >
              <CheckSquare className={CLASSES.l} aria-hidden="true" />
              <span className={CLASSES.n}>Checklist</span>
            </button>
            <button
              type="button"
              onClick={() => handleFormat({ type: 'date', dateLabel: todayLabel })}
              title="Insert today's date stamp"
              aria-label="Insert Date"
              className={CLASSES.h}
            >
              <Calendar className={CLASSES.l} aria-hidden="true" />
              <span className={CLASSES.n}>Date</span>
            </button>
            <button
              type="button"
              onClick={() => setShowEmojiBar((v) => !v)}
              aria-expanded={showEmojiBar}
              aria-label="Toggle emoji buttons"
              className={`min-h-[34px] px-2.5 py-1 rounded-lg border text-xs font-medium inline-flex items-center gap-1 transition-colors ${
                showEmojiBar
                  ? `border-[var(--workspace-sage)] bg-[var(--workspace-sage-tint)] ${CLASSES.f}`
                  : `${CLASSES.a} ${CLASSES.b} ${CLASSES.d}`
              }`}
            >
              <Smile className={CLASSES.l} aria-hidden="true" />
              Emoji
            </button>
            <div ref={templateMenuWrapRef} className="relative">
              <button
                ref={templateButtonRef}
                type="button"
                aria-haspopup="menu"
                aria-expanded={templateMenuOpen}
                onClick={() => setTemplateMenuOpen((v) => !v)}
                onKeyDown={(event) => {
                  if (event.key === 'Escape' && templateMenuOpen) {
                    event.preventDefault();
                    setTemplateMenuOpen(false);
                    templateButtonRef.current?.focus();
                  }
                }}
                className={`min-h-11 min-w-11 px-3 py-1.5 rounded-lg ${CLASSES.a} ${CLASSES.b} ${CLASSES.d} text-xs font-semibold inline-flex items-center gap-1.5 ${CLASSES.g}`}
              >
                <FilePlus2 className="w-4 h-4 text-[var(--workspace-sage)]" aria-hidden="true" />
                <span>Insert Template</span>
              </button>
              {templateMenuOpen && (
                <div
                  role="menu"
                  aria-label="Insert starter memo template"
                  onKeyDown={(event) => {
                    if (event.key === 'Escape') {
                      event.preventDefault();
                      event.stopPropagation();
                      setTemplateMenuOpen(false);
                      templateButtonRef.current?.focus();
                    }
                  }}
                  className={`absolute left-0 mt-1.5 z-20 w-60 max-w-[calc(100vw-3rem)] rounded-xl ${CLASSES.a} ${CLASSES.b} shadow-lg p-1.5 space-y-1`}
                >
                  {MEMO_STARTER_TEMPLATES.map((template) => (
                    <button
                      key={template.id}
                      type="button"
                      role="menuitem"
                      onClick={() => handleInsertTemplate(template)}
                      className={`w-full min-h-11 px-3 py-2 rounded-lg text-left text-sm font-medium ${CLASSES.f} ${CLASSES.d} ${CLASSES.g}`}
                    >
                      {template.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                setTemplateNotice('Feed run list opened.');
                setRunListOpen(true);
              }}
              className={CLASSES.p}
            >
              Build Feed Run List
            </button>
            {!isAllSpecies && (
              <button
                type="button"
                role="switch"
                aria-checked={pinToDashboard}
                onClick={handleTogglePin}
                className={`min-h-11 min-w-11 px-3 py-1.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${CLASSES.g} ${
                  pinToDashboard
                    ? `border-[var(--workspace-sage)] bg-[var(--workspace-sage-tint)] ${CLASSES.f}`
                    : `${CLASSES.a} ${CLASSES.b} ${CLASSES.e} hover:text-[var(--workspace-ink)] ${CLASSES.d}`
                }`}
              >
                <Pin className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Pin excerpt to Dashboard</span>
              </button>
            )}
          </div>
          {draft.length > 0 && !confirmClear && (
            <button
              autoFocus={wasConfirmClearRef.current}
              type="button"
              onFocus={() => {
                if (wasConfirmClearRef.current) wasConfirmClearRef.current = false;
              }}
              onClick={() => {
                wasConfirmClearRef.current = true;
                setConfirmClear(true);
              }}
              className={`min-h-[34px] px-2.5 py-1 rounded-lg ${CLASSES.a} text-xs ${CLASSES.e} hover:text-[var(--workspace-danger)] ${CLASSES.d} inline-flex items-center gap-1`}
            >
              <Trash2 className={CLASSES.l} aria-hidden="true" />
              Clear Pad
            </button>
          )}
        </div>
        {templateNotice && (
          <div
            role="status"
            aria-live="polite"
            className={`px-3 py-2 rounded-lg border border-[var(--workspace-sage)]/50 bg-[var(--workspace-sage-tint)] text-xs font-medium ${CLASSES.f}`}
          >
            {templateNotice}
          </div>
        )}
        {showEmojiBar && (
          <div
            aria-label="Quick emoji insert bar"
            className="flex flex-wrap items-center gap-1 pt-1 border-t border-[var(--workspace-border)]/70"
          >
            {MEMO_EMOJI_PALETTE.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => handleFormat({ type: 'emoji', emoji: item.emoji })}
                title={`Insert ${item.label} emoji`}
                aria-label={`Insert ${item.label} emoji`}
                className={`min-h-[32px] min-w-[32px] px-1.5 rounded-lg ${CLASSES.d} text-base leading-none flex items-center justify-center transition-colors`}
              >
                {item.emoji}
              </button>
            ))}
            <span className="text-[11px] text-[var(--workspace-muted)] ml-1">
              Keyboard emojis also supported
            </span>
          </div>
        )}
        {confirmClear && (
          <div
            onKeyDown={(event) => {
              if (event.key !== 'Escape') return;
              event.preventDefault();
              event.stopPropagation();
              setConfirmClear(false);
            }}
            className={`p-2.5 rounded-xl ${CLASSES.b} border border-[var(--workspace-danger)]/60 flex flex-wrap items-center justify-between gap-2 text-xs`}
          >
            <span className="text-[var(--workspace-ink)] font-medium">
              Clear all entries in the {targetName} Memo Pad?
            </span>
            <div className={CLASSES.o}>
              <button
                type="button"
                onClick={handleClearMemo}
                className="min-h-[30px] px-3 py-1 rounded-lg bg-[var(--workspace-danger)] text-[var(--workspace-on-danger)] font-semibold"
              >
                Confirm Clear
              </button>
              <button
                autoFocus
                type="button"
                onClick={() => setConfirmClear(false)}
                className={`min-h-[30px] px-2.5 py-1 rounded-lg ${CLASSES.a}`}
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
      {viewMode === 'edit' ? (
        <div className="p-3 sm:p-4 space-y-2">
          <label htmlFor="species-memo-textarea" className="sr-only">
            {targetName} Memo Pad
          </label>
          <textarea
            id="species-memo-textarea"
            ref={textareaRef}
            value={draft}
            onChange={handleDraftChange}
            onKeyDown={handleMemoKeyDown}
            onBlur={() => void flushSaveNow(true)}
            rows={14}
            maxLength={MAX_SPECIES_MEMO_CHARS}
            placeholder={`Write ${isAllSpecies ? 'all-species notes' : `${speciesProfile.name.toLowerCase()} notes`}...\n\nUse the toolbar above.`}
            className={`w-full min-h-[320px] p-3.5 rounded-xl ${CLASSES.c} ${CLASSES.a} focus:outline-none focus:ring-2 focus:ring-[var(--workspace-sage)] text-sm leading-relaxed resize-y`}
          />
          <Suspense fallback={null}>
            <MemoLazy inputRef={textareaRef} />
          </Suspense>
          <p className="text-[11px] text-[var(--workspace-muted)] tabular-nums">
            {fieldLengthHint(draft, MAX_SPECIES_MEMO_CHARS)}
          </p>
          {draft.length === 0 && (
            <p className={CLASSES.k}>
              Nothing written in {targetName} Memo Pad yet.
            </p>
          )}
        </div>
      ) : (
        SpeciesMemoList(targetName, draft, handleTogglePreviewChecklist)
      )}
      <div className="px-4 py-2.5 border-t border-[var(--workspace-border)] bg-[var(--workspace-canvas)]/40 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--workspace-muted)] font-mono tabular-nums">
        <span>
          {draft.length.toLocaleString('en-US')} / {MAX_SPECIES_MEMO_CHARS.toLocaleString('en-US')} chars · Plain text only (no scripts)
        </span>
        <span>
          {persistedUpdatedAt
            ? `Last saved ${formatReadableDate(localDayIso(persistedUpdatedAt))}`
            : 'Stored locally on device'}
        </span>
      </div>
      {runListOpen && (
        <Suspense fallback={null}>
          <MemoLazy
            speciesName={targetName}
            feedBatches={feedBatches}
            memoText={draft}
            memoPinned={!isAllSpecies && pinToDashboard}
            onClose={() => setRunListOpen(false)}
          />
        </Suspense>
      )}
    </section>
  );
}
