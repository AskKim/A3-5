/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Module Badge inspector. One switch, kept off for everyone else, prints the module id in the corner of a screen or panel and follows the pointer with a 3-part ownership pill so an unfinished panel can be spotted and hidden before a release.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Module Badge Inspector (`@components/ModuleBadgeInspector`).
 *
 * The badge is an inspection aid, not a control: it renders the exact `AppModuleId` in a small
 * corner pill and never changes what a screen does. It is off by default and remembered in
 * `localStorage` under one versioned key, so it survives a reload on the owner's device without
 * ever reaching a record, a backup or another user.
 *
 * - `ModuleBadge` is the corner renderer (`screen`, `panel`, `inline`). When `placement === 'screen'`
 *   and the inspector is enabled, it also mounts `ModuleOwnershipPointerPill` so every route
 *   (including `shell` routes) gets live pointer inspection without adding a provider to `App.tsx`.
 * - `ModuleOwnershipPointerPill` reads the element under the pointer, walks up to the nearest
 *   `[data-module-owner]`, and shows `[element] › [panel label] › [moduleId (status)]`. Hidden
 *   owners are highlighted in red; long-press (touch) or click (mouse) pins/unpins the pill.
 * - `resolveElementOwnership` is exported as a pure DOM helper for unit testing.
 */

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { AppModuleId, AppModuleStatus } from '../app/moduleHiderIds';
import {
  CONTENT_MODULE_IDS,
  FRAMEWORK_MODULE_IDS,
  getEffectiveModuleStatus,
  getSandboxModuleOverrides,
  subscribeSandboxModuleOverrides,
} from '../app/moduleHiderIds';

/** One versioned key: a stale value is ignored on read rather than migrated. */
export const MODULE_BADGE_STORAGE_KEY = 'pedigree.moduleBadges.v1';

/**
 * Every id a badge may print. Read from the dependency-free leaf so this file can stay in the boot
 * graph without pulling `@engine/*` in with it.
 */
const APP_MODULE_ID_SET: ReadonlySet<string> = new Set<string>([
  ...FRAMEWORK_MODULE_IDS,
  ...CONTENT_MODULE_IDS,
]);

/** Whether a route id is a registered module id, and therefore badgeable. */
export function isAppModuleId(id: string): id is AppModuleId {
  return APP_MODULE_ID_SET.has(id);
}

type BadgeListener = () => void;

const listeners = new Set<BadgeListener>();

let cachedEnabled: boolean | null = null;

/**
 * Reads the stored switch. A blocked or corrupt storage answers `false`: the inspector is a
 * convenience, and its failure must never be the thing that breaks a screen.
 */
export function readModuleBadgeEnabled(): boolean {
  if (cachedEnabled !== null) return cachedEnabled;
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    cachedEnabled = window.localStorage.getItem(MODULE_BADGE_STORAGE_KEY) === '1';
    return cachedEnabled;
  } catch {
    // Absence is the answer: blocked or corrupt storage reads as "inspector off".
    return false;
  }
}

function notify(): void {
  for (const listener of listeners) listener();
}

/** Writes the switch and tells every mounted badge about it. */
export function setModuleBadgeEnabled(enabled: boolean): void {
  cachedEnabled = enabled;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(MODULE_BADGE_STORAGE_KEY, enabled ? '1' : '0');
    }
  } catch {
    // Remembering the switch across reloads is the whole loss; the run still toggles in place.
  }
  notify();
}

