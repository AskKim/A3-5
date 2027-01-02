// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Choosing a kindling CSV previews the rows; confirming saves them and shows
 * the imported count plus each skipped row with its reason.
 * PART 2 — FOR AI / DEVELOPERS: Renders the real `KindlingCsvImportCard` and drives its file input
 * through `planKindlingImport`, including the skipped-row list.
 */

import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { KindlingCsvImportCard } from '../KindlingCsvImportCard';
import { makeAnimal } from '../../../domain/__tests__/testFixtures';
import type { BreedingRecord } from '../../../domain/models';
import { MAX_CSV_TEXT_BYTES } from '../../../domain/inputSanitization';

const HEADER =
  'Species,Dam,Sire,Bred_Date,Due_Date,Kindling_Date,Status,Live_Born,Stillborn,Fostered,Weaned,Notes';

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
      'Rabbit,Doe,Buck,2025-08-01,2025-09-01,2025-09-03,Born,5,1,0,4,',
      'Rabbit,Doe,Doe,2025-10-01,2025-11-01,,Bred,0,0,0,0,',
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

    await waitFor(() => expect(screen.getByText(/Preview:/)).toBeTruthy());
    expect(onSave).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText('Import these rows'));
    await waitFor(() => expect(screen.getByRole('status').textContent).toContain('Imported 1 row.'));
    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onSave.mock.calls[0][0]).toHaveLength(1);
    expect(screen.getByRole('status').textContent).toContain(
      'Row 3: sire "Doe" is recorded as Female, not Male.'
    );
  });

  it('offers placeholder parents for a row whose sire is not in the herd', async () => {
    const animals = [
      makeAnimal('doe', { species: 'Rabbit', name: 'Doe', sex: 'Female' }),
    ];
    const onSave = vi.fn(async (_records: BreedingRecord[]) => {});
    const onSavePlaceholders = vi.fn(async (_animals: unknown[]) => {});
    const csv = [
      HEADER,
      'Rabbit,Doe,Rocket,2025-10-01,2025-11-01,,Bred,0,0,0,0,',
    ].join('\r\n');

    render(
      <KindlingCsvImportCard
        animals={animals}
        breedings={[]}
        onSave={onSave}
        onSavePlaceholders={onSavePlaceholders}
      />
    );
    fireEvent.change(screen.getByLabelText(/Choose Litter Records Spreadsheet/), {
      target: { files: [fileWithText(csv)] },
    });

    await waitFor(() => expect(screen.getByText(/Preview:/)).toBeTruthy());
    expect(screen.getByText(/Missing parent:/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Create the placeholder parents and import' }));
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(onSavePlaceholders).toHaveBeenCalledTimes(1);
    expect(onSavePlaceholders.mock.calls[0][0]).toHaveLength(1);
    expect(screen.getByRole('status').textContent).toContain('Imported 1 row.');
    expect(screen.getByRole('status').textContent).toContain('1 placeholder parent added');
  });

  it('skips the rows with a missing parent when the keeper asks', async () => {
    const animals = [makeAnimal('doe', { species: 'Rabbit', name: 'Doe', sex: 'Female' })];
    const onSave = vi.fn(async (_records: BreedingRecord[]) => {});
    const onSavePlaceholders = vi.fn(async (_animals: unknown[]) => {});
    const csv = [
      HEADER,
      'Rabbit,Doe,Rocket,2025-10-01,2025-11-01,,Bred,0,0,0,0,',
    ].join('\r\n');

    render(
      <KindlingCsvImportCard
        animals={animals}
        breedings={[]}
        onSave={onSave}
        onSavePlaceholders={onSavePlaceholders}
      />
    );
    fireEvent.change(screen.getByLabelText(/Choose Litter Records Spreadsheet/), {
      target: { files: [fileWithText(csv)] },
    });

    await waitFor(() => expect(screen.getByText(/Preview:/)).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: 'Skip the rows with a missing parent' }));
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(onSavePlaceholders).not.toHaveBeenCalled();
    expect(onSave.mock.calls[0][0]).toHaveLength(0);
  });

  it('saves one batch when Import these rows is pressed twice before the first save finishes', async () => {
    const animals = [
      makeAnimal('buck', { species: 'Rabbit', name: 'Buck', sex: 'Male' }),
      makeAnimal('doe', { species: 'Rabbit', name: 'Doe', sex: 'Female' }),
    ];
    let releaseSave!: () => void;
    const saveGate = new Promise<void>((resolve) => {
      releaseSave = resolve;
    });
    const onSave = vi.fn(() => saveGate);
    const csv = [
      HEADER,
      'Rabbit,Doe,Buck,2025-08-01,2025-09-01,2025-09-03,Born,5,1,0,4,',
    ].join('\r\n');

    render(<KindlingCsvImportCard animals={animals} breedings={[]} onSave={onSave} />);
    fireEvent.change(screen.getByLabelText(/Choose Litter Records Spreadsheet/), {
      target: { files: [fileWithText(csv)] },
    });

    await waitFor(() => expect(screen.getByText(/Preview:/)).toBeTruthy());
    const importButton = screen.getByRole('button', { name: 'Import these rows' });
    fireEvent.click(importButton);
    fireEvent.click(importButton);
    await act(async () => {
      releaseSave();
      await saveGate;
    });

    expect(onSave).toHaveBeenCalledTimes(1);
    expect(await screen.findByRole('status')).toHaveProperty(
      'textContent',
      'Imported 1 row.'
    );
  });

  it('shows a failed save as a plain sentence and opens Recovery when storage is full', async () => {
    const animals = [
      makeAnimal('buck', { species: 'Rabbit', name: 'Buck', sex: 'Male' }),
      makeAnimal('doe', { species: 'Rabbit', name: 'Doe', sex: 'Female' }),
    ];
    const onSave = vi.fn(async () => {
      throw new Error('QuotaExceededError: disk full (raw browser detail)');
    });
    const onOpenRecoveryBackups = vi.fn();
    const csv = [
      HEADER,
      'Rabbit,Doe,Buck,2025-08-01,2025-09-01,2025-09-03,Born,5,1,0,4,',
    ].join('\r\n');

    render(
      <KindlingCsvImportCard
        animals={animals}
        breedings={[]}
        onSave={onSave}
        onOpenRecoveryBackups={onOpenRecoveryBackups}
      />
    );
    fireEvent.change(screen.getByLabelText(/Choose Litter Records Spreadsheet/), {
      target: { files: [fileWithText(csv)] },
    });

    await waitFor(() => expect(screen.getByText(/Preview:/)).toBeTruthy());
    fireEvent.click(screen.getByText('Import these rows'));
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toContain(
        'Could not save the imported rows; nothing was changed, so try again.'
      )
    );
    expect(screen.getByRole('alert').textContent).not.toContain('QuotaExceededError');
    expect(screen.getByRole('alert').textContent).not.toContain('disk full');
    expect(screen.queryByRole('status')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Rescue Toolbox' }));
    expect(onOpenRecoveryBackups).toHaveBeenCalledTimes(1);
  });

  it('refuses an empty kindling CSV before reading its text', async () => {
    const animals = [
      makeAnimal('buck', { species: 'Rabbit', name: 'Buck', sex: 'Male' }),
      makeAnimal('doe', { species: 'Rabbit', name: 'Doe', sex: 'Female' }),
    ];
    const onSave = vi.fn(async (_records: BreedingRecord[]) => {});
    const text = vi.fn(async () => '');
    const file = new File([], 'empty-kindling.csv', { type: 'text/csv' });
    Object.defineProperty(file, 'text', { value: text });

    render(<KindlingCsvImportCard animals={animals} breedings={[]} onSave={onSave} />);
    fireEvent.change(screen.getByLabelText(/Choose Litter Records Spreadsheet/), {
      target: { files: [file] },
    });

    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toContain(
        'File "empty-kindling.csv" is empty (0 bytes). Pick another file.'
      )
    );
    expect(text).not.toHaveBeenCalled();
    expect(onSave).not.toHaveBeenCalled();
  });

  it('refuses an oversized kindling CSV before reading its text', async () => {
    const animals = [
      makeAnimal('buck', { species: 'Rabbit', name: 'Buck', sex: 'Male' }),
      makeAnimal('doe', { species: 'Rabbit', name: 'Doe', sex: 'Female' }),
    ];
    const onSave = vi.fn(async (_records: BreedingRecord[]) => {});
    const text = vi.fn(async () => HEADER);
    const file = new File(['x'], 'huge.csv', { type: 'text/csv' });
    Object.defineProperty(file, 'size', { value: MAX_CSV_TEXT_BYTES + 1 });
    Object.defineProperty(file, 'text', { value: text });

    render(<KindlingCsvImportCard animals={animals} breedings={[]} onSave={onSave} />);
    fireEvent.change(screen.getByLabelText(/Choose Litter Records Spreadsheet/), {
      target: { files: [file] },
    });

    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('too large'));
    expect(text).not.toHaveBeenCalled();
    expect(onSave).not.toHaveBeenCalled();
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
      'Rabbit,Doe,Buck,2025-08-01,2025-09-01,2025-09-03,Born,5,1,0,4,',
    ].join('\r\n');

    render(
      <KindlingCsvImportCard animals={animals} breedings={[]} onSave={onSave} />
    );
    fireEvent.change(screen.getByLabelText(/Choose Litter Records Spreadsheet/), {
      target: { files: [fileWithText(csv)] },
    });

    await waitFor(() => expect(screen.getByText(/Preview:/)).toBeTruthy());
    fireEvent.click(screen.getByText('Import these rows'));
    await waitFor(() => expect(screen.getByRole('status').textContent).toContain('Imported 1 row.'));
    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onSave.mock.calls[0][0][0].id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-a[0-9a-f]{3}-[0-9a-f]{12}$/
    );
  });
});

