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
  expect(updated.folders[0].tasks.map(t => t.id)).toEqual([
    'unfinished',
    'daily-copy',
  ]);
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
  expect(updated.folders[0].tasks.map(t => t.id)).toEqual([
    'unfinished',
    'daily-copy',
  ]);
  const repeated = dailyReset(updated.folders, updated.tracker, '2026-12-10');
  expect(repeated.folders).toBe(updated.folders);
});
