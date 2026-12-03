/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: One panel of the settings screen, moved out verbatim so the screen is a
 * composition of the panels it renders.
 * PART 2 — FOR AI / DEVELOPERS: IMP-597; the bindings slice this panel reads is its props type.
 */
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Preferences, calendar setup, appearance, and the buttons that launch backups and tools.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Workspace Preferences, Calendar Integration, Appearance Studio & Backup/Tool Launchers (`Settings`).
 * Logically organized with a default-open Top Navigation & Status Hub plus 6 collapsible subunits
 * (all defaulting to collapsed until expanded individually or via "Open All"):
 * - Top Unit (Open by default): Title, "Open All / Collapse All" control, unified Quick Launchers
 *   (Backup Hub, Health Library, Help Guides, Developer, About, Prompts), Jump-to-Section nav,
 *   and Live Status strip.
 * 1. Farm & Breeder Details (Workspace name, Breeder name, Logo, Contact & Address with 100% Local Privacy)
 * 2. Species & Pedigree Standards (Merged Species Setup + Units, Currency & Pedigree)
 * 3. Appearance & Custom Color Studio (Theme mode, Warm presets, Custom color pickers)
 * 4. Calendar Integration & Task Alarms (Destination modes, Google calendar, Automated dispatch, Alarms)
 * 5. Device Storage, Photos & Memory (Storage meter, Compression presets, OPFS auto-offload, Device tier)
 * 6. Backup, Sync, Install & Shortcuts (Merged Backup/Sync/Install/Health + Keyboard Shortcuts)
 */

import {
  AlertTriangle,
  ArrowLeftRight,
  Bell,
  BookOpen,
  CalendarPlus,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  ExternalLink,
  FileCode2,
  FolderSync,
  HardDrive,
  HeartPulse,
  HelpCircle,
  Image as ImageIcon,
  Info,
  LogOut,
  Moon,
  Palette,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Settings,
  ShieldCheck,
  Sliders,
  Smartphone,
  Sparkles,
  Sun,
  Terminal,
  Upload,
  X,
} from 'lucide-react';
import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { DialogShell } from '.././DialogShell';
import { BackupStatusEvaluation } from '../../domain/backupStatus';
import { VaultBackupMetadata } from '../../domain/backupVault';
import {
  CALENDAR_ALARM_LEAD_OPTIONS,
  formatCalendarAlarmSummary,
} from '../../domain/calendarExport';
import {
  calculateSavingsPercent,
  formatByteSizePure,
  IMAGE_OPTIMIZATION_PRESETS,
  ImageOptimizationPresetId,
} from '../../domain/imageOptimizationSpec';
import {
  WorkspaceSnapshot,
  WorkspaceSettings,
  WorkspaceTask,
  CalendarDeliveryMode,
  CalendarSyncSettings,
  normalizeCalendarAlarmList,
  normalizeCalendarSyncSettings,
  normalizeCurrencyCode,
  SpeciesProfile,
  WeightUnit,
} from '../../domain/models';
import {
  CustomThemeColors,
  DEFAULT_WARM_THEME_COLORS,
  WARM_THEME_PRESETS,
} from '../../domain/themePalette';
import { sanitizeSafeRasterImageDataUrl } from '../../domain/inputSanitization';
import { isAppRouteEnabled } from '@app/ModuleHider';
import { PEDIGREE_APP_CONFIG } from '@app/ModuleHider';
import { usePlatformBridge } from '@app/PlatformBridgeContext';
import type { DeviceCapabilityController } from '../../app/ports/deviceCapabilityDetector';
import { hasShippedGoogleCalendarClientId } from '../../app/pedigreeCalendarClient';
import { CalendarImportModal } from '.././CalendarImportModal';
import {
  normalizeCalendarImportSettings,
  normalizeSpeciesCalendarCode,
  speciesClaimingCode,
  speciesCodeFor,
  withSpeciesCalendarCode,
  type CalendarImportSettings,
} from '../../domain/calendarImportSettings';
import { getImageOptimizerPort } from '../../app/ports/imageOptimizer';
import {
  RollingBackupMeta,
  StorageProtectionStatus,
  usePWAInstall,
} from '../../app/ports/storageProtection';
import {
  fetchUpcomingGoogleCalendarEvents,
  getGoogleCalendarAccessToken,
  setGoogleCalendarAccessToken,
  type GoogleCalendarEventSummary,
  type GoogleCalendarOption,
} from '../../utils/googleCalendarClient';
import { AdminBuildStamp } from '.././AdminBuildStamp';
import { DeviceCapabilityCard } from '.././DeviceCapabilityCard';
import { SampleDataNotice } from '.././SampleDataNotice';
import { ImageCompressionNotice } from '.././ImageCompressionNotice';
import type { ImportExportHubSection } from '.././ImportExportHubScreen';
import { SpeciesEditorModal } from '.././SpeciesEditorModal';
import { AboutModal } from '.././AboutModal';
import { PromptsDirectoryScreen } from '.././PromptsDirectoryScreen';
import type {
  CloudSyncClientState,
  RunCloudAppFolderSyncResult,
} from '../../app/ports/cloudAppFolderSync';

