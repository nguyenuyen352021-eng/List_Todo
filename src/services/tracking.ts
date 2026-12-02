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
      schedule: periodSchedule(schedule.mode, false, readDate(day)),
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
