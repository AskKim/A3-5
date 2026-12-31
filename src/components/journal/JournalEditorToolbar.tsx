/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Journal editor formatting toolbar, emoji bar, write area and rich-text preview.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Rich-text toolbar and editor section moved verbatim from `JournalScreen.tsx`.
 */
import {
  Bold,
  Calendar,
  CheckSquare,
  Eye,
  Heading2,
  Italic,
  List,
  Pencil,
  Smile,
} from 'lucide-react';
import type { Dispatch, RefObject, SetStateAction } from 'react';
import { formatReadableDate, todayDateIso } from '../../domain/models';
import { mergeDictatedText } from '../../domain/voiceDictationSupport';
import { useVoiceDictation } from '../../hooks/useVoiceDictation';
import {
  MAX_SPECIES_MEMO_CHARS,
  MEMO_EMOJI_PALETTE,
  MemoFormatAction,
  sanitizeSpeciesMemo,
  toggleMemoChecklistLine,
} from '../../domain/speciesMemo';
import type { JournalEditorState } from './editorState';
import { JournalRichTextBody } from './JournalRichTextBody';

function fieldLengthHint(value: string, max: number): string {
  const remaining = Math.max(0, max - value.length);
  const maxLabel = max.toLocaleString('en-US');
  return remaining === 0
    ? `Field is full (${maxLabel} characters max). Extra text is not added.`
    : `${remaining.toLocaleString('en-US')} character${remaining === 1 ? '' : 's'} left (${maxLabel} max).`;
}

interface JournalEditorToolbarProps {
  editor: JournalEditorState;
  setEditor: Dispatch<SetStateAction<JournalEditorState>>;
  editorViewMode: 'write' | 'preview';
  setEditorViewMode: Dispatch<SetStateAction<'write' | 'preview'>>;
  showEmojiBar: boolean;
  setShowEmojiBar: Dispatch<SetStateAction<boolean>>;
  applyFormat: (action: MemoFormatAction) => void;
  bodyTextareaRef: RefObject<HTMLTextAreaElement | null>;
  formError: string | null;
  baseId: string;
}

