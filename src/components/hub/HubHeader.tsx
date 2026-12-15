/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The page header, quick route controls, live telemetry strip and the workspace section jump bar.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Section extracted verbatim from `ImportExportHubScreen.tsx` on 2026-12-02 (IMP-572). The screen
 * owns every handler, lock and piece of state; this module renders the same element tree in the
 * same order and keeps the same guards and formatting.
 */
import { ArrowLeft, Settings } from 'lucide-react';

import { ModuleOwned } from '../ModuleOwned';
import { PrintableReportsButton } from './PrintableReportsButton';
import type { BackupStatusEvaluation } from '../../domain/backupStatus';
import { VaultBackupMetadata } from '../../domain/backupVault';
import { formatByteSizePure } from '../../domain/imageOptimizationSpec';
import { AnimalPhoto, WorkspaceSnapshot } from '../../domain/models';
import { RollingBackupMeta } from '../../app/ports/storageProtection';
import type { Dispatch, KeyboardEvent, SetStateAction } from 'react';
type ImportExportHubSection = 'all' | 'sync' | 'backup' | 'imports' | 'exporters';

export interface HubHeaderProps {
  allPhotos: AnimalPhoto[];
  /** Cold-store animals and photos the archive exports carry; optional so direct renders stay 0. */
  coldStoreAnimalCount?: number;
  coldStorePhotoCount?: number;
  backupStatus: BackupStatusEvaluation | null;
  backupVaultEnabled: boolean;
  hubSections: { id: ImportExportHubSection; label: string; hint: string; }[];
  opfsSupported: boolean;
  opfsVaultBackups: VaultBackupMetadata[];
  rollingBackups: RollingBackupMeta[];
  sectionView: ImportExportHubSection;
  setSectionView: Dispatch<SetStateAction<ImportExportHubSection>>;
  totalStoredPhotoBytes: number;
  totalVaultEntries: number;
  engineName: string;
  onOpenReports?: () => void;
  onOpenSettings: () => void;
  snapshot: WorkspaceSnapshot;
}

/**
 * A count with its noun, written the way the tile reads aloud: "1 breeding", "2 breedings".
 *
 * The strip used to print a bare number beside a fixed plural, so a workspace with one breeding read
 * "1 breedings" and one snapshot read "1 snapshots". The noun stays a word rather than an icon so a
 * screen reader and a copy-paste both keep it, and a noun that is its own plural ("species") passes
 * the same form twice.
 */
