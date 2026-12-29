// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The Home route wires the workspace store and shell navigation into the lazy
 * HomeSpeciesScreen. This test mounts the route with a fake store and checks
 * every callback handed to the screen, plus the disabled-calendar variant and
 * the lazy Getting Started view.
 */

import { Suspense } from 'react';
import { cleanup, render, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { GettingStartedScreenProps } from '../GettingStartedScreen';
import { GettingStartedView, homeRoute } from '../routes/home';
import type { RouteRenderContext } from '../routes/types';

const captured = vi.hoisted(() => ({
  screenProps: null as Record<string, unknown> | null,
}));

vi.mock('../HomeSpeciesScreen', () => ({
  HomeSpeciesScreen: (props: Record<string, unknown>) => {
    captured.screenProps = props;
    return <div>Home species screen</div>;
  },
}));

vi.mock('../GettingStartedScreen', () => ({
  GettingStartedScreen: () => <div>Getting started screen</div>,
}));

afterEach(() => {
  cleanup();
  captured.screenProps = null;
  vi.clearAllMocks();
});

function makeStore() {
  return {
    selectSpeciesWorkspace: vi.fn(),
    moveSpeciesCard: vi.fn(async () => undefined),
    reorderSpeciesCards: vi.fn(async () => undefined),
    updateSettings: vi.fn(async () => undefined),
    ignoreTaskAlertsPermanently: vi.fn(async () => undefined),
    clearTaskAlertGroup: vi.fn(async () => undefined),
    dismissSpeciesMemoAlert: vi.fn(async () => undefined),
    toggleTaskCompleted: vi.fn(async () => undefined),
    exportTasksToCalendar: vi.fn(),
    removeAllSampleData: vi.fn(async () => undefined),
    deleteSpeciesTestingData: vi.fn(async () => undefined),
    addSampleData: vi.fn(async () => undefined),
    setOpenAddSpeciesInSettings: vi.fn(),
    openAllSpeciesMemo: vi.fn(),
  };
}

function makeContext(
  store: ReturnType<typeof makeStore>,
  overrides: Partial<RouteRenderContext> = {}
): RouteRenderContext {
  return {
    store,
    snapshot: {},
    activeSpeciesData: {},
    activeSpeciesName: 'Rabbit',
    deviceCapability: { capabilities: { shell: 'web-browser' } },
    isPinned: false,
    calendarModuleEnabled: true,
    openHubDoor: undefined,
    openHealthReference: undefined,
    navigate: vi.fn(),
    dismissedWithdrawalSpecies: ['Rabbit'],
    onDismissWithdrawalSpecies: vi.fn(),
    requestedHerdWithdrawalNonce: 0,
    onConsumeWithdrawalFocus: vi.fn(),
    onRequestWithdrawalFocus: vi.fn(),
    importExportInitialSection: 'all',
    onConsumeImportExportSection: vi.fn(),
    openHelpDocs: vi.fn(),
    ...overrides,
  } as unknown as RouteRenderContext;
}

async function renderHome(context: RouteRenderContext) {
  render(<Suspense fallback={<div>loading</div>}>{homeRoute.render(context)}</Suspense>);
  await waitFor(() => expect(captured.screenProps).not.toBeNull());
  return captured.screenProps as Record<string, unknown>;
}

describe('homeRoute', () => {
  it('hands the HomeSpeciesScreen every store action and shell callback', async () => {
    const store = makeStore();
    const navigate = vi.fn();
    const openHubDoor = vi.fn();
    const onDismissWithdrawalSpecies = vi.fn();
    const onRequestWithdrawalFocus = vi.fn();
    const context = makeContext(store, {
      navigate,
      openHubDoor,
      onDismissWithdrawalSpecies,
      onRequestWithdrawalFocus,
      dismissedWithdrawalSpecies: ['Rabbit', 'Cavy'],
    });

    const props = await renderHome(context);

    expect(props.dismissedWithdrawalSpecies).toEqual(['Rabbit', 'Cavy']);
    expect(props.deviceCapability).toBe(context.deviceCapability);
    expect(props.store).toBe(context.store);
    expect(props.onOpenImportExportHub).toBe(openHubDoor);

    (props.onOpenSpecies as (id: string) => void)('Rabbit');
    expect(store.selectSpeciesWorkspace).toHaveBeenCalledWith('Rabbit');

    (props.onMoveSpeciesCard as (id: string, dir: -1 | 1) => void)('Rabbit', -1);
    expect(store.moveSpeciesCard).toHaveBeenCalledWith('Rabbit', -1);

    (props.onReorderSpeciesCards as (ids: string[]) => void)(['Rabbit', 'Cavy']);
    expect(store.reorderSpeciesCards).toHaveBeenCalledWith(['Rabbit', 'Cavy']);

    (props.onSaveWorkspaceName as (name: string) => void)('My Warren');
    expect(store.updateSettings).toHaveBeenCalledWith(
      { workspaceName: 'My Warren', workspaceNameOnboarded: true },
      { silent: false }
    );

    (props.onIgnoreTaskAlerts as (ids: string[]) => void)(['t1']);
    expect(store.ignoreTaskAlertsPermanently).toHaveBeenCalledWith(['t1']);

    (props.onClearTaskAlertGroup as (species: string, ids: string[]) => void)('Rabbit', ['t2']);
    expect(store.clearTaskAlertGroup).toHaveBeenCalledWith('Rabbit', ['t2']);

    (props.onDismissMemoAlert as (species: string, signature: string) => void)('Rabbit', 'sig');
    expect(store.dismissSpeciesMemoAlert).toHaveBeenCalledWith('Rabbit', 'sig');

    (props.onDismissWithdrawalAlert as (species: string) => void)('Rabbit');
    expect(onDismissWithdrawalSpecies).toHaveBeenCalledWith('Rabbit');

    store.selectSpeciesWorkspace.mockClear();
    (props.onOpenWithdrawalHerd as (species: string) => void)('Rabbit');
    expect(store.selectSpeciesWorkspace).toHaveBeenCalledWith('Rabbit', 'herd');
    expect(onRequestWithdrawalFocus).toHaveBeenCalledTimes(1);

    const task = { id: 'task-1' };
    (props.onToggleTaskCompleted as (task: unknown) => void)(task);
    expect(store.toggleTaskCompleted).toHaveBeenCalledWith(task);

    const exportTasks = props.onExportTasksToCalendar as
      | ((tasks: unknown[], hint: string) => void)
      | undefined;
    expect(exportTasks).toBeTypeOf('function');
    exportTasks?.([task], 'hint');
    expect(store.exportTasksToCalendar).toHaveBeenCalledWith([task], 'hint');

    (props.onRemoveAllSampleData as () => void)();
    expect(store.removeAllSampleData).toHaveBeenCalledTimes(1);

    (props.onRemoveSpeciesSampleData as (name: string) => void)('Rabbit');
    expect(store.deleteSpeciesTestingData).toHaveBeenCalledWith('Rabbit');

    (props.onLoadSampleData as (names: string[]) => void)(['Rabbit']);
    expect(store.addSampleData).toHaveBeenCalledWith(['Rabbit']);

    (props.onNavigateToAddSpecies as () => void)();
    expect(store.setOpenAddSpeciesInSettings).toHaveBeenCalledWith(true);
    expect(navigate).toHaveBeenCalledWith('settings');

    (props.onApplyLowMemorySettings as (patch: Record<string, unknown>) => void)({ a: 1 });
    expect(store.updateSettings).toHaveBeenCalledWith({ a: 1 });

    navigate.mockClear();
    (props.onOpenSettings as () => void)();
    expect(navigate).toHaveBeenCalledWith('settings');

    (props.onOpenAllSpeciesMemo as () => void)();
    expect(store.openAllSpeciesMemo).toHaveBeenCalledTimes(1);
  });

  it('does not expose calendar export when the calendar module is disabled', async () => {
    const store = makeStore();
    const props = await renderHome(makeContext(store, { calendarModuleEnabled: false }));
    expect(props.onExportTasksToCalendar).toBeUndefined();
  });

  it('keeps the lazy Getting Started view loadable', async () => {
    const { container } = render(
      <Suspense fallback={<div>loading</div>}>
        <GettingStartedView {...({} as GettingStartedScreenProps)} />
      </Suspense>
    );
    await waitFor(() => expect(container.textContent).toContain('Getting started screen'));
  });
});
