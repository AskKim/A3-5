// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Turning Shows on puts its card on the species hub even while the Judge's
 * Notebook module stays off.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The hub's shows block belongs to the `shows` module (the block itself refuses to render when
 * `shows` is off). Its hub-block filter must therefore check `shows`, not `judge`.
 */

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { SpeciesDashboardScreen } from '../SpeciesDashboardScreen';
import { buildDashboardStoreStub } from './support/dashboardStoreStub';
import { activeDataFrom } from './activeSpeciesDataFixture';
import { makeCompactSampleSnapshot } from '../../domain/__tests__/testFixtures';

// Shows is on; judge stays hidden, as it is for a keeper who only switched Shows on.
vi.mock('@engine/primitives/appConfig', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@engine/primitives/appConfig')>();
  return {
    ...actual,
    isModuleEnabled: (config: Parameters<typeof actual.isModuleEnabled>[0], id: string) =>
      id === 'shows' ? true : actual.isModuleEnabled(config, id),
  };
});

const snapshot = makeCompactSampleSnapshot();
const species = snapshot.speciesProfiles[0];
const activeData = activeDataFrom(snapshot, species.name);

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('species hub Shows & Events block', () => {
  it('renders the Shows & Events card and its door when shows is on and judge is off', () => {
    const store = buildDashboardStoreStub(snapshot, { activeSpeciesName: species.name });
    const onNavigate = vi.fn();
    render(
      <SpeciesDashboardScreen
        store={store}
        snapshot={snapshot}
        activeData={activeData}
        isPinned={false}
        onNavigate={onNavigate}
        onOpenAnimal={vi.fn()}
        onOpenSettings={vi.fn()}
        onOpenImportExportHub={vi.fn()}
        onOpenHealthReference={vi.fn()}
      />
    );

    expect(screen.getByRole('heading', { name: /Shows & Events/ })).toBeTruthy();
    screen.getByRole('button', { name: /Open Shows & Events/ });
  });
});
