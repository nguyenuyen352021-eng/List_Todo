import { Folder } from '../../types/task';
import { isFolderVisible, updateFoldersSelection } from '../folderVisibility';
import { reconcileOverdue } from '../overdue';
import { sortedFolders } from '../folderOrder';
const folder = (id: string): Folder => ({
  id,
  name: id,
  color: '#fff',
  priority: 0,
  isDefaultMyDay: id === 'my-day',
  autoResetDaily: false,
  tasks: [],
});
test('empty overdue automatically hides and reappears when it receives tasks', () => {
  const overdue = folder('overdue');
  expect(isFolderVisible(overdue)).toBe(false);
  const source = folder('source');
  source.tasks = [
    {
      id: 'task',
      text: 'Task',
      order: 0,
      createdAt: 0,
      isDone: false,
      dueDay: '2026-12-01',
    },
  ];
  const populated = reconcileOverdue([source, overdue], '2026-12-02').find(
    f => f.id === 'overdue',
  )!;
  expect(isFolderVisible(populated)).toBe(true);
  expect(
    isFolderVisible(
      reconcileOverdue([folder('source'), populated], '2026-12-02').find(
        f => f.id === 'overdue',
      )!,
    ),
  ).toBe(false);
});
test('bulk hiding persists without deleting data or changing order and can be reversed', () => {
  const folders = [folder('a'), folder('b'), folder('c')].map(
    (f, listOrder) => ({ ...f, listOrder }),
  );
  const hidden: Folder[] = JSON.parse(
    JSON.stringify(updateFoldersSelection(folders, ['a', 'c'], 'hide')),
  );
  expect(hidden.filter(isFolderVisible).map(f => f.id)).toEqual(['b']);
  expect(hidden).toHaveLength(3);
  const restored = updateFoldersSelection(hidden, ['a', 'c'], 'show');
  expect(
    sortedFolders(restored.filter(isFolderVisible)).map(f => f.id),
  ).toEqual(['a', 'b', 'c']);
});
test('bulk deletion removes selected user folders and protects system folders', () => {
  const folders = [
    folder('my-day'),
    folder('overdue'),
    folder('a'),
    folder('b'),
  ];
  expect(
    updateFoldersSelection(folders, ['my-day', 'overdue', 'a'], 'delete').map(
      f => f.id,
    ),
  ).toEqual(['my-day', 'overdue', 'b']);
});
test('manual overdue hiding survives reconciliation even when tasks exist', () => {
  const source = folder('source');
  source.tasks = [
    {
      id: 'task',
      text: 'Task',
      order: 0,
      createdAt: 0,
      isDone: false,
      dueDay: '2026-12-01',
    },
  ];
  const folders = reconcileOverdue([source], '2026-12-02');
  const hidden = updateFoldersSelection(folders, ['overdue'], 'hide');
  const updated = reconcileOverdue(hidden, '2026-12-03');
  expect(isFolderVisible(updated.find(f => f.id === 'overdue')!)).toBe(false);
  expect(
    isFolderVisible(
      updateFoldersSelection(updated, ['overdue'], 'show').find(
        f => f.id === 'overdue',
      )!,
    ),
  ).toBe(true);
});

test('manually showing empty overdue overrides automatic hiding and persists', () => {
  const folders = [folder('overdue')];
  expect(isFolderVisible(folders[0])).toBe(false);
  const shown: Folder[] = JSON.parse(
    JSON.stringify(updateFoldersSelection(folders, ['overdue'], 'show')),
  );
  expect(isFolderVisible(shown[0])).toBe(true);
  const refreshed = reconcileOverdue(shown, '2026-12-03');
  expect(isFolderVisible(refreshed.find(f => f.id === 'overdue')!)).toBe(true);
  const hidden = updateFoldersSelection(refreshed, ['overdue'], 'hide');
  expect(isFolderVisible(hidden.find(f => f.id === 'overdue')!)).toBe(false);
  expect(
    isFolderVisible(
      updateFoldersSelection(hidden, ['overdue'], 'show').find(
        f => f.id === 'overdue',
      )!,
    ),
  ).toBe(true);
});
