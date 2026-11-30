import React, { useState } from 'react';
import { Pressable, Switch, Text, TextInput, View } from 'react-native';
import { Folder } from '../types/task';
import { useTasks } from '../context/TaskContext';
import { Button, Sheet, styles } from './ui';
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
  return (
    <Sheet title={folder ? 'Sửa thư mục' : 'Tạo thư mục mới'} onClose={onClose}>
      <TextInput
        accessibilityLabel="Tên thư mục"
        placeholder="Tên thư mục"
        placeholderTextColor="#8D9EAD"
        value={name}
        onChangeText={setName}
        style={styles.input}
        maxLength={100}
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
            style={{
              width: 38,
              height: 38,
              borderRadius: 19,
              backgroundColor: c,
              borderWidth: 3,
              borderColor: color === c ? '#4BA6CB' : 'transparent',
            }}
          />
        ))}
      </View>
      <Text style={styles.text}>Độ ưu tiên (số lớn xếp trước)</Text>
      <TextInput
        accessibilityLabel="Độ ưu tiên"
        keyboardType="numbers-and-punctuation"
        value={priority}
        onChangeText={setPriority}
        style={styles.input}
      />
      <View style={[styles.row, { marginBottom: 20 }]}>
        <Text style={[styles.text, { flex: 1 }]}>Tự động làm mới mỗi ngày</Text>
        <Switch
          accessibilityLabel="Tự động làm mới mỗi ngày"
          value={reset}
          onValueChange={setReset}
        />
      </View>
      <Button
        label="Lưu thư mục"
        disabled={
          !name.trim() || !priority.trim() || !Number.isFinite(Number(priority))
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
    </Sheet>
  );
}
