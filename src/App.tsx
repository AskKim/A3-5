/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Project Name: The Free Pedigree Project
 * App Name: The Free Pedigree Project
 * Package Name: Pedigree
 *
 * Root Cross-Platform PWA Shell.
 * Screen ownership lives in `src/components/routes/` (one module per route); this file mounts
 * `ROUTE_VIEWS[route]` and never names a screen itself.
 * Connects the offline-first local IndexedDB / SQLite store (`useWorkspaceStore`) to:
 * - Multi-Species Workspace Home (`home`)
 * - Species Selector for Herd navigation from Home (`showHerdSpeciesPicker`)
 * - Strictly Species-Isolated Workspace Dashboard (`dashboard`) + Species Hub Settings
 * - Strictly Species-Isolated Herd Multi-Select & Dedicated Animal Pages (`herd`)
 * - Strictly Species-Isolated Breeding, COI & Master Task List Lab (`breeding`)
 * - Strictly Species-Isolated 3/4/5/6-Gen Pinch-Zoom Pedigree Explorer (`pedigree`)
 * - Workspace Preferences, PWA Storage Defense, Zero-Cloud Sync & Importers (`settings`)
 */

import {
  AlertTriangle,
  BookOpen,
  Clock,
  ArrowLeftRight,
  HelpCircle,
  Menu,
  RefreshCw,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  StickyNote,
  WifiOff,
} from "lucide-react";
import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { isAppRouteEnabled } from "@app/ModuleHider";
import { getDefaultPedigreeBridge } from "@app/pedigreeAppWiring";
import { PlatformBridgeProvider } from "@app/PlatformBridgeContext";
import type { IPlatformBridge } from "@engine/bridge/index";
import { AsyncErrorToastHost } from "./components/AsyncErrorToastHost";
import { DevBuildBanner } from "./components/DevBuildBanner";
import { PrimaryNav } from "./components/PrimaryNav";
import { MobileBottomNav } from "./components/MobileBottomNav";
import { PwaInstallBanner } from "./components/PwaInstallBanner";
import { RouteHeading } from "./components/RouteHeading";
import { EmptyWorkspaceNotice } from "./components/EmptyWorkspaceNotice";
import { ActiveSpeciesSwitcher } from "./components/ActiveSpeciesSwitcher";
import { routeHrefFor, staticFileHrefFor } from "./domain/routePaths";
import {
  createDefaultVetDocsFolderMeta,
  evaluateVetDocsBackupReminder,
  normalizeVetDocsFolderMeta,
  VetDocsFolderMeta,
} from "./domain/healthReference";
import { isSameSpecies } from "./domain/models";
import { useWorkspaceStore, WorkspaceRoute } from "./hooks/useWorkspaceStore";
import { useKeyboardInset } from "./hooks/useKeyboardInset";
import type { StorageAdapter } from "./storage/storageAdapter";
import { useDeviceCapability } from "./storage/deviceCapabilityDetector";
import { usePwaUpdateStatus } from "./storage/pwaUpdateManager";
import {
  CLOCK_WRONG_WARNING_THRESHOLD_MS,
  formatClockSkewHuman,
  shouldShowInstallReminder,
  useConnectivityStatus,
  usePWAInstall,
} from "./storage/storageProtection";
import { markCleanSessionExit } from "./storage/crashLogger";
import { isDatabaseWritePending, subscribeDatabaseWriteState } from "./storage/databaseChange";
import { getSafeLocalStorage } from "./storage/storageProbes";
import { RouteErrorBoundary, RouteLoadingFallback } from "./utils/lazyRoute";
import { GettingStartedView } from "./components/routes/home";
import { evaluateSetupState } from "./domain/onboarding";
import { shouldShowFirstRunWizard } from "./hooks/workspaceStore/workspaceRoutes";
import {} from "./components/ShellModals";
import { ROUTE_LABELS, ROUTE_VIEWS, ROUTES } from "./components/routes";
import type { RouteRenderContext } from "./components/routes/types";
import {
  subscribeOpenDialogCount,
  useAccessibleDialog,
} from "./utils/useAccessibleDialog";
import { useAsyncSubmitLock } from "./utils/useAsyncSubmitLock";

import type { ImportExportHubSection } from "./components/ImportExportHubScreen";
import {
  AppShellModals,
  type AppShellModalDeps,
} from "./components/ShellModals";

const APP_TERRACOTTA_BANNER =
  "bg-(--workspace-terracotta-tint) border border-(--workspace-terracotta) text-(--workspace-ink) rounded-xl px-4 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2.5";
const APP_TERRACOTTA_ICON =
  "w-4 h-4 text-(--workspace-terracotta) shrink-0 mt-0.5";
const APP_ALERT_ACTIONS =
  "flex flex-wrap items-center gap-2 max-w-full";
const APP_ALERT_BODY =
  "flex items-start gap-2 min-w-0 flex-1";
const APP_TERRACOTTA_STACK_BANNER =
  "w-full bg-(--workspace-terracotta-tint) border border-(--workspace-terracotta) text-(--workspace-ink) rounded-xl px-4 py-3 text-xs flex flex-col md:flex-row md:items-center md:justify-between gap-3";
const APP_ALERT_BUTTON =
  "min-h-11 px-2.5 py-1 rounded-lg border border-(--workspace-border) bg-(--workspace-surface) text-[11px] font-medium hover:bg-(--workspace-subtle) whitespace-nowrap";
const APP_TERRACOTTA_ROW_BANNER =
  "bg-(--workspace-terracotta-tint) border border-(--workspace-terracotta) text-(--workspace-ink) rounded-xl px-4 py-3 text-xs flex flex-wrap items-center justify-between gap-3";
const APP_LINK_BUTTON =
  "min-h-11 px-2 text-[11px] underline";
const APP_FOOTER_LINK =
  "inline-flex items-center gap-1 min-h-11 hover:text-(--workspace-ink) underline underline-offset-2";
const APP_MUTED_NOTE =
  "text-[11px] text-(--workspace-muted) break-words";
const APP_ALERT_TEXT_BLOCK =
  "min-w-0 space-y-0.5";
const APP_SMALL_MUTED = "text-[11px] text-(--workspace-muted)";
const APP_CENTER_SHELL = "min-h-dvh bg-(--workspace-canvas) text-(--workspace-ink) flex items-center justify-center p-6";
const APP_FLEX_ACTION_ROW = "flex flex-wrap items-center gap-2 w-full md:w-auto md:shrink-0";

export interface AppProps {
  bridge?: IPlatformBridge;
  storageAdapter?: StorageAdapter;
}

