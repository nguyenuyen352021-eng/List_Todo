import React from 'react';
import { Text, View } from 'react-native';
import { formatDueDay } from '../services/dueDay';
import { useTasks } from '../context/TaskContext';
import { sortedTasks } from '../services/storageService';
import { TaskItem } from '../types/task';
import { Button, Sheet, styles } from './ui';
export function AddFromOtherModal({ onClose }: { onClose: () => void }) {
  const { folders, importTasks } = useTasks();
  const myDay = folders.find(f => f.id === 'my-day')!;
  const custom = folders
    .filter(f => !f.isDefaultMyDay)
    .sort((a, b) => b.priority - a.priority);
  return (
    <Sheet
      title="Thêm vào ngày của tôi"
      onClose={onClose}
      footer={<Button variant="primary" label="Xong" onPress={onClose} />}
    >
      <Text style={[styles.muted, { marginBottom: 16 }]}>
        Chọn công việc bạn muốn tập trung hôm nay.
      </Text>
      {!custom.length && (
        <View style={styles.card}>
          <Text style={styles.text}>Chưa có công việc để chọn</Text>
          <Text style={styles.muted}>
            Tạo thư mục và thêm công việc để bắt đầu.
          </Text>
        </View>
      )}
      {custom.map(f => {
        const isAdded = (t: TaskItem) =>
          myDay.tasks.some(
            x =>
              x.sourceFolderId === f.id &&
              (x.sourceTaskId === t.id ||
                (!x.sourceTaskId && x.text === t.text)),
          );
        const available = f.tasks.filter(t => !isAdded(t));
        return (
          <View key={f.id} style={[styles.card, { marginBottom: 16 }]}>
            <View style={[styles.row, { marginBottom: 12 }]}>
              <View
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: 5,
                  backgroundColor: f.color,
                }}
              />
              <Text style={[styles.text, { flex: 1, fontWeight: '700' }]}>
                {f.name}
              </Text>
            </View>
            <Button
              label={
                available.length
                  ? `Thêm tất cả · ${available.length}`
                  : 'Đã thêm tất cả'
              }
              disabled={!available.length}
              onPress={() => importTasks(f, available)}
            />
            {!f.tasks.length && (
              <Text style={[styles.muted, { marginTop: 12 }]}>
                Thư mục chưa có công việc.
              </Text>
            )}
            {sortedTasks(f.tasks).map(t => (
              <View key={t.id} style={[styles.row, { paddingTop: 12 }]}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.text}>{t.text}</Text>
                  {!!t.dueDay && (
                    <Text style={styles.muted}>
                      Đến hạn: {formatDueDay(t.dueDay)}
                    </Text>
                  )}
                </View>
                <Button
                  label={isAdded(t) ? 'Đã thêm' : 'Thêm'}
                  disabled={isAdded(t)}
                  onPress={() => importTasks(f, [t])}
                />
              </View>
            ))}
          </View>
        );
      })}
    </Sheet>
  );
}
