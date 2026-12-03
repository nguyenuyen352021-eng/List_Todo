import { Folder } from '../../types/task';
import { resetDailyTasks, updateFolderSettings } from '../dailyTasks';
import { reconcileOverdue, updateFolderTasks } from '../overdue';
import { dailyReset } from '../storageService';

jest.mock('@react-native-async-storage/async-storage', () => ({}));
const daily = (isDone = false): Folder => ({
  id: 'daily',
  name: 'Daily',
  type: 'daily',
  color: '#fff',
  priority: 0,
  isDefaultMyDay: false,
  autoResetDaily: true,
  tasks: [
    {
      id: 'task',
      text: 'Exercise',
      order: 0,
      createdAt: new Date(2026, 11, 2, 12).getTime(),
      dailyDate: '2026-12-02',
      isDone,
    },
  ],
});
test('unfinished yesterday is recorded and today starts unchecked', () => {
  const updated = resetDailyTasks([daily()], '2026-12-03');
  expect(updated[0].tasks[0]).toMatchObject({
    isDone: false,
    dailyDate: '2026-12-03',
    missedDays: ['2026-12-02'],
  });
  expect(resetDailyTasks(updated, '2026-12-03')).toBe(updated);
});
test('completed day is not missed but following unopened days are', () => {
  const updated = resetDailyTasks([daily(true)], '2026-12-05');
  expect(updated[0].tasks[0].missedDays).toEqual(['2026-12-03', '2026-12-04']);
  expect(updated[0].tasks[0].isDone).toBe(false);
});
test('creation day is not overdue and migration does not count earlier days', () => {
  const original = daily();
  delete original.tasks[0].dailyDate;
  const updated = resetDailyTasks([original], '2026-12-02');
  expect(updated[0].tasks[0].missedDays).toEqual([]);
  expect(
    reconcileOverdue(updated, '2026-12-02').find(f => f.id === 'overdue'),
  ).toBeUndefined();
});
test('each missed day creates an independent copy and deletion does not recreate it', () => {
  let folders = reconcileOverdue(
    resetDailyTasks([daily()], '2026-12-04'),
    '2026-12-04',
  );
  const copies = folders.find(f => f.id === 'overdue')!.tasks;
  expect(copies).toHaveLength(2);
  expect(copies.map(t => t.dueDay)).toEqual(['2026-12-02', '2026-12-03']);
  expect(new Set(copies.map(t => t.id)).size).toBe(2);
  folders = updateFolderTasks(folders, 'overdue', tasks =>
    tasks.map(t => ({ ...t, text: 'Edited', isDone: true })),
  );
  expect(folders[0].tasks[0]).toMatchObject({
    text: 'Exercise',
    isDone: false,
  });
  folders = updateFolderTasks(folders, 'overdue', () => []);
  folders = reconcileOverdue(folders, '2026-12-04');
  expect(folders[0].tasks).toHaveLength(1);
  expect(folders.find(f => f.id === 'overdue')!.tasks).toEqual([]);
  folders = reconcileOverdue(
    resetDailyTasks(folders, '2026-12-05'),
    '2026-12-05',
  );
  expect(
    folders.find(f => f.id === 'overdue')!.tasks.map(t => t.dueDay),
  ).toEqual(['2026-12-04']);
});
test('task type overrides folder type and daily tasks reset in normal folders', () => {
  const folder = daily(true);
  folder.type = 'default';
  folder.tasks[0].taskType = 'daily';
  expect(resetDailyTasks([folder], '2026-12-03')[0].tasks[0].isDone).toBe(
    false,
  );
  folder.type = 'daily';
  folder.tasks[0].taskType = 'normal';
  expect(resetDailyTasks([folder], '2026-12-03')[0].tasks[0].isDone).toBe(true);
});
test('normal folders and future dates remain unchanged', () => {
  const original = daily();
  expect(resetDailyTasks([original], '2026-12-01')[0]).toBe(original);
  original.type = 'default';
  expect(resetDailyTasks([original], '2026-12-05')[0]).toBe(original);
});

test('daily deadline is inclusive and later days are not recorded', () => {
  const original = daily();
  original.tasks[0].dueDay = '2026-12-03';
  const updated = resetDailyTasks([original], '2026-12-10');
  expect(updated[0].tasks[0].missedDays).toEqual(['2026-12-02', '2026-12-03']);
  expect(resetDailyTasks(updated, '2026-12-11')).toBe(updated);
});
test('completion on the final day is preserved without creating an overdue task', () => {
  const original = daily(true);
  original.tasks[0].dueDay = '2026-12-02';
  const updated = resetDailyTasks([original], '2026-12-04');
  expect(updated[0].tasks[0].isDone).toBe(true);
  expect(updated[0].tasks[0].missedDays).toEqual([]);
  expect(
    reconcileOverdue(updated, '2026-12-04').find(f => f.id === 'overdue'),
  ).toBeUndefined();
});
test('default converts to daily starting today without losing tasks or deadlines', () => {
  const original = daily(true);
  original.type = undefined;
  original.tasks[0].dueDay = '2026-12-10';
  const converted = updateFolderSettings(
    original,
    { ...original, type: 'daily' },
    '2026-12-05',
  );
  expect(converted.tasks[0]).toMatchObject({
    dailyDate: '2026-12-05',
    dueDay: '2026-12-10',
    isDone: true,
    missedDays: [],
  });
  expect(
    resetDailyTasks([converted], '2026-12-06')[0].tasks[0].missedDays,
  ).toEqual([]);
});
test('tracking type cannot be entered or exited and daily cannot revert to default', () => {
  const original = daily();
  expect(
    updateFolderSettings(
      original,
      { ...original, type: 'default' },
      '2026-12-05',
    ),
  ).toBe(original);
  original.type = 'default';
  expect(
    updateFolderSettings(
      original,
      { ...original, type: 'tracking' },
      '2026-12-05',
    ),
  ).toBe(original);
  original.type = 'tracking';
  expect(
    updateFolderSettings(
      original,
      { ...original, type: 'default' },
      '2026-12-05',
    ),
  ).toBe(original);
  expect(
    updateFolderSettings(
      original,
      { ...original, type: 'daily' },
      '2026-12-05',
    ),
  ).toBe(original);
});

test('daily folder unchecks completed tasks on each new day without the optional reset setting', () => {
  const original = daily(true);
  original.autoResetDaily = false;
  let result = dailyReset(
    [original],
    { today: '2026-12-02', yesterday: '2026-12-01' },
    '2026-12-03',
  );
  expect(result.folders.find(f => f.id === 'daily')?.tasks[0]).toMatchObject({
    isDone: false,
    dailyDate: '2026-12-03',
    missedDays: [],
  });
  const completed = result.folders.map(f => ({
    ...f,
    tasks: f.tasks.map(task => ({ ...task, isDone: true })),
  }));
  expect(
    dailyReset(completed, result.tracker, '2026-12-03').folders.find(
      f => f.id === 'daily',
    )?.tasks[0].isDone,
  ).toBe(true);
  result = dailyReset(completed, result.tracker, '2026-12-04');
  expect(result.folders.find(f => f.id === 'daily')?.tasks[0]).toMatchObject({
    isDone: false,
    dailyDate: '2026-12-04',
    missedDays: [],
  });
});