export function countLabel(count: number, singular: string, plural = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

export function HubHeader({
  engineName,
  onOpenReports,
  onOpenSettings,
  snapshot,
  allPhotos,
  coldStoreAnimalCount = 0,
  coldStorePhotoCount = 0,
  backupStatus,
  backupVaultEnabled,
  hubSections,
  opfsSupported,
  opfsVaultBackups,
  rollingBackups,
  sectionView,
  setSectionView,
  totalStoredPhotoBytes,
  totalVaultEntries,
}: HubHeaderProps) {
  const totalAnimalCount = snapshot.animals.length + coldStoreAnimalCount;
  const totalPhotoCount = allPhotos.length + coldStorePhotoCount;
  // One tab is in the Tab order and the arrow keys move between them, the way a tab list works:
  // Left/Right step (and wrap), Up/Down do the same for the grid, Home/End jump to the ends, and the
  // shown section follows the focus.
  const moveSectionTab = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const last = hubSections.length - 1;
    const nextIndex =
      event.key === 'ArrowRight' || event.key === 'ArrowDown'
        ? index + 1 > last
          ? 0
          : index + 1
        : event.key === 'ArrowLeft' || event.key === 'ArrowUp'
          ? index - 1 < 0
            ? last
            : index - 1
          : event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? last
              : -1;
    if (nextIndex < 0) return;
    event.preventDefault();
    setSectionView(hubSections[nextIndex].id);
    event.currentTarget
      .closest('[role="tablist"]')
      ?.querySelectorAll<HTMLButtonElement>('[role="tab"]')
      [nextIndex]?.focus();
  };

  return (
    <>
{/* Page Header & Quick Route Controls */}
<div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-5 sm:p-6 space-y-4">
  <div className="flex flex-wrap items-start justify-between gap-4">
    <div className="space-y-1.5 min-w-0 max-w-2xl">
      <p className="text-xs text-[var(--workspace-muted)] font-mono">
        Offline-First Local Ownership · Engine: {engineName}
      </p>
      <h1
        id="page-title"
        className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-balance"
      >
        Import / Export Hub
      </h1>
      <p className="text-xs sm:text-sm text-[var(--workspace-muted)] leading-relaxed">
        Collaborate across multiple devices with zero-cloud sync, safeguard your workspace with
        redundant system backups, restore or import pedigree files, and export open formats.
      </p>
    </div>

    <div className="flex flex-wrap items-center gap-2 max-w-full">
      {/* The door belongs to the `reports` module: `ModuleOwned` drops it at runtime and
          `MODULE_MOUNTED_PANELS.reports` stubs its file out of a keeper build. */}
      {onOpenReports && (
        <ModuleOwned moduleId="reports" label="Reports">
          <PrintableReportsButton onOpen={onOpenReports} />
        </ModuleOwned>
      )}
      <button
        type="button"
        onClick={onOpenSettings}
        className="min-h-[44px] sm:min-h-[38px] max-w-full px-3.5 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-semibold hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1.5"
      >
        <ArrowLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <Settings className="w-3.5 h-3.5 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
        <span>Workspace Settings</span>
      </button>
    </div>
  </div>

  {/* Live Telemetry Summary Strip */}
  <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
    <div className="p-3 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]">
      <div className="text-[11px] text-[var(--workspace-muted)]">Workspace Records</div>
      <div className="font-mono font-semibold tabular-nums mt-0.5 break-words">
        {countLabel(totalAnimalCount, 'animal')} ·{' '}
        {countLabel(snapshot.breedings.length, 'breeding')}
      </div>
      <div className="text-[10px] font-mono tabular-nums text-[var(--workspace-muted)] mt-0.5 break-words">
        {countLabel(snapshot.speciesProfiles.length, 'species', 'species')} ·{' '}
        {countLabel(snapshot.tasks.length, 'chore')}
        {coldStoreAnimalCount > 0
          ? ` · ${countLabel(coldStoreAnimalCount, 'cold-store animal')}`
          : ''}
      </div>
    </div>
    <div className="p-3 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]">
      <div className="text-[11px] text-[var(--workspace-muted)]">Stored Photos</div>
      <div className="font-mono font-semibold tabular-nums mt-0.5 break-words">
        {countLabel(totalPhotoCount, 'photo')}
        {coldStorePhotoCount > 0 ? '' : ` · ${formatByteSizePure(totalStoredPhotoBytes)}`}
      </div>
      <div className="text-[10px] font-mono text-[var(--workspace-muted)] mt-0.5 break-words">
        {coldStorePhotoCount > 0
          ? `${countLabel(coldStorePhotoCount, 'cold-store photo')} · preserved in .ZIP & full .JSON`
          : 'Preserved in .ZIP & full .JSON'}
      </div>
    </div>
    {backupVaultEnabled && (
    <div className="p-3 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]">
      <div className="text-[11px] text-[var(--workspace-muted)]">Local Backups</div>
      <div className="font-mono font-semibold tabular-nums mt-0.5 break-words">
        {countLabel(totalVaultEntries, 'snapshot')}
      </div>
      <div className="text-[10px] font-mono text-[var(--workspace-muted)] mt-0.5 break-words">
        {opfsSupported
          ? `${opfsVaultBackups.length} saved locally · ${rollingBackups.length} rolling`
          : 'IndexedDB rolling mode'}
      </div>
    </div>
    )}
    <div className="p-3 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]">
      <div className="text-[11px] text-[var(--workspace-muted)]">Backup Status</div>
      <div
        className={`font-semibold mt-0.5 break-words ${
          backupStatus?.level === 'up_to_date'
            ? 'text-[var(--workspace-sage)]'
            : 'text-[var(--workspace-terracotta)]'
        }`}
      >
        {backupStatus
          ? backupStatus.level === 'up_to_date'
            ? 'Protected & Current'
            : 'Backup Recommended'
          : 'Ready'}
      </div>
      <div className="text-[10px] font-mono text-[var(--workspace-muted)] mt-0.5 break-words">
        {backupStatus ? `Last: ${backupStatus.lastExportLabel}` : 'No external export yet'}
      </div>
    </div>
  </div>

  {/* Workspace Section Filter / Jump Bar */}
  <div
    role="tablist"
    aria-label="Import and Export Hub Sections"
    className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 pt-1"
  >
    {hubSections.map((tab, index) => {
      const active = sectionView === tab.id;
      return (
        <button
          key={tab.id}
          id={`hub-tab-${tab.id}`}
          type="button"
          role="tab"
          aria-selected={active}
          aria-controls="hub-sections-panel"
          tabIndex={active ? 0 : -1}
          onKeyDown={(event) => moveSectionTab(event, index)}
          onClick={() => setSectionView(tab.id)}
          className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-left transition-colors ${
            active
              ? 'bg-[var(--workspace-accent-fill)] text-[var(--workspace-accent-on-fill)] border-transparent'
              : 'bg-[var(--workspace-canvas)] border-[var(--workspace-border)] text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)]'
          }`}
        >
          <div className="text-xs font-semibold break-words">{tab.label}</div>
          <div
            className={`text-[11px] break-words ${
              active ? 'opacity-90' : 'text-[var(--workspace-muted)]'
            }`}
          >
            {tab.hint}
          </div>
        </button>
      );
    })}
  </div>
</div>

    </>
  );
}