/** Subscribes to the switch; returns the unsubscribe the store contract expects. */
export function subscribeModuleBadgeEnabled(listener: BadgeListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** The current value, for `useSyncExternalStore` and for a one-off read. */
export function getModuleBadgeEnabled(): boolean {
  return readModuleBadgeEnabled();
}

/** Test-only: forget the cached value so the next read comes from storage again. */
export function resetModuleBadgeCache(): void {
  cachedEnabled = null;
}

/**
 * The badge switch and its setter, shared by the Admin toggle and every badge on screen.
 *
 * @returns `[enabled, setEnabled]`
 */
export function useModuleBadgeEnabled(): readonly [boolean, (next: boolean) => void] {
  const enabled = useSyncExternalStore(
    subscribeModuleBadgeEnabled,
    getModuleBadgeEnabled,
    () => false
  );
  const setEnabled = useCallback((next: boolean) => setModuleBadgeEnabled(next), []);
  return [enabled, setEnabled] as const;
}

/** Dev/audit-only switch: renders hidden `ModuleOwned` panels in place so the inspector can tag them red. */
export const PREVIEW_HIDDEN_PANELS_STORAGE_KEY = 'pedigree.previewHiddenPanels.v1';

const previewHiddenListeners = new Set<BadgeListener>();
let cachedPreviewHidden: boolean | null = null;

export function readPreviewHiddenPanelsEnabled(): boolean {
  if (cachedPreviewHidden !== null) return cachedPreviewHidden;
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    cachedPreviewHidden = window.localStorage.getItem(PREVIEW_HIDDEN_PANELS_STORAGE_KEY) === '1';
    return cachedPreviewHidden;
  } catch {
    // Absence is the answer: blocked or corrupt storage reads as "preview off".
    return false;
  }
}

export function setPreviewHiddenPanelsEnabled(enabled: boolean): void {
  cachedPreviewHidden = enabled;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(PREVIEW_HIDDEN_PANELS_STORAGE_KEY, enabled ? '1' : '0');
    }
  } catch {
    // Local-only dev preference; ignore blocked storage.
  }
  for (const listener of previewHiddenListeners) listener();
}

export function subscribePreviewHiddenPanelsEnabled(listener: BadgeListener): () => void {
  previewHiddenListeners.add(listener);
  return () => {
    previewHiddenListeners.delete(listener);
  };
}

export function getPreviewHiddenPanelsEnabled(): boolean {
  return readPreviewHiddenPanelsEnabled();
}

export function resetPreviewHiddenPanelsCache(): void {
  cachedPreviewHidden = null;
}

export function usePreviewHiddenPanels(): readonly [boolean, (next: boolean) => void] {
  const enabled = useSyncExternalStore(
    subscribePreviewHiddenPanelsEnabled,
    getPreviewHiddenPanelsEnabled,
    () => false
  );
  const setEnabled = useCallback((next: boolean) => setPreviewHiddenPanelsEnabled(next), []);
  return [enabled, setEnabled] as const;
}

/** Reactive view of browser-local sandbox module status overrides. */
export function useSandboxModuleOverrides(): Readonly<Partial<Record<AppModuleId, AppModuleStatus>>> {
  return useSyncExternalStore(
    subscribeSandboxModuleOverrides,
    getSandboxModuleOverrides,
    getSandboxModuleOverrides
  );
}

/** One versioned key for highlighting heavy/tall sections on active screens. */
export const HIGHLIGHT_HEAVY_PANELS_STORAGE_KEY = 'pedigree.heavyPanels.v1';

const highlightHeavyListeners = new Set<BadgeListener>();
let cachedHighlightHeavy: boolean | null = null;

export function readHighlightHeavyPanelsEnabled(): boolean {
  if (cachedHighlightHeavy !== null) return cachedHighlightHeavy;
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    cachedHighlightHeavy = window.localStorage.getItem(HIGHLIGHT_HEAVY_PANELS_STORAGE_KEY) === '1';
    return cachedHighlightHeavy;
  } catch {
    // Absence is the answer: blocked or corrupt storage reads as off.
    return false;
  }
}

export function setHighlightHeavyPanelsEnabled(enabled: boolean): void {
  cachedHighlightHeavy = enabled;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(HIGHLIGHT_HEAVY_PANELS_STORAGE_KEY, enabled ? '1' : '0');
    }
  } catch {
    // Local-only dev preference; ignore blocked storage.
  }
  for (const listener of highlightHeavyListeners) listener();
}

