import React, { useState } from 'react';
import {
  Keyboard,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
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
  label = 'Ngày đến hạn',
}: {
  value: string | null;
  label?: string;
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
        positiveButton: { label: 'Xác nhận' },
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
        accessibilityLabel={label}
        accessibilityValue={{
          text: value ? formatDueDay(value) : 'Chưa chọn ngày',
        }}
        accessibilityState={{ expanded: open }}
        onPress={openPicker}
        style={[styles.input, styles.row]}
      >
        <CalendarDays color={theme.accent} size={20} />
        <Text style={value ? styles.text : styles.muted}>
          {value ? formatDueDay(value) : `Chọn ${label.toLocaleLowerCase()}`}
        </Text>
      </Pressable>
      {open && Platform.OS === 'ios' && (
        <Modal
          transparent
          visible={open}
          animationType="fade"
          presentationStyle="overFullScreen"
          onRequestClose={() => setOpen(false)}
          supportedOrientations={['portrait', 'landscape']}
        >
          <View style={pickerStyles.overlay}>
            <Pressable
              style={StyleSheet.absoluteFill}
              accessibilityLabel="Hủy chọn ngày"
              accessibilityRole="button"
              onPress={() => setOpen(false)}
            />
            <View style={pickerStyles.dialog} accessibilityViewIsModal>
              <ScrollView
                bounces={false}
                contentContainerStyle={pickerStyles.content}
              >
                <Text accessibilityRole="header" style={pickerStyles.title}>
                  {label}
                </Text>
                <DateTimePicker
                  value={draft}
                  mode="date"
                  display="spinner"
                  locale="vi-VN"
                  themeVariant="light"
                  textColor={theme.text}
                  onValueChange={(_event, selectedDate) =>
                    setDraft(selectedDate)
                  }
                />
                <View style={pickerStyles.actions}>
                  <Button label="Hủy" onPress={() => setOpen(false)} />
                  <Button
                    label="Xác nhận"
                    variant="primary"
                    onPress={() => {
                      onChange(localDay(draft));
                      setOpen(false);
                    }}
                  />
                </View>
              </ScrollView>
            </View>
          </View>
        </Modal>
      )}
    </>
  );
}

const pickerStyles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
  },
  dialog: {
    width: '100%',
    maxWidth: 400,
    maxHeight: '100%',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: theme.border,
    backgroundColor: theme.surface,
    overflow: 'hidden',
  },
  content: { padding: 16, gap: 12 },
  title: { color: theme.text, fontSize: 18, fontWeight: '700' },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    flexWrap: 'wrap',
    gap: 8,
  },
});
