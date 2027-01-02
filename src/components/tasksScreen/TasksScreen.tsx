/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The task list: every chore for the species in one place, overdue first, with
 * add, tick off and delete, and a link back to the animal a chore belongs to.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Tasks screen (`src/components/TasksScreen.tsx`), mounted by `src/components/routes/tasks.tsx` as
 * the `tasks` route.
 *
 * Tasks were a hub block and a home-screen alert with no screen and no module id. The `tasks` module
 * needed a surface of its own — like genetics, an id with no route hides nothing — so this screen is
 * that surface: the hub block and this route are what the switch removes.
 *
 * It owns no records: the list is `activeData.tasks`, and every write goes through the store actions
 * the hub block already uses (`saveTask`, `toggleTaskCompleted`, `deleteTask`). The add form is the
 * shared `NewTaskForm` the hub opens, with its field state held here so cancelling and reopening
 * keeps the last category and priority.
 */

import { useMemo, useState } from 'react';
import type { TasksScreenProps } from './shared';
import { useTasksScreenState } from './useTasksScreenState';
import { useSeasonalChecklist } from './useSeasonalChecklist';
import { useOverdueTaskActions } from './useOverdueTaskActions';
import { useTaskListWindow } from './useTaskListWindow';
import { createTaskToggle } from './taskToggle';
import { createTaskFormActions } from './taskFormActions';
import { TasksHeaderSection } from './TasksHeaderSection';
import { TaskFormSection } from './TaskFormSection';
import { TaskListPanel } from './TaskListPanel';
import { TasksToolbar } from './TasksToolbar';
import { TaskZoneFilter } from './TaskZoneFilter';
import { SeasonalChecklistPanel } from './SeasonalChecklistPanel';
import { OverdueTasksPanel } from './OverdueTasksPanel';

