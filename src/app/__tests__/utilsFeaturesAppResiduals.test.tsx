// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The leftover arms of the small shared helpers — the OCR line and field
 * pipeline, the .ics calendar builder, the reminder schedule, the spreadsheet importer, the
 * old-browser shims, the accessible-dialog hook, the lazy-route recovery and the browser file
 * actions — checked without a network or a real browser download.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Row D8 of `workorder-coverage-repo-sweep-2`. It lives under `src/app/__tests__/` on purpose:
 * `src/utils` and `src/features` travel with the extracted engine, so a suite there that imports
 * `src/app` fails `verify:extraction`. Every test drives a public export.
 */
import { render, screen, waitFor, cleanup, act } from '@testing-library/react';
import { useRef } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createOcrParserFeatureModule,
  extractStructuredFieldsFromOcr,
  groupWordBoxesIntoLines,
  type OcrWordToken,
} from '../../features/ocr-parser/ocrTextPipeline';
import { buildGenericIcsCalendar, createIcsCalendarFeatureModule } from '../../features/ics-calendar/icsBuilder';
import {
  addReminderDaysIso,
  buildReminderSchedule,
  parseReminderYmd,
} from '../../features/reminders/reminderSchedule';
import {
  parseAndValidateCsv,
  resolveColumnMappings,
  runCsvImport,
} from '../../features/csv-importer/csvImporter';
import type { CsvFieldDefinition, CsvSchemaConfig } from '../../features/csv-importer/types';
import { ensureEs2018Globals } from '../../utils/es2018Shims';
import {
  getOpenDialogCount,
  subscribeOpenDialogCount,
  useAccessibleDialog,
} from '../../utils/useAccessibleDialog';
import {
  attemptOneTimeChunkReload,
  isRecoverableChunkError,
  loadWithSingleRetry,
  resetLazyRouteDefaults,
} from '../../utils/lazyRoute';
import {
  OPFS_SCRATCHPAD_THRESHOLD_BYTES,
  configureWebFileRuntime,
  isFileShareAbortError,
  isInstalledIosPwa,
  resetWebFileConfiguration,
  shouldBypassOpfsForIosGesture,
} from '../../utils/webFileActions';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  resetWebFileConfiguration();
  resetLazyRouteDefaults();
});

function word(text: string, x0: number, y0: number, x1: number, y1: number): OcrWordToken {
  return { text, bbox: { x0, y0, x1, y1 } };
}

describe('ocrTextPipeline residuals', () => {
  it('groups boxes by row order, skips blank text and keeps reading order inside a line', () => {
    const lines = groupWordBoxesIntoLines([
      word('beta', 60, 100, 90, 110),
      word('alpha', 10, 100, 40, 110),
      word('   ', 0, 0, 5, 5),
      word('gamma', 10, 130, 40, 140),
    ]);
    expect(lines.map((l) => l.text)).toEqual(['alpha beta', 'gamma']);
    expect(lines[0].bbox).toEqual({ x0: 10, y0: 100, x1: 90, y1: 110 });
    expect(lines[1].index).toBe(1);
  });

  it('extracts a field, honours a zone and leaves unmatched lines out', () => {
    const result = extractStructuredFieldsFromOcr(
      'Name: Ada\nTag: 42',
      [
        { key: 'name', patterns: [/^Name:\s*(.+)$/] },
        { key: 'tag', patterns: [/^Tag:\s*(.+)$/], zone: { xMin: 0, xMax: 10 } },
      ],
      [word('Name:', 200, 0, 240, 10), word('Ada', 250, 0, 280, 10), word('Tag:', 200, 20, 230, 30), word('42', 240, 20, 260, 30)]
    );
    expect(result.extractedFields.name).toBe('Ada');
    expect(result.extractedFields.tag).toBeUndefined();
    expect(result.unmatchedLines.length).toBeGreaterThan(0);
  });

  it('applies a normalizer and skips a rule whose key is already filled', () => {
    const result = extractStructuredFieldsFromOcr(
      'Weight: 12 kg\nWeight: 99 kg',
      [{ key: 'weight', patterns: [/Weight:\s*(\d+)/], normalize: (v) => `${v}kg` }]
    );
    expect(result.extractedFields.weight).toBe('12kg');
    expect(result.lines.length).toBe(2);
  });

  it('runs the module lifecycle and keeps its configured tolerance', async () => {
    const module = createOcrParserFeatureModule();
    const context = { config: { lineMergeTolerancePx: 4 } } as Parameters<typeof module.initialize>[0];
    await module.initialize?.(context);
    expect(module.getStateSnapshot?.()).toEqual({ ready: true, lineMergeTolerancePx: 4 });
    await module.dispose?.();
    expect(module.getStateSnapshot?.()?.ready).toBe(false);
  });
});

