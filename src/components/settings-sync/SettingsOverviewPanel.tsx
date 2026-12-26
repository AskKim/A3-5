/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The settings page's top panel: title, version, Offline-First badge, Open All / Collapse All, quick launchers, section jump navigation and the live status ribbon.
 * PART 2 — FOR AI / DEVELOPERS: IMP-597; the bindings slice this panel reads is its props type. The
 * header (title, Open All / Collapse All, section jump navigation, notices) renders at the top of
 * the screen; the collapsible quick launchers and live status ribbon render after the sections.
 */

import { CLASSES } from './settingsClasses';
import { resolveActiveThemePreset } from '../../domain/themePalette';
import {
  AlertTriangle,
  ArrowLeftRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  HeartPulse,
  Info,
  Settings,
  X,
} from 'lucide-react';

import { isAppRouteEnabled } from '@app/ModuleHider';
import { PEDIGREE_APP_CONFIG } from '@app/ModuleHider';
import { BackControl } from '../BackControl';

import type { SettingsSyncBindings } from './useSettingsSyncBindings';

/** One shared class string for the Developer and Admin troubleshooting buttons, kept in warning colours. */
const TROUBLESHOOTING_BUTTON_CLASS =
  `${CLASSES.L} border border-dashed border-[var(--workspace-terracotta)] bg-[var(--workspace-terracotta-tint)] text-xs ${CLASSES.c}`;

/** Shared card styling for the top header and the collapsible quick links/status panel. */
const SETTINGS_CARD_CLASS =
  `bg-[var(--workspace-surface)] ${CLASSES.a} rounded-3xl p-5 sm:p-6 space-y-4 shadow-xs`;

/** Shared class string for the canvas-coloured Quick Launcher buttons. */
const LAUNCHER_BUTTON_CLASS =
  `${CLASSES.L} ${CLASSES.a} ${CLASSES.M} text-xs ${CLASSES.c} ${CLASSES.g} gap-1.5 transition-colors shadow-2xs`;

type SettingsOverviewPanelProps = Pick<
  SettingsSyncBindings,
  | 'activeSpeciesName'
  | 'backupStatus'
  | 'activeJumpSection'
  | 'onBackToWorkspace'
  | 'baseId'
  | 'customColors'
  | 'defaultSpecies'
  | 'enableJudgeNotebook'
  | 'handleOpenAboutTrigger'
  | 'handleToggleOpenAll'
  | 'isDark'
  | 'isEverythingOpen'
  | 'jumpToSection'
  | 'onOpenAdmin'
  | 'onOpenDevelopment'
  | 'onOpenHealthReference'
  | 'onOpenHelpDocs'
  | 'onOpenImportExportHub'
  | 'openSectionCount'
  | 'opfsSupported'
  | 'savedError'
  | 'savedNotice'
  | 'sectionJumpItems'
  | 'setEnableJudgeNotebook'
  | 'setSavedError'
  | 'setSavedNotice'
  | 'snapshot'
  | 'subunitOpen'
  | 'toggleSubunit'
  | 'totalVaultCount'
  | 'workspaceName'
>;

