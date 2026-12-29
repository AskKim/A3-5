/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Links to health reading, points at a folder of vet PDFs on your device, and reminds you to back those documents up separately.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Health Reference Wiki Links, Local Veterinary PDF Folder Pointer &
 * External Document-Folder Backup Reminder Panel (`HealthReferencePanel` & `HealthReferenceModal`).
 */

import React from 'react';
import {
  AlertTriangle,
  HeartPulse,
  X,
} from 'lucide-react';
import { usePlatformBridge } from '@app/PlatformBridgeContext';
import * as vetDocsPort from '../app/ports/vetDocsFolder';
import {
  MANUAL_OFFLINE_LINK_MESSAGE,
  useConnectivityStatus,
} from '../app/ports/storageProtection';
import { downloadBlobDirect } from '@utils/webFileActions';
import { useAccessibleDialog } from '@utils/useAccessibleDialog';
import { DialogShell } from './DialogShell';
import { ModuleBadge } from './ModuleBadgeInspectorHost';
import { HealthWikiCardsSection } from './settings-sync/HealthReferenceCards';
import type {
  HealthReferenceModalProps,
  HealthReferencePanelProps,
  HealthReferenceVetDocsStatus,
  HealthReferenceVetFileHandle,
} from './HealthReferencePanelPluginProps';
import { useHealthReferencePanel } from './healthReference/useHealthReferencePanel';
import { HealthReferencePdfFolder } from './healthReference/HealthReferencePdfFolder';
import { HealthReferenceBackupReminder } from './healthReference/HealthReferenceBackupReminder';

export type {
  HealthReferenceModalProps,
  HealthReferencePanelProps,
  HealthReferenceVetDocsPermissionState,
  HealthReferenceVetDocsPort,
  HealthReferenceVetDocsScan,
  HealthReferenceVetDocsStatus,
  HealthReferenceVetFileHandle,
} from './HealthReferencePanelPluginProps';

