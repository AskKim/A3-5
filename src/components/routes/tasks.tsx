/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Tasks route: the species' chore list with add, tick-off and delete.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The lazy tasks screen and the props the shell hands it. Part of `src/components/routes/`, where one
 * module per route keeps screen work out of the boot-locked `src/App.tsx`.
 *
 * This route is what makes `tasks` a real module: it has a screen in the route table, so hiding the
 * module removes the screen and the hub's task block, and its chunk leaves the release build.
 */

import type { ComponentProps } from 'react';
import { lazyNamedRoute } from '@utils/lazyRoute';
import type { RouteRenderContext, RouteView } from './types';

const TasksScreen = lazyNamedRoute<
  ComponentProps<typeof import('../TasksScreen')['TasksScreen']>
>(() => import('../TasksScreen'), 'TasksScreen', 'Tasks');

export const tasksRoute = {
  id: 'tasks',
  label: 'Tasks',
  render: ({ store, snapshot, activeSpeciesData, navigate, openHubDoor }: RouteRenderContext) => (
    <TasksScreen
      activeData={activeSpeciesData}
      settings={snapshot.settings}
      snapshot={snapshot}
      backupStatus={store.backupStatus}
      hydrateSnapshotForExport={store.hydrateSnapshotForExport}
      recordBackupExport={store.recordBackupExport}
      onSnoozeBackupReminder={store.snoozeBackupReminder}
      onOpenImportExportHub={openHubDoor}
      onBackToHub={() => navigate('dashboard')}
      onOpenAnimal={(animalId) => {
        store.setSelectedAnimalId(animalId);
        navigate('herd');
      }}
      onSaveTask={store.saveTask}
      onToggleTaskCompleted={store.toggleTaskCompleted}
      onDeleteTask={store.deleteTask}
      onDeleteTasks={store.deleteTasks}
    />
  ),
} as const satisfies RouteView;
