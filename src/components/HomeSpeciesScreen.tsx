/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The landing screen: name your workspace on first use, then choose which species you are working in.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Multi-Species Workspace Home Landing Screen (`Home`).
 *
 * Displays first-time Farm/Workspace Name onboarding, optional condensed summary strip,
 * reorderable per-species workspace cards with targeted Due/Overdue Task alerts and
 * Upcoming Birth alerts, and a bottom "Add Species" link into Settings.
 */

import {
  AlertTriangle,
  ArrowLeftRight,
  Check,
  Plus,
  RefreshCw,
  ShieldAlert,
  StickyNote,
} from 'lucide-react';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  buildWithdrawalByAnimalMap,
  evaluateSpeciesActiveWithdrawalsAlert,
  evaluateSpeciesArrivingBabiesAlert,
  evaluateSpeciesCagesOccupancy,
  evaluateSpeciesDueTasksAlert,
  evaluateSpeciesMemoReminderAlert,
  evaluateSpeciesNeedsAttentionAlert,
} from '../domain/alerts';
import { isAppRouteEnabled } from '../app/ModuleHider';
import { FIRST_ANIMAL_DOOR_KEY } from '../domain/models';
import { getSafeSessionStorage } from '../app/ports/storageProbes';
import { countSpeciesTestingRecords, todayDateIso } from '../domain/models';
import { HomeWeekAheadAgenda } from './home/HomeWeekAheadAgenda';
import { HomeSpeciesCard } from './home/HomeSpeciesCard';
import { ALERT_ICON, ALERT_ROW, HEADING, MUTED_XS, ROW_GAP, SAGE_ICON } from './home/homeClasses';
import { DeviceCapabilityCard } from './DeviceCapabilityCard';
import { SampleDataNotice } from './SampleDataNotice';
import type { HomeSpeciesScreenProps } from './home/homeScreenProps';

export type { HomeSpeciesScreenProps };

