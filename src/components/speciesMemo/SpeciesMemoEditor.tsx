/** @license SPDX-License-Identifier: AGPL-3.0-or-later */
/**
 *
 * PART 1 — FOR HUMANS: The Species Memo editor: formatting toolbar, inline token preview, checklist blocks and save and pin controls.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Presentational component module; state and handlers stay in its host or hook.
 */
import { Bold, Italic, Heading2, List, CheckSquare, Calendar, Smile, FilePlus2, Pin, Trash2 } from 'lucide-react';
import { formatReadableDate, localDayIso, todayDateIso } from '../../domain/models';
import { MEMO_STARTER_TEMPLATES } from '../../domain/memoTemplates';
import { MAX_SPECIES_MEMO_CHARS, MEMO_EMOJI_PALETTE } from '../../domain/speciesMemo';
import { CLASSES, fieldLengthHint } from './shared';
import { SpeciesMemoList } from './SpeciesMemoList';
import type { SpeciesMemoScreenState } from './useSpeciesMemoScreen';
export function SpeciesMemoEditor(state: SpeciesMemoScreenState) {
  const [speciesProfile, isAllSpecies, targetName, , draft, viewMode, , , setRunListOpen, pinToDashboard, , , flushSaveNow, persistedUpdatedAt, showEmojiBar, setShowEmojiBar, confirmClear, setConfirmClear, templateMenuOpen, setTemplateMenuOpen, templateNotice, setTemplateNotice, textareaRef, templateButtonRef, templateMenuWrapRef, wasConfirmClearRef, handleDraftChange, handleFormat, handleMemoKeyDown, handleTogglePreviewChecklist, handleInsertTemplate, handleTogglePin, handleClearMemo] = state;
  const todayLabel = formatReadableDate(todayDateIso());
  return (
    <section className={`${CLASSES.b} ${CLASSES.a} rounded-2xl overflow-hidden`}>
      <div
        role="toolbar"
        aria-label={`${targetName} memo formatting toolbar`}
        className="px-2.5 sm:px-3.5 py-2 border-b border-[var(--workspace-border)] bg-[var(--workspace-canvas)]/60 space-y-1.5"
      >
        <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
          <button
            type="button"
            onClick={() => handleFormat({ type: 'bold' })}
            title="Bold (**text**)"
            aria-label="Bold"
            className={`${CLASSES.h} font-semibold`}
          >
            <Bold className={CLASSES.l} aria-hidden="true" />
            <span className={CLASSES.n}>Bold</span>
          </button>
          <button
            type="button"
            onClick={() => handleFormat({ type: 'italic' })}
            title="Italic (*text*)"
            aria-label="Italic"
            className={CLASSES.h}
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
            className={`min-h-8 min-w-8 px-2 py-1 rounded-lg border text-xs font-medium inline-flex items-center gap-1 shrink-0 transition-colors ${
              showEmojiBar
                ? `border-[var(--workspace-sage)] bg-[var(--workspace-sage-tint)] ${CLASSES.f}`
                : `${CLASSES.a} ${CLASSES.b} ${CLASSES.d}`
            }`}
          >
            <Smile className={CLASSES.l} aria-hidden="true" />
            <span className={CLASSES.n}>Emoji</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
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
              className={`min-h-8 px-2.5 py-1 rounded-lg ${CLASSES.a} ${CLASSES.b} ${CLASSES.d} text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap ${CLASSES.g}`}
            >
              <FilePlus2 className="w-3.5 h-3.5 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
              <span>Template</span>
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
                    className={`w-full min-h-9 px-3 py-1.5 rounded-lg text-left text-xs font-medium ${CLASSES.f} ${CLASSES.d} ${CLASSES.g}`}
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
            title="Build Feed Run List"
            aria-label="Build Feed Run List"
            className={CLASSES.p}
          >
            Feed Run List
          </button>
          {!isAllSpecies && (
            <button
              type="button"
              role="switch"
              aria-checked={pinToDashboard}
              aria-label="Pin excerpt to Dashboard"
              onClick={handleTogglePin}
              className={`min-h-8 px-2.5 py-1 rounded-lg border text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap transition-colors ${CLASSES.g} ${
                pinToDashboard
                  ? `border-[var(--workspace-sage)] bg-[var(--workspace-sage-tint)] ${CLASSES.f}`
                  : `${CLASSES.a} ${CLASSES.b} ${CLASSES.e} hover:text-[var(--workspace-ink)] ${CLASSES.d}`
              }`}
            >
              <Pin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{pinToDashboard ? 'Pinned' : 'Pin'}</span>
            </button>
          )}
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
              className={`ml-auto min-h-8 px-2.5 py-1 rounded-lg ${CLASSES.a} text-xs ${CLASSES.e} hover:text-[var(--workspace-danger)] ${CLASSES.d} inline-flex items-center gap-1 whitespace-nowrap`}
            >
              <Trash2 className={CLASSES.l} aria-hidden="true" />
              Clear
            </button>
          )}
        </div>
        {templateNotice && (
          <div
            role="status"
            aria-live="polite"
            className={`px-2.5 py-1.5 rounded-lg border border-[var(--workspace-sage)]/50 bg-[var(--workspace-sage-tint)] text-xs font-medium ${CLASSES.f}`}
          >
            {templateNotice}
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
            className={`p-2 rounded-xl ${CLASSES.b} border border-[var(--workspace-danger)]/60 flex flex-wrap items-center justify-between gap-2 text-xs`}
          >
            <span className="text-[var(--workspace-ink)] font-medium">
              Clear all entries in the {targetName} Memo Pad?
            </span>
            <div className={CLASSES.o}>
              <button
                type="button"
                onClick={handleClearMemo}
                className="min-h-8 px-3 py-1 rounded-lg bg-[var(--workspace-danger)] text-[var(--workspace-on-danger)] font-semibold"
              >
                Confirm Clear
              </button>
              <button
                autoFocus
                type="button"
                onClick={() => setConfirmClear(false)}
                className={`min-h-8 px-2.5 py-1 rounded-lg ${CLASSES.a}`}
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
      {viewMode === 'edit' ? (
        <div className="p-2.5 sm:p-4 space-y-2">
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
            rows={12}
            maxLength={MAX_SPECIES_MEMO_CHARS}
            placeholder={`Write permanent ${isAllSpecies ? 'notes for all species' : `${speciesProfile.name.toLowerCase()} scratch notes`} here...\n\nTips:\n## Section Heading\n**Bold** or *italic* text\n- Bullet item\n- [ ] Checklist item\nType any emoji from your keyboard or tap the smile button to open the bar below.`}
            className={`w-full min-h-[260px] p-3 rounded-xl ${CLASSES.c} ${CLASSES.a} focus:outline-none focus:ring-2 focus:ring-[var(--workspace-sage)] text-sm leading-relaxed resize-y`}
          />
          {showEmojiBar && (
            <div
              aria-label="Quick emoji insert bar"
              className={`flex flex-wrap items-center gap-1 p-2 rounded-xl ${CLASSES.c} ${CLASSES.a}`}
            >
              {MEMO_EMOJI_PALETTE.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => handleFormat({ type: 'emoji', emoji: item.emoji })}
                  title={`Insert ${item.label} emoji`}
                  aria-label={`Insert ${item.label} emoji`}
                  className={`h-9 w-9 rounded-lg ${CLASSES.d} text-base leading-none flex items-center justify-center transition-colors`}
                >
                  {item.emoji}
                </button>
              ))}
              <span className="text-[11px] text-[var(--workspace-muted)] ml-1">
                Keyboard emojis also supported
              </span>
            </div>
          )}
          <p className="text-[11px] text-[var(--workspace-muted)] tabular-nums">
            {fieldLengthHint(draft, MAX_SPECIES_MEMO_CHARS)}
          </p>
          {draft.length === 0 && (
            <p className={CLASSES.k}>
              Nothing written in {targetName} Memo Pad yet. Start typing to add an entry.
            </p>
          )}
        </div>
      ) : (
        SpeciesMemoList(targetName, draft, handleTogglePreviewChecklist)
      )}
      <div className="px-3 sm:px-4 py-2 border-t border-[var(--workspace-border)] bg-[var(--workspace-canvas)]/40 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--workspace-muted)] font-mono tabular-nums">
        <span>
          {draft.length.toLocaleString('en-US')} / {MAX_SPECIES_MEMO_CHARS.toLocaleString('en-US')} chars · Plain
          text only (scripts disabled)
        </span>
        <span>
          {persistedUpdatedAt
            ? `Last saved ${formatReadableDate(localDayIso(persistedUpdatedAt))}`
            : 'Stored locally on device'}
        </span>
      </div>
    </section>
  );
}
