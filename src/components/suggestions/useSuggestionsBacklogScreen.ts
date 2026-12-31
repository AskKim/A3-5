/** @license SPDX-License-Identifier: AGPL-3.0-or-later */
/**
 *
 * PART 1 — FOR HUMANS: The Suggestions Backlog screen state hook: ideas, backlog markdown, filters, copy, download and delete actions.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Owns the screen state and returns the model object its parts receive.
 */

import { useCallback, useDeferredValue, useEffect, useId, useMemo, useRef, useState } from 'react';
import type { AdminSuggestionsServices } from '../../domain/adminPluginTypes';
import { foldSearchText } from '../../domain/inputSanitization';
import { buildCapturedIdeasJsonExport, buildCapturedIdeasMarkdownExport, type CapturedIdeaEntry, MAX_CAPTURED_IDEA_LENGTH, type ParsedSuggestionsBacklog, parseSuggestionsBacklogMarkdown } from '../../domain/suggestionsBacklog';
import { formatTimestampedBackupSlug } from '../../domain/syncAndExports';
import { useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
import { copyTextWithFallback, downloadTextFile } from '@utils/webFileActions';

export function useSuggestionsBacklogScreen({ ideasBacklog, backlogMarkdown, storageFullBannerMessage, isQuotaExceededError, reportStorageWriteFailure }: AdminSuggestionsServices) {
  const searchId = useId();
  const exportLock = useAsyncSubmitLock({ postSettleCooldownMs: 250 });
  const feedbackTimerRef = useRef<number | null>(null);
  const isMountedRef = useRef(true);

  const [isCaptureOpen, setIsCaptureOpen] = useState(false);
  const [capturedIdeas, setCapturedIdeas] = useState<CapturedIdeaEntry[]>([]);
  const [ideasLoaded, setIdeasLoaded] = useState(false);
  const [ideasLoadFailed, setIdeasLoadFailed] = useState(false);
  const [ideasError, setIdeasError] = useState<string | null>(null);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const [selectedSectionId, setSelectedSectionId] = useState<string>('all');

  const parsedBacklog: ParsedSuggestionsBacklog = useMemo(
    () => parseSuggestionsBacklogMarkdown(backlogMarkdown),
    [backlogMarkdown]
  );

  const showTransientFeedback = useCallback((message: string) => {
    if (feedbackTimerRef.current !== null) {
      window.clearTimeout(feedbackTimerRef.current);
    }
    setActionFeedback(message);
    feedbackTimerRef.current = window.setTimeout(() => {
      if (isMountedRef.current) {
        setActionFeedback(null);
      }
      feedbackTimerRef.current = null;
    }, 4500);
  }, []);

  const loadIdeas = useCallback(() => {
    setIdeasError(null);
    setIdeasLoadFailed(false);
    setIdeasLoaded(false);
    void ideasBacklog
      .load()
      .then((ideas: CapturedIdeaEntry[]) => {
        if (!isMountedRef.current) return;
        setCapturedIdeas(ideas);
        setIdeasLoaded(true);
      })
      .catch((err) => {
        if (!isMountedRef.current) return;
        setIdeasError(
          err instanceof Error ? err.message : 'Could not load offline captured ideas.'
        );
        setIdeasLoadFailed(true);
        setIdeasLoaded(true);
      });
  }, [ideasBacklog]);

  useEffect(() => {
    isMountedRef.current = true;
    loadIdeas();

    return () => {
      isMountedRef.current = false;
      if (feedbackTimerRef.current !== null) {
        window.clearTimeout(feedbackTimerRef.current);
        feedbackTimerRef.current = null;
      }
    };
  }, [loadIdeas]);

  const handleIdeaSaved = useCallback(
    (result: { entry: CapturedIdeaEntry; ideas: CapturedIdeaEntry[]; truncated: boolean }) => {
      setCapturedIdeas(result.ideas);
      setIdeasError(null);
      setIdeasLoadFailed(false);
      showTransientFeedback(
        result.truncated
          ? `Idea saved offline (trimmed to ${MAX_CAPTURED_IDEA_LENGTH} characters).`
          : 'Idea sanitized and saved to your offline Pending Ideas list.'
      );
    },
    [ideasBacklog, showTransientFeedback]
  );

  const handleDeleteIdea = useCallback(
    async (id: string) => {
      try {
        const next = await ideasBacklog.remove(id);
        if (!isMountedRef.current) return;
        setCapturedIdeas(next);
        showTransientFeedback('Removed idea from offline pending list.');
      } catch (err) {
        // Surfaced to user via setIdeasError when still mounted.
        if (!isMountedRef.current) return;
        setIdeasError(err instanceof Error ? err.message : 'Could not remove idea.');
      }
    },
    [ideasBacklog, showTransientFeedback]
  );

  const handleClearIdeas = useCallback(async () => {
    await exportLock.runLocked(async () => {
      try {
        const next = await ideasBacklog.clear();
        if (!isMountedRef.current) return;
        setCapturedIdeas(next);
        showTransientFeedback('Cleared all pending captured ideas from offline storage.');
      } catch (err) {
        // Surfaced to user via setIdeasError when still mounted.
        if (!isMountedRef.current) return;
        setIdeasError(err instanceof Error ? err.message : 'Could not clear ideas.');
      }
    });
  }, [exportLock, ideasBacklog, showTransientFeedback]);

  const handleCopyIdeas = useCallback(async () => {
    await exportLock.runLocked(async () => {
      const markdown = buildCapturedIdeasMarkdownExport(capturedIdeas);
      const result = await copyTextWithFallback(markdown);
      if (!isMountedRef.current) return;
      if (result === 'clipboard' || result === 'execCommand') {
        showTransientFeedback(
          `Copied ${capturedIdeas.length} pending idea(s) as Markdown to clipboard.`
        );
      } else {
        setIdeasError('Clipboard access is restricted here. Use Export .md or Export .json instead.');
      }
    });
  }, [capturedIdeas, exportLock, showTransientFeedback]);

  const handleExportMarkdown = useCallback(async () => {
    await exportLock.runLocked(async () => {
      try {
        const markdown = buildCapturedIdeasMarkdownExport(capturedIdeas);
        const filename = `pedigree-captured-ideas-${formatTimestampedBackupSlug()}.md`;
        await downloadTextFile(filename, markdown, 'text/markdown');
        if (!isMountedRef.current) return;
        showTransientFeedback(`Downloaded ${filename} (${capturedIdeas.length} idea(s)).`);
      } catch (err) {
        // Export failure is surfaced to the user as a calm notice; no rethrow needed.
        if (!isMountedRef.current) return;
        setIdeasError('Could not export ideas as Markdown. Please try again.');
      }
    });
  }, [capturedIdeas, exportLock, showTransientFeedback]);

  const handleExportJson = useCallback(async () => {
    await exportLock.runLocked(async () => {
      try {
        const jsonText = buildCapturedIdeasJsonExport(capturedIdeas);
        const filename = `pedigree-captured-ideas-${formatTimestampedBackupSlug()}.json`;
        await downloadTextFile(filename, jsonText, 'application/json');
        if (!isMountedRef.current) return;
        showTransientFeedback(`Downloaded ${filename} (${capturedIdeas.length} idea(s)).`);
      } catch (err) {
        // Export failure is surfaced to the user as a calm notice; no rethrow needed.
        if (!isMountedRef.current) return;
        setIdeasError('Could not export ideas as JSON. Please try again.');
      }
    });
  }, [capturedIdeas, exportLock, showTransientFeedback]);

  const filteredSections = useMemo(() => {
    const q = foldSearchText(deferredSearchQuery);
    return parsedBacklog.sections
      .filter((sec) => selectedSectionId === 'all' || sec.id === selectedSectionId)
      .map((sec) => {
        if (!q) return sec;
        const matchedItems = sec.items.filter((item) => {
          if (foldSearchText(item.title).includes(q)) return true;
          if (item.codeTag && foldSearchText(item.codeTag).includes(q)) return true;
          return item.details.some(
            (d) =>
              foldSearchText(d.text).includes(q) ||
              (d.lead && foldSearchText(d.lead).includes(q))
          );
        });
        return { ...sec, items: matchedItems };
      })
      .filter((sec) => sec.items.length > 0);
  }, [parsedBacklog.sections, deferredSearchQuery, selectedSectionId]);

  const visibleItemCount = useMemo(
    () => filteredSections.reduce((sum, sec) => sum + sec.items.length, 0),
    [filteredSections]
  );

  const clearBacklogFilters = useCallback(() => {
    setSearchQuery('');
    setSelectedSectionId('all');
  }, []);

  return [
    searchId, exportLock, isCaptureOpen, setIsCaptureOpen, capturedIdeas, ideasLoaded,
    ideasLoadFailed, ideasError, actionFeedback, confirmClear, setConfirmClear,
    searchQuery, setSearchQuery, selectedSectionId, setSelectedSectionId, parsedBacklog,
    loadIdeas, handleIdeaSaved, handleDeleteIdea, handleClearIdeas, handleCopyIdeas,
    handleExportMarkdown, handleExportJson, filteredSections, visibleItemCount, clearBacklogFilters,
  ] as const;
}

export type SuggestionsBacklogScreenState = ReturnType<typeof useSuggestionsBacklogScreen>;
