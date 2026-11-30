/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Project Name: The Free Pedigree Project
 * App Name: The Free Pedigree Project
 * Package Name: Pedigree
 *
 * Root Cross-Platform PWA Shell.
 * Connects the offline-first local IndexedDB / SQLite store (`useWorkspaceStore`) to:
 * - Multi-Species Workspace Home (`home`)
 * - Species Selector for Herd navigation from Home (`showHerdSpeciesPicker`)
 * - Strictly Species-Isolated Workspace Dashboard (`dashboard`) + Species Hub Settings
 * - Strictly Species-Isolated Herd Multi-Select & Dedicated Animal Pages (`herd`)
 * - Strictly Species-Isolated Breeding, COI & Master Task List Lab (`breeding`)
 * - Strictly Species-Isolated 3/4/5/6-Gen Pinch-Zoom Pedigree Explorer (`pedigree`)
 * - Workspace Preferences, PWA Storage Defense, Zero-Cloud Sync & Importers (`settings`)
 */

import { SyncConflictSliceProvider } from './hooks/workspaceStore/syncConflictSlice';
import { SyncStateSliceProvider } from './hooks/workspaceStore/syncStateSlice';
import { VaultSliceProvider } from './hooks/workspaceStore/vaultSlice';
import {
  AlertTriangle,
  ArrowLeftRight,
  ArrowRight,
  BookOpen,
  CalendarCheck,
  Clock,
  FileBarChart2,
  GitFork,
  HelpCircle,
  Home,
  ListFilter,
  Moon,
  RefreshCw,
  Settings,
  ShieldAlert,
  Sparkles,
  Sun,
  WifiOff,
  X,
} from 'lucide-react';
import { ComponentProps, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { isAppRouteEnabled } from '@app/appConfig';
import { getDefaultPedigreeBridge } from '@app/pedigreeAppWiring';
import { PlatformBridgeProvider } from '@app/PlatformBridgeContext';
import type { IPlatformBridge } from '@engine/bridge';
import { AsyncErrorToastHost } from './components/AsyncErrorToastHost';
import { DevelopmentErrorBoundary } from './components/DevelopmentErrorBoundary';
import { formatSystemTaskTitle } from './domain/calendarExport';
import {
  createDefaultVetDocsFolderMeta,
  evaluateVetDocsBackupReminder,
  normalizeVetDocsFolderMeta,
  VetDocsFolderMeta,
} from './domain/healthReference';
import { isSameSpecies, normalizeCalendarSyncSettings } from './domain/models';
import { useWorkspaceStore, WorkspaceRoute } from './hooks/useWorkspaceStore';
import type { StorageAdapter } from './storage/storageAdapter';
import { useDeviceCapability } from './storage/deviceCapabilityDetector';
import { usePwaUpdateStatus } from './storage/pwaUpdateManager';
import {
  formatClockSkewHuman,
  useConnectivityStatus,
  usePWAInstall,
} from './storage/storageProtection';
import { markCleanSessionExit } from './storage/crashLogger';
import { getSafeLocalStorage } from './storage/storageProbes';
import { lazyNamedRoute, RouteErrorBoundary, RouteLoadingFallback } from './utils/lazyRoute';
import { subscribeOpenDialogCount, useAccessibleDialog } from './utils/useAccessibleDialog';
import { useAsyncSubmitLock } from './utils/useAsyncSubmitLock';

import type { ImportExportHubSection } from './components/ImportExportHubScreen';

const HomeSpeciesScreen = lazyNamedRoute<
  ComponentProps<typeof import('./components/HomeSpeciesScreen')['HomeSpeciesScreen']>
>(() => import('./components/HomeSpeciesScreen'), 'HomeSpeciesScreen', 'All Species');

const SpeciesDashboardScreen = lazyNamedRoute<
  ComponentProps<typeof import('./components/SpeciesDashboardScreen')['SpeciesDashboardScreen']>
>(() => import('./components/SpeciesDashboardScreen'), 'SpeciesDashboardScreen', 'Species Dashboard');

const HerdScreen = lazyNamedRoute<
  ComponentProps<typeof import('./components/HerdScreen')['HerdScreen']>
>(() => import('./components/HerdScreen'), 'HerdScreen', 'Herd Registry');

const BenchScreen = lazyNamedRoute<
  ComponentProps<typeof import('./components/BenchScreen')['BenchScreen']>
>(() => import('./components/BenchScreen'), 'BenchScreen', 'Bench');

const BreedingScreen = lazyNamedRoute<
  ComponentProps<typeof import('./components/BreedingScreen')['BreedingScreen']>
>(() => import('./components/BreedingScreen'), 'BreedingScreen', 'Breeding Lab');

const PedigreeScreen = lazyNamedRoute<
  ComponentProps<typeof import('./components/PedigreeScreen')['PedigreeScreen']>
>(() => import('./components/PedigreeScreen'), 'PedigreeScreen', 'Pedigree Explorer');

const FeedLedgerScreen = lazyNamedRoute<
  ComponentProps<typeof import('./components/FeedLedgerScreen')['FeedLedgerScreen']>
>(() => import('./components/FeedLedgerScreen'), 'FeedLedgerScreen', 'Feed Ledger');

const EconomicsLedgerScreen = lazyNamedRoute<
  ComponentProps<typeof import('./components/EconomicsLedgerScreen')['EconomicsLedgerScreen']>
>(() => import('./components/EconomicsLedgerScreen'), 'EconomicsLedgerScreen', 'Economics & 4-H Ledger');

const ClientCrmScreen = lazyNamedRoute<
  ComponentProps<typeof import('./components/ClientCrmScreen')['ClientCrmScreen']>
>(() => import('./components/ClientCrmScreen'), 'ClientCrmScreen', 'Client CRM & Waitlist');

const ReportsScreen = lazyNamedRoute<
  ComponentProps<typeof import('./components/ReportsScreen')['ReportsScreen']>
>(() => import('./components/ReportsScreen'), 'ReportsScreen', 'Reports');

const SpeciesMemoScreen = lazyNamedRoute<
  ComponentProps<typeof import('./components/SpeciesMemoScreen')['SpeciesMemoScreen']>
>(() => import('./components/SpeciesMemoScreen'), 'SpeciesMemoScreen', 'Species Memo');

const JournalScreen = lazyNamedRoute<
  ComponentProps<typeof import('./components/JournalScreen')['JournalScreen']>
>(() => import('./components/JournalScreen'), 'JournalScreen', 'Personal Journal');

const JudgeNotebookScreen = lazyNamedRoute<
  ComponentProps<typeof import('./components/JudgeNotebookScreen')['JudgeNotebookScreen']>
>(() => import('./components/JudgeNotebookScreen'), 'JudgeNotebookScreen', "The Judge's Notebook");

const ImportExportHubScreen = lazyNamedRoute<
  ComponentProps<typeof import('./components/ImportExportHubScreen')['ImportExportHubScreen']>
>(() => import('./components/ImportExportHubScreen'), 'ImportExportHubScreen', 'Import / Export Hub');

const SettingsAndSyncScreen = lazyNamedRoute<
  ComponentProps<typeof import('./components/SettingsAndSyncScreen')['SettingsAndSyncScreen']>
>(() => import('./components/SettingsAndSyncScreen'), 'SettingsAndSyncScreen', 'Settings');

const DevelopmentScreen = lazyNamedRoute<
  ComponentProps<typeof import('./components/DevelopmentScreen')['DevelopmentScreen']>
>(() => import('./components/DevelopmentScreen'), 'DevelopmentScreen', 'Development');

const PromptsDirectoryScreen = lazyNamedRoute<
  ComponentProps<typeof import('./components/PromptsDirectoryScreen')['PromptsDirectoryScreen']>
>(() => import('./components/PromptsDirectoryScreen'), 'PromptsDirectoryScreen', 'Prompts Directory');

const SuggestionsBacklogScreen = lazyNamedRoute<
  ComponentProps<typeof import('./components/SuggestionsBacklogScreen')['SuggestionsBacklogScreen']>
>(
  () => import('./components/SuggestionsBacklogScreen'),
  'SuggestionsBacklogScreen',
  'Suggestion Backlog'
);

const CalendarSyncConfirmModal = lazyNamedRoute<
  ComponentProps<typeof import('./components/CalendarIntegrationModals')['CalendarSyncConfirmModal']>
>(
  () => import('./components/CalendarIntegrationModals'),
  'CalendarSyncConfirmModal',
  'Calendar Sync'
);

const WipedStorageRecoveryModal = lazyNamedRoute<
  ComponentProps<typeof import('./components/WipedStorageRecoveryModal')['WipedStorageRecoveryModal']>
>(
  () => import('./components/WipedStorageRecoveryModal'),
  'WipedStorageRecoveryModal',
  'Storage Recovery'
);

const HealthReferenceModal = lazyNamedRoute<
  ComponentProps<typeof import('./components/HealthReferencePanel')['HealthReferenceModal']>
>(
  () => import('./components/HealthReferencePanel'),
  'HealthReferenceModal',
  'Health Reference Library'
);

const HelpDocumentationModal = lazyNamedRoute<
  ComponentProps<typeof import('./components/HelpDocumentationModal')['HelpDocumentationModal']>
>(
  () => import('./components/HelpDocumentationModal'),
  'HelpDocumentationModal',
  'Documentation & Species Guides'
);

const ROUTE_LABELS: Record<WorkspaceRoute, string> = {
  home: 'All Species',
  dashboard: 'Species Dashboard',
  herd: 'Herd Registry',
  bench: 'Bench',
  breeding: 'Breeding Lab',
  pedigree: 'Pedigree Explorer',
  feed: 'Feed Ledger',
  economics: 'Economics & 4-H Ledger',
  crm: 'Client CRM & Waitlist',
  reports: 'Reports',
  memo: 'Species Memo',
  journal: 'Personal Journal',
  judge: "Judge's Notebook",
  importExport: 'Import / Export Hub',
  settings: 'Settings',
  development: 'Development',
  prompts: 'Prompts Directory',
  suggestions: 'Suggestion Backlog',
};

/**
 * Canonical route names, one spelling per screen. Labels live in `ROUTE_LABELS`; navigation,
 * shortcuts and conditional screens read their ids from here so a typo cannot invent a route
 * that renders nothing.
 */
const ROUTES = {
  home: 'home',
  dashboard: 'dashboard',
  herd: 'herd',
  bench: 'bench',
  breeding: 'breeding',
  pedigree: 'pedigree',
  feed: 'feed',
  economics: 'economics',
  crm: 'crm',
  reports: 'reports',
  memo: 'memo',
  journal: 'journal',
  judge: 'judge',
  importExport: 'importExport',
  settings: 'settings',
  development: 'development',
  prompts: 'prompts',
  suggestions: 'suggestions',
} as const satisfies Record<WorkspaceRoute, WorkspaceRoute>;

export interface AppProps {
  bridge?: IPlatformBridge;
  storageAdapter?: StorageAdapter;
}

export default function App({ bridge, storageAdapter }: AppProps = {}) {
  const activeBridge = useMemo<IPlatformBridge>(
    () => bridge ?? getDefaultPedigreeBridge(),
    [bridge]
  );
  const store = useWorkspaceStore({ storageAdapter, bridge: activeBridge });
  const deviceCapability = useDeviceCapability();
  const connectivity = useConnectivityStatus();
  const isOnline = connectivity.isEffectivelyOnline;
  const { canPromptInstall, isInstalled, isIos, promptInstall } = usePWAInstall();
  const { state: pwaUpdate, applyUpdate: applyPwaUpdate, dismissUpdate: dismissPwaUpdate } =
    usePwaUpdateStatus();

  const [showHerdSpeciesPicker, setShowHerdSpeciesPicker] = useState(false);
  const [showShortcutsHelp, setShowShortcutsHelp] = useState(false);
  const [showHelpDocs, setShowHelpDocs] = useState(false);
  const [dismissedInstallBanner, setDismissedInstallBanner] = useState(false);
  const [dismissedCompatBanner, setDismissedCompatBanner] = useState(false);
  const [dismissedClockDriftBanner, setDismissedClockDriftBanner] = useState(false);
  const [dismissedWithdrawalSpecies, setDismissedWithdrawalSpecies] = useState<string[]>([]);
  const [requestedHerdWithdrawalNonce, setRequestedHerdWithdrawalNonce] = useState(0);
  const [openDomModalCount, setOpenDomModalCount] = useState(0);
  const hasOpenModal = openDomModalCount > 0;
  const [importExportInitialSection, setImportExportInitialSection] =
    useState<ImportExportHubSection>('all');
  const [returnRouteFromPrompts, setReturnRouteFromPrompts] = useState<'settings' | 'development'>(
    ROUTES.development
  );
  const [healthReferenceSection, setHealthReferenceSection] = useState<
    'all' | 'wikis' | 'pdfs' | null
  >(null);
  const [vetDocsMeta, setVetDocsMeta] = useState<VetDocsFolderMeta>(() => {
    const ls = getSafeLocalStorage();
    if (!ls) return createDefaultVetDocsFolderMeta();
    try {
      const raw = ls.getItem('pedigree.vetDocsMeta.v1');
      return raw ? normalizeVetDocsFolderMeta(JSON.parse(raw)) : createDefaultVetDocsFolderMeta();
    } catch {
      return createDefaultVetDocsFolderMeta();
    }
  });
  const [shortcutToast, setShortcutToast] = useState<{ key: string; label: string } | null>(null);
  const vaultBannerLock = useAsyncSubmitLock({ postSettleCooldownMs: 300 });
  const reconnectDbLock = useAsyncSubmitLock({ postSettleCooldownMs: 300 });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onCustomMeta = (ev: Event) => {
      const customEv = ev as CustomEvent<VetDocsFolderMeta>;
      if (customEv.detail) {
        setVetDocsMeta(normalizeVetDocsFolderMeta(customEv.detail));
      }
    };
    const onStorageMeta = (ev: StorageEvent) => {
      if (ev.key !== 'pedigree.vetDocsMeta.v1') return;
      try {
        setVetDocsMeta(
          ev.newValue
            ? normalizeVetDocsFolderMeta(JSON.parse(ev.newValue))
            : createDefaultVetDocsFolderMeta()
        );
      } catch {
        setVetDocsMeta(createDefaultVetDocsFolderMeta());
      }
    };
    window.addEventListener('pedigree:vet-docs-meta-changed', onCustomMeta);
    window.addEventListener('storage', onStorageMeta);
    return () => {
      window.removeEventListener('pedigree:vet-docs-meta-changed', onCustomMeta);
      window.removeEventListener('storage', onStorageMeta);
    };
  }, []);

  const vetDocsReminder = evaluateVetDocsBackupReminder(vetDocsMeta);

  const openImportExportHub = useCallback(
    (section: ImportExportHubSection = 'all') => {
      setImportExportInitialSection(section);
      store.setRoute(ROUTES.importExport);
    },
    [store]
  );
  // The hub is a module like any other: when it is hidden its opener is withdrawn rather than left
  // as a door that bounces back to All Species. Every consumer already reads a missing opener as
  // "no door", so one undefined removes the banner buttons, the hub cards and the child screens'
  // links together.
  const openHubDoor = isAppRouteEnabled(ROUTES.importExport) ? openImportExportHub : undefined;
  // The calendar module owns both the .ICS hand-off and the online confirmation modal: one flag
  // removes the Settings subunit, the species-page task button and the modal together.
  const calendarModuleEnabled = isAppRouteEnabled('ics-calendar');

  const shortcutToastTimerRef = useRef<number | null>(null);
  const herdPickerModalRef = useAccessibleDialog({
    isOpen: showHerdSpeciesPicker,
    onClose: () => setShowHerdSpeciesPicker(false),
  });
  const shortcutsModalRef = useAccessibleDialog({
    isOpen: showShortcutsHelp,
    onClose: () => setShowShortcutsHelp(false),
  });

  // Register app-level modals at priority 10 (LIFO) before route back unwinding
  useEffect(() => {
    if (!showHerdSpeciesPicker) return;
    return activeBridge.registerBackHandler(() => {
      setShowHerdSpeciesPicker(false);
      return true;
    }, 10);
  }, [activeBridge, showHerdSpeciesPicker]);

  useEffect(() => {
    if (!showShortcutsHelp) return;
    return activeBridge.registerBackHandler(() => {
      setShowShortcutsHelp(false);
      return true;
    }, 10);
  }, [activeBridge, showShortcutsHelp]);

  useEffect(() => {
    if (!showHelpDocs) return;
    return activeBridge.registerBackHandler(() => {
      setShowHelpDocs(false);
      return true;
    }, 10);
  }, [activeBridge, showHelpDocs]);

  useEffect(() => {
    if (!store.pendingCalendarSync) return;
    return activeBridge.registerBackHandler(() => {
      store.cancelPendingCalendarSync();
      return true;
    }, 10);
  }, [activeBridge, store.pendingCalendarSync, store.cancelPendingCalendarSync]);

  // Fallback at priority 5 for child-screen [role="dialog"] modals using useAccessibleDialog
  useEffect(() => {
    if (!hasOpenModal) return;
    return activeBridge.registerBackHandler(() => {
      if (typeof document === 'undefined') return false;
      const openDialog = document.querySelector('[role="dialog"], [aria-modal="true"]');
      if (!openDialog) return false;
      // Dispatch once on document; bubbles: true propagates to window without firing twice.
      document.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
      );
      return true;
    }, 5);
  }, [activeBridge, hasOpenModal]);

  // Lightweight browser history entries per open modal so stacked dialogs unwind cleanly on Back
  const modalHistoryDepthRef = useRef(0);
  const pendingProgrammaticBackRef = useRef(0);
  const latestModalCloseRef = useRef({
    hasOpenModal,
    showHerdSpeciesPicker,
    showShortcutsHelp,
    pendingCalendarSync: Boolean(store.pendingCalendarSync),
    cancelPendingCalendarSync: store.cancelPendingCalendarSync,
  });
  latestModalCloseRef.current = {
    hasOpenModal,
    showHerdSpeciesPicker,
    showShortcutsHelp,
    pendingCalendarSync: Boolean(store.pendingCalendarSync),
    cancelPendingCalendarSync: store.cancelPendingCalendarSync,
  };

  useEffect(() => {
    if (typeof window === 'undefined' || activeBridge.getCapabilities().hasNativeBridge) return;
    const appModalCount =
      (showHerdSpeciesPicker ? 1 : 0) +
      (showShortcutsHelp ? 1 : 0) +
      (store.pendingCalendarSync ? 1 : 0);
    const effectiveModalDepth = Math.max(openDomModalCount, appModalCount);

    if (effectiveModalDepth > modalHistoryDepthRef.current) {
      while (modalHistoryDepthRef.current < effectiveModalDepth) {
        modalHistoryDepthRef.current += 1;
        try {
          window.history.pushState(
            { pedigreeModal: true, modalDepth: modalHistoryDepthRef.current },
            '',
            window.location.href
          );
        } catch {
          // Ignore history restriction
        }
      }
    } else if (effectiveModalDepth < modalHistoryDepthRef.current) {
      const delta = modalHistoryDepthRef.current - effectiveModalDepth;
      modalHistoryDepthRef.current = effectiveModalDepth;
      const currentState = window.history.state as { pedigreeModal?: boolean } | null;
      if (currentState && currentState.pedigreeModal) {
        pendingProgrammaticBackRef.current += 1;
        try {
          window.history.go(-delta);
        } catch {
          pendingProgrammaticBackRef.current = Math.max(
            0,
            pendingProgrammaticBackRef.current - 1
          );
        }
      }
    }
  }, [activeBridge, openDomModalCount, showHerdSpeciesPicker, showShortcutsHelp, store.pendingCalendarSync]);

  useEffect(() => {
    if (typeof window === 'undefined' || activeBridge.getCapabilities().hasNativeBridge) return;
    const onModalPopState = () => {
      if (pendingProgrammaticBackRef.current > 0) {
        pendingProgrammaticBackRef.current -= 1;
        return;
      }
      if (modalHistoryDepthRef.current <= 0) return;
      modalHistoryDepthRef.current -= 1;
      const current = latestModalCloseRef.current;
      if (current.showHerdSpeciesPicker) {
        setShowHerdSpeciesPicker(false);
        return;
      }
      if (current.showShortcutsHelp) {
        setShowShortcutsHelp(false);
        return;
      }
      if (current.pendingCalendarSync) {
        current.cancelPendingCalendarSync();
        return;
      }
      if (current.hasOpenModal && typeof document !== 'undefined') {
        document.dispatchEvent(
          new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
        );
      }
    };
    window.addEventListener('popstate', onModalPopState);
    return () => window.removeEventListener('popstate', onModalPopState);
  }, [activeBridge]);

  const bootStableMarkedRef = useRef(false);
  useEffect(() => {
    if (store.isLoading || bootStableMarkedRef.current) return;
    bootStableMarkedRef.current = true;
    if (typeof window !== 'undefined') {
      window.__PEDIGREE_MARK_BOOT_STABLE__?.();
    }
  }, [store.isLoading]);

  useEffect(() => {
    return subscribeOpenDialogCount((modalCount) => {
      setOpenDomModalCount((prev) => (prev === modalCount ? prev : modalCount));
    });
  }, []);

  const triggerShortcutToast = useCallback((key: string, label: string) => {
    if (shortcutToastTimerRef.current !== null) {
      window.clearTimeout(shortcutToastTimerRef.current);
    }
    setShortcutToast({ key, label });
    shortcutToastTimerRef.current = window.setTimeout(() => {
      setShortcutToast(null);
      shortcutToastTimerRef.current = null;
    }, 1800);
  }, []);

  useEffect(() => {
    return () => {
      if (shortcutToastTimerRef.current !== null) {
        window.clearTimeout(shortcutToastTimerRef.current);
      }
    };
  }, []);

  // A hidden module (or a `?route=` link from a build that still shipped it) must not linger in
  // the store. The guarded `route` below keeps the first render off the hidden screen; this effect
  // brings the stored route back in line with the registry afterwards.
  useEffect(() => {
    if (store.route !== ROUTES.home && !isAppRouteEnabled(store.route)) {
      store.setRoute(ROUTES.home);
    }
  }, [store.route, store.setRoute]);

  useEffect(() => {
    const onGlobalShortcut = (e: KeyboardEvent) => {
      if (store.isLoading || !store.snapshot || !store.activeSpeciesData) return;
      if (store.wipedRecoveryContext?.detected) return;
      if (e.isComposing || e.defaultPrevented || e.repeat || e.ctrlKey || e.metaKey || e.altKey) {
        return;
      }
      if (showHerdSpeciesPicker || showShortcutsHelp || store.pendingCalendarSync) return;
      if (typeof document !== 'undefined' && document.querySelector('[role="dialog"], [aria-modal="true"]')) {
        return;
      }

      const target = e.target as HTMLElement | null;
      if (target) {
        const tag = target.tagName;
        if (
          tag === 'INPUT' ||
          tag === 'TEXTAREA' ||
          tag === 'SELECT' ||
          target.isContentEditable ||
          Boolean(
            target.closest(
              '[role="combobox"], [role="listbox"], [role="menu"], [role="slider"], [role="application"]'
            )
          )
        ) {
          return;
        }
      }

      if (e.key === '?') {
        e.preventDefault();
        setShowShortcutsHelp(true);
        triggerShortcutToast('?', 'Keyboard Shortcuts');
        return;
      }

      const key = e.key.toLowerCase();
      const shortcutMap: Record<string, { route: WorkspaceRoute; label: string }> = {
        h: { route: ROUTES.home, label: 'All Species' },
        d: { route: ROUTES.dashboard, label: 'Dashboard' },
        r: { route: ROUTES.herd, label: 'Herd' },
        k: { route: ROUTES.bench, label: 'Bench' },
        b: { route: ROUTES.breeding, label: 'Breeding' },
        p: { route: ROUTES.pedigree, label: 'Pedigree' },
        f: { route: ROUTES.feed, label: 'Feed Ledger' },
        e: { route: ROUTES.economics, label: 'Economics & 4-H Ledger' },
        c: { route: ROUTES.crm, label: 'Client CRM & Waitlist' },
        j: { route: ROUTES.journal, label: 'Personal Journal' },
        g: { route: ROUTES.judge, label: "Judge's Notebook" },
        o: { route: ROUTES.reports, label: 'Reports' },
        i: { route: ROUTES.importExport, label: 'Import / Export Hub' },
        s: { route: ROUTES.settings, label: 'Settings' },
      };
      const entry = shortcutMap[key];
      if (!entry || !isAppRouteEnabled(entry.route)) return;

      e.preventDefault();
      if (entry.route === ROUTES.herd && store.route === ROUTES.home) {
        setShowHerdSpeciesPicker(true);
        triggerShortcutToast(key.toUpperCase(), 'Select Herd');
      } else {
        store.setRoute(entry.route);
        triggerShortcutToast(key.toUpperCase(), entry.label);
      }
    };

    window.addEventListener('keydown', onGlobalShortcut);
    return () => window.removeEventListener('keydown', onGlobalShortcut);
  }, [
    store.isLoading,
    store.snapshot,
    store.activeSpeciesData,
    store.route,
    store.setRoute,
    store.pendingCalendarSync,
    store.wipedRecoveryContext?.detected,
    showHerdSpeciesPicker,
    showShortcutsHelp,
    triggerShortcutToast,
  ]);

  if (store.isLoading) {
    return (
      <main className="min-h-screen bg-[var(--workspace-canvas)] text-[var(--workspace-ink)] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-6 space-y-3">
          <div className="h-5 w-44 rounded bg-[var(--workspace-subtle)]" />
          <div className="h-4 w-64 rounded bg-[var(--workspace-subtle)]" />
          <p className="text-xs text-[var(--workspace-muted)] pt-1">
            Opening local offline database...
          </p>
        </div>
      </main>
    );
  }

  if (!store.snapshot || !store.activeSpeciesData) {
    return (
      <main className="min-h-screen bg-[var(--workspace-canvas)] text-[var(--workspace-ink)] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-6 space-y-4">
          <h1 className="font-display text-lg font-semibold">
            Local Database Recovery Needed
          </h1>
          <p className="text-xs text-[var(--workspace-muted)]">
            {store.errorMessage ||
              'The local offline database did not finish loading. You can reconnect or purge stale browser caches safely.'}
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={reconnectDbLock.isSubmitting}
              aria-busy={reconnectDbLock.isSubmitting}
              onClick={() => void reconnectDbLock.runLocked(() => store.resetDatabaseConnection())}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold disabled:opacity-60"
            >
              {reconnectDbLock.isSubmitting ? 'Reconnecting...' : 'Reconnect Database'}
            </button>
            <button
              type="button"
              onClick={() => {
                markCleanSessionExit();
                window.location.reload();
              }}
              className="min-h-[40px] px-4 py-2 rounded-xl border border-[var(--workspace-border)] text-xs font-medium"
            >
              Reload App
            </button>
          </div>
        </div>
        <AsyncErrorToastHost
          onOpenDiagnostics={() => store.setRoute(ROUTES.development)}
          onOpenBackups={openHubDoor ? () => openHubDoor('backup') : undefined}
          isOnSettingsRoute={store.route === ROUTES.development}
          isOnBackupsRoute={store.route === ROUTES.importExport}
        />
      </main>
    );
  }

  const { snapshot, activeSpeciesName, activeSpeciesData, setRoute: setStoredRoute } = store;

  // Single visibility gate for the whole shell: a route whose module is hidden falls back to All
  // Species before any screen renders, so its lazy chunk is never requested and no navigation —
  // shortcut, deep link, header button or dashboard card — can land on it.
  const route: WorkspaceRoute = isAppRouteEnabled(store.route) ? store.route : ROUTES.home;
  const setRoute = (next: WorkspaceRoute) =>
    setStoredRoute(isAppRouteEnabled(next) ? next : ROUTES.home);
  // Modules with no route of their own are gated at their opener: `undefined` here removes every
  // launcher at once (species hub, animal page, Settings, reminder banner) and keeps the lazy modal
  // unmounted, so a screen never has to re-ask whether the library is available.
  const openHealthReference = isAppRouteEnabled('healthReference')
    ? (section?: 'all' | 'wikis' | 'pdfs') => setHealthReferenceSection(section || 'all')
    : undefined;
  const isActivePinned = isSameSpecies(
    snapshot.settings.pinnedLandingSpecies,
    activeSpeciesName
  );

  const handlePrimaryNavClick = (target: WorkspaceRoute) => {
    if (target === ROUTES.herd && route === ROUTES.home) {
      setShowHerdSpeciesPicker(true);
      return;
    }
    setRoute(target);
  };

  const navItems: Array<{ id: WorkspaceRoute; label: string; shortcut: string }> = [
    { id: ROUTES.home, label: 'All Species', shortcut: 'h' },
    { id: ROUTES.dashboard, label: 'Dashboard', shortcut: 'd' },
    { id: ROUTES.herd, label: 'Herd', shortcut: 'r' },
    { id: ROUTES.breeding, label: 'Breeding', shortcut: 'b' },
    { id: ROUTES.pedigree, label: 'Pedigree', shortcut: 'p' },
    { id: ROUTES.reports, label: 'Reports', shortcut: 'o' },
    { id: ROUTES.importExport, label: 'Import / Export', shortcut: 'i' },
  ].filter((item) => isAppRouteEnabled(item.id));

  const footerHints: Array<{ route: WorkspaceRoute; key: string; label: string }> = [
    { route: ROUTES.home, key: 'H', label: 'Home' },
    { route: ROUTES.dashboard, key: 'D', label: 'Dashboard' },
    { route: ROUTES.herd, key: 'R', label: 'Herd' },
    { route: ROUTES.bench, key: 'K', label: 'Bench' },
    { route: ROUTES.breeding, key: 'B', label: 'Breeding' },
    { route: ROUTES.pedigree, key: 'P', label: 'Pedigree' },
    { route: ROUTES.feed, key: 'F', label: 'Feed' },
    { route: ROUTES.crm, key: 'C', label: 'CRM' },
    { route: ROUTES.journal, key: 'J', label: 'Journal' },
    { route: ROUTES.judge, key: 'G', label: 'Judge' },
    { route: ROUTES.reports, key: 'O', label: 'Reports' },
    { route: ROUTES.importExport, key: 'I', label: 'Import/Export' },
    { route: ROUTES.settings, key: 'S', label: 'Settings' },
  ].filter((hint) => isAppRouteEnabled(hint.route));

  const shortcutHelpEntries: Array<{
    key: string;
    label: string;
    desc: string;
    route?: WorkspaceRoute;
  }> = [
    { key: 'H', label: 'All Species Home', desc: 'View workspace summary & species hub list', route: ROUTES.home },
    { key: 'D', label: 'Species Dashboard', desc: 'Open active species overview & tasks', route: ROUTES.dashboard },
    { key: 'R', label: 'Herd Registry', desc: 'Open Herd (or Select Livestock Herd from Home)', route: ROUTES.herd },
    { key: 'K', label: 'Bench', desc: 'Fast sequential cage-row entry for weights, BCS, trims & moves', route: ROUTES.bench },
    { key: 'B', label: 'Breeding Lab', desc: 'COI pairing check, Punnett predictions & births', route: ROUTES.breeding },
    { key: 'P', label: 'Pedigree Explorer', desc: 'Interactive 3–6 generation ancestry tree', route: ROUTES.pedigree },
    { key: 'F', label: 'Feed & Lot Ledger', desc: 'Feed purchases, tag OCR lot indexing & biosecurity purge', route: ROUTES.feed },
    { key: 'E', label: 'Economics & 4-H Ledger', desc: 'Expenses, receipts, P&L margins, meat/pelt yields, mileage tax & 4-H/FFA books', route: ROUTES.economics },
    { key: 'C', label: 'Client CRM & Waitlist', desc: 'Buyer contacts, ranked waitlist matching, deposits & sales agreements', route: ROUTES.crm },
    { key: 'J', label: 'Personal Journal', desc: 'Date-organized journal with rich notes, color tags, ratings & search', route: ROUTES.journal },
    { key: 'G', label: "The Judge's Notebook", desc: 'Optional show judge schedule, bids, contracts, club directory & travel expenses', route: ROUTES.judge },
    { key: 'O', label: 'Reports', desc: 'Reports, printable herd rosters & inventory summaries', route: ROUTES.reports },
    { key: 'I', label: 'Import / Export Hub', desc: 'System backups, native restores, sync & external exporters', route: ROUTES.importExport },
    { key: 'S', label: 'Settings', desc: 'Workspace preferences, calendar sync, appearance & diagnostics', route: ROUTES.settings },
    { key: '?', label: 'Shortcuts Help', desc: 'Open this quick keyboard reference' },
    { key: 'Tab / Esc', label: 'Dialog Controls', desc: 'Cycle controls inside modals or press Esc to close' },
  ];
  const visibleShortcutHelpEntries = shortcutHelpEntries.filter(
    (entry) => entry.route === undefined || isAppRouteEnabled(entry.route)
  );

  const showInstallReminder =
    !activeBridge.getCapabilities().hasNativeBridge &&
    !dismissedInstallBanner &&
    !isInstalled &&
    (canPromptInstall || isIos);

  return (
    <PlatformBridgeProvider bridge={activeBridge}>
    <div className="min-h-screen overflow-x-clip bg-[var(--workspace-canvas)] text-[var(--workspace-ink)] flex flex-col pb-16 md:pb-8">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:rounded-xl focus:bg-[var(--workspace-sage)] focus:text-[var(--workspace-on-sage)] focus:text-xs focus:font-semibold"
      >
        Skip to main content
      </a>

      {/* 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-30 h-14 w-full bg-[var(--workspace-surface)]/95 backdrop-blur-md border-b border-[var(--workspace-border)] px-3 sm:px-6 flex items-center justify-between gap-2 md:gap-3 lg:gap-6 overflow-x-clip">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => setRoute(ROUTES.home)}
          className="font-display text-base sm:text-lg font-semibold tracking-tight truncate min-w-0 text-left"
        >
          Pedigree
        </button>

        {/* Zone 2: Concise Single-Line Navigation Links */}
        <nav
          aria-label="Primary Navigation"
          className="hidden md:flex items-center md:gap-2.5 lg:gap-5 text-xs lg:text-sm font-medium shrink-0"
        >
          {navItems.map((item) => {
            const active = route === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handlePrimaryNavClick(item.id)}
                aria-current={active ? 'page' : undefined}
                aria-keyshortcuts={item.shortcut || undefined}
                title={item.shortcut ? `${item.label} (Shortcut: ${item.shortcut.toUpperCase()})` : item.label}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                  active
                    ? 'border-[var(--workspace-sage)] text-[var(--workspace-ink)] font-semibold'
                    : 'border-transparent text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Quick Reload, Offline Status, Light/Dark Toggle & Settings */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {!isOnline && (
            <button
              type="button"
              onClick={() => setRoute(ROUTES.development)}
              title={
                connectivity.reason === 'manual_offline'
                  ? 'Manual App Offline Mode enabled — click to manage in Development'
                  : connectivity.reason === 'captive_or_unreachable'
                  ? 'Network probe could not reach origin — click to probe in Development'
                  : 'Operating in offline workspace mode — click to inspect connectivity'
              }
              className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium text-[var(--workspace-sage)] px-2.5 py-1 rounded-lg bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)] hover:opacity-90"
            >
              <WifiOff className="w-3.5 h-3.5" aria-hidden="true" />
              {connectivity.reason === 'manual_offline'
                ? 'App Offline'
                : connectivity.reason === 'captive_or_unreachable'
                ? 'No Internet'
                : 'Offline Ready'}
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              markCleanSessionExit();
              window.location.reload();
            }}
            title="Reload app preview (stays in full screen)"
            aria-label="Reload app preview"
            className="min-h-[44px] min-w-[44px] sm:min-h-[38px] sm:min-w-[38px] rounded-xl border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] flex items-center justify-center transition-colors text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]"
          >
            <RefreshCw className="w-4 h-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() =>
              void store.updateSettings(
                { themeMode: snapshot.settings.themeMode === 'dark' ? 'light' : 'dark' },
                { silent: true }
              )
            }
            title={
              snapshot.settings.themeMode === 'dark'
                ? 'Switch to Warm Light mode'
                : 'Switch to Original Woodland Dark mode'
            }
            aria-label={
              snapshot.settings.themeMode === 'dark'
                ? 'Switch to Light mode'
                : 'Switch to Dark mode'
            }
            className="min-h-[44px] min-w-[44px] sm:min-h-[38px] sm:min-w-[38px] rounded-xl border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] flex items-center justify-center transition-colors"
          >
            {snapshot.settings.themeMode === 'dark' ? (
              <Sun className="w-4 h-4 text-[var(--workspace-terracotta)]" aria-hidden="true" />
            ) : (
              <Moon className="w-4 h-4 text-[var(--workspace-ink)]" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setShowHelpDocs(true)}
            title="Documentation & Species Guides"
            aria-label="Open documentation and species guides"
            className="min-h-[44px] min-w-[44px] sm:min-h-[38px] sm:min-w-[38px] rounded-xl border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] flex items-center justify-center transition-colors text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]"
          >
            <BookOpen className="w-4 h-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => setShowShortcutsHelp(true)}
            title="Keyboard shortcuts help (?)"
            aria-label="Keyboard shortcuts help"
            aria-keyshortcuts="?"
            className="hidden sm:inline-flex min-h-[36px] min-w-[36px] sm:min-h-[38px] sm:min-w-[38px] rounded-xl border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] items-center justify-center transition-colors text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]"
          >
            <HelpCircle className="w-4 h-4" aria-hidden="true" />
          </button>

          {isAppRouteEnabled(ROUTES.importExport) && (
          <button
            type="button"
            onClick={() =>
              route === ROUTES.importExport ? setRoute(ROUTES.dashboard) : openImportExportHub('all')
            }
            aria-current={route === ROUTES.importExport ? 'page' : undefined}
            title={
              route === ROUTES.importExport
                ? `Back to ${activeSpeciesName}`
                : 'Import / Export Hub (Shortcut: I)'
            }
            aria-label={
              route === ROUTES.importExport ? `Back to ${activeSpeciesName}` : 'Import / Export Hub'
            }
            className={`md:hidden min-h-[44px] min-w-[44px] px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-1.5 ${
              route === ROUTES.importExport
                ? 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)]'
                : 'border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)]'
            }`}
          >
            <ArrowLeftRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">Import / Export</span>
          </button>
          )}

          <button
            type="button"
            onClick={() => setRoute(route === ROUTES.settings ? ROUTES.dashboard : ROUTES.settings)}
            aria-current={route === ROUTES.settings ? 'page' : undefined}
            aria-keyshortcuts="s"
            title={
              route === ROUTES.settings
                ? `Back to ${activeSpeciesName}`
                : 'Settings (Shortcut: S)'
            }
            aria-label={
              route === ROUTES.settings ? `Back to ${activeSpeciesName}` : 'Settings'
            }
            className={`min-h-[44px] sm:min-h-[38px] px-2.5 sm:px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
              route === ROUTES.settings
                ? 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)]'
                : 'border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)]'
            }`}
          >
            <Settings className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="sm:hidden">{route === ROUTES.settings ? 'Back' : 'Settings'}</span>
            <span className="hidden sm:inline">
              {route === ROUTES.settings ? `Back to ${activeSpeciesName}` : 'Settings'}
            </span>
          </button>
        </div>
      </header>

      {/* Main Content Container */}
      <main
        id="main-content"
        tabIndex={-1}
        className="flex-1 w-full min-w-0 max-w-7xl mx-auto px-3 sm:px-6 pt-5 space-y-5 focus:outline-none"
      >
        {/* Offline Workspace Mode Banner on Mobile */}
        {!isOnline && (
          <div className="sm:hidden bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)] rounded-xl px-3.5 py-2 text-xs font-medium flex items-center justify-between gap-2">
            <span className="flex items-center gap-2 min-w-0">
              <WifiOff className="w-4 h-4 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
              <span className="truncate">
                {connectivity.reason === 'manual_offline'
                  ? 'Manual App Offline Mode — network actions held locally.'
                  : connectivity.reason === 'captive_or_unreachable'
                  ? 'Unreachable or captive Wi-Fi — saving locally.'
                  : 'Offline Workspace Mode — all records saved locally on device.'}
              </span>
            </span>
          </div>
        )}

        {/* Release Status / Upgrade Gate Block Warning */}
        {pwaUpdate.policy !== 'pinned' &&
          pwaUpdate.gateDecision &&
          !pwaUpdate.gateDecision.canProceedWithDirectSwSwap && (
            <div
              role="alert"
              className="bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-[var(--workspace-ink)] rounded-xl px-4 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2.5"
            >
              <div className="flex items-start gap-2 min-w-0 flex-1">
                <AlertTriangle
                  className="w-4 h-4 text-[var(--workspace-terracotta)] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div className="min-w-0 space-y-0.5">
                  <div className="font-semibold">{pwaUpdate.gateDecision.headline}</div>
                  <div className="text-[11px] text-[var(--workspace-muted)]">
                    {pwaUpdate.gateDecision.detail}
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 max-w-full">
                {pwaUpdate.gateDecision.status === 'requires_verified_backup' && (
                  <button
                    type="button"
                    onClick={() => void store.createAndVerifyPreUpgradeBackup()}
                    className="min-h-[34px] max-w-full px-3 py-1 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-[11px] font-semibold"
                  >
                    Verify &amp; Download Safety Backup
                  </button>
                )}
                {route !== ROUTES.settings && (
                  <button
                    type="button"
                    onClick={() => setRoute(ROUTES.settings)}
                    className="min-h-[34px] max-w-full px-3 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[11px] font-semibold"
                  >
                    Manage Updates in Settings
                  </button>
                )}
              </div>
            </div>
          )}

        {/* Manual Service Worker Update Gate with Policy Governor & Open-Dialog Protection */}
        {pwaUpdate.policy !== 'pinned' &&
          pwaUpdate.updateAvailable &&
          !pwaUpdate.dismissed &&
          (pwaUpdate.policy === 'notify' ? (
            <div
              role="status"
              aria-live="polite"
              className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-[var(--workspace-ink)] rounded-xl px-4 py-2 text-xs flex flex-wrap items-center justify-between gap-2"
            >
              <span className="flex items-center gap-2 text-[var(--workspace-muted)]">
                <RefreshCw className="w-3.5 h-3.5 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
                <span>
                  <strong className="text-[var(--workspace-ink)]">App Update Available</strong> (passive notify mode).
                </span>
              </span>
              <div className="flex flex-wrap items-center gap-2 max-w-full">
                {route !== ROUTES.settings && (
                  <button
                    type="button"
                    onClick={() => setRoute(ROUTES.settings)}
                    className="min-h-[30px] max-w-full px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-[11px] font-semibold hover:bg-[var(--workspace-subtle)]"
                  >
                    Review in Settings
                  </button>
                )}
                <button
                  type="button"
                  onClick={dismissPwaUpdate}
                  className="min-h-[30px] px-2 text-[11px] underline"
                >
                  Dismiss
                </button>
              </div>
            </div>
          ) : (
            <div
              role="status"
              aria-live="polite"
              className="bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)] text-[var(--workspace-ink)] rounded-xl px-4 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2.5"
            >
              <div className="flex items-start gap-2 min-w-0 flex-1">
                <RefreshCw className="w-4 h-4 text-[var(--workspace-sage)] shrink-0 mt-0.5" aria-hidden="true" />
                <div className="min-w-0 space-y-0.5">
                  <div className="font-semibold">App Update Ready Offline</div>
                  <div className="text-[11px] text-[var(--workspace-muted)]">
                    {hasOpenModal
                      ? 'Update deferred while a dialog or editor is open. Save and close your open window before applying so unsaved edits are protected.'
                      : 'A newer cached version of The Free Pedigree Project is ready. Apply now to reload cleanly across open tabs.'}
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 max-w-full">
                <button
                  type="button"
                  disabled={hasOpenModal || pwaUpdate.applying}
                  onClick={() => void applyPwaUpdate()}
                  title={
                    hasOpenModal
                      ? 'Close the active editor dialog first to protect unsaved changes'
                      : 'Activate waiting update and reload cleanly'
                  }
                  className="min-h-[44px] sm:min-h-[32px] max-w-full px-3 py-1 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-[11px] font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {pwaUpdate.applying
                    ? 'Applying Update...'
                    : hasOpenModal
                    ? 'Finish Editing First'
                    : 'Apply Update & Reload'}
                </button>
                <button
                  type="button"
                  onClick={dismissPwaUpdate}
                  className="min-h-[44px] sm:min-h-[32px] px-2 text-[11px] underline"
                >
                  Later
                </button>
              </div>
            </div>
          ))}

        {/* Home Screen Install & Storage Eviction Defense Prompt */}
        {showInstallReminder && (
          <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-xl px-4 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2">
            <span className="text-[var(--workspace-muted)]">
              {isIos ? (
                <>
                  <strong className="text-[var(--workspace-ink)]">Protect Local Herd Data:</strong> Tap{' '}
                  <strong>Share</strong> &rarr; <strong>Add to Home Screen</strong> on iOS Safari so
                  your offline workspace database stays immune to 7-day tab cleanup.
                </>
              ) : (
                <>
                  <strong className="text-[var(--workspace-ink)]">Install Offline Workspace PWA:</strong>{' '}
                  Add The Free Pedigree Project to your Home Screen / Desktop for airplane-mode access and
                  elevated storage lock.
                </>
              )}
            </span>
            <div className="flex flex-wrap items-center gap-2 max-w-full">
              {canPromptInstall && (
                <button
                  type="button"
                  onClick={() => void promptInstall()}
                  className="min-h-[44px] sm:min-h-[32px] max-w-full px-3 py-1 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-[11px] font-semibold"
                >
                  Install App
                </button>
              )}
              <button
                type="button"
                onClick={() => setDismissedInstallBanner(true)}
                className="min-h-[44px] sm:min-h-[32px] px-2 text-[11px] text-[var(--workspace-muted)] underline"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* Idle Export Canary Warning Banner (IMP-018) */}
        {store.exportCanaryWarning && (
          <div
            role="alert"
            className="bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-[var(--workspace-ink)] rounded-xl px-4 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2.5"
          >
            <div className="flex items-start gap-2 min-w-0 flex-1">
              <AlertTriangle
                className="w-4 h-4 text-[var(--workspace-terracotta)] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="min-w-0 space-y-0.5">
                <div className="font-semibold">Backup Canary Integrity Warning</div>
                <div className="text-[11px] text-[var(--workspace-muted)] break-words">
                  {store.exportCanaryWarning}
                </div>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 max-w-full">
              {openHubDoor && route !== ROUTES.importExport && (
                <button
                  type="button"
                  onClick={() => openImportExportHub('backup')}
                  className="min-h-[44px] sm:min-h-[32px] max-w-full px-3 py-1 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-[11px] font-semibold"
                >
                  Open Backups
                </button>
              )}
              <button
                type="button"
                onClick={store.dismissExportCanaryWarning}
                className="min-h-[44px] sm:min-h-[32px] px-2 text-[11px] underline"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* Persistent 403 / 507 Cloud Quota Circuit Breaker Banner (IMP-060) */}
        {store.cloudSyncState.circuitBreaker.tripped &&
          !store.cloudSyncState.circuitBreaker.warningDismissedAtIso && (
          <div
            role="alert"
            className="bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-[var(--workspace-ink)] rounded-xl px-4 py-3 text-xs flex flex-wrap items-center justify-between gap-3"
          >
            <div className="flex items-start gap-2 min-w-0 flex-1">
              <ShieldAlert
                className="w-4 h-4 text-[var(--workspace-terracotta)] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="min-w-0 space-y-0.5">
                <div className="font-semibold">
                  Optional Cloud Sync Paused (HTTP{' '}
                  {store.cloudSyncState.circuitBreaker.statusCode ?? '403/507'} Quota)
                </div>
                <div className="text-[11px] text-[var(--workspace-muted)] break-words">
                  {store.cloudSyncState.circuitBreaker.reason ||
                    'Cloud app-folder storage or rate quota ceiling was reached.'}{' '}
                  Local IndexedDB saves continue uninterrupted.
                  {store.cloudSyncState.circuitBreaker.lastPrunedCount > 0
                    ? ` Pruned ${store.cloudSyncState.circuitBreaker.lastPrunedCount} old rolling backup(s).`
                    : ''}
                </div>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 max-w-full">
              {openHubDoor && route !== ROUTES.importExport && (
                <button
                  type="button"
                  onClick={() => openImportExportHub('sync')}
                  className="min-h-[44px] sm:min-h-[32px] max-w-full px-3 py-1 rounded-lg bg-[var(--workspace-terracotta)] text-white text-[11px] font-semibold"
                >
                  Review Cloud Sync
                </button>
              )}
              <button
                type="button"
                onClick={store.dismissCloudCircuitBreakerWarning}
                className="min-h-[44px] sm:min-h-[32px] px-2 text-[11px] underline"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* Proactive Unbacked-Edits Reminder Banner (IMP-001) */}
        {store.backupStatus &&
          store.backupStatus.showDismissibleBanner &&
          openHubDoor &&
          route !== ROUTES.importExport && (
          <div
            role="status"
            className="w-full bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-[var(--workspace-ink)] rounded-xl px-4 py-3 text-xs flex flex-col md:flex-row md:items-center md:justify-between gap-3"
          >
            <div className="w-full md:w-auto md:min-w-0 md:flex-1 space-y-1">
              <div className="font-semibold leading-snug">{store.backupStatus.headline}</div>
              <div className="text-[11px] leading-relaxed text-[var(--workspace-muted)]">
                {store.backupStatus.detail}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 w-full md:w-auto md:shrink-0">
              {store.opfsSupported && (
                <button
                  type="button"
                  disabled={vaultBannerLock.isSubmitting}
                  aria-busy={vaultBannerLock.isSubmitting}
                  onClick={() =>
                    void vaultBannerLock.runLocked(() =>
                      store.saveManualOpfsVaultBackup('Banner 1-click save')
                    )
                  }
                  className="min-h-[44px] sm:min-h-[32px] px-3 py-1 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-[11px] font-semibold whitespace-nowrap disabled:opacity-60"
                >
                  {vaultBannerLock.isSubmitting ? 'Saving...' : 'Save to Vault'}
                </button>
              )}
              <button
                type="button"
                onClick={() => openImportExportHub('backup')}
                className={`min-h-[44px] sm:min-h-[32px] px-3 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap ${
                  store.opfsSupported
                    ? 'border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)]'
                    : 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)]'
                }`}
              >
                Open Backups
              </button>
              <button
                type="button"
                onClick={() => void store.snoozeBackupReminder(24)}
                className="min-h-[44px] sm:min-h-[32px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[11px] font-medium hover:bg-[var(--workspace-subtle)] whitespace-nowrap"
              >
                Snooze 24h
              </button>
            </div>
          </div>
        )}

        {/* Periodic External Veterinary PDF Folder Backup Reminder Banner */}
        {isAppRouteEnabled('healthReference') && vetDocsReminder.showBanner && (
          <div
            role="status"
            className="w-full bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-[var(--workspace-ink)] rounded-xl px-4 py-3 text-xs flex flex-col md:flex-row md:items-center md:justify-between gap-3"
          >
            <div className="w-full md:w-auto md:min-w-0 md:flex-1 space-y-1">
              <div className="font-semibold leading-snug">{vetDocsReminder.headline}</div>
              <div className="text-[11px] leading-relaxed text-[var(--workspace-muted)]">
                {vetDocsReminder.detail}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 w-full md:w-auto md:shrink-0">
              <button
                type="button"
                onClick={() => {
                  void import('./storage/vetDocsFolder').then((mod) => {
                    mod.markVetDocsBackedUpNow();
                  });
                }}
                className="min-h-[44px] sm:min-h-[32px] px-3 py-1 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-[11px] font-semibold whitespace-nowrap"
              >
                Mark Backed Up Today
              </button>
              <button
                type="button"
                onClick={() => setHealthReferenceSection('pdfs')}
                className="min-h-[44px] sm:min-h-[32px] px-3 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-[11px] font-semibold whitespace-nowrap"
              >
                Open Vet PDF Folder
              </button>
              <button
                type="button"
                onClick={() => {
                  void import('./storage/vetDocsFolder').then((mod) => {
                    mod.snoozeVetDocsBackupReminder(7);
                  });
                }}
                className="min-h-[44px] sm:min-h-[32px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[11px] font-medium hover:bg-[var(--workspace-subtle)] whitespace-nowrap"
              >
                Snooze 7d
              </button>
            </div>
          </div>
        )}

        {/* Clock Skew / Drift Nudge Banner (IMP-023) */}
        {connectivity.clockDriftWarning && !dismissedClockDriftBanner && (
          <div
            role="status"
            className="bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-[var(--workspace-ink)] rounded-xl px-4 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2.5"
          >
            <div className="flex items-start gap-2 min-w-0 flex-1">
              <Clock
                className="w-4 h-4 text-[var(--workspace-terracotta)] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="min-w-0 space-y-0.5">
                <div className="font-semibold">
                  Device Clock Appears Off ({formatClockSkewHuman(connectivity.clockSkewMs)})
                </div>
                <div className="text-[11px] text-[var(--workspace-muted)]">
                  Multi-worker sync timestamps are automatically compensated so your edits stay in
                  order, though checking your device&apos;s Date &amp; Time settings keeps due-date
                  alerts accurate.
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setDismissedClockDriftBanner(true)}
              className="min-h-[44px] sm:min-h-[32px] px-2.5 text-[11px] underline whitespace-nowrap shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Polite WebAssembly-Unavailable / Older Browser Compatibility Notice */}
        {!dismissedCompatBanner &&
          (deviceCapability.browserCompatibility.wasmFallbackActive ||
            /json fallback/i.test(store.engineName) ||
            deviceCapability.browserCompatibility.isOutdatedBrowser) && (
            <div
              role="status"
              className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-[var(--workspace-ink)] rounded-xl px-4 py-3 text-xs flex flex-wrap items-center justify-between gap-3"
            >
              <div className="flex items-start gap-2 min-w-0 flex-1">
                <AlertTriangle
                  className="w-4 h-4 text-[var(--workspace-terracotta)] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div className="space-y-0.5 min-w-0">
                  <div className="font-semibold">
                    {deviceCapability.browserCompatibility.wasmFallbackActive ||
                    /json fallback/i.test(store.engineName)
                      ? 'Compatibility Storage Mode Active (IndexedDB JSON)'
                      : 'Older Browser Compatibility Mode Active'}
                  </div>
                  <div className="text-[11px] text-[var(--workspace-muted)]">
                    {deviceCapability.browserCompatibility.wasmFallbackActive ||
                    /json fallback/i.test(store.engineName)
                      ? 'WebAssembly is unavailable or blocked in this browser, so your workspace data saves safely in IndexedDB JSON mode instead of SQLite. Use Timestamped Backup (.JSON) for full exports.'
                      : 'You are on an older browser version. Core herd and pedigree tracking remain ready; if large .ZIP exports struggle, use Timestamped Backup (.JSON) instead.'}
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 max-w-full">
                {openHubDoor && route !== ROUTES.importExport && (
                  <button
                    type="button"
                    onClick={() => openImportExportHub('backup')}
                    className="min-h-[44px] sm:min-h-[32px] max-w-full px-3 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-[11px] font-semibold hover:bg-[var(--workspace-subtle)]"
                  >
                    Open Backups &amp; Compatibility
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setDismissedCompatBanner(true)}
                  className="min-h-[44px] sm:min-h-[32px] px-2 text-[11px] underline"
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}

        {/* Actionable Error / Quota / Persistence Failure Recovery Banner */}
        {store.errorMessage && (
          <div
            role="alert"
            className="bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-[var(--workspace-ink)] rounded-xl px-4 py-3 text-xs font-medium flex flex-wrap items-center justify-between gap-3"
          >
            <div className="flex items-start gap-2 min-w-0 flex-1">
              <AlertTriangle
                className="w-4 h-4 text-[var(--workspace-terracotta)] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span className="break-words">{store.errorMessage}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2 max-w-full">
              {openHubDoor && route !== ROUTES.importExport && (
                <button
                  type="button"
                  onClick={() => openImportExportHub('backup')}
                  className="min-h-[44px] sm:min-h-[30px] max-w-full px-2.5 py-1 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-[11px] font-semibold"
                >
                  Open Recovery &amp; Backups
                </button>
              )}
              <button
                type="button"
                onClick={store.clearErrorMessage}
                className="underline text-[11px] shrink-0"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* Transient Workspace Action Feedback Banner */}
        {store.statusMessage && (
          <div
            role="status"
            className="bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)] text-[var(--workspace-ink)] rounded-xl px-4 py-2.5 text-xs font-medium flex flex-wrap items-center justify-between gap-3"
          >
            <span className="min-w-0 flex-1 break-words">{store.statusMessage}</span>
            <button
              type="button"
              onClick={store.clearStatusMessage}
              className="underline text-[11px] shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Post-Import Conflict Alert Banner (Non-Blocking Import With Locate Action) */}
        {store.importConflictAlert && (
          <div
            role="alert"
            className="bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-[var(--workspace-ink)] rounded-xl px-4 py-3 text-xs flex flex-wrap items-center justify-between gap-3"
          >
            <div className="flex items-start gap-2 min-w-0 flex-1">
              <AlertTriangle
                className="w-4 h-4 text-[var(--workspace-terracotta)] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="space-y-0.5 min-w-0">
                <div className="font-semibold">
                  Import Conflict Alert ({store.importConflictAlert.conflictedCount} flagged record
                  {store.importConflictAlert.conflictedCount === 1 ? '' : 's'})
                </div>
                <div className="text-[11px] text-[var(--workspace-muted)] break-words">
                  {store.importConflictAlert.message}
                </div>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 max-w-full">
              <button
                type="button"
                onClick={() => {
                  const targetSpecies =
                    store.importConflictAlert?.speciesNames[0] || activeSpeciesName;
                  store.locateConflictsInHerd(targetSpecies);
                  store.dismissImportConflictAlert();
                }}
                className="min-h-[32px] max-w-full px-3 py-1 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-[11px] font-semibold"
              >
                Locate Conflicted Animals
              </button>
              <button
                type="button"
                onClick={store.dismissImportConflictAlert}
                className="min-h-[32px] px-2 text-[11px] underline"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* Contextual Species Switcher Bar inside any Species Workspace */}
        {route !== ROUTES.home &&
          route !== ROUTES.settings &&
          route !== ROUTES.importExport &&
          route !== ROUTES.development &&
          route !== ROUTES.prompts &&
          route !== ROUTES.suggestions && (
          <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <label
                htmlFor="active-species-switcher"
                className="text-xs text-[var(--workspace-muted)]"
              >
                Species:
              </label>
              <select
                id="active-species-switcher"
                value={activeSpeciesName}
                onChange={(e) => store.selectSpeciesWorkspace(e.target.value, route)}
                className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs font-semibold"
              >
                {snapshot.speciesProfiles.map((sp) => (
                  <option key={sp.id} value={sp.name}>
                    {sp.name}
                  </option>
                ))}
              </select>

              <span className="text-xs text-[var(--workspace-muted)] hidden md:inline">
                {activeSpeciesData.speciesProfile.maleLabel} /{' '}
                {activeSpeciesData.speciesProfile.femaleLabel} /{' '}
                {activeSpeciesData.speciesProfile.offspringLabel} ·{' '}
                {activeSpeciesData.speciesProfile.gestationDays}d gestation
              </span>
            </div>

            <button
              type="button"
              onClick={() => setRoute(ROUTES.home)}
              className="text-xs text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)] underline whitespace-nowrap"
            >
              Switch Species Home
            </button>
          </div>
        )}

        {/* Active Screen Viewport */}
        {route === ROUTES.home && (
          <Suspense fallback={<RouteLoadingFallback label={ROUTE_LABELS.home} />}>
          <HomeSpeciesScreen
            snapshot={snapshot}
            onOpenSpecies={store.selectSpeciesWorkspace}
            onMoveSpeciesCard={(id, dir) => {
              void store.moveSpeciesCard(id, dir);
            }}
            onReorderSpeciesCards={(ids) => {
              void store.reorderSpeciesCards(ids);
            }}
            onSaveWorkspaceName={(name) => {
              void store.updateSettings(
                { workspaceName: name, workspaceNameOnboarded: true },
                { silent: false }
              );
            }}
            onHideSummaryGrid={() => {
              void store.updateSettings(
                { showHomeSummaryGrid: false },
                { silent: true }
              );
            }}
            onIgnoreTaskAlerts={(taskIds) => {
              void store.ignoreTaskAlertsPermanently(taskIds);
            }}
            onClearTaskAlertGroup={(speciesName, taskIds) => {
              void store.clearTaskAlertGroup(speciesName, taskIds);
            }}
            onDismissMemoAlert={(speciesName, signature) => {
              void store.dismissSpeciesMemoAlert(speciesName, signature);
            }}
            dismissedWithdrawalSpecies={dismissedWithdrawalSpecies}
            onDismissWithdrawalAlert={(speciesName) => {
              const key = speciesName.trim().toLowerCase();
              if (!key) return;
              setDismissedWithdrawalSpecies((prev) => (prev.includes(key) ? prev : [...prev, key]));
            }}
            onOpenWithdrawalHerd={(speciesName) => {
              store.selectSpeciesWorkspace(speciesName, ROUTES.herd);
              setRequestedHerdWithdrawalNonce((n) => n + 1);
            }}
            onToggleTaskCompleted={(task) => {
              void store.toggleTaskCompleted(task);
            }}
            onExportTasksToCalendar={
              calendarModuleEnabled
                ? (tasks, hint) => {
                    store.exportTasksToCalendar(tasks, hint);
                  }
                : undefined
            }
            onNavigateToAddSpecies={() => {
              store.setOpenAddSpeciesInSettings(true);
              setRoute(ROUTES.settings);
            }}
            deviceCapability={deviceCapability}
            onApplyLowMemorySettings={(patch) => {
              void store.updateSettings(patch);
            }}
            onOpenSettings={() => setRoute(ROUTES.settings)}
            onOpenImportExportHub={openHubDoor}
          />
          </Suspense>
        )}

        {route !== ROUTES.home && (
          <RouteErrorBoundary
            routeKey={`${route}:${activeSpeciesName}`}
            routeLabel={ROUTE_LABELS[route]}
            onNavigateHome={() => setRoute(ROUTES.home)}
          >
            <Suspense fallback={<RouteLoadingFallback label={ROUTE_LABELS[route]} />}>
              {route === ROUTES.dashboard && (
                <SpeciesDashboardScreen
                  snapshot={snapshot}
                  activeData={activeSpeciesData}
                  settings={snapshot.settings}
                  isPinned={isActivePinned}
            existingSpeciesNames={snapshot.speciesProfiles.map((sp) => sp.name)}
            onNavigate={setRoute}
            onOpenAnimal={(animalId) => {
              store.setSelectedAnimalId(animalId);
              setRoute(ROUTES.herd);
            }}
            onToggleTask={store.toggleTaskCompleted}
            onCompleteBreedingTask={store.completeBreedingTaskWithOutcome}
            onRecalculatePostBirthTasks={store.recalculateBreedingPostBirthTasks}
            onSaveTask={store.saveTask}
            onDeleteTask={store.deleteTask}
            onSaveCage={store.saveCage}
            onDeleteCage={store.deleteCage}
            onAssignAnimalToCage={store.assignAnimalToCage}
            onSaveShow={store.saveShow}
            onDeleteShow={store.deleteShow}
            onSeedSpeciesSample={store.seedSpeciesSampleData}
            onTogglePinSpecies={(speciesName) => {
              void store.togglePinSpeciesLanding(speciesName);
            }}
            onSaveSpecies={(profile) => store.saveSpeciesProfile(profile)}
            onDeleteSpecies={(profile) => {
              void store.deleteSpeciesProfile(profile);
            }}
            onDeleteSpeciesTestingData={(speciesName) => {
              void store.deleteSpeciesTestingData(speciesName);
            }}
            onDeleteSpeciesNonTestingData={(speciesName) => {
              void store.deleteSpeciesNonTestingData(speciesName);
            }}
            onDeleteAllSpeciesRecords={(speciesName) => {
              void store.deleteAllSpeciesRecords(speciesName);
            }}
            onDownloadTimestampedSpeciesBackup={store.exportTimestampedSpeciesBackup}
            onMigrateAnimalsSpecies={async (ids, targetSpecies, options) => {
              await store.migrateAnimalsSpecies(ids, targetSpecies, options);
            }}
            onMoveHubBlock={(blockId, dir) => {
              void store.moveSpeciesHubBlock(activeSpeciesName, blockId, dir);
            }}
            onReorderHubBlocks={(orderedIds) => {
              void store.reorderSpeciesHubBlocks(activeSpeciesName, orderedIds);
            }}
            onExportTaskToCalendar={
              calendarModuleEnabled
                ? (task) => {
                    store.exportTasksToCalendar(
                      [task],
                      formatSystemTaskTitle(task, snapshot.settings.calendarSync, snapshot)
                    );
                  }
                : undefined
            }
            onCopyTaskAppLink={(task) => {
              void store.copyTaskAppLink(task);
            }}
            highlightedTaskId={store.highlightedTaskId}
            onClearHighlightedTask={() => store.setHighlightedTaskId(null)}
            highlightedCageId={store.highlightedCageId}
            onClearHighlightedCage={() => store.setHighlightedCageId(null)}
            onHideSummaryGrid={() => {
              void store.updateSettings(
                { showHomeSummaryGrid: false },
                { silent: true }
              );
            }}
            onLocateConflicts={() => store.locateConflictsInHerd(activeSpeciesName)}
            onOpenSettings={() => setRoute(ROUTES.settings)}
            onOpenImportExportHub={openHubDoor}
            onHydrateSnapshotForExport={store.hydrateSnapshotForExport}
            deviceId={store.deviceId}
            syncOperations={store.syncOperations}
            backupSyncStatus={store.backupSyncStatus}
            onRescheduleTask={store.rescheduleTask}
            onApplySmartEscalations={store.applySmartTaskEscalations}
            onReconcileOutboxOps={store.reconcileP2pOutboxOps}
            onBuildLocalDeltaJson={store.buildLocalDeltaJsonPayload}
            onOpenHealthReference={openHealthReference}
          />
        )}

        {route === ROUTES.herd && (
          <HerdScreen
            snapshot={snapshot}
            activeData={activeSpeciesData}
            allAnimals={snapshot.animals}
            speciesProfiles={snapshot.speciesProfiles}
            settings={snapshot.settings}
            selectedAnimalId={store.selectedAnimalId}
            onSelectAnimal={store.setSelectedAnimalId}
            onOpenPedigreeForAnimal={(id) => {
              store.setPedigreeAnimalId(id);
              setRoute(ROUTES.pedigree);
            }}
            onSaveAnimal={(draft, pendingPhotos) =>
              store.saveAnimal(draft, undefined, pendingPhotos)
            }
            onAddAnimalPhotos={store.addOptimizedAnimalPhotos}
            onSetPrimaryAnimalPhoto={store.setPrimaryAnimalPhoto}
            onUpdateAnimalPhotoCaption={store.updateAnimalPhotoCaption}
            onDeleteAnimalPhoto={store.deleteAnimalPhoto}
            onDeleteAnimal={(animal) => {
              void store.deleteAnimal(animal);
            }}
            onArchiveAnimals={(ids, archived) => store.archiveAnimals(ids, archived)}
            onDeleteAnimalsBatch={(ids) => {
              void store.deleteAnimalsBatch(ids);
            }}
            onMigrateAnimalsSpecies={async (ids, targetSpecies, options) => {
              await store.migrateAnimalsSpecies(ids, targetSpecies, options);
            }}
            onToggleIncludePhotoOnPedigree={(include) => {
              void store.updateSettings({ includePhotoOnPedigree: include }, { silent: true });
            }}
            onAddCareLog={(draft) => store.addCareLog(draft)}
            onDeleteCareLog={(id) => {
              void store.deleteCareLog(id);
            }}
            onIgnoreConflicts={(animalId, kinds) => {
              void store.ignoreAnimalConflicts(animalId, kinds);
            }}
            onRestoreConflictAlert={(animalId, kinds) => {
              void store.restoreAnimalConflictAlert(animalId, kinds);
            }}
            requestedConflictFocusNonce={store.requestedHerdConflictNonce}
            requestedWithdrawalFocusNonce={requestedHerdWithdrawalNonce}
            onConsumeWithdrawalFocus={() => setRequestedHerdWithdrawalNonce(0)}
            onLoadFullPhoto={store.loadAnimalPhotoDataUrl}
            onLoadFullPhotosBatch={store.loadAnimalPhotoDataUrlsBatch}
            onOffloadAnimalsToOpfsArchive={store.offloadAnimalsToOpfsArchive}
            onRestoreArchivedHerdBundle={store.restoreArchivedHerdBundle}
            onDownloadArchivedHerdBundle={store.downloadArchivedHerdBundle}
            onDeleteArchivedHerdBundle={store.deleteArchivedHerdBundle}
            onOpenBench={() => setRoute(ROUTES.bench)}
            onCompareGrowthForAnimals={store.openGrowthCompareForAnimals}
            onUpdateSettings={(patch, options) => {
              void store.updateSettings(patch, options);
            }}
            onSaveWoolHarvest={store.saveWoolHarvest}
            onDeleteWoolHarvest={store.deleteWoolHarvest}
            onOpenHealthReference={openHealthReference}
            isConstrainedDevice={deviceCapability.assessment.shouldApplyLowMemoryHandling}
          />
        )}

        {route === ROUTES.bench && (
          <BenchScreen
            activeData={activeSpeciesData}
            settings={snapshot.settings}
            onCommitEntry={store.commitBenchEntry}
            onOpenAnimal={(animalId) => {
              store.setSelectedAnimalId(animalId);
              setRoute(ROUTES.herd);
            }}
            onBackToHub={() => setRoute(ROUTES.dashboard)}
          />
        )}

        {route === ROUTES.breeding && (
          <BreedingScreen
            activeData={activeSpeciesData}
            settings={snapshot.settings}
            onLogBreeding={(params) => store.logBreedingWithCascade(params)}
            onUpdateOutcome={(existing, patch) => store.updateBreedingOutcome(existing, patch)}
            onRecalculatePostBirthTasks={(breedingId) =>
              store.recalculateBreedingPostBirthTasks(breedingId)
            }
            onDeleteBreeding={(id) => {
              void store.deleteBreeding(id);
            }}
            preselectedGrowthAnimalIds={store.preselectedGrowthAnimalIds}
            onConsumePreselectedGrowthAnimalIds={() => store.setPreselectedGrowthAnimalIds(null)}
            onSaveTargetWeightCurve={store.updateSpeciesTargetWeightCurve}
            onUpdateSettings={(patch, options) => {
              void store.updateSettings(patch, options);
            }}
          />
        )}

        {route === ROUTES.pedigree && (
          <PedigreeScreen
            activeData={activeSpeciesData}
            allAnimals={snapshot.animals}
            speciesProfiles={snapshot.speciesProfiles}
            settings={snapshot.settings}
            selectedSubjectId={store.pedigreeAnimalId}
            generations={store.pedigreeGenerations}
            onSelectSubject={store.setPedigreeAnimalId}
            onChangeGenerations={store.setPedigreeGenerations}
            onOpenAnimalInHerd={(id) => {
              store.setSelectedAnimalId(id);
              setRoute(ROUTES.herd);
            }}
            onToggleIncludePhotoOnPedigree={(include) => {
              void store.updateSettings({ includePhotoOnPedigree: include }, { silent: true });
            }}
            onSaveAnimal={(draft, linkTarget, pendingPhotos) =>
              store.saveAnimal(draft, linkTarget, pendingPhotos)
            }
            onIgnoreConflicts={(animalId, kinds) => {
              void store.ignoreAnimalConflicts(animalId, kinds);
            }}
            onRestoreConflictAlert={(animalId, kinds) => {
              void store.restoreAnimalConflictAlert(animalId, kinds);
            }}
            onLoadFullPhoto={store.loadAnimalPhotoDataUrl}
            onLoadFullPhotosBatch={store.loadAnimalPhotoDataUrlsBatch}
            onLoadPedigreeNeighborhood={store.loadPedigreeNeighborhood}
            onCheckPedigreeBranchesHaveAncestors={store.checkPedigreeBranchesHaveAncestors}
            onUpdateBreederLogo={(dataUrl) => {
              void store.updateSettings({ breederLogoDataUrl: dataUrl }, { silent: true });
            }}
          />
        )}

        {route === ROUTES.feed && (
          <FeedLedgerScreen
            snapshot={snapshot}
            activeData={activeSpeciesData}
            settings={snapshot.settings}
            onBackToHub={() => setRoute(ROUTES.dashboard)}
            onOpenAnimal={(animalId) => {
              store.setSelectedAnimalId(animalId);
              setRoute(ROUTES.herd);
            }}
            onSaveFeedBatch={store.saveFeedBatch}
            onDeleteFeedBatch={store.deleteFeedBatch}
            onLogFeedAllocation={store.logFeedAllocation}
            onDeleteFeedAllocation={store.deleteFeedAllocation}
            onRunBiosecurityPurge={store.runFeedTagBiosecurityAutoPurge}
            onUpdateSettings={(patch, options) => {
              void store.updateSettings(patch, options);
            }}
            onLoadFullTagPhoto={store.loadFeedBatchTagPhotoDataUrl}
          />
        )}

        {route === ROUTES.economics && (
          <EconomicsLedgerScreen
            activeData={activeSpeciesData}
            settings={snapshot.settings}
            onBackToHub={() => setRoute(ROUTES.dashboard)}
            onOpenAnimal={(animalId) => {
              store.setSelectedAnimalId(animalId);
              setRoute(ROUTES.herd);
            }}
            onSaveLedgerEntry={store.saveLedgerEntry}
            onDeleteLedgerEntry={store.deleteLedgerEntry}
            onSaveProcessingLog={store.saveProcessingLog}
            onDeleteProcessingLog={store.deleteProcessingLog}
            onSaveYouthProjectBook={store.saveYouthProjectBook}
            onDeleteYouthProjectBook={store.deleteYouthProjectBook}
            onSaveMileageLog={store.saveMileageLog}
            onDeleteMileageLog={store.deleteMileageLog}
            onLoadFullReceiptPhoto={store.loadLedgerEntryReceiptPhotoDataUrl}
          />
        )}

        {route === ROUTES.crm && (
          <ClientCrmScreen
            activeData={activeSpeciesData}
            settings={snapshot.settings}
            onBackToHub={() => setRoute(ROUTES.dashboard)}
            onOpenAnimal={(animalId) => {
              store.setSelectedAnimalId(animalId);
              setRoute(ROUTES.herd);
            }}
            onOpenReports={() => setRoute(ROUTES.reports)}
            onSaveClient={store.saveClientContact}
            onDeleteClient={store.deleteClientContact}
            onSaveWaitlistEntry={store.saveWaitlistEntry}
            onDeleteWaitlistEntry={store.deleteWaitlistEntry}
            onSaveReservation={store.saveAnimalReservation}
            onDeleteReservation={store.deleteAnimalReservation}
            onCompleteReservationSale={store.completeReservationSale}
            onCreateReminderTask={store.createCrmReminderTask}
          />
        )}

        {route === ROUTES.reports && (
          <ReportsScreen
            snapshot={snapshot}
            activeSpeciesName={activeSpeciesName}
            speciesProfiles={snapshot.speciesProfiles}
            onSelectSpecies={(name) => store.selectSpeciesWorkspace(name, ROUTES.reports)}
            onOpenAnimal={(animalId) => {
              store.setSelectedAnimalId(animalId);
              setRoute(ROUTES.herd);
            }}
          />
        )}

        {route === ROUTES.memo && (
          <SpeciesMemoScreen
            speciesProfile={activeSpeciesData.speciesProfile}
            onSaveMemo={store.saveSpeciesMemo}
            onBackToHub={() => setRoute(ROUTES.dashboard)}
            onOpenJournal={() => setRoute(ROUTES.journal)}
          />
        )}

        {route === ROUTES.journal && (
          <JournalScreen
            activeData={activeSpeciesData}
            settings={snapshot.settings}
            onBackToHub={() => setRoute(ROUTES.dashboard)}
            onOpenMemo={() => setRoute(ROUTES.memo)}
            onOpenAnimal={(animalId) => {
              store.setSelectedAnimalId(animalId);
              setRoute(ROUTES.herd);
            }}
            onSaveJournalEntry={store.saveJournalEntry}
            onDeleteJournalEntry={store.deleteJournalEntry}
          />
        )}

        {route === ROUTES.judge && (
          <JudgeNotebookScreen
            activeData={activeSpeciesData}
            settings={snapshot.settings}
            onBackToHub={() => setRoute(ROUTES.dashboard)}
            onUpdateSettings={(patch, options) => {
              void store.updateSettings(patch, options);
            }}
            onOpenEconomics={() => setRoute(ROUTES.economics)}
            onSaveJudgeClub={store.saveJudgeClub}
            onDeleteJudgeClub={store.deleteJudgeClub}
            onSaveJudgeAssignment={store.saveJudgeAssignment}
            onDeleteJudgeAssignment={store.deleteJudgeAssignment}
            onSaveJudgeExpense={store.saveJudgeExpense}
            onDeleteJudgeExpense={store.deleteJudgeExpense}
          />
        )}

        {route === ROUTES.importExport && (
          <SyncConflictSliceProvider
            syncConflicts={store.syncConflicts}
            resolveSyncConflict={store.resolveSyncConflict}
            dismissSyncConflict={store.dismissSyncConflict}
          >
          <VaultSliceProvider
            opfsSupported={store.opfsSupported}
            opfsVaultBackups={store.opfsVaultBackups}
            rollingBackups={store.rollingBackups}
            archivedHerdBundles={store.archivedHerdBundles}
            onSaveManualOpfsVaultBackup={store.saveManualOpfsVaultBackup}
            onCreateVerifiedPreUpgradeBackup={store.createAndVerifyPreUpgradeBackup}
            onRestoreOpfsVaultBackup={store.restoreOpfsVaultBackup}
            onDeleteOpfsVaultBackup={store.deleteOpfsVaultBackupByKey}
            onRestoreRollingBackup={store.restoreRollingBackupByKey}
          >
          <SyncStateSliceProvider
            backupStatus={store.backupStatus}
            syncOperations={store.syncOperations}
            backupSyncStatus={store.backupSyncStatus}
            pruneSyncWarning={store.pruneSyncWarning}
            storageStatus={store.storageStatus}
            cloudSyncState={store.cloudSyncState}
            cloudSyncBusy={store.cloudSyncBusy}
            onConnectBackupSync={store.connectBackupSyncFolder}
            onReauthorizeBackupSync={store.reauthorizeBackupSyncFolder}
            onDisconnectBackupSync={store.disconnectBackupSyncFolder}
            onSyncVaultToSyncNow={store.syncVaultBackupsToSyncNow}
            onDismissPruneWarning={store.dismissPruneSyncWarning}
            onUpdateCloudSyncSettings={store.updateCloudSyncSettings}
            onConnectCloudSyncToken={store.connectCloudSyncAccessToken}
            onDisconnectCloudSync={store.disconnectCloudSync}
            onStartCloudSyncPkce={store.startCloudSyncPkce}
            onRunManualCloudSyncNow={store.runManualCloudSyncNow}
            onResetAndRetryCloudSync={store.resetAndRetryCloudSync}
            onDismissCloudCircuitBreakerWarning={store.dismissCloudCircuitBreakerWarning}
          >
          <ImportExportHubScreen
            snapshot={snapshot}
            engineName={store.engineName}
            activeSpeciesName={activeSpeciesName}
            deviceId={store.deviceId}
            initialSection={importExportInitialSection}
            onConsumedInitialSection={() => setImportExportInitialSection('all')}
            onOpenSettings={() => setRoute(ROUTES.settings)}
            onOpenReports={() => setRoute(ROUTES.reports)}
            recordBackupExport={store.recordBackupExport}
            onUpdateSettings={(patch, options) => {
              void store.updateSettings(patch, options);
            }}
            onApplyPlatformImport={store.applyPlatformImportPreview}
            onImportJson={store.importJsonBackup}
            onImportBackupArchive={store.importBackupArchiveBytes}
            onImportDeltaOperations={store.importDeltaOperations}
            onBuildLocalDeltaJson={store.buildLocalDeltaJsonPayload}
            onExportSqliteBytes={store.exportSqliteBytes}
            onInspectSqliteRestoreBytes={store.inspectSqliteRestoreBytes}
            onImportSqliteBytes={store.importSqliteBytes}
            deviceCapability={deviceCapability}
            onHydrateSnapshotForExport={store.hydrateSnapshotForExport}
            onDownloadOpfsVaultBackup={store.downloadOpfsVaultBackupByKey}
            onDeleteRollingBackup={store.deleteRollingIdbBackupByKey}
            onRestoreArchivedHerdBundle={store.restoreArchivedHerdBundle}
            onDownloadArchivedHerdBundle={store.downloadArchivedHerdBundle}
            onDeleteArchivedHerdBundle={store.deleteArchivedHerdBundle}
          />
          </SyncStateSliceProvider>
          </VaultSliceProvider>
          </SyncConflictSliceProvider>
        )}

        {route === ROUTES.settings && (
          <SettingsAndSyncScreen
            snapshot={snapshot}
            activeSpeciesName={activeSpeciesName}
            storageStatus={store.storageStatus}
            backupStatus={store.backupStatus}
            openAddSpeciesOnMount={store.openAddSpeciesInSettings}
            onConsumedOpenAddSpecies={() => store.setOpenAddSpeciesInSettings(false)}
            recordBackupExport={store.recordBackupExport}
            onUpdateSettings={(patch, options) => {
              void store.updateSettings(patch, options);
            }}
            onSaveSpecies={(profile) => store.saveSpeciesProfile(profile)}
            onDeleteSpecies={(profile) => {
              void store.deleteSpeciesProfile(profile);
            }}
            onDownloadTimestampedSpeciesBackup={store.exportTimestampedSpeciesBackup}
            onExportTasksToCalendar={
              calendarModuleEnabled ? store.exportTasksToCalendar : undefined
            }
            googleAuthConnected={store.googleAuthConnected}
            googleUserEmail={store.googleUserEmail}
            googleCalendars={store.googleCalendars}
            googleSyncBusy={store.googleSyncBusy}
            onConnectGoogleCalendar={store.connectGoogleCalendar}
            onDisconnectGoogleCalendar={store.disconnectGoogleCalendar}
            onRefreshGoogleCalendars={store.refreshGoogleCalendars}
            deviceCapability={deviceCapability}
            onHydrateSnapshotForExport={store.hydrateSnapshotForExport}
            opfsSupported={store.opfsSupported}
            opfsVaultBackups={store.opfsVaultBackups}
            rollingBackups={store.rollingBackups}
            onOpenImportExportHub={openHubDoor}
            onOpenDevelopment={() => setRoute(ROUTES.development)}
            onOpenPromptsDirectory={() => {
              setReturnRouteFromPrompts(ROUTES.settings);
              setRoute(ROUTES.prompts);
            }}
            onOpenHealthReference={openHealthReference}
            onOpenHelpDocs={() => setShowHelpDocs(true)}
            cloudSyncState={store.cloudSyncState}
            cloudSyncBusy={store.cloudSyncBusy}
            onResetAndRetryCloudSync={store.resetAndRetryCloudSync}
          />
        )}

        {route === ROUTES.development && (
          <DevelopmentErrorBoundary
            onExitToSettings={() => setRoute(ROUTES.settings)}
            onExitToHome={() => setRoute(ROUTES.home)}
          >
            <DevelopmentScreen
              snapshot={snapshot}
              engineName={store.engineName}
              storageStatus={store.storageStatus}
              opfsSupported={store.opfsSupported}
              opfsVaultBackups={store.opfsVaultBackups}
              deviceCapability={deviceCapability}
              deviceId={store.deviceId}
              rollingBackups={store.rollingBackups}
              syncOperations={store.syncOperations}
              syncConflicts={store.syncConflicts}
              backupSyncStatus={store.backupSyncStatus}
              cloudSyncState={store.cloudSyncState}
              onSyncVaultToSyncFolderNow={store.syncVaultBackupsToSyncNow}
              onBackToSettings={() => setRoute(ROUTES.settings)}
              onOpenImportExportHub={openHubDoor}
              onOpenPromptsDirectory={() => {
                setReturnRouteFromPrompts(ROUTES.development);
                setRoute(ROUTES.prompts);
              }}
              onOpenSuggestionsBacklog={() => setRoute(ROUTES.suggestions)}
              onRefreshStorageStatus={store.refreshStorageStatus}
              onRequestPersistentStorage={store.triggerPersistentStorageRequest}
              onPurgeOpfsTmp={store.purgeOpfsTempWorkspace}
              onClearLocalSyncAndReminderState={store.clearLocalSyncAndBackupReminderState}
              recordBackupExport={store.recordBackupExport}
              onAnalyzePhotoFootprint={store.analyzePhotoStorageFootprint}
              onPruneOrphanPhotos={store.pruneOrphanAnimalPhotos}
              onReoptimizeOversizedPhotos={store.reoptimizeOversizedAnimalPhotos}
              onPruneFullResPhotoPayloads={store.pruneFullResPhotoPayloadsKeepingThumbnails}
              onScanDatabaseHealth={store.scanDatabaseHealth}
              onRepairDatabaseHealth={store.runHealthCheckAndRepair}
              onResetDatabaseConnection={store.resetDatabaseConnection}
              onPurgeCorruptedCaches={store.purgeCorruptedCachesAndRecover}
              onLocateConflicts={() => store.locateConflictsInHerd(activeSpeciesName)}
              onHydrateSnapshotForExport={store.hydrateSnapshotForExport}
              onSaveManualOpfsVaultBackup={store.saveManualOpfsVaultBackup}
              onCreateVerifiedPreUpgradeBackup={store.createAndVerifyPreUpgradeBackup}
              onSeedAllSpecies={() => {
                void store.seedAllPredefinedSpecies();
              }}
              onClearAllRecords={() => {
                void store.clearAllRecordsKeepSpecies();
              }}
              onRestoreFactoryDefaults={() => {
                void store.restoreFactoryDefaults();
              }}
            />
          </DevelopmentErrorBoundary>
        )}
        {route === ROUTES.prompts && (
          <DevelopmentErrorBoundary
            onExitToSettings={() => setRoute(ROUTES.settings)}
            onExitToHome={() => setRoute(ROUTES.home)}
          >
            <PromptsDirectoryScreen onBackToDevelopment={() => setRoute(returnRouteFromPrompts)} />
          </DevelopmentErrorBoundary>
        )}
        {route === ROUTES.suggestions && (
          <DevelopmentErrorBoundary
            onExitToSettings={() => setRoute(ROUTES.settings)}
            onExitToHome={() => setRoute(ROUTES.home)}
          >
            <SuggestionsBacklogScreen onBackToDevelopment={() => setRoute(ROUTES.development)} />
          </DevelopmentErrorBoundary>
        )}
            </Suspense>
          </RouteErrorBoundary>
        )}

        {/* Quiet Desktop Keyboard Shortcuts Hint Footer */}
        {route !== ROUTES.settings &&
          route !== ROUTES.importExport &&
          route !== ROUTES.development &&
          route !== ROUTES.prompts &&
          route !== ROUTES.suggestions && (
          <footer className="hidden md:flex items-center justify-between gap-4 pt-3 pb-1 border-t border-[var(--workspace-border)]/60 text-[11px] text-[var(--workspace-muted)]">
            <span>
              Shortcuts:{' '}
              {footerHints.map((hint, index) => (
                <span key={hint.key}>
                  <kbd className="font-mono font-semibold text-[var(--workspace-ink)]">
                    {hint.key}
                  </kbd>{' '}
                  {hint.label}
                  {index < footerHints.length - 1 ? ' · ' : ''}
                </span>
              ))}
            </span>
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setShowHelpDocs(true)}
                className="inline-flex items-center gap-1 hover:text-[var(--workspace-ink)] underline underline-offset-2"
              >
                <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                Docs &amp; Species Guides
              </button>
              <button
                type="button"
                onClick={() => setShowShortcutsHelp(true)}
                className="inline-flex items-center gap-1 hover:text-[var(--workspace-ink)] underline underline-offset-2"
              >
                <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
                Shortcuts (?)
              </button>
            </div>
          </footer>
        )}
      </main>

      {/* Online Google Calendar Confirmation + Automatic Offline .ICS Fallback */}
      {calendarModuleEnabled && store.pendingCalendarSync && (
        <RouteErrorBoundary
          routeKey="calendar-sync-confirm"
          routeLabel="Calendar Sync"
          onNavigateHome={() => store.cancelPendingCalendarSync()}
        >
          <Suspense
            fallback={
              <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
                <div className="w-full max-w-md">
                  <RouteLoadingFallback label="Calendar Sync" />
                </div>
              </div>
            }
          >
            <CalendarSyncConfirmModal
              pending={store.pendingCalendarSync}
              config={normalizeCalendarSyncSettings(snapshot.settings.calendarSync)}
              workspaceName={snapshot.settings.workspaceName}
              context={{
                animals: snapshot.animals,
                breedings: snapshot.breedings,
                speciesProfiles: snapshot.speciesProfiles,
                appBaseUrl:
                  typeof window !== 'undefined'
                    ? `${window.location.origin}${window.location.pathname}`
                    : '',
              }}
              isSignedIn={store.googleAuthConnected}
              userEmail={store.googleUserEmail}
              isBusy={store.googleSyncBusy}
              isOnline={isOnline}
              onSignIn={store.connectGoogleCalendar}
              onConfirmGoogleSync={store.confirmGoogleCalendarSync}
              onFallbackOfflineIcs={store.fallbackPendingCalendarSyncToIcs}
              onCancel={store.cancelPendingCalendarSync}
            />
          </Suspense>
        </RouteErrorBoundary>
      )}

      {/* Blocking Wiped-Browser-Storage Recovery Gate (IMP-018) */}
      {store.wipedRecoveryContext?.detected && (
        <RouteErrorBoundary
          routeKey="wiped-storage-recovery"
          routeLabel="Storage Recovery"
          onNavigateHome={() => setRoute(ROUTES.home)}
        >
          <Suspense
            fallback={
              <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
                <div className="w-full max-w-md">
                  <RouteLoadingFallback label="Storage Recovery" />
                </div>
              </div>
            }
          >
            <WipedStorageRecoveryModal
              context={store.wipedRecoveryContext}
              archivedHerdBundles={store.archivedHerdBundles}
              rollingBackups={store.rollingBackups}
              onRestoreLatestOpfs={store.restoreLatestOpfsOnWipedRecovery}
              onRestoreRollingBackup={store.restoreRollingBackupByKey}
              onRestoreArchivedBundle={(archiveKey) =>
                store.restoreArchivedHerdBundle(archiveKey)
              }
              onImportJsonReplace={(jsonText) => store.importJsonBackup(jsonText, 'replace')}
              onImportArchiveReplace={(bytes, fileName) =>
                store.importBackupArchiveBytes(bytes, fileName, 'replace')
              }
              onImportSqlite={store.importSqliteBytes}
              onStartFresh={store.startFreshAfterWipedRecovery}
            />
          </Suspense>
        </RouteErrorBoundary>
      )}

      {/* Lazy-Loaded Curated Health Reference Wikis & Local Veterinary PDF Folder Modal */}
      {openHealthReference && healthReferenceSection !== null && (
        <RouteErrorBoundary
          routeKey={`health-reference:${activeSpeciesName}`}
          routeLabel="Health Reference Library"
          onNavigateHome={() => setHealthReferenceSection(null)}
        >
          <Suspense
            fallback={
              <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
                <div className="w-full max-w-md">
                  <RouteLoadingFallback label="Health Reference Library" />
                </div>
              </div>
            }
          >
            <HealthReferenceModal
              speciesName={activeSpeciesName}
              initialSection={healthReferenceSection}
              onClose={() => setHealthReferenceSection(null)}
            />
          </Suspense>
        </RouteErrorBoundary>
      )}

      {/* Lazy-Loaded In-App Documentation & Per-Species Guide Modal */}
      {showHelpDocs && (
        <RouteErrorBoundary
          routeKey={`help-docs:${activeSpeciesName}`}
          routeLabel="Documentation & Species Guides"
          onNavigateHome={() => setShowHelpDocs(false)}
        >
          <Suspense
            fallback={
              <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
                <div className="w-full max-w-md">
                  <RouteLoadingFallback label="Documentation & Species Guides" />
                </div>
              </div>
            }
          >
            <HelpDocumentationModal
              speciesProfiles={snapshot.speciesProfiles}
              activeSpeciesName={activeSpeciesName}
              onClose={() => setShowHelpDocs(false)}
            />
          </Suspense>
        </RouteErrorBoundary>
      )}

      {/* Select Livestock Species Before Entering Herd from Home */}
      {showHerdSpeciesPicker && (
        <div
          ref={herdPickerModalRef}
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          aria-labelledby="herd-species-picker-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowHerdSpeciesPicker(false);
          }}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl w-full max-w-lg p-6 space-y-4 focus:outline-none">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="herd-species-picker-title" className="font-display text-xl font-semibold">
                  Select Livestock Herd
                </h2>
                <p className="text-xs text-[var(--workspace-muted)] mt-0.5">
                  Each species keeps its own separate herd, pedigree tree, and records.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowHerdSpeciesPicker(false)}
                aria-label="Close species picker"
                className="min-h-[38px] min-w-[38px] rounded-lg hover:bg-[var(--workspace-subtle)] flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[60vh] overflow-y-auto">
              {snapshot.speciesProfiles.map((sp) => (
                <button
                  key={sp.id}
                  type="button"
                  onClick={() => {
                    setShowHerdSpeciesPicker(false);
                    store.selectSpeciesWorkspace(sp.name, ROUTES.herd);
                  }}
                  className="min-h-[48px] px-4 py-3 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] hover:border-[var(--workspace-sage)] hover:bg-[var(--workspace-subtle)] text-left flex items-center justify-between gap-2 transition-colors"
                >
                  <div>
                    <div className="text-sm font-semibold">{sp.name}</div>
                    <div className="text-[11px] text-[var(--workspace-muted)]">
                      {sp.maleLabel}s &amp; {sp.femaleLabel}s
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[var(--workspace-sage)] shrink-0" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Keyboard Shortcuts Quick-Reference Modal */}
      {showShortcutsHelp && (
        <div
          ref={shortcutsModalRef}
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          aria-labelledby="keyboard-shortcuts-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowShortcutsHelp(false);
          }}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl w-full max-w-md p-6 space-y-4 focus:outline-none">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="keyboard-shortcuts-title" className="font-display text-xl font-semibold">
                  Keyboard Shortcuts &amp; Navigation
                </h2>
                <p className="text-xs text-[var(--workspace-muted)] mt-0.5">
                  Single-key navigation works anywhere outside text inputs or open modals.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowShortcutsHelp(false)}
                aria-label="Close keyboard shortcuts help"
                className="min-h-[38px] min-w-[38px] rounded-lg hover:bg-[var(--workspace-subtle)] flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setShowShortcutsHelp(false);
                setShowHelpDocs(true);
              }}
              className="w-full min-h-[38px] px-3 py-2 rounded-xl border border-[var(--workspace-sage)]/55 bg-[var(--workspace-sage-tint)] hover:opacity-90 text-xs font-semibold text-[var(--workspace-ink)] inline-flex items-center justify-between gap-2"
            >
              <span className="inline-flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[var(--workspace-sage)]" aria-hidden="true" />
                Open Full Documentation &amp; Species Guides
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
            </button>

            <div className="divide-y divide-[var(--workspace-border)] border border-[var(--workspace-border)] rounded-xl text-xs bg-[var(--workspace-canvas)]">
              {visibleShortcutHelpEntries.map((item) => (
                <div
                  key={item.key}
                  className="px-3.5 py-2.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-[var(--workspace-ink)]">{item.label}</div>
                    <div className="text-[11px] text-[var(--workspace-muted)]">{item.desc}</div>
                  </div>
                  <kbd className="px-2 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] font-mono text-[11px] font-semibold text-[var(--workspace-ink)] shrink-0">
                    {item.key}
                  </kbd>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Brief Floating Toast for Keyboard Shortcut Navigation */}
      {shortcutToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-16 md:bottom-5 right-4 z-40 pointer-events-none bg-[var(--workspace-surface)] border border-[var(--workspace-sage)] text-[var(--workspace-ink)] shadow-lg rounded-xl px-3.5 py-2 text-xs font-medium flex items-center gap-2"
        >
          <kbd className="px-1.5 py-0.5 rounded bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)]/40 font-mono text-[11px] font-semibold text-[var(--workspace-sage)]">
            {shortcutToast.key}
          </kbd>
          <span>
            {shortcutToast.label === 'Select Herd' || shortcutToast.label === 'Keyboard Shortcuts'
              ? `Opened ${shortcutToast.label}`
              : `Navigated to ${shortcutToast.label}`}
          </span>
        </div>
      )}

      <AsyncErrorToastHost
        onOpenDiagnostics={() => setRoute(ROUTES.development)}
        onOpenBackups={openHubDoor ? () => openHubDoor('backup') : undefined}
        isOnSettingsRoute={route === ROUTES.development}
        isOnBackupsRoute={route === ROUTES.importExport}
      />

      {/* Mobile Pocket-First Bottom Navigation Bar (< 768px) */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 h-14 bg-[var(--workspace-surface)]/95 backdrop-blur-md border-t border-[var(--workspace-border)] grid grid-cols-6 items-center"
      >
        {(
          [
            [ROUTES.home, 'Species', Home],
            [ROUTES.dashboard, 'Workspace', CalendarCheck],
            [ROUTES.herd, 'Herd', ListFilter],
            [ROUTES.breeding, 'Breeding', Sparkles],
            [ROUTES.pedigree, 'Pedigree', GitFork],
            [ROUTES.reports, 'Reports', FileBarChart2],
          ] as const
        )
          .filter(([id]) => isAppRouteEnabled(id))
          .map(([id, label, Icon]) => {
          const active = route === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => handlePrimaryNavClick(id)}
              aria-current={active ? 'page' : undefined}
              className={`h-full min-w-0 flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors ${
                active ? 'text-[var(--workspace-ink)] font-semibold' : 'text-[var(--workspace-muted)]'
              }`}
            >
              <span
                className={`px-2 py-0.5 rounded-full transition-colors ${
                  active
                    ? 'bg-[var(--workspace-accent-fill)] text-[var(--workspace-accent-on-fill)]'
                    : ''
                }`}
              >
                <Icon className="w-4 h-4" aria-hidden="true" />
              </span>
              <span className="truncate max-w-full px-0.5">{label}</span>
            </button>
          );
        })}
      </nav>
    </div>
    </PlatformBridgeProvider>
  );
}
