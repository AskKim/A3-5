/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Module Badge inspector. One switch, kept off for everyone else, prints the module id in the corner of a screen or panel and follows the pointer with a 3-part ownership pill so an unfinished panel can be spotted and hidden before a release.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Module Badge Inspector (`@components/ModuleBadgeInspector`).
 *
 * The badge is an inspection aid, not a control: it renders the exact module id in a small corner
 * pill and never changes what a screen does. It is off by default and remembered in `localStorage`
 * under one versioned key, so it survives a reload on the owner's device without ever reaching a
 * record, a backup or another user.
 *
 * All app and storage access arrives through `ModuleBadgeInspectorHost`; this module imports no
 * app, storage or hook code. The host wrapper in `./ModuleBadgeInspectorHost` binds the concrete
 * module registry and local-storage probe.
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
import { HEAVY_SECTION_SCAN_DELAY_MS } from '@utils/timingConstants';

/** Module status word shown beside an owner id. */
export type ModuleBadgeStatus = 'active' | 'hidden';

/** Host data and storage callback the inspector needs. */
export interface ModuleBadgeInspectorHost {
  readonly frameworkIds: readonly string[];
  readonly contentIds: readonly string[];
  /** Live status for a registered module id, or `null` for an unregistered id. */
  readonly getStatus: (id: string) => ModuleBadgeStatus | null;
  /** Current browser-local sandbox overrides. */
  readonly getSandboxOverrides: () => Readonly<Partial<Record<string, ModuleBadgeStatus>>>;
  /** Listener for browser-local sandbox override changes. */
  readonly subscribeSandboxOverrides: (listener: () => void) => () => void;
  /** Safe localStorage probe supplied by the host. */
  readonly getLocalStorage: () => Storage | null;
}

/** One versioned key: a stale value is ignored on read rather than migrated. */
export const MODULE_BADGE_STORAGE_KEY = 'pedigree.moduleBadges.v1';
const PREVIEW_HIDDEN_PANELS_STORAGE_KEY = 'pedigree.previewHiddenPanels.v1';
const HIGHLIGHT_HEAVY_PANELS_STORAGE_KEY = 'pedigree.heavyPanels.v1';
const LONG_PRESS_MS = 450;

