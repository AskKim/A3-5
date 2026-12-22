/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Tells you what this device and browser can manage, and warns when storage or memory is limited.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Device Capability Detection & Memory Handling Banner/Section (`DeviceCapabilityCard`).
 *
 * Placement & Persistence Rules:
 * - Tier 1 (Very small phone, up to about 1,000 records): Locked visible in BOTH Home onboarding and Settings (not closable).
 * - Tier 2 (Everyday phone, up to about 3,000 records): Closable on Home screen; persistent (not closable) in Settings.
 * - Tiers 3–5 (main phone or tablet and up): Closable in both locations and reopenable anytime from Settings.
 */

import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cpu,
  Globe,
  Monitor,
  ShieldAlert,
  SlidersHorizontal,
  Smartphone,
  Tablet,
  X,
} from 'lucide-react';
import { useId, useMemo, useState } from 'react';
import {
  buildBrowserRuntimeReport,
  buildLowMemorySettingsPatch,
  DEVICE_CAPABILITY_TIER_LIST,
  evaluateWorkloadForTier,
  getTierStoragePolicy,
} from '../domain/deviceCapability';
import { WorkspaceSettings } from '../domain/models';
import type { DeviceCapabilityController } from '../app/ports/deviceCapabilityDetector';
import { describeDatabaseLaneForDevice } from '../app/ports/databaseLane';
const PHOTO_OFF_DEVICE_SENTENCE =
  'Photos are off on this device because it has very little memory, and photos can make the app slow or close.';
const PHOTO_MEASURED_LADDER_NOTE =
  'Record limits come from a measured ladder; see the table below.';
const PHOTO_LADDER_WAITING_TEXT =
  'Waiting for the owner row device-real-device-smoke';

interface InstallCardAction {
  label: string;
  detail: string;
}

interface InstallCardCopy {
  steps?: string[];
  nextActions?: InstallCardAction[];
  storageNote?: string;
}

// Kim's settled candidate (c) copy lives in the app layer so the engine profile stays
// content-agnostic (no domain words such as the herd).
const INSTALL_CARD_COPY: Record<string, InstallCardCopy> = {
  'safari-ios': {
    steps: [
      'Open the app in Safari.',
      'Tap Share, then Add to Home Screen.',
      'Open it from the Home Screen icon. It works offline and helps Safari keep your herd.',
    ],
    nextActions: [
      {
        label: 'Keep a .ZIP or .JSON backup',
        detail: 'Safari can still clear its storage. An exported backup is the copy you control.',
      },
    ],
    storageNote:
      "The installed app has its own storage and is exempt from Safari's 7-day tab cleanup. Safari still applies its storage rules and can clear it; an export is the only copy you control.",
  },
  'chrome-android': {
    steps: [
      'Open the app in Chrome.',
      'Tap Install app, or open the menu and choose Add to Home screen → Install.',
      'Open it from the Home screen or app drawer. It works offline and helps Chrome keep your herd.',
    ],
    nextActions: [
      {
        label: 'Keep a .ZIP or .JSON backup',
        detail: 'Chrome can still clear its storage. An exported backup is the copy you control.',
      },
    ],
    storageNote:
      'An installed Web App (WebAPK) is far less likely to lose its storage to cleanup, but not impossible. The browser still applies its storage rules; an export is the only copy you control.',
  },
};

const DESKTOP_INSTALL_STEP =
  'Installing helps this browser keep your herd when it cleans up storage. It is not a backup — export one to keep a copy outside the browser.';

function installStepsFor(surfaceId: string, fallback: string[]): string[] {
  if (surfaceId === 'chrome-desktop') return [...fallback, DESKTOP_INSTALL_STEP];
  return INSTALL_CARD_COPY[surfaceId]?.steps ?? fallback;
}

