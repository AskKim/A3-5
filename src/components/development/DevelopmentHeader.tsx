/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The console header: engine and schema badge, back-to-settings, the three hub links and the collapse-or-open-everything control.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * One render region of `DevelopmentScreen.tsx`, moved here verbatim by IMP-577: markup, class
 * strings, copy, ordering and formatting are byte-identical to the console they came from. The
 * screen owns every hook, state value and handler; this module renders the bindings it is given and
 * nothing else, so the panel keeps its own guard only where it had one.
 */

import type { DevelopmentScreenProps, LiveResourceSnapshot } from './developmentTypes';
import { useConnectivityStatus } from '../../app/ports/storageProtection';
import { CURRENT_BACKUP_SCHEMA_VERSION } from '../../domain/backupVault';
import { CURRENT_APP_VERSION } from '../../domain/upgradeGate';
import { ArrowLeft, ArrowLeftRight, BookOpen, ChevronDown, ChevronUp, Lightbulb, Terminal } from 'lucide-react';

export interface DevelopmentHeaderProps extends Pick<DevelopmentScreenProps, 'engineName' | 'onBackToSettings' | 'onOpenImportExportHub' | 'onOpenPromptsDirectory' | 'onOpenSuggestionsBacklog'> {
  connectivity: ReturnType<typeof useConnectivityStatus>;
  isEverythingOpen: boolean;
  handleToggleAllPanels: () => void;
  liveResourceSnapshot: LiveResourceSnapshot;
}

export function DevelopmentHeader({ engineName, onBackToSettings, onOpenImportExportHub, onOpenPromptsDirectory, onOpenSuggestionsBacklog, connectivity, isEverythingOpen, handleToggleAllPanels, liveResourceSnapshot }: DevelopmentHeaderProps) {
  return (
      <header className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1 min-w-0 flex-1 basis-full lg:basis-72">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-[var(--workspace-muted)]">
            <Terminal className="w-3.5 h-3.5 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
            <span>Developer &amp; Troubleshooting Console</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              v{CURRENT_APP_VERSION} · Schema v{CURRENT_BACKUP_SCHEMA_VERSION} ·{' '}
              {engineName} · Tab {liveResourceSnapshot.tabId.slice(0, 12)}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 id="page-title" className="font-display text-2xl font-bold text-[var(--workspace-ink)]">
              Development
            </h1>
            <button
              type="button"
              aria-pressed={isEverythingOpen}
              onClick={handleToggleAllPanels}
              className={`min-h-[34px] px-3 py-1 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                isEverythingOpen
                  ? 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] border-[var(--workspace-sage)]'
                  : 'bg-[var(--workspace-canvas)] text-[var(--workspace-ink)] border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)]'
              }`}
            >
              {isEverythingOpen ? (
                <>
                  <ChevronUp className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Collapse All Sections</span>
                </>
              ) : (
                <>
                  <ChevronDown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Open All Sections</span>
                </>
              )}
            </button>
          </div>
          <p className="text-xs text-[var(--workspace-muted)] leading-relaxed max-w-3xl">
            Isolated operational diagnostics, OPFS namespace &amp; quota telemetry, connectivity/clock
            governors, browser capability matrix, sync outbox inspection, and phrase-gated resets.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onBackToSettings}
            className="min-h-[44px] sm:min-h-[38px] px-3.5 py-2 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Back to Settings</span>
          </button>

          {onOpenPromptsDirectory && (
            <button
              type="button"
              onClick={onOpenPromptsDirectory}
              className="min-h-[44px] sm:min-h-[38px] px-3 py-2 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <BookOpen className="w-4 h-4 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
              <span>Prompts</span>
            </button>
          )}

          {onOpenSuggestionsBacklog && (
            <button
              type="button"
              onClick={onOpenSuggestionsBacklog}
              className="min-h-[44px] sm:min-h-[38px] px-3 py-2 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Lightbulb className="w-4 h-4 text-[var(--workspace-terracotta)] shrink-0" aria-hidden="true" />
              <span>Backlog</span>
            </button>
          )}

          {onOpenImportExportHub && (
            <button
              type="button"
              onClick={() => onOpenImportExportHub('backup')}
              className="min-h-[44px] sm:min-h-[38px] px-3.5 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-95 whitespace-nowrap"
            >
              <ArrowLeftRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Import / Export Hub</span>
            </button>
          )}
        </div>
      </header>
  );
}
