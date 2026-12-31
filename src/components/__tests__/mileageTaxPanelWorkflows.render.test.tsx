// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Mileage & tax panel render coverage: the annual deduction KPIs and purpose table, the year /
 * purpose / search filters, the trip editor's validation and odometer delta, the two-step delete,
 * the CSV export hand-off and the printable annual report. Every assertion is a figure or a row the
 * breeder files, or a callback the screen hands the store.
 */

import type React from 'react';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MileageTaxPanel } from '../MileageTaxPanel';
import type { WorkspaceSnapshot, MileageLog, ShowEvent } from '../../domain/models';
import type { ClientContact } from '../../domain/models/clientRecords';
import { makeEmptySnapshot, makeSettings, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';
import { activeDataFrom } from './activeSpeciesDataFixture';

const { downloadTextFileMock } = vi.hoisted(() => ({
  downloadTextFileMock: vi.fn(
    async (_filename: string, _content: string, _mimeType: string) => undefined
  ),
}));

vi.mock('@utils/webFileActions', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@utils/webFileActions')>()),
  downloadTextFile: downloadTextFileMock,
}));

const TS = '2026-01-15T12:00:00.000Z';

const mileageLog = (overrides: Partial<MileageLog> & Pick<MileageLog, 'id'>): MileageLog => ({
  species: 'Rabbit',
  dateIso: '2026-03-14',
  purpose: 'Show Travel',
  origin: 'Home Facility',
  destination: 'County Fairgrounds',
  roundTrip: true,
  miles: 100,
  rateCentsPerMile: 70,
  taxDeductible: true,
  notes: '',
  createdAt: TS,
  updatedAt: TS,
  ...overrides,
});

const countyShow: ShowEvent = {
  id: 'show-1',
  species: 'Rabbit',
  name: 'County Fair Classic',
  location: ' Anytown',
  sanctioningBody: 'ARBA',
  eventDateIso: '2026-03-14',
  entryDeadlineIso: '2026-03-01',
  enteredAnimalIds: [],
  notes: '',
  createdAt: TS,
  updatedAt: TS,
};

const buyer: ClientContact = {
  id: 'client-1',
  species: 'Rabbit',
  fullName: 'Dana Reed',
  ranchOrHerdName: 'Reed Rabbitry',
  email: 'dana@example.com',
  phone: '555-0100',
  preferredContact: 'sms',
  clientKind: 'pet_buyer',
  cityState: 'Anytown, ST',
  shippingAddress: '',
  tags: [],
  notes: '',
  createdAt: TS,
  updatedAt: TS,
};

function buildWorkspace(
  options: { mileageLogs?: MileageLog[]; shows?: ShowEvent[]; clientContacts?: ClientContact[] } = {}
) {
  const settings = makeSettings({ workspaceName: 'Meadowbrook Rabbitry', breederName: 'Ada Lovelace' });
  const snapshot: WorkspaceSnapshot = makeEmptySnapshot({
    settings,
    speciesProfiles: [makeSpeciesProfile('Rabbit')],
    shows: options.shows ?? [countyShow],
    clientContacts: options.clientContacts ?? [buyer],
    mileageLogs: options.mileageLogs ?? [],
  });
  return { activeData: activeDataFrom(snapshot), settings };
}

function renderPanel(
  options: { mileageLogs?: MileageLog[]; shows?: ShowEvent[]; clientContacts?: ClientContact[] } = {}
) {
  const { activeData, settings } = buildWorkspace(options);
  type SaveMileageLog = React.ComponentProps<typeof MileageTaxPanel>['onSaveMileageLog'];
  const spies = {
    onSaveMileageLog: vi.fn<SaveMileageLog>(async () => true),
    onDeleteMileageLog: vi.fn(async () => undefined),
  };
  const view = render(
    <MileageTaxPanel
      activeData={activeData}
      settings={settings}
      onSaveMileageLog={spies.onSaveMileageLog}
      onDeleteMileageLog={spies.onDeleteMileageLog}
    />
  );
  return { ...spies, ...view, settings };
}

