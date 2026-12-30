/** @license SPDX-License-Identifier: AGPL-3.0-or-later */
/**
 *
 * PART 1 — FOR HUMANS: The Species Memo screen state hook: species scope, draft, preview mode, save state and flush handling.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Owns the screen state and returns the model object its parts receive.
 */
import { useEffect, useRef, useState, type ChangeEvent, type KeyboardEvent } from 'react';
import { onBeforeUnload } from '@utils/browserUiHelpers';
import { appendMemoTemplate, loadMemoPinPreference, saveMemoPinPreference, type MemoTemplate } from '../../domain/memoTemplates';
import { applyMemoFormatAction, MAX_SPECIES_MEMO_CHARS, sanitizeSpeciesMemo, toggleMemoChecklistLine, type MemoFormatAction } from '../../domain/speciesMemo';
import { CLASSES, type SpeciesMemoScreenFields } from './shared';
export function useSpeciesMemoScreen(props: SpeciesMemoScreenFields) {
  const { speciesProfile, onSaveMemo, onUpdateSettings, speciesProfiles, memoScope = 'species', allSpeciesMemoText, allSpeciesMemoUpdatedAt } = props;
  const isAllSpecies = memoScope === 'all';
  const targetId = isAllSpecies ? CLASSES.q : speciesProfile.id;
  const targetName = isAllSpecies ? 'All Species' : speciesProfile.name;
  const persistedMemo = sanitizeSpeciesMemo(
    isAllSpecies ? allSpeciesMemoText ?? '' : speciesProfile.memoText ?? ''
  );
  const persistedUpdatedAt = isAllSpecies
    ? allSpeciesMemoUpdatedAt
    : speciesProfile.memoUpdatedAt;
  const scopeOptions = speciesProfiles?.length ? [...speciesProfiles] : [speciesProfile];
  if (!isAllSpecies && !scopeOptions.some((sp) => sp.name === speciesProfile.name)) scopeOptions.unshift(speciesProfile);
  const [draft, setDraft] = useState<string>(persistedMemo);
  const [viewMode, setViewMode] = useState<'edit' | 'preview'>('edit');
  const [showEmojiBar, setShowEmojiBar] = useState<boolean>(true);
  const [confirmClear, setConfirmClear] = useState<boolean>(false);
  const [templateMenuOpen, setTemplateMenuOpen] = useState<boolean>(false);
  const [templateNotice, setTemplateNotice] = useState<string>('');
  const [runListOpen, setRunListOpen] = useState<boolean>(false);
  const [pinToDashboard, setPinToDashboard] = useState<boolean>(() =>
    isAllSpecies ? false : loadMemoPinPreference(speciesProfile.name)
  );
  const [saveError, setSaveError] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const templateButtonRef = useRef<HTMLButtonElement | null>(null);
  const templateMenuWrapRef = useRef<HTMLDivElement | null>(null);
  const pendingSelectionRef = useRef<{ start: number; end: number } | null>(null);
  const activeTargetIdRef = useRef<string>(targetId);
  const draftRef = useRef<string>(draft);
  const lastSavedRef = useRef<string>(persistedMemo);
  const inFlightSaveRef = useRef<{ id: string; text: string } | null>(null);
  const wasConfirmClearRef = useRef(false);
  const onSaveTargetRef = useRef<
    (id: string, text: string, options?: { silent?: boolean }) => Promise<unknown> | boolean | void
  >(() => {});
  draftRef.current = draft;
  onSaveTargetRef.current = (id, text, options) => {
    if (id === CLASSES.q) {
      return onUpdateSettings?.(
        { allSpeciesMemoText: text, allSpeciesMemoUpdatedAt: new Date().toISOString() },
        options
      );
    }
    return onSaveMemo(id, text, options);
  };
  const persistMemo = async (
    id: string,
    text: string,
    options?: { silent?: boolean }
  ): Promise<void> => {
    inFlightSaveRef.current = { id, text };
    try {
      if ((await onSaveTargetRef.current(id, text, options)) === false) throw 0;
      setSaveError(null);
      if (activeTargetIdRef.current === id && draftRef.current === text) {
        lastSavedRef.current = text;
      }
    } catch {
      // The alert below reports the failed save.
      setSaveError('Could not save this memo. Try again.');
    } finally {
      if (inFlightSaveRef.current?.id === id && inFlightSaveRef.current.text === text) {
        inFlightSaveRef.current = null;
      }
    }
  };
  // Reset local editor cleanly when switching species or between a species pad and All species.
  // The store echoes our own save back as the persisted memo; when that echo equals the draft we
  // already saved, keep the newer draft (a toolbar tap made during the save) instead of resetting.
  useEffect(() => {
    const prevId = activeTargetIdRef.current;
    const targetChanged = prevId !== targetId;
    if (targetChanged && draftRef.current !== lastSavedRef.current) {
      void onSaveTargetRef.current(prevId, sanitizeSpeciesMemo(draftRef.current), { silent: true });
    }
    activeTargetIdRef.current = targetId;
    const clean = sanitizeSpeciesMemo(
      isAllSpecies ? allSpeciesMemoText ?? '' : speciesProfile.memoText ?? ''
    );
    if (!targetChanged && clean === lastSavedRef.current) return;
    if (
      !targetChanged &&
      inFlightSaveRef.current?.id === targetId &&
      inFlightSaveRef.current.text === clean
    ) {
      return;
    }
    lastSavedRef.current = clean;
    setDraft(clean);
    setConfirmClear(false);
    setTemplateMenuOpen(false);
    setTemplateNotice('');
    setPinToDashboard(isAllSpecies ? false : loadMemoPinPreference(speciesProfile.name));
  }, [targetId, isAllSpecies, speciesProfile.name, speciesProfile.memoText, allSpeciesMemoText]);
  // Close template menu when clicking outside
  useEffect(() => {
    if (!templateMenuOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (
        templateMenuWrapRef.current &&
        !templateMenuWrapRef.current.contains(event.target as Node)
      ) {
        setTemplateMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, [templateMenuOpen]);
  // Flush any pending unsaved text when navigating away (e.g. straight to Settings & Backups)
  useEffect(() => {
    return () => {
      const clean = sanitizeSpeciesMemo(draftRef.current);
      if (clean !== lastSavedRef.current) {
        void onSaveTargetRef.current(activeTargetIdRef.current, clean, { silent: true });
      }
    };
  }, []);
  // Debounced local autosave while typing
  useEffect(() => {
    if (draft === lastSavedRef.current) return;
    const targetIdForSave = targetId;
    const nextValue = sanitizeSpeciesMemo(draft);
    const timer = window.setTimeout(() => {
      void persistMemo(targetIdForSave, nextValue, { silent: true });
    }, 450);
    return () => window.clearTimeout(timer);
  }, [draft, targetId]);
  // Restore cursor/selection cleanly after formatting bar action
  useEffect(() => {
    const pending = pendingSelectionRef.current;
    if (!pending || !textareaRef.current) return;
    pendingSelectionRef.current = null;
    const el = textareaRef.current;
    el.focus();
    el.setSelectionRange(pending.start, pending.end);
  }, [draft]);
  const flushSaveNow = async (silent: boolean) => {
    const clean = sanitizeSpeciesMemo(draftRef.current);
    if (clean !== draftRef.current) {
      draftRef.current = clean;
      setDraft(clean);
    }
    if (clean === lastSavedRef.current) return;
    await persistMemo(targetId, clean, { silent });
  };
  const handleDraftChange = (e: ChangeEvent<HTMLTextAreaElement>) => setDraft(sanitizeSpeciesMemo(e.target.value));
  const handleFormat = (action: MemoFormatAction) => {
    if (viewMode !== 'edit') {
      setViewMode('edit');
    }
    const el = textareaRef.current;
    const selStart = el ? el.selectionStart : draft.length;
    const selEnd = el ? el.selectionEnd : draft.length;
    const res = applyMemoFormatAction(draft, selStart, selEnd, action);
    pendingSelectionRef.current = {
      start: res.nextSelectionStart,
      end: res.nextSelectionEnd,
    };
    setDraft(res.nextText);
  };
  const handleMemoKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey) {
      const key = e.key.toLowerCase();
      if (key === 'b') {
        e.preventDefault();
        handleFormat({ type: 'bold' });
      } else if (key === 'i') {
        e.preventDefault();
        handleFormat({ type: 'italic' });
      } else if (key === 's') {
        e.preventDefault();
        void flushSaveNow(false);
      }
    }
  };
  const handleTogglePreviewChecklist = (lineIndex: number) => {
    const next = toggleMemoChecklistLine(draft, lineIndex);
    setDraft(next);
    draftRef.current = next;
    void persistMemo(targetId, next, { silent: true });
  };
  const handleInsertTemplate = (template: MemoTemplate) => {
    const result = appendMemoTemplate(draftRef.current, template.body, MAX_SPECIES_MEMO_CHARS);
    setTemplateMenuOpen(false);
    setViewMode('edit');
    setDraft(result.nextText);
    lastSavedRef.current = result.nextText;
    void onSaveTargetRef.current(targetId, result.nextText, { silent: true });
    pendingSelectionRef.current = {
      start: result.nextText.length,
      end: result.nextText.length,
    };
    if (result.truncated) {
      setTemplateNotice(
        `Added part of ${template.label} template — reached the ${MAX_SPECIES_MEMO_CHARS.toLocaleString('en-US')}-character limit. Existing notes were kept.`
      );
    } else {
      setTemplateNotice(`Added ${template.label} template below your note.`);
    }
  };
  const handleTogglePin = () => {
    if (isAllSpecies) return;
    const next = !pinToDashboard;
    setPinToDashboard(next);
    const ok = saveMemoPinPreference(speciesProfile.name, next);
    if (!ok) {
      setTemplateNotice(
        next
          ? 'Pinned for this session only — device storage is full or blocked.'
          : 'Unpinned for this session only — device storage is full or blocked.'
      );
    } else {
      setTemplateNotice(
        next
          ? `Pinned ${speciesProfile.name} memo excerpt to Dashboard.`
          : `Unpinned ${speciesProfile.name} memo excerpt from Dashboard.`
      );
    }
  };
  const handleClearMemo = () => {
    setDraft('');
    draftRef.current = '';
    setConfirmClear(false);
    void persistMemo(targetId, '', { silent: false });
  };
  const hasUnsavedChanges = draft !== lastSavedRef.current;
  useEffect(() => {
    if (!hasUnsavedChanges) return;
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [hasUnsavedChanges]);
  return [
    speciesProfile, isAllSpecies, targetName, scopeOptions, draft, viewMode, setViewMode, runListOpen, setRunListOpen,
    pinToDashboard, saveError, hasUnsavedChanges, flushSaveNow,
    persistedUpdatedAt, showEmojiBar, setShowEmojiBar, confirmClear, setConfirmClear, templateMenuOpen, setTemplateMenuOpen,
    templateNotice, setTemplateNotice, textareaRef, templateButtonRef, templateMenuWrapRef, wasConfirmClearRef,
    handleDraftChange, handleFormat, handleMemoKeyDown, handleTogglePreviewChecklist,
    handleInsertTemplate, handleTogglePin, handleClearMemo,
  ] as const;
}
export type SpeciesMemoScreenState = ReturnType<typeof useSpeciesMemoScreen>;
