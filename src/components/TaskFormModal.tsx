import React, { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { TaskItem, TaskType } from '../types/task';
import { formatDueDay, parseDueDay } from '../services/dueDay';
import { localDay } from '../services/storageService';
import { Button, FieldError, Sheet, styles, theme } from './ui';
import { DueDayPicker } from './DueDayPicker';

export function TaskFormModal({
  task,
  defaultTaskType = 'normal',
  onClose,
  onSave,
  children,
  hideDueDay = false,
  saveDisabled = false,
  initialPosition = 1,
}: {
  task?: TaskItem;
  initialPosition?: number;
  defaultTaskType?: TaskType;
  hideDueDay?: boolean;
  saveDisabled?: boolean;
  onClose: () => void;
  onSave: (
    text: string,
    dueDay: string | null,
    taskType: TaskType,
    position?: number,
  ) => void;
  children?: React.ReactNode;
}) {
  const [taskType, setTaskType] = useState<TaskType>(
    task?.taskType ?? defaultTaskType,
  );
  const [text, setText] = useState(task?.text ?? '');
  const [due, setDue] = useState(formatDueDay(task?.dueDay));
  const [positionChanged, setPositionChanged] = useState(false);
  const [position, setPosition] = useState(String(initialPosition));
  const invalidPosition =
    !/^[1-9]\d*$/.test(position) || !Number.isSafeInteger(Number(position));
  const [touched, setTouched] = useState(false);
  const invalidDate = !!due.trim() && !parseDueDay(due);
  const selectDay = (offset: number) => {
    const date = new Date();
    date.setDate(date.getDate() + offset);
    setDue(formatDueDay(localDay(date)));
  };
  return (
    <Sheet
      title={task ? 'Sửa công việc' : 'Thêm công việc'}
      onClose={onClose}
      footer={
        <Button
          variant="primary"
          label={task ? 'Lưu thay đổi' : 'Thêm công việc'}
          disabled={
            saveDisabled || !text.trim() || invalidDate || invalidPosition
          }
          onPress={() =>
            onSave(
              text.trim(),
              parseDueDay(due),
              taskType,
              positionChanged ? Number(position) : undefined,
            )
          }
        />
      }
    >
      <Text style={styles.text}>Nội dung công việc</Text>
      <TextInput
        accessibilityLabel={task ? 'Nội dung công việc' : 'Công việc mới'}
        autoFocus
        multiline
        placeholder="Bạn muốn làm gì?"
        placeholderTextColor={theme.muted}
        value={text}
        onChangeText={setText}
        onBlur={() => setTouched(true)}
        style={styles.input}
      />
      <FieldError
        message={
          touched && !text.trim() ? 'Nhập nội dung công việc để lưu.' : ''
        }
      />
      <Text style={styles.text}>Vị trí trong danh sách</Text>
      <TextInput
        accessibilityLabel="Vị trí trong danh sách"
        keyboardType="number-pad"
        value={position}
        onChangeText={value => {
          setPosition(value);
          setPositionChanged(true);
        }}
        style={styles.input}
        placeholder="Ví dụ: 1"
        placeholderTextColor={theme.muted}
      />
      <Text style={styles.muted}>
        1 là đầu danh sách, 2 là vị trí thứ hai. Số lớn hơn danh sách sẽ đưa
        task xuống cuối.
      </Text>
      <FieldError
        message={invalidPosition ? 'Nhập số nguyên lớn hơn hoặc bằng 1.' : ''}
      />
      <Text style={styles.text}>Loại công việc</Text>
      <View style={[styles.row, { marginBottom: 12 }]}>
        <Button
          label="Task bình thường"
          variant={taskType === 'normal' ? 'primary' : undefined}
          onPress={() => setTaskType('normal')}
        />
        <Button
          label="Task daily"
          variant={taskType === 'daily' ? 'primary' : undefined}
          onPress={() => setTaskType('daily')}
        />
      </View>
      {!hideDueDay && (
        <>
          <Text style={styles.text}>
            Ngày đến hạn <Text style={styles.muted}>(tùy chọn)</Text>
          </Text>
          {task ? (
            <DueDayPicker
              value={parseDueDay(due)}
              onChange={day => setDue(formatDueDay(day))}
            />
          ) : (
            <TextInput
              accessibilityLabel="Ngày đến hạn"
              placeholder="DD/MM/YYYY"
              placeholderTextColor={theme.muted}
              value={due}
              onChangeText={setDue}
              keyboardType="numbers-and-punctuation"
              maxLength={10}
              style={styles.input}
            />
          )}
          <FieldError
            message={
              invalidDate
                ? 'Nhập ngày hợp lệ theo DD/MM/YYYY, ví dụ: 25/12/2026, hoặc để trống.'
                : ''
            }
          />
          <View style={[styles.row, { flexWrap: 'wrap', marginBottom: 12 }]}>
            <Button label="Hôm nay" onPress={() => selectDay(0)} />
            <Button label="Ngày mai" onPress={() => selectDay(1)} />
            {!!due && <Button label="Bỏ ngày" onPress={() => setDue('')} />}
          </View>
        </>
      )}
      {children}
    </Sheet>
  );
}
