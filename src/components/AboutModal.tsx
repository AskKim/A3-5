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
  HardDrive,
  Info,
  Layers,
  ShieldCheck,
  Terminal,
  X,
} from 'lucide-react';
import React from 'react';
import { CURRENT_APP_VERSION } from '../domain/upgradeGate';
import { useAccessibleDialog } from '@utils/useAccessibleDialog';
import { DialogShell } from './DialogShell';
import { usePlatformBridge } from '@app/PlatformBridgeContext';
import { MANUAL_OFFLINE_LINK_MESSAGE, useConnectivityStatus } from '@app/ports/storageProtection';
import { isAppRouteEnabled } from '@app/ModuleHider';
import { staticFileHrefFor } from '@domain/routePaths';

const SHARED_CLASS_1 = 'p-3 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-left flex items-center justify-between gap-2 group transition-colors';
const SHARED_CLASS_2 = 'p-3.5 rounded-2xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-1.5';
const SHARED_CLASS_3 = 'text-[var(--workspace-muted)] underline underline-offset-2 hover:text-[var(--workspace-ink)]';
const SHARED_CLASS_4 = 'w-4 h-4 text-[var(--workspace-sage)] shrink-0';
const SHARED_CLASS_5 = 'text-xs text-[var(--workspace-muted)] group-hover:text-[var(--workspace-ink)] shrink-0';
const SHARED_CLASS_6 = 'flex items-center gap-1.5 font-semibold text-[var(--workspace-ink)]';
const SHARED_CLASS_7 = 'text-[11px] text-[var(--workspace-muted)] leading-relaxed';
const SHARED_CLASS_8 = 'font-semibold text-[var(--workspace-ink)] truncate';
const SHARED_CLASS_9 = 'text-[11px] text-[var(--workspace-muted)] truncate';
const SHARED_CLASS_10 = 'text-[var(--workspace-ink)]';
const SHARED_CLASS_11 = 'flex items-center gap-2.5 min-w-0';

const RELEASES_URL = 'https://github.com/AskKim/Pedigree/releases';

interface AboutModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenHelpDocs?: () => void;
  onOpenDevelopment?: () => void;
  onOpenImportExportHub?: () => void;
}

