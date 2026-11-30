import React, { useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { ChevronRight, Search } from 'lucide-react-native';
import { formatDueDay } from '../services/dueDay';
import { useTasks } from '../context/TaskContext';
import { Button, styles, theme } from '../components/ui';
import { FolderIcon } from '../components/FolderIcon';
import { FolderFormModal } from '../components/FolderFormModal';
export function HomeScreen({ onSelect }: { onSelect: (id: string) => void }) {
  const { folders } = useTasks();
  const [creating, setCreating] = useState(false);
  const [search, setSearch] = useState('');
  const query = search.trim().toLocaleLowerCase();
  const sorted = [...folders].sort(
    (a, b) =>
      Number(b.isDefaultMyDay) - Number(a.isDefaultMyDay) ||
      b.priority - a.priority,
  );
  const visible = sorted.filter(
    f =>
      !query ||
      f.name.toLocaleLowerCase().includes(query) ||
      f.tasks.some(t => t.text.toLocaleLowerCase().includes(query)),
  );
  const remaining = folders.reduce(
    (sum, f) => sum + f.tasks.filter(t => !t.isDone).length,
    0,
  );
  return (
    <View style={styles.screen}>
      <Image
        source={require('../assets/lists-background.jpg')}
        resizeMode="cover"
        accessible={false}
        pointerEvents="none"
        style={screenStyles.wallpaper}
      />
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        <View style={screenStyles.header}>
          <Text accessibilityRole="header" style={styles.title}>
            Một ngày thật gọn.
          </Text>
          <Text style={[styles.muted, { marginTop: 6 }]}>
            {remaining
              ? `${remaining} công việc đang chờ bạn.`
              : 'Chọn điều quan trọng và bắt đầu từ đó.'}
          </Text>
        </View>
        <View
          style={[
            styles.row,
            { backgroundColor: theme.input, borderRadius: 14, paddingLeft: 14 },
          ]}
        >
          <Search size={20} color={theme.muted} />
          <TextInput
            accessibilityLabel="Tìm công việc hoặc thư mục"
            placeholder="Tìm công việc hoặc thư mục"
            placeholderTextColor={theme.muted}
            value={search}
            onChangeText={setSearch}
            returnKeyType="search"
            clearButtonMode="while-editing"
            style={[
              styles.input,
              {
                flex: 1,
                marginVertical: 0,
                borderWidth: 0,
                backgroundColor: 'transparent',
              },
            ]}
          />
        </View>
        <Text style={[styles.section, screenStyles.section]}>
          DANH SÁCH CỦA BẠN · {folders.length}
        </Text>
        <View>
          {visible.map(f => {
            const done = f.tasks.filter(t => t.isDone).length;
            return (
              <Pressable
                key={f.id}
                accessibilityRole="button"
                onPress={() => onSelect(f.id)}
                style={({ pressed }) => [
                  styles.card,
                  styles.row,
                  { gap: 14, paddingVertical: 20 },
                  pressed && styles.pressed,
                ]}
              >
                <View
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: 16,
                    backgroundColor: f.isDefaultMyDay
                      ? theme.secondary
                      : f.color,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <FolderIcon
                    folder={f}
                    color={f.isDefaultMyDay ? theme.accent : theme.text}
                    size={24}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.text, { fontWeight: '600' }]}>
                    {f.isDefaultMyDay ? 'Ngày của tôi (My Day)' : f.name}
                  </Text>
                  <Text style={[styles.muted, { marginTop: 4 }]}>
                    {done}/{f.tasks.length} hoàn thành
                    {f.autoResetDaily ? ' · Hằng ngày' : ''}
                  </Text>
                </View>
                <ChevronRight size={20} color={theme.muted} />
              </Pressable>
            );
          })}
        </View>
        {!visible.length && (
          <View style={styles.card}>
            <Text style={styles.text}>Không tìm thấy kết quả</Text>
            <Text style={styles.muted}>Thử tên thư mục hoặc từ khóa khác.</Text>
          </View>
        )}
        {!!query &&
          sorted.flatMap(f =>
            f.tasks
              .filter(t => t.text.toLocaleLowerCase().includes(query))
              .map(t => (
                <Pressable
                  accessibilityRole="button"
                  key={`${f.id}-${t.id}`}
                  style={({ pressed }) => [
                    styles.card,
                    pressed && styles.pressed,
                  ]}
                  onPress={() => onSelect(f.id)}
                >
                  <Text style={styles.text}>{t.text}</Text>
                  <Text style={styles.muted}>{f.name}</Text>
                  {!!t.dueDay && (
                    <Text style={styles.muted}>
                      Đến hạn: {formatDueDay(t.dueDay)}
                    </Text>
                  )}
                </Pressable>
              )),
          )}
      </ScrollView>
      <View style={styles.dock}>
        <Button
          variant="primary"
          label="＋ Tạo thư mục mới"
          onPress={() => setCreating(true)}
        />
      </View>
      {creating && <FolderFormModal onClose={() => setCreating(false)} />}
    </View>
  );
}

const screenStyles = StyleSheet.create({
  wallpaper: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
  header: {
    backgroundColor: theme.panel,
    padding: 16,
    borderRadius: 18,
  },
  section: {
    backgroundColor: theme.panel,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    overflow: 'hidden',
  },
});