export function subscribeHighlightHeavyPanelsEnabled(listener: BadgeListener): () => void {
  highlightHeavyListeners.add(listener);
  return () => {
    highlightHeavyListeners.delete(listener);
  };
}

export function getHighlightHeavyPanelsEnabled(): boolean {
  return readHighlightHeavyPanelsEnabled();
}

export function resetHighlightHeavyPanelsCache(): void {
  cachedHighlightHeavy = null;
}

export function useHighlightHeavyPanels(): readonly [boolean, (next: boolean) => void] {
  const enabled = useSyncExternalStore(
    subscribeHighlightHeavyPanelsEnabled,
    getHighlightHeavyPanelsEnabled,
    () => false
  );
  const setEnabled = useCallback((next: boolean) => setHighlightHeavyPanelsEnabled(next), []);
  return [enabled, setEnabled] as const;
}

export interface ElementOwnershipInfo {
  /** Nearest heading text or lowercase tag name of the inspected element. */
  readonly elementLabel: string;
  /** Optional `data-module-label` from the nearest `[data-module-owner]` wrapper. */
  readonly panelLabel: string | null;
  /** Owning module id, or `'shell'` for non-module shell routes. */
  readonly ownerId: string;
  /** Live `MODULE_STATUS` word when `ownerId` is a registered module, or `null` for `'shell'`. */
  readonly status: AppModuleStatus | null;
}

function readElementLabel(target: Element): string {
  const heading = target.closest('h1, h2, h3, h4, h5, h6');
  const headingText = heading?.textContent?.trim();
  if (headingText) {
    return headingText.length > 36 ? `${headingText.slice(0, 35)}…` : headingText;
  }
  if (/^H[1-6]$/.test(target.tagName)) {
    const selfText = target.textContent?.trim();
    if (selfText) return selfText.length > 36 ? `${selfText.slice(0, 35)}…` : selfText;
  }
  return target.tagName.toLowerCase();
}

/**
 * Resolves the 3-part ownership breadcrumb for an element under the pointer.
 */
export function resolveElementOwnership(
  target: Element | null,
  fallbackRouteId?: string
): ElementOwnershipInfo {
  const elementLabel = target ? readElementLabel(target) : 'document';
  const ownerEl = target?.closest('[data-module-owner]') ?? null;
  const taggedOwner = ownerEl?.getAttribute('data-module-owner')?.trim() || '';
  const panelLabel = ownerEl?.getAttribute('data-module-label')?.trim() || null;

  if (taggedOwner) {
    const status = isAppModuleId(taggedOwner) ? getEffectiveModuleStatus(taggedOwner) : null;
    return { elementLabel, panelLabel, ownerId: taggedOwner, status };
  }

  if (fallbackRouteId && isAppModuleId(fallbackRouteId)) {
    return {
      elementLabel,
      panelLabel: null,
      ownerId: fallbackRouteId,
      status: getEffectiveModuleStatus(fallbackRouteId),
    };
  }

  return { elementLabel, panelLabel: null, ownerId: 'shell', status: null };
}

interface ModuleOwnershipPointerPillProps {
  readonly fallbackRouteId?: string;
}

interface PillSnapshot {
  readonly x: number;
  readonly y: number;
  readonly info: ElementOwnershipInfo;
  readonly pinned: boolean;
}

const LONG_PRESS_MS = 450;

/**
 * Cursor-following ownership pill. Active only when the inspector toggle is on; `pointer-events-none`
 * so it never intercepts clicks, and isolated to its own state so it never re-renders the screen.
 */
