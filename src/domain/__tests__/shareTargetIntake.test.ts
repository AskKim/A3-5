/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Proves a shared file into Pedigree is either parked for import or refused
 * with a sentence — never dropped in silence.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Share-target intake (`src/domain/__tests__/shareTargetIntake.test.ts`).
 *
 * The service worker is the only code that sees a share body, and it cannot be booted in jsdom, so
 * the decision lives in `intakeSharedFiles` behind a storage seam. Every branch is exercised here:
 * accepted, slot-truncated, oversized, text-only, empty, unreadable and unwritable — because the
 * worker still has to answer with its 303 redirect whatever the outcome is.
 */

import { describe, expect, it } from 'vitest';
import { SHARE_INBOX_CACHE, SHARE_INBOX_NAME_HEADER } from '../shareTargetInbox';
import {
  SHARE_INTAKE_MESSAGE_TYPE,
  describeShareIntake,
  intakeSharedFiles,
  isDeclaredShareBodyTooLarge,
  isShareIntakeResult,
  type ShareIntakeDeps,
} from '../shareTargetIntake';

const APP_URL = 'https://app.example/';

interface ParkedWrite {
  cacheName: string;
  key: string;
  name: string | null;
}

function shareRequest(options: {
  files?: File[];
  title?: string;
  text?: string;
  url?: string;
}): Request {
  const form = new FormData();
  for (const file of options.files ?? []) form.append('files', file);
  if (options.title) form.append('title', options.title);
  if (options.text) form.append('text', options.text);
  if (options.url) form.append('url', options.url);
  return new Request(APP_URL, { method: 'POST', body: form });
}

function makeDeps(overrides: Partial<ShareIntakeDeps> = {}): {
  deps: ShareIntakeDeps;
  writes: ParkedWrite[];
} {
  const writes: ParkedWrite[] = [];
  const deps: ShareIntakeDeps = {
    openCache: async (cacheName) => ({
      put: async (key, response) => {
        writes.push({ cacheName, key, name: response.headers.get(SHARE_INBOX_NAME_HEADER) });
      },
    }),
    keyForSlot: (slot) => `${APP_URL}__shared-file-${slot}`,
    ...overrides,
  };
  return { deps, writes };
}

function fileOf(name: string, body: string, type = 'application/json'): File {
  return new File([body], name, { type });
}

