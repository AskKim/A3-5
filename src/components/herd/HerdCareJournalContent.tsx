/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The care and show-leg journal on an animal's page.
 * PART 2 — FOR AI / DEVELOPERS: Entry for the journal parts beside it; `HerdCareJournal.tsx` keeps the export path.
 */
import { useEffect, useRef, useState } from 'react';
import { isAppRouteEnabled } from '@app/ModuleHider';
import { formatLegCount } from '@askkim/pedigree-shows/showResults';
import { SaveFailureNotice } from '../SaveFailureNotice';
import { CARE_LOG_TYPES } from '../../domain/models';
import { getWeightInputError, getWeightInputMeta } from '../../domain/models/weightInput';
import { useActionNotice } from '@utils/useActionNotice';
import { localSaveNotice } from '../../app/localSaveNotice';
import { useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
import { mergeDictatedText } from '../../domain/voiceDictationSupport';
import { useVoiceDictation } from '../../hooks/useVoiceDictation';
import { HerdCareJournalForm } from './HerdCareJournalForm';
import { HerdCareJournalHeader } from './HerdCareJournalHeader';
import { HerdCareJournalHistory } from './HerdCareJournalHistory';
import type { HerdCareJournalProps } from './herdCareJournalShared';

export type { ShowLegRecordResult } from './herdCareJournalShared';

export function HerdCareJournal(props: HerdCareJournalProps) {
  const {
    activeAnimal,
    activeAnimalLogs,
    effectiveWeightUnit,
    showLogForm,
    logWeightInput,
    logWeightUnit,
    setLogNotes,
    onRecordShowLeg,
  } = props;
  const [pendingDeleteLogId, setPendingDeleteLogId] = useState<string | null>(null);
  // A weigh-in is the weight. A blank box, "7lb", "-1" or "abc" reads as no number, and a row
  // with no weight is a record the growth chart can never place: refuse it here, in words, and
  // leave every typed entry in place. Nothing is written until a number the app can read arrives.
  const [weightRefusal, setWeightRefusal] = useState(false);
  const [dateRefusal, setDateRefusal] = useState<string | null>(null);
  const {
    supported: dictationSupported,
    dictating,
    preview: dictationPreview,
    setPreview: setDictationPreview,
    status: dictationStatus,
    start: startDictation,
    stop: stopDictation,
  } = useVoiceDictation();
  const dateInputRef = useRef<HTMLInputElement | null>(null);
  const weightInputRef = useRef<HTMLInputElement | null>(null);
  const logToggleRef = useRef<HTMLButtonElement | null>(null);
  const logFormWasOpenRef = useRef(false);
  const returnFocusAfterDeleteRef = useRef(false);
  // Opening the panel puts focus on its first field; closing by save/cancel returns it to the toggle.
  useEffect(() => {
    if (showLogForm && !logFormWasOpenRef.current) weightInputRef.current?.focus({ preventScroll: true });
    if (!showLogForm && logFormWasOpenRef.current && document.activeElement === document.body) {
      logToggleRef.current?.focus({ preventScroll: true });
    }
    logFormWasOpenRef.current = showLogForm;
  }, [showLogForm]);
  const cancelCareDelete = () => {
    returnFocusAfterDeleteRef.current = true;
    setPendingDeleteLogId(null);
  };
  const activeWeightUnit = logWeightUnit ?? effectiveWeightUnit;
  const activeWeightMeta = getWeightInputMeta(activeWeightUnit);
  // The care log's own submit refusal names the unit and example, so only the ounces-overflow
  // message shows live here; unreadable text is refused in those words on Save.
  const rawWeightInputError = getWeightInputError(logWeightInput, activeWeightUnit);
  const weightInputError = rawWeightInputError?.startsWith('Ounces must be')
    ? rawWeightInputError
    : null;
  const showLegSubmitLock = useAsyncSubmitLock({ postSettleCooldownMs: 250 });
  const showLegNotice = useActionNotice({ paused: showLegSubmitLock.isSubmitting });
  const dismissShowLegNotice = showLegNotice.dismiss;
  useEffect(() => {
    if (!showLogForm) dismissShowLegNotice();
  }, [showLogForm, dismissShowLegNotice]);
  useEffect(() => {
    dismissShowLegNotice();
  }, [activeAnimal.id, dismissShowLegNotice]);
  const recordCareJournalShowLeg = async () => {
    const result = await showLegSubmitLock.runLocked(() => onRecordShowLeg());
    if (result.skipped || !result.value) return;
    if (result.value.ok) {
      const count = result.value.legCount;
      showLegNotice.showSuccess(
        `${localSaveNotice('Show leg recorded.', 'Show leg saved on this device only. Not sent.')} ${activeAnimal.name} now has ${formatLegCount(count)}.`
      );
    } else {
      showLegNotice.showError(result.value.reason);
    }
  };
  // The heading counts the journal entries this panel holds. A spreadsheet weight sits on the
  // animal with no date, so it is no entry and is not claimed by this number.
  const journalEntryLabel = `${activeAnimalLogs.length} ${
    activeAnimalLogs.length === 1 ? 'entry' : 'entries'
  }`;
  const showsEnabled = isAppRouteEnabled('shows');
  const journalHeading = showsEnabled
    ? 'Weights, Show Legs & Care Journal'
    : 'Weights & Care Journal';
  const careLogTypes = showsEnabled
    ? CARE_LOG_TYPES
    : CARE_LOG_TYPES.filter((type) => type !== 'Show / Leg');
  const insertDictation = () => {
    setLogNotes((prev) => mergeDictatedText(prev, dictationPreview));
  };

  return (
    <div className="space-y-3">
      {HerdCareJournalHeader(
        props,
        journalHeading,
        journalEntryLabel,
        logToggleRef,
        setWeightRefusal,
        setDateRefusal
      )}

      {showLogForm &&
        HerdCareJournalForm(
          props,
          activeWeightUnit,
          activeWeightMeta,
          weightInputError,
          weightRefusal,
          setWeightRefusal,
          dateRefusal,
          setDateRefusal,
          dateInputRef,
          weightInputRef,
          logToggleRef,
          showsEnabled,
          careLogTypes,
          recordCareJournalShowLeg,
          showLegSubmitLock,
          showLegNotice,
          dictationSupported,
          dictating,
          dictationPreview,
          setDictationPreview,
          dictationStatus,
          startDictation,
          stopDictation,
          insertDictation
        )}

      <SaveFailureNotice scope="care" />

      {HerdCareJournalHistory(
        props,
        pendingDeleteLogId,
        setPendingDeleteLogId,
        returnFocusAfterDeleteRef,
        logToggleRef,
        cancelCareDelete
      )}
    </div>
  );
}
