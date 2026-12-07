import { Folder, TaskItem, TrackingSchedule } from '../types/task';

export const dateKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
    2,
    '0',
  )}-${String(date.getDate()).padStart(2, '0')}`;
export const readDate = (day: string) => {
  const [year, month, date] = day.split('-').map(Number);
  return new Date(year, month - 1, date, 12);
};
export function periodSchedule(
  mode: 'week' | 'month',
  next = false,
  now = new Date(),
): TrackingSchedule {
  const start = new Date(now);
  start.setHours(12, 0, 0, 0);
  if (mode === 'week') {
    start.setDate(
      start.getDate() - ((start.getDay() + 6) % 7) + (next ? 7 : 0),
    );
  } else {
    start.setDate(1);
    start.setMonth(start.getMonth() + (next ? 1 : 0));
  }
  const end = new Date(start);
  if (mode === 'week') {
    end.setDate(end.getDate() + 6);
  } else {
    end.setMonth(end.getMonth() + 1, 0);
  }
  return { mode, startDate: dateKey(start), endDate: dateKey(end) };
}
export function trackingDays(schedule: TrackingSchedule) {
  const days: string[] = [];
  const date = readDate(schedule.startDate);
  while (dateKey(date) <= schedule.endDate) {
    days.push(dateKey(date));
    date.setDate(date.getDate() + 1);
  }
  return days;
}
// Keep original day indices so removing a column never reassigns other tasks.
export function trackingColumns(schedule: TrackingSchedule) {
  return trackingDays(schedule)
    .map((day, index) => ({ day, index }))
    .filter(column => !schedule.deletedDays?.includes(column.index));
}

export function deleteTrackingColumn(folder: Folder, day: number): Folder {
  if (
    folder.type !== 'tracking' ||
    !folder.schedule ||
    !trackingColumns(folder.schedule).some(column => column.index === day)
  )
    return folder;
  return {
    ...folder,
    schedule: {
      ...folder.schedule,
      deletedDays: [...(folder.schedule.deletedDays ?? []), day],
    },
    tasks: folder.tasks.filter(task => task.trackingDay !== day),
  };
}

export function resetTracking(folders: Folder[], day: string): Folder[] {
  let changed = false;
  const updated = folders.map(folder => {
    const schedule = folder.schedule;
    if (
      folder.type !== 'tracking' ||
      !schedule ||
      schedule.mode === 'range' ||
      day <= schedule.endDate
    ) {
      return folder;
    }
    changed = true;
    return {
      ...folder,
      schedule: {
        ...periodSchedule(schedule.mode, false, readDate(day)),
        ...(schedule.deletedDays ? { deletedDays: schedule.deletedDays } : {}),
      },
      tasks: folder.tasks.map(task => ({ ...task, isDone: false })),
    };
  });
  return changed ? updated : folders;
}

export function moveTrackingTask(
  tasks: TaskItem[],
  id: string,
  direction: number,
): TaskItem[] {
  const task = tasks.find(item => item.id === id);
  if (!task || task.trackingDay === undefined || ![-1, 1].includes(direction)) {
    return tasks;
  }
  const column = tasks
    .filter(item => item.trackingDay === task.trackingDay)
    .sort((a, b) => a.order - b.order);
  const index = column.findIndex(item => item.id === id);
  const target = index + direction;
  if (target < 0 || target >= column.length) {
    return tasks;
  }
  [column[index], column[target]] = [column[target], column[index]];
  const orders = new Map(column.map((item, order) => [item.id, order]));
  return tasks.map(item =>
    orders.has(item.id) ? { ...item, order: orders.get(item.id)! } : item,
  );
}

// Move the existing task rather than creating a copy. Position is zero-based.
export function transferTrackingTask(
  tasks: TaskItem[],
  id: string,
  day: number,
  position?: number,
): TaskItem[] {
  const task = tasks.find(item => item.id === id);
  if (!task || !Number.isInteger(day) || day < 0) return tasks;
  const destination = tasks
    .filter(item => item.trackingDay === day && item.id !== id)
    .sort((a, b) => a.order - b.order);
  const index =
    position === undefined
      ? destination.length
      : Math.max(0, Math.min(destination.length, position));
  destination.splice(index, 0, { ...task, trackingDay: day });
  const updated = new Map(
    destination.map((item, order) => [item.id, { ...item, order }]),
  );
  return tasks.map(item => updated.get(item.id) ?? item);
}

export function copyTrackingTask(
  tasks: TaskItem[],
  id: string,
  days: number[],
  createId: () => string,
  now: number,
): TaskItem[] {
  const source = tasks.find(task => task.id === id);
  if (!source) return tasks;
  const targets = [...new Set(days)].filter(
    day => Number.isInteger(day) && day >= 0 && day !== source.trackingDay,
  );
  if (!targets.length) return tasks;
  return [
    ...tasks,
    ...targets.map(day => ({
      ...source,
      id: createId(),
      trackingDay: day,
      order:
        Math.max(
          -1,
          ...tasks
            .filter(task => task.trackingDay === day)
            .map(task => task.order),
        ) + 1,
      createdAt: now,
      sourceFolderId: null,
      sourceTaskId: undefined,
    })),
  ];
}
