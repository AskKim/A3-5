// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * A failed save on Settings or in an import/backup/sync/diagnostic panel used to draw its warning
 * only in the page banner, above the keeper's screen. These cases force a real save-failure label
 * and read the short line the keeper now gets in the panel that owns the control, then clear it
 * the way a later successful save or the banner's Dismiss does.
 */
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DiagnosticsAndSupportPanel } from '../DiagnosticsAndSupportPanel';
import { SettingsAndSyncScreen } from '../SettingsAndSyncScreen';
import { analyzeWorkspaceDataHealth } from '../../domain/dataHealthCheck';
import { makeCompactSampleSnapshot } from '../../domain/__tests__/testFixtures';
import { clearSaveFailureNotice, recordSaveFailure } from '../../app/saveFailureNoticeStore';
import { renderHub } from './support/hubFixture';

// `p2p-sync` and `cloud-sync` ship hidden, which leaves the sync panel out of the release build;
// this suite keeps the hidden panels on so each one's own short line is exercised.
vi.mock('@engine/primitives/appConfig', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@engine/primitives/appConfig')>();
  const { withForcedEnabledModules } = await import('./support/forcedEnabledModules');
  return { ...actual, isModuleEnabled: withForcedEnabledModules(actual.isModuleEnabled) };
});

beforeEach(() => {
  // jsdom has no layout; the settings section jump would otherwise throw.
  Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
  act(() => clearSaveFailureNotice());
  cleanup();
});

/** The short line's own button; the alert element wraps it. */
function shortLine(): HTMLElement | null {
  const button = screen.queryByRole('button', { name: 'Open the warning' });
  return (button?.closest('[role="alert"]') as HTMLElement | null) ?? null;
}

describe('save failure short line — settings and the import/backup/sync/diagnostic panels', () => {
  it('settings: a failed preference save shows the short line by the settings controls and a later save clears it', () => {
    const snapshot = makeCompactSampleSnapshot();
    render(
      <SettingsAndSyncScreen
        snapshot={snapshot}
        activeSpeciesName={snapshot.speciesProfiles[0]?.name ?? 'Rabbit'}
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

    expect(shortLine()).toBeNull();

    act(() => recordSaveFailure('save workspace preferences'));

    const line = shortLine();
    expect(line?.textContent).toContain('Not saved.');
    // Near the top of Settings, above the preference form, and no sticky Save bar remains.
    expect(screen.queryByRole('button', { name: /Save App Preferences/ })).toBeNull();
    expect(line?.closest('.sticky.bottom-4')).toBeNull();
    const form = document.querySelector('form');
    expect(form).not.toBeNull();
    expect(
      line && form
        ? (line.compareDocumentPosition(form) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0
        : false
    ).toBe(true);

    // A later save succeeding clears it (the success notice runs the same clear).
    act(() => clearSaveFailureNotice());
    expect(shortLine()).toBeNull();
  });

  it('import, backup, sync and diagnostics panels: each shows the short line by its own action and the banner dismiss clears it', () => {
    renderHub({ section: 'all' });

    const panels: Array<[string, string]> = [
      ['import JSON backup', '#hub-section-imports'],
      ['save snapshot to backup vault', '#hub-section-backup'],
      ['connect Backup Sync folder', '#hub-section-sync'],
    ];
    for (const [label, sectionSelector] of panels) {
      act(() => recordSaveFailure(label));
      const section = document.querySelector(sectionSelector);
      expect(section).not.toBeNull();
      const line = shortLine();
      expect(line?.textContent).toContain('Not saved.');
      expect({ label, attached: section?.contains(line as HTMLElement) }).toEqual({
        label,
        attached: true,
      });
      act(() => clearSaveFailureNotice());
      expect(shortLine()).toBeNull();
    }

    // The diagnostics panel is not part of the hub screen; mount it with its maintenance actions.
    const snapshot = makeCompactSampleSnapshot();
    render(
      <DiagnosticsAndSupportPanel
        snapshot={snapshot}
        onScanDatabaseHealth={async () => analyzeWorkspaceDataHealth(snapshot)}
        onRepairDatabaseHealth={vi.fn(async () => null)}
        onResetDatabaseConnection={vi.fn(async () => undefined)}
        onPurgeCorruptedCaches={vi.fn(async () => ({
          cachesCleared: 0,
          serviceWorkersUnregistered: 0,
          backupFilename: null,
        }))}
        visibleSections="maintenance"
      />
    );

    act(() => recordSaveFailure('repair database health'));
    const repairSection = document.querySelector('#maintenance-repair');
    expect(repairSection).not.toBeNull();
    const line = shortLine();
    expect(line?.textContent).toContain('Not saved.');
    expect(repairSection?.contains(line as HTMLElement)).toBe(true);

    // The banner's Dismiss runs this same clear.
    act(() => clearSaveFailureNotice());
    expect(shortLine()).toBeNull();
  });
});
