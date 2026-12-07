import { Folder } from '../../types/task';
import {
  moveTrackingTask,
  transferTrackingTask,
  copyTrackingTask,
  periodSchedule,
  readDate,
  resetTracking,
  trackingDays,
  trackingColumns,
  deleteTrackingColumn,
} from '../tracking';
const folder = (
  mode: 'week' | 'month' | 'range',
  startDate: string,
  endDate: string,
): Folder => ({
  id: 'tracking',
  name: 'Tracking',
  color: '#fff',
  priority: 0,
  isDefaultMyDay: false,
  autoResetDaily: false,
  type: 'tracking',
  schedule: { mode, startDate, endDate },
  tasks: [
    {
      id: 'task',
      text: 'Task',
      isDone: true,
      trackingDay: 0,
      order: 0,
      createdAt: 0,
    },
  ],
});
test('weeks start on Monday, including when opened Sunday', () => {
  expect(periodSchedule('week', false, readDate('2026-12-06'))).toEqual({
    mode: 'week',
    startDate: '2026-11-30',
    endDate: '2026-12-06',
  });
  expect(periodSchedule('week', true, readDate('2026-12-06')).startDate).toBe(
    '2026-12-07',
  );
});
test('next month crosses year and leap February has 29 days', () => {
  expect(periodSchedule('month', true, readDate('2026-12-02')).startDate).toBe(
    '2027-01-01',
  );
  expect(
    trackingDays(periodSchedule('month', false, readDate('2028-02-10'))),
  ).toHaveLength(29);
});
test('opening after several weeks resets once and preserves task column', () => {
  const original = folder('week', '2026-11-30', '2026-12-06');
  const updated = resetTracking([original], '2026-12-23');
  expect(updated[0].schedule?.startDate).toBe('2026-12-21');
  expect(updated[0].tasks[0]).toMatchObject({ isDone: false, trackingDay: 0 });
  expect(resetTracking(updated, '2026-12-24')).toBe(updated);
});
test('future periods and fixed ranges never reset before or after their dates', () => {
  for (const original of [
    folder('week', '2026-12-07', '2026-12-13'),
    folder('range', '2026-11-01', '2026-11-30'),
  ]) {
    expect(resetTracking([original], '2026-12-02')[0]).toBe(original);
  }
});
test('monthly reset retains day 31 for later months', () => {
  const original = folder('month', '2027-01-01', '2027-01-31');
  original.tasks[0].trackingDay = 30;
  const updated = resetTracking([original], '2027-02-01')[0];
  expect(trackingDays(updated.schedule!)).toHaveLength(28);
  expect(updated.tasks[0]).toMatchObject({ trackingDay: 30, isDone: false });
});

test('reordering stays inside the column and includes completed tasks', () => {
  const tasks = [
    { ...folder('week', '', '').tasks[0], id: 'first', order: 4 },
    {
      ...folder('week', '', '').tasks[0],
      id: 'other-column',
      trackingDay: 1,
      order: 5,
    },
    {
      ...folder('week', '', '').tasks[0],
      id: 'second',
      order: 6,
      isDone: false,
    },
  ];
  const moved = moveTrackingTask(tasks, 'second', -1);
  expect(
    moved
      .filter(task => task.trackingDay === 0)
      .sort((a, b) => a.order - b.order)
      .map(task => task.id),
  ).toEqual(['second', 'first']);
  expect(moved[1]).toBe(tasks[1]);
  expect(moved.find(task => task.id === 'first')?.isDone).toBe(true);
  expect(moveTrackingTask(moved, 'second', -1)).toBe(moved);
  const restored = moveTrackingTask(moved, 'second', 1);
  expect(
    restored
      .filter(task => task.trackingDay === 0)
      .sort((a, b) => a.order - b.order)
      .map(task => task.id),
  ).toEqual(['first', 'second']);
  expect(moveTrackingTask(restored, 'second', 1)).toBe(restored);
});

