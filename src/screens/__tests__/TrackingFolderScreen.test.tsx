import React from 'react';
import { Alert, TextInput } from 'react-native';
import { act, create } from 'react-test-renderer';
import { TrackingFolderScreen } from '../TrackingFolderScreen';
import { TaskFormModal } from '../../components/TaskFormModal';
import { DraggableTaskCard } from '../../components/DraggableTaskCard';
import { Button, IconButton, Sheet } from '../../components/ui';
import { Folder } from '../../types/task';

const mockActions = {
  transferTracking: jest.fn(),
  copyTracking: jest.fn(),
  deleteTrackingColumn: jest.fn(),
  addTask: jest.fn(),
  updateSelectedTasks: jest.fn(),
};
jest.mock('../../context/TaskContext', () => ({ useTasks: () => mockActions }));
jest.mock('@react-native-async-storage/async-storage', () => ({}));
jest.mock('../../components/DueDayPicker', () => ({
  DueDayPicker: () => null,
}));
jest.mock('../../components/ui', () => ({
  ...jest.requireActual('../../components/ui'),
  Sheet: ({
    children,
    footer,
  }: {
    children: React.ReactNode;
    footer: React.ReactNode;
  }) => (
    <>
      {children}
      {footer}
    </>
  ),
}));
const folder: Folder = {
  id: 'tracking',
  name: 'Theo dõi',
  color: 'red',
  priority: 1,
  isDefaultMyDay: false,
  autoResetDaily: false,
  type: 'tracking',
  schedule: { mode: 'week', startDate: '2026-12-07', endDate: '2026-12-13' },
  tasks: [0, 1].map(i => ({
    id: `task-${i}`,
    text: `Task ${i}`,
    trackingDay: i,
    order: 0,
    createdAt: 0,
    isDone: false,
  })),
};
afterEach(() => {
  jest.restoreAllMocks();
  jest.clearAllMocks();
});
test('creates a copy in each chosen day and requires at least one day', () => {
  let tree: ReturnType<typeof create>;
  act(() => {
    tree = create(<TrackingFolderScreen folder={folder} onBack={jest.fn()} />);
  });
  act(() =>
    tree!.root
      .findAllByType(IconButton)
      .find(x => x.props.label === 'Thêm công việc vào các ngày')!
      .props.onPress(),
  );
  act(() =>
    tree!.root
      .findAllByType(Button)
      .find(x => x.props.label === 'Bỏ chọn ngày')!
      .props.onPress(),
  );
  expect(tree!.root.findByType(TaskFormModal).props.saveDisabled).toBe(true);
  for (const day of ['2026-12-08', '2026-12-10']) {
    act(() =>
      tree!.root
        .findAll(x => !!x.props.onPress)
        .find(x => x.props.accessibilityLabel === `Thêm vào ngày ${day}`)!
        .props.onPress(),
    );
  }
  act(() =>
    tree!.root.findByType(TaskFormModal).props.onSave('Mới', null, 'normal', 2),
  );
  expect(mockActions.addTask.mock.calls).toEqual([
    ['tracking', 'Mới', null, 1, undefined, 'normal', 2],
    ['tracking', 'Mới', null, 3, undefined, 'normal', 2],
  ]);
  act(() => tree!.unmount());
});
test('leaves horizontal swipes to the table and confirms deleting selected tasks', () => {
  const alert = jest.spyOn(Alert, 'alert');
  let tree: ReturnType<typeof create>;
  act(() => {
    tree = create(<TrackingFolderScreen folder={folder} onBack={jest.fn()} />);
  });
  expect(
    tree!.root.findAllByType(DraggableTaskCard).every(x => !x.props.onDelete),
  ).toBe(true);
  const press = (label: string) =>
    act(() =>
      tree!.root
        .findAllByType(Button)
        .find(x => x.props.label === label)!
        .props.onPress(),
    );
  press('Chọn nhiều');
  expect(
    tree!.root.findAllByType(DraggableTaskCard).every(x => x.props.disabled),
  ).toBe(true);
  act(() =>
    tree!.root
      .findAll(x => !!x.props.onPress)
      .find(x => x.props.accessibilityLabel === 'Chọn: Task 1')!
      .props.onPress(),
  );
  press('Xóa đã chọn');
  expect(mockActions.updateSelectedTasks).not.toHaveBeenCalled();
  act(() => alert.mock.calls[0][2]!.find(x => x.text === 'Xóa')!.onPress!());
  expect(mockActions.updateSelectedTasks).toHaveBeenCalledWith(
    'tracking',
    ['task-1'],
    { type: 'delete' },
  );
  act(() => tree!.unmount());
});