export function ModuleOwnershipPointerPill({ fallbackRouteId }: ModuleOwnershipPointerPillProps) {
  const [enabled] = useModuleBadgeEnabled();
  const [snapshot, setSnapshot] = useState<PillSnapshot | null>(null);
  const pinnedRef = useRef(false);
  const longPressTimerRef = useRef<number | null>(null);
  const pressOriginRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (!enabled) {
      pinnedRef.current = false;
      setSnapshot(null);
      return;
    }

    const clearTimer = () => {
      if (longPressTimerRef.current !== null) {
        window.clearTimeout(longPressTimerRef.current);
        longPressTimerRef.current = null;
      }
    };

    const inspectAt = (x: number, y: number, targetHint: EventTarget | null, pinned: boolean) => {
      const underPoint =
        typeof document.elementFromPoint === 'function'
          ? document.elementFromPoint(x, y)
          : null;
      const target =
        underPoint ?? (targetHint instanceof Element ? targetHint : null);
      setSnapshot({
        x,
        y,
        info: resolveElementOwnership(target, fallbackRouteId),
        pinned,
      });
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (pressOriginRef.current) {
        const dx = event.clientX - pressOriginRef.current.x;
        const dy = event.clientY - pressOriginRef.current.y;
        if (Math.hypot(dx, dy) > 10) clearTimer();
      }
      if (pinnedRef.current) return;
      inspectAt(event.clientX, event.clientY, event.target, false);
    };

    const handlePointerDown = (event: PointerEvent) => {
      if (pinnedRef.current) {
        pinnedRef.current = false;
        inspectAt(event.clientX, event.clientY, event.target, false);
        return;
      }
      if (event.pointerType === 'mouse') return;
      clearTimer();
      pressOriginRef.current = { x: event.clientX, y: event.clientY };
      const { clientX, clientY, target } = event;
      longPressTimerRef.current = window.setTimeout(() => {
        pinnedRef.current = true;
        inspectAt(clientX, clientY, target, true);
      }, LONG_PRESS_MS);
    };

    const handlePointerUp = () => {
      pressOriginRef.current = null;
      clearTimer();
    };

    const handleClick = (event: MouseEvent) => {
      if (event.detail === 0) return;
      if (pinnedRef.current) {
        pinnedRef.current = false;
        inspectAt(event.clientX, event.clientY, event.target, false);
        return;
      }
      pinnedRef.current = true;
      inspectAt(event.clientX, event.clientY, event.target, true);
    };

    document.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('pointerdown', handlePointerDown, { passive: true });
    document.addEventListener('pointerup', handlePointerUp, { passive: true });
    document.addEventListener('pointercancel', handlePointerUp, { passive: true });
    document.addEventListener('click', handleClick, { passive: true });

    return () => {
      clearTimer();
      document.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('pointerup', handlePointerUp);
      document.removeEventListener('pointercancel', handlePointerUp);
      document.removeEventListener('click', handleClick);
    };
  }, [enabled, fallbackRouteId]);

  if (!enabled || !snapshot) return null;

  const { info, x, y, pinned } = snapshot;
  const isHidden = info.status === 'hidden';
  const ownerText = info.status ? `${info.ownerId} (${info.status})` : info.ownerId;
  const colourClass = isHidden
    ? 'border-[var(--workspace-danger)] bg-[var(--workspace-terracotta-tint)] text-[var(--workspace-danger)]'
    : 'border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[var(--workspace-ink)]';

  return (
    <div
      data-module-pointer-pill="true"
      data-pinned={pinned ? 'true' : 'false'}
      aria-hidden="true"
      style={{ left: `${x + 12}px`, top: `${y + 12}px` }}
      className={`pointer-events-none fixed z-50 max-w-[320px] truncate rounded-full border px-2.5 py-1 font-mono text-[10px] font-semibold shadow-md ${colourClass}`}
    >
      <span>{info.elementLabel}</span>
      {info.panelLabel ? <span>{` › ${info.panelLabel}`}</span> : null}
      <span>{` › ${ownerText}`}</span>
      {pinned ? <span className="ml-1 opacity-75">[pinned]</span> : null}
    </div>
  );
}

