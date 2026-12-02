/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The About window: what the app is, and a plain statement that your records stay on your own device.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * About The Free Pedigree Project Modal (`AboutModal.tsx`).
 * Highlights offline-first architecture, local device data ownership,
 * zero-telemetry guarantee, license details, and system quick links.
 */

import {
  BookOpen,
  Code2,
  Database,
  ExternalLink,
  FileCode2,
  HardDrive,
  Info,
  Layers,
  ShieldCheck,
  Terminal,
  X,
} from 'lucide-react';
import React from 'react';
import { CURRENT_APP_VERSION } from '../domain/upgradeGate';
import { useAccessibleDialog } from '../utils/useAccessibleDialog';
import { DialogShell } from './DialogShell';
import { usePlatformBridge } from '@app/PlatformBridgeContext';

const RELEASES_URL = 'https://github.com/AskKim/Pedigree/releases';

interface AboutModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenHelpDocs?: () => void;
  onOpenDevelopment?: () => void;
  onOpenPromptsDirectory?: () => void;
  onOpenImportExportHub?: () => void;
}

export function AboutModal({
  isOpen,
  onClose,
  onOpenHelpDocs,
  onOpenDevelopment,
  onOpenPromptsDirectory,
  onOpenImportExportHub,
}: AboutModalProps) {
  const dialogRef = useAccessibleDialog({ isOpen, onClose });
  const platformBridge = usePlatformBridge();

  if (!isOpen) return null;

  const handleOpenReleases = () => {
    if (!platformBridge.openExternalUrl?.(RELEASES_URL) && typeof window !== 'undefined') {
      window.open(RELEASES_URL, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <div
      role="presentation"
      className="fixed inset-0 kb-overlay z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <DialogShell
        dialogRef={dialogRef}
        ariaLabelledBy="about-modal-title"
        tabIndex={undefined}
        className="w-full max-w-2xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-3xl shadow-2xl p-6 sm:p-7 space-y-6 kb-sheet-90vh overflow-y-auto"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[var(--workspace-border)] pb-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] flex items-center justify-center shadow-xs shrink-0">
              <Info className="w-6 h-6" aria-hidden="true" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 id="about-modal-title" className="font-display text-xl sm:text-2xl font-bold text-[var(--workspace-ink)]">
                  The Free Pedigree Project
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-[var(--workspace-sage-tint)] text-[var(--workspace-sage)] border border-[var(--workspace-sage)]/40">
                  v{CURRENT_APP_VERSION}
                </span>
              </div>
              <p className="text-xs text-[var(--workspace-muted)] mt-0.5">
                The offline-first, multi-species livestock pedigree &amp; farm records engine.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close About dialog"
            className="w-9 h-9 rounded-xl border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] flex items-center justify-center text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)] transition-colors shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Core Pillars */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="p-3.5 rounded-2xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-1.5">
            <div className="flex items-center gap-1.5 font-semibold text-[var(--workspace-ink)]">
              <HardDrive className="w-4 h-4 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
              <span>100% On-Device</span>
            </div>
            <p className="text-[11px] text-[var(--workspace-muted)] leading-relaxed">
              Your animals, genetics, logs, and photos stay entirely on your device in SQLite &amp; OPFS.
            </p>
          </div>

          <div className="p-3.5 rounded-2xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-1.5">
            <div className="flex items-center gap-1.5 font-semibold text-[var(--workspace-ink)]">
              <ShieldCheck className="w-4 h-4 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
              <span>Zero Telemetry</span>
            </div>
            <p className="text-[11px] text-[var(--workspace-muted)] leading-relaxed">
              Zero mandatory cloud accounts, zero tracking pixels, and zero remote database dependencies.
            </p>
          </div>

          <div className="p-3.5 rounded-2xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-1.5">
            <div className="flex items-center gap-1.5 font-semibold text-[var(--workspace-ink)]">
              <Code2 className="w-4 h-4 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
              <span>Open &amp; Portable</span>
            </div>
            <p className="text-[11px] text-[var(--workspace-muted)] leading-relaxed">
              Export standard JSON, SQLite binary, or ZIP photo archives anytime with zero lock-in.
            </p>
          </div>
        </div>

        {/* Architecture & Tech Summary */}
        <div className="space-y-3 text-xs">
          <h3 className="font-semibold text-[var(--workspace-ink)] flex items-center gap-2">
            <Layers className="w-4 h-4 text-[var(--workspace-sage)]" aria-hidden="true" />
            <span>Architecture &amp; Platform Invariants</span>
          </h3>
          <div className="p-4 rounded-2xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-2.5 text-[11px] text-[var(--workspace-muted)] leading-relaxed">
            <p>
              <strong className="text-[var(--workspace-ink)]">Stack:</strong> Unified React + Vite + strict TypeScript PWA transpiled to ES2018 for robust compatibility across iOS, Android, and Desktop environments.
            </p>
            <p>
              <strong className="text-[var(--workspace-ink)]">Storage Subsystem:</strong> In-browser SQLite WASM with Origin Private File System (OPFS) snapshot vaulting, backed by short transactional IndexedDB fallback and memory-safe chunked streaming.
            </p>
            <p>
              <strong className="text-[var(--workspace-ink)]">License:</strong> Free and Open Source under the <strong className="text-[var(--workspace-ink)]">GNU Affero General Public License v3.0 (AGPL-3.0-or-later)</strong>. You have the right to inspect, modify, run, and host the software independently.
            </p>
          </div>
        </div>

        {/* Quick Links Section */}
        <div className="space-y-2 text-xs">
          <h3 className="font-semibold text-[var(--workspace-ink)]">
            Direct System Pages &amp; Tooling
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {onOpenHelpDocs && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenHelpDocs();
                }}
                className="p-3 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-left flex items-center justify-between gap-2 group transition-colors"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <BookOpen className="w-4 h-4 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <div className="font-semibold text-[var(--workspace-ink)] truncate">Documentation &amp; Guides</div>
                    <div className="text-[10px] text-[var(--workspace-muted)] truncate">Husbandry schedules &amp; core features</div>
                  </div>
                </div>
                <span className="text-xs text-[var(--workspace-muted)] group-hover:text-[var(--workspace-ink)] shrink-0">&rarr;</span>
              </button>
            )}

            {onOpenDevelopment && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenDevelopment();
                }}
                className="p-3 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-left flex items-center justify-between gap-2 group transition-colors"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Terminal className="w-4 h-4 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <div className="font-semibold text-[var(--workspace-ink)] truncate">Development</div>
                    <div className="text-[10px] text-[var(--workspace-muted)] truncate">Developer console &amp; diagnostics</div>
                  </div>
                </div>
                <span className="text-xs text-[var(--workspace-muted)] group-hover:text-[var(--workspace-ink)] shrink-0">&rarr;</span>
              </button>
            )}

            {onOpenPromptsDirectory && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenPromptsDirectory();
                }}
                className="p-3 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-left flex items-center justify-between gap-2 group transition-colors"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <FileCode2 className="w-4 h-4 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <div className="font-semibold text-[var(--workspace-ink)] truncate">Prompts Directory</div>
                    <div className="text-[10px] text-[var(--workspace-muted)] truncate">System instructions &amp; prompts catalog</div>
                  </div>
                </div>
                <span className="text-xs text-[var(--workspace-muted)] group-hover:text-[var(--workspace-ink)] shrink-0">&rarr;</span>
              </button>
            )}

            {onOpenImportExportHub && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenImportExportHub();
                }}
                className="p-3 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-left flex items-center justify-between gap-2 group transition-colors"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Database className="w-4 h-4 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <div className="font-semibold text-[var(--workspace-ink)] truncate">Import &amp; Export Hub</div>
                    <div className="text-[10px] text-[var(--workspace-muted)] truncate">Backups, restores &amp; CSV mappers</div>
                  </div>
                </div>
                <span className="text-xs text-[var(--workspace-muted)] group-hover:text-[var(--workspace-ink)] shrink-0">&rarr;</span>
              </button>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--workspace-border)]">
          <button
            type="button"
            onClick={handleOpenReleases}
            className="text-xs text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)] inline-flex items-center gap-1.5 transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            <span>GitHub Releases &amp; APK Changelogs</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-5 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold hover:opacity-95"
          >
            Done
          </button>
        </div>
      </DialogShell>
    </div>
  );
}
