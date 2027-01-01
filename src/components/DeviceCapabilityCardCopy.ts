/**
 * PART 1 — FOR HUMANS: Copy, class tokens and install guidance shared by the device capability card.
 * PART 2 — FOR AI / DEVELOPERS: Constants, copy and helper functions split from `DeviceCapabilityCardBody.tsx`.
 */
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

export const C = {
  c3: 'text-[10px] text-[var(--workspace-muted)] leading-snug',
  c4: 'text-[10px] font-mono text-[var(--workspace-muted)] leading-snug',
  c5: 'font-semibold text-[var(--workspace-ink)]',
  c6: 'font-mono text-[10px] font-semibold px-2 py-0.5 rounded bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)]',
  c7: 'p-3 rounded-xl bg-[var(--workspace-surface)]/90 border border-[var(--workspace-border)] space-y-2 text-[11px]',
  c8: 'bg-[var(--workspace-terracotta-tint)] border-[var(--workspace-terracotta)] text-[var(--workspace-ink)]',
  c9: 'p-3 rounded-xl bg-[var(--workspace-surface)]/85 border border-[var(--workspace-border)] space-y-1',
  c10: 'bg-[var(--workspace-surface)] border-[var(--workspace-sage)] ring-1 ring-[var(--workspace-sage)]',
  c11: 'bg-[var(--workspace-sage-tint)] border-[var(--workspace-sage)] text-[var(--workspace-ink)]',
  c12: 'text-[var(--workspace-muted)] leading-snug',
  c13: 'text-[11px] font-semibold text-[var(--workspace-ink)]',
  c14: 'text-[var(--workspace-ink)]',
  c15: 'bg-[var(--workspace-surface)]/75 border-[var(--workspace-border)]',
  c16: 'text-[11px] text-[var(--workspace-muted)] leading-relaxed',
  c17: 'flex flex-wrap items-center justify-between gap-2 pt-0.5',
  c18: 'space-y-0.5 text-[var(--workspace-muted)] leading-snug',
  c19: 'flex flex-wrap items-center justify-between gap-2',
  c20: 'w-4 h-4 text-[var(--workspace-sage)] shrink-0',
  c21: 'py-1 pr-2 text-[var(--workspace-muted)]',
  c22: 'flex flex-wrap items-center gap-2',
  t1: 'Close device capability notice',
};






















export const PHOTO_OFF_DEVICE_SENTENCE =
  'Photos are off on this device because it has very little memory, and photos can make the app slow or close.';
export const PHOTO_MEASURED_LADDER_NOTE =
  'Record limits come from a measured ladder; see the table below.';

export interface InstallCardAction {
  label: string;
  detail: string;
}

export interface InstallCardCopy {
  steps?: string[];
  nextActions?: InstallCardAction[];
  storageNote?: string;
}

// Kim's settled candidate (c) copy lives in the app layer so the engine profile stays
// content-agnostic (no domain words such as the herd).
export const INSTALL_CARD_COPY: Record<string, InstallCardCopy> = {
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

export const DESKTOP_INSTALL_STEP =
  'Installing helps this browser keep your herd when it cleans up storage. It is not a backup — export one to keep a copy outside the browser.';

export function installStepsFor(surfaceId: string, fallback: string[]): string[] {
  if (surfaceId === 'chrome-desktop') return [...fallback, DESKTOP_INSTALL_STEP];
  return INSTALL_CARD_COPY[surfaceId]?.steps ?? fallback;
}

export function nextActionsFor(surfaceId: string, fallback: InstallCardAction[]): InstallCardAction[] {
  const settled = INSTALL_CARD_COPY[surfaceId]?.nextActions;
  if (!settled) return fallback;
  return fallback[0]?.label === 'Already installed' ? [fallback[0], ...settled] : settled;
}

export function storageNoteFor(surfaceId: string, fallback: string): string {
  return INSTALL_CARD_COPY[surfaceId]?.storageNote ?? fallback;
}
