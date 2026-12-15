// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The species pulse strip's two opened tiles: Open Chores goes to the tasks screen and Cages / Shows
 * to the shows screen, and each disappears only when its own route is off.
 */

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SpeciesPulseStrip } from '../speciesDashboard/SpeciesPulseStrip';
import { evaluateFeedInventorySummary } from '../../domain/feedInventory';
import { evaluateCrmFollowUpReminders } from '../../domain/clientCrm';
import { makeCompactSampleSnapshot, makeSettings } from '../../domain/__tests__/testFixtures';
import { activeDataFrom } from './activeSpeciesDataFixture';

const { ENABLED_ROUTES } = vi.hoisted(() => ({
  ENABLED_ROUTES: new Set<string>(['tasks', 'shows']),
}));

vi.mock('@app/ModuleHider', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@app/ModuleHider')>();
  return {
    ...actual,
    isAppRouteEnabled: (id: string) => ENABLED_ROUTES.has(id),
  };
});

const snapshot = makeCompactSampleSnapshot();
const speciesProfile = snapshot.speciesProfiles[0];
const activeData = activeDataFrom(snapshot, speciesProfile.name);
const feedSummary = evaluateFeedInventorySummary({
  batches: snapshot.feedBatches ?? [],
  allocations: snapshot.feedAllocations ?? [],
  speciesName: speciesProfile.name,
  purgeWindowDays: 30,
  todayIso: '2026-12-11',
});
const crmSummary = evaluateCrmFollowUpReminders({
  clients: snapshot.clientContacts ?? [],
  waitlistEntries: snapshot.waitlistEntries ?? [],
  reservations: snapshot.animalReservations ?? [],
  todayIso: '2026-12-11',
});

function renderStrip(onNavigate = vi.fn()) {
  const utils = render(
    <SpeciesPulseStrip
      showSummaryGrid
      onNavigate={onNavigate}
      speciesProfile={speciesProfile}
      animals={[]}
      activeHerdCount={0}
      activeGestations={[]}
      openTasksCount={3}
      cages={[]}
      upcomingShows={[]}
      feedSummary={feedSummary}
      crmSummary={crmSummary}
      activeData={activeData}
      settings={makeSettings()}
    />
  );
  return { ...utils, onNavigate };
}

afterEach(() => {
  cleanup();
  ENABLED_ROUTES.clear();
  ENABLED_ROUTES.add('tasks');
  ENABLED_ROUTES.add('shows');
});

describe('SpeciesPulseStrip shortcut tiles', () => {
  it('opens the chores screen from its tile', () => {
    const { onNavigate } = renderStrip();
    fireEvent.click(screen.getByRole('button', { name: /Open Chores/ }));
    expect(onNavigate).toHaveBeenCalledWith('tasks');
  });

  it('opens the shows screen from the Shows tile while cages are hidden', () => {
    const { onNavigate } = renderStrip();
    expect(screen.queryByText('Cages / Shows')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /^Shows/ }));
    expect(onNavigate).toHaveBeenCalledWith('shows');
  });

  it('shows the combined Cages / Shows tile when cages are on', () => {
    ENABLED_ROUTES.add('cages');
    const { onNavigate } = renderStrip();
    fireEvent.click(screen.getByRole('button', { name: /Cages \/ Shows/ }));
    expect(onNavigate).toHaveBeenCalledWith('shows');
  });

  it('shows the judge tile under default settings when its route is on', () => {
    ENABLED_ROUTES.add('judge');
    const { onNavigate } = renderStrip();
    expect(makeSettings().enableJudgeNotebook).toBeFalsy();
    const judge = screen.getByRole('button', { name: /Judge's Notebook/ });
    fireEvent.click(judge);
    expect(onNavigate).toHaveBeenCalledWith('judge');
  });

  it('hides only the tile whose route is off', () => {
    ENABLED_ROUTES.delete('tasks');
    renderStrip();

    expect(screen.queryByText('Open Chores')).toBeNull();
    expect(screen.getByRole('button', { name: /^Shows/ })).toBeTruthy();

    cleanup();
    ENABLED_ROUTES.add('tasks');
    ENABLED_ROUTES.delete('shows');
    renderStrip();

    expect(screen.getByRole('button', { name: /Open Chores/ })).toBeTruthy();
    expect(screen.queryByText('Cages / Shows')).toBeNull();
  });
});
