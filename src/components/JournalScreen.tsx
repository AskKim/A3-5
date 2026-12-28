/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A private, date-organised journal for each species, kept on your device.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Species-Isolated Personal Journal Screen (`src/components/JournalScreen.tsx`).
 *
 * Date-organized private journal featuring:
 * - Rich-text notes reusing safe plain-text AST rendering (`parseMemoBlocks`) & formatting toolbar
 * - Interactive checklists toggleable directly inside timeline cards
 * - Color categories, 0–5 star ratings, pinning & #tag normalization
 * - Multi-token full-text search across titles, bodies, tags, categories, and linked animals
 * - Markdown, CSV & printable journal book exports (`PrintPreviewModal`)
 *
 * The screen keeps all state and handlers; section pieces live under `src/components/journal/`.
 */

import { useCallback, useDeferredValue, useEffect, useId, useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import {
  exportJournalCsv,
  exportJournalMarkdown,
  filterAndSearchJournalEntries,
  generateJournalHtml,
  groupJournalEntriesByMonthAndDate,
  normalizeJournalTags,
  summarizeJournalStats,
} from '../domain/journal';
import { todayDateIso } from '../domain/models';
import type {
  JournalEntry,
  WorkspaceSettings,
  JournalColorCategory,
  JournalStarRating,
} from '../domain/models';
import { SLUG_NON_ALNUM_PATTERN } from '../domain/inputSanitization';
import {
  applyMemoFormatAction,
  MAX_SPECIES_MEMO_CHARS,
  sanitizeSpeciesMemo,
  toggleMemoChecklistLine,
} from '../domain/speciesMemo';
import type { MemoFormatAction } from '../domain/speciesMemo';
import type { ActiveSpeciesData } from '../hooks/workspaceStore/storeFacades';
import { useAccessibleDialog } from '@utils/useAccessibleDialog';
import { useAsyncKeyedLock, useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
import { downloadTextFile } from '@utils/webFileActions';
import { PrintPreviewModal } from './PrintPreviewModal';
import {
  entryToEditorState,
  makeEmptyEditorState,
  type JournalEditorState,
} from './journal/editorState';
import { JournalHeaderSection } from './journal/JournalHeaderSection';
import { JournalSummaryStats } from './journal/JournalSummaryStats';
import { JournalSearchFilterSection } from './journal/JournalSearchFilterSection';
import { JournalEmptyState } from './journal/JournalEmptyState';
import { JournalEntryTimeline } from './journal/JournalEntryTimeline';
import { JournalEditorForm } from './journal/JournalEditorForm';

export interface JournalScreenProps {
  activeData: ActiveSpeciesData;
  settings: WorkspaceSettings;
  onBackToHub: () => void;
  onOpenMemo?: () => void;
  onOpenAnimal: (animalId: string) => void;
  onSaveJournalEntry: (
    draft: Omit<JournalEntry, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
  ) => Promise<string | null> | Promise<boolean> | void;
  onDeleteJournalEntry: (id: string) => Promise<void> | void;
}

export function JournalScreen({
  activeData,
  settings,
  onBackToHub,
  onOpenMemo,
  onOpenAnimal,
  onSaveJournalEntry,
  onDeleteJournalEntry,
}: JournalScreenProps) {
  const { speciesProfile, journalEntries, animals, herdById } = activeData;
  const baseId = useId();

  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | JournalColorCategory>('all');
  const [minStarsFilter, setMinStarsFilter] = useState<JournalStarRating>(0);
  const [pinnedOnly, setPinnedOnly] = useState(false);
  const [activeMonthFilter, setActiveMonthFilter] = useState<string>('all');

  const [editorOpen, setEditorOpen] = useState(false);
  const [editor, setEditor] = useState<JournalEditorState>(() => makeEmptyEditorState());
  const [editorViewMode, setEditorViewMode] = useState<'write' | 'preview'>('write');
  const [showEmojiBar, setShowEmojiBar] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [printOpen, setPrintOpen] = useState(false);

  const bodyTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const pendingSelectionRef = useRef<{ start: number; end: number } | null>(null);

  const submitLock = useAsyncSubmitLock({ postSettleCooldownMs: 200 });
  const entryActionLock = useAsyncKeyedLock();

  const closeEditor = useCallback(() => {
    setFormError(null);
    setEditorOpen(false);
  }, []);

  const dialogRef = useAccessibleDialog({
    isOpen: editorOpen,
    onClose: closeEditor,
  });

  const stats = useMemo(() => summarizeJournalStats(journalEntries), [journalEntries]);

  useEffect(() => {
    if (activeMonthFilter !== 'all' && !stats.monthKeys.includes(activeMonthFilter)) {
      setActiveMonthFilter('all');
    }
  }, [activeMonthFilter, stats.monthKeys]);

  const deferredQuery = useDeferredValue(query);

  const filteredEntries = useMemo(() => {
    const base = filterAndSearchJournalEntries(
      journalEntries,
      {
        query: deferredQuery,
        colorCategory: categoryFilter,
        minStars: minStarsFilter,
        pinnedOnly,
      },
      animals
    );
    if (activeMonthFilter === 'all') return base;
    return base.filter((e) => e.entryDateIso.startsWith(activeMonthFilter));
  }, [journalEntries, deferredQuery, categoryFilter, minStarsFilter, pinnedOnly, activeMonthFilter, animals]);

  const monthGroups = useMemo(
    () => groupJournalEntriesByMonthAndDate(filteredEntries),
    [filteredEntries]
  );

  const printableHtml = useMemo(() => {
    if (!printOpen) return '';
    return generateJournalHtml({
      entries: filteredEntries,
      workspaceName: settings.workspaceName || 'Workspace',
      breederName: settings.breederName || '',
      speciesName: speciesProfile.name,
      animals,
    });
  }, [
    printOpen,
    filteredEntries,
    settings.workspaceName,
    settings.breederName,
    speciesProfile.name,
    animals,
  ]);

  const applyFormat = (action: MemoFormatAction) => {
    if (editorViewMode !== 'write') {
      setEditorViewMode('write');
    }
    const el = bodyTextareaRef.current;
    const selStart = el ? el.selectionStart : editor.body.length;
    const selEnd = el ? el.selectionEnd : editor.body.length;
    const res = applyMemoFormatAction(editor.body, selStart, selEnd, action);
    pendingSelectionRef.current = {
      start: res.nextSelectionStart,
      end: res.nextSelectionEnd,
    };
    setEditor((prev) => ({ ...prev, body: res.nextText }));
    window.requestAnimationFrame(() => {
      const pending = pendingSelectionRef.current;
      if (pending && bodyTextareaRef.current) {
        pendingSelectionRef.current = null;
        bodyTextareaRef.current.focus();
        bodyTextareaRef.current.setSelectionRange(pending.start, pending.end);
      }
    });
  };

  const handleOpenCreate = () => {
    setEditor(makeEmptyEditorState());
    setEditorViewMode('write');
    setFormError(null);
    setEditorOpen(true);
  };

  const handleOpenEdit = (entry: JournalEntry) => {
    setEditor(entryToEditorState(entry));
    setEditorViewMode('write');
    setFormError(null);
    setEditorOpen(true);
  };

  const handleSaveEditor = async (e: FormEvent) => {
    e.preventDefault();
    const cleanTitle = editor.title.trim();
    const cleanBody = sanitizeSpeciesMemo(editor.body, MAX_SPECIES_MEMO_CHARS);
    if (!cleanTitle && !cleanBody.trim()) {
      setFormError('Please enter a title or journal note.');
      return;
    }
    setFormError(null);
    const res = await submitLock.runLocked(async () => {
      const saved = await onSaveJournalEntry({
        ...(editor.id ? { id: editor.id } : {}),
        ...(editor._rev !== undefined ? { _rev: editor._rev } : {}),
        species: speciesProfile.name,
        entryDateIso: editor.entryDateIso || todayDateIso(),
        title: cleanTitle || 'Journal Entry',
        body: cleanBody,
        colorCategory: editor.colorCategory,
        starRating: editor.starRating,
        tags: normalizeJournalTags(editor.tagsInput),
        pinned: editor.pinned,
        ...(editor.linkedAnimalIds.length > 0
          ? { linkedAnimalIds: editor.linkedAnimalIds }
          : {}),
      });
      if (saved === false || saved === null) return null;
      return typeof saved === 'string' ? saved : 'saved';
    });
    if (!res.skipped && res.value !== null) {
      setEditorOpen(false);
    }
  };

  const handleQuickUpdateEntry = async (
    entry: JournalEntry,
    patch: Partial<JournalEntry>
  ) => {
    await entryActionLock.runKeyLocked(entry.id, async () => {
      const saved = await onSaveJournalEntry({
        ...entry,
        ...patch,
      });
      if (saved === false || saved === null) return null;
      return typeof saved === 'string' ? saved : 'saved';
    });
  };

  const handleExportMarkdown = async () => {
    const md = exportJournalMarkdown(
      filteredEntries,
      settings.workspaceName || 'Workspace',
      speciesProfile.name,
      animals
    );
    const slug = speciesProfile.name.toLowerCase().replace(SLUG_NON_ALNUM_PATTERN, '-');
    await downloadTextFile(`${slug}-journal-${todayDateIso()}.md`, md, 'text/markdown;charset=utf-8');
  };

  const downloadJournalCsv = async () => {
    const csv = exportJournalCsv(filteredEntries, animals);
    const slug = speciesProfile.name.toLowerCase().replace(SLUG_NON_ALNUM_PATTERN, '-');
    await downloadTextFile(`${slug}-journal-${todayDateIso()}.csv`, csv, 'text/csv;charset=utf-8');
  };

  const previewTags = useMemo(() => normalizeJournalTags(editor.tagsInput), [editor.tagsInput]);

  const resetAllFilters = () => {
    setQuery('');
    setCategoryFilter('all');
    setMinStarsFilter(0);
    setPinnedOnly(false);
    setActiveMonthFilter('all');
  };

  return (
    <div className="space-y-5">
      <JournalHeaderSection
        speciesProfile={speciesProfile}
        onBackToHub={onBackToHub}
        onOpenMemo={onOpenMemo}
        handleExportMarkdown={handleExportMarkdown}
        downloadJournalCsv={downloadJournalCsv}
        setPrintOpen={setPrintOpen}
        handleOpenCreate={handleOpenCreate}
      />

      <JournalSummaryStats stats={stats} />

      <JournalSearchFilterSection
        query={query}
        setQuery={setQuery}
        categoryFilter={categoryFilter}
        setCategoryFilter={setCategoryFilter}
        minStarsFilter={minStarsFilter}
        setMinStarsFilter={setMinStarsFilter}
        pinnedOnly={pinnedOnly}
        setPinnedOnly={setPinnedOnly}
        activeMonthFilter={activeMonthFilter}
        setActiveMonthFilter={setActiveMonthFilter}
        journalEntries={journalEntries}
        stats={stats}
      />

      {monthGroups.length === 0 ? (
        <JournalEmptyState
          journalEntries={journalEntries}
          speciesProfile={speciesProfile}
          handleOpenCreate={handleOpenCreate}
          resetAllFilters={resetAllFilters}
        />
      ) : (
        <JournalEntryTimeline
          monthGroups={monthGroups}
          herdById={herdById}
          handleQuickUpdateEntry={handleQuickUpdateEntry}
          handleOpenEdit={handleOpenEdit}
          confirmDeleteId={confirmDeleteId}
          setConfirmDeleteId={setConfirmDeleteId}
          entryActionLock={entryActionLock}
          onDeleteJournalEntry={onDeleteJournalEntry}
          setQuery={setQuery}
          onOpenAnimal={onOpenAnimal}
        />
      )}

      <JournalEditorForm
        editorOpen={editorOpen}
        dialogRef={dialogRef}
        baseId={baseId}
        speciesProfile={speciesProfile}
        editor={editor}
        setEditor={setEditor}
        formError={formError}
        closeEditor={closeEditor}
        handleSaveEditor={handleSaveEditor}
        submitLock={submitLock}
        editorViewMode={editorViewMode}
        setEditorViewMode={setEditorViewMode}
        showEmojiBar={showEmojiBar}
        setShowEmojiBar={setShowEmojiBar}
        applyFormat={applyFormat}
        bodyTextareaRef={bodyTextareaRef}
        previewTags={previewTags}
        animals={animals}
      />

      {printOpen && (
        <PrintPreviewModal
          title={`${speciesProfile.name} Personal Journal (${filteredEntries.length} entries)`}
          htmlContent={printableHtml}
          filename={`${speciesProfile.name
            .toLowerCase()
            .replace(SLUG_NON_ALNUM_PATTERN, '-')}-personal-journal.html`}
          onClose={() => setPrintOpen(false)}
        />
      )}
    </div>
  );
}
