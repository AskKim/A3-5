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
import { CLASSES, FIRST_RUN_STORAGE_FULL_SENTENCE, STEP_LABELS, STEP_ONE_EXPLANATION, speciesKey } from './gettingStartedShared';
import type { GettingStartedModel } from './useGettingStartedScreen';
type PwaBannerProps = ComponentProps<typeof import('../PwaInstallBanner')['PwaInstallBanner']>;
export function GettingStartedSteps(m: GettingStartedModel, PwaInstallBanner: ComponentType<PwaBannerProps>) {
  const [mode, , sampleOverBudget, estimatesPending, , sampleAnimals, sampleRecords, selected, snapshot, , , errorMessage, deviceCapability, onOpenImport, onApplyLowMemorySettings, onOpenSettings, step, storageFullRefusal, welcomeBackOpen, setWelcomeBackOpen, welcomeBackTriggerRef, workspaceName, setWorkspaceName, busy, nameInputId, headingRef, sectionRef, isIos, canPromptInstall, promptInstall, showSetupInstallOffer, profiles, estimates, sampleUnmeasurable, toggleSpecies, advanceToStep, stepBack, finishOnboarding, acceptCardDefault, focusSaveFailureBanner, closeWelcomeBack] = m;
  const isStepOne = step === 1;
  const defaultMode: 'sample' | 'empty' = sampleOverBudget || sampleUnmeasurable ? 'empty' : 'sample';
  const acceptDefaultLabel = isStepOne || step === 2 ? 'Keep default' : defaultMode === 'empty' ? 'Finish with empty workspace' : 'Finish with sample herd';
  const acceptDefaultDisabled = busy || (step === 3 && (estimatesPending || selected.length === 0));
  const sampleShortcutOff = step === 3 && mode === 'empty' && defaultMode === 'sample';
  const stepHeading = step === 2 ? 'Choose your species' : 'Choose how to start';
  const iconProps = { className: 'w-4 h-4', 'aria-hidden': true };
  return (
    <section ref={sectionRef} aria-labelledby="page-title" data-g="" className="max-w-3xl mx-auto space-y-3 sm:space-y-5 pb-2 sm:pb-10 scroll-mt-5" >
      <header className="space-y-1 sm:space-y-2">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--workspace-sage)]">
          Getting Started · Step {step} of 3
        </p>
        <h1 id="page-title" data-getting-started-heading ref={isStepOne ? headingRef : undefined} tabIndex={isStepOne ? -1 : undefined} className={ isStepOne ? 'font-display text-lg leading-tight sm:text-2xl font-semibold' : 'sr-only' } >
          Welcome to The Free Pedigree Project
        </h1>
        {isStepOne && (
          <p className="text-xs leading-snug sm:leading-normal text-[var(--workspace-muted)] max-w-2xl">
            Everything stays on this device. Nothing is uploaded, and no account is needed. Three
            short steps and the app is ready.
          </p>
        )}
        <p className="sr-only" aria-live="polite">
          {`Step ${step} of 3. ${step - 1} done.`}
        </p>
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5">
          <ol aria-label="Steps" className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[var(--workspace-muted)]" >
            {STEP_LABELS.map((label, index) => {
const number = (index + 1) as 1 | 2 | 3;
const state = number === step ? 'current' : number < step ? 'done' : 'todo';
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
          {isStepOne && !welcomeBackOpen && (
            <button ref={welcomeBackTriggerRef} type="button" data-welcome-back-trigger="" aria-controls="welcome-back-panel" onClick={() => setWelcomeBackOpen(true)} className="ml-auto -my-1 sm:my-0 min-h-[44px] inline-flex shrink-0 items-center text-xs font-semibold underline underline-offset-2 text-[var(--workspace-sage)]" >
              Been here before?
            </button>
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
      ) : (
      <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-3 sm:p-6 space-y-2.5 sm:space-y-4">
        {isStepOne ? (
          <p className="text-xs leading-snug sm:leading-normal text-[var(--workspace-muted)]">
            {STEP_ONE_EXPLANATION}
          </p>
        ) : (
          <div className="flex items-start justify-between gap-2">
            <h2 ref={headingRef} tabIndex={-1} className="font-display text-lg font-semibold focus:outline-none min-w-0" >
              {stepHeading}
            </h2>
            {!sampleShortcutOff && (
              <button type="button" data-accept-default="" onClick={acceptCardDefault} disabled={acceptDefaultDisabled} className="shrink-0 max-w-[55%] min-h-[44px] inline-flex items-center justify-center rounded-xl border border-[var(--workspace-border)] px-2.5 py-1.5 text-[11px] font-semibold leading-tight text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)] disabled:opacity-50" >
                {acceptDefaultLabel}
              </button>
            )}
          </div>
        )}
        {isStepOne && (
          <div className="space-y-1.5 sm:space-y-2">
            <div className="flex items-end justify-between gap-2">
              <label htmlFor={nameInputId} className="block text-xs font-semibold pb-1">
                Name
              </label>
              <button type="button" data-accept-default="" onClick={acceptCardDefault} disabled={acceptDefaultDisabled} className="shrink-0 max-w-[55%] min-h-[44px] inline-flex items-center justify-center rounded-xl border border-[var(--workspace-border)] px-2.5 py-1.5 text-[11px] font-semibold leading-tight text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)] disabled:opacity-50" >
                {acceptDefaultLabel}
              </button>
            </div>
            <input id={nameInputId} type="text" value={workspaceName} onChange={(event) => setWorkspaceName(event.target.value)} placeholder="e.g. Willow Creek Rabbitry" autoComplete="organization" className="gs-name-input w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm" />
            <p className={CLASSES.d}>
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
                    <label htmlFor={inputId} className="flex items-start gap-3 px-3 py-3 min-h-[44px] cursor-pointer hover:bg-[var(--workspace-subtle)]" >
                      <input id={inputId} type="checkbox" checked={checked} onChange={() => toggleSpecies(profile.name)} className="mt-0.5 h-4 w-4" />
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
          <button type="button" onClick={() => { stepBack(); }} disabled={isStepOne || busy} className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[var(--workspace-border)] text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-40" >
            <ArrowLeft {...iconProps} /> Back </button>
          {step < 3 ? (
            <button type="button" onClick={() => advanceToStep((step + 1) as 1 | 2 | 3)} disabled={step === 2 && selected.length === 0} className={CLASSES.a} >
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
            <button type="button" onClick={onOpenImport} className="min-h-[40px] px-3.5 py-1.5 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold hover:opacity-95" >
              Open Recovery &amp; Backups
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