function defaultLogs(): MileageLog[] {
  return [
    mileageLog({
      id: 'log-a',
      destination: 'County Fairgrounds',
      miles: 100,
      parkingAndTollsCents: 1250,
      odometerStart: 1000,
      odometerEnd: 1100,
      vehicleLabel: 'Farm Truck',
      linkedShowId: 'show-1',
      linkedClientId: 'client-1',
      notes: 'Trailer load of four juniors',
    }),
    mileageLog({
      id: 'log-b',
      dateIso: '2026-05-02',
      purpose: 'Veterinary',
      origin: '',
      destination: 'Dr. Kim Clinic',
      miles: 50,
      taxDeductible: false,
      roundTrip: false,
    }),
    mileageLog({
      id: 'log-c',
      dateIso: '2025-11-20',
      purpose: 'Feed & Supply Run',
      destination: 'Feed Mill',
      miles: 20,
      rateCentsPerMile: 67,
    }),
  ];
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  downloadTextFileMock.mockClear();
});

describe('MileageTaxPanel empty state', () => {
  it('shows zeroed KPIs, the year default and the empty-ledger prompt', () => {
    renderPanel();

    expect(screen.getByText('Deductible Trips')).toBeTruthy();
    expect(screen.getByText('0 / 0')).toBeTruthy();
    expect(screen.getByText('Deductible Miles')).toBeTruthy();
    expect(screen.getByText('0.0 mi')).toBeTruthy();
    expect(screen.getByText('100% IRS logged')).toBeTruthy();
    expect(screen.getByText('Parking & Tolls')).toBeTruthy();
    expect(screen.getByText('Total Tax Deduction')).toBeTruthy();
    expect(screen.getAllByText('$0.00').length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByText(/Deduction Breakdown by Business Purpose/)).toBeNull();
    expect(screen.getByText('Contemporaneous Trip Ledger (0)')).toBeTruthy();
    expect(
      screen.getByText(
        'No mileage logs yet. Track show travel, vet runs, feed pickups, and deliveries for IRS Schedule F / C tax deduction documentation.'
      )
    ).toBeTruthy();
    expect(screen.queryByText(/No mileage logs match the current filter/)).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Log First Business Trip/ }));
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.getByText('Log Business Mileage Trip')).toBeTruthy();
  });

  it('mentions a filter only when logs exist and the filter hides them', () => {
    renderPanel({ mileageLogs: defaultLogs() });
    fireEvent.change(screen.getByLabelText('Search mileage trips'), { target: { value: 'zzz' } });
    expect(screen.getByText('No mileage logs match the current filter.')).toBeTruthy();
  });
});