export function TasksScreen({
  activeData,
  settings,
  snapshot,
  backupStatus,
  hydrateSnapshotForExport,
  recordBackupExport,
  onSnoozeBackupReminder,
  onOpenImportExportHub,
  onBackToHub,
  onOpenAnimal,
  onSaveTask,
  onToggleTaskCompleted,
  onDeleteTask,
  onDeleteTasks,
}: TasksScreenProps) {
  const [
    speciesProfile, tasks, activeAnimals, breedings,
    herdById, todayIso, filter, setFilter,
    heldDoneTasks, setHeldDoneTasks, releasedDoneTaskIds, setReleasedDoneTaskIds,
    noticeTaskId, setNoticeTaskId, heldDoneTasksRef, busyTaskId,
    setBusyTaskId, actionNotice, pendingDeleteId, setPendingDeleteId,
    deletingTaskId, setDeletingTaskId, deleteTriggerRefs, editTriggerRefs,
    addTaskButtonRef, taskTitleInputRef, returnFocusAfterFormRef, keepDeleteButtonRef,
    taskListRef, returnFocusTaskIdRef, showForm, setShowForm,
    editingTaskId, setEditingTaskId, editingTaskRef, submitLock,
    isSubmitting, taskTitle, setTaskTitle, taskTitleError,
    setTaskTitleError, taskCategory, setTaskCategory, taskPriority,
    setTaskPriority, taskDueIso, setTaskDueIso, resetTaskDueIso,
    taskAnimalId, setTaskAnimalId, taskZone, setTaskZone,
    taskRecurrenceDays, setTaskRecurrenceDaysValue, recurrenceDaysByTaskId, setRecurrenceDaysByTaskId,
    queuedRepeatKeysRef, zoneFilter, setZoneFilter, distinctZones,
    hasUnassignedTasks, sorted, openCount, doneCount,
  ] = useTasksScreenState(activeData);
  const [clearOverdueConfirmOpen, setClearOverdueConfirmOpen] = useState(false);
  const [clearOverdueBusy, setClearOverdueBusy] = useState(false);
  const [clearOverdueMessage, setClearOverdueMessage] = useState('');

  const [
    seasonalMenuOpen, setSeasonalMenuOpen, selectedPackId, setSelectedPackId,
    seasonalBusy, seasonalMessage, setSeasonalMessage, seasonalBusyRef,
    seasonalCancelRef, seasonalTriggerRef, visibleSeasonalPacks, selectedSeasonalPack,
    seasonalPlan, confirmAddSeasonalPack, updateSeasonalPackItem,
  ] = useSeasonalChecklist(
    tasks, speciesProfile, todayIso, onSaveTask,
    actionNotice,
  );

  const [
    pushOverdueConfirmOpen, setPushOverdueConfirmOpen, pushOverdueBusy, pushOverdueMessage,
    pushOverdueCancelRef, pushOverdueTriggerRef, returnFocusToPushTriggerRef, outdatedTasks,
    snoozableOverdueTasks, tomorrowIso, tomorrowReadable, outdatedLabel,
    snoozeTask, pushAllOverdueToTomorrow, clearOverdueTasks,
  ] = useOverdueTaskActions(
    tasks, todayIso, onSaveTask, onDeleteTask,
    onDeleteTasks, busyTaskId, setBusyTaskId, setNoticeTaskId,
    actionNotice, clearOverdueConfirmOpen, setClearOverdueConfirmOpen, clearOverdueBusy,
    setClearOverdueBusy, clearOverdueMessage, setClearOverdueMessage,
  );

  const [
    visible, tasksVirtual, windowedTasks, linkedBreedingLabelFor,
    linkedStatusFor, inactiveLinkedOpenCount, filterLabel, printableTasks,
  ] = useTaskListWindow(
    sorted, heldDoneTasks, setHeldDoneTasks, heldDoneTasksRef,
    releasedDoneTaskIds, setReleasedDoneTaskIds, noticeTaskId, setNoticeTaskId,
    filter, zoneFilter, speciesProfile, breedings,
    herdById, distinctZones, actionNotice,
  );

  const toggleTask = createTaskToggle(
    tasks, todayIso, speciesProfile, recurrenceDaysByTaskId,
    queuedRepeatKeysRef, actionNotice, onToggleTaskCompleted, onSaveTask,
    setBusyTaskId, setHeldDoneTasks, setReleasedDoneTaskIds, setNoticeTaskId,
    setRecurrenceDaysByTaskId,
  );

  const formAnimals = useMemo(() => {
    const linkedId = editingTaskRef.current?.linkedAnimalId;
    if (!linkedId || activeAnimals.some((animal) => animal.id === linkedId)) {
      return activeAnimals;
    }
    const linked = herdById.get(linkedId);
    return linked ? [...activeAnimals, linked] : activeAnimals;
  }, [activeAnimals, editingTaskId, herdById]);

  const [closeTaskForm, startEditTask, submitTaskForm] = createTaskFormActions(
    editingTaskId, returnFocusAfterFormRef, setTaskTitleError, setEditingTaskId,
    editingTaskRef, setTaskRecurrenceDaysValue, setShowForm, setPendingDeleteId,
    setTaskTitle, setTaskCategory, setTaskPriority, setTaskDueIso,
    setTaskAnimalId, setTaskZone, recurrenceDaysByTaskId, taskTitle,
    taskZone, taskCategory, taskPriority, taskDueIso,
    taskAnimalId, taskRecurrenceDays, submitLock, activeAnimals,
    herdById, speciesProfile, onSaveTask, setRecurrenceDaysByTaskId,
    resetTaskDueIso,
  );

  return (
    <div className="space-y-5">
      <TasksHeaderSection
        speciesProfile={speciesProfile}
        openCount={openCount}
        doneCount={doneCount}
        onBackToHub={onBackToHub}
        onSaveTask={onSaveTask}
        inactiveLinkedOpenCount={inactiveLinkedOpenCount}
      />


      <TasksToolbar
        filter={filter}
        setFilter={setFilter}
        breedings={breedings}
        speciesProfile={speciesProfile}
        settings={settings}
        herdById={herdById}
        printableTasks={printableTasks}
        filterLabel={filterLabel}
        outdatedTasks={outdatedTasks}
        clearOverdueBusy={clearOverdueBusy}
        setClearOverdueConfirmOpen={setClearOverdueConfirmOpen}
        seasonalTriggerRef={seasonalTriggerRef}
        seasonalBusy={seasonalBusy}
        seasonalMenuOpen={seasonalMenuOpen}
        setSeasonalMenuOpen={setSeasonalMenuOpen}
        setSelectedPackId={setSelectedPackId}
        addTaskButtonRef={addTaskButtonRef}
        showForm={showForm}
        closeTaskForm={closeTaskForm}
        setEditingTaskId={setEditingTaskId}
        setTaskTitle={setTaskTitle}
        setTaskAnimalId={setTaskAnimalId}
        setTaskZone={setTaskZone}
        resetTaskDueIso={resetTaskDueIso}
        setShowForm={setShowForm}
      />

      <TaskZoneFilter
        distinctZones={distinctZones}
        zoneFilter={zoneFilter}
        setZoneFilter={setZoneFilter}
        hasUnassignedTasks={hasUnassignedTasks}
      />

      <SeasonalChecklistPanel
        seasonalMenuOpen={seasonalMenuOpen}
        visibleSeasonalPacks={visibleSeasonalPacks}
        selectedPackId={selectedPackId}
        setSelectedPackId={setSelectedPackId}
        seasonalBusy={seasonalBusy}
        selectedSeasonalPack={selectedSeasonalPack}
        seasonalPlan={seasonalPlan}
        speciesProfile={speciesProfile}
        confirmAddSeasonalPack={confirmAddSeasonalPack}
        updateSeasonalPackItem={updateSeasonalPackItem}
        seasonalCancelRef={seasonalCancelRef}
        seasonalTriggerRef={seasonalTriggerRef}
        setSeasonalMessage={setSeasonalMessage}
        seasonalMessage={seasonalMessage}
      />

      <OverdueTasksPanel
        snoozableOverdueTasks={snoozableOverdueTasks}
        tomorrowIso={tomorrowIso}
        tomorrowReadable={tomorrowReadable}
        pushOverdueTriggerRef={pushOverdueTriggerRef}
        pushOverdueConfirmOpen={pushOverdueConfirmOpen}
        setPushOverdueConfirmOpen={setPushOverdueConfirmOpen}
        pushOverdueBusy={pushOverdueBusy}
        pushAllOverdueToTomorrow={pushAllOverdueToTomorrow}
        pushOverdueCancelRef={pushOverdueCancelRef}
        returnFocusToPushTriggerRef={returnFocusToPushTriggerRef}
        pushOverdueMessage={pushOverdueMessage}
        clearOverdueConfirmOpen={clearOverdueConfirmOpen}
        setClearOverdueConfirmOpen={setClearOverdueConfirmOpen}
        outdatedTasks={outdatedTasks}
        clearOverdueBusy={clearOverdueBusy}
        clearOverdueTasks={clearOverdueTasks}
        clearOverdueMessage={clearOverdueMessage}
      />

      <TaskFormSection
        showForm={showForm}
        speciesProfile={speciesProfile}
        formAnimals={formAnimals}
        taskTitle={taskTitle}
        taskTitleError={taskTitleError}
        setTaskTitleError={setTaskTitleError}
        taskTitleInputRef={taskTitleInputRef}
        setTaskTitle={setTaskTitle}
        taskCategory={taskCategory}
        setTaskCategory={setTaskCategory}
        taskPriority={taskPriority}
        setTaskPriority={setTaskPriority}
        taskDueIso={taskDueIso}
        setTaskDueIso={setTaskDueIso}
        taskAnimalId={taskAnimalId}
        setTaskAnimalId={setTaskAnimalId}
        taskZone={taskZone}
        setTaskZone={setTaskZone}
        taskRecurrenceDays={taskRecurrenceDays}
        setTaskRecurrenceDays={setTaskRecurrenceDaysValue}
        distinctZones={distinctZones}
        submitTaskForm={submitTaskForm}
        isSubmitting={isSubmitting}
        closeTaskForm={closeTaskForm}
      />

      <TaskListPanel
        taskListRef={taskListRef}
        visible={visible}
        filter={filter}
        snapshot={snapshot}
        backupStatus={backupStatus}
        hydrateSnapshotForExport={hydrateSnapshotForExport}
        recordBackupExport={recordBackupExport}
        onSnoozeBackupReminder={onSnoozeBackupReminder}
        onOpenImportExportHub={onOpenImportExportHub}
        tasksVirtual={tasksVirtual}
        windowedTasks={windowedTasks}
        heldDoneTasks={heldDoneTasks}
        linkedStatusFor={linkedStatusFor}
        linkedBreedingLabelFor={linkedBreedingLabelFor}
        todayIso={todayIso}
        recurrenceDaysFor={(task) => recurrenceDaysByTaskId[task.id] ?? null}
        toggleTask={toggleTask}
        onOpenAnimal={onOpenAnimal}
        busyTaskId={busyTaskId}
        pushOverdueBusy={pushOverdueBusy}
        snoozeTask={snoozeTask}
        noticeTaskId={noticeTaskId}
        actionNotice={actionNotice}
        pendingDeleteId={pendingDeleteId}
        setPendingDeleteId={setPendingDeleteId}
        returnFocusTaskIdRef={returnFocusTaskIdRef}
        deletingTaskId={deletingTaskId}
        setDeletingTaskId={setDeletingTaskId}
        onDeleteTask={onDeleteTask}
        keepDeleteButtonRef={keepDeleteButtonRef}
        startEditTask={startEditTask}
        editTriggerRefs={editTriggerRefs}
        deleteTriggerRefs={deleteTriggerRefs}
      />
    </div>
  );
}
