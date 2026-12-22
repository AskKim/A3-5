// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Choosing a kindling CSV reads the file, saves the new records and shows the
 * imported count plus each skipped row with its reason.
 * PART 2 — FOR AI / DEVELOPERS: Renders the real `KindlingCsvImportCard` and drives its file input
 * through `planKindlingImport`, including the skipped-row list.
 */

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { KindlingCsvImportCard } from '../KindlingCsvImportCard';
import { makeAnimal } from '../../../domain/__tests__/testFixtures';
import type { BreedingRecord } from '../../../domain/models';

const HEADER =
  'Species,Sire,Dam,Bred_Date,Due_Date,Kindled_Date,Status,Live_Born,Stillborn,Fostered,Weaned,Notes';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function fileWithText(text: string): File {
  const file = new File([text], 'kindling.csv', { type: 'text/csv' });
  Object.defineProperty(file, 'text', { value: async () => text });
  return file;
}

describe('KindlingCsvImportCard', () => {
  it('saves the valid rows from a chosen CSV and lists each refused row', async () => {
    const animals = [
      makeAnimal('buck', { species: 'Rabbit', name: 'Buck', sex: 'Male' }),
      makeAnimal('doe', { species: 'Rabbit', name: 'Doe', sex: 'Female' }),
    ];
    const onSave = vi.fn(async (_records: BreedingRecord[]) => {});
    const csv = [
      HEADER,
      'Rabbit,Buck,Doe,2025-08-01,2025-09-01,2025-09-03,Born,5,1,0,4,',
      'Rabbit,Rocket,Doe,2025-10-01,2025-11-01,,Bred,0,0,0,0,',
    ].join('\r\n');

    render(
      <KindlingCsvImportCard animals={animals} breedings={[]} onSave={onSave} />
    );
    expect(screen.getByText('Import Litter Records Spreadsheet (CSV)')).toBeTruthy();
    expect(screen.getByText(/Load the Litter Records Spreadsheet from Exporters\./)).toBeTruthy();
    expect(screen.queryByText(/kindling CSV/i)).toBeNull();
    fireEvent.change(screen.getByLabelText(/Choose Litter Records Spreadsheet/), {
      target: { files: [fileWithText(csv)] },
    });

    await waitFor(() => expect(screen.getByRole('status').textContent).toContain('Imported 1 row.'));
    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onSave.mock.calls[0][0]).toHaveLength(1);
    expect(screen.getByRole('status').textContent).toContain('Row 3: sire "Rocket" is not in the herd.');
  });

  it('imports a kindling CSV when crypto.randomUUID is missing', async () => {
    const realCrypto = globalThis.crypto;
    vi.stubGlobal('crypto', { getRandomValues: realCrypto.getRandomValues.bind(realCrypto) });
    const animals = [
      makeAnimal('buck', { species: 'Rabbit', name: 'Buck', sex: 'Male' }),
      makeAnimal('doe', { species: 'Rabbit', name: 'Doe', sex: 'Female' }),
    ];
    const onSave = vi.fn(async (_records: BreedingRecord[]) => {});
    const csv = [
      HEADER,
      'Rabbit,Buck,Doe,2025-08-01,2025-09-01,2025-09-03,Born,5,1,0,4,',
    ].join('\r\n');

    render(
      <KindlingCsvImportCard animals={animals} breedings={[]} onSave={onSave} />
    );
    fireEvent.change(screen.getByLabelText(/Choose Litter Records Spreadsheet/), {
      target: { files: [fileWithText(csv)] },
    });

    await waitFor(() => expect(screen.getByRole('status').textContent).toContain('Imported 1 row.'));
    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onSave.mock.calls[0][0][0].id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-a[0-9a-f]{3}-[0-9a-f]{12}$/
    );
  });
});
