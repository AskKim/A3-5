/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The three Getting Started steps: workspace name, species selection and start mode, including the install banner and finish controls.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Presentational component module; state and handlers stay in its host or hook.
 */
import { ArrowLeft, ArrowRight, Check, FolderInput } from 'lucide-react';
import { type ComponentProps, type ComponentType, Suspense } from 'react';
import { InlineChunkBoundary } from '@utils/lazyRoute';
import { SLUG_NON_ALNUM_PATTERN } from '../../domain/inputSanitization';
import { DEFAULT_WORKSPACE_NAME } from '../../domain/onboarding';
import { DeviceCapabilityCard } from '../DeviceCapabilityCard';
import { WelcomeBackPanel } from '../WelcomeBackPanel';
import { GettingStartedSampleEstimateForm } from './GettingStartedSampleEstimateForm';
import { GettingStartedMiniTour } from './GettingStartedMiniTour';
import { GettingStartedThemeSubset } from './GettingStartedThemeSubset';
import { isAppRouteEnabled } from '../../app/ModuleHider';
import { AcceptDefaultButton } from '@askkim/pedigree-admin/AcceptDefaultButton';
import { CLASSES, FIRST_RUN_STORAGE_FULL_SENTENCE, QUICK_START_STEPS, STEP_LABELS, STEP_ONE_EXPLANATION, nextQuickStartStep, quickStartPosition, speciesKey } from './gettingStartedShared';
import type { GettingStartedModel } from './useGettingStartedScreen';
type PwaBannerProps = ComponentProps<typeof import('../PwaInstallBanner')['PwaInstallBanner']>;
export function GettingStartedSteps(m: GettingStartedModel, PwaInstallBanner: ComponentType<PwaBannerProps>) {
  const [mode, , sampleOverBudget, estimatesPending, , sampleAnimals, sampleRecords, selected, snapshot, , , errorMessage, deviceCapability, onOpenImport, onApplyLowMemorySettings, onOpenSettings, step, storageFullRefusal, welcomeBackOpen, setWelcomeBackOpen, welcomeBackTriggerRef, workspaceName, setWorkspaceName, busy, nameInputId, headingRef, sectionRef, isIos, canPromptInstall, promptInstall, showSetupInstallOffer, profiles, estimates, sampleUnmeasurable, toggleSpecies, advanceToStep, stepBack, finishOnboarding, acceptCardDefault, focusSaveFailureBanner, closeWelcomeBack, miniTourOpen, setMiniTourOpen] = m;
  const isFirstStep = step === QUICK_START_STEPS[0];
  const isFarmStep = step === 1;
  const position = quickStartPosition(step);
  const nextStep = nextQuickStartStep(step);
  const defaultMode: 'sample' | 'empty' = sampleOverBudget || sampleUnmeasurable ? 'empty' : 'sample';
  const acceptDefaultLabel = isFarmStep ? (defaultMode === 'empty' ? 'Finish with empty workspace' : 'Finish with sample herd') : 'Keep default';
  const acceptDefaultDisabled = busy || ((step === 3 || isFarmStep) && (estimatesPending || selected.length === 0));
  const sampleShortcutOff = mode === 'empty' && defaultMode === 'sample' && (step === 3 || isFarmStep);
  const stepHeading = isFarmStep ? 'Name your farm' : step === 2 ? 'Choose your species' : 'Choose how to start';
  const iconProps = { className: 'w-4 h-4', 'aria-hidden': true };
  return (
    <section ref={sectionRef} aria-labelledby="page-title" data-g="" className="max-w-3xl mx-auto space-y-5 pb-10 scroll-mt-5" >
      <header className="space-y-2">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--workspace-sage)]">
          {miniTourOpen ? 'Getting Started · Quick Tour' : `Getting Started · Step ${position} of 3`}
        </p>
        <h1 id="page-title" data-getting-started-heading ref={isFirstStep ? headingRef : undefined} tabIndex={isFirstStep ? -1 : undefined} className={ isFirstStep ? 'font-display text-2xl sm:text-3xl font-semibold' : 'sr-only' } >
          Welcome to The Free Pedigree Project
        </h1>
        {isFirstStep && (
          <p className="text-xs text-[var(--workspace-muted)] max-w-2xl">
            Everything stays on this device. Nothing is uploaded, and no account is needed. Three
            short steps and the app is ready.
          </p>
        )}
        <p className="sr-only" aria-live="polite">
          {`Step ${position} of 3. ${position - 1} done.`}
        </p>
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <ol aria-label="Steps" className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[var(--workspace-muted)]" >
            {QUICK_START_STEPS.map((entryStep, index) => {
const label = STEP_LABELS[entryStep - 1];
const number = index + 1;
const state = miniTourOpen
  ? 'todo'
  : entryStep === step
    ? 'current'
    : index < position - 1
      ? 'done'
      : 'todo';
              return (
                <li key={label} aria-current={state === 'current' ? 'step' : undefined} className={state === 'current' ? 'font-semibold text-[var(--workspace-ink)]' : ''} >
                  {state === 'done' ? <Check className="inline w-3 h-3 mr-1" aria-hidden="true" /> : null}
                  {number}. {label}
                  <span className="sr-only">
                    {state === 'current' ? ' — current' : state === 'done' ? ' — done' : ' — next'}
                  </span>
                </li>
              );
            })}
          </ol>
          {isFirstStep && !welcomeBackOpen && (
            <div className="ml-auto flex flex-wrap items-center gap-3">
              {!miniTourOpen && (
                <button
                  type="button"
                  onClick={() => setMiniTourOpen(true)}
                  className="min-h-[44px] inline-flex shrink-0 items-center text-xs font-semibold underline underline-offset-2 text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]"
                >
                  Mini tour
                </button>
              )}
              <button ref={welcomeBackTriggerRef} type="button" data-welcome-back-trigger="" aria-controls="welcome-back-panel" onClick={() => setWelcomeBackOpen(true)} className="min-h-[44px] inline-flex shrink-0 items-center text-xs font-semibold underline underline-offset-2 text-[var(--workspace-sage)]" >
                Been here before?
              </button>
            </div>
          )}
        </div>
      </header>
      {step === 3 && !welcomeBackOpen && showSetupInstallOffer && (
        <InlineChunkBoundary label="the install offer">
          <Suspense fallback={null}>
            <PwaInstallBanner visible={showSetupInstallOffer} isIos={isIos} canPromptInstall={canPromptInstall} onInstall={() => void promptInstall()} />
          </Suspense>
        </InlineChunkBoundary>
      )}
      {welcomeBackOpen ? (
        <WelcomeBackPanel onBackToSetup={closeWelcomeBack} onOpenBackupLoader={() => void finishOnboarding('import')} errorMessage={errorMessage} busy={busy} />
      ) : miniTourOpen ? (
        <GettingStartedMiniTour
          isRouteEnabled={isAppRouteEnabled}
          onFinishTour={() => setMiniTourOpen(false)}
        />
      ) : (
      <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 sm:p-6 space-y-4">
        <div className="flex items-start justify-between gap-2">
          {isFirstStep ? (
            <p className="text-xs text-[var(--workspace-muted)] min-w-0">
              Choose your species first, then how to start, then name your farm.
            </p>
          ) : (
            <h2 ref={headingRef} tabIndex={-1} className="font-display text-lg font-semibold focus:outline-none min-w-0" >
              {stepHeading}
            </h2>
          )}
          {!sampleShortcutOff && (
            <AcceptDefaultButton label={acceptDefaultLabel} disabled={acceptDefaultDisabled} onAccept={acceptCardDefault} />
          )}
        </div>
        {isFarmStep && (
          <div className="space-y-3">
            {!isFirstStep && <p className={CLASSES.b}>{STEP_ONE_EXPLANATION}</p>}
            <label htmlFor={nameInputId} className="block text-xs font-semibold">
              Name
            </label>
            <input id={nameInputId} type="text" value={workspaceName} onChange={(event) => setWorkspaceName(event.target.value)} placeholder="e.g. Willow Creek Rabbitry" autoComplete="organization" className="gs-name-input w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm" />
            <p className={CLASSES.d}>
              Leave this blank to keep <span className="font-semibold">{DEFAULT_WORKSPACE_NAME}</span>.
            </p>
            <GettingStartedThemeSubset
              settings={snapshot.settings}
              disabled={busy}
              onUpdateSettings={onApplyLowMemorySettings}
            />
          </div>
        )}
        {step === 2 && (
          <div className="space-y-3">
            <p className="text-xs text-[var(--workspace-muted)]">
              Rabbit only.
            </p>
            <ul className="divide-y divide-[var(--workspace-border)]/70 rounded-xl border border-[var(--workspace-border)] overflow-hidden">
              {snapshot.speciesProfiles.map((profile) => {
const key = speciesKey(profile.name);
const selectable = key === 'rabbit';
const checked = selectable && selected.some((name) => speciesKey(name) === key);
const estimate = estimates?.[key];
const inputId = `getting-started-species-${key.replace(SLUG_NON_ALNUM_PATTERN, '-')}`;
                return (
                  <li key={profile.id}>
                    <label htmlFor={inputId} className={`flex items-start gap-3 px-3 py-3 min-h-[44px] ${selectable ? 'cursor-pointer hover:bg-[var(--workspace-subtle)]' : 'opacity-60'}`} >
                      <input id={inputId} type="checkbox" checked={checked} disabled={!selectable} onChange={() => toggleSpecies(profile.name)} className="mt-0.5 h-4 w-4" />
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold">{profile.name}{!selectable ? <span className="block text-[11px] text-[var(--workspace-muted)]">Coming soon</span> : null}</span>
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
            <p className={CLASSES.d}>
              {selected.length} of {profiles.length} selected. At least one species is required.
            </p>
          </div>
        )}
        {step === 3 && (
          <div className="space-y-3">
            {GettingStartedSampleEstimateForm(m)}
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <button type="button" onClick={() => { stepBack(); }} disabled={isFirstStep || busy} className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[var(--workspace-border)] text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-40" >
            <ArrowLeft {...iconProps} /> Back </button>
          {nextStep ? (
            <button type="button" onClick={() => advanceToStep(nextStep)} disabled={selected.length === 0} className={CLASSES.a} >
              Continue <ArrowRight {...iconProps} />
            </button>
          ) : (
            <button
type="button" onClick={() => void finishOnboarding(mode)}
              // Wait for the measured starter herd count before saving, so the budget fallback can run.
              disabled={busy || selected.length === 0 || (mode === 'sample' && estimatesPending)}
              aria-busy={busy}
              className={CLASSES.a}
            >
              {mode === 'import' ? (
                <>
                  <FolderInput {...iconProps} />
                  {busy ? 'Saving…' : 'Finish and open Import'}
                </>
              ) : (
                <>
                  <Check {...iconProps} />
                  {busy ? 'Saving…' : 'Finish setup'}
                </>
              )}
            </button>
          )}
        </div>
        {storageFullRefusal && (
          <div className="space-y-2">
            <div role="alert" className="p-3 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-xs font-medium text-[var(--workspace-ink)]" >
              {FIRST_RUN_STORAGE_FULL_SENTENCE}
            </div>
            <button type="button" onClick={onOpenImport} className="min-h-[44px] px-3.5 py-1.5 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold hover:opacity-95" >
              Rescue Toolbox
            </button>
          </div>
        )}
        {busy && (
          <p role="status" aria-live="polite" className={CLASSES.d} >
            {mode === 'sample'
              ? `Saving ${sampleAnimals.toLocaleString()} animals and ${sampleRecords.toLocaleString()} records. This can take a few seconds on a phone — keep this screen open.`
              : 'Saving your records. This can take a few seconds on a phone — keep this screen open.'}
          </p>
        )}
        {errorMessage && (
          <div role="alert" className="save-failure-line z-(--z-sticky) p-3 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-xs font-medium text-[var(--workspace-ink)] shadow-sm" >
            Not saved.{' '}
            <button type="button" onClick={focusSaveFailureBanner} className="underline font-semibold break-words" >
              Open the warning
            </button>
          </div>
        )}
      </div>
      )}
      {deviceCapability && (
        <DeviceCapabilityCard location="home" controller={deviceCapability} settings={snapshot.settings} totalWorkspaceRecords={0} isOnboardingActive onApplyLowMemorySettings={onApplyLowMemorySettings} onOpenSettings={onOpenSettings} />
      )}
    </section>
  );
}