describe('icsBuilder residuals', () => {
  it('skips an impossible date and writes an all-day event ending the next day', () => {
    const out = buildGenericIcsCalendar([
      { id: 'bad', title: 'Nope', dateIso: '2026-2-3' },
      { id: 'ok', title: 'Shearing', dateIso: '2026-03-31', allDay: true },
    ]);
    expect(out.eventCount).toBe(1);
    expect(out.icsText).toContain('DTSTART;VALUE=DATE:20260331');
    expect(out.icsText).toContain('DTEND;VALUE=DATE:20260401');
  });

  it('writes a timed event with description, location, url, categories and alarms', () => {
    const out = buildGenericIcsCalendar(
      [
        {
          id: 'evt-1',
          title: 'Weigh in',
          dateIso: '2026-05-01',
          startHour: 7,
          startMinute: 15,
          durationMinutes: 45,
          description: 'Morning check',
          location: 'Barn',
          url: 'https://example.test/evt',
          categories: ['Herd', 'Chores'],
          alarmMinutesList: [10],
        },
      ],
      { calendarName: 'Herd Schedule', dtStampIso: '2026-05-01T07:00:00+02:00' }
    );
    expect(out.icsText).toContain('DTSTART:20260501T071500');
    expect(out.icsText).toContain('DTEND:20260501T080000');
    expect(out.icsText).toContain('DESCRIPTION:Morning check');
    expect(out.icsText).toContain('LOCATION:Barn');
    expect(out.icsText).toContain('CATEGORIES:Herd,Chores');
    expect(out.icsText).toContain('BEGIN:VALARM');
    expect(out.icsText).toContain('DTSTAMP:20260501T050000Z');
    expect(out.suggestedFilename).toBe('herd-schedule.ics');
  });

  it('falls back to the default prodId and a safe filename', () => {
    const out = buildGenericIcsCalendar([], { calendarName: '' });
    expect(out.eventCount).toBe(0);
    expect(out.icsText).toContain('PRODID:-//CoreModules//CalendarFeed//EN');
    expect(out.suggestedFilename).toBe('schedule-export.ics');
  });

  it('runs the module lifecycle', async () => {
    const module = createIcsCalendarFeatureModule();
    const context = { config: { calendarName: 'Herd' } } as Parameters<typeof module.initialize>[0];
    await module.initialize?.(context);
    expect(module.getStateSnapshot?.()).toEqual({ ready: true, calendarName: 'Herd' });
    await module.dispose?.();
    expect(module.getStateSnapshot?.()).toEqual({ ready: false, calendarName: 'Herd' });
  });
});

