/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Public entry for the Tasks screen: re-exports the screen component and its props type from the tasksScreen folder.
 * PART 2 — FOR AI / DEVELOPERS: Barrel for `tasksScreen/TasksScreen` and `tasksScreen/shared`; keeps the existing import path unchanged.
 */

export { TasksScreen } from './tasksScreen/TasksScreen';
export type { TasksScreenProps } from './tasksScreen/shared';
