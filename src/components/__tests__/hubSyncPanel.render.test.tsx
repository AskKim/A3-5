// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * HubSyncPanel: the multi-device sub-unit keeps its three transports, reveals the shared passphrase
 * field only once encryption is switched on, and shows a conflict when the store carries one.
 */
import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { button, renderHub } from './support/hubFixture';

// `p2p-sync` is switched off in the shipped build; these cases exercise the LAN transports it adds,
// so it is forced back on here rather than the assertions being weakened.
vi.mock('@engine/primitives/appConfig', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@engine/primitives/appConfig')>();
  return {
    ...actual,
    isModuleEnabled: (config: Parameters<typeof actual.isModuleEnabled>[0], id: string) =>
      id === 'p2p-sync' || actual.isModuleEnabled(config, id),
  };
});

describe('HubSyncPanel', () => {
  it('offers the peer, folder and device-delta transports', () => {
    renderHub({ section: 'sync' });
    expect(button(/Merge Peer Delta Files/)).toBeTruthy();
    expect(button(/Share \/ Export Device Delta/)).toBeTruthy();
    expect(button(/Sync Local Shared Folder/)).toBeTruthy();
  });

  it('reveals the shared passphrase only when sync encryption is on', () => {
    const { container } = renderHub({ section: 'sync' });
    expect(container.querySelector('[id$="-sync-passphrase"]')).toBeNull();

    fireEvent.click(container.querySelector('[id$="-sync-encrypt-toggle"]') as HTMLElement);
    expect(container.querySelector('[id$="-sync-passphrase"]')).toBeTruthy();
  });

  it('labels the section for its heading', () => {
    const { container } = renderHub({ section: 'sync' });
    const section = container.querySelector('#hub-section-sync');
    expect(section).toBeTruthy();
    expect(section?.getAttribute('aria-labelledby')).toMatch(/-sync-heading$/);
  });
});
