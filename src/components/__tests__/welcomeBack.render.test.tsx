// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The welcome-back helper on Getting Started: the three answers, the browser
 * backup list, the backup-file door, and the way back to setup.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `WelcomeBackPanel` render tests. The panel mounts inside the Getting Started route chunk; these
 * cases render it directly with a fake backup loader so the list is deterministic and no storage is read.
 */

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  WelcomeBackPanel,
  type BrowserBackupSummary,
} from '../WelcomeBackPanel';

afterEach(() => {
  cleanup();
});

function renderPanel(
  overrides: {
    backups?: BrowserBackupSummary[];
    loadBackups?: () => Promise<BrowserBackupSummary[]>;
    onBackToSetup?: () => void;
    onOpenBackupLoader?: () => void;
    nowMs?: number;
  } = {}
) {
  const onBackToSetup = overrides.onBackToSetup ?? vi.fn();
  const onOpenBackupLoader = overrides.onOpenBackupLoader ?? vi.fn();
  const loadBackups =
    overrides.loadBackups ??
    vi.fn(async () => overrides.backups ?? []);
  render(
    <WelcomeBackPanel
      onBackToSetup={onBackToSetup}
      onOpenBackupLoader={onOpenBackupLoader}
      loadBackups={loadBackups}
      nowMs={overrides.nowMs}
    />
  );
  return { onBackToSetup, onOpenBackupLoader, loadBackups };
}

describe('WelcomeBackPanel', () => {
  it('asks what happened with the three exact answers and the honest line', () => {
    renderPanel();

    expect(screen.getByRole('heading', { name: 'Welcome back' })).toBeTruthy();
    expect(
      screen.getByText(
        'If the browser cleared this site\'s data, the only copy left is a backup you saved outside the browser.'
      )
    ).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'I cleared or reset my data by accident' })
    ).toBeTruthy();
    expect(screen.getByRole('button', { name: 'I have a backup file' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'I moved to a new phone' })).toBeTruthy();
    expect(screen.getByRole('button', { name: "I'm new — set me up" })).toBeTruthy();
  });

  it('names the backups this browser still holds, with their real age and no invented list', async () => {
    const nowMs = Date.parse('2027-01-01T12:00:00.000Z');
    renderPanel({
      nowMs,
      backups: [
        {
          key: 'vault:1',
          label: 'manual-vault.zip',
          detail: '293 animals · 1 photo',
          savedAtIso: '2026-12-31T12:00:00.000Z',
        },
        { key: 'rolling:1', label: 'Rolling backup', detail: '12 animals · 0 photos' },
        {
          key: 'rolling:old',
          label: 'Old rolling backup',
          detail: '1 animal · 0 photos',
          savedAtIso: '2026-12-01T12:00:00.000Z',
        },
      ],
    });

    fireEvent.click(
      screen.getByRole('button', { name: 'I cleared or reset my data by accident' })
    );

    expect(await screen.findByText('This browser still holds these backups.')).toBeTruthy();
    expect(screen.getByText('manual-vault.zip')).toBeTruthy();
    expect(screen.getByText('293 animals · 1 photo')).toBeTruthy();
    expect(screen.getByText('Rolling backup')).toBeTruthy();
    expect(screen.getByText('Saved 1 day ago.')).toBeTruthy();
    expect(screen.getByText('Save date not recorded.')).toBeTruthy();
    expect(screen.getByText('Saved 31 days ago. This backup is old.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Finish and open Import' })).toBeTruthy();
  });

  it('says plainly when this browser has no backup to list', async () => {
    renderPanel({ backups: [] });

    fireEvent.click(
      screen.getByRole('button', { name: 'I cleared or reset my data by accident' })
    );

    expect(await screen.findByText('There is no backup in this browser yet.')).toBeTruthy();
    expect(screen.queryByText('This browser still holds these backups.')).toBeNull();
    expect(screen.getByRole('button', { name: 'Finish and open Import' })).toBeTruthy();
  });

  it('opens the backup-file loader from the file answer', () => {
    const { onOpenBackupLoader } = renderPanel();

    fireEvent.click(screen.getByRole('button', { name: 'I have a backup file' }));
    expect(screen.getByRole('heading', { name: 'Load a backup file' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Finish and open Import' }));

    expect(onOpenBackupLoader).toHaveBeenCalledTimes(1);
  });

  it('opens the file loader and says a new phone can bring records across', () => {
    const { onOpenBackupLoader } = renderPanel();

    fireEvent.click(screen.getByRole('button', { name: 'I moved to a new phone' }));
    expect(screen.getByRole('heading', { name: 'Move to a new phone' })).toBeTruthy();
    expect(
      screen.getByText(
        'A new phone can bring your records across with a backup file. Save it on the new phone, then open it in Import/Export.'
      )
    ).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Finish and open Import' }));

    expect(onOpenBackupLoader).toHaveBeenCalledTimes(1);
  });

  it('offers a Back control in the setup step style that returns to setup', () => {
    const { onBackToSetup } = renderPanel();
    const back = screen.getByRole('button', { name: 'Back' });
    expect(back.className).toContain('min-h-[44px]');
    expect(back.className).toContain('border-[var(--workspace-border)]');
    fireEvent.click(back);
    expect(onBackToSetup).toHaveBeenCalledTimes(1);
  });

  it('carries the way back on every step', async () => {
    const { onBackToSetup } = renderPanel({ backups: [] });

    fireEvent.click(screen.getByRole('button', { name: "I'm new — set me up" }));
    expect(onBackToSetup).toHaveBeenCalledTimes(1);

    fireEvent.click(
      screen.getByRole('button', { name: 'I cleared or reset my data by accident' })
    );
    await screen.findByText('There is no backup in this browser yet.');
    fireEvent.click(screen.getByRole('button', { name: "I'm new — set me up" }));
    expect(onBackToSetup).toHaveBeenCalledTimes(2);

    fireEvent.click(screen.getByRole('button', { name: 'I have a backup file' }));
    fireEvent.click(screen.getByRole('button', { name: "I'm new — set me up" }));
    expect(onBackToSetup).toHaveBeenCalledTimes(3);

    fireEvent.click(screen.getByRole('button', { name: 'I moved to a new phone' }));
    fireEvent.click(screen.getByRole('button', { name: "I'm new — set me up" }));
    expect(onBackToSetup).toHaveBeenCalledTimes(4);
  });
  it('says the file answer finishes setup and opens Import/Export, not a file picker', () => {
    renderPanel();
    fireEvent.click(screen.getByRole('button', { name: 'I have a backup file' }));
    expect(screen.getByRole('heading', { name: 'Load a backup file' })).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'Finish and open Import' })
    ).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Open backup file' })).toBeNull();
  });

  it('says the accident view opens the backup file in Import/Export', async () => {
    renderPanel({ backups: [] });
    fireEvent.click(
      screen.getByRole('button', { name: 'I cleared or reset my data by accident' })
    );
    expect(
      await screen.findByText(
        'If you saved a backup file outside this browser, open it in Import/Export.'
      )
    ).toBeTruthy();
  });
});
