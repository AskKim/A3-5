/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Three-step Getting Started screen: name the workspace, pick species, then choose an
 * empty workspace, sample herd or import. Pure presentation; `completeGettingStarted`
 * owns the write and optional sample seed. Sample counts load lazily and the tier budget
 * comes from the device-capability controller.
 */

import {
  ArrowLeft,
  ArrowRight,
  Check,
  Database,
  FolderInput,
  Sprout,
  Upload,
} from 'lucide-react';
import { type ComponentProps, Suspense, useCallback, useEffect, useId, useRef, useState } from 'react';
import { type WorkspaceSettings, type WorkspaceSnapshot } from '../domain/models';
import { SLUG_NON_ALNUM_PATTERN } from '../domain/inputSanitization';
import {
  DEFAULT_WORKSPACE_NAME,
  evaluateSampleSizeBudget,
  type GettingStartedSaveOutcome,
} from '../domain/onboarding';
import { clearFormDraft, readFormDraft, writeFormDraft } from '../domain/models/helpers';
import type { DeviceCapabilityController } from '../app/ports/deviceCapabilityDetector';
import { isAppRouteEnabled } from '../app/ModuleHider';
import { usePlatformBridge } from '../app/PlatformBridgeContext';
import { shouldShowInstallReminder, usePWAInstall } from '../app/ports/storageProtection';
import { UI_YIELD_MS } from '@utils/timingConstants';
import { InlineChunkBoundary, retryableLazyNamedRoute } from '@utils/lazyRoute';
import { DeviceCapabilityCard } from './DeviceCapabilityCard';
import { WelcomeBackPanel } from './WelcomeBackPanel';

/** Install offer, loaded only on its step. */
const PwaInstallBanner = retryableLazyNamedRoute<
  ComponentProps<typeof import('./PwaInstallBanner')['PwaInstallBanner']>
>(() => import('./PwaInstallBanner'), 'PwaInstallBanner', 'Install Offer');

const SHARED_CLASS_1 = 'min-h-[44px] px-4 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50';
const SHARED_CLASS_2 = 'block text-[11px] text-[var(--workspace-muted)] mt-0.5';
const SHARED_CLASS_3 = 'flex flex-wrap items-center gap-2 text-sm font-semibold';
const SHARED_CLASS_4 = 'text-[11px] text-[var(--workspace-muted)]';
const SHARED_CLASS_5 = 'border-[var(--workspace-sage)] bg-[var(--workspace-sage-tint)]';
const SHARED_CLASS_6 = 'border-[var(--workspace-border)]';

export interface GettingStartedChoice {
  workspaceName: string;
  speciesNames: string[];
  mode: 'sample' | 'empty' | 'import';
}

export interface GettingStartedScreenProps {
  snapshot: WorkspaceSnapshot;
  /** Shell save-failure message shown at the button and banner. */
  errorMessage?: string | null;
  deviceCapability?: DeviceCapabilityController;
  onComplete: (
    choice: GettingStartedChoice
  ) => GettingStartedSaveOutcome | Promise<GettingStartedSaveOutcome>;
  onOpenImport: () => void;
  onApplyLowMemorySettings?: (patch: Partial<WorkspaceSettings>) => void;
  onOpenSettings?: () => void;
}

interface SampleEstimate {
  speciesName: string;
  animals: number;
  records: number;
}

// Step 1 names the stage; the Name field keeps the shortest label so no wording repeats.
const STEP_LABELS = ['Farm', 'Species', 'Start'] as const;

/** Sentence under the step 1 heading: asks for the farm name and says where it appears. */
const STEP_ONE_EXPLANATION =
  'Name your farm so it appears on the All Species Home screen and printed pedigrees, and you can change it any time in Settings.';

/** Sentence used when browser storage cannot hold the setup write. */
const FIRST_RUN_STORAGE_FULL_SENTENCE =
  'Could not save your workspace to browser storage — storage is full. Free some space, or export a backup, then try again.';