function nextActionsFor(surfaceId: string, fallback: InstallCardAction[]): InstallCardAction[] {
  const settled = INSTALL_CARD_COPY[surfaceId]?.nextActions;
  if (!settled) return fallback;
  return fallback[0]?.label === 'Already installed' ? [fallback[0], ...settled] : settled;
}

function storageNoteFor(surfaceId: string, fallback: string): string {
  return INSTALL_CARD_COPY[surfaceId]?.storageNote ?? fallback;
}

interface DeviceCapabilityCardProps {
  location: 'home' | 'settings';
  controller: DeviceCapabilityController;
  settings: WorkspaceSettings;
  totalWorkspaceRecords: number;
  isOnboardingActive?: boolean;
  onApplyLowMemorySettings?: (patch: Partial<WorkspaceSettings>) => void;
  onOpenSettings?: () => void;
}

export function DeviceCapabilityCard({
  location,
  controller,
  settings,
  totalWorkspaceRecords,
  isOnboardingActive = false,
  onApplyLowMemorySettings,
  onOpenSettings,
}: DeviceCapabilityCardProps) {
  const [showTierMatrix, setShowTierMatrix] = useState(false);
  const [showBrowserMatrix, setShowBrowserMatrix] = useState(false);
  // Phones get one summary row first: the advice is worth keeping, but not before the workspace.
  // The breakpoint below `sm` decides, so a wider window still shows the whole card. Onboarding
  // counts too — the setup form above is what the first run has to reach.
  const [showHomeDetails, setShowHomeDetails] = useState(false);
  const tierMatrixId = useId();
  const browserMatrixId = useId();
  const homeDetailsId = useId();

  const { assessment, browserCompatibility } = controller;
  const { definition, tier, formFactor, confidence } = assessment;
  const browserReport = useMemo(
    () => buildBrowserRuntimeReport(browserCompatibility.signals),
    [browserCompatibility.signals]
  );
  const installSteps = browserReport.install
    ? installStepsFor(browserReport.surface.id, browserReport.install.steps)
    : null;
  const installActions = nextActionsFor(browserReport.surface.id, browserReport.nextActions);

  const isVisible = location === 'home' ? controller.homeVisible : controller.settingsVisible;
  const canCloseHere =
    location === 'home' ? controller.canCloseOnHome : controller.canCloseInSettings;

  // On Home: if dismissed (Tiers 2–5), render nothing. (Tier 1 can never be dismissed.)
  if (location === 'home' && !isVisible) {
    return null;
  }

  // On Settings: if closed on Tiers 3–5, render a compact reopen strip so it can be reopened anytime.
  if (location === 'settings' && !isVisible) {
    return (
      <section
        aria-label="Device Capability Profile"
        className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <Cpu className="w-4 h-4 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <span className="font-semibold text-[var(--workspace-ink)]">
              Device Capability: {definition.shortLabel}
            </span>
            <span className="text-[var(--workspace-muted)] ml-2 hidden sm:inline">
              {definition.title}
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={controller.reopenInSettings}
          className="min-h-[44px] sm:min-h-[34px] px-3 py-1 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold text-[var(--workspace-ink)] whitespace-nowrap"
        >
          Reopen Device Capability Details
        </button>
      </section>
    );
  }

  const workload = evaluateWorkloadForTier(totalWorkspaceRecords, assessment);
  const lowMemPatch = buildLowMemorySettingsPatch(settings, assessment);
  const tierPolicy = getTierStoragePolicy(tier);
  const photoOffNotice = tier === 1 ? PHOTO_OFF_DEVICE_SENTENCE : null;

  const cardSurfaceClass =
    definition.severity === 'danger'
      ? 'bg-[var(--workspace-terracotta-tint)] border-[var(--workspace-danger)]'
      : definition.severity === 'warn'
        ? 'bg-[var(--workspace-terracotta-tint)] border-[var(--workspace-terracotta)]'
        : definition.severity === 'good'
          ? 'bg-[var(--workspace-sage-tint)] border-[var(--workspace-sage)]'
          : 'bg-[var(--workspace-surface)] border-[var(--workspace-border)]';

  const DeviceIcon =
    formFactor === 'desktop' ? Monitor : formFactor === 'tablet' ? Tablet : Smartphone;

  const StatusIcon =
    definition.severity === 'danger'
      ? ShieldAlert
      : definition.severity === 'warn'
        ? AlertTriangle
        : definition.severity === 'good'
          ? CheckCircle2
          : Cpu;

  const iconColorClass =
    definition.severity === 'danger'
      ? 'text-[var(--workspace-danger)]'
      : definition.severity === 'warn'
        ? 'text-[var(--workspace-terracotta)]'
        : 'text-[var(--workspace-sage)]';

  const isHome = location === 'home';
  const isOnboardingHome = isHome && isOnboardingActive;
  // A fresh Home visit is one compact row at every width. Onboarding now starts collapsed too
  // (Dana, 2026-12-22): the owner-row wording is not a keeper's business mid-setup.
  const isFreshHomeCollapsed = isHome && !showHomeDetails;
  const boundaryTier = assessment.nearTierBoundary ?? null;
  const deviceNoun = formFactor === 'tablet' ? 'tablet' : 'phone';
  const recordLimitLabel = definition.maxRecommendedRecords
    ? `about ${definition.maxRecommendedRecords.toLocaleString('en-US')} records`
    : null;
  // The plain words a keeper reads first: what the check found for this device. On a 2 GB phone
  // the browser's rounded memory figure leaves the tier a guess, and the row says so.
  const plainDeviceLine =
    boundaryTier && assessment.signals.deviceMemoryGb !== null
      ? `${formFactor === 'tablet' ? 'Tablet' : 'Phone'} · about ${assessment.signals.deviceMemoryGb} GB memory, near the Tier ${boundaryTier.lowerTier}/${boundaryTier.higherTier} line`
      : formFactor === 'desktop'
        ? 'Desktop or laptop · plenty of room for large herds'
        : `${formFactor === 'tablet' ? 'Tablet' : 'Phone'} · up to ${recordLimitLabel ?? 'any herd size'}`;
  const boundarySentence =
    boundaryTier && assessment.signals.deviceMemoryGb !== null
      ? `Measured about ${assessment.signals.deviceMemoryGb} GB of browser memory. The browser rounds this figure, so this ${deviceNoun} sits on the line between Tier ${boundaryTier.lowerTier} and Tier ${boundaryTier.higherTier}. The tier shown here is a best guess; the ${deviceNoun} may belong to either tier.`
      : null;
  // Keep every measured number, in words a keeper can read without knowing what a JS heap is.
  const measuredParts: string[] = [];
  if (assessment.signals.deviceMemoryGb !== null) {
    measuredParts.push(`about ${assessment.signals.deviceMemoryGb} GB browser memory`);
  }
  if (assessment.signals.hardwareConcurrency !== null) {
    measuredParts.push(`${assessment.signals.hardwareConcurrency} processor threads`);
  }
  if (assessment.signals.jsHeapLimitBytes !== null && assessment.signals.jsHeapLimitBytes > 0) {
    measuredParts.push(
      `${Math.round(assessment.signals.jsHeapLimitBytes / (1024 * 1024))} MB memory limit for this app`
    );
  }
  const measuredLine = `Measured here: ${measuredParts.length ? measuredParts.join(' · ') : 'no memory figures available from this browser'} · Database: ${describeDatabaseLaneForDevice()}`;

  return (
    <section
      aria-label="Device Capability & Memory Profile"
      className={`border rounded-2xl text-xs ${cardSurfaceClass}`}
    >
      {/* One-row summary under `sm`, so the workspace heading comes first on a phone. */}
      {isHome && !showHomeDetails && (
        <div className="dc-row flex items-center gap-2 p-3">
          <StatusIcon className={`w-4 h-4 shrink-0 ${iconColorClass}`} aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <div className="font-semibold text-[var(--workspace-ink)] leading-tight">
              {plainDeviceLine}
            </div>
          </div>
          <button
            type="button"
            aria-expanded={showHomeDetails}
            aria-controls={homeDetailsId}
            onClick={() => setShowHomeDetails(true)}
            className="dc-details min-h-[36px] min-w-fit shrink-0 px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[11px] font-semibold text-[var(--workspace-ink)] whitespace-nowrap"
          >
            Details
          </button>
          {canCloseHere && (
            <button
              type="button"
              onClick={controller.dismissOnHome}
              aria-label="Close device capability notice"
              className="dc-close min-h-[36px] min-w-[36px] shrink-0 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[var(--workspace-ink)] inline-flex items-center justify-center"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      )}

      {!isFreshHomeCollapsed && (
      <div
        id={homeDetailsId}
        className={`${isOnboardingHome && !showHomeDetails ? 'hidden' : 'block'} p-4 sm:p-5 space-y-3`}
      >
      {/* Header Row: on a phone the tier chip or Close button drops below the heading, so the
          heading keeps the full card width and never wraps one word per line. */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-2.5 min-w-0">
          <StatusIcon className={`w-5 h-5 mt-0.5 shrink-0 ${iconColorClass}`} aria-hidden="true" />
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              {isOnboardingActive && location === 'home' && (
                <span className="text-[11px] font-medium text-[var(--workspace-muted)]">
                  Device Setup Check
                </span>
              )}
              <span className="inline-flex items-start gap-1 text-[11px] text-[var(--workspace-muted)]">
                <DeviceIcon className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  {plainDeviceLine}
                  {!boundaryTier && confidence === 'estimated' ? ' (a guess from the browser)' : ''}
                </span>
              </span>
            </div>

            <h2 className="font-display text-base sm:text-lg font-semibold text-[var(--workspace-ink)]">
              {definition.title}
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0 self-start sm:self-auto">
          {canCloseHere ? (
            <button
              type="button"
              onClick={location === 'home' ? controller.dismissOnHome : controller.dismissInSettings}
              aria-label="Close device capability notice"
              title={
                location === 'home'
                  ? 'Close notice on Home (reopen anytime in Settings)'
                  : 'Close notice (reopen anytime in Settings)'
              }
              className="settings-dc-close min-h-[44px] sm:min-h-[34px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-[11px] font-medium text-[var(--workspace-ink)] inline-flex items-center gap-1"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
              Close
            </button>
          ) : (
            <span className="text-[10px] font-mono font-medium px-2 py-1 rounded-lg bg-[var(--workspace-surface)]/80 border border-[var(--workspace-border)] text-[var(--workspace-muted)] whitespace-nowrap">
              {tier === 1 ? 'Required Notice' : 'Persistent in Settings'}
            </span>
          )}
        </div>
      </div>

      {boundarySentence && (
        <p className="rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)]/85 px-3 py-2 text-[11px] leading-relaxed text-[var(--workspace-ink)]">
          {boundarySentence}
        </p>
      )}

      {/* Main Caution / Capability Message */}
      <p className="text-xs leading-relaxed text-[var(--workspace-ink)]">{definition.cautionNotice}</p>

      {photoOffNotice && (
        <p className="rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)]/85 px-3 py-2 text-xs font-medium leading-relaxed text-[var(--workspace-ink)]">
          {photoOffNotice}
        </p>
      )}

      {/* Practical Browser & Pedigree Capacity Summary */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
        <div className="p-3 rounded-xl bg-[var(--workspace-surface)]/85 border border-[var(--workspace-border)] space-y-1">
          <div className="text-[11px] font-semibold text-[var(--workspace-ink)]">
            Room for records and backups
          </div>
          <p className="text-[11px] text-[var(--workspace-muted)] leading-relaxed">
            {definition.workloadProfile}
          </p>
          {!definition.workloadProfile.includes('Measured limits:') && (
            <p className="text-[10px] text-[var(--workspace-muted)] leading-snug">
              {PHOTO_MEASURED_LADDER_NOTE}
            </p>
          )}
          <p className="text-[10px] text-[var(--workspace-muted)] leading-snug">
            {`Backups kept for you: ${tierPolicy.monthlyCap} monthly copies, ${tierPolicy.manualCap} copies you save yourself and ${tierPolicy.rollingIdbCap} recent automatic ${tierPolicy.rollingIdbCap === 1 ? 'copy' : 'copies'} in this browser${tierPolicy.dehydrateMirrorPhotos ? ' (photos kept small)' : ''}.`}
          </p>
        </div>

        <div className="p-3 rounded-xl bg-[var(--workspace-surface)]/85 border border-[var(--workspace-border)] space-y-1">
          <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5 text-[11px]">
            <span className="font-semibold text-[var(--workspace-ink)]">Your Current Local Workspace</span>
            <span className="font-mono tabular-nums text-[var(--workspace-muted)]">
              {`${workload.totalRecords.toLocaleString('en-US')} saved records${workload.maxRecommendedRecords ? ` · limit about ${workload.maxRecommendedRecords.toLocaleString('en-US')} records` : ' · no set record limit'}`}
            </span>
          </div>
          <p className="text-[11px] text-[var(--workspace-muted)] leading-relaxed">
            {workload.guidance || definition.browserReality}
          </p>
          <p className="text-[10px] text-[var(--workspace-muted)] leading-snug">
            A record is one saved entry: an animal, a photo, a breeding, a cage, a task, a care note or a show.
          </p>
          {/* The measured facts the plain summary above leaves out, kept in one line for whoever
              needs them and never printed first. */}
          <p className="text-[10px] font-mono text-[var(--workspace-muted)]">
            {measuredLine}
          </p>
        </div>
      </div>

      <div className="p-3 rounded-xl bg-[var(--workspace-surface)]/90 border border-[var(--workspace-border)] space-y-2 text-[11px]">
        <div className="font-semibold text-[var(--workspace-ink)]">Measured ladder</div>
        <p className="text-[10px] text-[var(--workspace-muted)] leading-snug">
          The numbers stay blank until one photo-heavy workspace is run on the oldest device and
          more animals are added until the app cracks.
        </p>
        <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Measured ladder table">
          <table aria-label="Measured ladder" className="w-full text-left border-collapse text-[10px]">
            <thead>
              <tr className="text-[var(--workspace-muted)]">
                <th scope="col" className="py-1 pr-2 font-semibold">Device tier</th>
                <th scope="col" className="py-1 pr-2 font-semibold">Animals</th>
                <th scope="col" className="py-1 pr-2 font-semibold">Photos</th>
                <th scope="col" className="py-1 font-semibold">Result</th>
              </tr>
            </thead>
            <tbody>
              {DEVICE_CAPABILITY_TIER_LIST.map((item) => (
                <tr key={item.tier} className="border-t border-[var(--workspace-border)] align-top">
                  <th scope="row" className="py-1 pr-2 font-medium text-[var(--workspace-ink)]">
                    {item.shortLabel}
                  </th>
                  <td className="py-1 pr-2 text-[var(--workspace-muted)]">—</td>
                  <td className="py-1 pr-2 text-[var(--workspace-muted)]">—</td>
                  <td className="py-1 text-[var(--workspace-muted)]">{PHOTO_LADDER_WAITING_TEXT}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Browser Identity, Install Path & Per-Platform Options */}
      <div className="p-3 rounded-xl bg-[var(--workspace-surface)]/90 border border-[var(--workspace-border)] space-y-2 text-[11px]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0 font-semibold text-[var(--workspace-ink)]">
            <Globe className="w-4 h-4 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
            <span className="truncate">Browser: {browserReport.identity.signalSummary}</span>
          </div>
          <span
            className={`font-mono text-[10px] px-1.5 py-0.5 rounded border whitespace-nowrap ${
              browserReport.status === 'ready'
                ? 'bg-[var(--workspace-sage-tint)] border-[var(--workspace-sage)] text-[var(--workspace-ink)]'
                : browserReport.status === 'workable'
                  ? 'bg-[var(--workspace-terracotta-tint)] border-[var(--workspace-terracotta)] text-[var(--workspace-ink)]'
                  : 'bg-[var(--workspace-terracotta-tint)] border-[var(--workspace-danger)] text-[var(--workspace-ink)]'
            }`}
          >
            {browserReport.statusLabel}
          </span>
        </div>

        <p className="text-[var(--workspace-muted)] leading-relaxed">{browserReport.headline}</p>

        {browserReport.limitsNow.length > 0 && (
          <ul className="space-y-0.5 text-[var(--workspace-muted)] leading-snug">
            {browserReport.limitsNow.map((limit) => (
              <li key={limit}>· {limit}</li>
            ))}
          </ul>
        )}

        {browserReport.install && installSteps && (
          <div className="space-y-1 pt-0.5">
            <div className="font-semibold text-[var(--workspace-ink)]">
              How to install here — {browserReport.install.title}
            </div>
            <ol className="list-decimal list-inside space-y-0.5 text-[var(--workspace-muted)] leading-snug">
              {installSteps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </div>
        )}

        {installActions.length > 0 && (
          <div className="space-y-0.5">
            <div className="font-semibold text-[var(--workspace-ink)]">How to proceed</div>
            <ul className="space-y-0.5 text-[var(--workspace-muted)] leading-snug">
              {installActions.map((action) => (
                <li key={action.label}>
                  <strong className="text-[var(--workspace-ink)]">{action.label}:</strong>{' '}
                  {action.detail}
                </li>
              ))}
            </ul>
          </div>
        )}

        {browserReport.platformNote && (
          <p className="text-[10px] font-mono text-[var(--workspace-muted)] leading-snug">
            {browserReport.platformNote}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          {browserReport.recommendedSurface ? (
            <span className="text-[11px] text-[var(--workspace-muted)] leading-snug">
              Better option here:{' '}
              <strong className="text-[var(--workspace-ink)]">
                {browserReport.recommendedSurface.label}
              </strong>
              {browserReport.recommendationNote ? ` — ${browserReport.recommendationNote}` : ''}
            </span>
          ) : (
            <span className="text-[11px] text-[var(--workspace-muted)]">
              This is the strongest browser path on this device.
            </span>
          )}

          <button
            type="button"
            aria-expanded={showBrowserMatrix}
            aria-controls={browserMatrixId}
            onClick={() => setShowBrowserMatrix((prev) => !prev)}
            className="min-h-[44px] sm:min-h-[34px] px-3 py-1 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap"
          >
            {showBrowserMatrix
              ? 'Hide Browser Paths'
              : `See All ${browserReport.alternatives.length} Browser Paths`}
            {showBrowserMatrix ? (
              <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </button>
        </div>

        {/* Expandable per-platform browser matrix, one row per runtime surface */}
        {showBrowserMatrix && (
          <div id={browserMatrixId} className="pt-1.5 border-t border-[var(--workspace-border)] space-y-2">
            <div className="text-[11px] font-semibold text-[var(--workspace-ink)]">
              How this app runs in each browser on {browserReport.identity.platformLabel}
            </div>
            {browserReport.alternatives.map((option) => {
              const isCurrent = option.id === browserReport.surface.id;
              return (
                <div
                  key={option.id}
                  className={`p-2.5 rounded-xl border text-[11px] space-y-1 ${
                    isCurrent
                      ? 'bg-[var(--workspace-surface)] border-[var(--workspace-sage)] ring-1 ring-[var(--workspace-sage)]'
                      : 'bg-[var(--workspace-surface)]/75 border-[var(--workspace-border)]'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-x-2 gap-y-1">
                    <span className="min-w-0 basis-full font-semibold text-[var(--workspace-ink)] sm:basis-auto">
                      {option.label}
                    </span>
                    <div className="ml-auto flex shrink-0 items-center gap-1.5">
                      {isCurrent && (
                        <span className="font-mono text-[10px] font-semibold px-2 py-0.5 rounded bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)]">
                          This Browser
                        </span>
                      )}
                      <span
                        className={`font-mono text-[10px] px-1.5 py-0.5 rounded border ${
                          option.support === 'best' || option.support === 'good'
                            ? 'bg-[var(--workspace-sage-tint)] border-[var(--workspace-sage)] text-[var(--workspace-ink)]'
                            : option.support === 'limited'
                              ? 'bg-[var(--workspace-terracotta-tint)] border-[var(--workspace-terracotta)] text-[var(--workspace-ink)]'
                              : 'bg-[var(--workspace-surface)] border-[var(--workspace-danger)] text-[var(--workspace-ink)]'
                        }`}
                      >
                        {option.supportLabel}
                      </span>
                    </div>
                  </div>
                  <p className="text-[var(--workspace-muted)] leading-snug">{option.runsAppAs}</p>
                  <p className="text-[10px] font-mono text-[var(--workspace-muted)] leading-snug">
                    Install: {option.installTitle}
                  </p>
                  <p className="text-[10px] font-mono text-[var(--workspace-muted)] leading-snug">
                    Storage: {option.storageDurability}
                  </p>
                  <p className="text-[10px] text-[var(--workspace-muted)] leading-snug">
                    {storageNoteFor(option.id, option.storageNote)}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Older Browser / Fallback Compatibility Summary */}
      {(browserCompatibility.isOutdatedBrowser ||
        browserCompatibility.wasmFallbackActive ||
        (location === 'settings' && browserCompatibility.unavailableFeatures.length > 0)) && (
        <div className="p-3 rounded-xl bg-[var(--workspace-surface)]/90 border border-[var(--workspace-border)] space-y-1.5 text-[11px]">
          <div className="font-semibold text-[var(--workspace-ink)] flex flex-wrap items-center gap-2">
            <span>
              {browserCompatibility.isOutdatedBrowser
                ? 'Older Browser Compatibility Mode Active'
                : 'Browser Feature Fallbacks Active'}
            </span>
            {browserCompatibility.wasmFallbackActive && (
              <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-[var(--workspace-ink)]">
                IndexedDB JSON Mode (No WASM)
              </span>
            )}
          </div>
          {browserCompatibility.outdatedReasons.length > 0 && (
            <p className="text-[var(--workspace-muted)] leading-snug">
              {browserCompatibility.outdatedReasons.join(' · ')}. Heavy .ZIP exports show a memory
              caution prompt and recommend Timestamped Backup (.JSON) if they fail.
            </p>
          )}
          {location === 'settings' && browserCompatibility.unavailableFeatures.length > 0 && (
            <ul className="space-y-1 pt-0.5 text-[var(--workspace-muted)]">
              {browserCompatibility.unavailableFeatures.slice(0, 5).map((feat) => (
                <li key={feat.key} className="leading-snug">
                  <strong className="text-[var(--workspace-ink)]">{feat.label}:</strong> {feat.reason}{' '}
                  <span>{feat.fallback}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Adaptive Memory Handling Controls + Tier Comparison Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
        <div className="flex flex-wrap items-center gap-2">
          {assessment.shouldApplyLowMemoryHandling && lowMemPatch && onApplyLowMemorySettings && (
            <button
              type="button"
              onClick={() => onApplyLowMemorySettings(lowMemPatch)}
              className="min-h-[44px] sm:min-h-[36px] px-3 py-1.5 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
              Apply Recommended Low-Memory Settings
            </button>
          )}

          {assessment.shouldApplyLowMemoryHandling && !lowMemPatch && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)]/60 text-[11px] font-semibold text-[var(--workspace-ink)]">
              <CheckCircle2 className="w-3.5 h-3.5 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
              {photoOffNotice
                ? 'Low-memory protection active (Photos off · 3-Gen default)'
                : 'Low-memory protection active (Compact photos · 3-Gen default)'}
            </span>
          )}

          {location === 'home' && onOpenSettings && (
            <button
              type="button"
              onClick={onOpenSettings}
              className="min-h-[44px] sm:min-h-[34px] px-3 py-1 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-[11px] font-medium whitespace-nowrap"
            >
              Image &amp; Backup Settings
            </button>
          )}

          {location === 'settings' && controller.canCloseOnHome && controller.homeDismissed && (
            <button
              type="button"
              onClick={controller.reopenOnHome}
              className="min-h-[44px] sm:min-h-[34px] px-3 py-1 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-[11px] font-medium whitespace-nowrap"
            >
              Show Notice on Home Screen Again
            </button>
          )}
        </div>

        <button
          type="button"
          aria-expanded={showTierMatrix}
          aria-controls={tierMatrixId}
          onClick={() => setShowTierMatrix((prev) => !prev)}
          className="min-h-[44px] sm:min-h-[34px] px-3 py-1 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap"
        >
          {showTierMatrix ? 'Hide All 5 Tiers' : 'See All 5 Tiers'}
          {showTierMatrix ? (
            <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Expandable 5-Tier Reference Matrix */}
      {showTierMatrix && (
        <div id={tierMatrixId} className="pt-2 border-t border-[var(--workspace-border)] space-y-2">
          <div className="text-[11px] font-semibold text-[var(--workspace-ink)]">
            Device types and suggested limits
          </div>
          <div className="grid grid-cols-1 gap-2">
            {DEVICE_CAPABILITY_TIER_LIST.map((item) => {
              const isCurrent = item.tier === tier;
              return (
                <div
                  key={item.tier}
                  className={`p-2.5 rounded-xl border text-[11px] space-y-1 ${
                    isCurrent
                      ? 'bg-[var(--workspace-surface)] border-[var(--workspace-sage)] ring-1 ring-[var(--workspace-sage)]'
                      : 'bg-[var(--workspace-surface)]/75 border-[var(--workspace-border)]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-[var(--workspace-ink)]">
                      {item.shortLabel}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {isCurrent && (
                        <span className="font-mono text-[10px] font-semibold px-2 py-0.5 rounded bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)]">
                          {boundaryTier ? 'Best guess' : 'This Device'}
                        </span>
                      )}
                      <span className="font-mono text-[10px] text-[var(--workspace-muted)]">
                        {item.maxRecommendedRecords
                          ? `Up to about ${item.maxRecommendedRecords.toLocaleString('en-US')} records`
                          : 'No set record limit'}
                      </span>
                    </div>
                  </div>
                  <p className="text-[var(--workspace-muted)] leading-snug">
                    <strong className="text-[var(--workspace-ink)]">Memory and devices:</strong>{' '}
                    {item.targetHardware}
                  </p>
                  <p className="text-[var(--workspace-muted)] leading-snug">
                    <strong className="text-[var(--workspace-ink)]">What fits:</strong>{' '}
                    {item.workloadProfile}
                  </p>
                  <p className="text-[10px] font-mono text-[var(--workspace-muted)] leading-snug">
                    {(() => {
                      const p = getTierStoragePolicy(item.tier);
                      return `Backups kept: ${p.monthlyCap} monthly copies · ${p.manualCap} copies you save yourself · ${p.rollingIdbCap} recent automatic ${p.rollingIdbCap === 1 ? 'copy' : 'copies'} in this browser${p.dehydrateMirrorPhotos ? ' · photos kept small' : ''}`;
                    })()}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}
      </div>
      )}
    </section>
  );
}
