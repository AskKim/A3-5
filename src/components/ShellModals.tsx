/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The four app-level dialogs the shell opens (calendar sync, storage
 * recovery, health library, documentation), each loaded only when it is opened.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * These are shell chrome, not routes, so they live beside `src/App.tsx` rather than in
 * `src/components/routes/`. Keeping their lazy declarations here means a dialog can change without
 * editing the boot-locked shell (and its `BOOT_ENTRY_LOCK_CHECKSUMS` hash); `src/App.tsx` imports
 * the four components and keeps only the Suspense/error-boundary wrappers.
 */

import type { ComponentProps } from 'react';

import { lazyNamedRoute } from '../utils/lazyRoute';

export const CalendarSyncConfirmModal = lazyNamedRoute<
  ComponentProps<typeof import('./CalendarIntegrationModals')['CalendarSyncConfirmModal']>
>(
  () => import('./CalendarIntegrationModals'),
  'CalendarSyncConfirmModal',
  'Calendar Sync'
);

export const WipedStorageRecoveryModal = lazyNamedRoute<
  ComponentProps<typeof import('./WipedStorageRecoveryModal')['WipedStorageRecoveryModal']>
>(() => import('./WipedStorageRecoveryModal'), 'WipedStorageRecoveryModal', 'Storage Recovery');

export const HealthReferenceModal = lazyNamedRoute<
  ComponentProps<typeof import('./HealthReferencePanel')['HealthReferenceModal']>
>(() => import('./HealthReferencePanel'), 'HealthReferenceModal', 'Health Reference Library');

export const HelpDocumentationModal = lazyNamedRoute<
  ComponentProps<typeof import('./HelpDocumentationModal')['HelpDocumentationModal']>
>(
  () => import('./HelpDocumentationModal'),
  'HelpDocumentationModal',
  'Documentation & Species Guides'
);

import { ROUTES } from './routes';
import { normalizeCalendarSyncSettings } from '../domain/models';
// Types come through the facade, never the store module: a component that imported it directly
// skipped the seam `verify:facades` exists to keep (and pulled the root shell into the layer check).
import type {
  WorkspaceRoute,
  WorkspaceStore,
  WorkspaceStoreShellOverlayFacade,
} from '../hooks/workspaceStore/storeFacades';
import { RouteErrorBoundary, RouteLoadingFallback } from '../utils/lazyRoute';
import { useAccessibleDialog } from '../utils/useAccessibleDialog';
import { isAppRouteEnabled } from '@app/ModuleHider';
import { ArrowRight, BookOpen, X } from 'lucide-react';
import { Suspense } from 'react';

/** The App bindings the shell modals read: their visibility state, refs and handlers. */
export interface AppShellModalDeps {
  activeSpeciesName: string;
  calendarModuleEnabled: ReturnType<typeof isAppRouteEnabled>;
  healthReferenceSection: 'all' | 'wikis' | 'pdfs' | null;
  setHealthReferenceSection: React.Dispatch<React.SetStateAction<'all' | 'wikis' | 'pdfs' | null>>;
  herdPickerModalRef: React.RefObject<HTMLDivElement | null>;
  isOnline: boolean;
  openHealthReference: ((section?: 'all' | 'pdfs' | 'wikis') => void) | undefined;
  setRoute: (next: WorkspaceRoute) => void;
  shortcutsModalRef: React.RefObject<HTMLDivElement | null>;
  showHelpDocs: boolean;
  setShowHelpDocs: React.Dispatch<React.SetStateAction<boolean>>;
  showHerdSpeciesPicker: boolean;
  setShowHerdSpeciesPicker: React.Dispatch<React.SetStateAction<boolean>>;
  showShortcutsHelp: boolean;
  setShowShortcutsHelp: React.Dispatch<React.SetStateAction<boolean>>;
  snapshot: NonNullable<WorkspaceStore['snapshot']>;
  store: WorkspaceStoreShellOverlayFacade;
  visibleShortcutHelpEntries: ReadonlyArray<{ key: string; label: string; desc: string }>;
}

