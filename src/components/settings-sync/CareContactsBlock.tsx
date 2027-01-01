/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The three optional people a keeper may want on a care sheet — the vet, an
 * emergency contact and the barn sitter. Every field is optional, and an empty contact is simply
 * not saved, so a keeper who never fills these in sees no change anywhere.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure form block for `WorkspaceSettings.vetContact`, `emergencyContact` and
 * `backupSitterContact`. It holds its own draft, trims each field, drops a contact whose fields
 * are all empty, and hands the whole patch back on blur through `onSave`.
 */
import { useState } from 'react';

import type { CareContact, WorkspaceSettings } from '../../domain/models';
import { CLASSES } from './settingsClasses';

export type CareContactSettingKey = 'vetContact' | 'emergencyContact' | 'backupSitterContact';

/** The three optional contacts, so one save carries all of them. */
export type CareContactsPatch = Pick<
  WorkspaceSettings,
  'vetContact' | 'emergencyContact' | 'backupSitterContact'
>;

interface ContactRow {
  readonly key: CareContactSettingKey;
  readonly title: string;
  readonly hint: string;
  readonly nameLabel: string;
}

const CONTACT_ROWS: readonly ContactRow[] = [
  {
    key: 'vetContact',
    title: 'Vet',
    hint: 'The veterinarian your care sheet should name.',
    nameLabel: 'Vet name',
  },
  {
    key: 'emergencyContact',
    title: 'Emergency Contact',
    hint: 'Who to call when you cannot be reached.',
    nameLabel: 'Contact name',
  },
  {
    key: 'backupSitterContact',
    title: 'Backup Sitter',
    hint: 'Who looks after the herd while you are away.',
    nameLabel: 'Sitter name',
  },
];

const FIELD_CLASS = `privacy-sensitive w-full ${CLASSES.I} ${CLASSES.t} ${CLASSES.z}`;

/** Trims every field and treats a contact with nothing filled in as absent. */
function readDraftContact(draft: CareContact): CareContact | undefined {
  const contact: CareContact = {
    name: draft.name?.trim() || undefined,
    phone: draft.phone?.trim() || undefined,
    email: draft.email?.trim() || undefined,
    notes: draft.notes?.trim() || undefined,
  };
  return contact.name || contact.phone || contact.email || contact.notes ? contact : undefined;
}

export function CareContactsBlock(props: {
  readonly baseId: string;
  readonly contacts: CareContactsPatch;
  readonly onSave: (patch: CareContactsPatch) => void;
}) {
  const [draft, setDraft] = useState<CareContactsPatch>(props.contacts);

  const setField = (
    key: CareContactSettingKey,
    field: keyof CareContact,
    value: string
  ): void => {
    setDraft((current) => {
      const next: CareContactsPatch = { ...current };
      next[key] = { ...current[key], [field]: value };
      return next;
    });
  };

  const save = (): void => {
    props.onSave({
      vetContact: readDraftContact(draft.vetContact ?? {}),
      emergencyContact: readDraftContact(draft.emergencyContact ?? {}),
      backupSitterContact: readDraftContact(draft.backupSitterContact ?? {}),
    });
  };

  return (
    <div className="space-y-4">
      <p className={`${CLASSES.t} text-[13px] text-slate-500 dark:text-slate-400`}>
        Optional. Fill in only the ones you want. They print on the care sheet and never leave this
        device.
      </p>
      {CONTACT_ROWS.map((row) => {
        const contact = draft[row.key] ?? {};
        const idPrefix = `${props.baseId}-${row.key}`;
        return (
          <fieldset key={row.key} className="space-y-2">
            <legend className="text-sm font-semibold">{row.title}</legend>
            <p className={`${CLASSES.t} text-[12px] text-slate-500 dark:text-slate-400`}>
              {row.hint}
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <label className="block" htmlFor={`${idPrefix}-name`}>
                <span className={`${CLASSES.t} text-[12px]`}>{row.nameLabel}</span>
                <input
                  id={`${idPrefix}-name`}
                  className={FIELD_CLASS}
                  value={contact.name ?? ''}
                  onChange={(e) => setField(row.key, 'name', e.target.value)}
                  onBlur={save}
                  placeholder="e.g. Dr. Rivera"
                />
              </label>
              <label className="block" htmlFor={`${idPrefix}-phone`}>
                <span className={`${CLASSES.t} text-[12px]`}>Phone</span>
                <input
                  id={`${idPrefix}-phone`}
                  className={FIELD_CLASS}
                  type="tel"
                  value={contact.phone ?? ''}
                  onChange={(e) => setField(row.key, 'phone', e.target.value)}
                  onBlur={save}
                  placeholder="(555) 123-4567"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                />
              </label>
              <label className="block" htmlFor={`${idPrefix}-email`}>
                <span className={`${CLASSES.t} text-[12px]`}>Email</span>
                <input
                  id={`${idPrefix}-email`}
                  className={FIELD_CLASS}
                  type="email"
                  value={contact.email ?? ''}
                  onChange={(e) => setField(row.key, 'email', e.target.value)}
                  onBlur={save}
                  placeholder="e.g. clinic email"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                />
              </label>
              <label className="block" htmlFor={`${idPrefix}-notes`}>
                <span className={`${CLASSES.t} text-[12px]`}>Notes</span>
                <input
                  id={`${idPrefix}-notes`}
                  className={FIELD_CLASS}
                  value={contact.notes ?? ''}
                  onChange={(e) => setField(row.key, 'notes', e.target.value)}
                  onBlur={save}
                  placeholder="e.g. Weekday mornings only"
                />
              </label>
            </div>
          </fieldset>
        );
      })}
    </div>
  );
}
