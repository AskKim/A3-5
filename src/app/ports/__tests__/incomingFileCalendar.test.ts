// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A calendar file handed to the app from another app (tapped in a file manager
 * or shared into Pedigree) must reach the calendar import. A file with a calendar name that holds
 * anything else is refused.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Guards for the `.ics` / `.cal` hookup in the incoming-file port (T2-04e): the head must carry
 * `BEGIN:VCALENDAR`, both hosts accept by extension plus magic, and the calendar size ceiling holds.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { logDiagnosticEvent } from '../../../storage/crashLogger';
import { deliverLaunchedWebFile, nativeIncomingFilePort, webIncomingFilePort } from '../incomingFile';
import { MAX_ICS_FILE_BYTES } from '../../../domain/inputSanitization';

vi.mock('../../../storage/crashLogger', () => ({ logDiagnosticEvent: vi.fn() }));

const logDiagnosticEventMock = vi.mocked(logDiagnosticEvent);

const CALENDAR_TEXT = 'BEGIN:VCALENDAR\r\nVERSION:2.0\r\nEND:VCALENDAR\r\n';

function base64(text: string): string {
  return Buffer.from(text, 'utf8').toString('base64');
}

afterEach(() => {
  vi.clearAllMocks();
});

describe('incoming calendar files', () => {
  it('accepts a native .ics and a renamed .cal that carries BEGIN:VCALENDAR', async () => {
    const ics = await nativeIncomingFilePort.toFile({
      filename: 'rabbit-tasks.ics',
      mimeType: 'text/calendar',
      source: 'view',
      base64Data: base64(CALENDAR_TEXT),
    });
    expect(ics?.name).toBe('rabbit-tasks.ics');
    expect(ics?.type).toBe('text/calendar');
    expect(await ics?.text()).toBe(CALENDAR_TEXT);

    const renamed = await nativeIncomingFilePort.toFile({
      filename: 'phone-export.cal',
      mimeType: '',
      source: 'share',
      base64Data: base64(`\uFEFF  ${CALENDAR_TEXT}`),
    });
    expect(renamed?.name).toBe('phone-export.cal');
    expect(renamed?.type).toBe('text/calendar');
  });

  it('refuses a native .ics that holds something other than a calendar', async () => {
    const spoofed = await nativeIncomingFilePort.toFile({
      filename: 'fake.ics',
      mimeType: 'text/calendar',
      source: 'share',
      base64Data: base64('<html>not a calendar</html>'),
    });
    expect(spoofed).toBeNull();
    expect(logDiagnosticEventMock).toHaveBeenCalledWith(
      expect.objectContaining({ level: 'warn', message: expect.stringContaining('not a calendar file') })
    );
  });

  it('accepts a launched web .ics, guesses text/calendar for a blank type, and refuses a spoof', async () => {
    const launched = deliverLaunchedWebFile(
      new File([CALENDAR_TEXT], 'shared.cal', { type: '' })
    );
    expect(launched.mimeType).toBe('text/calendar');
    const file = await webIncomingFilePort.toFile(launched);
    expect(file?.name).toBe('shared.cal');
    expect(file?.type).toBe('text/calendar');

    const spoofed = deliverLaunchedWebFile(
      new File(['{"animals":[]}'], 'fake.ics', { type: 'text/calendar' })
    );
    expect(await webIncomingFilePort.toFile(spoofed)).toBeNull();
  });

  it('refuses a calendar file over the 2 MB limit on both hosts', async () => {
    const huge = new File([CALENDAR_TEXT], 'huge.ics', { type: 'text/calendar' });
    Object.defineProperty(huge, 'size', { value: MAX_ICS_FILE_BYTES + 1 });
    const handoff = deliverLaunchedWebFile(huge);
    expect(await webIncomingFilePort.toFile(handoff)).toBeNull();

    const hugeText = `BEGIN:VCALENDAR\r\n${'X'.repeat(MAX_ICS_FILE_BYTES)}\r\nEND:VCALENDAR\r\n`;
    const nativeHuge = await nativeIncomingFilePort.toFile({
      filename: 'huge.ics',
      mimeType: 'text/calendar',
      source: 'view',
      base64Data: base64(hugeText),
    });
    expect(nativeHuge).toBeNull();
  });
});
