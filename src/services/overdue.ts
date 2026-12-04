import { Folder, TaskItem } from '../types/task';

export const OVERDUE_ID = 'overdue';
export const isOverdue = (task: TaskItem, day: string) =>
  !!task.missedDays?.length ||
  (!!task.dueDay &&
    /^\d{4}-\d{2}-\d{2}$/.test(task.dueDay) &&
    task.dueDay < day);

// Daily source tasks stay in their manual order; their overdue snapshots
// are normal tasks and retain overdue grouping.
export const isOverdueForOrdering = (
  task: TaskItem,
  day: string,
  folderType?: Folder['type'],
) =>
  (task.taskType ?? (folderType === 'daily' ? 'daily' : 'normal')) !==
    'daily' && isOverdue(task, day);

// Keep independent snapshots and record exported days on each source task.
export function reconcileOverdue(folders: Folder[], day: string): Folder[] {
  const existing = folders.find(f => f.id === OVERDUE_ID);
  const owned: TaskItem[] = (existing?.tasks ?? []).map(task => ({
    ...task,
    taskType: 'normal' as const,
    sourceFolderId: null,
    sourceTaskId: undefined,
  }));
  const sources = folders.filter(f => f.id !== OVERDUE_ID);
  const myDay = sources.find(f => f.isDefaultMyDay);
  const expired = (myDay?.tasks ?? []).filter(
    t => t.taskType !== 'daily' && isOverdue(t, day),
  );
  const histories = new Map<TaskItem, string[]>();
  for (const task of expired) {
    const source = sources.find(f => f.id === task.sourceFolderId);
    const original = source?.tasks.find(t =>
      task.sourceTaskId ? t.id === task.sourceTaskId : t.text === task.text,
    );
    // A My Day copy can have an independently edited date or title. Preserve
    // that version instead of dropping its contents when the source differs.
    const matchesOriginal =
      original &&
      original.text === task.text &&
      original.dueDay === task.dueDay;
    if (matchesOriginal && task.missedDays?.length) {
      histories.set(
        original,
        [
          ...new Set([
            ...(histories.get(original) ?? original.missedDays ?? []),
            ...task.missedDays,
          ]),
        ].sort(),
      );
    }
    if (!matchesOriginal && !owned.some(t => t.id === task.id)) {
      owned.push({ ...task, sourceFolderId: null, sourceTaskId: undefined });
    }
  }
  const next = sources.map(f =>
    f.isDefaultMyDay && expired.length
      ? { ...f, tasks: f.tasks.filter(t => !expired.includes(t)) }
      : histories.size
      ? {
          ...f,
          tasks: f.tasks.map(task =>
            histories.has(task)
              ? { ...task, missedDays: histories.get(task) }
              : task,
          ),
        }
      : f,
  );
  // Daily imports and their unchanged source share an export history.
  const dailyOwner = (folder: Folder, task: TaskItem): TaskItem => {
    const source = next.find(f => f.id === task.sourceFolderId);
    const original = source?.tasks.find(t =>
      task.sourceTaskId ? t.id === task.sourceTaskId : t.text === task.text,
    );
    return folder.isDefaultMyDay &&
      task.taskType === 'daily' &&
      original &&
      (original.taskType ?? (source?.type === 'daily' ? 'daily' : 'normal')) ===
        'daily' &&
      original.text === task.text &&
      original.dueDay === task.dueDay
      ? original
      : task;
  };
  const dailyProcessed = new Map<TaskItem, Set<string>>();
  for (const folder of next) {
    for (const task of folder.tasks) {
      const owner = dailyOwner(folder, task);
      const processed = dailyProcessed.get(owner) ?? new Set<string>();
      for (const exported of task.overdueDays ?? []) {
        processed.add(exported);
      }
      for (const legacy of existing?.tasks ?? []) {
        if (
          legacy.sourceFolderId === folder.id &&
          legacy.sourceTaskId === task.id
        ) {
          for (const missed of legacy.missedDays ?? []) {
            processed.add(missed);
          }
        }
      }
      dailyProcessed.set(owner, processed);
    }
  }
  const copies: TaskItem[] = [];
  const recorded = next.map(folder => ({
    ...folder,
    tasks: folder.tasks.map(task => {
      if (folder.isDefaultMyDay && task.taskType !== 'daily') {
        return task;
      }
      const daily =
        (task.taskType ?? (folder.type === 'daily' ? 'daily' : 'normal')) ===
        'daily';
      const days = daily
        ? task.missedDays ?? []
        : isOverdue(task, day)
        ? [task.dueDay ?? task.missedDays?.[0] ?? day]
        : [];
      const legacy = existing?.tasks.find(
        t => t.sourceFolderId === folder.id && t.sourceTaskId === task.id,
      );
      const processed = daily
        ? dailyProcessed.get(dailyOwner(folder, task))!
        : new Set([
            ...(task.overdueDays ?? []),
            ...(legacy
              ? daily
                ? legacy.missedDays ?? []
                : [legacy.dueDay ?? legacy.missedDays?.[0] ?? day]
              : []),
          ]);
      for (const missedDay of days) {
        if (processed.has(missedDay)) {
          continue;
        }
        copies.push({
          ...task,
          id: `overdue:${folder.id}:${task.id}:${missedDay}`,
          taskType: 'normal',
          sourceFolderId: null,
          sourceTaskId: undefined,
          dailyDate: undefined,
          overdueDays: undefined,
          missedDays: daily ? [missedDay] : task.missedDays,
          dueDay: daily ? missedDay : task.dueDay,
          isDone: daily ? false : task.isDone,
          createdAt: Date.now(),
        });
        processed.add(missedDay);
      }
      return processed.size === (task.overdueDays?.length ?? 0)
        ? task
        : { ...task, overdueDays: [...processed] };
    }),
  }));
  if (!existing && !owned.length && !copies.length) {
    return folders;
  }
  const overdue: Folder = {
    id: OVERDUE_ID,
    listOrder: existing?.listOrder,
    manualTaskOrder: existing?.manualTaskOrder,
    isHidden: existing?.isHidden,
    showWhenEmpty: existing?.showWhenEmpty,
    name: 'Task quá hạn',
    color: '#FADBD8',
    priority: 9998,
    isDefaultMyDay: false,
    autoResetDaily: false,
    tasks: [...owned, ...copies],
  };
  const result = [...recorded, overdue];
  return JSON.stringify(result) === JSON.stringify(folders) ? folders : result;
}

// Overdue entries are independent tasks; changes never propagate to sources.
export function updateFolderTasks(
  folders: Folder[],
  folderId: string,
  update: (tasks: TaskItem[]) => TaskItem[],
): Folder[] {
  return folders.map(folder =>
    folder.id === folderId
      ? { ...folder, tasks: update(folder.tasks) }
      : folder,
  );
}
