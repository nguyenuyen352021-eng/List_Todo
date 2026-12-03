import { Folder, FolderInput } from '../types/task';
import { dateKey, readDate } from './tracking';

// Close each elapsed day before resetting today's completion state.
export function resetDailyTasks(folders: Folder[], day: string): Folder[] {
  let changed = false;
  const result = folders.map(folder => {
    if (folder.id === 'overdue') {
      return folder;
    }
    let folderChanged = false;
    const tasks = folder.tasks.map(task => {
      if (
        (task.taskType ?? (folder.type === 'daily' ? 'daily' : 'normal')) !==
        'daily'
      ) {
        return task;
      }
      const start = task.dailyDate ?? dateKey(new Date(task.createdAt));
      if (
        start > day ||
        (task.dueDay && start > task.dueDay) ||
        (start === day && task.dailyDate)
      ) {
        return task;
      }
      folderChanged = true;
      const missed = new Set(task.missedDays ?? []);
      const date = readDate(start);
      while (
        dateKey(date) < day &&
        (!task.dueDay || dateKey(date) <= task.dueDay)
      ) {
        const key = dateKey(date);
        if (key !== start || !task.isDone) {
          missed.add(key);
        }
        date.setDate(date.getDate() + 1);
      }
      return {
        ...task,
        dailyDate: day,
        isDone:
          start < day && (!task.dueDay || start < task.dueDay)
            ? false
            : task.isDone,
        missedDays: [...missed].sort(),
      };
    });
    if (!folderChanged) {
      return folder;
    }
    changed = true;
    return { ...folder, tasks };
  });
  return changed ? result : folders;
}

export function updateFolderSettings(
  folder: Folder,
  input: FolderInput,
  day: string,
): Folder {
  const previous = folder.type ?? 'default';
  const next = input.type ?? 'default';
  if (next !== previous && !(previous === 'default' && next === 'daily')) {
    return folder;
  }
  return {
    ...folder,
    ...input,
    tasks:
      previous === 'default' && next === 'daily'
        ? folder.tasks.map(task => ({
            ...task,
            dailyDate: day,
            missedDays: [],
          }))
        : folder.tasks,
  };
}