describe('reminderSchedule residuals', () => {
  it('rejects impossible calendar days and non-finite offsets', () => {
    expect(parseReminderYmd('2026-02-30')).toBeNull();
    expect(parseReminderYmd('2026-13-01')).toBeNull();
    expect(parseReminderYmd(undefined)).toBeNull();
    expect(parseReminderYmd('2026-12-31')).toEqual({ year: 2026, month: 12, day: 31 });
    expect(addReminderDaysIso('2026-02-30', 1)).toBeNull();
    expect(addReminderDaysIso('2026-12-31', Number.NaN)).toBeNull();
    expect(addReminderDaysIso('2026-12-31', 1)).toBe('2027-01-01');
  });

  it('returns nothing for an unparsable now or a bad fire hour', () => {
    expect(buildReminderSchedule({ nowIso: 'not-a-date', settings: { fireHour: 9, horizonDays: 3 } })).toEqual([]);
    expect(buildReminderSchedule({ nowIso: '2026-05-01T00:00:00.000Z', settings: { fireHour: 24, horizonDays: 3 } })).toEqual([]);
    expect(buildReminderSchedule({ nowIso: '2026-05-01T00:00:00.000Z', settings: { fireHour: 1.5, horizonDays: 3 } })).toEqual([]);
  });

  it('skips completed, undated and out-of-horizon tasks and sorts high priority first', () => {
    const schedule = buildReminderSchedule({
      nowIso: '2026-05-01T00:00:00.000Z',
      tasks: [
        { id: 'done', title: 'Done', dueDateIso: '2026-05-02', completed: true },
        { id: 'undated', title: 'Undated', dueDateIso: '2026-2-3', completed: false },
        { id: 'low', title: 'Low', dueDateIso: '2026-05-02', completed: false, priority: 'low' },
        { id: 'high', title: 'High', dueDateIso: '2026-05-02', completed: false, priority: 'high' },
        { id: 'far', title: 'Far', dueDateIso: '2026-06-30', completed: false },
      ],
      settings: { fireHour: 8, horizonDays: 2 },
    });
    expect(schedule.map((r) => r.sourceId)).toEqual(['high', 'low']);
    expect(schedule[0].fireAtIso).toBe('2026-05-02T08:00:00.000Z');
    expect(schedule[0].key).toBe('high@2026-05-02#0');
  });

  it('adds milestone lead days, drops delivered keys and keeps a snoozed entry in range', () => {
    const schedule = buildReminderSchedule({
      nowIso: '2026-05-01T00:00:00.000Z',
      milestones: [
        { id: 'wean', anchorDateIso: '2026-05-01', offsetDays: 2, title: 'Wean kits', leadDays: [1, 1, 0, -2] },
      ],
      settings: { fireHour: 8, horizonDays: 5, graceDays: 1, defaultLeadDays: [3] },
      watermark: { deliveredKeys: ['wean@2026-05-03#0'] },
      snoozes: [{ key: 'wean@2026-05-02#1', untilIso: '2026-05-02T12:00:00.000Z' }],
    });
    expect(schedule.map((r) => r.key)).toEqual(['wean@2026-05-02#1']);
    expect(schedule[0].fireAtIso).toBe('2026-05-02T12:00:00.000Z');
  });

  it('ignores a snooze recorded for a different reminder key', () => {
    const schedule = buildReminderSchedule({
      nowIso: '2026-05-01T00:00:00.000Z',
      tasks: [{ id: 't', title: 'Task', dueDateIso: '2026-05-01', completed: false }],
      settings: { fireHour: 8, horizonDays: 1 },
      snoozes: [{ key: 'other@2026-05-01#0', untilIso: '2026-05-01T12:00:00.000Z' }],
    });
    expect(schedule.map((r) => r.fireAtIso)).toEqual(['2026-05-01T08:00:00.000Z']);
  });
});

const csvFields: readonly CsvFieldDefinition<'name' | 'count' | 'active' | 'born' | 'kind'>[] = [
  { key: 'name', label: 'Name', aliases: ['animal name'], type: 'string', required: true },
  { key: 'count', label: 'Count', aliases: [], type: 'integer' },
  { key: 'active', label: 'Active', aliases: [], type: 'boolean' },
  { key: 'born', label: 'Born', aliases: [], type: 'date' },
  { key: 'kind', label: 'Kind', aliases: [], type: 'enum', enumValues: ['Rabbit', 'Sheep'] },
];

function schema(): CsvSchemaConfig<Record<string, unknown>> {
  return {
    schemaId: 'residual-test',
    fields: csvFields,
    mapRecord: (values) => ({ ...values }),
    validateRecord: (record) => (record.name === 'Blocked' ? ['blocked by record rule'] : []),
  };
}

