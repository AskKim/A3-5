// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Breeding calendar flows: the month grid and its navigation, the bred/due/birth/wean markers,
 * the KPI strip, the selected-day inspector, the moon and holiday toggles, and the opt-in weather
 * drawer's enable, unit, manual-coordinate, search, refresh and strip paths.
 */

import { useState } from 'react';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BreedingCalendarPanel } from '../BreedingCalendarPanel';
import {
  DEFAULT_WEATHER_FORECAST_SETTINGS,
  todayDateIso,
  type Animal,
  type BreedingRecord,
  type ShowEvent,
  type SpeciesProfile,
  type WorkspaceSettings,
  type WorkspaceSnapshot,
  type WorkspaceTask,
} from '../../domain/models';
import { makeAnimal, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';
import { logBreedingAction, type BreedingDeps } from '../../hooks/workspaceStore/useBreeding';
import type { WeatherForecastBundle } from '../../domain/breedingCalendar';

const weatherMocks = vi.hoisted(() => ({
  readCached: vi.fn(),
  isFresh: vi.fn(),
  fetchForecast: vi.fn(),
  searchLocations: vi.fn(),
}));

vi.mock('../../app/ports/weatherForecast', () => ({
  readCachedWeatherForecast: (...args: unknown[]) => weatherMocks.readCached(...args),
  isWeatherCacheFresh: (...args: unknown[]) => weatherMocks.isFresh(...args),
  fetchWeeklyWeatherForecast: (...args: unknown[]) => weatherMocks.fetchForecast(...args),
  searchWeatherLocations: (...args: unknown[]) => weatherMocks.searchLocations(...args),
}));

// The Shows module is hidden in the shipped build, and a hidden module takes its events off this
// calendar. These cases cover the show pills, so the one switch is forced on here.
vi.mock('@engine/primitives/appConfig', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@engine/primitives/appConfig')>();
  const forced = new Set(['shows']);
  return {
    ...actual,
    isModuleEnabled: (config: Parameters<typeof actual.isModuleEnabled>[0], id: string) =>
      forced.has(id) ? true : actual.isModuleEnabled(config, id),
  };
});

const TODAY = todayDateIso();
const [YEAR, MONTH, TODAY_DAY] = TODAY.split('-').map(Number);
const FORECAST_DAY_A = TODAY_DAY === 5 || TODAY_DAY === 6 ? 18 : 5;
const FORECAST_DAY_B = FORECAST_DAY_A + 1;

