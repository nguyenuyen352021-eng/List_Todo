import { addPlannedToMyDay, ensureSystemFolders, PLANNED_ID } from '../planned';
import {
  dailyReset,
  defaultFolder,
  loadData,
  DATA_KEY,
  DATE_KEY,
} from '../storageService';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Folder, TaskItem } from '../../types/task';

jest.mock('@react-native-async-storage/async-storage', () => ({
  getMany: jest.fn(),
}));
const day = '2026-12-03';
const task = (id: string, plannedDay = day): TaskItem => ({
  id,
  text: id,
  plannedDay,
  isDone: false,
  order: 0,
  createdAt: new Date(2026, 11, 2, 12).getTime(),
});
const folders = (tasks: TaskItem[]): Folder[] =>
  ensureSystemFolders([
    { ...defaultFolder(), id: PLANNED_ID, isDefaultMyDay: false, tasks },
  ]);
const myDay = (data: Folder[]) => data.find(f => f.isDefaultMyDay)!;

test('old saved data gains all three fixed folders without losing tasks or ordering', async () => {
  const saved = { ...defaultFolder(), tasks: [task('existing')], listOrder: 4 };
  jest
    .mocked(AsyncStorage.getMany)
    .mockResolvedValue({
      [DATA_KEY]: JSON.stringify([saved]),
      [DATE_KEY]: JSON.stringify({ today: day, yesterday: day }),
    });
  const result = await loadData();
  expect(result.folders.map(f => f.id).sort()).toEqual([
    'my-day',
    'overdue',
    'planned',
  ]);
  expect(myDay(result.folders).tasks[0].id).toBe('existing');
  expect(myDay(result.folders).listOrder).toBe(4);
  expect(ensureSystemFolders(result.folders)).toHaveLength(3);
});

test('imports only unfinished tasks scheduled today, retaining originals and execution date', () => {
  const data = folders([
    task('today'),
    task('yesterday', '2026-12-02'),
    task('tomorrow', '2026-12-04'),
    { ...task('done'), isDone: true },
  ]);
  const updated = addPlannedToMyDay(data, day);
  expect(myDay(updated).tasks).toHaveLength(1);
  expect(myDay(updated).tasks[0]).toMatchObject({
    text: 'today',
    plannedDay: day,
    sourceFolderId: PLANNED_ID,
    sourceTaskId: 'today',
  });
  expect(updated.find(f => f.id === PLANNED_ID)?.tasks).toHaveLength(4);
  expect(addPlannedToMyDay(updated, day)).toBe(updated);
});

test('reopening and deleting a My Day copy do not cause duplicate imports', () => {
  const updated = addPlannedToMyDay(folders([task('today')]), day);
  const reopened: Folder[] = JSON.parse(JSON.stringify(updated));
  expect(myDay(addPlannedToMyDay(reopened, day)).tasks).toHaveLength(1);
  const removed = reopened.map(f =>
    f.isDefaultMyDay ? { ...f, tasks: [] } : f,
  );
  expect(myDay(addPlannedToMyDay(removed, day)).tasks).toEqual([]);
});

test('new day archives yesterday unfinished task before adding today planned tasks', () => {
  const data = folders([task('today')]);
  myDay(data).tasks = [
    { ...task('unfinished', '2026-12-02'), plannedDay: undefined },
  ];
  const result = dailyReset(
    data,
    { today: '2026-12-02', yesterday: '2026-12-01' },
    day,
  );
  expect(myDay(result.folders).tasks.map(t => t.text)).toEqual(['today']);
  expect(result.folders.find(f => f.id === 'overdue')?.tasks[0]).toMatchObject({
    text: 'unfinished',
    missedDays: ['2026-12-02'],
  });
});

test('today tasks are imported on first initialization and skipped calendar days are not imported', () => {
  const result = dailyReset(
    folders([task('today'), task('old', '2026-12-02')]),
    null,
    day,
  );
  expect(myDay(result.folders).tasks.map(t => t.text)).toEqual(['today']);
});

test('rescheduling removes the old My Day copy and imports it on its new execution day', () => {
  let data = addPlannedToMyDay(folders([task('today')]), day);
  data = data.map(f =>
    f.id === PLANNED_ID
      ? {
          ...f,
          tasks: f.tasks.map(t => ({
            ...t,
            plannedDay: '2026-12-04',
            plannedAddedDay: undefined,
          })),
        }
      : f,
  );
  data = addPlannedToMyDay(data, day);
  expect(myDay(data).tasks).toEqual([]);
  expect(myDay(addPlannedToMyDay(data, '2026-12-04')).tasks).toHaveLength(1);
});