function speciesKey(name: string): string {
  return name.trim().toLowerCase();
}

function defaultSpeciesNames(profiles: WorkspaceSnapshot['speciesProfiles']): string[] {
  const rabbit = profiles.find((sp) => speciesKey(sp.name) === 'rabbit');
  return [rabbit?.name ?? profiles[0]?.name ?? 'Rabbit'];
}

export function GettingStartedScreen({
  snapshot,
  errorMessage,
  deviceCapability,
  onComplete,
  onOpenImport,
  onApplyLowMemorySettings,
  onOpenSettings,
}: GettingStartedScreenProps) {
  // Restore half-finished onboarding after a refresh.
  const [restoredDraft] = useState(() =>
    readFormDraft<{ step: 1 | 2 | 3; workspaceName: string; selected: string[]; mode: 'sample' | 'empty' | 'import' }>(
      'getting-started'
    )
  );
  const [step, setStep] = useState<1 | 2 | 3>(restoredDraft?.step ?? 1);
  const [storageFullRefusal, setStorageFullRefusal] = useState(false);
  const [welcomeBackOpen, setWelcomeBackOpen] = useState(false);
  const welcomeBackTriggerRef = useRef<HTMLButtonElement | null>(null);
  const welcomeBackWasOpenRef = useRef(false);
  const [workspaceName, setWorkspaceName] = useState(restoredDraft?.workspaceName ?? '');
  const [selected, setSelected] = useState<string[]>(
    () =>
      restoredDraft?.selected?.filter(Boolean).length
        ? restoredDraft.selected.filter(Boolean)
        : defaultSpeciesNames(snapshot.speciesProfiles)
  );
  // Default to the sample card per Kim's 2026-12-14 ruling; only an over-budget device falls back to empty.
  const [mode, setMode] = useState<'sample' | 'empty' | 'import'>(restoredDraft?.mode ?? 'sample');
  const [estimates, setEstimates] = useState<Record<string, SampleEstimate> | null>(null);
  const [estimatesComplete, setEstimatesComplete] = useState(false);
  // Read ticked species from this ref because the keeper can toggle them while counts build.
  const selectedRef = useRef(selected);
  selectedRef.current = selected;
  const [busy, setBusy] = useState(false);
  const nameInputId = useId();
  const headingRef = useRef<HTMLHeadingElement | null>(null);
  const sectionRef = useRef<HTMLElement | null>(null);
  const activeBridge = usePlatformBridge();
  const isNativeBridge = activeBridge.getCapabilities().hasNativeBridge;
  const { canPromptInstall, isInstalled, isIos, promptInstall } = usePWAInstall();
  const showSetupInstallOffer = shouldShowInstallReminder(
    isNativeBridge,
    isInstalled,
    canPromptInstall,
    isIos
  );
  const setupHistoryInitializedRef = useRef(false);
  const pendingHistoryBackRef = useRef(false);

  const profiles = snapshot.speciesProfiles;

  // Sample sizes come from the seeding builder, loaded lazily for this workspace's species.
  const speciesSignature = profiles.map((sp) => sp.name).join('|');
  const estimatesStartedRef = useRef(false);
  // Warm the lazy sample builder while the keeper types; nothing is built here.
  useEffect(() => {
    void import('../domain/sampleData').catch(() => undefined);
  }, []);
  // Only unmount stops the count run; step changes must not cut it short.
  const unmountedRef = useRef(false);
  useEffect(() => {
    unmountedRef.current = false;
    return () => {
      unmountedRef.current = true;
    };
  }, []);
  useEffect(() => {
    if (step < 2 || estimatesStartedRef.current) return;
    estimatesStartedRef.current = true;
    const speciesNames = speciesSignature.split('|').filter(Boolean);
    // Ticked species build first so the total is ready after one build.
    const chosen = new Set(selectedRef.current.map(speciesKey));
    const ordered = [
      ...speciesNames.filter((name) => chosen.has(speciesKey(name))),
      ...speciesNames.filter((name) => !chosen.has(speciesKey(name))),
    ];
    void (async () => {
      try {
        const { buildSampleDataForSpecies } = await import('../domain/sampleData');
        const next: Record<string, SampleEstimate> = {};
        for (const name of ordered) {
          if (unmountedRef.current) return;
          const bundle = buildSampleDataForSpecies(name);
          next[speciesKey(name)] = bundle
            ? {
                speciesName: name,
                animals: bundle.animals.length,
                records:
                  bundle.animals.length +
                  bundle.animalPhotos.length +
                  bundle.cages.length +
                  bundle.breedings.length +
                  bundle.tasks.length +
                  bundle.careLogs.length +
                  bundle.shows.length +
                  bundle.woolHarvests.length +
                  // Feed rows count only when the module is on.
                  (isAppRouteEnabled('feed')
                    ? bundle.feedBatches.length + bundle.feedAllocations.length
                    : 0),
              }
            : { speciesName: name, animals: 0, records: 0 };
          // Publish the partial map, then yield so rows can paint.
          setEstimates({ ...next });
          await new Promise((resolve) => setTimeout(resolve, UI_YIELD_MS));
        }
        if (!unmountedRef.current) setEstimatesComplete(true);
      } catch {
        // Unreadable storage estimates show empty counts.
        if (!unmountedRef.current) {
          setEstimates({});
          setEstimatesComplete(true);
        }
      }
    })();
  }, [speciesSignature, step]);

  // Focus without moving the page, then scroll the new step to its top under the sticky header; step 1 stays put.
  useEffect(() => {
    // Step 1 is already at the top, so focusing it would only draw its outline.
    if (step === 1) return;
    headingRef.current?.focus({ preventScroll: true });
    sectionRef.current?.scrollIntoView({ block: 'start' });
  }, [step]);

  // Return focus to the opener after the welcome-back step.
  useEffect(() => {
    if (welcomeBackWasOpenRef.current && !welcomeBackOpen) {
      welcomeBackTriggerRef.current?.focus({ preventScroll: true });
    }
    welcomeBackWasOpenRef.current = welcomeBackOpen;
  }, [welcomeBackOpen]);

  const selectedEstimates = selected
    .map((name) => estimates?.[speciesKey(name)])
    .filter((estimate): estimate is SampleEstimate => Boolean(estimate));
  const sampleRecords = selectedEstimates.reduce((sum, estimate) => sum + estimate.records, 0);
  const sampleAnimals = selectedEstimates.reduce((sum, estimate) => sum + estimate.animals, 0);
  // Pending until every ticked species has a count.
  const estimatesPending =
    estimates === null ||
    (!estimatesComplete && selected.some((name) => !estimates[speciesKey(name)]));
  const maxRecommendedRecords =
    deviceCapability?.assessment.definition.maxRecommendedRecords ?? null;
  const tier = deviceCapability?.assessment.tier;
  const sampleBudget = evaluateSampleSizeBudget(
    estimatesPending ? 0 : sampleRecords,
    maxRecommendedRecords
  );
  const sampleOverBudget = !estimatesPending && sampleBudget.overBudget;

  useEffect(() => {
    // A sample this device cannot hold must fall back to empty.
    if (sampleOverBudget) setMode((prev) => (prev === 'sample' ? 'empty' : prev));
  }, [sampleOverBudget]);
  // An unreadable count also falls back to empty.
  const sampleUnmeasurable =
    estimatesComplete && selected.some((name) => !estimates?.[speciesKey(name)]);
  useEffect(() => {
    if (sampleUnmeasurable) setMode((prev) => (prev === 'sample' ? 'empty' : prev));
  }, [sampleUnmeasurable]);

  // Card words name the default choice; an over-budget device defaults to empty.
  const defaultMode: 'sample' | 'empty' =
    sampleOverBudget || sampleUnmeasurable ? 'empty' : 'sample';
  const acceptDefaultLabel =
    step === 1 || step === 2
      ? 'Keep default'
      : defaultMode === 'empty'
          ? 'Finish with empty workspace'
          : 'Finish with sample herd';
  const acceptDefaultDisabled =
    busy || (step === 3 && (estimatesPending || selected.length === 0));
  // SHAPE7-ACCEPT-DEFAULT-1: after choosing Add your first animal, the sample shortcut is inert.
  const sampleShortcutOff = step === 3 && mode === 'empty' && defaultMode === 'sample';

  const toggleSpecies = (name: string) => {
    setSelected((prev) => {
      const key = speciesKey(name);
      if (prev.some((entry) => speciesKey(entry) === key)) {
        // At least one species must stay selected.
        if (prev.length === 1) return prev;
        return prev.filter((entry) => speciesKey(entry) !== key);
      }
      return [...prev, name];
    });
  };

  const keepOnlySmallSample = () => {
    // Unknown counts sort last so trimming keeps measured species first.
    const sorted = [...selected].sort((a, b) => {
      const left = estimates?.[speciesKey(a)]?.records ?? Number.POSITIVE_INFINITY;
      const right = estimates?.[speciesKey(b)]?.records ?? Number.POSITIVE_INFINITY;
      return left - right;
    });
    const smallest = sorted[0];
    if (!smallest) return;
    setSelected([smallest]);
    // Return to the sample when trimming makes it fit.
    const smallestRecords = estimates?.[speciesKey(smallest)]?.records;
    if (
      smallestRecords !== undefined &&
      !evaluateSampleSizeBudget(smallestRecords, maxRecommendedRecords).overBudget
    ) {
      setMode('sample');
    }
  };

  useEffect(() => {
    if (step === 1 && !workspaceName && mode === 'sample') {
      clearFormDraft('getting-started');
      return;
    }
    writeFormDraft('getting-started', { step, workspaceName, selected, mode });
  }, [step, workspaceName, selected, mode]);

  const pushSetupHistoryEntry = useCallback(
    (targetStep: 1 | 2 | 3) => {
      if (isNativeBridge || typeof window === 'undefined') return;
      try {
        const currentState =
          window.history.state && typeof window.history.state === 'object'
            ? (window.history.state as Record<string, unknown>)
            : {};
        window.history.pushState(
          { ...currentState, pedigreeSetupStep: targetStep },
          '',
          window.location.href
        );
      } catch {
        // Ignore history restriction; Back still moves one step.
      }
    },
    [isNativeBridge]
  );

  // Restored drafts get one history entry per step above 1 so Back stays in the wizard.
  useEffect(() => {
    if (setupHistoryInitializedRef.current) return;
    setupHistoryInitializedRef.current = true;
    if (isNativeBridge || typeof window === 'undefined') return;
    const currentState =
      window.history.state && typeof window.history.state === 'object'
        ? (window.history.state as Record<string, unknown>)
        : {};
    const recordedStep = currentState.pedigreeSetupStep;
    if (step > 1 && recordedStep === step) return;
    if ('pedigreeSetupStep' in currentState) {
      const nextState = { ...currentState };
      delete nextState.pedigreeSetupStep;
      try {
        window.history.replaceState(nextState, '', window.location.href);
      } catch {
        // Ignore history restriction.
      }
    }
    for (let next = 2; next <= step; next += 1) {
      pushSetupHistoryEntry(next as 1 | 2 | 3);
    }
  }, [isNativeBridge, pushSetupHistoryEntry, step]);

  const advanceToStep = (targetStep: 1 | 2 | 3) => {
    if (targetStep <= step) return;
    setStep(targetStep);
    pushSetupHistoryEntry(targetStep);
  };

  const stepBack = useCallback((): boolean => {
    if (busy) return true;
    if (step <= 1) return false;
    const previousStep = (step - 1) as 1 | 2 | 3;
    if (!isNativeBridge && typeof window !== 'undefined') {
      const state = window.history.state as { pedigreeSetupStep?: unknown } | null;
      if (state && state.pedigreeSetupStep === step) {
        setStep(previousStep);
        pendingHistoryBackRef.current = true;
        try {
          window.history.back();
        } catch {
          // History call blocked; keep the step change.
          pendingHistoryBackRef.current = false;
        }
        return true;
      }
    }
    setStep(previousStep);
    return true;
  }, [busy, isNativeBridge, step]);

  useEffect(() => {
    if (isNativeBridge || typeof window === 'undefined') return;
    const onSetupPopState = (event: PopStateEvent) => {
      if (pendingHistoryBackRef.current) {
        pendingHistoryBackRef.current = false;
        return;
      }
      const state = event.state as { pedigreeSetupStep?: unknown } | null;
      const nextStep = state?.pedigreeSetupStep;
      if (nextStep === 2 || nextStep === 3) {
        setStep(nextStep);
        return;
      }
      setStep((current) => (current === 1 ? current : 1));
    };
    window.addEventListener('popstate', onSetupPopState);
    return () => window.removeEventListener('popstate', onSetupPopState);
  }, [isNativeBridge]);

  useEffect(() => {
    if (step <= 1) return;
    return activeBridge.registerBackHandler(() => stepBack(), 20);
  }, [activeBridge, step, stepBack]);

  const finishOnboarding = async (chosenMode: 'sample' | 'empty' | 'import') => {
    if (busy) return;
    setBusy(true);
    setStorageFullRefusal(false);
    try {
      const outcome = await onComplete({
        workspaceName: workspaceName.trim() || DEFAULT_WORKSPACE_NAME,
        speciesNames: selected,
        mode: chosenMode,
      });
      if (outcome === 'storage-full') {
        setStorageFullRefusal(true);
        return;
      }
      if (outcome === 'failed') return;
      clearFormDraft('getting-started');
      if (chosenMode === 'import') onOpenImport();
    } finally {
      setBusy(false);
    }
  };

  const acceptCardDefault = () => {
    if (busy) return;
    if (step === 1) {
      // Accept the default name and move on.
      setWorkspaceName('');
      advanceToStep(2);
      return;
    }
    if (step === 2) {
      // Accept the default species and move on.
      setSelected(defaultSpeciesNames(profiles));
      advanceToStep(3);
      return;
    }
    if (estimatesPending || selected.length === 0) return;
    if (mode === 'empty' && defaultMode === 'sample') return;
    // Accept the default start mode and finish.
    setMode(defaultMode);
    void finishOnboarding(defaultMode);
  };

  const focusSaveFailureBanner = () => {
    const banner = document.querySelector<HTMLElement>('[data-save-failure-banner]');
    if (!banner) return;
    banner.scrollIntoView?.({ block: 'center' });
    banner.focus();
  };

  const closeWelcomeBack = () => setWelcomeBackOpen(false);

  // SETUP-HEADING-STACK-1: step 1 uses one page heading and one sentence; steps 2 and 3 keep step headings.
  const stepHeading = step === 2 ? 'Choose your species' : 'Choose how to start';
  return (
    <section
      ref={sectionRef}
      aria-labelledby="page-title"
      data-g=""
      className="max-w-3xl mx-auto space-y-5 pb-10 scroll-mt-5"
    >
      <header className="space-y-2">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--workspace-sage)]">
          Getting Started · Step {step} of 3
        </p>
        <h1
          id="page-title"
          data-getting-started-heading
          ref={step === 1 ? headingRef : undefined}
          tabIndex={step === 1 ? -1 : undefined}
          className={
            step === 1 ? 'font-display text-2xl sm:text-3xl font-semibold' : 'sr-only'
          }
        >
          Welcome to The Free Pedigree Project
        </h1>
        {step === 1 && (
          <p className="text-xs text-[var(--workspace-muted)] max-w-2xl">
            Everything stays on this device. Nothing is uploaded, and no account is needed. Three
            short steps and the app is ready.
          </p>
        )}
        <p className="sr-only" aria-live="polite">
          {`Step ${step} of 3. ${step - 1} done.`}
        </p>
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <ol
            aria-label="Steps"
            className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[var(--workspace-muted)]"
          >
            {STEP_LABELS.map((label, index) => {
              const number = (index + 1) as 1 | 2 | 3;
              const state = number === step ? 'current' : number < step ? 'done' : 'todo';
              return (
                <li
                  key={label}
                  aria-current={state === 'current' ? 'step' : undefined}
                  className={state === 'current' ? 'font-semibold text-[var(--workspace-ink)]' : ''}
                >
                  {state === 'done' ? <Check className="inline w-3 h-3 mr-1" aria-hidden="true" /> : null}
                  {number}. {label}
                  <span className="sr-only">
                    {state === 'current' ? ' — current' : state === 'done' ? ' — done' : ' — next'}
                  </span>
                </li>
              );
            })}
          </ol>
          {step === 1 && !welcomeBackOpen && (
            <button
              ref={welcomeBackTriggerRef}
              type="button"
              data-welcome-back-trigger=""
              aria-controls="welcome-back-panel"
              onClick={() => setWelcomeBackOpen(true)}
              className="ml-auto min-h-[44px] inline-flex shrink-0 items-center text-xs font-semibold underline underline-offset-2 text-[var(--workspace-sage)]"
            >
              Been here before?
            </button>
          )}
        </div>
      </header>

      {step === 3 && !welcomeBackOpen && showSetupInstallOffer && (
        <InlineChunkBoundary label="the install offer">
          <Suspense fallback={null}>
            <PwaInstallBanner
              visible={showSetupInstallOffer}
              isIos={isIos}
              canPromptInstall={canPromptInstall}
              onInstall={() => void promptInstall()}
            />
          </Suspense>
        </InlineChunkBoundary>
      )}

      {welcomeBackOpen ? (
        <WelcomeBackPanel
          onBackToSetup={closeWelcomeBack}
          onOpenBackupLoader={() => void finishOnboarding('import')}
          errorMessage={errorMessage}
          busy={busy}
        />
      ) : (
      <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 sm:p-6 space-y-4">
        <div className="flex items-start justify-between gap-2">
          {step > 1 ? (
            <h2
              ref={headingRef}
              tabIndex={-1}
              className="font-display text-lg font-semibold focus:outline-none min-w-0"
            >
              {stepHeading}
            </h2>
          ) : (
            <p className="text-xs text-[var(--workspace-muted)] min-w-0">
              {STEP_ONE_EXPLANATION}
            </p>
          )}
          {!sampleShortcutOff && (
            <button
              type="button"
              data-accept-default=""
              onClick={acceptCardDefault}
              disabled={acceptDefaultDisabled}
              className="shrink-0 max-w-[55%] min-h-[44px] inline-flex items-center justify-center rounded-xl border border-[var(--workspace-border)] px-2.5 py-1.5 text-[11px] font-semibold leading-tight text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)] disabled:opacity-50"
            >
              {acceptDefaultLabel}
            </button>
          )}
        </div>

        {step === 1 && (
          <div className="space-y-3">
            <label htmlFor={nameInputId} className="block text-xs font-semibold">
              Name
            </label>
            <input
              id={nameInputId}
              type="text"
              value={workspaceName}
              onChange={(event) => setWorkspaceName(event.target.value)}
              placeholder="e.g. Willow Creek Rabbitry"
              autoComplete="organization"
              className="gs-name-input w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm"
            />
            <p className={SHARED_CLASS_4}>
              Leave this blank to keep <span className="font-semibold">{DEFAULT_WORKSPACE_NAME}</span>.
            </p>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-3">
            <p className="text-xs text-[var(--workspace-muted)]">
              Pick every species you keep. Only the species you choose stay in this app, and
              each row shows the sample herd you can load next.
            </p>
            <ul className="divide-y divide-[var(--workspace-border)]/70 rounded-xl border border-[var(--workspace-border)] overflow-hidden">
              {profiles.map((profile) => {
                const key = speciesKey(profile.name);
                const checked = selected.some((name) => speciesKey(name) === key);
                const estimate = estimates?.[key];
                const inputId = `getting-started-species-${key.replace(SLUG_NON_ALNUM_PATTERN, '-')}`;
                return (
                  <li key={profile.id}>
                    <label
                      htmlFor={inputId}
                      className="flex items-start gap-3 px-3 py-3 min-h-[44px] cursor-pointer hover:bg-[var(--workspace-subtle)]"
                    >
                      <input
                        id={inputId}
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleSpecies(profile.name)}
                        className="mt-0.5 h-4 w-4"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold">{profile.name}</span>
                        <span className="block text-[11px] text-[var(--workspace-muted)]">
                          {estimate
                            ? estimate.records > 0
                              ? `Sample herd: ${estimate.animals} animals · ${estimate.records} records`
                              : 'No sample herd for this species'
                            : 'Sample herd size not calculated yet'}
                        </span>
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
            <p className={SHARED_CLASS_4}>
              {selected.length} of {profiles.length} selected. At least one species is required.
            </p>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-3">
            <fieldset className="space-y-2">
              <legend className="sr-only">How should this workspace start?</legend>

              <label
                className={`flex items-start gap-3 p-3 rounded-xl border min-h-[44px] ${
                  sampleOverBudget
                    ? 'border-[var(--workspace-border)] opacity-60 cursor-not-allowed'
                    : mode === 'sample'
                      ? 'border-[var(--workspace-sage)] bg-[var(--workspace-sage-tint)] cursor-pointer'
                      : 'border-[var(--workspace-border)] cursor-pointer'
                }`}
              >
                <input
                  type="radio"
                  name="getting-started-mode"
                  value="sample"
                  checked={mode === 'sample'}
                  disabled={sampleOverBudget || estimatesPending}
                  onChange={() => setMode('sample')}
                  className="mt-0.5 h-4 w-4"
                />
                <span className="min-w-0">
                  <span className={SHARED_CLASS_3}>
                    <Database className="w-4 h-4" aria-hidden="true" /> Explore with a sample herd
                    <span className="text-[10px] font-semibold uppercase tracking-wide text-[var(--workspace-sage)]">
                      Recommended
                    </span>
                  </span>
                  <span className={SHARED_CLASS_2}>
                    {`Explore the app with sample animals. You can remove them any time.${snapshot.animals.length > 0 ? ' Your own herd is untouched.' : ''}`}
                  </span>
                  <span className={SHARED_CLASS_2}>
                    {estimatesPending
                      ? 'Calculating sample herd size…'
                      : `${sampleAnimals.toLocaleString()} sample animals · ${sampleRecords.toLocaleString()} sample records across ${selected.length} species.`}
                  </span>
                  {sampleOverBudget && (
                    <span className="block text-[11px] text-[var(--workspace-danger)] mt-1">
                      {sampleBudget.message} This device is Tier {tier}. Keep fewer species, or start
                      empty and add records as you go.
                      <button
                        type="button"
                        onClick={(event) => {
                          event.preventDefault();
                          keepOnlySmallSample();
                        }}
                        className="block mt-0.5 underline font-semibold min-h-[24px] text-left"
                      >
                        Keep only the smallest sample herd
                      </button>
                    </span>
                  )}
                </span>
              </label>

              <label
                className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer min-h-[44px] ${
                  mode === 'empty'
                    ? SHARED_CLASS_5
                    : SHARED_CLASS_6
                }`}
              >
                <input
                  type="radio"
                  name="getting-started-mode"
                  value="empty"
                  checked={mode === 'empty'}
                  onChange={() => setMode('empty')}
                  className="mt-0.5 h-4 w-4"
                />
                <span className="min-w-0">
                  <span className={SHARED_CLASS_3}>
                    <Sprout className="w-4 h-4" aria-hidden="true" /> Add your first animal
                  </span>
                  <span className={SHARED_CLASS_2}>
                    Your chosen species and nothing else. Add the animals you keep, one at a time.
                    Nothing is preloaded.
                  </span>
                </span>
              </label>

              <label
                className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer min-h-[44px] ${
                  mode === 'import'
                    ? SHARED_CLASS_5
                    : SHARED_CLASS_6
                }`}
              >
                <input
                  type="radio"
                  name="getting-started-mode"
                  value="import"
                  checked={mode === 'import'}
                  onChange={() => setMode('import')}
                  className="mt-0.5 h-4 w-4"
                />
                <span className="min-w-0">
                  <span className={SHARED_CLASS_3}>
                    <Upload className="w-4 h-4" aria-hidden="true" /> Import my records
                  </span>
                  <span className={SHARED_CLASS_2}>
                    Finish setup and open Import / Export to bring in a backup, a spreadsheet or
                    another file.
                  </span>
                </span>
              </label>
            </fieldset>
            <p className={SHARED_CLASS_4}>
              You can remove sample data at any time from Home or Settings.
            </p>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={() => {
              stepBack();
            }}
            disabled={step === 1 || busy}
            className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[var(--workspace-border)] text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-40"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" /> Back
          </button>

          {step < 3 ? (
            <button
              type="button"
              onClick={() => advanceToStep((step + 1) as 1 | 2 | 3)}
              disabled={step === 2 && selected.length === 0}
              className={SHARED_CLASS_1}
            >
              Continue <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void finishOnboarding(mode)}
              // Wait for the measured starter herd count before saving, so the budget fallback can run.
              disabled={busy || selected.length === 0 || (mode === 'sample' && estimatesPending)}
              aria-busy={busy}
              className={SHARED_CLASS_1}
            >
              {mode === 'import' ? (
                <>
                  <FolderInput className="w-4 h-4" aria-hidden="true" />
                  {busy ? 'Saving…' : 'Finish and open Import'}
                </>
              ) : (
                <>
                  <Check className="w-4 h-4" aria-hidden="true" />
                  {busy ? 'Saving…' : 'Finish setup'}
                </>
              )}
            </button>
          )}
        </div>

        {storageFullRefusal && (
          <div className="space-y-2">
            <div
              role="alert"
              className="p-3 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-xs font-medium text-[var(--workspace-ink)]"
            >
              {FIRST_RUN_STORAGE_FULL_SENTENCE}
            </div>
            <button
              type="button"
              onClick={onOpenImport}
              className="min-h-[40px] px-3.5 py-1.5 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold hover:opacity-95"
            >
              Open Recovery &amp; Backups
            </button>
          </div>
        )}
        {busy && (
          <p
            role="status"
            aria-live="polite"
            className={SHARED_CLASS_4}
          >
            {mode === 'sample'
              ? `Saving ${sampleAnimals.toLocaleString()} animals and ${sampleRecords.toLocaleString()} records. This can take a few seconds on a phone — keep this screen open.`
              : 'Saving your records. This can take a few seconds on a phone — keep this screen open.'}
          </p>
        )}
        {errorMessage && (
          <div
            role="alert"
            className="save-failure-line z-(--z-sticky) p-3 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-xs font-medium text-[var(--workspace-ink)] shadow-sm"
          >
            Not saved.{' '}
            <button
              type="button"
              onClick={focusSaveFailureBanner}
              className="underline font-semibold break-words"
            >
              Open the warning
            </button>
          </div>
        )}
      </div>
      )}

      {deviceCapability && (
        <DeviceCapabilityCard
          location="home"
          controller={deviceCapability}
          settings={snapshot.settings}
          totalWorkspaceRecords={0}
          isOnboardingActive
          onApplyLowMemorySettings={onApplyLowMemorySettings}
          onOpenSettings={onOpenSettings}
        />
      )}
    </section>
  );
}