test('previews a different column and transfers only on release', () => {
  let tree: ReturnType<typeof create>;
  act(() => {
    tree = create(<TrackingFolderScreen folder={folder} onBack={jest.fn()} />);
  });
  const card = () => tree!.root.findAllByType(DraggableTaskCard)[0];
  act(() => card().props.onMeasure(71, 88));
  act(() => card().props.onDraggingChange(true));
  act(() => card().props.onDragMove(0, 520, 200));
  const preview = tree!.root.findAll(
    x => x.props.accessibilityLabel === 'Vị trí thả công việc',
  )[0];
  expect(preview).toBeDefined();
  expect(mockActions.transferTracking).not.toHaveBeenCalled();
  act(() => card().props.onDrop(0, 520));
  expect(mockActions.transferTracking).toHaveBeenLastCalledWith(
    'tracking',
    'task-0',
    2,
    0,
  );
  act(() => card().props.onDraggingChange(false));
  expect(
    tree!.root.findAll(
      x => x.props.accessibilityLabel === 'Vị trí thả công việc',
    ),
  ).toHaveLength(0);
  act(() => tree!.unmount());
});

test('offers destination columns inside task details', () => {
  let tree: ReturnType<typeof create>;
  act(() => {
    tree = create(<TrackingFolderScreen folder={folder} onBack={jest.fn()} />);
  });
  act(() =>
    tree!.root
      .findAll(x => !!x.props.onPress)
      .find(x => x.props.accessibilityLabel === 'Sửa: Task 0')!
      .props.onPress(),
  );
  act(() =>
    tree!.root
      .findAllByType(Button)
      .find(x => x.props.label === 'Di chuyển đến cột')!
      .props.onPress(),
  );
  const moveSheet = () =>
    tree!.root
      .findAllByType(Sheet)
      .find(x => x.props.title === 'Di chuyển đến cột');
  expect(moveSheet()).toBeDefined();
  expect(
    moveSheet()!
      .findAllByType(Button)
      .filter(x => x.props.disabled),
  ).toHaveLength(1);
  act(() => moveSheet()!.props.onClose());
  expect(moveSheet()).toBeUndefined();
  expect(mockActions.transferTracking).not.toHaveBeenCalled();
  const textInput = () =>
    tree!.root
      .findAllByType(TextInput)
      .find(x => x.props.accessibilityLabel === 'Nội dung công việc')!;
  act(() => textInput().props.onChangeText('Nội dung đang sửa'));
  act(() =>
    tree!.root
      .findAllByType(Button)
      .find(x => x.props.label === 'Di chuyển đến cột')!
      .props.onPress(),
  );
  const destination = tree!.root
    .findAllByType(Button)
    .find(x => x.props.label.includes('08/12/2026'))!;
  expect(destination).toBeDefined();
  act(() => destination.props.onPress());
  expect(moveSheet()).toBeUndefined();
  expect(textInput().props.value).toBe('Nội dung đang sửa');
  expect(mockActions.transferTracking).toHaveBeenLastCalledWith(
    'tracking',
    'task-0',
    1,
  );
  act(() => tree!.unmount());
});