interface ModuleBadgeProps {
  /** The exact `AppModuleId` the container belongs to. */
  readonly moduleId: string;
  /**
   * Where the pill sits. `screen` is fixed to the viewport corner so it can never move a screen's
   * layout; `panel` sits in the top-right of a container that is already `relative`; `inline`
   * leaves the pill in the flow, for a header whose own top-right corner already holds a button.
   */
  readonly placement?: 'screen' | 'panel' | 'inline';
}

function HeavySectionHighlighter({ routeId }: { readonly routeId: string }) {
  const [highlightHeavy] = useHighlightHeavyPanels();

  useEffect(() => {
    const clearMarks = () => {
      const marked = document.querySelectorAll('[data-heavy-section="true"]');
      for (let i = 0; i < marked.length; i += 1) {
        marked[i].removeAttribute('data-heavy-section');
      }
    };

    if (!highlightHeavy) {
      clearMarks();
      return;
    }

    const markHeavy = () => {
      clearMarks();
      const candidates = document.querySelectorAll('section, [data-module-owner]');
      for (let i = 0; i < candidates.length; i += 1) {
        const el = candidates[i] as HTMLElement;
        if (el.closest('[data-module-badge]') || el.closest('[data-module-pointer-pill]')) continue;
        // Skip the top-level route wrapper itself so only inner panels/sections are highlighted.
        if (el.hasAttribute('data-module-owner') && !el.hasAttribute('data-module-label')) continue;
        const nodeCount = el.querySelectorAll('*').length;
        const rect = el.getBoundingClientRect();
        const height =
          rect.height > 0
            ? rect.height
            : el.firstElementChild
              ? el.firstElementChild.getBoundingClientRect().height
              : 0;
        if (nodeCount >= 150 || height >= 600) {
          el.setAttribute('data-heavy-section', 'true');
        }
      }
    };

    markHeavy();
    const timer = window.setTimeout(markHeavy, 250);
    return () => {
      window.clearTimeout(timer);
      clearMarks();
    };
  }, [highlightHeavy, routeId]);

  if (!highlightHeavy) return null;
  return (
    <style>{`[data-heavy-section="true"] { outline: 2px dashed #d97706 !important; outline-offset: -2px; }`}</style>
  );
}

/**
 * The pill. Renders nothing while the inspector is off, and nothing for a shell route that is not a
 * registered module — a badge that invented an id would teach the owner the wrong word to hide.
 */
export function ModuleBadge({ moduleId, placement = 'panel' }: ModuleBadgeProps) {
  const [enabled] = useModuleBadgeEnabled();
  const [highlightHeavy] = useHighlightHeavyPanels();
  const heavyHighlighter =
    placement === 'screen' && highlightHeavy ? <HeavySectionHighlighter routeId={moduleId} /> : null;

  if (!enabled) return heavyHighlighter;

  const pointerPill =
    placement === 'screen' ? <ModuleOwnershipPointerPill fallbackRouteId={moduleId} /> : null;

  if (!isAppModuleId(moduleId)) {
    return (
      <>
        {pointerPill}
        {heavyHighlighter}
      </>
    );
  }

  const position =
    placement === 'screen'
      ? 'fixed left-2 bottom-24 z-40 sm:bottom-2'
      : placement === 'inline'
        ? ''
        : 'absolute right-1 top-1 z-10';

  return (
    <>
      <span
        data-module-badge={moduleId}
        aria-hidden="true"
        className={`pointer-events-none ${position} inline-flex items-center rounded-full border border-[var(--workspace-border)] bg-[var(--workspace-surface)] px-2 py-0.5 font-mono text-[10px] font-semibold whitespace-nowrap text-[var(--workspace-ink)] shadow-sm`}
      >
        {moduleId}
      </span>
      {pointerPill}
      {heavyHighlighter}
    </>
  );
}