export function JournalEditorToolbar({
  editor,
  setEditor,
  editorViewMode,
  setEditorViewMode,
  showEmojiBar,
  setShowEmojiBar,
  applyFormat,
  bodyTextareaRef,
  formError,
  baseId,
}: JournalEditorToolbarProps) {
  const {
    supported: dictationSupported,
    dictating,
    preview: dictationPreview,
    setPreview: setDictationPreview,
    status: dictationStatus,
    start: startDictation,
    stop: stopDictation,
  } = useVoiceDictation();
  const insertDictation = () => {
    setEditor((prev) => ({ ...prev, body: mergeDictatedText(prev.body, dictationPreview) }));
    // Status is local; use a no-op? We'll set via hook? Hook doesn't expose setStatus.
  };

  return (
    <div className="rounded-xl border border-[var(--workspace-border)] overflow-hidden">
      <div className="px-3 py-2 border-b border-[var(--workspace-border)] bg-[var(--workspace-canvas)] space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={() => applyFormat({ type: 'bold' })}
              aria-label="Bold"
              className="min-h-[30px] px-2 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs inline-flex items-center gap-1"
            >
              <Bold className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => applyFormat({ type: 'italic' })}
              aria-label="Italic"
              className="min-h-[30px] px-2 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs inline-flex items-center gap-1"
            >
              <Italic className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => applyFormat({ type: 'heading' })}
              aria-label="Heading"
              className="min-h-[30px] px-2 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs inline-flex items-center gap-1"
            >
              <Heading2 className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => applyFormat({ type: 'bullet' })}
              aria-label="Bullet List"
              className="min-h-[30px] px-2 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs inline-flex items-center gap-1"
            >
              <List className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => applyFormat({ type: 'checklist' })}
              aria-label="Checklist Item"
              className="min-h-[30px] px-2 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs inline-flex items-center gap-1"
            >
              <CheckSquare className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() =>
                applyFormat({
                  type: 'date',
                  dateLabel: formatReadableDate(todayDateIso()),
                })
              }
              aria-label="Insert Date Stamp"
              className="min-h-[30px] px-2 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs inline-flex items-center gap-1"
            >
              <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setShowEmojiBar((v) => !v)}
              aria-label="Toggle emoji bar"
              className="min-h-[30px] px-2 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs inline-flex items-center gap-1"
            >
              <Smile className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="inline-flex rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] p-0.5">
            <button
              type="button"
              onClick={() => setEditorViewMode('write')}
              className={`px-2.5 py-0.5 rounded-md text-[11px] font-semibold inline-flex items-center gap-1 ${
                editorViewMode === 'write'
                  ? 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)]'
                  : 'text-[var(--workspace-muted)]'
              }`}
            >
              <Pencil className="w-3 h-3" aria-hidden="true" />
              Write
            </button>
            <button
              type="button"
              onClick={() => setEditorViewMode('preview')}
              // Nothing written yet means nothing to render, so the control says so
              // instead of switching to an empty preview pane.
              disabled={!editor.body.trim()}
              title={
                editor.body.trim()
                  ? 'Show how this entry reads when formatted'
                  : 'Write something first — there is nothing to preview.'
              }
              className={`px-2.5 py-0.5 rounded-md text-[11px] font-semibold inline-flex items-center gap-1 disabled:opacity-50 disabled:cursor-not-allowed ${
                editorViewMode === 'preview'
                  ? 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)]'
                  : 'text-[var(--workspace-muted)]'
              }`}
            >
              <Eye className="w-3 h-3" aria-hidden="true" />
              Preview
            </button>
          </div>
        </div>

        {showEmojiBar && (
          <div className="flex flex-wrap items-center gap-1 pt-1 border-t border-[var(--workspace-border)]/70">
            {MEMO_EMOJI_PALETTE.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => applyFormat({ type: 'emoji', emoji: item.emoji })}
                aria-label={`Insert ${item.label}`}
                className="min-h-[28px] min-w-[28px] rounded hover:bg-[var(--workspace-subtle)] text-sm flex items-center justify-center"
              >
                {item.emoji}
              </button>
            ))}
          </div>
        )}
      </div>

      {editorViewMode === 'write' ? (
        <div className="p-3 bg-[var(--workspace-surface)] space-y-2">
          {dictationSupported && (
            <div className="space-y-2 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] p-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-[var(--workspace-muted)]">Dictate entry</span>
                <button
                  type="button"
                  onClick={dictating ? stopDictation : startDictation}
                  className="min-h-[32px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-semibold"
                >
                  {dictating ? 'Stop dictation' : 'Dictate'}
                </button>
                <button
                  type="button"
                  onClick={insertDictation}
                  disabled={!dictationPreview.trim()}
                  className="min-h-[32px] px-2.5 py-1 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold disabled:opacity-50"
                >
                  Use dictated text
                </button>
              </div>
              <label htmlFor="journal-dictation-preview" className="block text-xs font-medium text-[var(--workspace-muted)]">
                Dictated preview (review and edit before saving)
              </label>
              <textarea
                id="journal-dictation-preview"
                value={dictationPreview}
                onChange={(e) => setDictationPreview(e.target.value)}
                rows={3}
                className="w-full min-h-[44px] px-2.5 py-1.5 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs"
              />
              <p role="status" aria-live="polite" className="text-xs text-[var(--workspace-muted)]">
                {dictationStatus}
              </p>
            </div>
          )}
          <textarea
            ref={bodyTextareaRef}
            rows={8}
            maxLength={MAX_SPECIES_MEMO_CHARS}
            placeholder="Write formatted workspace notes using **bold**, *italic*, ## headings, - bullets, or - [ ] checklists..."
            value={editor.body}
            onChange={(e) => setEditor((p) => ({ ...p, body: e.target.value }))}
            aria-invalid={Boolean(formError) || undefined}
            aria-describedby={formError ? `${baseId}-form-error` : undefined}
            className="w-full p-3 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs sm:text-sm leading-relaxed resize-y"
          />
          <p className="mt-1 text-[11px] text-[var(--workspace-muted)] tabular-nums">
            {fieldLengthHint(editor.body, MAX_SPECIES_MEMO_CHARS)}
          </p>
        </div>
      ) : (
        <div className="p-4 min-h-[180px] bg-[var(--workspace-surface)]">
          <JournalRichTextBody
            body={sanitizeSpeciesMemo(editor.body)}
            onToggleChecklist={(lineIdx) =>
              setEditor((p) => ({
                ...p,
                body: toggleMemoChecklistLine(p.body, lineIdx),
              }))
            }
          />
        </div>
      )}
    </div>
  );
}
