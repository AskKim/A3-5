/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The form for adding or editing one animal, with sire and dam choices limited to the same species so a cross-species parent cannot be picked by accident.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Species-Isolated Animal Registry Editor Modal.
 *
 * Strictly filters Sire and Dam candidates to the animal's exact `species` AND validates
 * against pedigree cycles (`wouldCreateCycle`). Includes classic phenotype-to-genotype
 * baseline presets (`New Zealand Red -> A_ B_ C_ D_ ee ww`, etc.) when editing Rabbits.
 *
 * Split host: state and handlers live in `animalEditor/useAnimalEditorModalController.ts`,
 * and the form sections are a sibling part under `animalEditor/`.
 */
import { X } from 'lucide-react';
import { clearFormDraft } from '../domain/models/helpers';
import { EarNumberCollisionDialog } from './animalEditor/EarNumberCollisionDialog';
import { AnimalEditorOffloadPrompt } from './animalEditor/AnimalEditorOffloadPrompt';
import { AnimalEditorFooter } from './animalEditor/AnimalEditorFooter';
import { AnimalEditorModalSections } from './animalEditor/AnimalEditorModalSections';
import { useAnimalEditorModalController } from './animalEditor/useAnimalEditorModalController';
import { ICON_ACTION_REST, MUTED_TEXT_XS_CLASS } from './animalEditor/animalEditorClasses';
import { ModuleOwned } from './ModuleOwned';
import { AdminQuickAddPanelHost } from './AdminQuickAddPanelHost';
import { DialogScrollBody, DialogShell } from './DialogShell';
import type { AnimalEditorModalProps } from './animalEditor/shared';

export { parseMoneyToCents } from './animalEditor/shared';