export function SettingsOverviewHeader(props: SettingsOverviewPanelProps) {
  const { activeJumpSection, backupStatus, baseId, handleToggleOpenAll, isEverythingOpen, jumpToSection, onBackToWorkspace, onOpenImportExportHub, openSectionCount, savedError, savedNotice, sectionJumpItems, setSavedError, setSavedNotice, subunitOpen, toggleSubunit, totalVaultCount } = props;
  const closedSectionCount = sectionJumpItems.length - openSectionCount;

  return (
    <>
      {/* =========================================================================
          TOP UNIT (Open by Default): Title, Open All Control, Section Jump Navigation
         ========================================================================= */}
      <header className={SETTINGS_CARD_CLASS}>
        {onBackToWorkspace && <BackControl place="All Species" onBack={onBackToWorkspace} />}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5 min-w-0 max-w-2xl">
            <div className={`flex ${CLASSES.C} text-xs font-mono text-[var(--workspace-muted)]`}>
              <Settings className={`${CLASSES.p} shrink-0`} aria-hidden="true" />
              <span>Preferences</span>
              <span aria-hidden="true">·</span>
              <span className={CLASSES.c}>v{PEDIGREE_APP_CONFIG.metadata.appVersion}</span>
              <span aria-hidden="true">·</span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--workspace-sage-tint)] text-[var(--workspace-sage)] border border-[var(--workspace-sage)]/35">
                100% Offline-First
              </span>
            </div>

            <h1
              id="page-title"
              className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[var(--workspace-ink)]"
            >
              Settings
            </h1>

            <p className={`text-xs sm:text-sm ${CLASSES.r}`}>
              Manage your farm identity, species &amp; unit defaults, appearance
              {isAppRouteEnabled('ics-calendar') ? ', calendar alerts' : ''}, storage, and quick links
              to the tools.
            </p>
          </div>

          {/* Open All + Top Subunit Collapse Controls near Title */}
          <div className={`flex ${CLASSES.C} shrink-0`}>
            {(isEverythingOpen || closedSectionCount > 0) && (
              <button
                type="button"
                onClick={handleToggleOpenAll}
                aria-pressed={isEverythingOpen}
                className={`min-h-[44px] px-4 py-2 rounded-xl ${CLASSES.h} ${CLASSES.g} gap-1.5 transition-colors shadow-2xs ${
                  isEverythingOpen
                    ? 'border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-[var(--workspace-ink)]'
                    : 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] hover:opacity-95'
                }`}
                title={
                  isEverythingOpen
                    ? 'Collapse all settings sections below'
                    : 'Open all settings sections on this page'
                }
              >
                {isEverythingOpen ? (
                  <>
                    <ChevronUp className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Collapse All</span>
                  </>
                ) : (
                  <>
                    <ChevronDown className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>
                      Open All ({closedSectionCount} closed)
                    </span>
                  </>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => toggleSubunit('top_overview')}
              aria-expanded={subunitOpen.top_overview}
              aria-controls={`${baseId}-top-overview-panel`}
              className={`${CLASSES.F} ${CLASSES.a} ${CLASSES.M} text-xs font-medium text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)] ${CLASSES.g} gap-1.5 transition-colors`}
              title={
                subunitOpen.top_overview
                  ? 'Collapse top quick links & status'
                  : 'Expand top quick links & status'
              }
            >
              <span>{subunitOpen.top_overview ? 'Hide Top Panel' : 'Show Top Panel'}</span>
              {subunitOpen.top_overview ? (
                <ChevronUp className="w-4 h-4 shrink-0" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Section Jump Navigation Bar (auto-expands & scrolls to chosen subunit) */}
        <nav aria-label="Settings section navigation" className={`space-y-2 pt-3 ${CLASSES.f}`}>
          <div className={`flex ${CLASSES.v} text-[11px] ${CLASSES.l}`}>
            <Compass className={`${CLASSES.p} shrink-0`} aria-hidden="true" />
            <span>Jump to Settings Section</span>
          </div>
          {/* One column until `sm`: at 360px two columns cut these labels to "Calendar & Alar…",
              "Storage & Phot…" and "Backup & Short…", which is the 360px–639px band losing
              content (seen on the deployed build at 360x640, 2026-12-12). */}
          <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-2">
            {sectionJumpItems.map((item) => {
              const isOpen = subunitOpen[item.id];
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => jumpToSection(item.id)}
                  aria-label={`Jump to ${item.label}`}
                  aria-current={activeJumpSection === item.id ? 'true' : undefined}
                  className={`min-h-[38px] px-3 ${CLASSES.G} text-xs font-medium ${CLASSES.g} gap-1.5 text-left transition-colors ${
                    isOpen
                      ? 'border-[var(--workspace-sage)] bg-[var(--workspace-sage-tint)]/45 text-[var(--workspace-ink)]'
                      : 'border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-[var(--workspace-ink)]'
                  }`}
                >
                  {item.icon}
                  <span className="min-w-0">{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      </header>

      {/* Floating / Transient Save Notice Banner */}
      {savedNotice && (
        <div
          role="status"
          className={`fixed bottom-20 md:bottom-5 right-3 left-3 sm:left-auto sm:w-100 z-(--z-toast) p-3.5 rounded-2xl ${CLASSES.K} font-semibold flex ${CLASSES.m} gap-3 shadow-md animate-in fade-in duration-200`}
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{savedNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setSavedNotice(null)}
            className="text-[var(--workspace-on-sage)]/80 hover:text-[var(--workspace-on-sage)] inline-flex min-h-[44px] min-w-[44px] items-center justify-center"
            aria-label="Dismiss confirmation"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {savedError && (
        <div
          role="alert"
          className={`p-3.5 rounded-2xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-[var(--workspace-ink)] ${CLASSES.h} flex ${CLASSES.m} gap-3`}
        >
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{savedError}</span>
          </div>
          <button
            type="button"
            onClick={() => setSavedError(null)}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center hover:opacity-80"
            aria-label="Dismiss save error"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Top Warning Notices (External Backup Overdue or Missing) */}
      {backupStatus && backupStatus.level !== 'up_to_date' && (
        <section
          role="alert"
          aria-label="External Backup Status Alert"
          className="rounded-2xl border-2 border-[var(--workspace-terracotta)] bg-[var(--workspace-terracotta-tint)] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs"
        >
          <div className="flex items-start gap-3 min-w-0">
            <AlertTriangle
              className="w-5 h-5 text-[var(--workspace-danger)] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div className="space-y-1 min-w-0">
              <div className="text-sm font-bold text-[var(--workspace-ink)]">
                {backupStatus.headline}
              </div>
              <p className="text-xs text-[var(--workspace-ink)]/90 leading-relaxed">
                {backupStatus.detail}
              </p>
              <div className="text-[11px] font-mono tabular-nums text-[var(--workspace-muted)]">
                Last backup: {backupStatus.lastExportLabel} · Latest change:{' '}
                {backupStatus.latestChangeLabel} · {totalVaultCount} local Backup{' '}
                {totalVaultCount === 1 ? 'Copy' : 'Copies'}
              </div>
            </div>
          </div>
          {onOpenImportExportHub && (
            <button
              type="button"
              onClick={() => onOpenImportExportHub('backup')}
              className={`min-h-[44px] px-4 py-2 rounded-xl bg-[var(--workspace-terracotta-button)] text-white ${CLASSES.h} ${CLASSES.g} justify-center gap-1.5 whitespace-nowrap shrink-0 hover:opacity-95`}
            >
              <ArrowLeftRight className="w-4 h-4" aria-hidden="true" />
              Open Import/Export
            </button>
          )}
        </section>
      )}
    </>
  );
}

export function SettingsOverviewTopPanel(props: SettingsOverviewPanelProps) {
  const { activeSpeciesName, baseId, customColors, defaultSpecies, enableJudgeNotebook, handleOpenAboutTrigger, isDark, onOpenAdmin, onOpenDevelopment, onOpenHealthReference, onOpenHelpDocs, onOpenImportExportHub, opfsSupported, setEnableJudgeNotebook, subunitOpen, workspaceName } = props;
  const activePreset = resolveActiveThemePreset(customColors);
  const activeThemeLabel = `${isDark ? 'Dark' : 'Light'} · ${activePreset?.name ?? 'Custom colours'}`;

  if (!subunitOpen.top_overview) return null;

  return (
    <div
      id={`${baseId}-top-overview-panel`}
      className={SETTINGS_CARD_CLASS}
    >
      {/* Unified Quick Launchers & System Tools (Single Source of Truth — no duplicates below) */}
      <div className="space-y-2">
        <div className={`text-[11px] ${CLASSES.l}`}>
          Quick Launchers &amp; System Tools
        </div>
        <div className={`flex ${CLASSES.C}`}>
          {onOpenImportExportHub && (
            <button
              type="button"
              onClick={() => onOpenImportExportHub('all')}
              className={`min-h-[44px] px-3.5 py-1.5 ${CLASSES.s} hover:opacity-95 ${CLASSES.h} ${CLASSES.g} gap-1.5 transition-colors shadow-2xs`}
              title="Open Import/Export"
            >
              <ArrowLeftRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Import/Export</span>
            </button>
          )}

          {isAppRouteEnabled('healthReference') && onOpenHealthReference && (
            <button
              type="button"
              onClick={() => onOpenHealthReference('all')}
              className={LAUNCHER_BUTTON_CLASS}
              title="Open Health Reference Wikis & Local Vet PDFs"
            >
              <HeartPulse className={`${CLASSES.p} shrink-0`} aria-hidden="true" />
              <span>Health Library</span>
            </button>
          )}

          {isAppRouteEnabled('documentation') && onOpenHelpDocs && (
            <button
              type="button"
              onClick={onOpenHelpDocs}
              className={`${CLASSES.L} border border-[var(--workspace-sage)] bg-[var(--workspace-sage-tint)] hover:bg-[var(--workspace-sage-tint)]/80 text-xs ${CLASSES.c} ${CLASSES.g} gap-1.5 transition-colors shadow-2xs`}
              title="Open In-App Help & Species Guides"
            >
              <BookOpen className={`${CLASSES.p} shrink-0`} aria-hidden="true" />
              <span>Help Guides</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleOpenAboutTrigger}
            className={LAUNCHER_BUTTON_CLASS}
            title="About The Free Pedigree Project (version, licence and where your records stay)"
          >
            <Info className={`${CLASSES.p} shrink-0`} aria-hidden="true" />
            <span>About</span>
          </button>
        </div>
      </div>

      {/* Tools for troubleshooting: helper tools kept apart from the everyday settings, with a warning */}
      {(isAppRouteEnabled('development') && onOpenDevelopment) ||
      (isAppRouteEnabled('admin') && onOpenAdmin) ? (
        <div className="space-y-2 pt-3 border-t border-dashed border-[var(--workspace-border)]">
          <div className={`text-[11px] ${CLASSES.l}`}>
            Tools for troubleshooting
          </div>
          <p className={`flex items-start gap-1.5 ${CLASSES.E}`}>
            <AlertTriangle className="w-3.5 h-3.5 text-[var(--workspace-terracotta)] shrink-0" aria-hidden="true" />
            <span>
              For someone helping you. These can reset the app and erase records in this browser.
              Do not use them for your usual settings.
            </span>
          </p>
          <div className={`flex ${CLASSES.C}`}>
            {isAppRouteEnabled('development') && onOpenDevelopment && (
              <button
                type="button"
                onClick={onOpenDevelopment}
                className={TROUBLESHOOTING_BUTTON_CLASS}
                title="Open Development Developer & Diagnostic Console"
              >
                Developer
              </button>
            )}

            {isAppRouteEnabled('admin') && onOpenAdmin && (
              <button
                type="button"
                onClick={onOpenAdmin}
                className={TROUBLESHOOTING_BUTTON_CLASS}
                title="Open Admin: module reference chart and operator tools"
              >
                Admin
              </button>
            )}
          </div>
        </div>
      ) : null}

      {isAppRouteEnabled('judge') && (
        <label className="flex items-center gap-2.5 text-xs cursor-pointer">
          <input
            type="checkbox"
            checked={enableJudgeNotebook}
            onChange={(e) => setEnableJudgeNotebook(e.target.checked)}
          />
          <span className="text-[var(--workspace-ink)]">
            Enable The Judge&apos;s Notebook (show judge bids, contracts, club directory &amp; travel expenses module)
          </span>
        </label>
      )}

      {/* Live Status Indicators Ribbon */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
        <div className={`p-2.5 ${CLASSES.n} ${CLASSES.a}`}>
          <span className={`${CLASSES.b} block`}>Farm / Rabbitry Name</span>
          <span className={`${CLASSES.c} truncate block mt-0.5`}>
            {workspaceName || 'My Workspace'}
          </span>
        </div>

        <div className={`p-2.5 ${CLASSES.n} ${CLASSES.a}`}>
          <span className={`${CLASSES.b} block`}>Active Species</span>
          <span className={`${CLASSES.c} truncate block mt-0.5`}>
            {activeSpeciesName || defaultSpecies || 'All Species'}
          </span>
        </div>

        <div className={`p-2.5 ${CLASSES.n} ${CLASSES.a}`}>
          <span className={`${CLASSES.b} block`}>Storage Model</span>
          <span className={`${CLASSES.c} truncate block mt-0.5`}>
            {opfsSupported ? 'SQLite + local files' : 'SQLite + IndexedDB'}
          </span>
        </div>

        <div className={`p-2.5 ${CLASSES.n} ${CLASSES.a}`}>
          <span className={`${CLASSES.b} block`}>Active Theme</span>
          <span className={`${CLASSES.c} break-words block mt-0.5`}>
            {activeThemeLabel}
          </span>
        </div>
      </div>
    </div>
  );
}
