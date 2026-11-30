import React, { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { List, Search, Sun } from 'lucide-react-native';
import { useTasks } from '../context/TaskContext';
import { Button, styles } from '../components/ui';
import { FolderFormModal } from '../components/FolderFormModal';
export function HomeScreen({ onSelect }: { onSelect: (id: string) => void }) {
  const { folders } = useTasks();
  const [creating, setCreating] = useState(false);
  const [search, setSearch] = useState('');
  const sorted = [...folders].sort(
    (a, b) =>
      Number(b.isDefaultMyDay) - Number(a.isDefaultMyDay) ||
      b.priority - a.priority,
  );
  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={[styles.row, { marginVertical: 20 }]}>
          <View
            style={{
              backgroundColor: '#715921',
              padding: 14,
              borderRadius: 28,
            }}
          >
            <Text style={styles.text}>UN</Text>
          </View>
          <Text style={styles.title}>Uyen Nguyen</Text>
        </View>
        <View style={styles.row}>
          <Search size={20} color="#99A7B5" />
          <TextInput
            accessibilityLabel="Tìm công việc hoặc thư mục"
            placeholder="Tìm công việc hoặc thư mục"
            placeholderTextColor="#99A7B5"
            value={search}
            onChangeText={setSearch}
            style={[styles.input, { flex: 1 }]}
          />
        </View>
        <Text style={styles.muted}>DANH SÁCH CỦA BẠN</Text>
        {sorted
          .filter(
            f =>
              !search ||
              f.name.toLocaleLowerCase().includes(search.toLocaleLowerCase()) ||
              f.tasks.some(t =>
                t.text.toLocaleLowerCase().includes(search.toLocaleLowerCase()),
              ),
          )
          .map(f => (
            <Pressable
              key={f.id}
              accessibilityRole="button"
              onPress={() => onSelect(f.id)}
              style={[
                styles.row,
                {
                  paddingVertical: 18,
                  borderBottomColor: '#202832',
                  borderBottomWidth: 1,
                },
              ]}
            >
              {f.isDefaultMyDay ? (
                <Sun color="#A3D9E1" size={28} />
              ) : (
                <List color={f.color} size={28} />
              )}
              <View style={{ flex: 1 }}>
                <Text style={[styles.text, { fontSize: 21 }]}>
                  {f.isDefaultMyDay ? 'Ngày của tôi (My Day)' : f.name}
                </Text>
                <Text style={[styles.muted, { marginTop: 6 }]}>
                  {f.tasks.filter(t => t.isDone).length}/{f.tasks.length} hoàn
                  thành{f.autoResetDaily ? ' · Làm mới mỗi ngày' : ''}
                </Text>
              </View>
              <Text style={styles.muted}>
                {f.tasks.filter(t => !t.isDone).length}
              </Text>
            </Pressable>
          ))}
        {search
          ? sorted.flatMap(f =>
              f.tasks
                .filter(t =>
                  t.text
                    .toLocaleLowerCase()
                    .includes(search.toLocaleLowerCase()),
                )
                .map(t => (
                  <Pressable
                    key={`${f.id}-${t.id}`}
                    style={styles.card}
                    onPress={() => onSelect(f.id)}
                  >
                    <Text style={styles.text}>{t.text}</Text>
                    <Text style={styles.muted}>{f.name}</Text>
                  </Pressable>
                )),
            )
          : null}
      </ScrollView>
      <View style={{ padding: 22 }}>
        <Button label="＋ Tạo thư mục mới" onPress={() => setCreating(true)} />
      </View>
      {creating && <FolderFormModal onClose={() => setCreating(false)} />}
    </View>
  );
}