describe('csvImporter residuals', () => {
  it('applies ignore and manual overrides and samples up to three values', () => {
    const columns = resolveColumnMappings(
      ['Name', 'Count', 'Extra'],
      [{ Name: 'Ada', Count: '1', Extra: 'x' }, { Name: 'Bo', Count: '2', Extra: 'y' }],
      csvFields,
      { Extra: '__ignore__', Count: 'count' }
    );
    const byHeader = new Map(columns.map((c) => [c.header, c]));
    expect(byHeader.get('Extra')?.assignedField).toBe('');
    expect(byHeader.get('Extra')?.isOverride).toBe(true);
    expect(byHeader.get('Count')?.assignedField).toBe('count');
    expect(byHeader.get('Name')?.sampleValues).toEqual(['Ada', 'Bo']);
  });

  it('reports a type refusal for every non-string field and a missing required field', () => {
    const parsed = parseAndValidateCsv(
      'Name,Count,Active,Born,Kind\nAda,abc,yes,2026-01-01,Rabbit\n,1,yes,2026-01-01,Rabbit\n',
      schema()
    );
    const messages = parsed.issues.map((i) => i.message).join(' | ');
    expect(messages).toContain('expects an integer');
    expect(messages).toContain('Required field "Name" is missing');
    expect(parsed.validRecords.length).toBe(0);
  });

  it('reports a record rule and keeps a valid row', () => {
    const parsed = parseAndValidateCsv(
      'Name,Count\nBlocked,1\nAda,2\n',
      schema()
    );
    expect(parsed.validRecords).toEqual([{ name: 'Ada', count: 2 }]);
    expect(parsed.issues[0].message).toBe('blocked by record rule');
    expect(parsed.skippedRowCount).toBe(1);
  });

  it('returns before saving on a dry run and folds a save error into the result', async () => {
    const input = 'Name\nAda\n';
    const dry = await runCsvImport(input, schema(), async () => ({ savedCount: 1 }), { dryRun: true });
    expect(dry.savedCount).toBe(0);

    const failed = await runCsvImport(input, schema(), async () => ({
      savedCount: 0,
      skippedCount: 2,
      errors: ['store refused'],
    }));
    expect(failed.ok).toBe(false);
    expect(failed.savedCount).toBe(0);
    expect(failed.skippedRowCount).toBe(2);
    expect(failed.issues.some((i) => i.message === 'store refused')).toBe(true);

    const saved = await runCsvImport(input, schema(), async () => undefined);
    expect(saved.savedCount).toBe(1);
    expect(saved.ok).toBe(true);
  });
});

describe('es2018Shims residuals', () => {
  type Host = Record<string, unknown>;

  function buildHost(): Host {
    return {
      Promise: { all: (values: Iterable<unknown>) => Promise.all(values), resolve: (v: unknown) => Promise.resolve(v) },
      Object: {},
      String: { prototype: {} },
      Array: { prototype: {} },
    };
  }

  it('installs the missing globals on a legacy host and leaves the modern ones alone', () => {
    const host = buildHost();
    ensureEs2018Globals(host);
    expect(host.globalThis).toBe(host);
    expect(typeof (host.Promise as { allSettled?: unknown }).allSettled).toBe('function');
    expect(typeof (host.Object as { fromEntries?: unknown }).fromEntries).toBe('function');
    expect(typeof (host.Object as { hasOwn?: unknown }).hasOwn).toBe('function');
    expect(typeof (host.String as { prototype: Record<string, unknown> }).prototype.replaceAll).toBe('function');
    expect(typeof (host.Array as { prototype: Record<string, unknown> }).prototype.at).toBe('function');
  });

  it('runs the installed Object, String and Array shims', async () => {
    const host = buildHost();
    ensureEs2018Globals(host);
    const objectShim = host.Object as {
      fromEntries: (entries?: Iterable<readonly [PropertyKey, unknown]>) => Record<string, unknown>;
      hasOwn: (obj: unknown, prop: unknown) => boolean;
    };
    expect(objectShim.fromEntries([['a', 1]])).toEqual({ a: 1 });
    expect(objectShim.fromEntries(undefined)).toEqual({});
    expect(objectShim.hasOwn({ a: 1 }, 'a')).toBe(true);
    expect(() => objectShim.hasOwn(null, 'a')).toThrow(TypeError);

    const promiseShim = (host.Promise as { allSettled: (v: Iterable<unknown>) => Promise<unknown[]> }).allSettled;
    const settled = await promiseShim([Promise.resolve(1), Promise.reject(new Error('no'))]);
    expect(settled).toEqual([
      { status: 'fulfilled', value: 1 },
      { status: 'rejected', reason: new Error('no') },
    ]);

    const stringProto = (host.String as { prototype: Record<string, unknown> }).prototype;
    const replaceAll = stringProto.replaceAll as (search: unknown, replacement: unknown) => string;
    expect(replaceAll.call('a-b-c', '-', '_')).toBe('a_b_c');
    expect(replaceAll.call('ab', '', (match: string, offset: number) => `${offset}${match}`)).toBe('0a1b2');
    expect(() => replaceAll.call('abc', /b/, 'x')).toThrow(TypeError);

    const arrayProto = (host.Array as { prototype: Record<string, unknown> }).prototype;
    const at = arrayProto.at as (index: number) => unknown;
    expect(at.call([1, 2, 3], -1)).toBe(3);
    expect(at.call([1, 2, 3], 9)).toBeUndefined();
    expect(at.call([1, 2, 3], Number.NaN)).toBe(1);
  });

  it('installs a queueMicrotask shim that refuses a non-function', () => {
    const host = buildHost();
    ensureEs2018Globals(host);
    const queueMicrotask = host.queueMicrotask as (cb: unknown) => void;
    expect(typeof queueMicrotask).toBe('function');
    expect(() => queueMicrotask('nope')).toThrow(TypeError);
  });
});