describe('share-target intake', () => {
  it('parks every accepted file under its slot and reports what it took', async () => {
    const { deps, writes } = makeDeps();

    const result = await intakeSharedFiles(
      shareRequest({ files: [fileOf('herd.json', '{"a":1}'), fileOf('photo.jpg', 'jpg', 'image/jpeg')] }),
      deps
    );

    expect(result).toEqual({ status: 'accepted', fileCount: 2, totalBytes: 10, skippedCount: 0 });
    expect(writes.map((write) => write.key)).toEqual([
      `${APP_URL}__shared-file-0`,
      `${APP_URL}__shared-file-1`,
    ]);
    expect(writes.map((write) => write.name)).toEqual([
      encodeURIComponent('herd.json'),
      encodeURIComponent('photo.jpg'),
    ]);
    expect(writes.every((write) => write.cacheName === SHARE_INBOX_CACHE)).toBe(true);
  });

  it('keeps the first slots and says how many were left out', async () => {
    const { deps, writes } = makeDeps({ slots: 2 });

    const result = await intakeSharedFiles(
      shareRequest({
        files: [fileOf('a.json', '1'), fileOf('b.json', '2'), fileOf('c.json', '3')],
      }),
      deps
    );

    expect(result).toMatchObject({ status: 'accepted', fileCount: 2, skippedCount: 1 });
    expect(writes).toHaveLength(2);
  });

  it('reads a declared length as a size, and an absent or unparsable one as no evidence', () => {
    expect(isDeclaredShareBodyTooLarge(null)).toBe(false);
    expect(isDeclaredShareBodyTooLarge('')).toBe(false);
    expect(isDeclaredShareBodyTooLarge('not-a-number')).toBe(false);
    expect(isDeclaredShareBodyTooLarge('0')).toBe(false);
    expect(isDeclaredShareBodyTooLarge('-5')).toBe(false);
    // The cap is the total plus the multipart overhead allowance, and the comparison is strict.
    expect(isDeclaredShareBodyTooLarge('66560', 1024)).toBe(false);
    expect(isDeclaredShareBodyTooLarge('66561', 1024)).toBe(true);
    expect(isDeclaredShareBodyTooLarge(String(400 * 1024 * 1024))).toBe(true);
  });

  it('refuses a declared body over the cap before the body is parsed at all', async () => {
    const { deps, writes } = makeDeps({ maxTotalBytes: 1024 });
    const request = new Request(APP_URL, {
      method: 'POST',
      headers: { 'content-length': String(400 * 1024 * 1024) },
      body: 'x',
    });

    const result = await intakeSharedFiles(request, deps);

    expect(result).toEqual({ status: 'rejected', reason: 'too-large' });
    expect(writes).toEqual([]);
    expect(describeShareIntake(result).level).toBe('warn');
  });

  it('refuses an oversized file instead of buffering it into the cache', async () => {
    const { deps, writes } = makeDeps({ maxFileBytes: 4 });

    const result = await intakeSharedFiles(
      shareRequest({ files: [fileOf('huge.json', 'far too many bytes')] }),
      deps
    );

    expect(result).toEqual({ status: 'rejected', reason: 'too-large' });
    expect(writes).toEqual([]);
    expect(describeShareIntake(result)).toEqual({
      level: 'warn',
      message: 'A shared file was refused: it exceeds the import size limit',
    });
  });

  it('stops at the total budget and says how many files it left behind', async () => {
    const { deps, writes } = makeDeps({ maxTotalBytes: 3 });

    const result = await intakeSharedFiles(
      shareRequest({ files: [fileOf('a.json', '123'), fileOf('b.json', '456')] }),
      deps
    );

    // The first file fits, the second would cross the budget: park what fits, report the rest.
    expect(result).toEqual({ status: 'accepted', fileCount: 1, totalBytes: 3, skippedCount: 1 });
    expect(writes).toHaveLength(1);
    expect(describeShareIntake(result).message).toContain('1 more were not stored');
  });

  it('reports an unreadable body rather than throwing into the redirect path', async () => {
    const { deps } = makeDeps();
    const broken = {
      headers: new Headers(),
      formData: async (): Promise<FormData> => {
        throw new Error('malformed multipart body');
      },
    } as unknown as Request;

    const result = await intakeSharedFiles(broken, deps);

    expect(result).toEqual({ status: 'rejected', reason: 'unreadable-body' });
    expect(describeShareIntake(result)).toEqual({
      level: 'error',
      message: 'A shared payload could not be read',
    });
  });

  it('reports a storage failure instead of leaving a half-written inbox', async () => {
    const { deps } = makeDeps({
      openCache: async () => {
        throw new Error('quota exceeded');
      },
    });

    const result = await intakeSharedFiles(shareRequest({ files: [fileOf('herd.json', '{}')] }), deps);

    expect(result).toEqual({ status: 'rejected', reason: 'storage-failure' });
    expect(describeShareIntake(result)).toEqual({
      level: 'error',
      message: 'A shared file could not be stored for import',
    });
  });

  it('names a text-only share and an empty one separately', async () => {
    const { deps } = makeDeps();

    const textOnly = await intakeSharedFiles(shareRequest({ text: 'a link' }), deps);
    const empty = await intakeSharedFiles(shareRequest({}), deps);

    expect(textOnly).toEqual({ status: 'rejected', reason: 'text-only' });
    expect(empty).toEqual({ status: 'rejected', reason: 'empty-payload' });
    expect(describeShareIntake(textOnly).level).toBe('warn');
    expect(describeShareIntake(empty).message).toBe('A share arrived with no file, link or text');
  });

  it('only accepts a well-formed result from a message payload', () => {
    expect(
      isShareIntakeResult({ status: 'accepted', fileCount: 1, totalBytes: 3, skippedCount: 0 })
    ).toBe(true);
    expect(isShareIntakeResult({ status: 'rejected', reason: 'too-large' })).toBe(true);
    expect(isShareIntakeResult({ status: 'rejected', reason: 'made-up' })).toBe(false);
    expect(isShareIntakeResult({ status: 'accepted' })).toBe(false);
    expect(isShareIntakeResult(null)).toBe(false);
    expect(SHARE_INTAKE_MESSAGE_TYPE).toBe('PEDIGREE_SHARE_INTAKE');
  });
});
