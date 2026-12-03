import { dailyReset, defaultFolder } from '../storageService';
import { Folder, TaskItem } from '../../types/task';

jest.mock('@react-native-async-storage/async-storage', () => ({}));

const task = (
  id: string,
  isDone: boolean,
  sourceFolderId?: string,
): TaskItem => ({
  id,
  text: id,
  isDone,
  sourceFolderId,
  createdAt: new Date(2026, 11, 2, 12).getTime(),
  order: 0,
});
const tracker = { yesterday: '2026-12-01', today: '2026-12-02' };
const folders = (): Folder[] => [
  {
    ...defaultFolder(),
    tasks: [
      task('done', true),
      task('unfinished', false),
      task('imported', true, 'normal'),
      task('daily-copy', true, 'daily'),
      task('missing-source', true, 'deleted'),
    ],
  },
  {
    ...defaultFolder(),
    id: 'normal',
    isDefaultMyDay: false,
    autoResetDaily: false,
    tasks: [task('original', true)],
  },
  {
    ...defaultFolder(),
    id: 'daily',
    isDefaultMyDay: false,
    type: 'daily',
    tasks: [task('daily-original', true)],
  },
];

test('new day removes completed non-daily tasks only from My Day', () => {
  const updated = dailyReset(folders(), tracker, '2026-12-03');
  expect(updated.folders[0].tasks.map(t => t.id)).toEqual(['daily-copy']);
  expect(updated.folders[0].tasks.every(t => !t.isDone)).toBe(true);
  expect(updated.folders[1].tasks).toEqual([task('original', true)]);
  expect(updated.folders[2].tasks).toHaveLength(1);
  expect(updated.tracker.today).toBe('2026-12-03');
});

test('same day and missing tracker preserve completed tasks', () => {
  expect(
    dailyReset(folders(), tracker, tracker.today).folders[0].tasks,
  ).toHaveLength(5);
  expect(
    dailyReset(folders(), null, '2026-12-03').folders[0].tasks,
  ).toHaveLength(5);
});

test('skipping multiple days cleans up once and repeated reset preserves tasks', () => {
  const updated = dailyReset(folders(), tracker, '2026-12-10');
  expect(updated.folders[0].tasks.map(t => t.id)).toEqual(['daily-copy']);
  const repeated = dailyReset(updated.folders, updated.tracker, '2026-12-10');
  expect(repeated.folders).toBe(updated.folders);
});

test('unfinished My Day task records each elapsed day and moves to overdue', () => {
  const updated = dailyReset(folders(), tracker, '2026-12-05');
  const overdue = updated.folders.find(folder => folder.id === 'overdue')!;
  expect(overdue.tasks.find(t => t.id === 'unfinished')).toMatchObject({
    isDone: false,
    missedDays: ['2026-12-02', '2026-12-03', '2026-12-04'],
  });
  expect(overdue.tasks.some(t => t.id === 'done')).toBe(false);
});

test.each(['default', 'daily'] as const)(
  'unfinished imported %s task keeps its source and one overdue entry',
  type => {
    const original = task('original', false);
    const source: Folder = {
      ...defaultFolder(),
      id: 'source',
      isDefaultMyDay: false,
      type,
      tasks: [original],
    };
    const copy = {
      ...original,
      id: 'copy',
      sourceFolderId: source.id,
      sourceTaskId: original.id,
    };
    const updated = dailyReset(
      [{ ...defaultFolder(), tasks: [copy] }, source],
      tracker,
      '2026-12-03',
    );
    expect(updated.folders[0].tasks).toEqual([]);
    expect(
      updated.folders.find(f => f.id === 'source')?.tasks[0].missedDays,
    ).toEqual(['2026-12-02']);
    const overdue = updated.folders.find(f => f.id === 'overdue')!;
    expect(overdue.tasks).toHaveLength(1);
    expect(overdue.tasks[0]).toMatchObject({
      sourceFolderId: 'source',
      sourceTaskId: 'original',
      missedDays: ['2026-12-02'],
    });
    expect(
      dailyReset(updated.folders, updated.tracker, '2026-12-03').folders,
    ).toEqual(updated.folders);
  },
);
