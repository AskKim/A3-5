/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { type WorkspaceSettings, type WorkspaceSnapshot } from '../../domain/models';
import {
  DEFAULT_WORKSPACE_NAME, type GettingStartedSaveOutcome,
} from '../../domain/onboarding';
import { clearFormDraft, readFormDraft, writeFormDraft } from '../../domain/models/helpers';
import type { DeviceCapabilityController } from '../../app/ports/deviceCapabilityDetector';
import { usePlatformBridge } from '../../app/PlatformBridgeContext';
import { shouldShowInstallReminder, usePWAInstall } from '../../app/ports/storageProtection';
import { type GettingStartedChoice, defaultSpeciesNames } from './gettingStartedShared';
import { useGettingStartedSampleEstimate } from './useGettingStartedSampleEstimate';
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
const [step, setStep] = useState<1 | 2 | 3>(restoredDraft?.step ?? 1);
const [storageFullRefusal, setStorageFullRefusal] = useState(false);
const [welcomeBackOpen, setWelcomeBackOpen] = useState(false);
const welcomeBackTriggerRef = useRef<HTMLButtonElement | null>(null);
const welcomeBackWasOpenRef = useRef(false);
const [workspaceName, setWorkspaceName] = useState(restoredDraft?.workspaceName ?? '');
const [selected, setSelected] = useState<string[]>(() => restoredDraft?.selected?.filter(Boolean).length ? restoredDraft.selected.filter(Boolean) : defaultSpeciesNames(snapshot.speciesProfiles) );
  // Default to the sample card per Kim's 2026-12-14 ruling; only an over-budget device falls back to empty.
const [mode, setMode] = useState<'sample' | 'empty' | 'import'>(restoredDraft?.mode ?? 'sample');
const sample = useGettingStartedSampleEstimate(snapshot, step, deviceCapability, selected, setSelected, setMode);
const { profiles, estimates, estimatesPending, sampleRecords, sampleAnimals, sampleOverBudget, sampleBudget, sampleUnmeasurable, tier, toggleSpecies, keepOnlySmallSample } = sample;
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
  // Card words name the default choice; an over-budget device defaults to empty.
const defaultMode: 'sample' | 'empty' = sampleOverBudget || sampleUnmeasurable ? 'empty' : 'sample';
const acceptDefaultLabel = step === 1 || step === 2 ? 'Keep default' : defaultMode === 'empty' ? 'Finish with empty workspace' : 'Finish with sample herd';
const acceptDefaultDisabled = busy || (step === 3 && (estimatesPending || selected.length === 0));
  // SHAPE7-ACCEPT-DEFAULT-1: after choosing Add your first animal, the sample shortcut is inert.
const sampleShortcutOff = step === 3 && mode === 'empty' && defaultMode === 'sample';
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
const currentState = window.history.state && typeof window.history.state === 'object' ? (window.history.state as Record<string, unknown>) : {};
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
const advanceToStep = (targetStep: 1 | 2 | 3) => { if (targetStep <= step) return; setStep(targetStep); pushSetupHistoryEntry(targetStep); };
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
const onSetupPopState = (event: PopStateEvent) => { if (pendingHistoryBackRef.current) { pendingHistoryBackRef.current = false; return; } const state = event.state as { pedigreeSetupStep?: unknown } | null; const nextStep = state?.pedigreeSetupStep; if (nextStep === 2 || nextStep === 3) { setStep(nextStep); return; } setStep((current) => (current === 1 ? current : 1)); };
    window.addEventListener('popstate', onSetupPopState);
    return () => window.removeEventListener('popstate', onSetupPopState);
  }, [isNativeBridge]);
  useEffect(() => {
    if (step <= 1) return;
    return activeBridge.registerBackHandler(() => stepBack(), 20);
  }, [activeBridge, step, stepBack]);
const finishOnboarding = async (chosenMode: 'sample' | 'empty' | 'import') => { if (busy) return; setBusy(true); setStorageFullRefusal(false); try { const outcome = await onComplete({ workspaceName: workspaceName.trim() || DEFAULT_WORKSPACE_NAME, speciesNames: selected, mode: chosenMode, }); if (outcome === 'storage-full') { setStorageFullRefusal(true); return; } if (outcome === 'failed') return; clearFormDraft('getting-started'); if (chosenMode === 'import') onOpenImport(); } finally { setBusy(false); } };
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
const focusSaveFailureBanner = () => { const banner = document.querySelector<HTMLElement>('[data-save-failure-banner]'); if (!banner) return; banner.scrollIntoView?.({ block: 'center' }); banner.focus(); };
const closeWelcomeBack = () => setWelcomeBackOpen(false);
  // SETUP-HEADING-STACK-1: step 1 uses one page heading and one sentence; steps 2 and 3 keep step headings.
const stepHeading = step === 2 ? 'Choose your species' : 'Choose how to start';
return { snapshot, errorMessage, deviceCapability, onOpenImport, onApplyLowMemorySettings, onOpenSettings, step, storageFullRefusal, welcomeBackOpen, setWelcomeBackOpen, welcomeBackTriggerRef, workspaceName, setWorkspaceName, selected, mode, setMode, busy, nameInputId, headingRef, sectionRef, isIos, canPromptInstall, promptInstall, showSetupInstallOffer, profiles, estimates, estimatesPending, sampleRecords, sampleAnimals, sampleOverBudget, sampleBudget, tier, defaultMode, acceptDefaultLabel, acceptDefaultDisabled, sampleShortcutOff, stepHeading, toggleSpecies, keepOnlySmallSample, advanceToStep, stepBack, finishOnboarding, acceptCardDefault, focusSaveFailureBanner, closeWelcomeBack, };
}
export type GettingStartedModel = ReturnType<typeof useGettingStartedScreen>;
