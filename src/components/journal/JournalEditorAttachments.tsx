/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Journal editor's tags input with preview chips and linked-animal checkboxes.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Tags and linked animals section moved verbatim from `JournalScreen.tsx`.
 */
import type { Dispatch, SetStateAction } from 'react';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import type { JournalEditorState } from './editorState';

interface JournalEditorAttachmentsProps {
  baseId: string;
  editor: JournalEditorState;
  setEditor: Dispatch<SetStateAction<JournalEditorState>>;
  previewTags: string[];
  speciesProfile: ActiveSpeciesData['speciesProfile'];
  animals: ActiveSpeciesData['animals'];
}

export function JournalEditorAttachments({
  baseId,
  editor,
  setEditor,
  previewTags,
  speciesProfile,
  animals,
}: JournalEditorAttachmentsProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
      <div className="space-y-1.5">
        <label
          htmlFor={`${baseId}-tags`}
          className="block font-medium text-[var(--workspace-muted)]"
        >
          Tags (comma-separated)
        </label>
        <input
          id={`${baseId}-tags`}
          type="text"
          placeholder="molt, Nationals, kindling"
          value={editor.tagsInput}
          onChange={(e) => setEditor((p) => ({ ...p, tagsInput: e.target.value }))}
          className="w-full min-h-[38px] px-3 py-1.5 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
        />
        {previewTags.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {previewTags.map((t) => (
              <span
                key={t}
                className="px-2 py-0.5 rounded bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] font-mono text-[10px]"
              >
                #{t}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-1.5">
        <div className="font-medium text-[var(--workspace-muted)]">
          Linked {speciesProfile.name} Animals ({editor.linkedAnimalIds.length})
        </div>
        {animals.length === 0 ? (
          <p className="text-[11px] text-[var(--workspace-muted)] italic">
            No {speciesProfile.name.toLowerCase()} animals recorded yet.
          </p>
        ) : (
          <div className="max-h-28 overflow-y-auto rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] p-2 space-y-1 scrollbar-themed">
            {animals.map((a) => {
              const checked = editor.linkedAnimalIds.includes(a.id);
              return (
                <label
                  key={a.id}
                  className="flex items-center gap-2 text-[11px] cursor-pointer hover:bg-[var(--workspace-subtle)]/60 px-1.5 py-0.5 rounded"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() =>
                      setEditor((p) => ({
                        ...p,
                        linkedAnimalIds: checked
                          ? p.linkedAnimalIds.filter((id) => id !== a.id)
                          : [...p.linkedAnimalIds, a.id],
                      }))
                    }
                  />
                  <span className="truncate">
                    {a.name}
                    {a.tattoo ? ` (${a.tattoo})` : ''}
                  </span>
                </label>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
