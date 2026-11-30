import React, { useState } from 'react';
import { Check } from 'lucide-react-native';
import { Pressable, Switch, Text, TextInput, View } from 'react-native';
import { Folder } from '../types/task';
import { useTasks } from '../context/TaskContext';
import { Button, FieldError, Sheet, styles, theme } from './ui';
const palette = [
  '#E3F2FD',
  '#FFF3E0',
  '#E8F5E9',
  '#FCE4EC',
  '#EDE7F6',
  '#E0F7FA',
  '#FFF9C4',
  '#FBE9E7',
  '#D7CCC8',
  '#CFD8DC',
];
export function FolderFormModal({
  folder,
  onClose,
}: {
  folder?: Folder;
  onClose: () => void;
}) {
  const { saveFolder } = useTasks();
  const [name, setName] = useState(folder?.name ?? '');
  const [color, setColor] = useState(folder?.color ?? palette[0]);
  const [priority, setPriority] = useState(String(folder?.priority ?? 0));
  const [reset, setReset] = useState(folder?.autoResetDaily ?? false);
  const [touched, setTouched] = useState({ name: false, priority: false });
  const invalidPriority =
    !priority.trim() || !Number.isFinite(Number(priority));
  return (
    <Sheet
      title={folder ? 'Sửa thư mục' : 'Tạo thư mục mới'}
      onClose={onClose}
      footer={
        <Button
          variant="primary"
          label="Lưu thư mục"
          disabled={
            !name.trim() ||
            !priority.trim() ||
            !Number.isFinite(Number(priority))
          }
          onPress={() => {
            saveFolder(
              {
                name: name.trim(),
                color,
                priority: Number(priority),
                autoResetDaily: reset,
              },
              folder?.id,
            );
            onClose();
          }}
        />
      }
    >
      <Text style={styles.text}>Tên thư mục</Text>
      <TextInput
        onBlur={() => setTouched(t => ({ ...t, name: true }))}
        accessibilityLabel="Tên thư mục"
        placeholder="Tên thư mục"
        placeholderTextColor="#8D9EAD"
        value={name}
        onChangeText={setName}
        style={styles.input}
        maxLength={100}
      />
      <FieldError
        message={
          touched.name && !name.trim()
            ? 'Nhập tên thư mục, ví dụ: Công việc.'
            : ''
        }
      />
      <Text style={styles.text}>Màu thư mục</Text>
      <View style={[styles.row, { flexWrap: 'wrap', marginVertical: 16 }]}>
        {palette.map(c => (
          <Pressable
            key={c}
            accessibilityRole="button"
            accessibilityLabel={`Màu ${c}`}
            accessibilityState={{ selected: color === c }}
            onPress={() => setColor(c)}
            style={({ pressed }) => ({
              opacity: pressed ? 0.65 : 1,
              width: 48,
              height: 48,
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: 16,
              backgroundColor: c,
              borderWidth: 3,
              borderColor: color === c ? '#4BA6CB' : 'transparent',
            })}
          >
            {color === c && <Check size={22} color={theme.accentInk} />}
          </Pressable>
        ))}
      </View>
      <Text style={styles.text}>Độ ưu tiên (số lớn xếp trước)</Text>
      <TextInput
        onBlur={() => setTouched(t => ({ ...t, priority: true }))}
        accessibilityLabel="Độ ưu tiên"
        keyboardType="numbers-and-punctuation"
        value={priority}
        onChangeText={setPriority}
        style={styles.input}
      />
      <FieldError
        message={
          touched.priority && invalidPriority
            ? 'Nhập một số hợp lệ, ví dụ: 0 hoặc 5.'
            : ''
        }
      />
      <View style={[styles.row, { marginBottom: 20, minHeight: 48 }]}>
        <Text style={[styles.text, { flex: 1 }]}>Tự động làm mới mỗi ngày</Text>
        <Switch
          accessibilityLabel="Tự động làm mới mỗi ngày"
          style={{ minWidth: 48, minHeight: 48 }}
          trackColor={{ false: theme.border, true: '#447E88' }}
          thumbColor={reset ? theme.accent : '#F8FAFC'}
          value={reset}
          onValueChange={setReset}
        />
      </View>
    </Sheet>
  );
}
