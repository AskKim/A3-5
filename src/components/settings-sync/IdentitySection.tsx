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

export type IdentitySectionProps = Pick<
  SettingsSyncBindings,
  | 'baseId'
  | 'breederAddress'
  | 'breederCountry'
  | 'breederEmail'
  | 'breederLocation'
  | 'breederLogoDataUrl'
  | 'breederName'
  | 'breederPhone'
  | 'breederWebsite'
  | 'breederZip'
  | 'handleClearBreederLogo'
  | 'handleUploadBreederLogo'
  | 'logoError'
  | 'logoInputRef'
  | 'logoUploading'
  | 'safeBreederLogoDataUrl'
  | 'setBreederAddress'
  | 'setBreederCountry'
  | 'setBreederEmail'
  | 'setBreederLocation'
  | 'setBreederName'
  | 'setBreederPhone'
  | 'setBreederWebsite'
  | 'setBreederZip'
  | 'setShowcaseTagline'
  | 'setWorkspaceName'
  | 'showcaseTagline'
  | 'subunitOpen'
  | 'toggleSubunit'
  | 'workspaceName'
>;

export function IdentitySection(props: IdentitySectionProps) {
  const { baseId, breederAddress, breederCountry, breederEmail, breederLocation, breederLogoDataUrl, breederName, breederPhone, breederWebsite, breederZip, handleClearBreederLogo, handleUploadBreederLogo, logoError, logoInputRef, logoUploading, safeBreederLogoDataUrl, setBreederAddress, setBreederCountry, setBreederEmail, setBreederLocation, setBreederName, setBreederPhone, setBreederWebsite, setBreederZip, setShowcaseTagline, setWorkspaceName, showcaseTagline, subunitOpen, toggleSubunit, workspaceName } = props;

  return (
    <>
            <section
              id={`${baseId}-section-identity`}
              aria-labelledby={`${baseId}-heading-identity`}
              className="scroll-mt-4 bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-3xl p-5 sm:p-6 space-y-5 shadow-xs"
            >
              <button
                type="button"
                aria-expanded={subunitOpen.identity}
                aria-controls={`${baseId}-panel-identity`}
                onClick={() => toggleSubunit('identity')}
                className="w-full text-left flex items-start justify-between gap-3 group"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2
                      id={`${baseId}-heading-identity`}
                      className="font-display text-lg font-bold text-[var(--workspace-ink)] flex items-center gap-2"
                    >
                      <Sliders className="w-4 h-4 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
                      <span>Farm &amp; Breeder Identity</span>
                    </h2>
                    <span className="font-mono text-[11px] text-[var(--workspace-muted)] truncate">
                      {workspaceName || 'My Workspace'}
                      {breederName ? ` · ${breederName}` : ''}
                      {breederLogoDataUrl ? ' · Logo set' : ''}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--workspace-muted)] mt-0.5">
                    Workspace name, breeder identity, printed pedigree logo, and local contact details
                  </p>
                </div>
                <span className="inline-flex items-center shrink-0 text-[var(--workspace-muted)] group-hover:text-[var(--workspace-ink)] pt-1">
                  {subunitOpen.identity ? (
                    <ChevronUp className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="w-4 h-4" aria-hidden="true" />
                  )}
                </span>
              </button>

              {subunitOpen.identity && (
                <div
                  id={`${baseId}-panel-identity`}
                  className="space-y-5 pt-4 border-t border-[var(--workspace-border)]"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor={`${baseId}-workspaceName`}
                        className="block text-xs font-semibold text-[var(--workspace-ink)] mb-1"
                      >
                        Workspace / Farm / Rabbitry Name
                      </label>
                      <input
                        id={`${baseId}-workspaceName`}
                        type="text"
                        value={workspaceName}
                        onChange={(e) => setWorkspaceName(e.target.value)}
                        placeholder="e.g. Copper Creek Rabbitry"
                        className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm focus:border-[var(--workspace-sage)] transition-colors"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor={`${baseId}-breederName`}
                        className="block text-xs font-semibold text-[var(--workspace-ink)] mb-1"
                      >
                        Breeder Name (for Pedigrees &amp; Showcase)
                      </label>
                      <input
                        id={`${baseId}-breederName`}
                        type="text"
                        value={breederName}
                        onChange={(e) => setBreederName(e.target.value)}
                        placeholder="e.g. Jane &amp; John Doe"
                        className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm focus:border-[var(--workspace-sage)] transition-colors"
                      />
                    </div>
                  </div>

                  {/* Workspace / Rabbitry Logo */}
                  <div className="p-3.5 rounded-2xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        {safeBreederLogoDataUrl ? (
                          <img
                            src={safeBreederLogoDataUrl}
                            alt={`${workspaceName || 'Workspace'} logo`}
                            className="h-12 max-w-[120px] w-auto object-contain rounded-xl border border-[var(--workspace-border)] bg-white p-1 shrink-0"
                          />
                        ) : (
                          <div className="h-12 w-12 rounded-xl border border-dashed border-[var(--workspace-border)] bg-[var(--workspace-surface)] flex items-center justify-center shrink-0 text-[var(--workspace-muted)]">
                            <ImageIcon className="w-5 h-5" aria-hidden="true" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[var(--workspace-ink)]">
                            Workspace Logo (Printed Pedigree Header)
                          </div>
                          <p className="text-[11px] text-[var(--workspace-muted)]">
                            Optional raster image (PNG/JPG/WebP) printed next to your workspace title on formal pedigrees &amp; PDFs.
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <input
                          ref={logoInputRef}
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/gif"
                          onChange={handleUploadBreederLogo}
                          className="sr-only"
                          aria-label="Upload workspace or rabbitry logo"
                        />
                        <button
                          type="button"
                          disabled={logoUploading}
                          onClick={() => logoInputRef.current?.click()}
                          className="min-h-[36px] px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
                        >
                          <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                          {logoUploading ? 'Optimizing...' : breederLogoDataUrl ? 'Change Logo' : 'Upload Logo'}
                        </button>
                        {breederLogoDataUrl && (
                          <button
                            type="button"
                            onClick={handleClearBreederLogo}
                            aria-label="Remove workspace logo"
                            className="min-h-[36px] px-2.5 py-1.5 rounded-xl border border-[var(--workspace-border)] hover:bg-[var(--workspace-danger)]/10 text-xs font-medium text-[var(--workspace-danger)] inline-flex items-center gap-1 transition-colors"
                          >
                            <X className="w-3.5 h-3.5" aria-hidden="true" />
                            Remove
                          </button>
                        )}
                      </div>
                    </div>
                    {logoError && (
                      <p role="alert" className="text-[11px] text-[var(--workspace-danger)]">
                        {logoError}
                      </p>
                    )}
                  </div>

                  {/* Optional Contact, Address & Local Privacy */}
                  <div className="p-4 rounded-2xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-3.5">
                    <div>
                      <div className="text-xs font-semibold text-[var(--workspace-ink)]">
                        Workspace Contact &amp; Address Info (Optional)
                      </div>
                      <p className="text-[11px] text-[var(--workspace-muted)] mt-0.5 leading-relaxed">
                        Used to populate printed pedigree headers/footers, upcoming local weather forecasts,
                        and ARBA / BRC registry formats, as well as exported buyer stock catalogs.
                      </p>
                    </div>

                    <div className="p-2.5 rounded-xl border border-[var(--workspace-sage)]/50 bg-[var(--workspace-sage-tint)]/45 flex items-start gap-2.5 text-[11px] text-[var(--workspace-ink)]">
                      <ShieldCheck
                        className="w-4 h-4 text-[var(--workspace-sage)] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>
                        <strong>100% Local Privacy:</strong> Stored strictly inside your private local browser database
                        — never uploaded to remote servers. Appears only on documents or catalogs you explicitly export.
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="sm:col-span-2">
                        <label
                          htmlFor={`${baseId}-breederAddress`}
                          className="block text-[11px] font-medium text-[var(--workspace-muted)] mb-1"
                        >
                          Street Address
                        </label>
                        <input
                          id={`${baseId}-breederAddress`}
                          type="text"
                          placeholder="e.g. 1420 Meadow Lane"
                          value={breederAddress}
                          onChange={(e) => setBreederAddress(e.target.value)}
                          className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor={`${baseId}-breederLocation`}
                          className="block text-[11px] font-medium text-[var(--workspace-muted)] mb-1"
                        >
                          City / State / Region
                        </label>
                        <input
                          id={`${baseId}-breederLocation`}
                          type="text"
                          placeholder="e.g. Willamette Valley, OR"
                          value={breederLocation}
                          onChange={(e) => setBreederLocation(e.target.value)}
                          className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label
                            htmlFor={`${baseId}-breederZip`}
                            className="block text-[11px] font-medium text-[var(--workspace-muted)] mb-1"
                          >
                            ZIP / Postal Code
                          </label>
                          <input
                            id={`${baseId}-breederZip`}
                            type="text"
                            placeholder="e.g. 97301"
                            value={breederZip}
                            onChange={(e) => setBreederZip(e.target.value)}
                            className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor={`${baseId}-breederCountry`}
                            className="block text-[11px] font-medium text-[var(--workspace-muted)] mb-1"
                          >
                            Country
                          </label>
                          <input
                            id={`${baseId}-breederCountry`}
                            type="text"
                            placeholder="e.g. USA / UK"
                            value={breederCountry}
                            onChange={(e) => setBreederCountry(e.target.value)}
                            className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs"
                          />
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor={`${baseId}-breederPhone`}
                          className="block text-[11px] font-medium text-[var(--workspace-muted)] mb-1"
                        >
                          Phone Number
                        </label>
                        <input
                          id={`${baseId}-breederPhone`}
                          type="tel"
                          placeholder="(555) 123-4567"
                          value={breederPhone}
                          onChange={(e) => setBreederPhone(e.target.value)}
                          className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor={`${baseId}-breederEmail`}
                          className="block text-[11px] font-medium text-[var(--workspace-muted)] mb-1"
                        >
                          Inquiry Email
                        </label>
                        <input
                          id={`${baseId}-breederEmail`}
                          type="email"
                          placeholder="breeder@example.com"
                          value={breederEmail}
                          onChange={(e) => setBreederEmail(e.target.value)}
                          className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label
                          htmlFor={`${baseId}-breederWebsite`}
                          className="block text-[11px] font-medium text-[var(--workspace-muted)] mb-1"
                        >
                          Website / Public Link
                        </label>
                        <input
                          id={`${baseId}-breederWebsite`}
                          type="text"
                          placeholder="https://myrabbitry.github.io"
                          value={breederWebsite}
                          onChange={(e) => setBreederWebsite(e.target.value)}
                          className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label
                          htmlFor={`${baseId}-showcaseTagline`}
                          className="block text-[11px] font-medium text-[var(--workspace-muted)] mb-1"
                        >
                          Showcase Tagline / Pickup Terms
                        </label>
                        <input
                          id={`${baseId}-showcaseTagline`}
                          type="text"
                          placeholder="e.g. Registered breeding stock · Local pickup &amp; show transport available"
                          value={showcaseTagline}
                          onChange={(e) => setShowcaseTagline(e.target.value)}
                          className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </section>
    </>
  );
}
