import React, { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { formatDueDay, parseDueDay } from '../services/dueDay';
import { localDay } from '../services/storageService';
import { Button, FieldError, Sheet, styles, theme } from './ui';

export function BulkDueDayModal({
  count,
  onClose,
  onSave,
}: {
  count: number;
  onClose: () => void;
  onSave: (dueDay: string | null) => void;
}) {
  const [value, setValue] = useState('');
  const invalid = !!value.trim() && !parseDueDay(value);
  const selectDay = (offset: number) => {
    const date = new Date();
    date.setDate(date.getDate() + offset);
    setValue(formatDueDay(localDay(date)));
  };
  return (
    <Sheet
      title="Đặt ngày đến hạn"
      onClose={onClose}
      footer={
        <Button
          variant="primary"
          label="Áp dụng ngày"
          disabled={!value.trim() || invalid}
          onPress={() => onSave(parseDueDay(value))}
        />
      }
    >
      <Text style={styles.text}>Áp dụng cho {count} công việc đã chọn.</Text>
      <TextInput
        accessibilityLabel="Ngày đến hạn"
        placeholder="DD/MM/YYYY"
        placeholderTextColor={theme.muted}
        value={value}
        onChangeText={setValue}
        keyboardType="numbers-and-punctuation"
        maxLength={10}
        style={styles.input}
      />
      <FieldError
        message={
          invalid ? 'Nhập ngày hợp lệ theo DD/MM/YYYY, ví dụ: 25/12/2026.' : ''
        }
      />
      <View style={[styles.row, { flexWrap: 'wrap', marginBottom: 16 }]}>
        <Button label="Hôm nay" onPress={() => selectDay(0)} />
        <Button label="Ngày mai" onPress={() => selectDay(1)} />
      </View>
      <Button label="Xóa ngày đến hạn" onPress={() => onSave(null)} />
    </Sheet>
  );
}
