import React, { useState } from 'react';
import { Keyboard, Platform, Pressable, Text, View } from 'react-native';
import DateTimePicker, {
  DateTimePickerAndroid,
} from '@react-native-community/datetimepicker';
import { CalendarDays } from 'lucide-react-native';
import { formatDueDay } from '../services/dueDay';
import { localDay } from '../services/storageService';
import { Button, styles, theme } from './ui';

export function DueDayPicker({
  value,
  onChange,
}: {
  value: string | null;
  onChange: (day: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(new Date());
  const openPicker = () => {
    Keyboard.dismiss();
    let date = new Date();
    if (value) {
      const [year, month, day] = value.split('-').map(Number);
      date = new Date(year, month - 1, day);
    }
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: date,
        mode: 'date',
        display: 'calendar',
        positiveButton: { label: 'Chọn' },
        negativeButton: { label: 'Hủy' },
        onValueChange: (_event, selectedDate) =>
          onChange(localDay(selectedDate)),
      });
    } else {
      setDraft(date);
      setOpen(true);
    }
  };
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Ngày đến hạn"
        accessibilityValue={{
          text: value ? formatDueDay(value) : 'Chưa chọn ngày',
        }}
        accessibilityState={{ expanded: open }}
        onPress={openPicker}
        style={[styles.input, styles.row]}
      >
        <CalendarDays color={theme.accent} size={20} />
        <Text style={value ? styles.text : styles.muted}>
          {value ? formatDueDay(value) : 'Chọn ngày đến hạn'}
        </Text>
      </Pressable>
      {open && Platform.OS === 'ios' && (
        <View>
          <DateTimePicker
            value={draft}
            mode="date"
            display="spinner"
            locale="vi-VN"
            themeVariant="light"
            textColor={theme.text}
            onValueChange={(_event, selectedDate) => setDraft(selectedDate)}
          />
          <View style={styles.row}>
            <Button label="Hủy chọn ngày" onPress={() => setOpen(false)} />
            <Button
              label="Chọn ngày"
              onPress={() => {
                onChange(localDay(draft));
                setOpen(false);
              }}
            />
          </View>
        </View>
      )}
    </>
  );
}