describe('useAccessibleDialog residuals', () => {
  function Dialog({
    open,
    onClose,
    closeOnEscape = true,
  }: {
    open: boolean;
    onClose: () => void;
    closeOnEscape?: boolean;
  }) {
    const firstRef = useRef<HTMLButtonElement | null>(null);
    const dialogRef = useAccessibleDialog<HTMLDivElement>({
      isOpen: open,
      onClose,
      closeOnEscape,
      initialFocusRef: firstRef,
    });
    if (!open) return null;
    return (
      <div ref={dialogRef} role="dialog" aria-modal="true" tabIndex={-1}>
        <button ref={firstRef}>First</button>
        <button>Last</button>
      </div>
    );
  }

  function PlainDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
    const dialogRef = useAccessibleDialog<HTMLDivElement>({ isOpen: open, onClose });
    if (!open) return null;
    return (
      <div ref={dialogRef} role="dialog" aria-modal="true" tabIndex={-1}>
        <button>First</button>
        <button>Last</button>
      </div>
    );
  }

  function FramedDialog({ open }: { open: boolean }) {
    const dialogRef = useAccessibleDialog<HTMLDivElement>({ isOpen: open, onClose: () => undefined });
    if (!open) return null;
    return (
      <div ref={dialogRef} role="dialog" aria-modal="true" tabIndex={-1}>
        <button>Inside</button>
      </div>
    );
  }

  beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, 'getClientRects').mockReturnValue(
      [{ width: 10, height: 10 }] as unknown as DOMRectList
    );
  });

  function trackFocusWrites(): { target: unknown; options: unknown }[] {
    const writes: { target: unknown; options: unknown }[] = [];
    const originalFocus = HTMLElement.prototype.focus;
    vi.spyOn(HTMLElement.prototype, 'focus').mockImplementation(function (
      this: HTMLElement,
      options?: FocusOptions
    ) {
      writes.push({ target: this, options });
      originalFocus.call(this, options);
    });
    return writes;
  }

  async function waitForFocusWrite(
    writes: { target: unknown; options: unknown }[],
    target: HTMLElement
  ): Promise<void> {
    await waitFor(() => {
      const wrote = writes.some(
        (write) =>
          write.target === target &&
          (write.options as FocusOptions | undefined)?.preventScroll === true
      );
      expect(wrote).toBe(true);
    });
  }

  it('focuses the initial target, locks scroll and restores on close', async () => {
    const writes = trackFocusWrites();
    const onClose = vi.fn();
    const { rerender } = render(<Dialog open onClose={onClose} />);
    const first = screen.getByText('First');
    await waitForFocusWrite(writes, first);
    expect(document.activeElement).toBe(first);
    expect(document.body.style.overflow).toBe('hidden');
    rerender(<Dialog open={false} onClose={onClose} />);
    await waitFor(() => expect(document.body.style.overflow).not.toBe('hidden'));
  });

  it('closes on Escape only when the dialog allows it', async () => {
    const onClose = vi.fn();
    const { rerender } = render(<Dialog open onClose={onClose} />);
    await waitFor(() => expect(getOpenDialogCount()).toBe(1));
    act(() => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });
    expect(onClose).toHaveBeenCalledTimes(1);

    rerender(<Dialog open={false} onClose={onClose} />);
    rerender(<Dialog open onClose={onClose} closeOnEscape={false} />);
    await waitFor(() => expect(getOpenDialogCount()).toBe(1));
    act(() => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('wraps Tab at both ends and reports the open count to a subscriber', async () => {
    const counts: number[] = [];
    const unsubscribe = subscribeOpenDialogCount((count) => counts.push(count));
    const { unmount } = render(<Dialog open onClose={() => undefined} />);
    await waitFor(() => expect(counts[counts.length - 1]).toBe(1));

    const first = screen.getByText('First');
    const last = screen.getByText('Last');
    last.focus();
    act(() => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab' }));
    });
    expect(document.activeElement).toBe(first);

    act(() => {
      (first as HTMLElement).focus();
    });
    act(() => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true }));
    });
    expect(document.activeElement).toBe(last);

    unmount();
    await waitFor(() => expect(getOpenDialogCount()).toBe(0));
    unsubscribe();
  });

  it('marks background siblings inert, skips non-HTML and already-inert siblings, and removes its marks on close', async () => {
    const view = (open: boolean) => (
      <div>
        <button>Behind</button>
        <svg aria-label="icon" />
        <span>Old</span>
        <FramedDialog open={open} />
      </div>
    );
    const { container, rerender } = render(view(false));
    const behind = screen.getByText('Behind');
    const icon = container.querySelector('svg')!;
    const old = screen.getByText('Old');
    old.setAttribute('inert', '');

    rerender(view(true));
    await waitFor(() => expect(behind.hasAttribute('inert')).toBe(true));
    expect(icon.hasAttribute('inert')).toBe(false);
    expect(old.hasAttribute('inert')).toBe(true);
    expect(document.body.style.overflow).toBe('hidden');

    rerender(view(false));
    await waitFor(() => expect(behind.hasAttribute('inert')).toBe(false));
    expect(old.hasAttribute('inert')).toBe(true);
    expect(document.body.style.overflow).not.toBe('hidden');
  });

  it('skips disabled, aria-disabled and hidden controls, focuses the dialog, and keeps Tab inside it', async () => {
    function LockedDialog() {
      const dialogRef = useAccessibleDialog<HTMLDivElement>({ isOpen: true, onClose: () => undefined });
      return (
        <div ref={dialogRef} role="dialog" aria-modal="true" tabIndex={-1}>
          <button disabled>Off</button>
          <button aria-disabled="true">Also off</button>
          <button style={{ display: 'none' }}>Hidden</button>
          <button style={{ visibility: 'hidden' }}>Invisible</button>
        </div>
      );
    }
    render(<LockedDialog />);
    const dialog = screen.getByRole('dialog');
    await waitFor(() => expect(document.activeElement).toBe(dialog));
    const event = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
    act(() => {
      document.dispatchEvent(event);
    });
    expect(event.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(dialog);
  });

  it('focuses the first control when no initial target is named, and leaves focus already inside the dialog', async () => {
    const writes = trackFocusWrites();
    const firstView = render(<PlainDialog open onClose={() => undefined} />);
    const first = screen.getByText('First');
    await waitForFocusWrite(writes, first);
    expect(document.activeElement).toBe(first);
    firstView.unmount();

    render(<PlainDialog open onClose={() => undefined} />);
    const last = screen.getByText('Last');
    last.focus();
    await new Promise((resolve) => window.requestAnimationFrame(() => resolve(undefined)));
    expect(document.activeElement).toBe(last);
  });

  it('wraps Tab from outside the dialog to the first or last control and from the container to the last', async () => {
    const { unmount } = render(<PlainDialog open onClose={() => undefined} />);
    const first = screen.getByText('First');
    const last = screen.getByText('Last');
    const outside = document.createElement('button');
    document.body.appendChild(outside);

    outside.focus();
    const tabOut = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
    act(() => {
      document.dispatchEvent(tabOut);
    });
    expect(tabOut.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(first);

    outside.focus();
    const shiftTabOut = new KeyboardEvent('keydown', {
      key: 'Tab',
      shiftKey: true,
      bubbles: true,
      cancelable: true,
    });
    act(() => {
      document.dispatchEvent(shiftTabOut);
    });
    expect(document.activeElement).toBe(last);

    screen.getByRole('dialog').focus();
    const shiftFromContainer = new KeyboardEvent('keydown', {
      key: 'Tab',
      shiftKey: true,
      bubbles: true,
      cancelable: true,
    });
    act(() => {
      document.dispatchEvent(shiftFromContainer);
    });
    expect(shiftFromContainer.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(last);

    unmount();
    outside.remove();
  });

  it('closes only the topmost dialog on Escape, ignores a prevented Escape, and keeps scroll lock until the last closes', async () => {
    const bottomClose = vi.fn();
    const topClose = vi.fn();
    const view = (topOpen: boolean) => (
      <>
        <PlainDialog open onClose={bottomClose} />
        <PlainDialog open={topOpen} onClose={topClose} />
      </>
    );
    const { rerender } = render(view(true));
    await waitFor(() => expect(getOpenDialogCount()).toBe(2));
    expect(document.body.style.overflow).toBe('hidden');

    const prevented = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    act(() => {
      document.addEventListener('keydown', (event) => event.preventDefault(), {
        once: true,
        capture: true,
      });
      document.dispatchEvent(prevented);
    });
    expect(prevented.defaultPrevented).toBe(true);
    expect(topClose).not.toHaveBeenCalled();
    expect(bottomClose).not.toHaveBeenCalled();

    act(() => {
      document.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
      );
    });
    expect(topClose).toHaveBeenCalledTimes(1);
    expect(bottomClose).not.toHaveBeenCalled();

    rerender(view(false));
    await waitFor(() => expect(getOpenDialogCount()).toBe(1));
    expect(document.body.style.overflow).toBe('hidden');
  });

  it('restores focus to the trigger that opened the dialog after it closes', async () => {
    const writes = trackFocusWrites();
    const trigger = document.createElement('button');
    trigger.textContent = 'Open';
    document.body.appendChild(trigger);
    trigger.focus();

    const { rerender } = render(<PlainDialog open onClose={() => undefined} />);
    const first = screen.getByText('First');
    await waitForFocusWrite(writes, first);
    expect(document.activeElement).toBe(first);

    rerender(<PlainDialog open={false} onClose={() => undefined} />);
    await waitForFocusWrite(writes, trigger);
    expect(document.activeElement).toBe(trigger);
    trigger.remove();
  });

  it('keeps notifying other subscribers when one subscriber throws', async () => {
    const counts: number[] = [];
    const offBad = subscribeOpenDialogCount((count) => {
      if (count > 0) throw new Error('subscriber failed');
    });
    const offGood = subscribeOpenDialogCount((count) => counts.push(count));
    const { unmount } = render(<PlainDialog open onClose={() => undefined} />);
    await waitFor(() => expect(counts[counts.length - 1]).toBe(1));
    unmount();
    offBad();
    offGood();
  });
});

