// @vitest-environment jsdom
/**
 * SPDX-FileCopyrightText: 2024-2026 AskKim
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The erase-everything box sits at the bottom of Settings, after every
 * section. This test fails if it goes back into the middle of the page.
 * PART 2 — FOR AI / DEVELOPERS: `SETTINGS-ERASE-ALL-POSITION-1`. Renders the real Settings screen
 * and checks the document order of the six section landmarks and the Settings factory-reset panel.
 * The old order put the reset panel in the left column after Device Storage, before Appearance and
 * the other right-column sections, so this check fails on that order.
 */

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SettingsAndSyncScreen } from '../SettingsAndSyncScreen';
import { buildFullPredefinedSampleSnapshot } from '../../domain/sampleData';

const snapshot = buildFullPredefinedSampleSnapshot();
const speciesName = snapshot.speciesProfiles[0].name;

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('Settings section order — erase everything box', () => {
  it('puts the erase-everything box at the bottom, after every section', () => {
    render(
      <SettingsAndSyncScreen
        snapshot={snapshot}
        activeSpeciesName={speciesName}
        storageStatus={null}
        backupStatus={null}
        openAddSpeciesOnMount={false}
        onConsumedOpenAddSpecies={vi.fn()}
        onUpdateSettings={vi.fn()}
        onSaveSpecies={vi.fn()}
        onDeleteSpecies={vi.fn()}
        onDownloadTimestampedSpeciesBackup={vi.fn()}
      />
    );

    const labels = [
      ...['identity', 'species_standards', 'storage_memory', 'appearance', 'calendar', 'backup_install_shortcuts'].map(
        (id) => ({ id, name: `section ${id}` })
      ),
      { id: 'settings-factory-reset', name: 'factory reset' },
    ];
    const nodes = labels.map(({ id, name }) => {
      const node =
        id === 'settings-factory-reset'
          ? screen.getByTestId(id)
          : document.querySelector(`[id$="-section-${id}"]`);
      expect(node, name).toBeTruthy();
      return node as Element;
    });

    for (let index = 0; index < nodes.length - 1; index += 1) {
      const current = nodes[index];
      const next = nodes[index + 1];
      expect(
        current.compareDocumentPosition(next) & Node.DOCUMENT_POSITION_FOLLOWING,
        `${labels[index].name} comes before ${labels[index + 1].name}`
      ).toBeTruthy();
    }
  });
});