function dateOn(day: number): string {
  return `${YEAR}-${String(MONTH).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/** A day cell is found by its ISO date: its accessible name is the full date, not the day number. */
function dayButton(day: number): HTMLElement {
  const cell = document.querySelector<HTMLElement>(`button[aria-description="${dateOn(day)}"]`);
  if (!cell) throw new Error(`no day cell for ${dateOn(day)}`);
  return cell;
}

/**
 * The month-grid cell for one day, found by its `aria-description` date.
 *
 * A bare `screen.getByText` also matches the selected-day panel, which repeats today's events, so a
 * fixture that lands on today's day number would fail on the calendar alone.
 */
function dayCell(day: number): HTMLElement {
  const cell = [...document.querySelectorAll<HTMLElement>('button[aria-description]')].find(
    (button) => button.getAttribute('aria-description') === dateOn(day)
  );
  if (!cell) throw new Error(`No month-grid cell for ${dateOn(day)}`);
  return cell;
}

const species: SpeciesProfile = makeSpeciesProfile('Rabbit');

const dam: Animal = {
  id: 'a-dam',
  name: 'Daisy',
  species: 'Rabbit',
  sex: 'Female',
  breed: 'New Zealand',
  variety: 'White',
  tattoo: 'D1',
  genotypeRaw: '',
  createdAt: TODAY,
  updatedAt: TODAY,
} as Animal;

const sire: Animal = {
  id: 'a-sire',
  name: 'Buck',
  species: 'Rabbit',
  sex: 'Male',
  breed: 'New Zealand',
  variety: 'White',
  tattoo: 'S1',
  genotypeRaw: '',
  createdAt: TODAY,
  updatedAt: TODAY,
} as Animal;

function breeding(overrides: Partial<BreedingRecord> = {}): BreedingRecord {
  return {
    id: 'b1',
    species: 'Rabbit',
    sireId: sire.id,
    damId: dam.id,
    sireName: sire.name,
    damName: dam.name,
    bredDateIso: dateOn(2),
    expectedDueDateIso: dateOn(24),
    actualBirthDateIso: '',
    projectedCoiPercent: 0,
    liveCount: 0,
    stillbornCount: 0,
    fosteredCount: 0,
    weanedCount: 0,
    offspringCreated: false,
    status: 'Bred',
    notes: '',
    createdAt: `${TODAY}T00:00:00.000Z`,
    updatedAt: `${TODAY}T00:00:00.000Z`,
    ...overrides,
  };
}

function task(overrides: Partial<WorkspaceTask> = {}): WorkspaceTask {
  return {
    id: 't1',
    species: 'Rabbit',
    title: 'Nestbox check',
    category: 'Nestbox',
    priority: 'High',
    dueDateIso: dateOn(12),
    linkedAnimalId: dam.id,
    linkedAnimalName: dam.name,
    linkedBreedingId: '',
    completed: false,
    createdAt: TODAY,
    updatedAt: TODAY,
    ...overrides,
  };
}

function show(overrides: Partial<ShowEvent> = {}): ShowEvent {
  return {
    id: 's1',
    species: 'Rabbit',
    name: 'Spring Classic',
    location: 'Fairgrounds',
    sanctioningBody: 'ARBA',
    eventDateIso: dateOn(15),
    entryDeadlineIso: '',
    enteredAnimalIds: [dam.id],
    notes: '',
    createdAt: TODAY,
    updatedAt: TODAY,
    ...overrides,
  };
}

function weatherSettings(overrides: Partial<WorkspaceSettings> = {}): WorkspaceSettings {
  return {
    id: 'default',
    workspaceName: 'Meadowbrook Rabbitry',
    breederName: 'Breeder',
    preferredUnit: 'lbs_oz',
    defaultSpecies: 'Rabbit',
    weatherForecast: { ...DEFAULT_WEATHER_FORECAST_SETTINGS },
    ...overrides,
  } as WorkspaceSettings;
}

function bundle(overrides: Partial<WeatherForecastBundle> = {}): WeatherForecastBundle {
  return {
    fetchedAtIso: `${TODAY}T06:30:00.000Z`,
    locationLabel: 'Copper Creek',
    latitude: 44.5,
    longitude: -72.9,
    days: [
      {
        dateIso: dateOn(FORECAST_DAY_A),
        tempMaxC: 10,
        tempMinC: 0,
        precipitationProbabilityMax: 40,
        weatherCode: 3,
        label: 'Overcast',
        iconEmoji: '☁️',
      },
      {
        dateIso: dateOn(FORECAST_DAY_B),
        tempMaxC: 20,
        tempMinC: 5,
        precipitationProbabilityMax: null,
        weatherCode: 0,
        label: 'Clear Sky',
        iconEmoji: '☀️',
      },
    ],
    ...overrides,
  };
}

/**
 * A harness whose settings prop follows the saved patch, like the real store: the settings-change
 * effect runs when coordinates or the label change.
 */
function renderStatefulPanel(
  initialSettings: WorkspaceSettings = weatherSettings(),
  onUpdateSettingsSpy?: (
    patch: Partial<WorkspaceSettings>,
    options?: { silent?: boolean }
  ) => Promise<void> | void
) {
  function StatefulPanel() {
    const [settings, setSettings] = useState<WorkspaceSettings>(initialSettings);
    return (
      <BreedingCalendarPanel
        speciesProfile={species}
        breedings={[breeding()]}
        tasks={[task()]}
        shows={[show()]}
        animals={[dam, sire]}
        settings={settings}
        onUpdateSettings={(patch, options) => {
          onUpdateSettingsSpy?.(patch, options);
          setSettings((prev) => ({ ...prev, ...patch }));
        }}
      />
    );
  }
  render(<StatefulPanel />);
}

function renderPanel(options: {
  breedings?: BreedingRecord[];
  tasks?: WorkspaceTask[];
  shows?: ShowEvent[];
  settings?: WorkspaceSettings;
  onUpdateSettings?: (patch: Partial<WorkspaceSettings>) => Promise<void> | void;
  showHeading?: boolean;
} = {}) {
  const onUpdateSettings = options.onUpdateSettings ?? vi.fn();
  render(
    <BreedingCalendarPanel
      speciesProfile={species}
      breedings={options.breedings ?? [breeding()]}
      tasks={options.tasks ?? [task()]}
      shows={options.shows ?? [show()]}
      animals={[dam, sire]}
      settings={options.settings ?? weatherSettings()}
      onUpdateSettings={onUpdateSettings}
      showHeading={options.showHeading}
    />
  );
  return { onUpdateSettings };
}

beforeEach(() => {
  weatherMocks.readCached.mockReturnValue(null);
  weatherMocks.isFresh.mockReturnValue(true);
  weatherMocks.fetchForecast.mockResolvedValue({
    bundle: null,
    source: 'offline',
    message: 'You are offline — showing the last saved forecast.',
  });
  weatherMocks.searchLocations.mockResolvedValue({ results: [], offline: false });
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('BreedingCalendarPanel month grid', () => {
  it('renders the header, weekday row and month KPI counts', () => {
    renderPanel();

    expect(screen.getByRole('heading', { name: /Rabbit Breeding & Moon Calendar/i })).toBeTruthy();
    for (const day of ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']) {
      expect(screen.getByText(day)).toBeTruthy();
    }
    const kpi = screen.getByText(/Month Events:/).closest('span');
    expect(kpi?.textContent).toContain('4');
    expect(screen.getByText(/^Due:/).textContent).toContain('1');
    expect(screen.getByText(/^Kindlings:/).textContent).toContain('0');
    expect(screen.getByText(/^Tasks:/).textContent).toContain('1');
    expect(screen.getByText(/^Shows:/).textContent).toContain('1');
    const strip = screen.getByText(/Month Events:/).closest('span')?.parentElement;
    expect(strip?.textContent).toContain('Bred: 1');
    expect(screen.getByText(/^Wean targets:/).textContent).toContain('0');
    expect(screen.getByText(/^Entry deadlines:/).textContent).toContain('0');
  });

  it('folds the same-day kindling chore into the due event and counts it once', () => {
    renderPanel({
      tasks: [
        task({
          id: 't-kindling',
          title: 'Expected Kindling Check & Kit Count: Daisy (× Buck)',
          category: 'Birth Check',
          dueDateIso: dateOn(24),
          linkedBreedingId: 'b1',
        }),
      ],
      shows: [],
    });

    // Bred plus the single folded due pill; the chore is inside the due event, not beside it.
    expect(screen.getByText(/Month Events:/).closest('span')?.textContent).toContain('2');
    expect(screen.getByText(/^Due:/).textContent).toContain('1');
    expect(screen.getByText(/^Tasks:/).textContent).toContain('0');
    expect(screen.queryByText('Expected Kindling Check & Kit Count: Daisy (× Buck)')).toBeNull();
  });

  it('prints the bred, due, chore and show events on their days', () => {
    renderPanel();

    expect(within(dayCell(2)).getByText('Bred: Daisy × Buck')).toBeTruthy();
    expect(within(dayCell(24)).getByText('Due (Kindling): Daisy × Buck')).toBeTruthy();
    expect(within(dayCell(12)).getByText('Nestbox check')).toBeTruthy();
    expect(within(dayCell(15)).getByText('Show: Spring Classic')).toBeTruthy();
  });

  it('collapses a busy day to two events and a more-count', () => {
    renderPanel({
      tasks: [
        task({ id: 't1', title: 'Nestbox check', dueDateIso: dateOn(9) }),
        task({ id: 't2', title: 'Weigh kits', category: 'Care', dueDateIso: dateOn(9) }),
        task({ id: 't3', title: 'Palpate doe', category: 'Palpation', dueDateIso: dateOn(9) }),
        task({ id: 't4', title: 'Clean cages', category: 'Care', dueDateIso: dateOn(9) }),
      ],
      breedings: [],
      shows: [],
    });

    expect(screen.getByText('+2 more')).toBeTruthy();

    // The pill names the same four items the grid accounts for: two chips and the +2 marker.
    const drawnChips = [...document.querySelectorAll('button[aria-description] [title]')].filter(
      (el) => (el.getAttribute('title') || '').includes(' — ')
    ).length;
    expect(screen.getByText(/Month Events:/).closest('span')?.textContent).toContain('4');
    expect(screen.getByText(/^Tasks:/).textContent).toContain('4');
    expect(drawnChips + 2).toBe(4);
  });

  it('drops its own heading when the hosting dialog already names the view', () => {
    renderPanel({ showHeading: false });

    expect(screen.queryByRole('heading', { name: /Breeding & Moon Calendar/ })).toBeNull();
    // The words stay visible as a plain line, so nothing is lost from the screen.
    expect(screen.getByText(/Rabbit Breeding & Moon Calendar/)).toBeTruthy();
  });

  it('hides the show pills when the workspace stores no show at all', () => {
    renderPanel({ shows: [], tasks: [], breedings: [] });

    expect(screen.queryByText(/^Shows:/)).toBeNull();
    expect(screen.queryByText(/^Entry deadlines:/)).toBeNull();
    expect(screen.getByText(/Month Events:/).closest('span')?.textContent).toContain('0');
  });

  it('moves a month at a time and returns to today', () => {
    renderPanel();
    const nav = screen.getByRole('group', { name: 'Calendar month navigation' });
    const readMonth = () => within(nav).getByText(/\w+ \d{4}/).textContent;
    const initialLabel = readMonth();

    fireEvent.click(screen.getByRole('button', { name: 'Next month' }));
    expect(readMonth()).not.toBe(initialLabel);

    fireEvent.click(screen.getByRole('button', { name: 'Previous month' }));
    expect(readMonth()).toBe(initialLabel);

    fireEvent.click(screen.getByRole('button', { name: 'Next month' }));
    fireEvent.click(screen.getByRole('button', { name: 'Today' }));
    expect(readMonth()).toBe(initialLabel);
  });

  it('shows the selected day schedule and an empty-day sentence', () => {
    renderPanel();

    fireEvent.click(dayButton(12));
    const aside = screen.getByRole('complementary', { name: 'Selected day details' });
    expect(within(aside).getByText('Farm Schedule (1)')).toBeTruthy();
    expect(within(aside).getByText('Nestbox check')).toBeTruthy();
    expect(within(aside).getByText('Nestbox · Daisy')).toBeTruthy();

    const emptyDay = Math.min(28, 20);
    fireEvent.click(dayButton(emptyDay));
    expect(
      within(aside).getByText(
        'No rabbit breeding events, tasks, or shows are scheduled on this date. Pick another date, or log a pairing or add a task with a date to fill the day.'
      )
    ).toBeTruthy();
  });

  it('marks a completed chore as done while keeping its title', () => {
    renderPanel({ tasks: [task({ completed: true })] });
    fireEvent.click(dayButton(12));

    const aside = screen.getByRole('complementary', { name: 'Selected day details' });
    expect(within(aside).getByText('Nestbox check')).toBeTruthy();
  });

  it('toggles moon phases and holidays off the grid', () => {
    renderPanel();
    const moon = screen.getByRole('button', { name: /Moon Phases/ });
    const holidays = screen.getByRole('button', { name: /Holidays/ });
    expect(moon.getAttribute('aria-pressed')).toBe('true');

    fireEvent.click(moon);
    expect(moon.getAttribute('aria-pressed')).toBe('false');
    expect(screen.queryByText(/% lit · Day/)).toBeNull();

    fireEvent.click(holidays);
    expect(holidays.getAttribute('aria-pressed')).toBe('false');
  });
});

describe('BreedingCalendarPanel weather drawer', () => {
  it('asks about weather once and records a no so it never asks again', () => {
    const onUpdateSettings = vi.fn();
    renderPanel({ onUpdateSettings });

    expect(screen.getByText(/Add a 7-day forecast\?/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'No thanks' }));
    expect(onUpdateSettings).toHaveBeenCalledWith(
      { weatherForecast: expect.objectContaining({ promptAnswered: true, enabled: false }) },
      { silent: true }
    );

    // The stored answer survives a reload: the question is gone and the drawer stays closed.
    cleanup();
    renderPanel({
      settings: weatherSettings({
        weatherForecast: { ...DEFAULT_WEATHER_FORECAST_SETTINGS, promptAnswered: true },
      }),
    });
    expect(screen.queryByText(/Add a 7-day forecast\?/)).toBeNull();
    expect(screen.queryByText(/Optional Online 7-Day Weather Strip/)).toBeNull();
  });

  it('never asks a keeper who already turned weather on', () => {
    renderPanel({
      settings: weatherSettings({
        weatherForecast: {
          ...DEFAULT_WEATHER_FORECAST_SETTINGS,
          enabled: true,
          latitude: 44.5,
          longitude: -72.9,
        },
      }),
    });

    expect(screen.queryByText(/Add a 7-day forecast\?/)).toBeNull();
  });

  it('opens the opt-in drawer and enables weather through the settings writer', async () => {
    const { onUpdateSettings } = renderPanel();

    fireEvent.click(screen.getByRole('button', { name: /Weather Opt-In/ }));
    expect(screen.getByText(/Optional Online 7-Day Weather Strip/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Enable Weather' }));
    await waitFor(() =>
      expect(onUpdateSettings).toHaveBeenCalledWith(
        expect.objectContaining({
          weatherForecast: expect.objectContaining({ enabled: true }),
        }),
        { silent: false }
      )
    );
  });

  it('writes the temperature unit silently', async () => {
    const { onUpdateSettings } = renderPanel();

    fireEvent.click(screen.getByRole('button', { name: 'Weather Opt-In' }));
    fireEvent.click(screen.getByRole('button', { name: '°C' }));

    await waitFor(() =>
      expect(onUpdateSettings).toHaveBeenCalledWith(
        expect.objectContaining({
          weatherForecast: expect.objectContaining({ temperatureUnit: 'C' }),
        }),
        { silent: true }
      )
    );
  });

  it('refuses an out-of-range latitude and longitude in the manual form', () => {
    renderPanel();
    fireEvent.click(screen.getByRole('button', { name: 'Weather Opt-In' }));

    fireEvent.change(screen.getByLabelText('Latitude'), { target: { value: '120' } });
    fireEvent.change(screen.getByLabelText('Longitude'), { target: { value: '10' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(screen.getByRole('alert').textContent).toBe(
      'Enter a valid latitude between -90 and 90.'
    );

    fireEvent.change(screen.getByLabelText('Latitude'), { target: { value: '44' } });
    fireEvent.change(screen.getByLabelText('Longitude'), { target: { value: '200' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(screen.getByRole('alert').textContent).toBe(
      'Enter a valid longitude between -180 and 180.'
    );
  });

  it('saves manual coordinates and falls back to a coordinate label', async () => {
    const onUpdateSettings = vi.fn();
    renderStatefulPanel(weatherSettings(), onUpdateSettings);
    fireEvent.click(screen.getByRole('button', { name: 'Weather Opt-In' }));

    fireEvent.change(screen.getByLabelText('Latitude'), { target: { value: '45' } });
    fireEvent.change(screen.getByLabelText('Longitude'), { target: { value: '-72' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() =>
      expect(onUpdateSettings).toHaveBeenCalledWith(
        expect.objectContaining({
          weatherForecast: expect.objectContaining({
            enabled: true,
            locationLabel: '45.00, -72.00',
            latitude: 45,
            longitude: -72,
          }),
        }),
        { silent: false }
      )
    );
    await waitFor(() => expect(weatherMocks.fetchForecast).toHaveBeenCalled());
  });

  it('disables weather and refreshes a saved location through the port', async () => {
    const settings = weatherSettings({
      weatherForecast: {
        enabled: true,
        locationLabel: 'Copper Creek',
        latitude: 44.5,
        longitude: -72.9,
        temperatureUnit: 'F',
      },
    });
    const { onUpdateSettings } = renderPanel({ settings });

    fireEvent.click(screen.getByRole('button', { name: 'Refresh' }));
    await waitFor(() =>
      expect(weatherMocks.fetchForecast).toHaveBeenCalledWith({
        latitude: 44.5,
        longitude: -72.9,
        locationLabel: 'Copper Creek',
        forceRefresh: true,
      })
    );

    fireEvent.click(screen.getByRole('button', { name: 'Disable Weather' }));
    await waitFor(() =>
      expect(onUpdateSettings).toHaveBeenCalledWith(
        expect.objectContaining({
          weatherForecast: expect.objectContaining({ enabled: false }),
        }),
        { silent: false }
      )
    );
  });

  it('lists a searched city and applies it to the forecast settings', async () => {
    weatherMocks.searchLocations.mockResolvedValue({
      results: [{ label: 'Anytown, ST', latitude: 43.07, longitude: -89.4 }],
      offline: false,
    });
    weatherMocks.fetchForecast.mockResolvedValue({
      bundle: bundle(),
      source: 'live',
      message: 'Live 7-day forecast updated.',
    });
    const onUpdateSettings = vi.fn();
    renderStatefulPanel(weatherSettings(), onUpdateSettings);
    fireEvent.click(screen.getByRole('button', { name: 'Weather Opt-In' }));

    fireEvent.change(screen.getByPlaceholderText(/Anytown, ST or Sampleton, ST/), {
      target: { value: 'Anytown' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Search' }));

    const result = await screen.findByText('Anytown, ST');
    expect(screen.getByText('43.07, -89.40')).toBeTruthy();
    fireEvent.click(result);

    await waitFor(() =>
      expect(onUpdateSettings).toHaveBeenCalledWith(
        expect.objectContaining({
          weatherForecast: expect.objectContaining({
            enabled: true,
            locationLabel: 'Anytown, ST',
            latitude: 43.07,
            longitude: -89.4,
          }),
        }),
        { silent: false }
      )
    );
    expect(await screen.findByText('Live 7-day forecast updated.')).toBeTruthy();
  });

  it('shows the search port error instead of a result list', async () => {
    weatherMocks.searchLocations.mockResolvedValue({
      results: [],
      offline: false,
      error: 'Enter at least 2 characters to search.',
    });
    renderPanel();
    fireEvent.click(screen.getByRole('button', { name: 'Weather Opt-In' }));

    fireEvent.change(screen.getByPlaceholderText(/Anytown, ST or Sampleton, ST/), {
      target: { value: 'M' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Search' }));

    expect(
      (await screen.findByRole('alert')).textContent
    ).toBe('Enter at least 2 characters to search.');
  });

  it('renders the cached 7-day strip with temperatures and the day inspector weather', () => {
    weatherMocks.readCached.mockReturnValue(bundle());
    const settings = weatherSettings({
      weatherForecast: {
        enabled: true,
        locationLabel: 'Copper Creek',
        latitude: 44.5,
        longitude: -72.9,
        temperatureUnit: 'F',
      },
    });
    renderPanel({ settings });

    expect(screen.getByText('Copper Creek')).toBeTruthy();
    expect(screen.getByText(/Overcast/)).toBeTruthy();
    expect(screen.getByText(/Clear Sky/)).toBeTruthy();
    expect(screen.getByText(/Updated .* UTC/)).toBeTruthy();

    const stripDay = screen.getByText(/Overcast/).closest('button');
    expect(stripDay).not.toBeNull();
    fireEvent.click(stripDay!);

    const aside = screen.getByRole('complementary', { name: 'Selected day details' });
    expect(within(aside).getByText('Overcast')).toBeTruthy();
    expect(within(aside).getByText(/High .* · Low /)).toBeTruthy();
    expect(within(aside).getByText(/40% precip/)).toBeTruthy();
  });

  it('saves manual coordinates with exactly one forecast request (NETWORK-GAIN-LOSS-1-U)', async () => {
    weatherMocks.fetchForecast.mockResolvedValue({
      bundle: bundle(),
      source: 'live',
      message: 'Live 7-day forecast updated.',
    });
    renderStatefulPanel();
    fireEvent.click(screen.getByRole('button', { name: 'Weather Opt-In' }));

    fireEvent.change(screen.getByLabelText('Latitude'), { target: { value: '45' } });
    fireEvent.change(screen.getByLabelText('Longitude'), { target: { value: '-72' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByText('Live 7-day forecast updated.')).toBeTruthy();
    await new Promise((resolve) => setTimeout(resolve, 25));
    expect(weatherMocks.fetchForecast).toHaveBeenCalledTimes(1);
  });

  it('selects a searched location with exactly one forecast request (NETWORK-GAIN-LOSS-1-U)', async () => {
    weatherMocks.searchLocations.mockResolvedValue({
      results: [{ label: 'Anytown, ST', latitude: 43.07, longitude: -89.4 }],
      offline: false,
    });
    weatherMocks.fetchForecast.mockResolvedValue({
      bundle: bundle(),
      source: 'live',
      message: 'Live 7-day forecast updated.',
    });
    renderStatefulPanel();
    fireEvent.click(screen.getByRole('button', { name: 'Weather Opt-In' }));

    fireEvent.change(screen.getByPlaceholderText(/Anytown, ST or Sampleton, ST/), {
      target: { value: 'Anytown' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Search' }));
    fireEvent.click(await screen.findByText('Anytown, ST'));

    expect(await screen.findByText('Live 7-day forecast updated.')).toBeTruthy();
    await new Promise((resolve) => setTimeout(resolve, 25));
    expect(weatherMocks.fetchForecast).toHaveBeenCalledTimes(1);
  });

  it('shows Retry when saving manual coordinates fails to fetch the forecast (NETWORK-GAIN-LOSS-1-U)', async () => {
    weatherMocks.fetchForecast.mockResolvedValue({
      bundle: null,
      source: 'offline',
      message: 'Could not reach Open-Meteo — check your internet connection and try again.',
    });
    renderStatefulPanel();
    fireEvent.click(screen.getByRole('button', { name: 'Weather Opt-In' }));

    fireEvent.change(screen.getByLabelText('Latitude'), { target: { value: '45' } });
    fireEvent.change(screen.getByLabelText('Longitude'), { target: { value: '-72' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(
      await screen.findByText(
        'Could not reach Open-Meteo — check your internet connection and try again.'
      )
    ).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Retry' })).toBeTruthy();
    expect(weatherMocks.fetchForecast).toHaveBeenCalledTimes(1);
  });

  it('surfaces the offline message the forecast port returns', async () => {
    weatherMocks.fetchForecast.mockResolvedValue({
      bundle: null,
      source: 'offline',
      message: 'You are offline — showing the last saved forecast.',
    });
    const settings = weatherSettings({
      weatherForecast: {
        enabled: true,
        locationLabel: 'Copper Creek',
        latitude: 44.5,
        longitude: -72.9,
        temperatureUnit: 'F',
      },
    });
    renderPanel({ settings });

    await waitFor(() =>
      expect(
        screen.getByText('You are offline — showing the last saved forecast.')
      ).toBeTruthy()
    );
  });
});

/**
 * The V3 bar: reading records back out of the calendar.
 *
 * It starts where a keeper starts — a pairing written by the real `logBreedingAction` — and ends on
 * the month grid the Breeding page hosts. The arithmetic is checked against a month-end breeding and
 * a year-end one, with the expected due dates written as literals, so a one-day drift fails. The
 * grid is checked by walking to the due month with its own buttons and reading the day cells, and by
 * handing the open panel one more record, so a grid that only refreshes after a reload fails.
 */
describe('breeding records read back out of the month grid', () => {
  const buck = makeAnimal('a-buck', { name: 'Buck', tattoo: 'B1', sex: 'Male' });
  const daisy = makeAnimal('a-daisy', { name: 'Daisy', tattoo: 'D1', sex: 'Female' });
  const clover = makeAnimal('a-clover', { name: 'Clover', tattoo: 'C1', sex: 'Male' });
  const willow = makeAnimal('a-willow', { name: 'Willow', tattoo: 'W1', sex: 'Female' });

  /** The store deps `logBreedingAction` needs, with the real Rabbit profile and its 31-day gestation. */
  function breedingDeps(animals: Animal[]): BreedingDeps {
    const snapshot = {
      animals,
      breedings: [],
      tasks: [],
      speciesProfiles: [species],
      settings: weatherSettings(),
    } as unknown as WorkspaceSnapshot;
    return {
      snapshot,
      snapshotRef: { current: snapshot },
      activeSpeciesName: species.name,
      enqueueStoreMutation: vi.fn(async (fn: () => Promise<unknown>) =>
        fn()) as unknown as <T>(fn: () => Promise<T>) => Promise<T>,
      adapter: {
        saveAnimalsBatch: vi.fn(async () => undefined),
        saveBreeding: vi.fn(async () => undefined),
        saveTasksBatch: vi.fn(async () => undefined),
        saveTask: vi.fn(async () => undefined),
        deleteTasksBatch: vi.fn(async () => undefined),
        deleteBreeding: vi.fn(async () => undefined),
      },
      deviceId: 'dev-1',
      nextEntityRev: vi.fn((_id: string, rev?: number) => (rev ?? 0) + 1),
      allocateNextLogicalCounter: vi.fn(() => 1),
      nowIsoUtc: vi.fn(() => `${TODAY}T10:00:00.000Z`),
      recordOutboxOps: vi.fn(async () => undefined),
      reloadFromAdapter: vi.fn(async () => undefined),
      notify: vi.fn(),
      reportPersistenceFailure: vi.fn(),
      isOnline: vi.fn(() => false),
      setPendingCalendarSync: vi.fn(),
    };
  }

  /** Logs one pairing through the real writer and answers the record it saved. */
  async function logBreedingRecord(
    sireAnimal: Animal,
    damAnimal: Animal,
    bredDateIso: string
  ): Promise<BreedingRecord> {
    const deps = breedingDeps([sireAnimal, damAnimal]);
    const ok = await logBreedingAction(deps, {
      sire: sireAnimal,
      dam: damAnimal,
      bredDateIso,
      status: 'Bred',
      notes: '',
      autoScheduleChores: false,
    });
    expect(ok).toBe(true);
    const save = deps.adapter.saveBreeding as unknown as ReturnType<typeof vi.fn>;
    return save.mock.calls[0][0] as BreedingRecord;
  }

  /** The heading the panel prints for one `YYYY-MM` month. */
  function monthLabel(monthKey: string): string {
    const [year, month] = monthKey.split('-').map(Number);
    const name = new Intl.DateTimeFormat('en-US', { month: 'long', timeZone: 'UTC' }).format(
      new Date(Date.UTC(year, month - 1, 1))
    );
    return `${name} ${year}`;
  }

  const MONTH_NAMES = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ] as const;

  /** The month the grid shows now, read from its own heading, as a year * 12 + month number. */
  function shownMonthNumber(nav: HTMLElement): number {
    const label = within(nav).getByText(/\w+ \d{4}/).textContent ?? '';
    const [name, year] = label.split(' ');
    return Number(year) * 12 + MONTH_NAMES.indexOf(name as (typeof MONTH_NAMES)[number]) + 1;
  }

  /** Walks the grid to one month with its own Previous / Next buttons and proves it arrived. */
  function goToMonth(monthKey: string): void {
    const nav = screen.getByRole('group', { name: 'Calendar month navigation' });
    const [targetYear, targetMonth] = monthKey.split('-').map(Number);
    const shift = targetYear * 12 + targetMonth - shownMonthNumber(nav);
    const stepName = shift > 0 ? 'Next month' : 'Previous month';
    for (let step = 0; step < Math.abs(shift); step += 1) {
      fireEvent.click(screen.getByRole('button', { name: stepName }));
    }
    expect(within(nav).getByText(/\w+ \d{4}/).textContent).toBe(monthLabel(monthKey));
  }

  /** One grid day cell, found by the ISO date the grid carries for scripts and tests. */
  function cellFor(dateIso: string): HTMLElement {
    const cell = document.querySelector<HTMLElement>(`button[aria-description="${dateIso}"]`);
    if (!cell) throw new Error(`No month-grid cell for ${dateIso}`);
    return cell;
  }

  function gridProps(breedings: BreedingRecord[], animals: Animal[]) {
    return {
      speciesProfile: species,
      breedings,
      tasks: [] as WorkspaceTask[],
      shows: [] as ShowEvent[],
      animals,
      settings: weatherSettings(),
      onUpdateSettings: vi.fn(),
    };
  }

  it('writes the due date on the expected day across a month end and a year end', async () => {
    const monthEnd = await logBreedingRecord(buck, daisy, '2026-01-31');
    expect(monthEnd.bredDateIso).toBe('2026-01-31');
    // 2026 is not a leap year: 31 days after 31 January is 3 March, not 2 or 4 March.
    expect(monthEnd.expectedDueDateIso).toBe('2026-03-03');

    const yearEnd = await logBreedingRecord(clover, willow, '2026-12-20');
    expect(yearEnd.bredDateIso).toBe('2026-12-20');
    expect(yearEnd.expectedDueDateIso).toBe('2027-01-20');
  });

  it('draws a saved breeding on its bred day and its due date in the grid', async () => {
    const monthEnd = await logBreedingRecord(buck, daisy, '2026-01-31');
    const yearEnd = await logBreedingRecord(clover, willow, '2026-12-20');
    const animals = [buck, daisy, clover, willow];

    render(<BreedingCalendarPanel {...gridProps([monthEnd, yearEnd], animals)} />);

    goToMonth('2026-01');
    expect(within(cellFor('2026-01-31')).getByText('Bred: Daisy × Buck')).toBeTruthy();

    goToMonth('2026-03');
    expect(within(cellFor('2026-03-03')).getByText('Due (Kindling): Daisy × Buck')).toBeTruthy();
    // A due date one day out would land the chip on one of these two cells instead.
    expect(within(cellFor('2026-03-02')).queryByText(/Daisy/)).toBeNull();
    expect(within(cellFor('2026-03-04')).queryByText(/Daisy/)).toBeNull();
    expect(screen.getByText(/^Due:/).textContent).toContain('1');

    goToMonth('2027-01');
    expect(within(cellFor('2027-01-20')).getByText('Due (Kindling): Willow × Clover')).toBeTruthy();
    expect(within(cellFor('2027-01-19')).queryByText(/Willow/)).toBeNull();
    expect(within(cellFor('2027-01-21')).queryByText(/Willow/)).toBeNull();
    expect(screen.getByText(/^Due:/).textContent).toContain('1');
  });

  it('puts a freshly saved breeding on the open grid without a reload', async () => {
    const monthEnd = await logBreedingRecord(buck, daisy, '2026-01-31');
    const animals = [buck, daisy, clover, willow];
    const view = render(<BreedingCalendarPanel {...gridProps([monthEnd], animals)} />);

    goToMonth('2026-03');
    expect(within(cellFor('2026-03-03')).getByText('Due (Kindling): Daisy × Buck')).toBeTruthy();

    // The keeper logs a second pairing while the calendar is open; the same mounted panel gets it.
    const fresh = await logBreedingRecord(clover, willow, '2026-03-03');
    view.rerender(
      <BreedingCalendarPanel {...gridProps([monthEnd, fresh], animals)} />
    );
    expect(within(cellFor('2026-03-03')).getByText('Bred: Willow × Clover')).toBeTruthy();
  });
});
