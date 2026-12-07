import { placeTaskAtPosition } from '../services/taskPosition';
import {
  addPlannedToMyDay,
  isSystemFolder,
  PLANNED_ID,
} from '../services/planned';
import { updateFoldersSelection } from '../services/folderVisibility';
import { reorderFolders } from '../services/folderOrder';
import { resetDailyTasks, updateFolderSettings } from '../services/dailyTasks';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { AppState } from 'react-native';
import {
  moveTrackingTask,
  transferTrackingTask,
  copyTrackingTask,
  trackingDays,
  trackingColumns,
  deleteTrackingColumn,
} from '../services/tracking';
import {
  DateTracker,
  Folder,
  FolderInput,
  TaskItem,
  TaskType,
} from '../types/task';
import {
  dailyReset,
  loadData,
  saveData,
  sortedTasks,
  myDayTaskPriority,
  localDay,
} from '../services/storageService';
import {
  OVERDUE_ID,
  reconcileOverdue,
  updateFolderTasks,
  isOverdueForOrdering,
} from '../services/overdue';
const uid = () => `${Date.now()}-${Math.random().toString(36).slice(2)}`;
function useTaskState() {
  const [folders, setFolderState] = useState<Folder[]>([]);
  const setFolders = useCallback(
    (update: Folder[] | ((previous: Folder[]) => Folder[])) =>
      setFolderState(previous =>
        addPlannedToMyDay(
          reconcileOverdue(
            typeof update === 'function'
              ? update(resetDailyTasks(previous, localDay()))
              : resetDailyTasks(update, localDay()),
            localDay(),
          ),
          localDay(),
        ),
      ),
    [],
  );
  const [tracker, setTracker] = useState<DateTracker | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const queue = useRef(Promise.resolve());
  const current = useRef({ folders, tracker });
  current.current = { folders, tracker };
  const initialize = useCallback(async () => {
    try {
      const data = await loadData();
      setFolders(data.folders);
      setTracker(data.tracker);
      setReady(true);
      setError('');
    } catch {
      setError('Không thể đọc dữ liệu. Vui lòng thử lại.');
    }
  }, [setFolders]);
  useEffect(() => {
    initialize();
  }, [initialize]);
  useEffect(() => {
    if (!ready || !tracker) {
      return;
    }
    queue.current = queue.current
      .catch(() => {})
      .then(() => saveData(folders, tracker))
      .then(
        () => setError(''),
        () => setError('Chưa lưu được dữ liệu trên thiết bị. Nhấn Thử lại.'),
      );
  }, [folders, tracker, ready]);
  useEffect(() => {
    const checkAndRunDailyReset = () => {
      const state = current.current;
      if (!state.tracker) {
        return;
      }
      const next = dailyReset(state.folders, state.tracker);
      const checked = reconcileOverdue(next.folders, localDay());
      if (checked !== state.folders) {
        setFolders(checked);
      }
      if (next.tracker !== state.tracker) {
        setTracker(next.tracker);
      }
    };
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') {
        checkAndRunDailyReset();
      }
    });
    const timer = setInterval(checkAndRunDailyReset, 30000);
    return () => {
      subscription.remove();
      clearInterval(timer);
    };
  }, [setFolders]);
  const updateTasks = (
    id: string,
    fn: (tasks: TaskItem[]) => TaskItem[],
    placement?: { taskId: string; position: number },
  ) =>
    setFolders(fs => {
      const updatedFolders = fs.map(folder => {
        if (folder.id !== id) {
          return folder;
        }
        const updated = fn(folder.tasks);
        if (!placement) {
          return { ...folder, tasks: updated };
        }
        const task = updated.find(t => t.id === placement.taskId);
        if (!task) {
          return { ...folder, tasks: updated };
        }
        const scope = updated.filter(t =>
          folder.type === 'tracking'
            ? t.trackingDay === task.trackingDay
            : id === PLANNED_ID
            ? t.plannedDay === task.plannedDay
            : true,
        );
        const ordered =
          folder.type === 'tracking'
            ? [...scope].sort((a, b) => a.order - b.order)
            : sortedTasks(
                scope,
                folder.isDefaultMyDay ? fs : undefined,
                folder.type,
                folder.manualTaskOrder,
              );
        const positioned = placeTaskAtPosition(
          ordered,
          task.id,
          placement.position,
        );
        const byId = new Map(positioned.map(t => [t.id, t]));
        return {
          ...folder,
          manualTaskOrder: true,
          tasks: updated.map(t => byId.get(t.id) ?? t),
        };
      });
      const folder = fs.find(item => item.id === id);
      const linksPlannedTask = id === PLANNED_ID || folder?.isDefaultMyDay;
      if (!linksPlannedTask) {
        return updatedFolders;
      }
      const planned = updatedFolders.find(item => item.id === PLANNED_ID);
      const myDay = updatedFolders.find(item => item.isDefaultMyDay);
      if (!planned || !myDay) {
        return updatedFolders;
      }
      const changedFolder = updatedFolders.find(item => item.id === id)!;
      const changedById = new Map(
        changedFolder.tasks.map(task => [task.id, task]),
      );
      const oldById = new Map(
        (fs.find(item => item.id === id)?.tasks ?? []).map(task => [
          task.id,
          task,
        ]),
      );
      const linkedCopies = myDay.tasks.filter(
        task => task.sourceFolderId === PLANNED_ID,
      );
      const plannedTasks = planned.tasks
        .filter(task => {
          const linked = linkedCopies.find(
            copy => copy.sourceTaskId === task.id,
          );
          return !linked || id !== PLANNED_ID || changedById.has(task.id);
        })
        .map(task => {
          const linked = linkedCopies.find(
            copy => copy.sourceTaskId === task.id,
          );
          if (!linked) return task;
          const updated =
            id === PLANNED_ID
              ? changedById.get(task.id)
              : changedById.get(linked.id);
          if (!updated) return task;
          return {
            ...task,
            text: updated.text,
            isDone: updated.isDone,
            dueDay: updated.dueDay,
            taskType: updated.taskType,
            ...(id === PLANNED_ID ? { plannedDay: updated.plannedDay } : {}),
          };
        });
      const myDayTasks = myDay.tasks.flatMap(copy => {
        if (copy.sourceFolderId !== PLANNED_ID || !copy.sourceTaskId)
          return [copy];
        const old = oldById.get(
          id === PLANNED_ID ? copy.sourceTaskId : copy.id,
        );
        if (!old) return [copy];
        const updated = changedById.get(old.id);
        if (
          !updated ||
          (id === PLANNED_ID && updated.plannedDay !== localDay())
        )
          return [];
        return [
          {
            ...copy,
            ...updated,
            id: copy.id,
            sourceFolderId: PLANNED_ID,
            sourceTaskId: copy.sourceTaskId,
          },
        ];
      });
      const existing = new Set(myDayTasks.map(task => task.sourceTaskId));
      const additions = plannedTasks
        .filter(
          task =>
            task.plannedDay === localDay() &&
            !task.isDone &&
            !existing.has(task.id),
        )
        .map((task, index) => ({
          ...task,
          id: `planned:${task.id}:${localDay()}`,
          sourceFolderId: PLANNED_ID,
          sourceTaskId: task.id,
          order:
            Math.max(-1, ...myDayTasks.map(item => item.order)) + index + 1,
        }));
      return updatedFolders.map(item =>
        item.id === 'my-day'
          ? { ...item, tasks: [...myDayTasks, ...additions] }
          : item.id === PLANNED_ID
          ? { ...item, tasks: plannedTasks }
          : item,
      );
    });
  return {
    folders,
    ready,
    error,
    retry: () => {
      if (!ready) {
        initialize();
      } else {
        setFolders(fs => [...fs]);
      }
    },
    updateSelectedFolders: (
      ids: string[],
      action: 'delete' | 'hide' | 'show',
    ) => setFolders(fs => updateFoldersSelection(fs, ids, action)),
    reorderFolder: (id: string, targetId: string) =>
      setFolders(fs => reorderFolders(fs, id, targetId)),
    saveFolder: (input: FolderInput, id?: string) => {
      const folderId = id ?? uid();
      setFolders(fs =>
        id
          ? fs.map(f =>
              f.id === id && !isSystemFolder(f)
                ? updateFolderSettings(f, input, localDay())
                : f,
            )
          : [
              ...fs,
              { ...input, id: folderId, isDefaultMyDay: false, tasks: [] },
            ],
      );
      return folderId;
    },
    moveTaskToFolder: (
      sourceId: string,
      taskId: string | string[],
      destinationId: string,
    ) => {
      setFolders(fs => {
        if (
          sourceId === destinationId ||
          destinationId === OVERDUE_ID ||
          fs.find(f => f.id === destinationId)?.type === 'tracking' ||
          sourceId === OVERDUE_ID
        ) {
          return fs;
        }
        const source = fs.find(f => f.id === sourceId);
        const destination = fs.find(f => f.id === destinationId);
        const ids = new Set(Array.isArray(taskId) ? taskId : [taskId]);
        const moving = sortedTasks(source?.tasks ?? []).filter(t =>
          ids.has(t.id),
        );
        if (!moving.length || !destination) {
          return fs;
        }
        const startOrder =
          Math.max(-1, ...destination.tasks.map(t => t.order)) + 1;
        const moved = moving.map((task, index) => ({
          ...task,
          sourceFolderId: null,
          sourceTaskId: undefined,
          dailyDate: destination.type === 'daily' ? localDay() : undefined,
          plannedDay:
            destinationId === PLANNED_ID
              ? task.plannedDay ?? localDay()
              : undefined,
          plannedAddedDay: undefined,
          missedDays: undefined,
          order: startOrder + index,
        }));
        const movingIds = new Set(moving.map(t => t.id));
        if (
          (sourceId === PLANNED_ID && destinationId === 'my-day') ||
          (sourceId === 'my-day' && destinationId === PLANNED_ID)
        ) {
          return fs;
        }
        return fs.map(f => {
          if (f.id === sourceId) {
            return { ...f, tasks: f.tasks.filter(t => !movingIds.has(t.id)) };
          }
          if (f.id === destinationId) {
            return { ...f, tasks: [...f.tasks, ...moved] };
          }
          return {
            ...f,
            tasks: f.tasks.map(t =>
              t.sourceFolderId === sourceId &&
              t.sourceTaskId &&
              movingIds.has(t.sourceTaskId)
                ? { ...t, sourceFolderId: destinationId }
                : t,
            ),
          };
        });
      });
    },
    updateSelectedTasks: (
      folderId: string,
      ids: string[],
      action:
        | { type: 'delete' }
        | { type: 'completion'; isDone: boolean }
        | { type: 'dueDay'; dueDay: string | null },
    ) => {
      const selected = new Set(ids);
      updateTasks(folderId, tasks =>
        action.type === 'delete'
          ? tasks.filter(t => !selected.has(t.id))
          : tasks.map(t =>
              !selected.has(t.id)
                ? t
                : action.type === 'completion'
                ? { ...t, isDone: action.isDone }
                : { ...t, dueDay: action.dueDay },
            ),
      );
    },
    deleteFolder: (id: string) =>
      setFolders(fs => fs.filter(f => f.id !== id || isSystemFolder(f))),
    addTask: (
      folderId: string,
      text: string,
      dueDay: string | null = null,
      trackingDay?: number,
      plannedDay?: string,
      taskType: TaskType = 'normal',
      position?: number,
    ) => {
      const taskId = uid();
      updateTasks(
        folderId,
        ts => {
          const target = current.current.folders.find(
            folder => folder.id === folderId,
          );
          if (
            target?.type === 'tracking' &&
            target.schedule &&
            !trackingColumns(target.schedule).some(
              column => column.index === trackingDay,
            )
          )
            return ts;
          return [
            ...ts,
            {
              id: taskId,
              taskType,
              text: text.trim(),
              trackingDay,
              plannedDay:
                folderId === PLANNED_ID ? plannedDay ?? localDay() : undefined,
              dailyDate: taskType === 'daily' ? localDay() : undefined,
              dueDay,
              isDone: false,
              order: Math.max(-1, ...ts.map(t => t.order)) + 1,
              createdAt: Date.now(),
            },
          ];
        },
        position === undefined ? undefined : { taskId, position },
      );
    },
    editTask: (
      folderId: string,
      id: string,
      text: string,
      dueDay?: string | null,
      plannedDay?: string,
      taskType: TaskType = 'normal',
      position?: number,
    ) =>
      updateTasks(
        folderId,
        ts =>
          ts.map(t =>
            t.id === id
              ? {
                  ...t,
                  text: text.trim(),
                  taskType,
                  ...(taskType !==
                  (t.taskType ??
                    (current.current.folders.find(f => f.id === folderId)
                      ?.type === 'daily'
                      ? 'daily'
                      : 'normal'))
                    ? {
                        dailyDate:
                          taskType === 'daily' ? localDay() : undefined,
                        missedDays: undefined,
                      }
                    : {}),
                  ...(dueDay !== undefined ? { dueDay } : {}),
                  ...(folderId === PLANNED_ID && plannedDay !== undefined
                    ? {
                        plannedDay,
                        plannedAddedDay:
                          t.plannedDay === plannedDay
                            ? t.plannedAddedDay
                            : undefined,
                      }
                    : {}),
                }
              : t,
          ),
        position === undefined ? undefined : { taskId: id, position },
      ),
    toggle: (folderId: string, id: string) =>
      updateTasks(folderId, ts =>
        ts.map(t => (t.id === id ? { ...t, isDone: !t.isDone } : t)),
      ),
    deleteTask: (folderId: string, id: string) =>
      updateTasks(folderId, ts => ts.filter(t => t.id !== id)),
    bulk: (folderId: string, action: 'done' | 'reset' | 'delete') =>
      updateTasks(folderId, ts =>
        action === 'delete'
          ? ts.filter(t => !t.isDone)
          : ts.map(t => ({ ...t, isDone: action === 'done' })),
      ),
    deleteTrackingColumn: (folderId: string, day: number) =>
      setFolders(fs =>
        fs.map(folder =>
          folder.id === folderId ? deleteTrackingColumn(folder, day) : folder,
        ),
      ),
    copyTracking: (folderId: string, id: string, days: number[]) =>
      setFolders(fs => {
        const folder = fs.find(item => item.id === folderId);
        if (
          folder?.type !== 'tracking' ||
          !folder.schedule ||
          (folder.schedule.mode === 'range' &&
            localDay() > folder.schedule.endDate)
        )
          return fs;
        const dayCount = trackingDays(folder.schedule).length;
        return updateFolderTasks(fs, folderId, tasks =>
          copyTrackingTask(
            tasks,
            id,
            days.filter(
              day =>
                day < dayCount && !folder.schedule!.deletedDays?.includes(day),
            ),
            uid,
            Date.now(),
          ),
        );
      }),
    transferTracking: (
      folderId: string,
      id: string,
      day: number,
      position?: number,
    ) =>
      setFolders(fs => {
        const folder = fs.find(item => item.id === folderId);
        if (
          folder?.type !== 'tracking' ||
          !folder.schedule ||
          !Number.isInteger(day) ||
          day < 0 ||
          day >= trackingDays(folder.schedule).length ||
          folder.schedule.deletedDays?.includes(day) ||
          (folder.schedule.mode === 'range' &&
            localDay() > folder.schedule.endDate)
        )
          return fs;
        return updateFolderTasks(fs, folderId, tasks =>
          transferTrackingTask(tasks, id, day, position),
        );
      }),
    moveTracking: (folderId: string, id: string, direction: number) =>
      setFolders(fs => {
        const folder = fs.find(f => f.id === folderId);
        if (
          folder?.type !== 'tracking' ||
          !folder.schedule ||
          (folder.schedule.mode === 'range' &&
            localDay() > folder.schedule.endDate)
        ) {
          return fs;
        }
        return updateFolderTasks(fs, folderId, tasks =>
          moveTrackingTask(tasks, id, direction),
        );
      }),
    move: (folderId: string, id: string, direction: number) =>
      updateTasks(folderId, ts => {
        const myDayFolders =
          folderId === 'my-day' ? current.current.folders : undefined;
        const plannedDay = ts.find(t => t.id === id)?.plannedDay;
        const folderType = current.current.folders.find(
          f => f.id === folderId,
        )?.type;
        const manual = current.current.folders.find(
          f => f.id === folderId,
        )?.manualTaskOrder;
        const active = sortedTasks(ts, myDayFolders, folderType, manual).filter(
          t =>
            (manual || !t.isDone) &&
            (folderId !== PLANNED_ID || t.plannedDay === plannedDay),
        );
        const index = active.findIndex(t => t.id === id);
        const target = index + direction;
        if (index < 0 || target < 0 || target >= active.length) {
          return ts;
        }
        if (
          !manual &&
          isOverdueForOrdering(active[index], localDay(), folderType) !==
            isOverdueForOrdering(active[target], localDay(), folderType)
        ) {
          return ts;
        }
        if (
          !manual &&
          myDayFolders &&
          myDayTaskPriority(active[index], myDayFolders) !==
            myDayTaskPriority(active[target], myDayFolders)
        ) {
          return ts;
        }
        [active[index], active[target]] = [active[target], active[index]];
        return [
          ...active.map((t, order) => ({ ...t, order })),
          ...ts.filter(
            t =>
              (!manual && t.isDone) ||
              (folderId === PLANNED_ID && t.plannedDay !== plannedDay),
          ),
        ];
      }),
    importTasks: (source: Folder, tasks: TaskItem[]) =>
      updateTasks('my-day', ts => {
        const additions: TaskItem[] = [];
        tasks.forEach(task => {
          if (
            ![...ts, ...additions].some(
              t =>
                t.sourceFolderId === source.id &&
                (t.sourceTaskId === task.id ||
                  (!t.sourceTaskId && t.text === task.text)),
            )
          ) {
            additions.push({
              ...task,
              id: uid(),
              dailyDate: undefined,
              missedDays: undefined,
              sourceTaskId: task.id,
              sourceFolderId: source.id,
              isDone: false,
              createdAt: Date.now(),
              order:
                Math.max(-1, ...ts.map(t => t.order)) + additions.length + 1,
            });
          }
        });
        return [...ts, ...additions];
      }),
  };
}
const Context = createContext<ReturnType<typeof useTaskState> | null>(null);
export function TaskProvider({ children }: { children: React.ReactNode }) {
  const state = useTaskState();
  return <Context.Provider value={state}>{children}</Context.Provider>;
}
export function useTasks() {
  const state = useContext(Context);
  if (!state) {
    throw new Error('TaskProvider missing');
  }
  return state;
}