import type { SettingsSyncBindings } from './useSettingsSyncBindings';
import { WEIGHT_UNIT_LABELS } from './settingsSyncTypes';

export type SpeciesStandardsSectionProps = Pick<
  SettingsSyncBindings,
  | 'baseId'
  | 'currencyCode'
  | 'defaultGenerations'
  | 'defaultSpecies'
  | 'enableJudgeNotebook'
  | 'includePhotoOnPedigree'
  | 'pinnedLandingSpecies'
  | 'preferredUnit'
  | 'setCurrencyCode'
  | 'setDefaultGenerations'
  | 'setDefaultSpecies'
  | 'setEnableJudgeNotebook'
  | 'setIncludePhotoOnPedigree'
  | 'setPinnedLandingSpecies'
  | 'setPreferredUnit'
  | 'setShowCustomSpeciesModal'
  | 'setShowHomeSummaryGrid'
  | 'showHomeSummaryGrid'
  | 'speciesProfiles'
  | 'subunitOpen'
  | 'toggleSubunit'
>;

export function SpeciesStandardsSection(props: SpeciesStandardsSectionProps) {
  const { baseId, currencyCode, defaultGenerations, defaultSpecies, enableJudgeNotebook, includePhotoOnPedigree, pinnedLandingSpecies, preferredUnit, setCurrencyCode, setDefaultGenerations, setDefaultSpecies, setEnableJudgeNotebook, setIncludePhotoOnPedigree, setPinnedLandingSpecies, setPreferredUnit, setShowCustomSpeciesModal, setShowHomeSummaryGrid, showHomeSummaryGrid, speciesProfiles, subunitOpen, toggleSubunit } = props;

  return (
    <>
            <section
              id={`${baseId}-section-species_standards`}
              aria-labelledby={`${baseId}-heading-species_standards`}
              className="scroll-mt-4 bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-3xl p-5 sm:p-6 space-y-5 shadow-xs"
            >
              <button
                type="button"
                aria-expanded={subunitOpen.species_standards}
                aria-controls={`${baseId}-panel-species_standards`}
                onClick={() => toggleSubunit('species_standards')}
                className="w-full text-left flex items-start justify-between gap-3 group"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2
                      id={`${baseId}-heading-species_standards`}
                      className="font-display text-lg font-bold text-[var(--workspace-ink)] flex items-center gap-2"
                    >
                      <Sparkles className="w-4 h-4 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
                      <span>Species, Workspace &amp; Pedigree Standards</span>
                    </h2>
                    <span className="font-mono text-[11px] text-[var(--workspace-muted)]">
                      {defaultSpecies} · {WEIGHT_UNIT_LABELS[preferredUnit]} · {currencyCode} ·{' '}
                      {defaultGenerations} Gen
                    </span>
                  </div>
                  <p className="text-xs text-[var(--workspace-muted)] mt-0.5">
                    Primary species, startup landing, view options, weight units, currency, and chart depth
                  </p>
                </div>
                <span className="inline-flex items-center shrink-0 text-[var(--workspace-muted)] group-hover:text-[var(--workspace-ink)] pt-1">
                  {subunitOpen.species_standards ? (
                    <ChevronUp className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="w-4 h-4" aria-hidden="true" />
                  )}
                </span>
              </button>

              {subunitOpen.species_standards && (
                <div
                  id={`${baseId}-panel-species_standards`}
                  className="space-y-5 pt-4 border-t border-[var(--workspace-border)]"
                >
                  {/* Subsection A: Species & Startup Workspace */}
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--workspace-muted)]">
                        Species &amp; Startup Workspace
                      </h3>
                      <button
                        type="button"
                        onClick={() => setShowCustomSpeciesModal(true)}
                        className="min-h-[34px] px-3 py-1 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shadow-2xs hover:opacity-95"
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Add Custom Livestock</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor={`${baseId}-defaultSpecies`}
                          className="block text-xs font-semibold text-[var(--workspace-ink)] mb-1"
                        >
                          Default Primary Species
                        </label>
                        <select
                          id={`${baseId}-defaultSpecies`}
                          value={defaultSpecies}
                          onChange={(e) => setDefaultSpecies(e.target.value)}
                          className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm font-medium"
                        >
                          {speciesProfiles.map((sp) => (
                            <option key={sp.id} value={sp.name}>
                              {sp.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor={`${baseId}-pinnedLandingSpecies`}
                          className="block text-xs font-semibold text-[var(--workspace-ink)] mb-1"
                        >
                          Pinned Startup Landing Page
                        </label>
                        <select
                          id={`${baseId}-pinnedLandingSpecies`}
                          value={pinnedLandingSpecies}
                          onChange={(e) => setPinnedLandingSpecies(e.target.value)}
                          className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm font-medium"
                        >
                          <option value="">All-Species Workspace Home Page (Summary Cards)</option>
                          {speciesProfiles.map((sp) => (
                            <option key={sp.id} value={sp.name}>
                              Open Directly Inside {sp.name} Workspace Hub
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Configured Species Overview Badges */}
                    <div className="p-3.5 rounded-2xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-2">
                      <div className="text-xs font-semibold text-[var(--workspace-ink)]">
                        Configured Species Profiles ({speciesProfiles.length})
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {speciesProfiles.map((sp) => (
                          <span
                            key={sp.id}
                            className="px-2.5 py-1 rounded-xl text-xs font-medium bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-[var(--workspace-ink)]"
                          >
                            {sp.name}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Workspace View Options */}
                    <div className="space-y-2.5 text-xs">
                      <label className="flex items-center gap-2.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={showHomeSummaryGrid}
                          onChange={(e) => setShowHomeSummaryGrid(e.target.checked)}
                          className="w-4 h-4 accent-[var(--workspace-sage)] rounded"
                        />
                        <span className="text-[var(--workspace-ink)]">
                          Show condensed 4-square summary strip on Home and Species pages
                        </span>
                      </label>

                      <label className="flex items-center gap-2.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={enableJudgeNotebook}
                          onChange={(e) => setEnableJudgeNotebook(e.target.checked)}
                          className="w-4 h-4 accent-[var(--workspace-sage)] rounded"
                        />
                        <span className="text-[var(--workspace-ink)]">
                          Enable The Judge&apos;s Notebook (show judge bids, contracts, club directory &amp; travel expenses module)
                        </span>
                      </label>
                    </div>
                  </div>

                  {/* Subsection B: Units, Currency & Pedigree Standards */}
                  <div className="pt-4 border-t border-[var(--workspace-border)] space-y-4">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--workspace-muted)]">
                      Units, Currency &amp; Pedigree Standards
                    </h3>

                    {/* Default Weight Unit */}
                    <div className="space-y-2">
                      <span className="block text-xs font-semibold text-[var(--workspace-ink)]">
                        Default Weight Display Unit
                      </span>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {(
                          [
                            ['lbs_oz', 'Pounds & Oz'],
                            ['lbs', 'Decimal Pounds'],
                            ['kg', 'Kilograms (Metric)'],
                            ['grams', 'Grams (Metric)'],
                          ] as const
                        ).map(([val, label]) => (
                          <button
                            key={val}
                            type="button"
                            aria-pressed={preferredUnit === val}
                            onClick={() => setPreferredUnit(val)}
                            className={`min-h-[40px] px-3 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                              preferredUnit === val
                                ? 'bg-[var(--workspace-accent-fill)] text-[var(--workspace-accent-on-fill)] border-transparent shadow-2xs'
                                : 'border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* Currency */}
                      <div>
                        <label
                          htmlFor={`${baseId}-currencyCode`}
                          className="block text-xs font-semibold text-[var(--workspace-ink)] mb-1"
                        >
                          Report Currency
                        </label>
                        <select
                          id={`${baseId}-currencyCode`}
                          value={currencyCode}
                          onChange={(e) => setCurrencyCode(e.target.value)}
                          className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm font-mono"
                        >
                          <option value="USD">USD ($)</option>
                          <option value="CAD">CAD (CA$)</option>
                          <option value="GBP">GBP (£)</option>
                          <option value="EUR">EUR (€)</option>
                          <option value="AUD">AUD (A$)</option>
                          <option value="NZD">NZD (NZ$)</option>
                        </select>
                      </div>

                      {/* Pedigree Depth */}
                      <div>
                        <span className="block text-xs font-semibold text-[var(--workspace-ink)] mb-1">
                          Default Pedigree Depth
                        </span>
                        <div className="grid grid-cols-4 gap-1.5">
                          {([3, 4, 5, 6] as const).map((g) => (
                            <button
                              key={g}
                              type="button"
                              aria-pressed={defaultGenerations === g}
                              onClick={() => setDefaultGenerations(g)}
                              className={`min-h-[42px] px-2 py-2 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap ${
                                defaultGenerations === g
                                  ? 'bg-[var(--workspace-accent-fill)] text-[var(--workspace-accent-on-fill)] border-transparent shadow-2xs'
                                  : 'border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]'
                              }`}
                            >
                              {g} Gen
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Pedigree Print Photo Toggle */}
                    <div className="pt-2 border-t border-[var(--workspace-border)] text-xs">
                      <label className="flex items-center gap-2.5 cursor-pointer flex-wrap">
                        <input
                          type="checkbox"
                          checked={includePhotoOnPedigree}
                          onChange={(e) => setIncludePhotoOnPedigree(e.target.checked)}
                          className="w-4 h-4 accent-[var(--workspace-sage)] rounded"
                        />
                        <span className="text-[var(--workspace-ink)]">
                          Include animal&apos;s primary photo on printed .HTM / PDF pedigrees
                        </span>
                      </label>
                    </div>
                  </div>
                </div>
              )}
            </section>
    </>
  );
}