test('copies to multiple chosen columns only after Done, and clears selection on cancel', () => {
  let tree: ReturnType<typeof create>;
  act(() => {
    tree = create(<TrackingFolderScreen folder={folder} onBack={jest.fn()} />);
  });
  const press = (label: string) =>
    act(() =>
      tree!.root
        .findAllByType(Button)
        .find(x => x.props.label === label)!
        .props.onPress(),
    );
  const select = (day: string) =>
    act(() =>
      tree!.root
        .findAll(x => !!x.props.onPress)
        .find(x => x.props.accessibilityLabel === `Copy vào ngày ${day}`)!
        .props.onPress(),
    );
  act(() =>
    tree!.root
      .findAll(x => !!x.props.onPress)
      .find(x => x.props.accessibilityLabel === 'Sửa: Task 0')!
      .props.onPress(),
  );
  press('Copy qua cột khác');
  const copySheet = () =>
    tree!.root
      .findAllByType(Sheet)
      .find(x => x.props.title === 'Copy qua cột khác');
  expect(copySheet()).toBeDefined();

  expect(
    tree!.root.findAllByType(Button).find(x => x.props.label === 'Xong')!.props
      .disabled,
  ).toBe(true);
  expect(
    tree!.root.findAll(
      x => x.props.accessibilityLabel === 'Copy vào ngày 2026-12-07',
    ),
  ).toHaveLength(0);
  select('2026-12-08');
  select('2026-12-09');
  select('2026-12-09');
  select('2026-12-10');
  expect(mockActions.copyTracking).not.toHaveBeenCalled();
  press('Xong');
  expect(copySheet()).toBeUndefined();
  expect(mockActions.copyTracking).toHaveBeenCalledTimes(1);
  expect(mockActions.copyTracking).toHaveBeenCalledWith(
    'tracking',
    'task-0',
    [1, 3],
  );
  expect(mockActions.transferTracking).not.toHaveBeenCalled();
  expect(tree!.root.findByType(TaskFormModal)).toBeDefined();
  press('Copy qua cột khác');
  select('2026-12-08');
  press('Hủy copy');
  press('Copy qua cột khác');
  expect(
    tree!.root.findAllByType(Button).find(x => x.props.label === 'Xong')!.props
      .disabled,
  ).toBe(true);
  expect(mockActions.copyTracking).toHaveBeenCalledTimes(1);
  act(() => copySheet()!.props.onClose());
  expect(copySheet()).toBeUndefined();
  expect(tree!.root.findByType(TaskFormModal)).toBeDefined();
  expect(mockActions.copyTracking).toHaveBeenCalledTimes(1);
  act(() => tree!.unmount());
});

test('asks for confirmation before deleting a column and all its tasks', () => {
  const alert = jest.spyOn(Alert, 'alert');
  let tree: ReturnType<typeof create>;
  act(() => {
    tree = create(<TrackingFolderScreen folder={folder} onBack={jest.fn()} />);
  });
  act(() =>
    tree!.root
      .findAllByType(IconButton)
      .find(x => x.props.label === 'Xóa cột ngày 2026-12-08')!
      .props.onPress(),
  );
  expect(mockActions.deleteTrackingColumn).not.toHaveBeenCalled();
  expect(alert.mock.calls[0][1]).toContain('1 công việc');
  expect(alert.mock.calls[0][2]!.find(x => x.text === 'Hủy')!.style).toBe(
    'cancel',
  );
  act(() =>
    alert.mock.calls[0][2]!.find(x => x.text === 'Xóa cột')!.onPress!(),
  );
  expect(mockActions.deleteTrackingColumn).toHaveBeenCalledWith('tracking', 1);
  act(() => tree!.unmount());
});