describe('lazyRoute residuals', () => {
  beforeEach(() => {
    // Every reload test starts with its own storage so one test's timestamp cannot leak into the next.
    const store = new Map<string, string>();
    Object.defineProperty(window, 'sessionStorage', {
      configurable: true,
      value: {
        getItem: (key: string) => store.get(key) ?? null,
        setItem: (key: string, value: string) => {
          store.set(key, String(value));
        },
        removeItem: (key: string) => {
          store.delete(key);
        },
        clear: () => store.clear(),
      },
    });
  });

  it('classifies a recoverable chunk error and ignores an ordinary one', () => {
    expect(isRecoverableChunkError(new Error('Failed to fetch dynamically imported module'))).toBe(true);
    expect(isRecoverableChunkError('Loading chunk 12 failed')).toBe(true);
    expect(isRecoverableChunkError(new Error('permission denied'))).toBe(false);
    expect(isRecoverableChunkError(null)).toBe(false);
  });

  it('refuses a reload while offline and after a recent one', async () => {
    const reload = vi.fn();
    Object.defineProperty(window, 'location', { configurable: true, value: { reload } });
    const offline = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    expect(attemptOneTimeChunkReload('Herd')).toBe(false);
    offline.mockReturnValue(true);

    window.sessionStorage.setItem('pedigree_chunk_reload_ts', String(Date.now()));
    expect(
      attemptOneTimeChunkReload('Herd', {
        cooldownMs: 60_000,
        reloadSessionKey: 'pedigree_chunk_reload_ts',
        pendingBootSessionKey: 'pedigree_pending_boot_ts',
      })
    ).toBe(false);
    expect(reload).not.toHaveBeenCalled();
  });

  it('refuses the reload when session storage is blocked', () => {
    const reload = vi.fn();
    Object.defineProperty(window, 'location', { configurable: true, value: { reload } });
    Object.defineProperty(window, 'sessionStorage', {
      configurable: true,
      value: {
        getItem: () => {
          throw new Error('blocked');
        },
        setItem: () => undefined,
        removeItem: () => undefined,
      },
    });
    expect(attemptOneTimeChunkReload('Herd')).toBe(false);
    expect(reload).not.toHaveBeenCalled();
  });

  it('runs the before-reload hook and then reloads once', async () => {
    const reload = vi.fn();
    Object.defineProperty(window, 'location', { configurable: true, value: { reload } });
    window.sessionStorage.clear();
    const onBeforeReload = vi.fn(async () => undefined);
    const onCleanExit = vi.fn();
    const onDiagnosticEvent = vi.fn();
    expect(
      attemptOneTimeChunkReload('Herd', {
        onBeforeReload,
        onCleanSessionExit: onCleanExit,
        onDiagnosticEvent,
        cooldownMs: 0,
      })
    ).toBe(true);
    await waitFor(() => expect(reload).toHaveBeenCalledTimes(1));
    expect(onBeforeReload).toHaveBeenCalledTimes(1);
    expect(onCleanExit).toHaveBeenCalledTimes(1);
    expect(onDiagnosticEvent.mock.calls[0][0].message).toBe('Reloading for outdated chunk "Herd".');
  });

  it('retries a failing loader once and reports a missing export', async () => {
    const Comp = () => <div>route</div>;
    const loader = vi
      .fn<() => Promise<Record<string, unknown>>>()
      .mockRejectedValueOnce(new Error('first'))
      .mockResolvedValue({ Page: Comp });
    await expect(loadWithSingleRetry(loader, 'Page', 'Herd', 0)).resolves.toEqual({ default: Comp });
    expect(loader).toHaveBeenCalledTimes(2);

    await expect(loadWithSingleRetry(async () => ({}), 'Page', 'Herd', 0)).rejects.toThrow(
      'did not export "Page"'
    );
  });
});

