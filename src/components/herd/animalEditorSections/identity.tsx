/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The animal editor's identity fields, remote-update banner and duplicate note.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Exports `AnimalEditorRemoteUpdateBanner`, `AnimalEditorIdentityFields` and `AnimalEditorDuplicateNote`.
 */
import {AlertTriangle, Animal, BASIC_GRID_CLASS, EDITOR_ALERT_ICON_CLASS, FIELD_ERROR_CLASS, FIELD_INPUT_CLASS, FIELD_INPUT_MONO_CLASS, FIELD_LABEL_CLASS, IdLabels, ReactNode, RecordField, RefObject, SpeciesProfile, formatSexForSpecies,} from './shared';

export function AnimalEditorRemoteUpdateBanner({
  initialAnimal,
  applyLatestRemoteAnimalToForm,
}: {
  initialAnimal: Animal;
  applyLatestRemoteAnimalToForm: (animal: Animal) => void;
}) {
  return (
            <div
              role="status"
              className="p-3 rounded-xl bg-[var(--workspace-terracotta-tint)]/75 border border-[var(--workspace-terracotta)]/70 flex flex-wrap items-center justify-between gap-2 text-xs"
            >
              <div className="flex items-start gap-2 min-w-0">
                <AlertTriangle
                  className={EDITOR_ALERT_ICON_CLASS}
                  aria-hidden="true"
                />
                <span>
                  Another tab saved newer changes to <strong>{initialAnimal.name}</strong> while
                  this editor was open. Disjoint edits will merge automatically on save.
                </span>
              </div>
              <button
                type="button"
                onClick={() => applyLatestRemoteAnimalToForm(initialAnimal)}
                className="min-h-[32px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[11px] font-semibold hover:bg-[var(--workspace-subtle)] shrink-0"
              >
                Load Latest From Other Tab
              </button>
            </div>
  );
}


export function AnimalEditorIdentityFields({
  baseId,
  name,
  setName,
  nameInputRef,
  idLabels,
  tattoo,
  setTattoo,
  setSubmitGuardError,
  nameError,
  onTattooChange,
  onTattooBlur,
  tattooHelper,
}: {
  baseId: string;
  name: string;
  setName: (value: string) => void;
  nameInputRef: RefObject<HTMLInputElement | null>;
  idLabels: IdLabels;
  tattoo: string;
  setTattoo: (value: string) => void;
  setSubmitGuardError: (value: string | null) => void;
  /** Refusal for the identity fields, rendered under the Name field and read by a screen reader. */
  nameError?: string | null;
  /** Re-arms the duplicate-tattoo warning when the number changes. */
  onTattooChange?: () => void;
  /** Reports an ear-number collision when the keeper leaves the field. */
  onTattooBlur?: () => void;
  /** Optional inline helper below the tattoo input (e.g. sequential ID chip for new animals). */
  tattooHelper?: ReactNode;
}) {
  return (
          <div className={BASIC_GRID_CLASS}>
            <RecordField
              className="sm:col-span-2"
              htmlFor={`${baseId}-name`}
              labelClassName={FIELD_LABEL_CLASS}
              label={<>Animal Name *</>}
            >
              <input
                id={`${baseId}-name`}
                ref={nameInputRef}
                type="text"
                required
                placeholder="e.g. Copper Creek Ruby Rose"
                value={name}
                onChange={(e) => setName(e.target.value)}
                aria-invalid={nameError ? true : undefined}
                aria-describedby={nameError ? `${baseId}-name-error` : undefined}
                className={FIELD_INPUT_CLASS}
              />
              {nameError && (
                <p
                  id={`${baseId}-name-error`}
                  role="alert"
                  className={FIELD_ERROR_CLASS}
                >
                  {nameError}
                </p>
              )}
            </RecordField>

            <RecordField
              htmlFor={`${baseId}-tattoo`}
              labelClassName={FIELD_LABEL_CLASS}
              label={<>{idLabels.fieldLabel}</>}
            >
              <input
                id={`${baseId}-tattoo`}
                type="text"
                placeholder={idLabels.placeholder}
                value={tattoo}
                onChange={(e) => {
                  setTattoo(e.target.value);
                  setSubmitGuardError(null);
                  onTattooChange?.();
                }}
                onBlur={onTattooBlur}
                className={FIELD_INPUT_MONO_CLASS}
              />
              {tattooHelper}
            </RecordField>
          </div>
  );
}


export function AnimalEditorDuplicateNote({
  tattoo,
  allSameSpeciesTattooPeers,
  speciesProfile,
}: {
  tattoo: string;
  allSameSpeciesTattooPeers: Animal[];
  speciesProfile: SpeciesProfile;
}) {
  return (
            <div className="p-2.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-terracotta)]/50 text-xs text-[var(--workspace-muted)] flex items-start gap-2">
              <AlertTriangle
                className={EDITOR_ALERT_ICON_CLASS}
                aria-hidden="true"
              />
              <span>
                Note: <span className="font-mono text-[var(--workspace-ink)]">{tattoo.trim()}</span> also
                appears on {allSameSpeciesTattooPeers.length} other {speciesProfile.name.toLowerCase()}{' '}
                record(s):{' '}
                {allSameSpeciesTattooPeers
                  .slice(0, 3)
                  .map((p) => `${p.name} (${formatSexForSpecies(p.sex, speciesProfile)})`)
                  .join(', ')}
                .
              </span>
            </div>
  );
}