test('deleted columns are omitted from task pickers and dragging uses visible column positions', () => {
  const updated = {
    ...folder,
    schedule: { ...folder.schedule!, deletedDays: [1] },
    tasks: folder.tasks.filter(task => task.trackingDay !== 1),
  };
  let tree: ReturnType<typeof create>;
  act(() => {
    tree = create(<TrackingFolderScreen folder={updated} onBack={jest.fn()} />);
  });
  expect(
    tree!.root
      .findAllByType(IconButton)
      .some(x => x.props.label === 'Xóa cột ngày 2026-12-08'),
  ).toBe(false);
  const card = () => tree!.root.findAllByType(DraggableTaskCard)[0];
  act(() => card().props.onMeasure(71, 88));
  act(() => card().props.onDraggingChange(true));
  act(() => card().props.onDrop(0, 260));
  expect(mockActions.transferTracking).toHaveBeenLastCalledWith(
    'tracking',
    'task-0',
    2,
    0,
  );
  act(() => card().props.onDraggingChange(false));
  act(() =>
    tree!.root
      .findAllByType(IconButton)
      .find(x => x.props.label === 'Thêm công việc vào các ngày')!
      .props.onPress(),
  );
  expect(
    tree!.root.findAll(
      x => x.props.accessibilityLabel === 'Thêm vào ngày 2026-12-08',
    ),
  ).toHaveLength(0);
  act(() => tree!.root.findByType(TaskFormModal).props.onClose());
  act(() =>
    tree!.root
      .findAll(x => !!x.props.onPress)
      .find(x => x.props.accessibilityLabel === 'Sửa: Task 0')!
      .props.onPress(),
  );
  act(() =>
    tree!.root
      .findAllByType(Button)
      .find(x => x.props.label === 'Copy qua cột khác')!
      .props.onPress(),
  );
  expect(
    tree!.root.findAll(
      x => x.props.accessibilityLabel === 'Copy vào ngày 2026-12-08',
    ),
  ).toHaveLength(0);
  act(() =>
    tree!.root
      .findAllByType(Sheet)
      .find(x => x.props.title === 'Copy qua cột khác')!
      .props.onClose(),
  );
  act(() =>
    tree!.root
      .findAllByType(Button)
      .find(x => x.props.label === 'Di chuyển đến cột')!
      .props.onPress(),
  );
  expect(
    tree!.root
      .findAllByType(Button)
      .some(x => x.props.label.includes('08/12/2026')),
  ).toBe(false);
  act(() => tree!.unmount());
});

test('uses each column scroll offset when dropping between columns', () => {
  let tree: ReturnType<typeof create>;
  act(() => {
    tree = create(<TrackingFolderScreen folder={folder} onBack={jest.fn()} />);
  });
  const card = () => tree!.root.findAllByType(DraggableTaskCard)[0];
  act(() => {
    card().props.onMeasure(200, 80);
    tree!.root.findAllByType(DraggableTaskCard)[1].props.onMeasure(200, 80);
    tree!.root
      .findByProps({ testID: 'tracking-column-scroll-0' })
      .props.onScroll({
        nativeEvent: { contentOffset: { y: 150 } },
      });
    tree!.root
      .findByProps({ testID: 'tracking-column-scroll-1' })
      .props.onScroll({
        nativeEvent: { contentOffset: { y: 20 } },
      });
  });
  act(() => card().props.onDraggingChange(true));
  expect(
    tree!.root.findByProps({ testID: 'tracking-page-scroll' }).props
      .scrollEnabled,
  ).toBe(false);
  expect(
    tree!.root.findByProps({ testID: 'tracking-column-scroll-1' }).props
      .scrollEnabled,
  ).toBe(false);
  act(() => card().props.onDrop(0, 260));
  expect(mockActions.transferTracking).toHaveBeenLastCalledWith(
    'tracking',
    'task-0',
    1,
    0,
  );
  act(() => card().props.onDraggingChange(false));
  expect(
    tree!.root.findByProps({ testID: 'tracking-page-scroll' }).props
      .scrollEnabled,
  ).toBe(true);
  act(() => tree!.unmount());
});
