// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * useHubBackupActions: the handler group the backup panel calls. What is asserted is the hub's own
 * contract — which archive shape leaves the device, under which filename, with which MIME type, and
 * what it records — with the download port and the zip worker mocked.
 */
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { button, renderHub } from './support/hubFixture';

const downloaded: { text: unknown[]; textChunks: unknown[]; binary: unknown[]; temp: unknown[] } = {
  text: [],
  textChunks: [],
  binary: [],
  temp: [],
};

vi.mock('../../utils/webFileActions', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../utils/webFileActions')>();
  return {
    ...actual,
    downloadTextFile: async (...args: unknown[]) => {
      downloaded.text.push(args);
      return undefined;
    },
    downloadTextChunks: async (...args: unknown[]) => {
      downloaded.textChunks.push(args);
      return undefined;
    },
    downloadBinaryFile: async (...args: unknown[]) => {
      downloaded.binary.push(args);
      return undefined;
    },
    downloadTempOpfsExport: async (...args: unknown[]) => {
      downloaded.temp.push(args);
      return undefined;
    },
  };
});

vi.mock('../../app/ports/offThreadWorkerClient', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../app/ports/offThreadWorkerClient')>();
  return {
    ...actual,
    buildCompleteBackupZipOffThread: vi.fn(async () => ({
      bytes: new Uint8Array([80, 75, 3, 4]),
      animalCount: 12,
      photoCount: 5,
      binderCount: 2,
    })),
    buildPhotosOnlyZipOffThread: vi.fn(async () => ({ bytes: new Uint8Array([80, 75]), animalCount: 1, photoCount: 1 })),
  };
});

beforeEach(() => {
  downloaded.text.length = 0;
  downloaded.textChunks.length = 0;
  downloaded.binary.length = 0;
  downloaded.temp.length = 0;
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('useHubBackupActions', () => {
  it('writes the timestamped full backup and records it', async () => {
    const recordBackupExport = vi.fn();
    renderHub({ section: 'backup', props: { recordBackupExport } });

    fireEvent.click(button(/Timestamped Full Backup/));

    await waitFor(() => expect(downloaded.textChunks).toHaveLength(1));
    const [fileName, chunks, mimeType] = downloaded.textChunks[0] as [string, unknown, string];
    expect(fileName).toMatch(/^pedigree-full-backup-[\d-]+\.json$/);
    expect(chunks).toBeTruthy();
    expect(mimeType).toBe('application/json');
    await waitFor(() => expect(recordBackupExport).toHaveBeenCalledWith('json', fileName));
  });

  it('writes the records-only JSON without photos', async () => {
    renderHub({ section: 'backup' });

    fireEvent.click(button(/Database Only/));

    await waitFor(() => expect(downloaded.textChunks).toHaveLength(1));
    const [fileName] = downloaded.textChunks[0] as [string];
    expect(fileName).toMatch(/^pedigree-records-only-[\d-]+\.json$/);
    expect((await screen.findByRole('status')).textContent).toMatch(/Downloaded lightweight records-only/);
  });

  it('asks before a heavy complete-archive export on a small device', async () => {
    const { container } = renderHub({ section: 'backup' });

    // `binder-export` ships hidden, so the shipped archive button is the plain complete archive.
    fireEvent.click(button(/Complete Archive \(\.ZIP\)/));

    await waitFor(() => expect(container.textContent).toMatch(/device|memory|caution/i));
    expect(downloaded.binary).toHaveLength(0);
  });
});
