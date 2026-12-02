import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import { useTasks } from '../context/TaskContext';
import { TaskItem } from '../types/task';
import { Button, Sheet, styles, theme } from './ui';
import { FolderIcon } from './FolderIcon';
import { FolderFormModal } from './FolderFormModal';
import { OVERDUE_ID } from '../services/overdue';

export function MoveTaskModal({
  task,
  tasks,
  onMoved,
  sourceId,
  onClose,
}: {
  task?: TaskItem;
  tasks?: TaskItem[];
  onMoved?: () => void;
  sourceId: string;
  onClose: () => void;
}) {
  const { folders, moveTaskToFolder } = useTasks();
  const [creating, setCreating] = useState(false);
  const destinations = folders
    .filter(
      f => f.id !== sourceId && f.id !== OVERDUE_ID && f.type !== 'tracking',
    )
    .sort(
      (a, b) =>
        Number(b.isDefaultMyDay) - Number(a.isDefaultMyDay) ||
        b.priority - a.priority,
    );
  const moveTo = (id: string) => {
    moveTaskToFolder(sourceId, tasks ? tasks.map(t => t.id) : [task!.id], id);
    onMoved?.();
    onClose();
  };
  if (creating) {
    return (
      <FolderFormModal
        allowTracking={false}
        onClose={() => setCreating(false)}
        onSaved={moveTo}
      />
    );
  }
  return (
    <Sheet
      title="Di chuyển tới thư mục"
      onClose={onClose}
      footer={
        <Button
          variant="primary"
          label="＋ Tạo thư mục mới"
          onPress={() => setCreating(true)}
        />
      }
    >
      <Text style={[styles.text, { marginBottom: 8 }]}>
        {tasks ? `${tasks.length} công việc đã chọn` : task?.text}
      </Text>
      <Text style={[styles.muted, { marginBottom: 16 }]}>
        Chọn thư mục đích. Công việc sẽ được chuyển khỏi thư mục hiện tại.
      </Text>
      {!destinations.length && (
        <Text style={styles.muted}>
          Tạo thư mục mới để di chuyển công việc này.
        </Text>
      )}
      {destinations.map(f => (
        <Pressable
          key={f.id}
          accessibilityRole="button"
          accessibilityLabel={`Chuyển tới ${f.name}`}
          onPress={() => moveTo(f.id)}
          style={({ pressed }) => [
            styles.card,
            styles.row,
            pressed && styles.pressed,
          ]}
        >
          <FolderIcon
            folder={f}
            size={22}
            color={f.isDefaultMyDay ? theme.accent : f.color}
          />
          <View style={{ flex: 1 }}>
            <Text style={styles.text}>{f.name}</Text>
            <Text style={styles.muted}>{f.tasks.length} công việc</Text>
          </View>
          <ChevronRight size={20} color={theme.muted} />
        </Pressable>
      ))}
    </Sheet>
  );
}