export function HealthReferencePanel({
  speciesName,
  initialSection = 'all',
  onStatusNotice,
  isOnline,
  offlineLinkMessage,
  vetDocs,
  openExternalUrl,
  downloadPdf,
}: HealthReferencePanelProps) {
  const ctx = useHealthReferencePanel({
    speciesName,
    initialSection,
    onStatusNotice,
    isOnline,
    offlineLinkMessage,
    vetDocs,
    openExternalUrl,
    downloadPdf,
  });

  const {
    headingId,
    panelError,
    setPanelError,
    wikiScope,
    setWikiScope,
    wikiGroups,
    totalWikiCount,
    visibleWikis,
    preferredSources,
    restrictedSources,
    showPreferredSources,
    setShowPreferredSources,
    handleRemovePreferredSource,
    handleAddPreferredSource,
    preferredNameInputId,
    preferredDomainInputId,
    preferredDescInputId,
    preferredNameDraft,
    setPreferredNameDraft,
    preferredDomainDraft,
    setPreferredDomainDraft,
    preferredDescDraft,
    setPreferredDescDraft,
    showRestrictedSources,
    setShowRestrictedSources,
    handleRemoveRestrictedSource,
    handleAddRestrictedSource,
    restrictedNameInputId,
    restrictedDomainInputId,
    restrictedReasonInputId,
    restrictedNameDraft,
    setRestrictedNameDraft,
    restrictedDomainDraft,
    setRestrictedDomainDraft,
    restrictedReasonDraft,
    setRestrictedReasonDraft,
    handleOpenWiki,
  } = ctx;

  return (
    <div
      aria-labelledby={headingId}
      className="relative space-y-6 text-[var(--workspace-ink)]"
    >
      <ModuleBadge moduleId="healthReference" />
      {/* Header Summary */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <h2 id={headingId} className="font-display text-lg font-semibold flex items-center gap-2">
            <HeartPulse className="w-5 h-5 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
            <span>Health Reference Wikis &amp; Offline Veterinary PDFs</span>
          </h2>
          <p className="text-xs text-[var(--workspace-muted)]">
            Curated online veterinary manuals for {speciesName} alongside a read-only local device
            folder pointer for your personal offline veterinary PDFs.
          </p>
        </div>

        <div className="text-xs text-[var(--workspace-muted)] font-mono tabular-nums whitespace-nowrap">
          {isOnline ? 'Online links ready' : 'Offline mode · local PDFs ready'}
        </div>
      </div>

      {panelError && (
        <div
          role="alert"
          className="px-3.5 py-2.5 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-xs flex items-start justify-between gap-2"
        >
          <div className="flex items-start gap-2 min-w-0">
            <AlertTriangle
              className="w-4 h-4 text-[var(--workspace-terracotta)] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <span className="break-words">{panelError}</span>
          </div>
          <button
            type="button"
            onClick={() => setPanelError(null)}
            aria-label="Dismiss error"
            className="text-[11px] underline shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Section 1: Curated External Health Wiki Links */}
      {initialSection !== 'pdfs' && (
        <HealthWikiCardsSection
          speciesName={speciesName}
          allowedLanguages={ctx.allowedLanguages}
          wikiScope={wikiScope}
          setWikiScope={setWikiScope}
          wikiGroups={wikiGroups}
          totalWikiCount={totalWikiCount}
          isOnline={isOnline}
          visibleWikis={visibleWikis}
          preferredSources={preferredSources}
          restrictedSources={restrictedSources}
          handleOpenWiki={handleOpenWiki}
          showPreferredSources={showPreferredSources}
          setShowPreferredSources={setShowPreferredSources}
          handleRemovePreferredSource={handleRemovePreferredSource}
          handleAddPreferredSource={handleAddPreferredSource}
          preferredNameInputId={preferredNameInputId}
          preferredDomainInputId={preferredDomainInputId}
          preferredDescInputId={preferredDescInputId}
          preferredNameDraft={preferredNameDraft}
          setPreferredNameDraft={setPreferredNameDraft}
          preferredDomainDraft={preferredDomainDraft}
          setPreferredDomainDraft={setPreferredDomainDraft}
          preferredDescDraft={preferredDescDraft}
          setPreferredDescDraft={setPreferredDescDraft}
          showRestrictedSources={showRestrictedSources}
          setShowRestrictedSources={setShowRestrictedSources}
          handleRemoveRestrictedSource={handleRemoveRestrictedSource}
          handleAddRestrictedSource={handleAddRestrictedSource}
          restrictedNameInputId={restrictedNameInputId}
          restrictedDomainInputId={restrictedDomainInputId}
          restrictedReasonInputId={restrictedReasonInputId}
          restrictedNameDraft={restrictedNameDraft}
          setRestrictedNameDraft={setRestrictedNameDraft}
          restrictedDomainDraft={restrictedDomainDraft}
          setRestrictedDomainDraft={setRestrictedDomainDraft}
          restrictedReasonDraft={restrictedReasonDraft}
          setRestrictedReasonDraft={setRestrictedReasonDraft}
        />
      )}

      {/* Section 2: Local Veterinary PDF Folder Pointer */}
      {initialSection !== 'wikis' && (
        <HealthReferencePdfFolder ctx={ctx} />
      )}

      {/* Section 3 is rendered inside the pdf folder section's trailing backup reminder */}
      {initialSection !== 'wikis' && (
        <HealthReferenceBackupReminder ctx={ctx} />
      )}
    </div>
  );
}

export function HealthReferenceModal({
  speciesName,
  initialSection = 'all',
  onStatusNotice,
  onClose,
}: HealthReferenceModalProps) {
  const connectivity = useConnectivityStatus();
  const platformBridge = usePlatformBridge();
  const dialogRef = useAccessibleDialog<HTMLDivElement>({
    isOpen: true,
    onClose,
  });

  return (
    <div
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
      className="fixed inset-0 kb-overlay z-(--z-modal) bg-black/55 backdrop-blur-[1px] flex items-center justify-center overflow-y-auto scrollbar-themed"
    >
      <DialogShell
        dialogRef={dialogRef}
        ariaLabel={`Health Reference Wikis & Veterinary PDFs for ${speciesName}`}
        className="w-full max-w-3xl kb-sheet-90vh overflow-y-auto rounded-2xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] shadow-xl p-5 sm:p-6 space-y-4 focus:outline-none scrollbar-themed"
      >
        <div className="flex items-center justify-between gap-2 pb-1">
          <span className="text-xs font-mono text-[var(--workspace-muted)]">
            {speciesName} Health Library
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close health reference modal"
            className="min-h-[40px] min-w-[40px] rounded-xl border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] flex items-center justify-center"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <HealthReferencePanel
          speciesName={speciesName}
          initialSection={initialSection}
          onStatusNotice={onStatusNotice}
          isOnline={connectivity.navigatorOnline}
          offlineLinkMessage={MANUAL_OFFLINE_LINK_MESSAGE}
          vetDocs={vetDocsPort}
          openExternalUrl={(url, purpose) =>
            Boolean(platformBridge.openExternalUrl?.(url, purpose))
          }
          downloadPdf={(fileName, blob) => downloadBlobDirect(fileName, blob)}
        />
      </DialogShell>
    </div>
  );
}