/** The app-level overlays, moved out of the boot-locked shell verbatim. */
export function AppShellModals({ deps }: { deps: AppShellModalDeps }) {
  const {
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
    visibleShortcutHelpEntries,
  } = deps;
  return (
    <>
{/* Online Google Calendar Confirmation + Automatic Offline .ICS Fallback */}
      {calendarModuleEnabled && store.pendingCalendarSync && (
        <RouteErrorBoundary
          routeKey="calendar-sync-confirm"
          routeLabel="Calendar Sync"
          onNavigateHome={() => store.cancelPendingCalendarSync()}
        >
          <Suspense
            fallback={
              <div className="fixed inset-0 kb-overlay z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center">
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
              <div className="fixed inset-0 kb-overlay z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center">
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
              onReloadSampleData={store.startFreshAfterWipedRecovery}
              onStartOverEmpty={store.startOverEmptyAfterWipedRecovery}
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
              <div className="fixed inset-0 kb-overlay z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center">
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
              <div className="fixed inset-0 kb-overlay z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center">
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
          className="fixed inset-0 kb-overlay z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center"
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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[60vh] overflow-y-auto scrollbar-themed">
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
          className="fixed inset-0 kb-overlay z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center"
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
    </>
  );
}

import { ArrowLeftRight, HelpCircle } from 'lucide-react';
import { useCallback } from 'react';

/** The shell bindings the header overflow menu reads: its open state, the route, and its actions. */
export interface AppHeaderOverflowDeps {
  setShowHelpDocs: React.Dispatch<React.SetStateAction<boolean>>;
  setShowShortcutsHelp: React.Dispatch<React.SetStateAction<boolean>>;
  openImportExportHub: ReturnType<typeof useCallback>;
  route: unknown;
  setRoute: (next: WorkspaceRoute) => void;
  showHeaderMenu: boolean;
  setShowHeaderMenu: React.Dispatch<React.SetStateAction<boolean>>;
}

/** The narrow-phone header overflow menu, moved out of the boot-locked shell verbatim. */
export function AppHeaderOverflowMenu({ deps }: { deps: AppHeaderOverflowDeps }) {
  const {
    openImportExportHub,
    route,
    setRoute,
    setShowHeaderMenu,
    setShowHelpDocs,
    setShowShortcutsHelp,
    showHeaderMenu,
  } = deps;
  return (
<>
          <div
            aria-hidden="true"
            onClick={() => setShowHeaderMenu(false)}
            className="min-[360px]:hidden fixed inset-0 z-40"
          />
          <div
            id="header-more-menu"
            role="group"
            aria-label="More actions"
            className="min-[360px]:hidden fixed top-16 right-3 z-50 w-56 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] shadow-lg p-1.5 space-y-1"
          >
            <button
              type="button"
              onClick={() => {
                setShowHeaderMenu(false);
                setShowHelpDocs(true);
              }}
              className="w-full min-h-[44px] px-3 rounded-lg text-left text-xs font-medium flex items-center gap-2 hover:bg-[var(--workspace-subtle)]"
            >
              <BookOpen className="w-4 h-4 text-[var(--workspace-muted)]" aria-hidden="true" />
              Documentation &amp; Species Guides
            </button>
            <button
              type="button"
              onClick={() => {
                setShowHeaderMenu(false);
                setShowShortcutsHelp(true);
              }}
              className="w-full min-h-[44px] px-3 rounded-lg text-left text-xs font-medium flex items-center gap-2 hover:bg-[var(--workspace-subtle)]"
            >
              <HelpCircle className="w-4 h-4 text-[var(--workspace-muted)]" aria-hidden="true" />
              Keyboard shortcuts
            </button>
            {isAppRouteEnabled(ROUTES.importExport) && (
              <button
                type="button"
                onClick={() => {
                  setShowHeaderMenu(false);
                  if (route === ROUTES.importExport) setRoute(ROUTES.dashboard);
                  else openImportExportHub('all');
                }}
                className="w-full min-h-[44px] px-3 rounded-lg text-left text-xs font-medium flex items-center gap-2 hover:bg-[var(--workspace-subtle)]"
              >
                <ArrowLeftRight className="w-4 h-4 text-[var(--workspace-muted)]" aria-hidden="true" />
                {route === ROUTES.importExport ? 'Back to species' : 'Import / Export Hub'}
              </button>
            )}
          </div>
        </>
  );
}
