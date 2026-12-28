/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Add/Edit Journal Entry dialog form with title, date, color, rating, pin, body, tags, linked animals and save actions.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Editor form section moved verbatim from `JournalScreen.tsx`.
 */
import { Pin, Star, X } from 'lucide-react';
import type { Dispatch, FormEvent, RefObject, SetStateAction } from 'react';
import type { useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
import { JOURNAL_COLOR_CATEGORIES, todayDateIso } from '../../domain/models';
import type { MemoFormatAction } from '../../domain/speciesMemo';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import { DialogShell } from '../DialogShell';
import { JournalEditorActions } from './JournalEditorActions';
import { JournalEditorAttachments } from './JournalEditorAttachments';
import { JournalEditorToolbar } from './JournalEditorToolbar';
import type { JournalEditorState } from './editorState';

interface JournalEditorFormProps {
  editorOpen: boolean;
  dialogRef: RefObject<HTMLDivElement | null>;
  baseId: string;
  speciesProfile: ActiveSpeciesData['speciesProfile'];
  editor: JournalEditorState;
  setEditor: Dispatch<SetStateAction<JournalEditorState>>;
  formError: string | null;
  closeEditor: () => void;
  handleSaveEditor: (e: FormEvent) => Promise<void>;
  submitLock: ReturnType<typeof useAsyncSubmitLock>;
  editorViewMode: 'write' | 'preview';
  setEditorViewMode: Dispatch<SetStateAction<'write' | 'preview'>>;
  showEmojiBar: boolean;
  setShowEmojiBar: Dispatch<SetStateAction<boolean>>;
  applyFormat: (action: MemoFormatAction) => void;
  bodyTextareaRef: RefObject<HTMLTextAreaElement | null>;
  previewTags: string[];
  animals: ActiveSpeciesData['animals'];
}

export function JournalEditorForm({
  editorOpen,
  dialogRef,
  baseId,
  speciesProfile,
  editor,
  setEditor,
  formError,
  closeEditor,
  handleSaveEditor,
  submitLock,
  editorViewMode,
  setEditorViewMode,
  showEmojiBar,
  setShowEmojiBar,
  applyFormat,
  bodyTextareaRef,
  previewTags,
  animals,
}: JournalEditorFormProps) {
  return (
    <>
      {editorOpen && (
        <DialogShell
          dialogRef={dialogRef}
          ariaLabelledBy={`${baseId}-modal-title`}
          onBackdropDismiss={closeEditor}
          className="fixed inset-0 kb-overlay z-(--z-modal) bg-black/60 backdrop-blur-xs flex items-center justify-center"
        >
          <form
            onSubmit={(e) => void handleSaveEditor(e)}
            className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl w-full max-w-3xl kb-sheet-92vh overflow-y-auto p-5 space-y-4 shadow-2xl scrollbar-themed"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id={`${baseId}-modal-title`} className="font-display text-lg font-bold">
                  {editor.id ? 'Edit Journal Entry' : `New ${speciesProfile.name} Journal Entry`}
                </h2>
                <p className="text-xs text-[var(--workspace-muted)]">
                  Rich formatting is stored safely as plain text (no scripts or raw HTML).
                </p>
              </div>
              <button
                type="button"
                onClick={closeEditor}
                aria-label="Close journal editor"
                className="min-h-[36px] min-w-[36px] rounded-lg hover:bg-[var(--workspace-subtle)] flex items-center justify-center"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {formError && (
              <div
                id={`${baseId}-form-error`}
                role="alert"
                className="p-2.5 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-xs font-semibold text-[var(--workspace-danger)]"
              >
                {formError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="sm:col-span-2">
                <label
                  htmlFor={`${baseId}-title`}
                  className="block font-medium text-[var(--workspace-muted)] mb-1"
                >
                  Entry Title *
                </label>
                <input
                  id={`${baseId}-title`}
                  type="text"
                  required
                  placeholder="e.g. Spring Show Coat Evaluations"
                  value={editor.title}
                  onChange={(e) => setEditor((p) => ({ ...p, title: e.target.value }))}
                  aria-invalid={Boolean(formError) || undefined}
                  aria-describedby={formError ? `${baseId}-form-error` : undefined}
                  className="w-full min-h-[38px] px-3 py-1.5 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] font-medium"
                />
              </div>
              <div>
                <label
                  htmlFor={`${baseId}-date`}
                  className="block font-medium text-[var(--workspace-muted)] mb-1"
                >
                  Entry Date *
                </label>
                <input
                  id={`${baseId}-date`}
                  type="date"
                  required
                  value={editor.entryDateIso ?? todayDateIso()}
                  onChange={(e) => setEditor((p) => ({ ...p, entryDateIso: e.target.value }))}
                  className="w-full min-h-[38px] px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] font-mono"
                />
              </div>
            </div>

            {/* Color Category, Star Rating, Pin */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 text-xs items-start">
              <div className="md:col-span-6 space-y-1">
                <div className="font-medium text-[var(--workspace-muted)]">Color Category</div>
                <div className="flex flex-wrap gap-1.5">
                  {JOURNAL_COLOR_CATEGORIES.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      aria-pressed={editor.colorCategory === cat.id}
                      onClick={() => setEditor((p) => ({ ...p, colorCategory: cat.id }))}
                      className={`min-h-[30px] px-2.5 py-1 rounded-lg border text-[11px] inline-flex items-center gap-1.5 ${
                        editor.colorCategory === cat.id
                          ? 'border-[var(--workspace-ink)] bg-[var(--workspace-subtle)] font-semibold'
                          : 'border-[var(--workspace-border)] bg-[var(--workspace-canvas)]'
                      }`}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: cat.hexAccent }}
                        aria-hidden="true"
                      />
                      {cat.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="md:col-span-4 space-y-1">
                <div className="font-medium text-[var(--workspace-muted)]">Star Rating</div>
                <div className="flex items-center gap-1">
                  {([1, 2, 3, 4, 5] as const).map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() =>
                        setEditor((p) => ({
                          ...p,
                          starRating: p.starRating === star ? 0 : star,
                        }))
                      }
                      aria-label={`Rate ${star} stars`}
                      className="min-h-[32px] min-w-[32px] rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] flex items-center justify-center hover:bg-[var(--workspace-subtle)]"
                    >
                      <Star
                        className={`w-4 h-4 ${
                          editor.starRating >= star
                            ? 'fill-amber-500 text-amber-500'
                            : 'text-[var(--workspace-muted)]/50'
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div className="md:col-span-2 space-y-1">
                <div className="font-medium text-[var(--workspace-muted)]">Pin</div>
                <button
                  type="button"
                  aria-pressed={editor.pinned}
                  onClick={() => setEditor((p) => ({ ...p, pinned: !p.pinned }))}
                  className={`w-full min-h-[32px] px-2.5 py-1 rounded-lg border text-xs font-medium inline-flex items-center justify-center gap-1 ${
                    editor.pinned
                      ? 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] border-transparent'
                      : 'border-[var(--workspace-border)] bg-[var(--workspace-canvas)]'
                  }`}
                >
                  <Pin className="w-3.5 h-3.5" aria-hidden="true" />
                  {editor.pinned ? 'Pinned' : 'Pin'}
                </button>
              </div>
            </div>

            <JournalEditorToolbar
              editor={editor}
              setEditor={setEditor}
              editorViewMode={editorViewMode}
              setEditorViewMode={setEditorViewMode}
              showEmojiBar={showEmojiBar}
              setShowEmojiBar={setShowEmojiBar}
              applyFormat={applyFormat}
              bodyTextareaRef={bodyTextareaRef}
              formError={formError}
              baseId={baseId}
            />

            <JournalEditorAttachments
              baseId={baseId}
              editor={editor}
              setEditor={setEditor}
              previewTags={previewTags}
              speciesProfile={speciesProfile}
              animals={animals}
            />

            <JournalEditorActions
              editor={editor}
              closeEditor={closeEditor}
              submitLock={submitLock}
            />
          </form>
        </DialogShell>
      )}
    </>
  );
}
