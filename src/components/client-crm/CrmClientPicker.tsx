/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: the "Saved Client" picker shared by the CRM reservation and waitlist dialogs.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Extracted from the ReservationFormDialog and WaitlistFormDialog copies (R10(d)). One `<label>`
 * around a `<select>` plus the saved-client option list; each dialog passes its own draft value,
 * empty label and setter.
 */
import type { ClientContact } from '../../domain/models';
import { CrmOptionList } from './CrmOptionList';

interface CrmClientPickerProps {
  value: string;
  onSelect: (clientId: string, clientName: string) => void;
  emptyLabel: string;
  records: readonly Pick<ClientContact, 'id' | 'fullName'>[];
}

export function CrmClientPicker({ value, onSelect, emptyLabel, records }: CrmClientPickerProps) {
  return (
    <label className="space-y-1">
      <span className="font-semibold">Saved Client</span>
      <select
        value={value}
        onChange={(e) => {
          const clientId = e.target.value;
          const selected = records.find((c) => c.id === clientId);
          onSelect(clientId, selected?.fullName || '');
        }}
        className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
      >
        <CrmOptionList kind="client" emptyLabel={emptyLabel} records={records} />
      </select>
    </label>
  );
}
