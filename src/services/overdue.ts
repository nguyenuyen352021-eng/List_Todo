import { Folder, TaskItem } from '../types/task';

export const OVERDUE_ID = 'overdue';
export const isOverdue = (task: TaskItem, day: string) =>
  !!task.missedDays?.length ||
  (!!task.dueDay &&
    /^\d{4}-\d{2}-\d{2}$/.test(task.dueDay) &&
    task.dueDay < day);

// The overdue list owns tasks moved from My Day and mirrors tasks in other lists.
export function reconcileOverdue(folders: Folder[], day: string): Folder[] {
  const existing = folders.find(f => f.id === OVERDUE_ID);
  const owned = (existing?.tasks ?? []).filter(t => !t.sourceFolderId);
  const sources = folders.filter(f => f.id !== OVERDUE_ID);
  const myDay = sources.find(f => f.isDefaultMyDay);
  const expired = (myDay?.tasks ?? []).filter(t => isOverdue(t, day));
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
      ? { ...f, tasks: f.tasks.filter(t => !isOverdue(t, day)) }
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
  const mirrors = next
    .filter(f => !f.isDefaultMyDay)
    .flatMap(f =>
      f.tasks
        .filter(t =>
          f.type === 'daily' ? !!t.missedDays?.length : isOverdue(t, day),
        )
        .map(t => ({
          ...t,
          id: `overdue:${f.id}:${t.id}`,
          sourceFolderId: f.id,
          sourceTaskId: t.id,
        })),
    );
  if (!existing && !owned.length && !mirrors.length) {
    return folders;
  }
  const overdue: Folder = {
    id: OVERDUE_ID,
    listOrder: existing?.listOrder,
    isHidden: existing?.isHidden,
    showWhenEmpty: existing?.showWhenEmpty,
    name: 'Task quá hạn',
    color: '#FADBD8',
    priority: 9998,
    isDefaultMyDay: false,
    autoResetDaily: false,
    tasks: [...owned, ...mirrors],
  };
  const result = [...next, overdue];
  return JSON.stringify(result) === JSON.stringify(folders) ? folders : result;
}

// Edits and deletions of mirrored entries apply to the source task itself.
export function updateFolderTasks(
  folders: Folder[],
  folderId: string,
  update: (tasks: TaskItem[]) => TaskItem[],
): Folder[] {
  if (folderId !== OVERDUE_ID) {
    return folders.map(f =>
      f.id === folderId ? { ...f, tasks: update(f.tasks) } : f,
    );
  }
  const previous = folders.find(f => f.id === folderId)?.tasks ?? [];
  const updated = update(previous);
  return folders.map(f => {
    if (f.id === OVERDUE_ID) {
      return { ...f, tasks: updated.filter(t => !t.sourceFolderId) };
    }
    const links = previous.filter(
      t => t.sourceFolderId === f.id && t.sourceTaskId,
    );
    return {
      ...f,
      tasks: f.tasks.flatMap(task => {
        const link = links.find(t => t.sourceTaskId === task.id);
        if (!link) {
          return [task];
        }
        const edited = updated.find(t => t.id === link.id);
        return edited
          ? [
              {
                ...task,
                text: edited.text,
                dueDay: edited.dueDay,
                isDone: edited.isDone,
                order: edited.order,
              },
            ]
          : [];
      }),
    };
  });
}
