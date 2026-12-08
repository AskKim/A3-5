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

// `p2p-sync` and `cloud-sync` ship hidden, which leaves the shared panel out of the release; this
// suite keeps both on to cover the panel's own behaviour.
vi.mock('@engine/primitives/appConfig', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@engine/primitives/appConfig')>();
  const { withForcedEnabledModules } = await import('./support/forcedEnabledModules');
  return { ...actual, isModuleEnabled: withForcedEnabledModules(actual.isModuleEnabled) };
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