export function AnimalEditorModal(props: AnimalEditorModalProps) {
  const m = useAnimalEditorModalController(props);
  const { form, state, rules } = m;
  const {
    initialAnimal, speciesProfile, quickAddSnapshot, onQuickAddRefresh, onOffloadRetiredAnimal,
    onSetAutoOffloadRetired, onClose, onDelete, deleteSnapshot, onArchive, onOpenSpeciesSettings,
  } = props;
  const { name, tattoo } = form;
  const {
    a: isEditing, b: pendingOffloadPrompt, h: rememberAutoOffload, i: setRememberAutoOffload,
    j: offloadingNow, k: setOffloadingNow, l: submitLock, C: idLabels, E: confirmDelete,
    F: setConfirmDelete, G: pendingEarNumberCollisions, H: setPendingEarNumberCollisions,
    Y: ageWarning, m1: baseId, n1: confirmDiscard, o1: setConfirmDiscard, p1: deletedNotice,
    q1: setDeletedNotice, r1: confirmDiscardRowRef, s1: lastEditedFieldRef,
    t1: returnToEditedField, u1: requestClose, v1: dialogRef,
  } = state;
  const { s: earNumberLevel } = rules;
  return (
    <>
      <DialogShell
        dialogRef={dialogRef}
        ariaLabel={isEditing ? `Edit ${initialAnimal?.name}` : `Add ${speciesProfile.name}`}
        className="fixed inset-0 kb-overlay scrollbar-themed aad-ov z-(--z-modal) bg-black/55 backdrop-blur-xs flex items-center justify-center"
      >
        <div className="ap aad-p bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl w-full max-w-3xl kb-sheet-90vh flex flex-col overflow-hidden">
          <div className="aad-h flex flex-wrap items-center gap-1.5 px-2 sm:px-6 py-2 border-b border-[var(--workspace-border)]">
            <div className="aad-t" style={{ flex: 1, minWidth: 0 }}>
              <h2 className="font-display text-base font-semibold">
                {pendingOffloadPrompt
                  ? `Offload photos & logs for ${pendingOffloadPrompt.animalName}`
                  : isEditing
                  ? `Edit ${initialAnimal?.name}`
                  : `Add ${speciesProfile.name}`}
              </h2>
              <p className={MUTED_TEXT_XS_CLASS}>
                Species: {speciesProfile.name} · Parents can only be {speciesProfile.name}s in this herd
              </p>
            </div>
            {!isEditing && quickAddSnapshot && !pendingOffloadPrompt && !deletedNotice && (
              <ModuleOwned moduleId="admin" label="Admin Quick Add">
                <AdminQuickAddPanelHost
                  speciesProfile={speciesProfile}
                  snapshot={quickAddSnapshot}
                  onRefreshWorkspace={onQuickAddRefresh}
                />
              </ModuleOwned>
            )}
            <button
              type="button"
              onClick={requestClose}
              aria-label="Close modal"
              className={`min-h-11 ${ICON_ACTION_REST}`}
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {pendingOffloadPrompt ? (
            <AnimalEditorOffloadPrompt prompt={pendingOffloadPrompt} rememberAutoOffload={rememberAutoOffload}
              onRememberAutoOffloadChange={setRememberAutoOffload} offloadingNow={offloadingNow}
              onOffloadingChange={setOffloadingNow} onSetAutoOffloadRetired={() => onSetAutoOffloadRetired?.(true)}
              onOffloadRetiredAnimal={onOffloadRetiredAnimal ?? (() => undefined)} onClose={onClose}
            />
          ) : deletedNotice ? (
            <div className="flex-1 overflow-y-auto p-6 space-y-3 scrollbar-themed">
              <p
                role="status"
                className="text-sm font-medium leading-relaxed text-[var(--workspace-ink)]"
              >
                {deletedNotice}
              </p>
              <button
                type="button"
                autoFocus
                onClick={() => onClose()}
                className="min-h-[42px] px-4 py-2 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold"
              >
                Close
              </button>
            </div>
          ) : (
            <form
              ref={m.editorFormRef}
              noValidate
              onSubmit={(e) => void m.submitAnimalEditor(e)}
              onFocusCapture={(e) => {
                const target = e.target;
                if (
                  target instanceof HTMLElement &&
                  target.matches(
                    'input:not([type="hidden"]):not([aria-hidden="true"]), textarea, select, [role="combobox"]'
                  )
                ) {
                  lastEditedFieldRef.current = target;
                }
              }}
              className="aad-f flex-1 flex flex-col min-h-0"
            >
              <DialogScrollBody className="aad-b p-6" contentClassName="space-y-5">
                <AnimalEditorModalSections m={m} n="Rabbit Note" />
              </DialogScrollBody>

              <AnimalEditorFooter
                aw={ageWarning} sn={speciesProfile.name} nm={name} ie={isEditing} ia={initialAnimal}
                cd={confirmDelete} scd={setConfirmDelete} cds={confirmDiscard} scds={setConfirmDiscard}
                cdrr={confirmDiscardRowRef} rtef={returnToEditedField} rc={requestClose}
                oc={() => { clearFormDraft(m.draftKey); onClose(); }}
                sl={submitLock} od={onDelete} ds={deleteSnapshot} oa={onArchive} sdn={setDeletedNotice}
                onSaveAndClone={!isEditing ? m.handleSaveAndClone : undefined}
                onSaveClick={() => { m.cloneAfterSaveRef.current = false; }}
              />
            </form>
          )}
        </div>
      </DialogShell>
      {pendingEarNumberCollisions && (
        <EarNumberCollisionDialog
          tattoo={tattoo.trim()}
          level={earNumberLevel}
          collisions={pendingEarNumberCollisions}
          idLabel={idLabels.shortLabel}
          speciesName={speciesProfile.name}
          onEdit={() => {
            m.cloneAfterSaveRef.current = false;
            setPendingEarNumberCollisions(null);
            const field = document.getElementById(`${baseId}-tattoo`);
            if (field instanceof HTMLInputElement) field.focus();
          }}
          onOpenSpeciesSettings={
            onOpenSpeciesSettings
              ? () => {
                  m.cloneAfterSaveRef.current = false;
                  setPendingEarNumberCollisions(null);
                  onOpenSpeciesSettings();
                }
              : undefined
          }
          onAddAnyway={() => {
            setPendingEarNumberCollisions(null);
            void m.executeSave(false, true);
          }}
          onClose={() => {
            m.cloneAfterSaveRef.current = false;
            setPendingEarNumberCollisions(null);
          }}
        />
      )}
    </>
  );
}
