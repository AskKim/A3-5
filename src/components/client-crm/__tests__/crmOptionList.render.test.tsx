// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CrmOptionList } from '../CrmOptionList';

describe('CrmOptionList', () => {
  it('renders the blank option and each client or pairing label and value', () => {
    render(
      <>
        <select aria-label="Saved clients">
          <CrmOptionList
            kind="client"
            emptyLabel="-- Enter buyer name directly --"
            records={[
              { id: 'cc1', fullName: 'Ada Lovelace' },
              { id: 'cc2', fullName: 'Ben Carter' },
            ]}
          />
        </select>
        <select aria-label="Pairings">
          <CrmOptionList
            kind="breeding"
            emptyLabel="-- Any pairing --"
            records={[
              { id: 'b1', sireName: 'Riley', damName: 'Daisy', status: 'Bred' },
              { id: 'b2', sireName: '', damName: '', status: 'Weaned' },
            ]}
          />
        </select>
      </>
    );

    const clients = within(screen.getByLabelText('Saved clients')).getAllByRole('option');
    expect(clients.map((option) => [option.getAttribute('value'), option.textContent])).toEqual([
      ['', '-- Enter buyer name directly --'],
      ['cc1', 'Ada Lovelace'],
      ['cc2', 'Ben Carter'],
    ]);

    const pairings = within(screen.getByLabelText('Pairings')).getAllByRole('option');
    expect(pairings.map((option) => [option.getAttribute('value'), option.textContent])).toEqual([
      ['', '-- Any pairing --'],
      ['b1', 'Riley × Daisy (Bred)'],
      ['b2', 'Sire × Dam (Weaned)'],
    ]);
  });
});
