/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Editor state shape and the two small helpers that create or load a Journal entry draft.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Editor state type and helpers moved verbatim from `JournalScreen.tsx`.
 */
import { createJournalEntryDraft } from '@askkim/pedigree-journal/journal';
import type { JournalEntry, JournalColorCategory, JournalStarRating } from '../../domain/models';

export interface JournalEditorState {
  id?: string;
  _rev?: number;
  entryDateIso: string | null;
  title: string;
  body: string;
  colorCategory: JournalColorCategory;
  starRating: JournalStarRating;
  tagsInput: string;
  pinned: boolean;
  linkedAnimalIds: string[];
}

export function makeEmptyEditorState(): JournalEditorState {
  const draft = createJournalEntryDraft('Rabbit');
  return {
    entryDateIso: null,
    title: '',
    body: '',
    colorCategory: draft.colorCategory,
    starRating: 0,
    tagsInput: '',
    pinned: false,
    linkedAnimalIds: [],
  };
}

export function entryToEditorState(entry: JournalEntry): JournalEditorState {
  return {
    id: entry.id,
    ...(entry._rev !== undefined ? { _rev: entry._rev } : {}),
    entryDateIso: entry.entryDateIso,
    title: entry.title,
    body: entry.body,
    colorCategory: entry.colorCategory,
    starRating: entry.starRating,
    tagsInput: entry.tags.join(', '),
    pinned: entry.pinned,
    linkedAnimalIds: entry.linkedAnimalIds ?? [],
  };
}
