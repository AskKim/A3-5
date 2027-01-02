// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * HubBackupPanel: the backup section keeps every archive shape it offers today — the complete ZIP,
 * the timestamped JSON, the records-only JSON, the photos-only ZIP and the raw SQLite dump — plus the
 * optional passphrase and the vault card.
 */
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { resetSandboxModuleOverridesCache, setSandboxModuleOverride } from '../../app/moduleHiderIds';
import { button, renderHub } from './support/hubFixture';

describe('HubBackupPanel', () => {
  afterEach(() => {
    setSandboxModuleOverride('admin', null);
  });

  it('offers every archive shape', () => {
    renderHub({ section: 'backup' });
    // `binder` is hidden in the shipped build, so the archive cannot promise binders; the
    // binder-inclusive label is covered in the hub suites that force the module on.
    expect(button(/Complete Backup \(\.ZIP\)/)).toBeTruthy();
    expect(
      screen.queryByRole('button', { name: /Complete Backup \+ Binders/ })
    ).toBeNull();
    expect(button(/Timestamped Full Backup/)).toBeTruthy();
    expect(button(/Database Only/)).toBeTruthy();
    expect(button(/Download Database/)).toBeTruthy();
    expect(screen.getByText(/Downloadable Backups/)).toBeTruthy();
    expect(screen.queryByText(/Downloadable System Archives/)).toBeNull();
    expect(screen.getByText(/goes to your browser's Downloads folder/i)).toBeTruthy();
    expect(screen.queryByText(/Off-Device Storage/i)).toBeNull();
  });

  it('names raw .SQLITE backups as restorable in System Backup', () => {
    renderHub({ section: 'backup' });
    expect(
      screen.getByText(/Backup files in \.JSON, \.ZIP, or raw \.SQLITE can be restored\./)
    ).toBeTruthy();
    expect(screen.queryByText(/Only \.JSON and \.ZIP backups can be restored\./)).toBeNull();
  });

  it('keeps the vault card and the pre-upgrade snapshot', () => {
    renderHub({ section: 'backup' });
    expect(button(/Save Local Backup Now/)).toBeTruthy();
    expect(button(/Verified Pre-Upgrade Backup/)).toBeTruthy();
  });

  it('offers a checkbox to leave sample animals and sample data out of backups', () => {
    const { container } = renderHub({ section: 'backup' });
    const toggle = container.querySelector(
      '[id$="-backup-exclude-sample"]'
    ) as HTMLInputElement;
    expect(toggle).toBeTruthy();
    expect(toggle.checked).toBe(false);
    fireEvent.click(toggle);
    expect(toggle.checked).toBe(true);
    expect(screen.getByText(/Leave sample animals and sample data out of backups/)).toBeTruthy();
  });

  it('reveals the backup passphrase only when backup encryption is on', () => {
    const { container } = renderHub({ section: 'backup' });
    expect(container.querySelector('[id$="-backup-passphrase"]')).toBeNull();

    fireEvent.click(container.querySelector('[id$="-backup-encrypt-toggle"]') as HTMLElement);
    expect(container.querySelector('[id$="-backup-passphrase"]')).toBeTruthy();
    expect(screen.getByText(/Trusted Backup Buddy/)).toBeTruthy();
  });

  it('shows the dev-preview download note while admin is on', () => {
    // `admin` ships hidden, so the note needs the owner's toolkit switched on for this case.
    setSandboxModuleOverride('admin', 'active');
    resetSandboxModuleOverridesCache();
    renderHub({ section: 'backup' });
    expect(screen.getByRole('note').textContent).toContain(
      'Downloads can fail inside the dev preview frame'
    );
  });

  it('drops the dev-preview download note when admin is hidden', () => {
    setSandboxModuleOverride('admin', 'hidden');
    renderHub({ section: 'backup' });
    expect(screen.queryByRole('note')).toBeNull();
  });

  it('HubBackupPanel stays out of the way when another section is active', () => {
    const { container } = renderHub({ section: 'exporters' });
    expect(container.querySelector('#hub-section-backup')).toBeNull();
    expect(screen.queryByRole('button', { name: /Timestamped Full Backup/ })).toBeNull();
  });

  it('brings a backup failure alert fully into view when it appears', async () => {
    const scrolled: HTMLElement[] = [];
    const originalDescriptor = Object.getOwnPropertyDescriptor(
      HTMLElement.prototype,
      'scrollIntoView'
    );
    HTMLElement.prototype.scrollIntoView = function (this: HTMLElement) {
      scrolled.push(this);
    } as typeof HTMLElement.prototype.scrollIntoView;
    try {
      renderHub({ section: 'backup', props: { onExportSqliteBytes: vi.fn(async () => null) } });

      fireEvent.click(button(/Download Database/));
      const alert = await screen.findByRole('alert');
      expect(alert.textContent).toBe(
        'Could not export the database file here. Use Timestamped Backup (.JSON) instead.'
      );
      await waitFor(() => expect(scrolled).toContain(alert));
    } finally {
      // Restore the own property only if it existed; assigning `undefined` here would leave an
      // own property that shadows Element.prototype.scrollIntoView for later files in the shared
      // jsdom worker (R10: broke eLegsScreen's scrollIntoView mock under full load).
      if (originalDescriptor) {
        Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', originalDescriptor);
      } else {
        Reflect.deleteProperty(HTMLElement.prototype, 'scrollIntoView');
      }
    }
  });

  it('keeps every Memo Pad backup fact in System Backup', () => {
    renderHub({ section: 'backup' });
    const note = screen.getByText(/Species Memo Pad notes are automatically included/);
    expect(note.textContent).toContain('whenever you create a backup');
    expect(note.textContent).toContain('.ZIP, .JSON, and .SQLITE');
    expect(note.textContent).toContain('per-species scratch pads are specific to this app');
    expect(note.textContent).toContain(
      'most other pedigree or livestock apps will not import or display these notes'
    );
    expect(note.textContent).toContain('load a backup into another program');
  });
});