describe('webFileActions residuals', () => {
  it('recognises a share abort and a plain error', () => {
    expect(isFileShareAbortError({ name: 'AbortError' })).toBe(true);
    expect(isFileShareAbortError(new Error('no'))).toBe(false);
    expect(isFileShareAbortError(null)).toBe(false);
  });

  it('bypasses OPFS only for an installed iOS app with a small payload', () => {
    configureWebFileRuntime({ isIosBrowser: () => true, isStandalonePwa: () => true });
    expect(shouldBypassOpfsForIosGesture('small')).toBe(true);
    expect(shouldBypassOpfsForIosGesture(new Uint8Array(OPFS_SCRATCHPAD_THRESHOLD_BYTES))).toBe(false);
    configureWebFileRuntime({ isIosBrowser: () => false });
    expect(shouldBypassOpfsForIosGesture('small')).toBe(false);
  });

  it('falls back to the Safari standalone flag when the media query says no', () => {
    configureWebFileRuntime({ isIosBrowser: () => true, isStandalonePwa: () => false });
    Object.defineProperty(navigator, 'standalone', { configurable: true, value: true });
    expect(isInstalledIosPwa()).toBe(true);
    Object.defineProperty(navigator, 'standalone', { configurable: true, value: false });
    expect(isInstalledIosPwa()).toBe(false);
  });
});
