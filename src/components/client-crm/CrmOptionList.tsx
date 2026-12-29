/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: the saved-client and pairing option lists shared by the CRM reservation and waitlist dialogs.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Extracted from the ReservationFormDialog copy (R6 section 1 row 15). The client and breeding
 * branches stay separate behind `kind`; each dialog passes its own records and leading option label.
 */
import type { BreedingRecord, ClientContact } from '../../domain/models';

type CrmOptionListProps =
  | {
      kind: 'client';
      emptyLabel: string;
      records: readonly Pick<ClientContact, 'id' | 'fullName'>[];
    }
  | {
      kind: 'breeding';
      emptyLabel: string;
      records: readonly Pick<BreedingRecord, 'id' | 'sireName' | 'damName' | 'status'>[];
    };

export function CrmOptionList(props: CrmOptionListProps) {
  if (props.kind === 'client') {
    return (
      <>
        <option value="">{props.emptyLabel}</option>
        {props.records.map((c) => (
          <option key={c.id} value={c.id}>
            <span className="privacy-sensitive">{c.fullName}</span>
          </option>
        ))}
      </>
    );
  }

  return (
    <>
      <option value="">{props.emptyLabel}</option>
      {props.records.map((b) => (
        <option key={b.id} value={b.id}>
          {b.sireName || 'Sire'} × {b.damName || 'Dam'} ({b.status})
        </option>
      ))}
    </>
  );
}