export function HomeSpeciesScreen({
  snapshot: snapshotProp,
  onOpenSpecies,
  onMoveSpeciesCard,
  onReorderSpeciesCards,
  onSaveWorkspaceName,
  onIgnoreTaskAlerts,
  onClearTaskAlertGroup,
  onDismissMemoAlert,
  dismissedWithdrawalSpecies,
  onDismissWithdrawalAlert,
  onOpenWithdrawalHerd,
  onToggleTaskCompleted,
  onExportTasksToCalendar,
  onNavigateToAddSpecies,
  deviceCapability,
  onApplyLowMemorySettings,
  onOpenSettings,
  onOpenImportExportHub,
  onOpenAllSpeciesMemo,
  onRemoveAllSampleData,
  onRemoveSpeciesSampleData,
  backupStatus: backupStatusProp,
  opfsSupported: opfsSupportedProp,
  onSaveVaultBackup: onSaveVaultBackupProp,
  onSnoozeBackupReminder: onSnoozeBackupReminderProp,
  store,
}: HomeSpeciesScreenProps) {
  const snapshot = snapshotProp ?? store?.snapshot;
  if (!snapshot) {
    throw new Error('HomeSpeciesScreen requires a snapshot or a store with a snapshot.');
  }
  const [updateReady, setUpdateReady] = useState(false);
  const [applyingUpdate, setApplyingUpdate] = useState(false);
  useEffect(() => {
    let inFlight = false;
    let reported = false;
    const check = async () => {
      if (reported || document.visibilityState === 'hidden' || !navigator.onLine || inFlight) return;
      inFlight = true;
      try {
        const base = import.meta.env.BASE_URL || '/';
        const res = await fetch(`${base.endsWith('/') ? base : `${base}/`}build.json?_=${Date.now()}`, { cache: 'no-store' });
        if (!res.ok) return;
        const type = res.headers.get('content-type') || '';
        if (type && !/json|text\/plain/i.test(type)) return;
        const manifest = await res.json();
        if (manifest?.dev === true) return;
        const pick = (v: unknown) => typeof v === 'string' ? (v.trim().split('/').pop() ?? '').split('?')[0] : '';
        const deployedCommit = typeof manifest?.commit === 'string' ? manifest.commit.trim() : '';
        const runningCommit = String(import.meta.env?.VITE_BUILD_COMMIT ?? '').trim();
        const entry = document.querySelector('script[type="module"][src]')?.getAttribute('src');
        const stale =
          (Boolean(deployedCommit) && Boolean(runningCommit) && runningCommit !== 'unknown' && deployedCommit !== runningCommit) ||
          (Boolean(pick(manifest?.entry)) && Boolean(pick(entry)) && pick(manifest?.entry) !== pick(entry));
        if (stale) {
          reported = true;
          setUpdateReady(true);
        }
      } catch {
        // Offline, a captive answer or a missing manifest cannot prove a newer build is served.
      } finally {
        inFlight = false;
      }
    };
    const timer = window.setInterval(() => { void check(); }, 15_000);
    return () => window.clearInterval(timer);
  }, []);
  const applyHomeUpdate = async () => {
    if (applyingUpdate) return;
    setApplyingUpdate(true);
    try {
      for (const reg of await navigator.serviceWorker.getRegistrations()) await reg.unregister();
    } catch {
      // A browser that refuses to unregister the worker still gets the fresh reload below.
    }
    try {
      for (const name of await caches.keys()) {
        if (name === 'pedigree-manual-offline' || name === 'pedigree-share-inbox') continue;
        if (/workbox|precache/i.test(name)) await caches.delete(name);
      }
    } catch {
      // Build-cache cleanup is best effort; keeper rows live in SQLite/IndexedDB, not Cache Storage.
    }
    const url = new URL(window.location.href);
    url.searchParams.set('fresh', String(Date.now()));
    window.location.replace(url.toString());
  };
  const [draggedSpeciesId, setDraggedSpeciesId] = useState<string | null>(null);
  const [dragOverSpeciesId, setDragOverSpeciesId] = useState<string | null>(null);
  const [agendaOpen, setAgendaOpen] = useState(false);
  const [agendaHorizonDays, setAgendaHorizonDays] = useState<7 | 14 | 31>(7);
  const [agendaSpeciesFilter, setAgendaSpeciesFilter] = useState<string>('');
  // The first-run prompt starts empty: a pre-filled "Copper Creek" read like the app had already
  // named the workspace for the keeper.
  const [onboardingWorkspaceName, setOnboardingWorkspaceName] = useState<string>('');
  const [backupSaving, setBackupSaving] = useState(false);
  const [savingFarmName, setSavingFarmName] = useState(false);
  const speciesHeadingRef = useRef<HTMLHeadingElement>(null);
  const [blockedFarmNameKey, setBlockedFarmNameKey] = useState<string | null>(null);
  const lastFarmNameSaveRef = useRef<{ key: string; at: number } | null>(null);
  const farmNameKey = onboardingWorkspaceName.trim() || 'My Workspace';
  const submitFarmName = (name: string) => {
    const now = Date.now();
    const last = lastFarmNameSaveRef.current;
    if (savingFarmName || (last && last.key === name && now - last.at < 400)) return;
    lastFarmNameSaveRef.current = { key: name, at: now };
    setBlockedFarmNameKey(name);
    window.setTimeout(() => setBlockedFarmNameKey((cur) => (cur === name ? null : cur)), 400);
    const result = onSaveWorkspaceName(name);
    if (result && typeof (result as Promise<unknown>).then === 'function') {
      setSavingFarmName(true);
      void Promise.resolve(result).finally(() => setSavingFarmName(false));
    }
  };
  const backupStatus = backupStatusProp ?? store?.backupStatus ?? null;
  const opfsSupported = opfsSupportedProp ?? store?.opfsSupported ?? false;
  const onSaveVaultBackup =
    onSaveVaultBackupProp ??
    (store ? () => store.saveManualOpfsVaultBackup('Home banner 1-click save') : undefined);
  const onSnoozeBackupReminder =
    onSnoozeBackupReminderProp ??
    (store ? (hours?: number) => store.snoozeBackupReminder(hours) : undefined);
  const backupSnoozed =
    (snapshot.settings.backupReminderSnoozedUntilMs ?? 0) > Date.now();
  const showHomeBackupNotice = Boolean(
    backupStatus &&
      (backupStatusProp
        ? backupStatus.showDismissibleBanner
        : backupStatus.hasRealData && backupStatus.needsReminder && !backupSnoozed)
  );
  const handleSaveVaultBackup = () => {
    if (backupSaving || !onSaveVaultBackup) return;
    setBackupSaving(true);
    void Promise.resolve(onSaveVaultBackup())
      .catch(() => undefined)
      .finally(() => setBackupSaving(false));
  };

  const onboardingInputId = useId();
  const today = todayDateIso();
  const showOnboarding = !snapshot.settings.workspaceNameOnboarded;
  const sampleCountBySpecies = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const sp of snapshot.speciesProfiles) {
      const count = countSpeciesTestingRecords(snapshot, sp.name);
      if (count > 0) counts[sp.name.trim().toLowerCase()] = count;
    }
    return counts;
  }, [snapshot]);

  const ignoredTaskIdSet = useMemo(
    () => new Set(snapshot.settings.ignoredTaskIds || []),
    [snapshot.settings.ignoredTaskIds]
  );

  // A chore stays on Home after its animal is sold, archived or deleted; the row marks the animal.
  const activeTasks = snapshot.tasks;

  // Chores are the `tasks` module's records, and every home control below opens that screen. With
  // the module hidden the list cannot be reached, so its count and its due/overdue alert leave the
  // home screen too instead of advertising a screen that is switched off.
  const tasksEnabled = isAppRouteEnabled('tasks');
  const breedingEnabled = isAppRouteEnabled('breeding');
  const dashboardEnabled = isAppRouteEnabled('dashboard');
  const herdEnabled = isAppRouteEnabled('herd');

  const totalWorkspaceRecords =
    snapshot.animals.length +
    (snapshot.animalPhotos?.length ?? 0) +
    snapshot.breedings.length +
    snapshot.cages.length +
    snapshot.tasks.length +
    snapshot.careLogs.length +
    snapshot.shows.length;

  const withdrawalByAnimalId = useMemo(
    () => buildWithdrawalByAnimalMap(snapshot.careLogs, { todayIso: today }),
    [snapshot.careLogs, today]
  );

  const dismissedWithdrawalKeySet = useMemo(
    () =>
      new Set(
        (dismissedWithdrawalSpecies || [])
          .map((s) => s.trim().toLowerCase())
          .filter(Boolean)
      ),
    [dismissedWithdrawalSpecies]
  );

  const speciesAlertRows = useMemo(
    () =>
      snapshot.speciesProfiles.map((sp) => {
        const spKey = sp.name.trim().toLowerCase();
        const rawCleared = snapshot.settings.dismissedTaskGroupKeys?.[spKey];
        const dueAlert = evaluateSpeciesDueTasksAlert(activeTasks, sp.name, {
          todayIso: today,
          ignoredTaskIds: ignoredTaskIdSet,
          clearedGroupSignature: typeof rawCleared === 'string' ? rawCleared : undefined,
        });
        const dueTasks = dueAlert.tasks;
        const dueTaskIds = dueTasks.map((t) => t.id);
        const legacyDismissed = Array.isArray(rawCleared) ? new Set(rawCleared) : null;
        const showDueTaskAlert =
          tasksEnabled &&
          dueAlert.shouldShow &&
          (!legacyDismissed || dueTaskIds.some((id) => !legacyDismissed.has(id)));

        const arrivingAlert = evaluateSpeciesArrivingBabiesAlert(snapshot.breedings, sp, {
          todayIso: today,
        });
        const attentionAlert = evaluateSpeciesNeedsAttentionAlert(snapshot.animals, sp.name);
        const withdrawalAlert = evaluateSpeciesActiveWithdrawalsAlert(
          snapshot.animals,
          snapshot.careLogs,
          sp.name,
          {
            todayIso: today,
            withdrawalByAnimalId,
            dismissedSpeciesKeys: dismissedWithdrawalKeySet,
          }
        );
        // The reminder opens the memo screen, so it is part of that module's surface: with `memo`
        // hidden the pad cannot be reached, and a reminder whose "Open Pad" lands on All Species is
        // worse than no reminder. Suppressed here rather than at the button, so the row carries the
        // same answer everywhere it is read.
        const memoAlertRaw = evaluateSpeciesMemoReminderAlert(sp, {
          dismissedSignature: snapshot.settings.dismissedMemoAlertSignatures?.[spKey],
        });
        const memoAlert = isAppRouteEnabled('memo')
          ? memoAlertRaw
          : { ...memoAlertRaw, shouldShow: false };
        const cagesOccupancy = evaluateSpeciesCagesOccupancy(
          snapshot.cages,
          snapshot.animals,
          sp.name
        );

        return {
          sp,
          dueAlert,
          dueTasks,
          dueTaskIds,
          showDueTaskAlert,
          arrivingAlert,
          attentionAlert,
          withdrawalAlert,
          memoAlert,
          cagesOccupancy,
        };
      }),
    [
      snapshot.speciesProfiles,
      snapshot.settings.dismissedTaskGroupKeys,
      snapshot.settings.dismissedMemoAlertSignatures,
      snapshot.breedings,
      snapshot.animals,
      snapshot.cages,
      snapshot.careLogs,
      activeTasks,
      today,
      ignoredTaskIdSet,
      withdrawalByAnimalId,
      dismissedWithdrawalKeySet,
      tasksEnabled,
    ]
  );

  const handleDropOnCard = (targetId: string) => {
    if (!draggedSpeciesId || draggedSpeciesId === targetId) {
      setDraggedSpeciesId(null);
      setDragOverSpeciesId(null);
      return;
    }
    const ids = snapshot.speciesProfiles.map((sp) => sp.id);
    const fromIdx = ids.indexOf(draggedSpeciesId);
    const toIdx = ids.indexOf(targetId);
    if (fromIdx !== -1 && toIdx !== -1) {
      const nextIds = [...ids];
      const [moved] = nextIds.splice(fromIdx, 1);
      nextIds.splice(toIdx, 0, moved);
      onReorderSpeciesCards(nextIds);
    }
    setDraggedSpeciesId(null);
    setDragOverSpeciesId(null);
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Slim sample bar: not dismissible; Delete dropdown removes per species or all. */}
      <SampleDataNotice snapshot={snapshot} slim onRemoveAllSampleData={onRemoveAllSampleData} onRemoveSpeciesSampleData={onRemoveSpeciesSampleData} />
      {updateReady && (
        <div
          role="status"
          aria-live="polite"
          className="bg-(--workspace-sage-tint) border border-(--workspace-sage) text-(--workspace-ink) rounded-xl px-4 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2.5"
        >
          <div className="flex items-start gap-2 min-w-0">
            <RefreshCw className="w-4 h-4 text-(--workspace-sage) shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <div className="font-semibold">App Update Ready</div>
              <div className="text-(--workspace-muted)">
                A newer version of The Free Pedigree Project is ready. Apply now to reload cleanly across open tabs.
              </div>
            </div>
          </div>
          <button
            type="button"
            disabled={applyingUpdate}
            onClick={() => void applyHomeUpdate()}
            className="min-h-11 max-w-full px-3 py-1 rounded-lg bg-(--workspace-sage) text-(--workspace-on-sage) text-[11px] font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {applyingUpdate ? 'Applying Update...' : 'Apply Update & Reload'}
          </button>
        </div>
      )}
      {/* Workspace title header. The page title comes first, then the pre-alpha notice. (ALLSPECIES-HEADER-ORDER-1) */}
      <section className="space-y-3.5">
        <div className="space-y-1.5 max-w-2xl">
          <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-balance pt-1">
            {snapshot.settings.workspaceName || 'My Workspace'}
          </h2>
          {/* Early-testing warning: always on home, daily use included — never gated
              to first run. Plain keeper language, strongly worded. */}
          <div
            role="note"
            className="flex items-center gap-2 px-2.5 py-2 rounded-xl bg-[var(--workspace-terracotta-tint)] border-2 border-[var(--workspace-terracotta)] text-[13px] leading-snug text-[var(--workspace-ink)]"
          >
            <AlertTriangle
              className="w-4 h-4 text-[var(--workspace-terracotta)] mt-0.5 shrink-0"
              aria-hidden="true"
            />
            <span>
              <strong>Early testing, not finished.</strong> Your own animals? Bad idea.
              Keep backups; never your only copy.
            </span>
          </div>
        </div>
      </section>

      {/* Multi-Species Week-Ahead Workspace Agenda (All Added Species) */}
      {tasksEnabled && snapshot.speciesProfiles.length > 0 && (
        <HomeWeekAheadAgenda
          v={[
            snapshot,
            store,
            breedingEnabled,
            dashboardEnabled,
            today,
            agendaOpen,
            setAgendaOpen,
            agendaHorizonDays,
            setAgendaHorizonDays,
            agendaSpeciesFilter,
            setAgendaSpeciesFilter,
            onOpenSpecies,
            onToggleTaskCompleted, onExportTasksToCalendar,
          ]} />
      )}

      {/* First-Time Workspace / Farm Name Onboarding Prompt */}
      {showOnboarding && (
        <section
          aria-label="Set Your Farm Name"
          className="bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)] rounded-2xl p-4 sm:p-5 space-y-3"
        >
          <div className="space-y-1">
            <h2 className={HEADING}>
              Welcome — Name Your Farm
            </h2>
            <p className={MUTED_XS}>
              This name appears on your dashboard and printed pedigrees. You can change it
              anytime in Settings.
            </p>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitFarmName(farmNameKey);
            }}
            className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
          >
            <label htmlFor={onboardingInputId} className="sr-only">
              Farm / Rabbitry Name
            </label>
            <input
              id={onboardingInputId}
              type="text"
              placeholder="e.g. Willow Creek Rabbitry"
              value={onboardingWorkspaceName}
              onChange={(e) => setOnboardingWorkspaceName(e.target.value)}
              className="flex-1 min-w-0 min-h-[42px] px-3.5 py-2 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-sm"
            />
            <div className="flex flex-wrap items-center gap-2 max-w-full">
              <button
                type="submit"
                disabled={savingFarmName || blockedFarmNameKey === farmNameKey}
                aria-busy={savingFarmName || blockedFarmNameKey === farmNameKey}
                className="min-h-[42px] max-w-full px-4 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60"
              >
                <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Save Farm Name</span>
              </button>
            </div>
          </form>
        </section>
      )}


      {/*
        EMPTY-HOME-CTA-1: on an empty herd, raise the one action above the notices so the
        "Register your first animal" button is visible without scrolling at 390 x 844. The intro
        and summary stay above it and still leave the button on the first screen.
      */}
      {snapshot.animals.length === 0 &&
        snapshot.speciesProfiles.length > 0 &&
        isAppRouteEnabled('herd') && (
        <section
          className="bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)] rounded-2xl p-3 sm:p-4 space-y-2"
        >
          <h2 className={HEADING}>Start your herd</h2>
          <button
            type="button"
            onClick={() => {
              const speciesName = snapshot.speciesProfiles[0].name;
              try {
                getSafeSessionStorage()?.setItem(FIRST_ANIMAL_DOOR_KEY, speciesName);
              } catch {
                // Blocked storage: the herd keeps its own Register button, so nothing is lost.
              }
              onOpenSpecies(speciesName, 'herd');
            }}
            className="min-h-[44px] px-5 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold"
          >
            Register your first animal
          </button>
        </section>
      )}

      {/* Reorderable Species Hub Cards Grid. It sits below the title, intro and summary, start-herd
          card, notices and first-run doors, with Add Species and Import/Export below the cards at
          every width (ALLSPECIES-HEADER-ORDER-1). DOM order matches the visual order so keyboard
          focus does not jump around the page. */}
      <section className="space-y-3">
        <div className={ROW_GAP}>
          <h2
            ref={speciesHeadingRef}
            tabIndex={-1}
            className="font-display text-xl font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--workspace-sage)] rounded"
          >
            Species ({snapshot.speciesProfiles.length})
          </h2>
          <span className="text-xs text-[var(--workspace-muted)]">
            Jump in below · scroll for more · arrows sort
          </span>
        </div>

        {!speciesAlertRows.length && (
          <p className={MUTED_XS}>No species yet; add one.</p>
        )}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {speciesAlertRows.map((row, index) =>
            HomeSpeciesCard(
              row,
              index,
              snapshot.speciesProfiles.length,
              sampleCountBySpecies[row.sp.name.trim().toLowerCase()] ?? 0,
              draggedSpeciesId,
              dragOverSpeciesId,
              () => setDraggedSpeciesId(row.sp.id),
              () => setDragOverSpeciesId(row.sp.id),
              () => setDragOverSpeciesId(null),
              () => handleDropOnCard(row.sp.id),
              () => {
                setDraggedSpeciesId(null);
                setDragOverSpeciesId(null);
              },
              dashboardEnabled,
              breedingEnabled,
              herdEnabled,
              snapshot,
              onOpenSpecies,
              onMoveSpeciesCard,
              onClearTaskAlertGroup,
              onIgnoreTaskAlerts,
              onOpenWithdrawalHerd, onDismissWithdrawalAlert,
              onDismissMemoAlert,
            )
          )}
        </div>

        {/* Add Species & Import/Export Hub CTAs below all species cards */}
        <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onNavigateToAddSpecies}
            className="w-full min-h-[48px] px-5 py-3 rounded-2xl border border-dashed border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:border-[var(--workspace-sage)] hover:bg-[var(--workspace-subtle)]/50 text-xs font-semibold text-[var(--workspace-ink)] inline-flex items-center justify-center gap-2 transition-colors"
          >
            <Plus className={SAGE_ICON} aria-hidden="true" />
            Add Species (Configure Livestock &amp; Prefix in Settings)
          </button>

          {onOpenImportExportHub && (
            <button
              type="button"
              onClick={() => onOpenImportExportHub('all')}
              className="w-full min-h-[48px] px-5 py-3 rounded-2xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:border-[var(--workspace-sage)] hover:bg-[var(--workspace-subtle)]/50 text-xs font-semibold text-[var(--workspace-ink)] inline-flex items-center justify-center gap-2 transition-colors"
            >
              <ArrowLeftRight className={SAGE_ICON} aria-hidden="true" />
              Open Import / Export
            </button>
          )}
        </div>
      </section>
      {/* Secondary workspace intro and summary. It sits directly after the title header and
          pre-alpha notice, above the start-herd card, notices and species cards, so
          "Choose a livestock species below..." reads true and Tab moves down the page in order. */}
      <section className="space-y-3.5">
        <div className="space-y-1.5 max-w-2xl">
          {(showOnboarding || snapshot.animals.length === 0) && (<>
          <div className="space-y-0.5">
            <p className={MUTED_XS}>
              The Free Pedigree Project &mdash; Multi-Species Management System
            </p>
            <p className={MUTED_XS}>
              100% local app ownership — offline-first with zero cloud lock-in.
            </p>
          </div>
          <p className="text-sm text-[var(--workspace-muted)]">
            Choose a livestock species to open its isolated workspace hub, manage records, or
            reorder cards to match your daily task route.
          </p></>)}
          {isAppRouteEnabled('memo') && onOpenAllSpeciesMemo && (
            <button
              type="button"
              onClick={onOpenAllSpeciesMemo}
              className="hs-allmemo min-h-[44px] px-4 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center gap-2"
            >
              <StickyNote className="w-4 h-4" aria-hidden="true" />
              Open All Species Memo Pad
            </button>
          )}
        </div>
      </section>

      <section aria-label="Home notices" className="flex flex-col gap-2">
        {showHomeBackupNotice && backupStatus && (
          <div
            role="status"
            aria-label="Backup reminder"
            className="rounded-xl border border-[var(--workspace-terracotta)] bg-[var(--workspace-terracotta-tint)] px-3 py-2 text-xs flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className={ALERT_ROW}>
              <ShieldAlert
                className={ALERT_ICON}
                aria-hidden="true"
              />
              <p
                className="font-semibold leading-snug text-[var(--workspace-ink)]"
                title={backupStatus.detail}
              >
                {backupStatus.headline}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 sm:shrink-0">
              {opfsSupported && onSaveVaultBackup && (
                <button
                  type="button"
                  disabled={backupSaving}
                  aria-busy={backupSaving}
                  onClick={handleSaveVaultBackup}
                  className="min-h-[48px] px-3 py-1 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-[11px] font-semibold whitespace-nowrap disabled:opacity-60"
                >
                  {backupSaving ? 'Saving...' : 'Save a backup'}
                </button>
              )}
              {onOpenImportExportHub && (
                <button
                  type="button"
                  onClick={() => onOpenImportExportHub('backup')}
                  className="min-h-[48px] px-3 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-[11px] font-semibold whitespace-nowrap"
                >
                  Open Backups
                </button>
              )}
              {onSnoozeBackupReminder && (
                <button
                  type="button"
                  onClick={() => void onSnoozeBackupReminder(24)}
                  className="min-h-[48px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-[11px] font-medium whitespace-nowrap"
                >
                  Remind me in 24 hours
                </button>
              )}
            </div>
          </div>
        )}


        {/* Device Capability Onboarding & Low-Memory Protection Box: shown with Getting Started only. */}
        {deviceCapability && showOnboarding && (
          <DeviceCapabilityCard
            location="home"
            controller={deviceCapability}
            settings={snapshot.settings}
            totalWorkspaceRecords={totalWorkspaceRecords}
            isOnboardingActive={showOnboarding}
            onApplyLowMemorySettings={onApplyLowMemorySettings}
            onOpenSettings={onOpenSettings}
          />
        )}
      </section>

      <footer className="text-xs text-[var(--workspace-muted)]">
        Your records stay on this device; export anytime from Import / Export. Rescue tools live under Developer in Settings.
      </footer>
    </div>
  );
}
