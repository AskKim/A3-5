// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * HubBackupPanel: the backup section keeps every archive shape it offers today — the complete ZIP,
 * the timestamped JSON, the records-only JSON, the photos-only ZIP and the raw SQLite dump — plus the
 * optional passphrase and the vault card.
 */
import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { button, renderHub } from './support/hubFixture';

describe('HubBackupPanel', () => {
  it('offers every archive shape', () => {
    renderHub({ section: 'backup' });
    // `binder-export` is hidden in the shipped build, so the archive cannot promise binders; the
    // binder-inclusive label is covered in the hub suites that force the module on.
    expect(button(/Complete Archive \(\.ZIP\)/)).toBeTruthy();
    expect(
      screen.queryByRole('button', { name: /Complete Archive \+ Binders/ })
    ).toBeNull();
    expect(button(/Timestamped Full Backup/)).toBeTruthy();
    expect(button(/Database Only/)).toBeTruthy();
    expect(button(/Download Raw \.SQLITE DB/)).toBeTruthy();
  });

  it('keeps the vault card and the pre-upgrade snapshot', () => {
    renderHub({ section: 'backup' });
    expect(button(/Save Snapshot to Vault Now/)).toBeTruthy();
    expect(button(/Verified Pre-Upgrade Snapshot/)).toBeTruthy();
  });

  it('reveals the backup passphrase only when backup encryption is on', () => {
    const { container } = renderHub({ section: 'backup' });
    expect(container.querySelector('[id$="-backup-passphrase"]')).toBeNull();

    fireEvent.click(container.querySelector('[id$="-backup-encrypt-toggle"]') as HTMLElement);
    expect(container.querySelector('[id$="-backup-passphrase"]')).toBeTruthy();
  });

  it('stays out of the way when another section is active', () => {
    const { container } = renderHub({ section: 'exporters' });
    expect(container.querySelector('#hub-section-backup')).toBeNull();
    expect(screen.queryByRole('button', { name: /Timestamped Full Backup/ })).toBeNull();
  });
});
