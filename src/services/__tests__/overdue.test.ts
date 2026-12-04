import { Folder, TaskItem } from '../../types/task';
import { resetDailyTasks } from '../dailyTasks';
import { reconcileOverdue, updateFolderTasks } from '../overdue';

const day = '2026-12-04';
function importedDaily(): Folder[] {
  const task: TaskItem = {
    id: 'original',
    text: 'Exercise',
    taskType: 'daily',
    isDone: false,
    order: 0,
    createdAt: new Date(2026, 11, 3, 12).getTime(),
    dailyDate: '2026-12-03',
  };
  const source: Folder = {
    id: 'source',
    name: 'Source',
    color: '#fff',
    priority: 0,
    isDefaultMyDay: false,
    autoResetDaily: false,
    tasks: [task],
  };
  return [
    {
      ...source,
      id: 'my-day',
      isDefaultMyDay: true,
      tasks: [
        {
          ...task,
          id: 'copy',
          sourceFolderId: source.id,
          sourceTaskId: task.id,
        },
      ],
    },
    source,
  ];
}

test.each([false, true])(
  'daily imports export once per missed day regardless of folder order (%s)',
  reverse => {
    const input = importedDaily();
    if (reverse) {
      input.reverse();
    }
    let folders = reconcileOverdue(resetDailyTasks(input, day), day);
    expect(folders.find(f => f.id === 'overdue')!.tasks).toHaveLength(1);
    expect(reconcileOverdue(folders, day)).toEqual(folders);
    folders = updateFolderTasks(folders, 'overdue', () => []);
    expect(
      reconcileOverdue(folders, day).find(f => f.id === 'overdue')!.tasks,
    ).toEqual([]);
    folders = reconcileOverdue(
      resetDailyTasks(folders, '2026-12-05'),
      '2026-12-05',
    );
    expect(
      folders.find(f => f.id === 'overdue')!.tasks.map(t => t.dueDay),
    ).toEqual(['2026-12-04']);
  },
);

test('independently edited daily import keeps its own overdue entry', () => {
  const input = importedDaily();
  input[0].tasks[0].text = 'Different exercise';
  const folders = reconcileOverdue(resetDailyTasks(input, day), day);
  expect(folders.find(f => f.id === 'overdue')!.tasks).toHaveLength(2);
});