describe('MileageTaxPanel annual figures', () => {
  it('totals the default tax year, its purpose rows and every ledger detail', () => {
    renderPanel({ mileageLogs: defaultLogs() });

    expect(screen.getByText('1 / 2')).toBeTruthy();
    expect(screen.getAllByText('100.0 mi').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('+50.0 non-deductible')).toBeTruthy();
    expect(screen.getAllByText('$12.50').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('$82.50').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('Mileage: $70.00')).toBeTruthy();

    const breakdown = screen.getByLabelText('Deduction breakdown by business purpose');
    const showRow = within(breakdown).getByText('Show Travel').closest('tr');
    expect(showRow?.textContent).toContain('1');
    expect(showRow?.textContent).toContain('100.0 mi');
    expect(showRow?.textContent).toContain('$82.50');
    const vetRow = within(breakdown).getByText('Veterinary').closest('tr');
    expect(vetRow?.textContent).toContain('0.0 mi');

    expect(screen.getByText('Home Facility → County Fairgrounds')).toBeTruthy();
    expect(screen.getByText(/100\.0 mi × \$0\.70\/mi/)).toBeTruthy();
    expect(screen.getByText('+$12.50 tolls/pkg')).toBeTruthy();
    expect(screen.getByText('Odo: 1000 → 1100')).toBeTruthy();
    expect(screen.getByText('Vehicle: Farm Truck')).toBeTruthy();
    expect(screen.getByText('Show: County Fair Classic')).toBeTruthy();
    expect(screen.getByText('Client: Dana Reed')).toBeTruthy();
    expect(screen.getByText('Trailer load of four juniors')).toBeTruthy();
    expect(screen.getByText('Round Trip')).toBeTruthy();

    expect(screen.getByText('Dr. Kim Clinic')).toBeTruthy();
    expect(screen.getByText('Non-Deductible')).toBeTruthy();
  });

  it('scopes the totals to another tax year and back to all years', () => {
    renderPanel({ mileageLogs: defaultLogs() });

    fireEvent.change(screen.getByLabelText('Tax Year:'), { target: { value: '2025' } });
    expect(screen.getByText('1 / 1')).toBeTruthy();
    expect(screen.getAllByText('20.0 mi').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('100% IRS logged')).toBeTruthy();
    expect(screen.getAllByText('$13.40').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('Mileage: $13.40')).toBeTruthy();
    expect(screen.queryByText('County Fairgrounds')).toBeNull();

    fireEvent.change(screen.getByLabelText('Tax Year:'), { target: { value: 'all' } });
    expect(screen.getByText('2 / 3')).toBeTruthy();
    expect(screen.getByText('120.0 mi')).toBeTruthy();
    expect(screen.getAllByText('$95.90').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Mileage: $83.40')).toBeTruthy();
  });
});

describe('MileageTaxPanel filters', () => {
  it('filters by purpose, then searches show, client, vehicle, notes and date', () => {
    renderPanel({ mileageLogs: defaultLogs() });

    fireEvent.change(screen.getByLabelText('Filter by trip purpose'), {
      target: { value: 'Veterinary' },
    });
    expect(screen.getByText('Contemporaneous Trip Ledger (1)')).toBeTruthy();
    expect(screen.getByText('Dr. Kim Clinic')).toBeTruthy();
    expect(screen.queryByText('Home Facility → County Fairgrounds')).toBeNull();

    fireEvent.change(screen.getByLabelText('Filter by trip purpose'), { target: { value: 'all' } });
    const search = screen.getByLabelText('Search mileage trips');

    fireEvent.change(search, { target: { value: 'county fair classic' } });
    expect(screen.getByText('Contemporaneous Trip Ledger (1)')).toBeTruthy();
    expect(screen.getByText('Home Facility → County Fairgrounds')).toBeTruthy();

    fireEvent.change(search, { target: { value: 'dana reed' } });
    expect(screen.getByText('Contemporaneous Trip Ledger (1)')).toBeTruthy();

    fireEvent.change(search, { target: { value: 'farm truck' } });
    expect(screen.getByText('Contemporaneous Trip Ledger (1)')).toBeTruthy();

    fireEvent.change(search, { target: { value: 'trailer load' } });
    expect(screen.getByText('Contemporaneous Trip Ledger (1)')).toBeTruthy();

    fireEvent.change(search, { target: { value: '2026-05-02' } });
    expect(screen.getByText('Contemporaneous Trip Ledger (1)')).toBeTruthy();
    expect(screen.getByText('Dr. Kim Clinic')).toBeTruthy();

    fireEvent.change(search, { target: { value: 'nowhere' } });
    expect(screen.getByText('Contemporaneous Trip Ledger (0)')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Clear search' }));
    expect(screen.getByText('Contemporaneous Trip Ledger (2)')).toBeTruthy();
  });
});

describe('MileageTaxPanel trip editor', () => {
  it('rejects bad miles, rates and destinations in that order', async () => {
    const harness = renderPanel();
    fireEvent.click(screen.getByRole('button', { name: /^Log Business Trip$/ }));
    const form = screen.getByRole('dialog').querySelector('form')!;

    fireEvent.change(screen.getByLabelText('Destination *'), { target: { value: 'Feed Mill' } });
    fireEvent.change(screen.getByLabelText('Total Miles Driven *'), { target: { value: '0' } });
    fireEvent.submit(form);
    expect(screen.getByRole('alert').textContent).toContain('Please enter miles driven greater than 0.');

    fireEvent.change(screen.getByLabelText('Total Miles Driven *'), { target: { value: '10' } });
    fireEvent.change(screen.getByLabelText('Rate (cents per mile)'), {
      target: { value: '-1' },
    });
    fireEvent.submit(form);
    expect(screen.getByRole('alert').textContent).toContain(
      'Please enter a valid IRS mileage rate in cents per mile.'
    );

    fireEvent.change(screen.getByLabelText('Rate (cents per mile)'), { target: { value: '70' } });
    fireEvent.change(screen.getByLabelText('Destination *'), { target: { value: '' } });
    fireEvent.submit(form);
    expect(screen.getByRole('alert').textContent).toContain('Please enter a trip destination.');
    expect(harness.onSaveMileageLog).not.toHaveBeenCalled();
  });

  it('derives miles from the odometer delta and refuses a backwards reading', () => {
    renderPanel();
    fireEvent.click(screen.getByRole('button', { name: /^Log Business Trip$/ }));

    fireEvent.change(screen.getByLabelText('Odometer Start'), { target: { value: '100' } });
    fireEvent.change(screen.getByLabelText('Odometer End'), { target: { value: '50' } });
    fireEvent.click(screen.getByRole('button', { name: /Use Odometer Delta/ }));
    expect(screen.getByRole('alert').textContent).toContain(
      'Enter a valid starting and higher ending odometer reading.'
    );

    fireEvent.change(screen.getByLabelText('Odometer End'), { target: { value: '223.4' } });
    fireEvent.click(screen.getByRole('button', { name: /Use Odometer Delta/ }));
    expect(screen.queryByRole('alert')).toBeNull();
    expect((screen.getByLabelText('Total Miles Driven *') as HTMLInputElement).value).toBe('123.4');
  });

  it('saves a fully described trip with the chosen IRS rate preset', async () => {
    const harness = renderPanel();
    fireEvent.click(screen.getByRole('button', { name: /^Log Business Trip$/ }));

    fireEvent.change(screen.getByLabelText('Trip Date *'), { target: { value: '2026-02-10' } });
    fireEvent.change(screen.getByLabelText('Business Purpose'), { target: { value: 'Veterinary' } });
    fireEvent.change(screen.getByLabelText('Vehicle (Optional)'), { target: { value: ' Truck ' } });
    fireEvent.change(screen.getByLabelText('Origin'), { target: { value: ' Home ' } });
    fireEvent.change(screen.getByLabelText('Destination *'), { target: { value: ' Equine Vet ' } });
    fireEvent.change(screen.getByLabelText('Total Miles Driven *'), { target: { value: '40' } });
    fireEvent.click(screen.getByRole('button', { name: /2024 IRS Business/ }));
    expect((screen.getByLabelText('Rate (cents per mile)') as HTMLInputElement).value).toBe('67');
    fireEvent.change(screen.getByLabelText('Parking & Tolls (USD)'), {
      target: { value: '4.25' },
    });
    fireEvent.change(screen.getByLabelText('Linked Show (Optional)'), {
      target: { value: 'show-1' },
    });
    fireEvent.change(screen.getByLabelText('Linked Client (Optional)'), {
      target: { value: 'client-1' },
    });
    fireEvent.change(screen.getByLabelText('Notes'), { target: { value: ' spring check ' } });

    expect(screen.getByText(/Calculated Deduction \(40\.0 mi × \$0\.67 \+ tolls\)/)).toBeTruthy();
    expect(screen.getByText('$31.05')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Save Mileage Trip' }));
    await waitFor(() => expect(harness.onSaveMileageLog).toHaveBeenCalledTimes(1));
    expect(harness.onSaveMileageLog).toHaveBeenCalledWith({
      species: 'Rabbit',
      dateIso: '2026-02-10',
      purpose: 'Veterinary',
      origin: 'Home',
      destination: 'Equine Vet',
      roundTrip: true,
      miles: 40,
      rateCentsPerMile: 67,
      parkingAndTollsCents: 425,
      vehicleLabel: 'Truck',
      linkedShowId: 'show-1',
      linkedClientId: 'client-1',
      taxDeductible: true,
      notes: 'spring check',
    });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('keeps the editor open when the store refuses the trip', async () => {
    const harness = renderPanel();
    harness.onSaveMileageLog.mockResolvedValueOnce(null);
    fireEvent.click(screen.getByRole('button', { name: /^Log Business Trip$/ }));

    fireEvent.change(screen.getByLabelText('Destination *'), { target: { value: 'Feed Mill' } });
    fireEvent.change(screen.getByLabelText('Total Miles Driven *'), { target: { value: '12' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Mileage Trip' }));

    await waitFor(() => expect(harness.onSaveMileageLog).toHaveBeenCalledTimes(1));
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect((screen.getByLabelText('Destination *') as HTMLInputElement).value).toBe('Feed Mill');
  });

  it('prefills an existing trip, saves its changes and closes on request', async () => {
    const harness = renderPanel({ mileageLogs: defaultLogs() });

    fireEvent.click(screen.getByRole('button', { name: 'Edit trip to County Fairgrounds' }));
    expect(screen.getByText('Edit Business Mileage Trip')).toBeTruthy();
    expect((screen.getByLabelText('Total Miles Driven *') as HTMLInputElement).value).toBe('100');
    expect((screen.getByLabelText('Rate (cents per mile)') as HTMLInputElement).value).toBe('70');
    expect((screen.getByLabelText('Parking & Tolls (USD)') as HTMLInputElement).value).toBe('12.50');
    expect((screen.getByLabelText('Odometer Start') as HTMLInputElement).value).toBe('1000');
    expect((screen.getByLabelText('Odometer End') as HTMLInputElement).value).toBe('1100');

    fireEvent.change(screen.getByLabelText('Total Miles Driven *'), { target: { value: '120' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Trip Changes' }));
    await waitFor(() => expect(harness.onSaveMileageLog).toHaveBeenCalledTimes(1));
    expect(harness.onSaveMileageLog).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'log-a', miles: 120, odometerStart: 1000, odometerEnd: 1100 })
    );

    fireEvent.click(screen.getByRole('button', { name: 'Edit trip to County Fairgrounds' }));
    fireEvent.click(screen.getByRole('button', { name: 'Close mileage modal' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

describe('MileageTaxPanel delete and exports', () => {
  it('asks before deleting a trip', async () => {
    const harness = renderPanel({ mileageLogs: defaultLogs() });

    fireEvent.click(screen.getByRole('button', { name: 'Delete trip to County Fairgrounds' }));
    expect(screen.getByRole('alert').textContent).toMatch(/Delete the trip to County Fairgrounds on/);
    expect(screen.getByRole('alert').textContent).toMatch(/This cannot be undone\./);
    fireEvent.click(screen.getByRole('button', { name: 'Keep' }));
    expect(screen.queryByRole('button', { name: 'Yes, delete' })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Delete trip to County Fairgrounds' }));
    fireEvent.click(screen.getByRole('button', { name: 'Yes, delete' }));
    await waitFor(() => expect(harness.onDeleteMileageLog).toHaveBeenCalledWith('log-a'));
  });

  it('exports the filtered trips as CSV for the selected period', async () => {
    renderPanel({ mileageLogs: defaultLogs() });

    fireEvent.click(screen.getByRole('button', { name: /Export Tax CSV/ }));
    await waitFor(() => expect(downloadTextFileMock).toHaveBeenCalledTimes(1));
    const [filename, csv, mime] = downloadTextFileMock.mock.calls[0];
    expect(filename).toBe('rabbit-mileage-tax-2026.csv');
    expect(mime).toBe('text/csv;charset=utf-8');
    expect(csv).toContain('County Fairgrounds');
    expect(csv).toContain('$82.50');
    expect(csv).toContain('County Fair Classic');
    expect(csv).not.toContain('Feed Mill');

    fireEvent.change(screen.getByLabelText('Tax Year:'), { target: { value: 'all' } });
    fireEvent.click(screen.getByRole('button', { name: /Export Tax CSV/ }));
    await waitFor(() => expect(downloadTextFileMock).toHaveBeenCalledTimes(2));
    const [allYearsName, allYearsCsv] = downloadTextFileMock.mock.calls[1];
    expect(allYearsName).toBe('rabbit-mileage-tax-all-years.csv');
    expect(allYearsCsv).toContain('Feed Mill');
  });

  it('shows a plain error when the CSV download fails', async () => {
    downloadTextFileMock.mockRejectedValueOnce(new Error('blocked by the browser'));
    renderPanel({ mileageLogs: defaultLogs() });

    fireEvent.click(screen.getByRole('button', { name: /Export Tax CSV/ }));
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toContain(
        'The mileage CSV could not be saved. Check the download settings in your browser, then try again.'
      )
    );
  });

  it('opens the printable annual report with the year totals and closes it', () => {
    renderPanel({ mileageLogs: defaultLogs() });

    fireEvent.click(screen.getByRole('button', { name: /Annual Tax Report/ }));
    const dialog = screen.getByRole('dialog', {
      name: 'Rabbit Annual Mileage & Tax Report (2026)',
    });
    const frame = dialog.querySelector('iframe');
    const html = frame?.getAttribute('srcdoc') ?? frame?.getAttribute('src') ?? '';
    expect(html).toContain('Meadowbrook Rabbitry');
    expect(html).toContain('Ada Lovelace');
    expect(html).toContain('Rabbit');
    expect(html).toContain('$82.50');
    expect(html).toContain('County Fairgrounds');

    fireEvent.click(within(dialog).getAllByLabelText('Close preview')[0]);
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
