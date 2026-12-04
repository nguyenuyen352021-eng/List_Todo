import React from 'react';
import { act, create } from 'react-test-renderer';
import { TaskProvider, useTasks } from '../../context/TaskContext';
import { Folder, TaskItem } from '../../types/task';
import { loadData, sortedTasks } from '../storageService';
import { isOverdueForOrdering } from '../overdue';
import { dragPlacement } from '../dragPlacement';

jest.mock('@react-native-async-storage/async-storage', () => ({}));
jest.mock('../storageService', () => ({
  ...jest.requireActual('../storageService'),
  localDay: () => '2026-12-04',
  loadData: jest.fn(),
  saveData: jest.fn().mockResolvedValue(undefined),
}));

const day = '2026-12-04';
test.each([undefined, 'daily'] as const)(
  'daily tasks with different missed histories preview and retain their new order (type %s)',
  async taskType => {
    const task = (id: string, order: number): TaskItem => ({
      id,
      text: id,
      order,
      taskType,
      isDone: false,
      createdAt: new Date(2026, 11, 4, 12).getTime(),
      dailyDate: day,
    });
    const a = { ...task('a', 0), missedDays: ['2026-12-03'] };
    const b = task('b', 1);
    const folder: Folder = {
      id: 'daily',
      name: 'Daily',
      type: 'daily',
      color: '#fff',
      priority: 0,
      isDefaultMyDay: false,
      autoResetDaily: false,
      tasks: [a, b],
    };
    const eligible = sortedTasks(folder.tasks, undefined, folder.type).filter(
      t =>
        isOverdueForOrdering(t, day, folder.type) ===
        isOverdueForOrdering(b, day, folder.type),
    );
    expect(
      dragPlacement(
        eligible.map(t => t.id),
        'b',
        -100,
        new Map([
          ['a', { y: 0, height: 80 }],
          ['b', { y: 88, height: 80 }],
        ]),
      )?.targetId,
    ).toBe('a');
    jest.mocked(loadData).mockResolvedValue({
      folders: [folder],
      tracker: { today: day, yesterday: '2026-12-03' },
    });
    let state: ReturnType<typeof useTasks>;
    function Consumer() {
      state = useTasks();
      return null;
    }
    let tree: ReturnType<typeof create>;
    await act(async () => {
      tree = create(
        <TaskProvider>
          <Consumer />
        </TaskProvider>,
      );
    });
    act(() => state!.move('daily', 'b', -1));
    const updated = state!.folders.find(f => f.id === 'daily')!;
    expect(
      sortedTasks(updated.tasks, undefined, updated.type).map(t => t.id),
    ).toEqual(['b', 'a']);
    act(() => tree!.unmount());
  },
);

test('numbered positions insert new tasks and move edited tasks at their visible index', async () => {
  const task = (id: string, order: number, isDone = false): TaskItem => ({
    id,
    text: id,
    order,
    isDone,
    taskType: 'normal',
    createdAt: Date.now(),
  });
  const folder: Folder = {
    id: 'normal',
    name: 'Normal',
    color: '#fff',
    priority: 0,
    isDefaultMyDay: false,
    autoResetDaily: false,
    tasks: [task('a', 10), task('b', 20), task('done', 30, true)],
  };
  jest
    .mocked(loadData)
    .mockResolvedValue({
      folders: [folder],
      tracker: { today: day, yesterday: day },
    });
  let state: ReturnType<typeof useTasks>;
  function Consumer() {
    state = useTasks();
    return null;
  }
  let tree: ReturnType<typeof create>;
  await act(async () => {
    tree = create(
      <TaskProvider>
        <Consumer />
      </TaskProvider>,
    );
  });
  const texts = () => {
    const f = state!.folders.find(x => x.id === 'normal')!;
    return sortedTasks(f.tasks, undefined, f.type, f.manualTaskOrder).map(
      t => t.text,
    );
  };
  act(() =>
    state!.addTask('normal', 'new', null, undefined, undefined, 'normal', 2),
  );
  expect(texts()).toEqual(['a', 'new', 'b', 'done']);
  act(() =>
    state!.editTask(
      'normal',
      'done',
      'done',
      undefined,
      undefined,
      'normal',
      1,
    ),
  );
  expect(texts()).toEqual(['done', 'a', 'new', 'b']);
  act(() =>
    state!.editTask('normal', 'a', 'renamed', undefined, undefined, 'normal'),
  );
  expect(texts()).toEqual(['done', 'renamed', 'new', 'b']);
  act(() =>
    state!.editTask(
      'normal',
      'a',
      'renamed',
      undefined,
      undefined,
      'normal',
      99,
    ),
  );
  expect(texts()).toEqual(['done', 'new', 'b', 'renamed']);
  act(() => tree!.unmount());
});