test('transfers the original task into an ordered destination and preserves its data', () => {
  const original = folder('week', '', '').tasks[0];
  const tasks = [
    original,
    { ...original, id: 'first', trackingDay: 1, order: 5 },
    { ...original, id: 'second', trackingDay: 1, order: 9 },
  ];
  const moved = transferTrackingTask(tasks, original.id, 1, 1);
  expect(
    moved
      .filter(task => task.trackingDay === 1)
      .sort((a, b) => a.order - b.order)
      .map(task => task.id),
  ).toEqual(['first', 'task', 'second']);
  expect(moved.find(task => task.id === 'task')).toEqual({
    ...original,
    trackingDay: 1,
    order: 1,
  });
  expect(moved).toHaveLength(tasks.length);
  expect(tasks[0]).toBe(original);
  const empty = transferTrackingTask(moved, 'task', 2);
  expect(empty.find(task => task.id === 'task')).toMatchObject({
    trackingDay: 2,
    order: 0,
  });
  expect(transferTrackingTask(tasks, 'missing', 2)).toBe(tasks);
  expect(transferTrackingTask(tasks, 'task', -1)).toBe(tasks);
});

test('copies once per other column with independent IDs, preserving original data and column order', () => {
  const original = {
    ...folder('week', '', '').tasks[0],
    taskType: 'daily' as const,
    dueDay: '2026-12-10',
  };
  const existing = { ...original, id: 'existing', trackingDay: 1, order: 8 };
  const tasks = [original, existing];
  let sequence = 0;
  const copied = copyTrackingTask(
    tasks,
    original.id,
    [0, 1, 1, 2, -1, 1.5],
    () => `copy-${++sequence}`,
    100,
  );
  expect(copied).toHaveLength(4);
  expect(copied[0]).toBe(original);
  expect(copied[1]).toBe(existing);
  expect(copied[2]).toMatchObject({
    id: 'copy-1',
    trackingDay: 1,
    order: 9,
    text: original.text,
    isDone: true,
    taskType: 'daily',
    dueDay: original.dueDay,
    createdAt: 100,
  });
  expect(copied[3]).toMatchObject({ id: 'copy-2', trackingDay: 2, order: 0 });
  expect(copyTrackingTask(tasks, 'missing', [1], () => 'unused', 100)).toBe(
    tasks,
  );
  expect(copyTrackingTask(tasks, original.id, [], () => 'unused', 100)).toBe(
    tasks,
  );
});

test('deleting a column removes its tasks and preserves the original indices of other days', () => {
  const original = folder('week', '2026-12-07', '2026-12-13');
  original.tasks.push({ ...original.tasks[0], id: 'other', trackingDay: 2 });
  const deleted = deleteTrackingColumn(original, 0);
  expect(deleted.tasks).toEqual([original.tasks[1]]);
  expect(deleted.schedule?.deletedDays).toEqual([0]);
  expect(trackingColumns(deleted.schedule!)[0]).toEqual({
    day: '2026-12-08',
    index: 1,
  });
  expect(deleted.tasks[0].trackingDay).toBe(2);
  expect(deleteTrackingColumn(deleted, 0)).toBe(deleted);
  expect(deleteTrackingColumn(deleted, -1)).toBe(deleted);
  const restored = JSON.parse(JSON.stringify(deleted));
  expect(trackingColumns(restored.schedule)).toHaveLength(6);
  const nextWeek = resetTracking([restored], '2026-12-14')[0];
  expect(nextWeek.schedule?.deletedDays).toEqual([0]);
  expect(trackingColumns(nextWeek.schedule!)[0]).toEqual({
    day: '2026-12-15',
    index: 1,
  });
});

test('all columns can be deleted, including empty columns in a fixed range', () => {
  let current = folder('range', '2026-12-07', '2026-12-08');
  current = deleteTrackingColumn(current, 0);
  current = deleteTrackingColumn(current, 1);
  expect(current.tasks).toEqual([]);
  expect(trackingColumns(current.schedule!)).toEqual([]);
  expect(resetTracking([current], '2026-12-20')[0]).toBe(current);
});