export function AboutModal({
  isOpen,
  onClose,
  onOpenHelpDocs,
  onOpenDevelopment,
  onOpenImportExportHub,
}: AboutModalProps) {
  const dialogRef = useAccessibleDialog({ isOpen, onClose });
  const platformBridge = usePlatformBridge();
  const isOnline = useConnectivityStatus().navigatorOnline;
  const [linkNotice, setLinkNotice] = React.useState<string | null>(null);
  const privacyHref = staticFileHrefFor('privacy.html', import.meta.env.BASE_URL || '/');
  const noticesHref = `${staticFileHrefFor('privacy.html', import.meta.env.BASE_URL || '/') }#notices`;

  if (!isOpen) return null;

  const handleOpenReleases = () => {
    if (!isOnline) {
      setLinkNotice(MANUAL_OFFLINE_LINK_MESSAGE);
      return;
    }
    setLinkNotice(null);
    if (!platformBridge.openExternalUrl?.(RELEASES_URL) && typeof window !== 'undefined') {
      window.open(RELEASES_URL, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <div
      role="presentation"
      className="fixed inset-0 kb-overlay z-(--z-modal) bg-black/60 backdrop-blur-xs flex items-center justify-center overflow-y-auto scrollbar-themed"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <DialogShell
        dialogRef={dialogRef}
        ariaLabelledBy="about-modal-title"
        tabIndex={undefined}
        className="w-full max-w-2xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-3xl shadow-2xl p-6 sm:p-7 space-y-6 kb-sheet-90vh overflow-y-auto scrollbar-themed"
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
                <span className="px-2 py-0.5 rounded-full text-[11px] font-mono font-bold uppercase tracking-wider bg-[var(--workspace-sage-tint)] text-[var(--workspace-sage)] border border-[var(--workspace-sage)]/40">
                  v{CURRENT_APP_VERSION}
                </span>
              </div>
              <p className="text-xs text-[var(--workspace-muted)] mt-0.5">
                A free, open-source app for keeping animal records, family trees and farm notes on your own device.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close About dialog"
            className="w-11 h-11 sm:w-9 sm:h-9 rounded-xl border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] flex items-center justify-center text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)] transition-colors shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Core Pillars */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className={SHARED_CLASS_2}>
            <div className={SHARED_CLASS_6}>
              <HardDrive className={SHARED_CLASS_4} aria-hidden="true" />
              <span>Your records stay on this device</span>
            </div>
            <p className={SHARED_CLASS_7}>
              Your animals, family trees, care notes and photos are saved in this browser on this
              device. They do not go to a company.
            </p>
          </div>

          <div className={SHARED_CLASS_2}>
            <div className={SHARED_CLASS_6}>
              <ShieldCheck className={SHARED_CLASS_4} aria-hidden="true" />
              <span>No account or tracking</span>
            </div>
            <p className={SHARED_CLASS_7}>
              There is no sign-in and no account. The app does not track your activity or send usage
              reports.
            </p>
          </div>

          <div className={SHARED_CLASS_2}>
            <div className={SHARED_CLASS_6}>
              <Code2 className={SHARED_CLASS_4} aria-hidden="true" />
              <span>Backups you can keep</span>
            </div>
            <p className={SHARED_CLASS_7}>
              A backup file is a full copy of your records and photos. Open Import/Export
              to save one to your phone or computer, then keep it somewhere safe outside this
              browser.
            </p>
          </div>
        </div>

        {/* What the app is and where records live */}
        <div className="space-y-3 text-xs">
          <h3 className="font-semibold text-[var(--workspace-ink)] flex items-center gap-2">
            <Layers className="w-4 h-4 text-[var(--workspace-sage)]" aria-hidden="true" />
            <span>How this app works</span>
          </h3>
          <div className="p-4 rounded-2xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-2.5 text-[11px] text-[var(--workspace-muted)] leading-relaxed">
            <p>
              <strong className={SHARED_CLASS_10}>The app:</strong> The Free Pedigree
              Project keeps animal records, family trees, care notes and photos in one place. You
              open it in a web browser on a phone, tablet or computer.
            </p>
            <p>
              <strong className={SHARED_CLASS_10}>Your records and backups:</strong> Your
              records live in this browser on this device and do not go to a company. This browser
              can clear its storage, so keep a backup file somewhere safe outside it. Open
              Import/Export and choose Complete Backup (.ZIP) or Timestamped Full Backup
              (.JSON). The file goes to your device&apos;s Downloads or Files area. You can move it
              somewhere safe from there.
            </p>
            <p>
              <strong className={SHARED_CLASS_10}>License:</strong> Free and Open Source under the <strong className={SHARED_CLASS_10}>GNU Affero General Public License v3.0 (AGPL-3.0-or-later)</strong>. You have the right to inspect, modify, run, and host the software independently.
            </p>
          </div>
        </div>

        {/* Quick Links Section */}
        <div className="space-y-2 text-xs">
          <h3 className="font-semibold text-[var(--workspace-ink)]">
            Help, tools and backups
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {isAppRouteEnabled('documentation') && onOpenHelpDocs && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenHelpDocs();
                }}
                className={SHARED_CLASS_1}
              >
                <div className={SHARED_CLASS_11}>
                  <BookOpen className={SHARED_CLASS_4} aria-hidden="true" />
                  <div className="min-w-0">
                    <div className={SHARED_CLASS_8}>Documentation &amp; Guides</div>
                    <div className={SHARED_CLASS_9}>How to use the app and care for your animals</div>
                  </div>
                </div>
                <span className={SHARED_CLASS_5}>&rarr;</span>
              </button>
            )}

            {isAppRouteEnabled('development') && onOpenDevelopment && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenDevelopment();
                }}
                className={SHARED_CLASS_1}
              >
                <div className={SHARED_CLASS_11}>
                  <Terminal className={SHARED_CLASS_4} aria-hidden="true" />
                  <div className="min-w-0">
                    <div className={SHARED_CLASS_8}>Development</div>
                    <div className={SHARED_CLASS_9}>Self-check reports and repair tools</div>
                  </div>
                </div>
                <span className={SHARED_CLASS_5}>&rarr;</span>
              </button>
            )}

            {onOpenImportExportHub && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenImportExportHub();
                }}
                className={SHARED_CLASS_1}
              >
                <div className={SHARED_CLASS_11}>
                  <Database className={SHARED_CLASS_4} aria-hidden="true" />
                  <div className="min-w-0">
                    <div className={SHARED_CLASS_8}>Import/Export</div>
                    <div className={SHARED_CLASS_9}>Back up, restore and import records</div>
                  </div>
                </div>
                <span className={SHARED_CLASS_5}>&rarr;</span>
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
            <span>Project releases and app updates</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-5 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold hover:opacity-95"
          >
            Done
          </button>
        </div>

        {linkNotice && (
          <p role="alert" className="text-xs text-[var(--workspace-terracotta)]">
            {linkNotice}
          </p>
        )}

        <p className="text-center text-[11px] flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
          <a
            href="https://github.com/AskKim/Pedigree"
            target="_blank"
            rel="noopener noreferrer"
            className={SHARED_CLASS_3}
          >
            Source code
          </a>
          <a
            href={noticesHref}
            className={SHARED_CLASS_3}
          >
            Third-party notices
          </a>
          <a
            href={privacyHref}
            className={SHARED_CLASS_3}
          >
            Privacy and data map
          </a>
        </p>
      </DialogShell>
    </div>
  );
}