describe('KindlingCsvImportCard sample-parent rows', () => {
  it('saves nothing on file pick and lets the keeper skip just the sample-parent rows', async () => {
    const animals = [
      makeAnimal('seed-rabbit-sire', { species: 'Rabbit', name: 'Sample Sire', sex: 'Male' }),
      makeAnimal('buck', { species: 'Rabbit', name: 'Buck', sex: 'Male' }),
      makeAnimal('doe', { species: 'Rabbit', name: 'Doe', sex: 'Female' }),
    ];
    const onSave = vi.fn(async (_records: BreedingRecord[]) => {});
    const csv = [
      HEADER,
      'Rabbit,Doe,Sample Sire,2025-08-01,2025-09-01,2025-09-03,Born,5,1,0,4,',
      'Rabbit,Doe,Buck,2025-10-01,2025-11-01,2025-11-03,Born,4,0,0,4,',
    ].join('\r\n');

    render(<KindlingCsvImportCard animals={animals} breedings={[]} onSave={onSave} />);
    fireEvent.change(screen.getByLabelText(/Choose Litter Records Spreadsheet/), {
      target: { files: [fileWithText(csv)] },
    });

    await waitFor(() =>
      expect(screen.getByText(/Sample parent warning/)).toBeTruthy()
    );
    expect(onSave).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: /Skip the sample-parent rows/ }));
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(onSave.mock.calls[0][0]).toHaveLength(1);
    expect(onSave.mock.calls[0][0][0].sireId).toBe('buck');
  });
});
