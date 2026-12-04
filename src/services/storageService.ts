import { addPlannedToMyDay, ensureSystemFolders } from './planned';
import { resetDailyTasks } from './dailyTasks';
import { dateKey, readDate, resetTracking } from './tracking';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DateTracker, Folder, TaskItem } from '../types/task';
import { isOverdueForOrdering, reconcileOverdue } from './overdue';
export const DATA_KEY = '@task_app_data';
export const DATE_KEY = '@task_app_date_tracker';
export const localDay = (date = new Date()) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
    2,
    '0',
  )}-${String(date.getDate()).padStart(2, '0')}`;
export const defaultFolder = (): Folder => ({
  id: 'my-day',
  name: 'My Day',
  color: '#FFFFFF',
  priority: 9999,
  isDefaultMyDay: true,
  autoResetDaily: true,
  tasks: [],
});
// Tasks created directly in My Day stay ahead of imported tasks.
export const myDayTaskPriority = (task: TaskItem, folders: Folder[]) =>
  !task.sourceFolderId
    ? Infinity
    : folders.find(f => f.id === task.sourceFolderId)?.priority ?? 0;

export function sortedTasks(
  tasks: TaskItem[],
  myDayFolders?: Folder[],
  folderType?: Folder['type'],
  manualTaskOrder = false,
) {
  const day = localDay();
  const priorities = myDayFolders
    ? new Map(tasks.map(t => [t.id, myDayTaskPriority(t, myDayFolders)]))
    : undefined;
  return [...tasks].sort((a, b) => {
    if (manualTaskOrder) {
      return a.order - b.order;
    }
    const completion = Number(a.isDone) - Number(b.isDone);
    if (completion) {
      return completion;
    }
    const overdue =
      Number(isOverdueForOrdering(b, day, folderType)) -
      Number(isOverdueForOrdering(a, day, folderType));
    if (overdue) {
      return overdue;
    }
    if (priorities) {
      const aPriority = priorities.get(a.id)!;
      const bPriority = priorities.get(b.id)!;
      if (aPriority !== bPriority) {
        return bPriority - aPriority;
      }
    }
    return a.order - b.order;
  });
}
export function dailyReset(
  folders: Folder[],
  tracker: DateTracker | null,
  day = localDay(),
) {
  if (tracker && day > tracker.today) {
    const dailyFolderIds = new Set(
      folders
        .filter(folder => folder.type === 'daily')
        .map(folder => folder.id),
    );
    folders = folders.map(folder =>
      folder.isDefaultMyDay
        ? {
            ...folder,
            tasks: folder.tasks.flatMap(task => {
              if (task.taskType === 'daily') {
                return [task];
              }
              if (task.isDone) {
                return task.sourceFolderId &&
                  dailyFolderIds.has(task.sourceFolderId)
                  ? [task]
                  : [];
              }
              const missed = new Set(task.missedDays ?? []);
              const start = dateKey(new Date(task.createdAt));
              const date = readDate(
                start > tracker.today ? start : tracker.today,
              );
              while (dateKey(date) < day) {
                missed.add(dateKey(date));
                date.setDate(date.getDate() + 1);
              }
              return [{ ...task, missedDays: [...missed].sort() }];
            }),
          }
        : folder,
    );
  }
  folders = reconcileOverdue(folders, day);
  folders = resetDailyTasks(resetTracking(folders, day), day);
  if (!tracker) {
    return {
      folders: addPlannedToMyDay(folders, day),
      tracker: { yesterday: day, today: day },
    };
  }
  if (day <= tracker.today) {
    return { folders: addPlannedToMyDay(folders, day), tracker };
  }
  return {
    folders: addPlannedToMyDay(
      reconcileOverdue(
        folders.map(f =>
          f.isDefaultMyDay ||
          (f.type !== 'tracking' && f.type !== 'daily' && f.autoResetDaily)
            ? { ...f, tasks: f.tasks.map(t => ({ ...t, isDone: false })) }
            : f,
        ),
        day,
      ),
      day,
    ),
    tracker: { yesterday: tracker.today, today: day },
  };
}
export async function loadData() {
  const entries = await AsyncStorage.getMany([DATA_KEY, DATE_KEY]);
  const parsed: Folder[] = entries[DATA_KEY]
    ? JSON.parse(entries[DATA_KEY])
    : [defaultFolder()];
  if (!Array.isArray(parsed) || parsed.some(f => !Array.isArray(f.tasks))) {
    throw new Error('Dữ liệu lưu không hợp lệ');
  }
  const folders = [
    defaultFolder(),
    ...parsed
      .filter(f => f.id !== 'my-day')
      .map(f => ({ ...f, isDefaultMyDay: false })),
  ];
  const saved = parsed.find(f => f.id === 'my-day');
  if (saved) {
    folders[0] = {
      ...saved,
      id: 'my-day',
      isDefaultMyDay: true,
      autoResetDaily: true,
      color: '#FFFFFF',
      priority: 9999,
    };
  }
  const result = dailyReset(
    ensureSystemFolders(folders),
    entries[DATE_KEY] ? JSON.parse(entries[DATE_KEY]) : null,
  );
  return { ...result, folders: reconcileOverdue(result.folders, localDay()) };
}
export async function saveData(folders: Folder[], tracker: DateTracker) {
  await AsyncStorage.setMany({
    [DATA_KEY]: JSON.stringify(folders),
    [DATE_KEY]: JSON.stringify(tracker),
  });
}
