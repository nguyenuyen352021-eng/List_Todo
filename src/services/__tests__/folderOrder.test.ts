import { Folder } from '../../types/task';
import { sortedFolders, reorderFolders } from '../folderOrder';
import { dragPlacement } from '../dragPlacement';
import { reconcileOverdue } from '../overdue';
const folder = (id: string, priority = 0): Folder => ({
  id,
  name: id,
  priority,
  color: '#fff',
  isDefaultMyDay: id === 'my-day',
  autoResetDaily: false,
  tasks: [],
});
test('existing ordering is retained until user drags, then custom order survives serialization', () => {
  const folders = [folder('low'), folder('high', 10), folder('my-day', 9999)];
  expect(sortedFolders(folders).map(f => f.id)).toEqual([
    'my-day',
    'high',
    'low',
  ]);
  const moved = reorderFolders(folders, 'low', 'my-day');
  expect(
    sortedFolders(JSON.parse(JSON.stringify(moved))).map(f => f.id),
  ).toEqual(['low', 'my-day', 'high']);
  expect(moved.map(f => f.priority)).toEqual(folders.map(f => f.priority));
  expect(reorderFolders(moved, 'missing', 'low')).toBe(moved);
  expect(sortedFolders([...moved, folder('new', 100)]).at(-1)?.id).toBe('new');
});
test('overdue refresh preserves its manually selected position', () => {
  const source = folder('source');
  source.tasks = [
    {
      id: 'task',
      text: 'Task',
      isDone: false,
      createdAt: 0,
      order: 0,
      dueDay: '2026-12-01',
    },
  ];
  const folders = reconcileOverdue([source, folder('my-day')], '2026-12-02');
  const moved = reorderFolders(folders, 'overdue', 'my-day');
  expect(sortedFolders(reconcileOverdue(moved, '2026-12-03'))[0].id).toBe(
    'overdue',
  );
});
test('drop outline and displaced cards match final position with varying card heights', () => {
  const layouts = new Map([
    ['a', { y: 0, height: 88 }],
    ['b', { y: 96, height: 120 }],
    ['c', { y: 224, height: 88 }],
  ]);
  const down = dragPlacement(['a', 'b', 'c'], 'a', 300, layouts)!;
  expect(down.targetId).toBe('c');
  expect(down.top).toBe(224);
  expect(down.shifts.get('b')).toBe(-96);
  const up = dragPlacement(['a', 'b', 'c'], 'c', -300, layouts)!;
  expect(up.targetId).toBe('a');
  expect(up.top).toBe(0);
  expect(up.shifts.get('b')).toBe(96);
  expect(dragPlacement(['a', 'b', 'c'], 'a', 0, layouts)?.shifts.size).toBe(0);
});
