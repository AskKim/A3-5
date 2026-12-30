/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Wiki-link and source-policy actions for the Health Reference panel.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Handles opening curated links, offline refusal, and preferred or restricted source edits.
 */

import { useCallback } from 'react';
import React from 'react';
import {
  findMatchingRestrictedWikiSource,
  evaluateVetDocsBackupReminder,
} from '@askkim/health-reference/healthReference';
import type { HealthReferencePanelProps } from '../HealthReferencePanelPluginProps';
import type { HealthReferencePanelState } from './healthReferencePanelStateType';

export function useHealthReferencePanelActionsWiki(
  props: HealthReferencePanelProps,
  state: HealthReferencePanelState
) {
  const { speciesName, onStatusNotice, openExternalUrl, vetDocs, isOnline, offlineLinkMessage } = props;
  const {
    setPanelError,
    setWikiScope,
    setPreferredSources,
    setPreferredNameDraft,
    setPreferredDomainDraft,
    setPreferredDescDraft,
    setRestrictedSources,
    setRestrictedNameDraft,
    setRestrictedDomainDraft,
    setRestrictedReasonDraft,
    setShowPreferredSources,
    setShowRestrictedSources,
    preferredNameDraft,
    preferredDomainDraft,
    preferredDescDraft,
    restrictedNameDraft,
    restrictedDomainDraft,
    restrictedReasonDraft,
    preferredSources,
    restrictedSources,
    status,
    setStatus,
    wikiGroups,
  } = state;

  const handleOpenWiki = useCallback((ref: import('@askkim/health-reference/healthReference').HealthWikiReference) => {
    setPanelError(null);
    if (!isOnline) {
      setPanelError(offlineLinkMessage);
      return;
    }
    const matchedRestriction = findMatchingRestrictedWikiSource(ref, restrictedSources);
    if (matchedRestriction) {
      setPanelError(
        `Blocked external wiki link "${ref.title}" because "${matchedRestriction.name}" is on the restricted sources list.`
      );
      return;
    }
    const opened = Boolean(openExternalUrl?.(ref.url, 'health_wiki'));
    if (!opened) {
      setPanelError(`Could not open external link for "${ref.title}".`);
    }
  }, [isOnline, offlineLinkMessage, restrictedSources, openExternalUrl, setPanelError]);

  const handleAddRestrictedSource = useCallback((e: React.FormEvent) => {
    e.preventDefault();
    setPanelError(null);
    const cleanName = restrictedNameDraft.trim();
    const cleanDomain = restrictedDomainDraft.trim();
    if (!cleanName && !cleanDomain) {
      setPanelError('Enter a restricted source name or domain (e.g., example.org).');
      return;
    }
    const next = vetDocs.addCustomRestrictedWikiSource({
      name: cleanName || cleanDomain,
      domain: cleanDomain,
      reason: restrictedReasonDraft.trim(),
    });
    setRestrictedSources(next);
    setRestrictedNameDraft('');
    setRestrictedDomainDraft('');
    setRestrictedReasonDraft('');
    onStatusNotice?.(`Restricted wiki source "${cleanName || cleanDomain}" added.`);
  }, [restrictedNameDraft, restrictedDomainDraft, restrictedReasonDraft, vetDocs, setRestrictedSources, setRestrictedNameDraft, setRestrictedDomainDraft, setRestrictedReasonDraft, setPanelError, onStatusNotice]);

  const handleRemoveRestrictedSource = useCallback((source: import('@askkim/health-reference/healthReference').RestrictedWikiSource) => {
    if (source.builtIn) return;
    setPanelError(null);
    const next = vetDocs.removeCustomRestrictedWikiSource(source.id);
    setRestrictedSources(next);
    onStatusNotice?.(`Removed "${source.name}" from custom restricted wiki sources.`);
  }, [vetDocs, setRestrictedSources, setPanelError, onStatusNotice]);

  const handleAddPreferredSource = useCallback((e: React.FormEvent) => {
    e.preventDefault();
    setPanelError(null);
    const cleanName = preferredNameDraft.trim();
    const cleanDomain = preferredDomainDraft.trim();
    if (!cleanName && !cleanDomain) {
      setPanelError('Enter a preferred source name or domain (e.g., extension.umn.edu).');
      return;
    }
    const isSuffix = cleanDomain.startsWith('.');
    const next = vetDocs.addCustomPreferredWikiSource({
      name: cleanName || cleanDomain,
      domain: isSuffix ? undefined : cleanDomain,
      domainSuffix: isSuffix ? cleanDomain : undefined,
      description: preferredDescDraft.trim(),
    });
    setPreferredSources(next);
    setPreferredNameDraft('');
    setPreferredDomainDraft('');
    setPreferredDescDraft('');
    onStatusNotice?.(`Preferred wiki source "${cleanName || cleanDomain}" added.`);
  }, [preferredNameDraft, preferredDomainDraft, preferredDescDraft, vetDocs, setPreferredSources, setPreferredNameDraft, setPreferredDomainDraft, setPreferredDescDraft, setPanelError, onStatusNotice]);

  const handleRemovePreferredSource = useCallback((source: import('@askkim/health-reference/healthReference').PreferredWikiSource) => {
    if (source.builtIn) return;
    setPanelError(null);
    const next = vetDocs.removeCustomPreferredWikiSource(source.id);
    setPreferredSources(next);
    onStatusNotice?.(`Removed "${source.name}" from custom preferred wiki sources.`);
  }, [vetDocs, setPreferredSources, setPanelError, onStatusNotice]);

  const applyReminderMeta = useCallback((updated: import('@askkim/health-reference/healthReference').VetDocsFolderMeta) => {
    setStatus((prev) =>
      prev
        ? {
            ...prev,
            meta: updated,
            reminder: evaluateVetDocsBackupReminder(updated, Date.now(), prev.hasDirectoryHandle),
          }
        : prev
    );
  }, [setStatus]);

  const handleMarkBackedUpToday = useCallback(() => {
    setPanelError(null);
    applyReminderMeta(vetDocs.markVetDocsBackedUpNow());
    onStatusNotice?.('Recorded external veterinary PDF folder backup date.');
  }, [setPanelError, applyReminderMeta, vetDocs, onStatusNotice]);

  const handleSnooze7Days = useCallback(() => {
    setPanelError(null);
    applyReminderMeta(vetDocs.snoozeVetDocsBackupReminder(7));
  }, [setPanelError, applyReminderMeta, vetDocs]);

  const handleIntervalChange = useCallback((days: import('@askkim/health-reference/healthReference').VetDocsReminderIntervalDays) => {
    setPanelError(null);
    applyReminderMeta(vetDocs.setVetDocsReminderIntervalDays(days));
  }, [setPanelError, applyReminderMeta, vetDocs]);

  const handleSetWikiScope = setWikiScope;

  return {
    handleOpenWiki,
    handleAddRestrictedSource,
    handleRemoveRestrictedSource,
    handleAddPreferredSource,
    handleRemovePreferredSource,
    handleMarkBackedUpToday,
    handleSnooze7Days,
    handleIntervalChange,
  };
}