export default function App({ bridge, storageAdapter }: AppProps = {}) {
  const activeBridge = useMemo<IPlatformBridge>(
    () => bridge ?? getDefaultPedigreeBridge(),
    [bridge],
  );
  const store = useWorkspaceStore({ storageAdapter, bridge: activeBridge });
  const deviceCapability = useDeviceCapability();
  const connectivity = useConnectivityStatus();
  const isOnline = connectivity.isEffectivelyOnline;
  const manualOffline = connectivity.reason === "manual_offline";
  const unreachable = connectivity.reason === "captive_or_unreachable";
  const { canPromptInstall, isInstalled, isIos, promptInstall } =
    usePWAInstall();
  const {
    state: pwaUpdate,
    applyUpdate: applyPwaUpdate,
    dismissUpdate: dismissPwaUpdate,
    checkNow: checkPwaUpdate,
  } = usePwaUpdateStatus();

  const [showHerdSpeciesPicker, setShowHerdSpeciesPicker] = useState(false);
  const [showShortcutsHelp, setShowShortcutsHelp] = useState(false);
  const [showTopMenu, setShowTopMenu] = useState(false);
  const [firstRunRecoveryOpen, setFirstRunRecoveryOpen] = useState(false);
  // Publishes the on-screen keyboard's covered height as `--kb-inset`; the sheet utilities in
  // `src/index.css` subtract it, because Safari ignores `interactive-widget=resizes-content`.
  useKeyboardInset();
  useEffect(() => {
    if (import.meta.env.PROD && connectivity.isEffectivelyOnline && connectivity.clockSkewMs === null)
      void checkPwaUpdate(true);
  }, []);
  // Root font size above 150% (24 px): mark <html data-large-text> so the header wraps its
  // Settings button under the wordmark and the Settings back control wraps its label. Media
  // queries cannot detect a root font size set on <html>.
  useEffect(() => {
    const root = document.documentElement;
    const syncLargeText = () =>
      root.toggleAttribute(
        "data-large-text",
        parseFloat(getComputedStyle(root).fontSize) > 24,
      );
    syncLargeText();
    const observer = new MutationObserver(syncLargeText);
    observer.observe(root, { attributes: true });
    observer.observe(document.head, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, []);
  const [showHelpDocs, setShowHelpDocs] = useState(false);
  const [dismissedCompatBanner, setDismissedCompatBanner] = useState(false);
  const [dismissedClockDriftBanner, setDismissedClockDriftBanner] =
    useState(false);
  const [dismissedWithdrawalSpecies, setDismissedWithdrawalSpecies] = useState<
    string[]
  >([]);
  const [requestedHerdWithdrawalNonce, setRequestedHerdWithdrawalNonce] =
    useState(0);
  const [openDomModalCount, setOpenDomModalCount] = useState(0);
  const hasOpenModal = openDomModalCount > 0;
  const databaseWritePending = useSyncExternalStore(
    subscribeDatabaseWriteState,
    isDatabaseWritePending,
  );
  const [importExportInitialSection, setImportExportInitialSection] =
    useState<ImportExportHubSection>("all");
  const [healthReferenceSection, setHealthReferenceSection] = useState<
    "all" | "wikis" | "pdfs" | null
  >(null);
  const [vetDocsMeta, setVetDocsMeta] = useState<VetDocsFolderMeta>(() => {
    const ls = getSafeLocalStorage();
    if (!ls) return createDefaultVetDocsFolderMeta();
    try {
      const raw = ls.getItem("pedigree.vetDocsMeta.v1");
      return raw
        ? normalizeVetDocsFolderMeta(JSON.parse(raw))
        : createDefaultVetDocsFolderMeta();
    } catch {
      // Malformed stored metadata: fall back to the default folder meta.
      return createDefaultVetDocsFolderMeta();
    }
  });
  const [shortcutToast, setShortcutToast] = useState<{
    key: string;
    label: string;
  } | null>(null);
  const vaultBannerLock = useAsyncSubmitLock({ postSettleCooldownMs: 300 });
  const reconnectDbLock = useAsyncSubmitLock({ postSettleCooldownMs: 300 });

  useEffect(() => {
    if (typeof window === "undefined") return;
    const onCustomMeta = (ev: Event) => {
      const customEv = ev as CustomEvent<VetDocsFolderMeta>;
      if (customEv.detail) {
        setVetDocsMeta(normalizeVetDocsFolderMeta(customEv.detail));
      }
    };
    const onStorageMeta = (ev: StorageEvent) => {
      if (ev.key !== "pedigree.vetDocsMeta.v1") return;
      try {
        setVetDocsMeta(
          ev.newValue
            ? normalizeVetDocsFolderMeta(JSON.parse(ev.newValue))
            : createDefaultVetDocsFolderMeta(),
        );
      } catch {
        // Malformed stored metadata: fall back to the default folder meta.
        setVetDocsMeta(createDefaultVetDocsFolderMeta());
      }
    };
    window.addEventListener("pedigree:vet-docs-meta-changed", onCustomMeta);
    window.addEventListener("storage", onStorageMeta);
    return () => {
      window.removeEventListener(
        "pedigree:vet-docs-meta-changed",
        onCustomMeta,
      );
      window.removeEventListener("storage", onStorageMeta);
    };
  }, []);

  const vetDocsReminder = evaluateVetDocsBackupReminder(vetDocsMeta);

  const openImportExportHub = useCallback(
    (section: ImportExportHubSection = "all") => {
      setImportExportInitialSection(section);
      store.setRoute(ROUTES.importExport);
    },
    [store],
  );
  // The hub is a module like any other: when it is hidden its opener is withdrawn rather than left
  // as a door that bounces back to All Species. Every consumer already reads a missing opener as
  // "no door", so one undefined removes the banner buttons, the hub cards and the child screens'
  // links together.
  const openHubDoor = isAppRouteEnabled(ROUTES.importExport)
    ? openImportExportHub
    : undefined;
  // The calendar module owns both the .ICS hand-off and the online confirmation modal: one flag
  // removes the Settings subunit, the species-page task button and the modal together.
  const calendarModuleEnabled = isAppRouteEnabled("ics-calendar");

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
  }, [
    activeBridge,
    store.pendingCalendarSync,
    store.cancelPendingCalendarSync,
  ]);

  // Fallback at priority 5 for child-screen [role="dialog"] modals using useAccessibleDialog
  useEffect(() => {
    if (!hasOpenModal) return;
    return activeBridge.registerBackHandler(() => {
      if (typeof document === "undefined") return false;
      const openDialog = document.querySelector(
        '[role="dialog"], [aria-modal="true"]',
      );
      if (!openDialog) return false;
      // Dispatch once on document; bubbles: true propagates to window without firing twice.
      document.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "Escape",
          bubbles: true,
          cancelable: true,
        }),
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
    if (
      typeof window === "undefined" ||
      activeBridge.getCapabilities().hasNativeBridge
    )
      return;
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
            "",
            window.location.href,
          );
        } catch {
          // Ignore history restriction
        }
      }
    } else if (effectiveModalDepth < modalHistoryDepthRef.current) {
      const delta = modalHistoryDepthRef.current - effectiveModalDepth;
      modalHistoryDepthRef.current = effectiveModalDepth;
      const currentState = window.history.state as {
        pedigreeModal?: boolean;
      } | null;
      if (currentState && currentState.pedigreeModal) {
        pendingProgrammaticBackRef.current += 1;
        try {
          window.history.go(-delta);
        } catch {
          // History call blocked: undo the pending programmatic back count.
          pendingProgrammaticBackRef.current = Math.max(
            0,
            pendingProgrammaticBackRef.current - 1,
          );
        }
      }
    }
  }, [
    activeBridge,
    openDomModalCount,
    showHerdSpeciesPicker,
    showShortcutsHelp,
    store.pendingCalendarSync,
  ]);

  useEffect(() => {
    if (
      typeof window === "undefined" ||
      activeBridge.getCapabilities().hasNativeBridge
    )
      return;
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
      if (current.hasOpenModal && typeof document !== "undefined") {
        document.dispatchEvent(
          new KeyboardEvent("keydown", {
            key: "Escape",
            bubbles: true,
            cancelable: true,
          }),
        );
      }
    };
    window.addEventListener("popstate", onModalPopState);
    return () => window.removeEventListener("popstate", onModalPopState);
  }, [activeBridge]);

  const bootStableMarkedRef = useRef(false);
  useEffect(() => {
    if (store.isLoading || bootStableMarkedRef.current) return;
    bootStableMarkedRef.current = true;
    if (typeof window !== "undefined") {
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
    if (store.route !== ROUTES.home && store.route !== "admin" && !isAppRouteEnabled(store.route)) {
      store.setRoute(ROUTES.home);
    }
  }, [store.route, store.setRoute]);

  useEffect(() => {
    const onGlobalShortcut = (e: KeyboardEvent) => {
      if (store.isLoading || !store.snapshot || !store.activeSpeciesData)
        return;
      if (store.wipedRecoveryContext?.detected) return;
      if (
        e.isComposing ||
        e.defaultPrevented ||
        e.repeat ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey
      ) {
        return;
      }
      if (
        showHerdSpeciesPicker ||
        showShortcutsHelp ||
        store.pendingCalendarSync
      )
        return;
      if (
        typeof document !== "undefined" &&
        document.querySelector('[role="dialog"], [aria-modal="true"]')
      ) {
        return;
      }

      const target = e.target as HTMLElement | null;
      if (target) {
        const tag = target.tagName;
        if (
          tag === "INPUT" ||
          tag === "TEXTAREA" ||
          tag === "SELECT" ||
          target.isContentEditable ||
          Boolean(
            target.closest(
              '[role="combobox"], [role="listbox"], [role="menu"], [role="slider"], [role="application"]',
            ),
          )
        ) {
          return;
        }
      }

      if (e.key === "?") {
        e.preventDefault();
        setShowShortcutsHelp(true);
        triggerShortcutToast("?", "Keyboard Shortcuts");
        return;
      }

      const key = e.key.toLowerCase();
      const shortcutMap: Record<
        string,
        { route: WorkspaceRoute; label: string }
      > = {
        h: { route: ROUTES.home, label: "All Species" },
        d: { route: ROUTES.dashboard, label: "Dashboard" },
        r: { route: ROUTES.herd, label: "Herd" },
        k: { route: ROUTES.bench, label: "Bench" },
        b: { route: ROUTES.breeding, label: "Breeding" },
        p: { route: ROUTES.pedigree, label: "Pedigree" },
        f: { route: ROUTES.feed, label: "Feed Ledger" },
        e: { route: ROUTES.economics, label: "Economics & 4-H Ledger" },
        c: { route: ROUTES.crm, label: "Client CRM & Waitlist" },
        j: { route: ROUTES.journal, label: "Personal Journal" },
        g: { route: ROUTES.judge, label: "Judge's Notebook" },
        o: { route: ROUTES.reports, label: "Reports" },
        i: { route: ROUTES.importExport, label: "Import/Export" },
        s: { route: ROUTES.settings, label: "Settings" },
      };
      const entry = shortcutMap[key];
      if (!entry || !isAppRouteEnabled(entry.route)) return;

      e.preventDefault();
      if (entry.route === ROUTES.herd && store.route === ROUTES.home) {
        // Keep the picker for 2+ species; a single species opens its herd at once.
        const speciesProfiles = store.snapshot?.speciesProfiles ?? [];
        if (speciesProfiles.length === 1) {
          store.selectSpeciesWorkspace(speciesProfiles[0]!.name, ROUTES.herd);
          triggerShortcutToast(key.toUpperCase(), entry.label);
        } else {
          setShowHerdSpeciesPicker(true);
          triggerShortcutToast(key.toUpperCase(), "Select Herd");
        }
      } else {
        store.setRoute(entry.route);
        triggerShortcutToast(key.toUpperCase(), entry.label);
      }
    };

    window.addEventListener("keydown", onGlobalShortcut);
    return () => window.removeEventListener("keydown", onGlobalShortcut);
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
      <main className={APP_CENTER_SHELL}>
        <div className="max-w-md w-full bg-(--workspace-surface) border border-(--workspace-border) rounded-2xl p-6 space-y-3">
          <div className="h-5 w-44 rounded bg-(--workspace-subtle)" />
          <div className="h-4 w-64 rounded bg-(--workspace-subtle)" />
          <p className="text-xs text-(--workspace-muted) pt-1">
            Opening local offline database...
          </p>
        </div>
      </main>
    );
  }

  if (!store.snapshot || !store.activeSpeciesData) {
    return (
      <main className={APP_CENTER_SHELL}>
        <div className="max-w-md w-full bg-(--workspace-surface) border border-(--workspace-border) rounded-2xl p-6 space-y-4">
          <h1 className="font-display text-lg font-semibold">
            Local Database Recovery Needed
          </h1>
          <p className="text-xs text-(--workspace-muted)">
            {store.errorMessage ||
              "The local offline database did not finish loading. You can reconnect or purge stale browser caches safely."}
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={reconnectDbLock.isSubmitting}
              aria-busy={reconnectDbLock.isSubmitting}
              onClick={() =>
                void reconnectDbLock.runLocked(() =>
                  store.resetDatabaseConnection(),
                )
              }
              className="min-h-10 px-4 py-2 rounded-xl bg-(--workspace-sage) text-(--workspace-on-sage) text-xs font-semibold disabled:opacity-60"
            >
              {reconnectDbLock.isSubmitting
                ? "Reconnecting..."
                : "Reconnect Database"}
            </button>
            <button
              type="button"
              onClick={() => {
                markCleanSessionExit();
                window.location.reload();
              }}
              className="min-h-10 px-4 py-2 rounded-xl border border-(--workspace-border) text-xs font-medium"
            >
              Reload App
            </button>
          </div>
        </div>
        <AsyncErrorToastHost
          onOpenDiagnostics={() => store.setRoute(ROUTES.development)}
          onOpenBackups={openHubDoor ? () => openHubDoor("backup") : undefined}
          isOnSettingsRoute={store.route === ROUTES.development}
          isOnBackupsRoute={store.route === ROUTES.importExport}
        />
      </main>
    );
  }

  const {
    snapshot,
    activeSpeciesName,
    activeSpeciesData,
    setRoute: setStoredRoute,
  } = store;

  // Single visibility gate for the whole shell: a route whose module is hidden falls back to All
  // Species before any screen renders, so its lazy chunk is never requested and no navigation —
  // shortcut, deep link, header button or dashboard card — can land on it.
  // Sandbox layout test: admin exempted so the top-bar Admin button can open it.
  const route: WorkspaceRoute =
    isAppRouteEnabled(store.route) || store.route === "admin"
      ? store.route
      : ROUTES.home;
  const setRoute = (next: WorkspaceRoute) =>
    setStoredRoute(isAppRouteEnabled(next) || next === "admin" ? next : ROUTES.home);
  // DEFECT "WIZARD SWALLOWS DEEP LINKS": Getting Started used to own the first run on every route,
  // so `/herd/` and `/breeding/` opened on the welcome screen and the visitor never saw the page
  // asked for. The wizard lives at the root now; every other route renders its own screen and
  // heading, with an empty-workspace notice that links back to the root.
  const setupState = evaluateSetupState(snapshot);
  const showGettingStarted = shouldShowFirstRunWizard(
    route,
    setupState.needsGettingStarted,
    firstRunRecoveryOpen,
  );
  const showEmptyWorkspaceNotice =
    setupState.needsGettingStarted && !showGettingStarted && !firstRunRecoveryOpen;
  // Modules with no route of their own are gated at their opener: `undefined` here removes every
  // launcher at once (species hub, animal page, Settings, reminder banner) and keeps the lazy modal
  // unmounted, so a screen never has to re-ask whether the library is available.
  const openHealthReference = isAppRouteEnabled("healthReference")
    ? (section?: "all" | "wikis" | "pdfs") =>
        setHealthReferenceSection(section || "all")
    : undefined;
  const isActivePinned = isSameSpecies(
    snapshot.settings.pinnedLandingSpecies,
    activeSpeciesName,
  );

  // One bundle of shell state for every route module: a screen renders what it is handed and
  // navigates through `navigate`, so moving a route needs no `src/App.tsx` edit.
  const routeContext: RouteRenderContext = {
    store,
    snapshot,
    activeSpeciesData,
    activeSpeciesName,
    deviceCapability,
    isPinned: isActivePinned,
    calendarModuleEnabled,
    openHubDoor,
    openHealthReference,
    navigate: setRoute,
    dismissedWithdrawalSpecies,
    onDismissWithdrawalSpecies: (speciesName) => {
      const key = speciesName.trim().toLowerCase();
      if (!key) return;
      setDismissedWithdrawalSpecies((prev) =>
        prev.includes(key) ? prev : [...prev, key],
      );
    },
    requestedHerdWithdrawalNonce,
    onConsumeWithdrawalFocus: () => setRequestedHerdWithdrawalNonce(0),
    onRequestWithdrawalFocus: () =>
      setRequestedHerdWithdrawalNonce((n) => n + 1),
    importExportInitialSection,
    onConsumeImportExportSection: () => setImportExportInitialSection("all"),
    openHelpDocs: () => setShowHelpDocs(true),
  };

  const handlePrimaryNavClick = (target: WorkspaceRoute) => {
    if (target === ROUTES.herd) store.setSelectedAnimalId(null);
    if (target === ROUTES.herd && route === ROUTES.home) {
      // One species needs no picker: the herd link opens that herd directly.
      if (snapshot.speciesProfiles.length === 1) {
        store.selectSpeciesWorkspace(
          snapshot.speciesProfiles[0]!.name,
          ROUTES.herd,
        );
        return;
      }
      setShowHerdSpeciesPicker(true);
      return;
    }
    setRoute(target);
  };

  const footerHints: Array<{
    route: WorkspaceRoute;
    key: string;
    label: string;
  }> = [
    { route: ROUTES.home, key: "H", label: "Home" },
    { route: ROUTES.dashboard, key: "D", label: "Dashboard" },
    { route: ROUTES.herd, key: "R", label: "Herd" },
    { route: ROUTES.bench, key: "K", label: "Bench" },
    { route: ROUTES.breeding, key: "B", label: "Breeding" },
    { route: ROUTES.pedigree, key: "P", label: "Pedigree" },
    { route: ROUTES.feed, key: "F", label: "Feed" },
    { route: ROUTES.crm, key: "C", label: "CRM" },
    { route: ROUTES.journal, key: "J", label: "Journal" },
    { route: ROUTES.judge, key: "G", label: "Judge" },
    { route: ROUTES.reports, key: "O", label: "Reports" },
    { route: ROUTES.importExport, key: "I", label: "Import/Export" },
    { route: ROUTES.settings, key: "S", label: "Settings" },
  ].filter((hint) => isAppRouteEnabled(hint.route));

  // The banner reads its own persisted dismissal, so this is the platform rule only.
  const showInstallReminder = shouldShowInstallReminder(
    activeBridge.getCapabilities().hasNativeBridge,
    isInstalled,
    canPromptInstall,
    isIos,
  );

  const shellModalDeps: AppShellModalDeps = {
    activeSpeciesName,
    calendarModuleEnabled,
    healthReferenceSection,
    herdPickerModalRef,
    isOnline,
    openHealthReference,
    setHealthReferenceSection,
    setRoute,
    setShowHelpDocs,
    setShowHerdSpeciesPicker,
    setShowShortcutsHelp,
    shortcutsModalRef,
    showHelpDocs,
    showHerdSpeciesPicker,
    showShortcutsHelp,
    snapshot,
    store,
  };
  return (
    <PlatformBridgeProvider bridge={activeBridge}>
      <div className="min-h-dvh overflow-x-clip bg-(--workspace-canvas) text-(--workspace-ink) flex flex-col safe-area-content">
        {/* Keep this link first in the shell so it is the first Tab stop on every route. */}
        <a
          href="#main-content"
          onClick={(event) => {
            event.preventDefault();
            document.getElementById("main-content")?.focus();
          }}
          className="skip-link"
        >
          Skip to main content
        </a>

      {/* Dev only: a build behind the working tree says so. Vite folds this to `false` in a
          production build, so the strip and its text leave the bundle. */}
      {import.meta.env.DEV && <DevBuildBanner />}

        {/* 3-Zone Top Navigation Bar */}
        <header className="sticky top-0 z-(--z-chrome) min-h-14 safe-area-top safe-area-header w-full bg-(--workspace-surface)/95 backdrop-blur-md border-b border-(--workspace-border) flex items-center justify-between gap-2 md:gap-3 lg:gap-6 overflow-x-clip">
          {/* Zone 1: Double-stacked Brand Wordmark (left block, centered text) */}
          <a
            href={routeHrefFor("home", import.meta.env.BASE_URL)}
            onClick={(event) => {
              // A modified click keeps the real URL (new tab, copy address); a plain click stays in-app.
              if (
                event.button !== 0 ||
                event.metaKey ||
                event.ctrlKey ||
                event.shiftKey ||
                event.altKey
              ) {
                return;
              }
              event.preventDefault();
              setRoute(ROUTES.home);
            }}
            // A 44 px tap area on a phone, without a second line: the header is already 56 px tall,
            // so the link fills its height and the wordmark still fits one line at 320 px.
            className="inline-flex shrink-0 min-h-11 w-[7.75rem] sm:w-auto items-center justify-center font-display text-[15px] sm:text-base font-semibold tracking-tight leading-[1.05] text-center"
          >
            <span className="block w-full">
              <span className="block w-full text-center">The Free Pedigree</span>
              <span className="block w-full text-center">Project</span>
            </span>
          </a>

          {/* Zone 2: Concise Single-Line Navigation Links */}
          <PrimaryNav route={route} onNavigate={handlePrimaryNavClick} />

          {/* Zone 3: Quick Reload, Offline Status, Light/Dark Toggle & Settings */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {!isOnline && (
              <button
                type="button"
                onClick={() => setRoute(ROUTES.development)}
                title={
                  manualOffline
                    ? "Manual Offline — manage in Development"
                    : unreachable
                      ? "Network probe could not reach origin — click to probe in Development"
                      : "Operating in offline workspace mode — click to inspect connectivity"
                }
                className="hidden lg:inline-flex items-center gap-1.5 text-xs font-medium text-(--workspace-sage) px-2.5 py-1 rounded-lg bg-(--workspace-sage-tint) border border-(--workspace-sage) hover:opacity-90"
              >
                <WifiOff className="w-3.5 h-3.5" aria-hidden />
                {manualOffline
                  ? "Manual Offline — work saved here"
                  : unreachable
                    ? "No Internet"
                    : "Offline Ready"}
              </button>
            )}

            {/* A development preview control, not a keeper's tool: it needs the dev server (a reload
              that stays in the installed app) and rides the admin module the rest of the toolkit
              follows. A production build has no such button at all — `import.meta.env.DEV` is a
              compile-time false there, so the branch and its label leave the bundle. */}
            {import.meta.env.DEV && isAppRouteEnabled("admin") && (
              <button
                type="button"
                onClick={() => {
                  markCleanSessionExit();
                  window.location.reload();
                }}
                title="Reload app preview (stays in full screen)"
                aria-label="Reload app preview"
                className="hidden sm:flex min-h-11 min-w-11 rounded-xl border border-(--workspace-border) hover:bg-(--workspace-subtle) items-center justify-center transition-colors text-(--workspace-muted) hover:text-(--workspace-ink)"
              >
                <RefreshCw className="w-4 h-4" aria-hidden="true" />
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowShortcutsHelp(true)}
              title="Keyboard shortcuts help (?)"
              aria-label="Keyboard shortcuts help"
              aria-keyshortcuts="?"
              className="hidden sm:inline-flex header-icon-button p-1 text-(--workspace-muted) hover:text-(--workspace-ink)"
            >
              <HelpCircle className="w-4 h-4" />
            </button>

            {/* Hamburger menu (all widths): Settings, Search sketch, Admin,
                Developer, Import/Export, Documentation. */}
            <button
              type="button"
              onClick={() => setShowTopMenu((v) => !v)}
              aria-expanded={showTopMenu}
              aria-haspopup="menu"
              title="Menu"
              aria-label="Menu"
              className="min-h-11 min-w-11 rounded-xl border border-(--workspace-border) hover:bg-(--workspace-subtle) inline-flex items-center justify-center shrink-0"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>
            {showTopMenu && (
              <>
                <button type="button" aria-label="Close menu" className="fixed inset-0 z-(--z-chrome) cursor-default" onClick={() => setShowTopMenu(false)} />
                <div role="menu" className="fixed right-2 top-16 z-(--z-chrome) w-64 rounded-2xl border border-(--workspace-border) bg-(--workspace-surface) shadow-xl p-2 space-y-1">
                  {[
                    { label: "Settings", icon: Settings, go: () => setRoute(ROUTES.settings) },
                    { label: "Developer", icon: ShieldAlert, go: () => setRoute(ROUTES.development) },
                    { label: "Import / Export", icon: ArrowLeftRight, go: () => setRoute(ROUTES.importExport) },
                    { label: "Admin", icon: ShieldCheck, go: () => setRoute("admin") },
                  ].map(({ label, icon: Icon, go }) => (
                    <button key={label} type="button" role="menuitem" onClick={() => { setShowTopMenu(false); go(); }} className="w-full min-h-11 flex items-center gap-3 rounded-xl px-3 text-left text-sm font-medium hover:bg-(--workspace-subtle)">
                      <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />{label}
                    </button>
                  ))}
                  {isAppRouteEnabled("memo") && (
                    <button type="button" role="menuitem" onClick={() => { setShowTopMenu(false); store.openAllSpeciesMemo(); }} className="w-full min-h-11 flex items-center gap-3 rounded-xl px-3 text-left text-sm font-medium hover:bg-(--workspace-subtle)">
                      <StickyNote className="w-4 h-4 shrink-0" aria-hidden="true" />Memo Pad
                    </button>
                  )}
                  <button type="button" role="menuitem" onClick={() => { setShowTopMenu(false); window.location.reload(); }} className="w-full min-h-11 flex items-center gap-3 rounded-xl px-3 text-left text-sm font-medium hover:bg-(--workspace-subtle)">
                    <RefreshCw className="w-4 h-4 shrink-0" aria-hidden="true" />Refresh app
                  </button>
                  <button type="button" role="menuitem" aria-disabled="true" title="Search (coming soon)" className="w-full min-h-11 flex items-center gap-3 rounded-xl px-3 text-left text-sm font-medium opacity-60 cursor-default" style={{ borderStyle: "dashed" }}>
                    <Search className="w-4 h-4 shrink-0" aria-hidden="true" />Search (coming soon)
                  </button>
                  {isAppRouteEnabled("documentation") ? (
                    <button type="button" role="menuitem" onClick={() => { setShowTopMenu(false); setShowHelpDocs(true); }} className="w-full min-h-11 flex items-center gap-3 rounded-xl px-3 text-left text-sm font-medium hover:bg-(--workspace-subtle)">
                      <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />Documentation
                    </button>
                  ) : (
                    <button type="button" role="menuitem" aria-disabled="true" title="Documentation (coming soon)" className="w-full min-h-11 flex items-center gap-3 rounded-xl px-3 text-left text-sm font-medium opacity-60 cursor-default">
                      <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />Documentation (coming soon)
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </header>

        {/* Main Content Container */}
        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 w-full min-w-0 max-w-7xl mx-auto safe-area-inline pt-5 pb-[calc(4.5rem+env(safe-area-inset-bottom,0px))] md:pb-5 space-y-5 focus:outline-none"
        >
          {/* Actionable Error / Quota / Persistence Failure Recovery Banner */}
          {store.errorMessage && (
            <div
              role="alert"
              data-save-failure-banner=""
              tabIndex={-1}
              className="bg-(--workspace-terracotta-tint) border border-(--workspace-terracotta) text-(--workspace-ink) rounded-xl px-4 py-3 text-xs font-medium flex flex-wrap items-center justify-between gap-3"
            >
              <div className={APP_ALERT_BODY}>
                <AlertTriangle
                  className={APP_TERRACOTTA_ICON}
                  aria-hidden="true"
                />
                <span className="break-words">{store.errorMessage}</span>
              </div>
              <div className={APP_ALERT_ACTIONS}>
                {openHubDoor && route !== ROUTES.importExport && (
                  <button
                    type="button"
                    onClick={() => openImportExportHub("backup")}
                    className="min-h-11 sm:min-h-[30px] max-w-full px-2.5 py-1 rounded-lg bg-(--workspace-sage) text-(--workspace-on-sage) text-[11px] font-semibold"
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

          {showGettingStarted ? (
            <Suspense
              fallback={<RouteLoadingFallback label="Getting Started" />}
            >
              <GettingStartedView
                snapshot={snapshot}
                errorMessage={store.errorMessage}
                deviceCapability={deviceCapability}
                onComplete={(choice) => store.completeGettingStarted(choice)}
                onOpenImport={() => {
                  setFirstRunRecoveryOpen(true);
                  openImportExportHub("imports");
                }}
                onApplyLowMemorySettings={(patch) => {
                  void store.updateSettings(patch, { silent: true });
                }}
                onOpenSettings={() => setRoute(ROUTES.settings)}
              />
            </Suspense>
          ) : (
            <>
              {/* A deep link with no workspace yet: the page keeps its own heading and says why it is empty. */}
              {showEmptyWorkspaceNotice && (
                <EmptyWorkspaceNotice
                  onOpenWizard={() => setRoute(ROUTES.home)}
                />
              )}
              {/* Page-level <h1> + route title/focus chrome for screens with no heading of their own */}
              <RouteHeading
                route={route}
                homeTitle={`${snapshot.settings.workspaceName || "My workspace"} — All Species`}
              />

              {/* Offline Workspace Mode Banner on Mobile */}
              {!isOnline && (
                <div className="lg:hidden bg-(--workspace-sage-tint) border border-(--workspace-sage) rounded-xl px-3.5 py-2 text-xs font-medium flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 min-w-0">
                    <WifiOff
                      className="w-4 h-4 text-(--workspace-sage) shrink-0"
                      aria-hidden="true"
                    />
                    <span className="min-w-0">
                      {manualOffline
                        ? "Manual Offline — network held, work saved here."
                        : unreachable
                          ? "Unreachable or captive Wi-Fi — saving locally."
                          : "No connection. Everything you save stays on this device."}
                    </span>
                  </span>
                  <button
                    type="button"
                    aria-label="Check the connection again"
                    onClick={() => void connectivity.probeNow()}
                    className={APP_ALERT_BUTTON}
                  >
                    Try again
                  </button>
                </div>
              )}

              {pwaUpdate.offlineHelperDownloaded && (
                <div
                  role="status"
                  aria-live="polite"
                  className="bg-(--workspace-surface) border border-(--workspace-border) text-(--workspace-ink) rounded-xl px-4 py-2 text-xs"
                >
                  A newer offline helper was downloaded.
                </div>
              )}

              {/* Release Status / Upgrade Gate Block Warning */}
              {pwaUpdate.gateDecision &&
                !pwaUpdate.gateDecision.canProceedWithDirectSwSwap &&
                (pwaUpdate.policy !== "pinned" ||
                  pwaUpdate.gateDecision.status === "blocked_newer_database") && (
                  <div
                    role="alert"
                    className={APP_TERRACOTTA_BANNER}
                  >
                    <div className={APP_ALERT_BODY}>
                      <AlertTriangle
                        className={APP_TERRACOTTA_ICON}
                        aria-hidden="true"
                      />
                      <div className={APP_ALERT_TEXT_BLOCK}>
                        <div className="font-semibold">
                          {pwaUpdate.gateDecision.headline}
                        </div>
                        <div className={APP_SMALL_MUTED}>
                          {pwaUpdate.gateDecision.detail}
                        </div>
                      </div>
                    </div>
                    <div className={APP_ALERT_ACTIONS}>
                      {pwaUpdate.gateDecision.status ===
                        "blocked_newer_database" && (
                        <button
                          type="button"
                          onClick={() => {
                            markCleanSessionExit();
                            window.location.reload();
                          }}
                          className={APP_ALERT_BUTTON}
                        >
                          Reload
                        </button>
                      )}
                      {pwaUpdate.gateDecision.status ===
                        "requires_verified_backup" && (
                        <button
                          type="button"
                          onClick={() =>
                            void store.createAndVerifyPreUpgradeBackup()
                          }
                          className="min-h-[34px] max-w-full px-3 py-1 rounded-lg bg-(--workspace-sage) text-(--workspace-on-sage) text-[11px] font-semibold"
                        >
                          Verify &amp; Download Safety Backup
                        </button>
                      )}
                      {route !== ROUTES.settings && (
                        <button
                          type="button"
                          onClick={() => setRoute(ROUTES.settings)}
                          className="min-h-[34px] max-w-full px-3 py-1 rounded-lg border border-(--workspace-border) bg-(--workspace-surface) text-[11px] font-semibold"
                        >
                          Manage Updates in Settings
                        </button>
                      )}
                    </div>
                  </div>
                )}

              {/* Manual Service Worker Update Gate with Policy Governor & Open-Dialog Protection */}
              {pwaUpdate.policy !== "pinned" &&
                pwaUpdate.updateAvailable &&
                !pwaUpdate.dismissed &&
                (pwaUpdate.policy === "notify" ? (
                  <div
                    role="status"
                    aria-live="polite"
                    className="bg-(--workspace-surface) border border-(--workspace-border) text-(--workspace-ink) rounded-xl px-4 py-2 text-xs flex flex-wrap items-center justify-between gap-2"
                  >
                    <span className="flex items-center gap-2 text-(--workspace-muted)">
                      <RefreshCw
                        className="w-3.5 h-3.5 text-(--workspace-sage) shrink-0"
                        aria-hidden="true"
                      />
                      <span>
                        <strong className="text-(--workspace-ink)">
                          App Update Available
                        </strong>{" "}
                        (passive notify mode).
                      </span>
                    </span>
                    <div className={APP_ALERT_ACTIONS}>
                      <button
                        type="button"
                        disabled={hasOpenModal || databaseWritePending || pwaUpdate.applying}
                        onClick={() => void applyPwaUpdate()}
                        className="min-h-11 max-w-full px-3 py-1 rounded-lg bg-(--workspace-sage) text-(--workspace-on-sage) text-[11px] font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {pwaUpdate.applying
                          ? "Applying Update..."
                          : hasOpenModal
                            ? "Finish Editing First"
                            : "Apply Update & Reload"}
                      </button>
                      {route !== ROUTES.settings && (
                        <button
                          type="button"
                          onClick={() => setRoute(ROUTES.settings)}
                          className="min-h-[30px] max-w-full px-2.5 py-1 rounded-lg border border-(--workspace-border) bg-(--workspace-canvas) text-[11px] font-semibold hover:bg-(--workspace-subtle)"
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
                    className="bg-(--workspace-sage-tint) border border-(--workspace-sage) text-(--workspace-ink) rounded-xl px-4 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2.5"
                  >
                    <div className={APP_ALERT_BODY}>
                      <RefreshCw
                        className="w-4 h-4 text-(--workspace-sage) shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <div className={APP_ALERT_TEXT_BLOCK}>
                        <div className="font-semibold">
                          App Update Ready
                        </div>
                        <div className={APP_SMALL_MUTED}>
                          {hasOpenModal
                            ? "Update deferred while a dialog or editor is open. Save and close your open window before applying so unsaved edits are protected."
                            : pwaUpdate.applyError ||
                              "A newer version of The Free Pedigree Project is ready. Apply now to reload cleanly across open tabs."}
                        </div>
                      </div>
                    </div>
                    <div className={APP_ALERT_ACTIONS}>
                      <button
                        type="button"
                        disabled={hasOpenModal || databaseWritePending || pwaUpdate.applying}
                        onClick={() => void applyPwaUpdate()}
                        title={
                          hasOpenModal
                            ? "Close the active editor dialog first to protect unsaved changes"
                            : "Activate waiting update and reload cleanly"
                        }
                        className="min-h-11 max-w-full px-3 py-1 rounded-lg bg-(--workspace-sage) text-(--workspace-on-sage) text-[11px] font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {pwaUpdate.applying
                          ? "Applying Update..."
                          : hasOpenModal
                            ? "Finish Editing First"
                            : "Apply Update & Reload"}
                      </button>
                      <button
                        type="button"
                        onClick={dismissPwaUpdate}
                        className={APP_LINK_BUTTON}
                      >
                        Later
                      </button>
                    </div>
                  </div>
                ))}

              {/* Home Screen Install & Storage Eviction Defense Prompt */}
              <PwaInstallBanner
                visible={showInstallReminder}
                isIos={isIos}
                canPromptInstall={canPromptInstall}
                onInstall={() => void promptInstall()}
              />

              {/* Idle Export Canary Warning Banner (IMP-018) */}
              {store.exportCanaryWarning && (
                <div
                  role="alert"
                  className={APP_TERRACOTTA_BANNER}
                >
                  <div className={APP_ALERT_BODY}>
                    <AlertTriangle
                      className={APP_TERRACOTTA_ICON}
                      aria-hidden="true"
                    />
                    <div className={APP_ALERT_TEXT_BLOCK}>
                      <div className="font-semibold">
                        Backup Canary Integrity Warning
                      </div>
                      <div className={APP_MUTED_NOTE}>
                        {store.exportCanaryWarning}
                      </div>
                    </div>
                  </div>
                  <div className={APP_ALERT_ACTIONS}>
                    {openHubDoor && route !== ROUTES.importExport && (
                      <button
                        type="button"
                        onClick={() => openImportExportHub("backup")}
                        className="min-h-11 max-w-full px-3 py-1 rounded-lg bg-(--workspace-sage) text-(--workspace-on-sage) text-[11px] font-semibold"
                      >
                        Open Backups
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={store.dismissExportCanaryWarning}
                      className={APP_LINK_BUTTON}
                    >
                      Dismiss
                    </button>
                  </div>
                </div>
              )}

              {/* Persistent 403 / 507 Cloud Quota Circuit Breaker Banner (IMP-060) */}
              {isAppRouteEnabled("cloud-sync") &&
                store.cloudSyncState.circuitBreaker.tripped &&
                !store.cloudSyncState.circuitBreaker.warningDismissedAtIso && (
                  <div
                    role="alert"
                    className={APP_TERRACOTTA_ROW_BANNER}
                  >
                    <div className={APP_ALERT_BODY}>
                      <ShieldAlert
                        className={APP_TERRACOTTA_ICON}
                        aria-hidden="true"
                      />
                      <div className={APP_ALERT_TEXT_BLOCK}>
                        <div className="font-semibold">
                          Optional Cloud Sync Paused (HTTP{" "}
                          {store.cloudSyncState.circuitBreaker.statusCode ??
                            "403/507"}{" "}
                          Quota)
                        </div>
                        <div className={APP_MUTED_NOTE}>
                          {store.cloudSyncState.circuitBreaker.reason ||
                            "Cloud app-folder storage or rate quota ceiling was reached."}{" "}
                          Local IndexedDB saves continue uninterrupted.
                          {store.cloudSyncState.circuitBreaker.lastPrunedCount >
                          0
                            ? ` Pruned ${store.cloudSyncState.circuitBreaker.lastPrunedCount} old rolling backup(s).`
                            : ""}
                        </div>
                      </div>
                    </div>
                    <div className={APP_ALERT_ACTIONS}>
                      {openHubDoor && route !== ROUTES.importExport && (
                        <button
                          type="button"
                          onClick={() => openImportExportHub("sync")}
                          className="min-h-11 max-w-full px-3 py-1 rounded-lg bg-(--workspace-terracotta-button) text-white text-[11px] font-semibold"
                        >
                          Review Cloud Sync
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={store.dismissCloudCircuitBreakerWarning}
                        className={APP_LINK_BUTTON}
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
                    className={APP_TERRACOTTA_STACK_BANNER}
                  >
                    <div className="w-full md:w-auto md:min-w-0 md:flex-1 space-y-1">
                      <div className="font-semibold leading-snug">
                        {store.backupStatus.headline}
                      </div>
                      <div className="text-[11px] leading-relaxed text-(--workspace-muted)">
                        {store.backupStatus.detail}
                      </div>
                    </div>
                    <div className={APP_FLEX_ACTION_ROW}>
                      {store.opfsSupported && (
                        <button
                          type="button"
                          disabled={vaultBannerLock.isSubmitting}
                          aria-busy={vaultBannerLock.isSubmitting}
                          onClick={() =>
                            void vaultBannerLock.runLocked(() =>
                              store.saveManualOpfsVaultBackup(
                                "Banner 1-click save",
                              ),
                            )
                          }
                          className="min-h-11 px-3 py-1 rounded-lg bg-(--workspace-sage) text-(--workspace-on-sage) text-[11px] font-semibold whitespace-nowrap disabled:opacity-60"
                        >
                          {vaultBannerLock.isSubmitting
                            ? "Saving..."
                            : "Save a backup"}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openImportExportHub("backup")}
                        className={`min-h-11 px-3 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap ${
                          store.opfsSupported
                            ? "border border-(--workspace-border) bg-(--workspace-surface) hover:bg-(--workspace-subtle)"
                            : "bg-(--workspace-sage) text-(--workspace-on-sage)"
                        }`}
                      >
                        Open Backups
                      </button>
                      <button
                        type="button"
                        onClick={() => void store.snoozeBackupReminder(24)}
                        className={APP_ALERT_BUTTON}
                      >
                        Remind me in 24 hours
                      </button>
                    </div>
                  </div>
                )}

              {/* Periodic External Veterinary PDF Folder Backup Reminder Banner */}
              {isAppRouteEnabled("healthReference") &&
                vetDocsReminder.showBanner && (
                  <div
                    role="status"
                    className={APP_TERRACOTTA_STACK_BANNER}
                  >
                    <div className="w-full md:w-auto md:min-w-0 md:flex-1 space-y-1">
                      <div className="font-semibold leading-snug">
                        {vetDocsReminder.headline}
                      </div>
                      <div className="text-[11px] leading-relaxed text-(--workspace-muted)">
                        {vetDocsReminder.detail}
                      </div>
                    </div>
                    <div className={APP_FLEX_ACTION_ROW}>
                      <button
                        type="button"
                        onClick={() => {
                          void import("./storage/vetDocsFolder").then((mod) => {
                            mod.markVetDocsBackedUpNow();
                          });
                        }}
                        className="min-h-11 px-3 py-1 rounded-lg bg-(--workspace-sage) text-(--workspace-on-sage) text-[11px] font-semibold whitespace-nowrap"
                      >
                        Mark Backed Up Today
                      </button>
                      <button
                        type="button"
                        onClick={() => setHealthReferenceSection("pdfs")}
                        className="min-h-11 px-3 py-1 rounded-lg border border-(--workspace-border) bg-(--workspace-surface) hover:bg-(--workspace-subtle) text-[11px] font-semibold whitespace-nowrap"
                      >
                        Open Vet PDF Folder
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          void import("./storage/vetDocsFolder").then((mod) => {
                            mod.snoozeVetDocsBackupReminder(7);
                          });
                        }}
                        className={APP_ALERT_BUTTON}
                      >
                        Snooze 7d
                      </button>
                    </div>
                  </div>
                )}

              {/* Clock Skew / Drift Nudge Banner (IMP-023) */}
              {Math.abs(connectivity.clockSkewMs ?? 0) > CLOCK_WRONG_WARNING_THRESHOLD_MS &&
                !dismissedClockDriftBanner && (
                <div
                  role="status"
                  className={APP_TERRACOTTA_BANNER}
                >
                  <div className={APP_ALERT_BODY}>
                    <Clock
                      className={APP_TERRACOTTA_ICON}
                      aria-hidden
                    />
                    <div className={APP_ALERT_TEXT_BLOCK}>
                      <div className="font-semibold">
                        {`This device's clock looks wrong: about ` +
                          formatClockSkewHuman(connectivity.clockSkewMs) +
                          '.'}
                      </div>
                      <div className={APP_SMALL_MUTED}>
                        Dates saved now may be wrong. Set this device&apos;s
                        date and time to automatic so due-date alerts ring on
                        time.
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDismissedClockDriftBanner(true)}
                    className="min-h-11 px-2.5 text-[11px] underline whitespace-nowrap shrink-0"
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
                    className="bg-(--workspace-surface) border border-(--workspace-border) text-(--workspace-ink) rounded-xl px-4 py-3 text-xs flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className={APP_ALERT_BODY}>
                      <AlertTriangle
                        className={APP_TERRACOTTA_ICON}
                        aria-hidden="true"
                      />
                      <div className="space-y-0.5 min-w-0">
                        <div className="font-semibold">
                          {deviceCapability.browserCompatibility
                            .wasmFallbackActive ||
                          /json fallback/i.test(store.engineName)
                            ? "Compatibility Storage Mode Active (IndexedDB JSON)"
                            : "Older Browser Compatibility Mode Active"}
                        </div>
                        <div className={APP_SMALL_MUTED}>
                          {deviceCapability.browserCompatibility
                            .wasmFallbackActive ||
                          /json fallback/i.test(store.engineName)
                            ? "WebAssembly is unavailable or blocked in this browser, so your workspace data saves safely in IndexedDB JSON mode instead of SQLite. Use Timestamped Backup (.JSON) for full exports."
                            : "You are on an older browser version. Core herd and pedigree tracking remain ready; if large .ZIP exports struggle, use Timestamped Backup (.JSON) instead."}
                        </div>
                      </div>
                    </div>
                    <div className={APP_ALERT_ACTIONS}>
                      {openHubDoor && route !== ROUTES.importExport && (
                        <button
                          type="button"
                          onClick={() => openImportExportHub("backup")}
                          className="min-h-11 max-w-full px-3 py-1 rounded-lg border border-(--workspace-border) bg-(--workspace-canvas) text-[11px] font-semibold hover:bg-(--workspace-subtle)"
                        >
                          Open Backups &amp; Compatibility
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setDismissedCompatBanner(true)}
                        className={APP_LINK_BUTTON}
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
                  className="bg-(--workspace-sage-tint) border border-(--workspace-sage) text-(--workspace-ink) rounded-lg px-3 py-0 text-xs leading-tight font-medium flex items-center justify-between gap-2" style={{height:30,minHeight:30}}
                >
                  <span className="min-w-0 flex-1 break-words">
                    {store.statusMessage}
                  </span>
                  <button
                    type="button"
                    onClick={store.clearStatusMessage}
                    aria-label="Dismiss save notice"
                    className="inline-flex items-center justify-center min-h-11 min-w-11 px-1 underline text-[11px] shrink-0"
                  >
                    Dismiss
                  </button>
                </div>
              )}

              {/* Post-Import Conflict Alert Banner (Non-Blocking Import With Locate Action) */}
              {store.importConflictAlert && (
                <div
                  role="alert"
                  className={APP_TERRACOTTA_ROW_BANNER}
                >
                  <div className={APP_ALERT_BODY}>
                    <AlertTriangle
                      className={APP_TERRACOTTA_ICON}
                      aria-hidden="true"
                    />
                    <div className="space-y-0.5 min-w-0">
                      <div className="font-semibold">
                        Import Conflict Alert (
                        {store.importConflictAlert.conflictedCount} flagged
                        record
                        {store.importConflictAlert.conflictedCount === 1
                          ? ""
                          : "s"}
                        )
                      </div>
                      <div className={APP_MUTED_NOTE}>
                        {store.importConflictAlert.message}
                      </div>
                    </div>
                  </div>
                  <div className={APP_ALERT_ACTIONS}>
                    <button
                      type="button"
                      onClick={() => {
                        const targetSpecies =
                          store.importConflictAlert?.speciesNames[0] ||
                          activeSpeciesName;
                        store.locateConflictsInHerd(targetSpecies);
                        store.dismissImportConflictAlert();
                      }}
                      className="min-h-8 max-w-full px-3 py-1 rounded-lg bg-(--workspace-sage) text-(--workspace-on-sage) text-[11px] font-semibold"
                    >
                      Locate Conflicted Animals
                    </button>
                    <button
                      type="button"
                      onClick={store.dismissImportConflictAlert}
                      className="min-h-8 px-2 text-[11px] underline"
                    >
                      Dismiss
                    </button>
                  </div>
                </div>
              )}

              {/* Contextual Species Switcher Bar inside any Species Workspace */}
              <ActiveSpeciesSwitcher
                route={route}
                activeSpeciesName={activeSpeciesName}
                speciesProfiles={snapshot.speciesProfiles}
                profile={activeSpeciesData.speciesProfile}
                onSelectSpecies={(name) =>
                  store.selectSpeciesWorkspace(name, route)
                }
                onSwitchSpeciesHome={() => setRoute(ROUTES.home)}
              />

              {/* Active Screen Viewport */}
              {route === ROUTES.home ? (
                <RouteErrorBoundary
                  routeKey={`${route}:${activeSpeciesName}`}
                  routeLabel={ROUTE_LABELS.home}
                  onNavigateHome={() => setRoute(ROUTES.home)}
                >
                  <Suspense
                    fallback={<RouteLoadingFallback label={ROUTE_LABELS.home} />}
                  >
                    {ROUTE_VIEWS.home.render(routeContext)}
                  </Suspense>
                </RouteErrorBoundary>
              ) : (
                <RouteErrorBoundary
                  routeKey={`${route}:${activeSpeciesName}`}
                  routeLabel={ROUTE_LABELS[route]}
                  onNavigateHome={() => setRoute(ROUTES.home)}
                >
                  <Suspense
                    fallback={
                      <RouteLoadingFallback label={ROUTE_LABELS[route]} />
                    }
                  >
                    {ROUTE_VIEWS[route].render(routeContext)}
                  </Suspense>
                </RouteErrorBoundary>
              )}
            </>
          )}
        </main>

        {!showGettingStarted && (
          <footer className="hidden md:flex items-center justify-between gap-4 pt-3 pb-1 border-t border-(--workspace-border)/60 text-[11px] text-(--workspace-muted) max-w-7xl mx-auto safe-area-inline mt-5">
            <span>
              Shortcuts:{" "}
              {footerHints.map((hint, index) => (
                <span key={hint.key}>
                  <kbd className="font-mono font-semibold text-(--workspace-ink)">
                    {hint.key}
                  </kbd>{" "}
                  {hint.label}
                  {index < footerHints.length - 1 ? " · " : ""}
                </span>
              ))}
            </span>
            <span className="shrink-0">
              {snapshot.settings.lastBackupMeta?.exportedAtIso
                ? `Last backup: ${new Date(snapshot.settings.lastBackupMeta.exportedAtIso).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" })}`
                : "No backup yet"}
            </span>
            <div className="flex items-center gap-3 shrink-0">
              <a
                href={staticFileHrefFor("privacy.html", import.meta.env.BASE_URL || "/")}
                className={APP_FOOTER_LINK}
              >
                Privacy Policy
              </a>
              {/* The guides are a hideable module (`documentation`): a hidden one must have no door,
                  including this footer button. */}
              {isAppRouteEnabled("documentation") && (
                <button
                  type="button"
                  onClick={() => setShowHelpDocs(true)}
                  className={APP_FOOTER_LINK}
                >
                  <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                  Docs &amp; Species Guides
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowShortcutsHelp(true)}
                className={APP_FOOTER_LINK}
              >
                <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
                Shortcuts (?)
              </button>
            </div>
          </footer>
        )}

        <AppShellModals deps={shellModalDeps} />

        {/* Brief Floating Toast for Keyboard Shortcut Navigation */}
        {shortcutToast && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-16 md:bottom-5 right-4 z-(--z-toast) pointer-events-none bg-(--workspace-surface) border border-(--workspace-sage) text-(--workspace-ink) shadow-lg rounded-xl px-3.5 py-2 text-xs font-medium flex items-center gap-2"
          >
            <kbd className="px-1.5 py-0.5 rounded bg-(--workspace-sage-tint) border border-(--workspace-sage)/40 font-mono text-[11px] font-semibold text-(--workspace-sage)">
              {shortcutToast.key}
            </kbd>
            <span>
              {shortcutToast.label === "Select Herd" ||
              shortcutToast.label === "Keyboard Shortcuts"
                ? `Opened ${shortcutToast.label}`
                : `Navigated to ${shortcutToast.label}`}
            </span>
          </div>
        )}

        <AsyncErrorToastHost
          onOpenDiagnostics={() => setRoute(ROUTES.development)}
          onOpenBackups={openHubDoor ? () => openHubDoor("backup") : undefined}
          isOnSettingsRoute={route === ROUTES.development}
          isOnBackupsRoute={route === ROUTES.importExport}
        />

        {/* Mobile Pocket-First Bottom Navigation Bar (< 768px) */}
        <MobileBottomNav route={route} onNavigate={handlePrimaryNavClick} />
      </div>
    </PlatformBridgeProvider>
  );
}
