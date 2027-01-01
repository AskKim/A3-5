// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Before a chore is sent to Google Calendar, this dialog says which tasks and
 * which calendar, warns when the device is offline, and always offers the offline .ICS download.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `CalendarSyncConfirmModal`: hidden with no dated tasks, the task list and header, the offline and
 * signed-out notices, the connected account line, the single-task browser templates, and each of the
 * cancel / offline-.ICS / confirm controls.
 */

import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CalendarSyncConfirmModal } from '../CalendarIntegrationModals';
import {
  DEFAULT_CALENDAR_SYNC_SETTINGS,
  type WorkspaceTask,
} from '../../domain/models';
import type { CalendarExportContext, PendingGoogleCalendarSync } from '@askkim/pedigree-calendar/calendarExport';

const TS = '2026-06-01T12:00:00.000Z';

function makeTask(id: string, overrides: Partial<WorkspaceTask> = {}): WorkspaceTask {
  return {
    id,
    species: 'Rabbit',
    title: 'Clean nestbox',
    category: 'Nestbox',
    priority: 'Normal',
    startDateIso: '',
    dueDateIso: '2026-12-01',
    linkedAnimalId: '',
    linkedAnimalName: '',
    linkedBreedingId: '',
    completed: false,
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

const CONTEXT: CalendarExportContext = { appBaseUrl: 'https://example.test/app' };

function renderModal(overrides: {
  pending?: PendingGoogleCalendarSync | null;
  isSignedIn?: boolean;
  userEmail?: string | null;
  isOnline?: boolean;
  isBusy?: boolean;
} = {}) {
  const handlers = {
    onSignIn: vi.fn(async () => true),
    onConfirmGoogleSync: vi.fn(async () => undefined),
    onFallbackOfflineIcs: vi.fn(),
    onCancel: vi.fn(),
  };
  const view = render(
    <CalendarSyncConfirmModal
      pending={overrides.pending === undefined ? { tasks: [makeTask('task-1')] } : overrides.pending}
      config={DEFAULT_CALENDAR_SYNC_SETTINGS}
      workspaceName="River Valley"
      context={CONTEXT}
      isSignedIn={overrides.isSignedIn ?? false}
      userEmail={overrides.userEmail ?? null}
      isBusy={overrides.isBusy ?? false}
      isOnline={overrides.isOnline ?? true}
      {...handlers}
    />
  );
  return { ...view, ...handlers };
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('CalendarSyncConfirmModal', () => {
  it('renders nothing when there are no dated tasks', () => {
    renderModal({ pending: null });
    expect(screen.queryByRole('dialog')).toBeNull();
    cleanup();

    renderModal({ pending: { tasks: [makeTask('undated', { dueDateIso: '' })] } });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('lists the dated task and offers the offline download and cancel actions', () => {
    const harness = renderModal({ pending: { tasks: [makeTask('task-1'), makeTask('undated', { dueDateIso: '' })] } });

    expect(screen.getByRole('dialog', { name: 'Confirm Online Calendar Sync' })).toBeTruthy();
    expect(screen.getByText('Add 1 Task to Calendar')).toBeTruthy();
    expect(screen.getByText(/Primary Google Calendar/)).toBeTruthy();
    expect(screen.getByText(/Clean nestbox/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Download offline calendar file \(\.ics\)/ }));
    expect(harness.onFallbackOfflineIcs).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(harness.onCancel).toHaveBeenCalledTimes(1);
  });

  it('warns when offline and hides the signed-out online hint', () => {
    renderModal({ isOnline: false });

    expect(screen.getByText('Device appears offline')).toBeTruthy();
    expect(screen.queryByText(/Offline calendar file \(\.ics\) & Web Calendar Templates Ready/)).toBeNull();
    expect(screen.queryByRole('button', { name: /Add 1 to Google Calendar/ })).toBeNull();
  });

  it('shows the signed-out hint and single-task browser templates while online', () => {
    renderModal({ isOnline: true, isSignedIn: false });

    expect(screen.getByText(/Offline calendar file \(\.ics\) & Web Calendar Templates Ready/)).toBeTruthy();
    expect(screen.getByRole('link', { name: /Google Calendar Web/ })).toBeTruthy();
    expect(screen.getByRole('link', { name: /Outlook Web/ })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Add 1 to Google Calendar/ })).toBeNull();
  });

  it('shows a Google Calendar Web link for each task when there are several', () => {
    renderModal({
      pending: {
        tasks: [
          makeTask('task-1', { title: 'Clean nestbox' }),
          makeTask('task-2', { title: 'Feed herd', dueDateIso: '2026-12-02' }),
        ],
      },
      isOnline: true,
      isSignedIn: false,
    });

    const rowFor = (task: string) => screen.getByText(new RegExp(task)).closest('div')!;
    const first = within(rowFor('Clean nestbox')).getByRole('link', { name: 'Google Calendar Web' });
    const second = within(rowFor('Feed herd')).getByRole('link', { name: 'Google Calendar Web' });
    for (const link of [first, second]) {
      expect(link.getAttribute('target')).toBe('_blank');
      expect(link.getAttribute('rel')).toBe('noopener noreferrer');
      expect(link.getAttribute('href')).toContain('calendar.google.com');
    }
    expect(first.getAttribute('href')).not.toBe(second.getAttribute('href'));
  });

  it('shows the connected account and confirms the Google sync', () => {
    const harness = renderModal({ isSignedIn: true, userEmail: 'keeper@example.com' });

    expect(screen.getByText(/Connected to Google Calendar as keeper@example.com/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Add 1 to Google Calendar' }));
    expect(harness.onConfirmGoogleSync).toHaveBeenCalledTimes(1);
  });

  it('disables the controls and reports progress while a sync is busy', () => {
    renderModal({ isSignedIn: true, userEmail: 'keeper@example.com', isBusy: true });

    expect(screen.getByRole('button', { name: /Adding to Google Calendar/ })).toHaveProperty(
      'disabled',
      true
    );
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveProperty('disabled', true);
    expect(screen.getByRole('button', { name: 'Close calendar confirmation' })).toHaveProperty(
      'disabled',
      true
    );
  });
});
