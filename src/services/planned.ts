import { Folder } from '../types/task';

export const PLANNED_ID = 'planned';
export const isSystemFolder = (folder: Folder) =>
  folder.isDefaultMyDay ||
  folder.id === 'my-day' ||
  folder.id === 'overdue' ||
  folder.id === PLANNED_ID;

export function ensureSystemFolders(folders: Folder[]): Folder[] {
  const definitions = [
    {
      id: 'my-day',
      name: 'My Day',
      priority: 9999,
      color: '#FFFFFF',
      icon: 'list',
    },
    {
      id: 'overdue',
      name: 'Task quá hạn',
      priority: 9998,
      color: '#FADBD8',
      icon: 'calendar',
    },
    {
      id: PLANNED_ID,
      name: 'Planned',
      priority: 9997,
      color: '#627D98',
      icon: 'calendar',
    },
  ];
  const result = [...folders];
  for (const definition of definitions) {
    const index = result.findIndex(folder => folder.id === definition.id);
    const saved = index < 0 ? undefined : result[index];
    const folder: Folder = {
      ...saved,
      ...definition,
      type: 'default',
      isDefaultMyDay: definition.id === 'my-day',
      autoResetDaily: definition.id === 'my-day',
      isHidden: saved?.isHidden ?? false,
      showWhenEmpty: true,
      tasks: saved?.tasks ?? [],
    };
    if (index < 0) {
      result.push(folder);
    } else {
      result[index] = folder;
    }
  }
  return result;
}

// A planned task is imported once on its execution day, including after reopening.
export function addPlannedToMyDay(folders: Folder[], day: string): Folder[] {
  const planned = folders.find(folder => folder.id === PLANNED_ID);
  const myDay = folders.find(folder => folder.isDefaultMyDay);
  if (!planned || !myDay) {
    return folders;
  }
  const validCopies = myDay.tasks.filter(copy => {
    if (copy.sourceFolderId !== PLANNED_ID) {
      return true;
    }
    const original = planned.tasks.find(task => task.id === copy.sourceTaskId);
    return !original || copy.plannedDay === original.plannedDay;
  });
  if (validCopies.length !== myDay.tasks.length) {
    folders = folders.map(folder =>
      folder.isDefaultMyDay ? { ...folder, tasks: validCopies } : folder,
    );
  }
  const scheduled = planned.tasks.filter(
    task =>
      task.plannedDay === day && !task.isDone && task.plannedAddedDay !== day,
  );
  if (!scheduled.length) {
    return folders;
  }
  const ids = new Set(scheduled.map(task => task.id));
  const additions = scheduled.filter(
    task =>
      !validCopies.some(
        copy =>
          copy.sourceFolderId === PLANNED_ID && copy.sourceTaskId === task.id,
      ),
  );
  const startOrder = Math.max(-1, ...validCopies.map(task => task.order)) + 1;
  return folders.map(folder =>
    folder.id === PLANNED_ID
      ? {
          ...folder,
          tasks: folder.tasks.map(task =>
            ids.has(task.id) ? { ...task, plannedAddedDay: day } : task,
          ),
        }
      : folder.isDefaultMyDay
      ? {
          ...folder,
          tasks: [
            ...folder.tasks,
            ...additions.map((task, index) => ({
              ...task,
              id: `planned:${task.id}:${day}`,
              sourceFolderId: PLANNED_ID,
              sourceTaskId: task.id,
              missedDays: undefined,
              dailyDate: undefined,
              createdAt: new Date(`${day}T12:00:00`).getTime(),
              order: startOrder + index,
            })),
          ],
        }
      : folder,
  );
}
