// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * useHubImportActions: the handler group behind the delta import and the exporter runner. The delta
 * parser and the exporter transport are ports, so what is asserted is the hub's own guard, its
 * summary sentence and the callback it hands the operations to.
 */
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { button, deltaInput, jsonFile, renderHub } from './support/hubFixture';
import { parseDeltaFileTextAsync } from '../../app/ports/localSyncChannels';
import type { SyncOperation } from '../../domain/syncOutbox';

// `p2p-sync` is switched off in the shipped build; the peer-delta cases below are its surface.
vi.mock('@engine/primitives/appConfig', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@engine/primitives/appConfig')>();
  return {
    ...actual,
    isModuleEnabled: (config: Parameters<typeof actual.isModuleEnabled>[0], id: string) =>
      id === 'p2p-sync' || actual.isModuleEnabled(config, id),
  };
});

vi.mock('../../app/ports/localSyncChannels', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../app/ports/localSyncChannels')>();
  const op: SyncOperation = {
    op_id: 'op-peer-1',
    entity_type: 'animal',
    entity_uuid: 'animal-peer-1',
    device_id: 'peer-device',
    timestamp: '2026-12-01T10:00:00.000Z',
    logical_counter: 1,
    field_name: '__create__',
    new_value: { name: 'Peer Buck' },
  };
  return {
    ...actual,
    parseDeltaFileTextAsync: vi.fn(async () => ({ operations: [op], wasEncrypted: false })),
    syncWithPickedDirectory: vi.fn(async () => ({
      folderName: 'Family Share',
      peerFilesRead: 2,
      incomingOps: [op],
      encryptedPeersSkipped: 0,
      wroteEncrypted: false,
    })),
    shareOrDownloadFile: vi.fn(async () => 'downloaded' as const),
  };
});

vi.mock('../../utils/webFileActions', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../utils/webFileActions')>();
  const noop = async () => undefined;
  return { ...actual, downloadTextFile: noop, downloadTextChunks: noop, downloadBinaryFile: noop, downloadTempOpfsExport: noop };
});

beforeEach(() => {
  vi.mocked(parseDeltaFileTextAsync).mockClear();
});

describe('useHubImportActions', () => {
  it('refuses a delta batch above the per-batch file cap', async () => {
    renderHub({ section: 'sync' });

    const files = Array.from({ length: 51 }, (_, index) => jsonFile(`delta-${index}.json`));
    fireEvent.change(deltaInput(), { target: { files } });

    expect((await screen.findByRole('alert')).textContent).toMatch(/upload at most 50 per batch/i);
    expect(parseDeltaFileTextAsync).not.toHaveBeenCalled();
  });

  it('merges a picked delta file and reports the summary', async () => {
    const onImportDeltaOperations = vi.fn(async () => undefined);
    renderHub({ section: 'sync', props: { onImportDeltaOperations } });

    fireEvent.change(deltaInput(), { target: { files: [jsonFile('peer-a.json')] } });

    await waitFor(() => expect(onImportDeltaOperations).toHaveBeenCalledTimes(1));
    expect((await screen.findByRole('status')).textContent).toMatch(/Processed 1 operation/);
  });

  it('runs the species roster exporter through the export port', async () => {
    renderHub({ section: 'exporters' });

    fireEvent.click(button(/Export Rabbit Herd Roster Spreadsheet/));

    await waitFor(() => expect(screen.getByRole('status')).toBeTruthy());
    expect(screen.getByRole('status').textContent).toMatch(/Export|CSV|roster/i);
  });
});
