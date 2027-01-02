/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Getting Started screen state, sample-size estimate loading, species selection and finish handlers.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Owns the screen state and returns the model object its parts receive.
 */
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { type WorkspaceSettings, type WorkspaceSnapshot } from '../../domain/models';
import { DEFAULT_WORKSPACE_NAME, evaluateSampleSizeBudget, type GettingStartedSaveOutcome } from '../../domain/onboarding';
import { isAppRouteEnabled } from '../../app/ModuleHider';
import { UI_YIELD_MS } from '@utils/timingConstants';
import { clearFormDraft, readFormDraft, writeFormDraft } from '../../domain/models/helpers';
import type { DeviceCapabilityController } from '../../app/ports/deviceCapabilityDetector';
import { usePlatformBridge } from '../../app/PlatformBridgeContext';
import { shouldShowInstallReminder, usePWAInstall } from '../../app/ports/storageProtection';
import { QUICK_START_STEPS, type GettingStartedChoice, type SampleEstimate, defaultSpeciesNames, quickStartPosition, speciesKey } from './gettingStartedShared';
import { readMiniTourDismissed } from './GettingStartedMiniTour';
export function useGettingStartedScreen({
  snapshot, errorMessage, deviceCapability, onComplete, onOpenImport, onApplyLowMemorySettings, onOpenSettings,
}: {
  snapshot: WorkspaceSnapshot;
  errorMessage?: string | null;
  deviceCapability?: DeviceCapabilityController;
  onComplete: (choice: GettingStartedChoice) => GettingStartedSaveOutcome | Promise<GettingStartedSaveOutcome>;
  onOpenImport: () => void;
  onApplyLowMemorySettings?: (patch: Partial<WorkspaceSettings>) => void;
  onOpenSettings?: () => void;
}) {
  // Restore half-finished onboarding after a refresh.
const [restoredDraft] = useState(() => readFormDraft<{ step: 1 | 2 | 3; workspaceName: string; selected: string[]; mode: 'sample' | 'empty' | 'import' }>( 'getting-started' ) );
const [step, setStep] = useState<1 | 2 | 3>(restoredDraft?.step ?? 2);
const [miniTourOpen, setMiniTourOpen] = useState<boolean>(
  () => !restoredDraft && !readMiniTourDismissed()
);
const [storageFullRefusal, setStorageFullRefusal] = useState(false);
const [welcomeBackOpen, setWelcomeBackOpen] = useState(false);
const welcomeBackTriggerRef = useRef<HTMLButtonElement | null>(null);
const welcomeBackWasOpenRef = useRef(false);
const [workspaceName, setWorkspaceName] = useState(restoredDraft?.workspaceName ?? '');
// T3-07d (Kim, 2027-01-01): at first run only Rabbit can be selected; every other preset is
// shown on step 2 with a Coming soon tag and is added later from Settings.
const profiles = snapshot.speciesProfiles.filter((sp) => speciesKey(sp.name) === 'rabbit');
const [selected, setSelected] = useState<string[]>(() => {
const restored = restoredDraft?.selected?.filter((name) => speciesKey(name) === 'rabbit');
  return restored?.length ? restored : defaultSpeciesNames(profiles);
});
  // Default to the sample card per Kim's 2026-12-14 ruling; only an over-budget device falls back to empty.
const [mode, setMode] = useState<'sample' | 'empty' | 'import'>(restoredDraft?.mode ?? 'sample');
const [estimates, setEstimates] = useState<Record<string, SampleEstimate> | null>(null);
const [estimatesComplete, setEstimatesComplete] = useState(false);
const selectedRef = useRef(selected);
  selectedRef.current = selected;
const speciesSignature = profiles.map((sp) => sp.name).join('|');
const estimatesStartedRef = useRef(false);
  useEffect(() => {
    void import('../../domain/sampleData').catch(() => undefined);
  }, []);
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
const chosen = new Set(selectedRef.current.map(speciesKey));
const ordered = [ ...speciesNames.filter((name) => chosen.has(speciesKey(name))), ...speciesNames.filter((name) => !chosen.has(speciesKey(name))), ];
    void (async () => {
      try {
const { buildSampleDataForSpecies } = await import('../../domain/sampleData');
const next: Record<string, SampleEstimate> = {};
        for (const name of ordered) {
          if (unmountedRef.current) return;
const bundle = buildSampleDataForSpecies(name);
          next[speciesKey(name)] = bundle
            ? {
                speciesName: name, animals: bundle.animals.length,
                records:
                  bundle.animals.length +
                  bundle.animalPhotos.length +
                  bundle.cages.length +
                  bundle.breedings.length +
                  bundle.tasks.length +
                  bundle.careLogs.length +
                  (isAppRouteEnabled('shows') ? bundle.shows.length : 0) +
                  (isAppRouteEnabled('wool') ? bundle.woolHarvests.length : 0) +
                  (isAppRouteEnabled('feed')
                    ? bundle.feedBatches.length + bundle.feedAllocations.length
                    : 0),
              }
            : { speciesName: name, animals: 0, records: 0 };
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
const selectedEstimates = selected .map((name) => estimates?.[speciesKey(name)]) .filter((estimate): estimate is SampleEstimate => Boolean(estimate));
const sampleRecords = selectedEstimates.reduce((sum, estimate) => sum + estimate.records, 0);
const sampleAnimals = selectedEstimates.reduce((sum, estimate) => sum + estimate.animals, 0);
const estimatesPending = estimates === null || (!estimatesComplete && selected.some((name) => !estimates[speciesKey(name)]));
const maxRecommendedRecords = deviceCapability?.assessment.definition.maxRecommendedRecords ?? null;
const tier = deviceCapability?.assessment.tier;
const sampleBudget = evaluateSampleSizeBudget( estimatesPending ? 0 : sampleRecords, maxRecommendedRecords );
const sampleOverBudget = !estimatesPending && sampleBudget.overBudget;
  useEffect(() => {
    if (sampleOverBudget) setMode((prev) => (prev === 'sample' ? 'empty' : prev));
  }, [sampleOverBudget]);
const sampleUnmeasurable = estimatesComplete && selected.some((name) => !estimates?.[speciesKey(name)]);
  useEffect(() => {
    if (sampleUnmeasurable) setMode((prev) => (prev === 'sample' ? 'empty' : prev));
  }, [sampleUnmeasurable]);
  const toggleSpecies = (name: string) => {
    if (speciesKey(name) !== 'rabbit') return;
    setSelected((prev) => {
      const key = speciesKey(name);
      if (prev.some((entry) => speciesKey(entry) === key)) {
        if (prev.length === 1) return prev;
        return prev.filter((entry) => speciesKey(entry) !== key);
      }
      return [...prev, name];
    });
  };
  const keepOnlySmallSample = () => {
    const sorted = [...selected].sort((a, b) => {
      const left = estimates?.[speciesKey(a)]?.records ?? Number.POSITIVE_INFINITY;
      const right = estimates?.[speciesKey(b)]?.records ?? Number.POSITIVE_INFINITY;
      return left - right;
    });
    const smallest = sorted[0];
    if (!smallest) return;
    setSelected([smallest]);
    const smallestRecords = estimates?.[speciesKey(smallest)]?.records;
    if (
      smallestRecords !== undefined &&
      !evaluateSampleSizeBudget(smallestRecords, maxRecommendedRecords).overBudget
    ) {
      setMode('sample');
    }
  };
const [busy, setBusy] = useState(false);
const nameInputId = useId();
const headingRef = useRef<HTMLHeadingElement | null>(null);
const sectionRef = useRef<HTMLElement | null>(null);
const activeBridge = usePlatformBridge();
const isNativeBridge = activeBridge.getCapabilities().hasNativeBridge;
const { canPromptInstall, isInstalled, isIos, promptInstall } = usePWAInstall();
const showSetupInstallOffer = shouldShowInstallReminder( isNativeBridge, isInstalled, canPromptInstall, isIos );
const setupHistoryInitializedRef = useRef(false);
const pendingHistoryBackRef = useRef(false);
  // Focus without moving the page, then scroll the new step to its top under the sticky header; the first step stays put.
  useEffect(() => {
    // The first step is already at the top, so focusing it would only draw its outline.
    if (step === 2) return;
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
  // Card words name the default choice; an over-budget device defaults to empty.
const defaultMode: 'sample' | 'empty' = sampleOverBudget || sampleUnmeasurable ? 'empty' : 'sample';
  // SHAPE7-ACCEPT-DEFAULT-1: after choosing Add your first animal, the sample shortcut is inert.
  useEffect(() => {
    if (step === 2 && !workspaceName && mode === 'sample') {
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
          { ...currentState, pedigreeSetupStep: targetStep }, '', window.location.href
        );
      } catch {
        // Ignore history restriction; Back still moves one step.
      }
    }, [isNativeBridge]
  );
  // Restored drafts get history entries for the steps already passed so Back stays in the wizard.
  useEffect(() => {
    if (setupHistoryInitializedRef.current) return;
    setupHistoryInitializedRef.current = true;
    if (isNativeBridge || typeof window === 'undefined') return;
const currentState = window.history.state && typeof window.history.state === 'object' ? (window.history.state as Record<string, unknown>) : {};
const recordedStep = currentState.pedigreeSetupStep;
    if (recordedStep === step) return;
    if ('pedigreeSetupStep' in currentState) {
const nextState = { ...currentState };
      delete nextState.pedigreeSetupStep;
      try {
        window.history.replaceState(nextState, '', window.location.href);
      } catch {
        // Ignore history restriction.
      }
    }
    const position = quickStartPosition(step);
    if (position <= 1) return;
    for (const entryStep of QUICK_START_STEPS.slice(0, position)) {
      pushSetupHistoryEntry(entryStep);
    }
  }, [isNativeBridge, pushSetupHistoryEntry, step]);
const advanceToStep = (targetStep: 1 | 2 | 3) => { if (quickStartPosition(targetStep) <= quickStartPosition(step)) return; setStep(targetStep); pushSetupHistoryEntry(targetStep); };
  const stepBack = useCallback((): boolean => {
    if (busy) return true;
    const previousStep = QUICK_START_STEPS[quickStartPosition(step) - 2] ?? null;
    if (previousStep === null) return false;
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
const onSetupPopState = (event: PopStateEvent) => { if (pendingHistoryBackRef.current) { pendingHistoryBackRef.current = false; return; } const state = event.state as { pedigreeSetupStep?: unknown } | null; const nextStep = state?.pedigreeSetupStep; if (nextStep === 1 || nextStep === 2 || nextStep === 3) { setStep(nextStep); return; } setStep((current) => (current === 2 ? current : 2)); };
    window.addEventListener('popstate', onSetupPopState);
    return () => window.removeEventListener('popstate', onSetupPopState);
  }, [isNativeBridge]);
  useEffect(() => {
    if (step === 2) return;
    return activeBridge.registerBackHandler(() => stepBack(), 20);
  }, [activeBridge, step, stepBack]);
const finishOnboarding = async (chosenMode: 'sample' | 'empty' | 'import', nameOverride?: string) => { if (busy) return; setBusy(true); setStorageFullRefusal(false); try { const outcome = await onComplete({ workspaceName: nameOverride !== undefined ? (nameOverride.trim() || DEFAULT_WORKSPACE_NAME) : (workspaceName.trim() || DEFAULT_WORKSPACE_NAME), speciesNames: selected, mode: chosenMode, }); if (outcome === 'storage-full') { setStorageFullRefusal(true); return; } if (outcome === 'failed') return; clearFormDraft('getting-started'); if (chosenMode === 'import') onOpenImport(); } finally { setBusy(false); } };
  const acceptCardDefault = () => {
    if (busy) return;
    if (step === 2) {
      // Accept the default species and move on to start mode.
      setSelected(defaultSpeciesNames(profiles));
      advanceToStep(3);
      return;
    }
    if (step === 3) {
      if (estimatesPending || selected.length === 0) return;
      if (mode === 'empty' && defaultMode === 'sample') return;
      // Accept the default start mode and move on to the farm name.
      setMode(defaultMode);
      advanceToStep(1);
      return;
    }
    if (estimatesPending || selected.length === 0) return;
    if (mode === 'empty' && defaultMode === 'sample') return;
    // Accept the default start mode and the default farm name, then finish.
    setWorkspaceName('');
    setMode(defaultMode);
    void finishOnboarding(defaultMode, '');
  };
const focusSaveFailureBanner = () => { const banner = document.querySelector<HTMLElement>('[data-save-failure-banner]'); if (!banner) return; banner.scrollIntoView?.({ block: 'center' }); banner.focus(); };
const closeWelcomeBack = () => setWelcomeBackOpen(false);
return [mode, setMode, sampleOverBudget, estimatesPending, sampleBudget, sampleAnimals, sampleRecords, selected, snapshot, keepOnlySmallSample, tier, errorMessage, deviceCapability, onOpenImport, onApplyLowMemorySettings, onOpenSettings, step, storageFullRefusal, welcomeBackOpen, setWelcomeBackOpen, welcomeBackTriggerRef, workspaceName, setWorkspaceName, busy, nameInputId, headingRef, sectionRef, isIos, canPromptInstall, promptInstall, showSetupInstallOffer, profiles, estimates, sampleUnmeasurable, toggleSpecies, advanceToStep, stepBack, finishOnboarding, acceptCardDefault, focusSaveFailureBanner, closeWelcomeBack, miniTourOpen, setMiniTourOpen] as const;
}
export type GettingStartedModel = ReturnType<typeof useGettingStartedScreen>;
