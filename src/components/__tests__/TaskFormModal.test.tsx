import React from 'react';
import { TextInput } from 'react-native';
import { act, create } from 'react-test-renderer';
import { TaskFormModal } from '../TaskFormModal';
import { Button } from '../ui';

jest.mock('@react-native-async-storage/async-storage', () => ({}));
jest.mock('../DueDayPicker', () => ({ DueDayPicker: () => null }));
jest.mock('../ui', () => ({
  ...jest.requireActual('../ui'),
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

test('position input uses the visible index, validates numbers and saves the chosen position', () => {
  const onSave = jest.fn();
  let tree: ReturnType<typeof create>;
  act(() => {
    tree = create(
      <TaskFormModal
        task={{
          id: 'a',
          text: 'Task',
          order: 100,
          isDone: false,
          createdAt: 0,
        }}
        initialPosition={3}
        onClose={jest.fn()}
        onSave={onSave}
      />,
    );
  });
  const position = () =>
    tree!.root
      .findAllByType(TextInput)
      .find(x => x.props.accessibilityLabel === 'Vị trí trong danh sách')!;
  const save = () =>
    tree!.root
      .findAllByType(Button)
      .find(x => x.props.label === 'Lưu thay đổi')!;
  expect(position().props.value).toBe('3');
  act(() => save().props.onPress());
  expect(onSave).toHaveBeenLastCalledWith('Task', null, 'normal', undefined);
  for (const invalid of ['', '0', '-1', '1.5', 'abc']) {
    act(() => position().props.onChangeText(invalid));
    expect(save().props.disabled).toBe(true);
  }
  act(() => position().props.onChangeText('1'));
  expect(save().props.disabled).toBe(false);
  act(() => save().props.onPress());
  expect(onSave).toHaveBeenLastCalledWith('Task', null, 'normal', 1);
  act(() => tree!.unmount());
});
