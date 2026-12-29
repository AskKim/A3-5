/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The Home route wiring: every callback the lazy HomeSpeciesScreen receives reaches the right
 * store action, and calendar export is wired only while the calendar module is enabled.
 */

import { describe, expect, it, vi } from 'vitest';
import type { ReactElement } from 'react';
import type { RouteRenderContext } from '../routes/types';

import { homeRoute } from '../routes/home';

function renderContext(calendarModuleEnabled: boolean) {
  const store = {
    selectSpeciesWorkspace: vi.fn(),
    moveSpeciesCard: vi.fn(async () => undefined),
    reorderSpeciesCards: vi.fn(async () => undefined),
    updateSettings: vi.fn(),
    ignoreTaskAlertsPermanently: vi.fn(async () => undefined),
    clearTaskAlertGroup: vi.fn(async () => undefined),
    dismissSpeciesMemoAlert: vi.fn(async () => undefined),
    toggleTaskCompleted: vi.fn(async () => undefined),
    exportTasksToCalendar: vi.fn(),
    removeAllSampleData: vi.fn(),
    deleteSpeciesTestingData: vi.fn(),
    addSampleData: vi.fn(),
    setOpenAddSpeciesInSettings: vi.fn(),
    openAllSpeciesMemo: vi.fn(),
  };
  const navigate = vi.fn();
  const openHubDoor = vi.fn();
  const onDismissWithdrawalSpecies = vi.fn();
  const onRequestWithdrawalFocus = vi.fn();
  const ctx = {
    store,
    deviceCapability: { tier: 'high' },
    calendarModuleEnabled,
    openHubDoor,
    navigate,
    dismissedWithdrawalSpecies: ['Rabbit'],
    onDismissWithdrawalSpecies,
    onRequestWithdrawalFocus,
  } as unknown as RouteRenderContext;
  return { ctx, store, navigate, openHubDoor, onDismissWithdrawalSpecies, onRequestWithdrawalFocus };
}

describe('homeRoute', () => {
  it('wires every HomeSpeciesScreen callback to the store and shell', () => {
    const { ctx, store, navigate, openHubDoor, onDismissWithdrawalSpecies, onRequestWithdrawalFocus } =
      renderContext(true);
    const element = homeRoute.render(ctx) as ReactElement;
    const props = element.props as Record<string, unknown>;
    const call = (name: string, ...args: unknown[]) =>
      (props[name] as (...values: unknown[]) => unknown)(...args);

    expect(homeRoute.id).toBe('home');
    expect(homeRoute.label).toBe('All Species');

    call('onOpenSpecies', 'Rabbit');
    expect(store.selectSpeciesWorkspace).toHaveBeenCalledWith('Rabbit');
    call('onMoveSpeciesCard', 'Rabbit', -1);
    expect(store.moveSpeciesCard).toHaveBeenCalledWith('Rabbit', -1);
    call('onReorderSpeciesCards', ['Rabbit']);
    expect(store.reorderSpeciesCards).toHaveBeenCalledWith(['Rabbit']);
    call('onSaveWorkspaceName', 'Farm');
    expect(store.updateSettings).toHaveBeenCalledWith(
      { workspaceName: 'Farm', workspaceNameOnboarded: true },
      { silent: false }
    );
    call('onIgnoreTaskAlerts', ['t1']);
    expect(store.ignoreTaskAlertsPermanently).toHaveBeenCalledWith(['t1']);
    call('onClearTaskAlertGroup', 'Rabbit', ['t1']);
    expect(store.clearTaskAlertGroup).toHaveBeenCalledWith('Rabbit', ['t1']);
    call('onDismissMemoAlert', 'Rabbit', 'sig');
    expect(store.dismissSpeciesMemoAlert).toHaveBeenCalledWith('Rabbit', 'sig');
    call('onDismissWithdrawalAlert', 'Rabbit');
    expect(onDismissWithdrawalSpecies).toHaveBeenCalledWith('Rabbit');
    call('onOpenWithdrawalHerd', 'Rabbit');
    expect(store.selectSpeciesWorkspace).toHaveBeenLastCalledWith('Rabbit', 'herd');
    expect(onRequestWithdrawalFocus).toHaveBeenCalled();
    call('onToggleTaskCompleted', { id: 't1' });
    expect(store.toggleTaskCompleted).toHaveBeenCalledWith({ id: 't1' });
    call('onExportTasksToCalendar', [{ id: 't1' }], 'hint');
    expect(store.exportTasksToCalendar).toHaveBeenCalledWith([{ id: 't1' }], 'hint');
    call('onRemoveAllSampleData', );
    expect(store.removeAllSampleData).toHaveBeenCalled();
    call('onRemoveSpeciesSampleData', 'Rabbit');
    expect(store.deleteSpeciesTestingData).toHaveBeenCalledWith('Rabbit');
    call('onLoadSampleData', ['Rabbit']);
    expect(store.addSampleData).toHaveBeenCalledWith(['Rabbit']);
    call('onNavigateToAddSpecies', );
    expect(store.setOpenAddSpeciesInSettings).toHaveBeenCalledWith(true);
    expect(navigate).toHaveBeenCalledWith('settings');
    call('onApplyLowMemorySettings', { reduceAnimations: true });
    expect(store.updateSettings).toHaveBeenCalledWith({ reduceAnimations: true });
    call('onOpenSettings', );
    expect(navigate).toHaveBeenLastCalledWith('settings');
    call('onOpenImportExportHub', );
    expect(openHubDoor).toHaveBeenCalled();
    call('onOpenAllSpeciesMemo', );
    expect(store.openAllSpeciesMemo).toHaveBeenCalled();
    expect(props.dismissedWithdrawalSpecies as unknown).toEqual(['Rabbit']);
    expect(props.store).toBe(store);
  });

  it('omits the calendar export callback while the calendar module is disabled', () => {
    const { ctx, store } = renderContext(false);
    const props = (homeRoute.render(ctx) as ReactElement).props as Record<string, unknown>;
    expect(props.onExportTasksToCalendar).toBeUndefined();
    expect(store.exportTasksToCalendar).not.toHaveBeenCalled();
  });
});
