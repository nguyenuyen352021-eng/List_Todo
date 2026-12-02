import React, { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { TaskItem } from '../types/task';
import { formatDueDay, parseDueDay } from '../services/dueDay';
import { localDay } from '../services/storageService';
import { Button, FieldError, Sheet, styles, theme } from './ui';
import { DueDayPicker } from './DueDayPicker';

export function TaskFormModal({
  task,
  onClose,
  onSave,
  children,
  hideDueDay = false,
}: {
  task?: TaskItem;
  hideDueDay?: boolean;
  onClose: () => void;
  onSave: (text: string, dueDay: string | null) => void;
  children?: React.ReactNode;
}) {
  const [text, setText] = useState(task?.text ?? '');
  const [due, setDue] = useState(formatDueDay(task?.dueDay));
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
          disabled={!text.trim() || invalidDate}
          onPress={() => onSave(text.trim(), parseDueDay(due))}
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
