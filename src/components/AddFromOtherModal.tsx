import React from 'react';
import { Text, View } from 'react-native';
import { useTasks } from '../context/TaskContext';
import { sortedTasks } from '../services/storageService';
import { Button, Sheet, styles } from './ui';
export function AddFromOtherModal({ onClose }: { onClose: () => void }) {
  const { folders, importTasks } = useTasks();
  const myDay = folders.find(f => f.id === 'my-day')!;
  const custom = folders
    .filter(f => !f.isDefaultMyDay)
    .sort((a, b) => b.priority - a.priority);
  return (
    <Sheet title="Thêm việc từ thư mục khác" onClose={onClose}>
      {!custom.length && (
        <Text style={styles.muted}>
          Tạo thư mục và thêm công việc để bắt đầu.
        </Text>
      )}
      {custom.map(f => (
        <View key={f.id} style={{ marginBottom: 24 }}>
          <View style={styles.row}>
            <View
              style={{
                width: 10,
                height: 10,
                borderRadius: 5,
                backgroundColor: f.color,
              }}
            />
            <Text style={[styles.text, { flex: 1 }]}>{f.name}</Text>
            <Button
              label="Thêm tất cả"
              disabled={!f.tasks.length}
              onPress={() => importTasks(f, f.tasks)}
            />
          </View>
          {!f.tasks.length && (
            <Text style={styles.muted}>Thư mục chưa có công việc.</Text>
          )}
          {sortedTasks(f.tasks).map(t => {
            const added = myDay.tasks.some(
              x =>
                x.sourceFolderId === f.id &&
                (x.sourceTaskId === t.id ||
                  (!x.sourceTaskId && x.text === t.text)),
            );
            return (
              <View key={t.id} style={[styles.row, { paddingVertical: 8 }]}>
                <Text style={[styles.text, { flex: 1 }]}>{t.text}</Text>
                <Button
                  label={added ? 'Đã thêm' : 'Thêm'}
                  disabled={added}
                  onPress={() => importTasks(f, [t])}
                />
              </View>
            );
          })}
        </View>
      ))}
    </Sheet>
  );
}