/** Build the inspector API bound to one host. */
export function createModuleBadgeInspector(host: ModuleBadgeInspectorHost) {
  /** Every id a badge may print. */
  const APP_MODULE_ID_SET: ReadonlySet<string> = new Set<string>([
    ...host.frameworkIds,
    ...host.contentIds,
  ]);

  /** Whether a route id is a registered module id, and therefore badgeable. */
  function isAppModuleId(id: string): boolean {
    return APP_MODULE_ID_SET.has(id);
  }

  type BadgeListener = () => void;

  /** Shared localStorage-backed switch used by the inspector preferences below. */
  function createBooleanPreference(storageKey: string) {
    const listeners = new Set<BadgeListener>();
    let cached: boolean | null = null;
    const read = (): boolean => {
      if (cached !== null) return cached;
      try {
        const ls = host.getLocalStorage();
        if (!ls) return false;
        cached = ls.getItem(storageKey) === '1';
        return cached;
      } catch {
        // Absence is the answer: blocked or corrupt storage reads as off.
        return false;
      }
    };
    const set = (enabled: boolean): void => {
      cached = enabled;
      try {
        const ls = host.getLocalStorage();
        if (ls) ls.setItem(storageKey, enabled ? '1' : '0');
      } catch {
        // Local-only preference; ignore blocked storage.
      }
      for (const listener of listeners) listener();
    };
    const subscribe = (listener: BadgeListener): (() => void) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    };
    return [read, set, subscribe, () => { cached = null; }] as const;
  }

  const [
    readModuleBadgeEnabled,
    setModuleBadgeEnabled,
    subscribeModuleBadgeEnabled,
    resetModuleBadgeCache,
  ] = createBooleanPreference(MODULE_BADGE_STORAGE_KEY);
  const getModuleBadgeEnabled = readModuleBadgeEnabled;

  /**
   * The badge switch and its setter, shared by the Admin toggle and every badge on screen.
   *
   * @returns `[enabled, setEnabled]`
   */
  function useModuleBadgeEnabled(): readonly [boolean, (next: boolean) => void] {
    return [
      useSyncExternalStore(subscribeModuleBadgeEnabled, getModuleBadgeEnabled, () => false),
      useCallback(setModuleBadgeEnabled, []),
    ] as const;
  }

  const [
    readPreviewHiddenPanelsEnabled,
    setPreviewHiddenPanelsEnabled,
    subscribePreviewHiddenPanelsEnabled,
    resetPreviewHiddenPanelsCache,
  ] = createBooleanPreference(PREVIEW_HIDDEN_PANELS_STORAGE_KEY);
  const getPreviewHiddenPanelsEnabled = readPreviewHiddenPanelsEnabled;

  function usePreviewHiddenPanels(): readonly [boolean, (next: boolean) => void] {
    return [
      useSyncExternalStore(
        subscribePreviewHiddenPanelsEnabled,
        getPreviewHiddenPanelsEnabled,
        () => false
      ),
      useCallback(setPreviewHiddenPanelsEnabled, []),
    ] as const;
  }

  /** Reactive view of browser-local sandbox module status overrides. */
  function useSandboxModuleOverrides(): Readonly<Partial<Record<string, ModuleBadgeStatus>>> {
    return useSyncExternalStore(
      host.subscribeSandboxOverrides,
      host.getSandboxOverrides,
      host.getSandboxOverrides
    );
  }

  const [
    readHighlightHeavyPanelsEnabled,
    setHighlightHeavyPanelsEnabled,
    subscribeHighlightHeavyPanelsEnabled,
    resetHighlightHeavyPanelsCache,
  ] = createBooleanPreference(HIGHLIGHT_HEAVY_PANELS_STORAGE_KEY);
  const getHighlightHeavyPanelsEnabled = readHighlightHeavyPanelsEnabled;

  function useHighlightHeavyPanels(): readonly [boolean, (next: boolean) => void] {
    return [
      useSyncExternalStore(
        subscribeHighlightHeavyPanelsEnabled,
        getHighlightHeavyPanelsEnabled,
        () => false
      ),
      useCallback(setHighlightHeavyPanelsEnabled, []),
    ] as const;
  }

  interface ElementOwnershipInfo {
    /** Nearest heading text or lowercase tag name of the inspected element. */
    readonly elementLabel: string;
    /** Optional `data-module-label` from the nearest `[data-module-owner]` wrapper. */
    readonly panelLabel: string | null;
    /** Owning module id, or `'shell'` for non-module shell routes. */
    readonly ownerId: string;
    /** Live module status word when `ownerId` is registered, or `null` for `'shell'`. */
    readonly status: ModuleBadgeStatus | null;
  }

  /** Caps text by whole characters so an emoji or accented pair is never cut in half. */
  function truncateLabel(text: string, maxChars: number): string {
    if (text.length <= maxChars) return text;
    return `${Array.from(text).slice(0, maxChars - 1).join('')}…`;
  }

  function readElementLabel(target: Element): string {
    const heading = target.closest('h1, h2, h3, h4, h5, h6');
    const headingText = heading?.textContent?.trim();
    if (headingText) return truncateLabel(headingText, 36);
    if (/^H[1-6]$/.test(target.tagName)) {
      const selfText = target.textContent?.trim();
      if (selfText) return truncateLabel(selfText, 36);
    }
    return target.tagName.toLowerCase();
  }

  /**
   * Resolves the 3-part ownership breadcrumb for an element under the pointer.
   */
  function resolveElementOwnership(
    target: Element | null,
    fallbackRouteId?: string
  ): ElementOwnershipInfo {
    const elementLabel = target ? readElementLabel(target) : 'document';
    const ownerEl = target?.closest('[data-module-owner]') ?? null;
    const taggedOwner = ownerEl?.getAttribute('data-module-owner')?.trim() || '';
    const panelLabel = ownerEl?.getAttribute('data-module-label')?.trim() || null;

    if (taggedOwner) {
      const status = isAppModuleId(taggedOwner) ? host.getStatus(taggedOwner) : null;
      return { elementLabel, panelLabel, ownerId: taggedOwner, status };
    }

    if (fallbackRouteId && isAppModuleId(fallbackRouteId)) {
      const status = host.getStatus(fallbackRouteId);
      if (status !== null) {
        return {
          elementLabel,
          panelLabel: null,
          ownerId: fallbackRouteId,
          status,
        };
      }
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

  /**
   * Cursor-following ownership pill. Active only when the inspector toggle is on; `pointer-events-none`
   * so it never intercepts clicks, and isolated to its own state so it never re-renders the screen.
   */
  function ModuleOwnershipPointerPill({ fallbackRouteId }: ModuleOwnershipPointerPillProps) {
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

      const handleBadgePointerMove = (event: PointerEvent) => {
        if (pressOriginRef.current) {
          const dx = event.clientX - pressOriginRef.current.x;
          const dy = event.clientY - pressOriginRef.current.y;
          if (Math.hypot(dx, dy) > 10) clearTimer();
        }
        if (pinnedRef.current) return;
        inspectAt(event.clientX, event.clientY, event.target, false);
      };

      const handleBadgePointerDown = (event: PointerEvent) => {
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

      document.addEventListener('pointermove', handleBadgePointerMove, { passive: true });
      document.addEventListener('pointerdown', handleBadgePointerDown, { passive: true });
      document.addEventListener('pointerup', handlePointerUp, { passive: true });
      document.addEventListener('pointercancel', handlePointerUp, { passive: true });
      document.addEventListener('click', handleClick, { passive: true });

      return () => {
        clearTimer();
        document.removeEventListener('pointermove', handleBadgePointerMove);
        document.removeEventListener('pointerdown', handleBadgePointerDown);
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
      ? 'border-(--workspace-danger) bg-(--workspace-terracotta-tint) text-(--workspace-danger)'
      : 'border-(--workspace-border) bg-(--workspace-surface) text-(--workspace-ink)';

    return (
      <div
        data-module-pointer-pill="true"
        data-pinned={pinned ? 'true' : 'false'}
        aria-hidden="true"
        style={{ left: `${x + 12}px`, top: `${y + 12}px` }}
        className={`pointer-events-none fixed z-(--z-modal) max-w-80 truncate rounded-full border px-2.5 py-1 font-mono text-[10px] font-semibold shadow-md ${colourClass}`}
      >
        <span>{info.elementLabel}</span>
        {info.panelLabel ? <span>{` › ${info.panelLabel}`}</span> : null}
        <span>{` › ${ownerText}`}</span>
        {pinned ? <span className="ml-1 opacity-75">[pinned]</span> : null}
      </div>
    );
  }

  interface ModuleBadgeProps {
    /** The exact module id the container belongs to. */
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
      const timer = window.setTimeout(markHeavy, HEAVY_SECTION_SCAN_DELAY_MS);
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
  function ModuleBadge({ moduleId, placement = 'panel' }: ModuleBadgeProps) {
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
        ? 'fixed left-2 bottom-24 z-(--z-toast) sm:bottom-2'
        : placement === 'inline'
          ? ''
          : 'absolute right-1 top-1 z-(--z-raised)';

    return (
      <>
        <span
          data-module-badge={moduleId}
          aria-hidden="true"
          className={`pointer-events-none ${position} inline-flex items-center rounded-full border border-(--workspace-border) bg-(--workspace-surface) px-2 py-0.5 font-mono text-[10px] font-semibold whitespace-nowrap text-(--workspace-ink) shadow-sm`}
        >
          {moduleId}
        </span>
        {pointerPill}
        {heavyHighlighter}
      </>
    );
  }

  return [
    isAppModuleId,
    readModuleBadgeEnabled,
    setModuleBadgeEnabled,
    subscribeModuleBadgeEnabled,
    resetModuleBadgeCache,
    getModuleBadgeEnabled,
    useModuleBadgeEnabled,
    readPreviewHiddenPanelsEnabled,
    setPreviewHiddenPanelsEnabled,
    resetPreviewHiddenPanelsCache,
    usePreviewHiddenPanels,
    useSandboxModuleOverrides,
    readHighlightHeavyPanelsEnabled,
    setHighlightHeavyPanelsEnabled,
    resetHighlightHeavyPanelsCache,
    useHighlightHeavyPanels,
    resolveElementOwnership,
    ModuleOwnershipPointerPill,
    ModuleBadge,
  ] as const;
}
