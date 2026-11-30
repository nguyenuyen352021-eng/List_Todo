import React, { useState } from 'react';
import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  ArrowDown,
  ArrowUp,
  Check,
  FolderPlus,
  Plus,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  MoreHorizontal,
  Trash2,
} from 'lucide-react-native';
import { useTasks } from '../context/TaskContext';
import { TaskItem } from '../types/task';
import { sortedTasks } from '../services/storageService';
import { Button, IconButton, Sheet, styles, theme } from '../components/ui';
import { AddFromOtherModal } from '../components/AddFromOtherModal';
import { formatDueDay } from '../services/dueDay';
import { TaskFormModal } from '../components/TaskFormModal';
import { FolderFormModal } from '../components/FolderFormModal';
export function FolderDetailScreen({
  id,
  onBack,
}: {
  id: string;
  onBack: () => void;
}) {
  const {
    folders,
    addTask,
    editTask,
    deleteTask,
    toggle,
    move,
    bulk,
    deleteFolder,
  } = useTasks();
  const folder = folders.find(f => f.id === id)!;
  const [creatingTask, setCreatingTask] = useState(false);
  const [importing, setImporting] = useState(false);
  const [menu, setMenu] = useState(false);
  const [editingFolder, setEditingFolder] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskItem | null>(null);
  const [showDone, setShowDone] = useState(true);
  const tasks = sortedTasks(folder.tasks);
  const active = tasks.filter(t => !t.isDone);
  const done = tasks.filter(t => t.isDone);
  const confirm = (title: string, action: () => void) =>
    Alert.alert(title, 'Thao tác này không thể hoàn tác.', [
      { text: 'Hủy', style: 'cancel' },
      { text: 'Xóa', style: 'destructive', onPress: action },
    ]);
  const renderTask = (t: TaskItem) => {
    const source = folders.find(f => f.id === t.sourceFolderId);
    return (
      <View
        key={t.id}
        style={{
          backgroundColor: theme.card,
          borderLeftWidth: 3,
          borderLeftColor: source?.color ?? folder.color,
          borderRadius: 15,
          padding: 16,
          marginBottom: 8,
        }}
      >
        <View style={styles.row}>
          <Pressable
            accessibilityRole="checkbox"
            accessibilityLabel={`Hoàn thành: ${t.text}`}
            accessibilityState={{ checked: t.isDone }}
            onPress={() => toggle(id, t.id)}
            style={({ pressed }) => [
              styles.iconButton,
              pressed && styles.pressed,
            ]}
          >
            <View
              style={{
                width: 24,
                height: 24,
                borderRadius: 12,
                borderWidth: 2,
                borderColor: theme.accent,
                backgroundColor: t.isDone ? theme.accent : 'transparent',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {t.isDone && <Check color={theme.accentInk} size={16} />}
            </View>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Sửa: ${t.text}`}
            onPress={() => {
              setEditingTask(t);
            }}
            style={({ pressed }) => [
              { flex: 1, minHeight: 48, justifyContent: 'center' },
              pressed && styles.pressed,
            ]}
          >
            <View style={styles.row}>
              {source && (
                <View
                  style={{
                    width: 9,
                    height: 9,
                    borderRadius: 5,
                    backgroundColor: source.color,
                    borderWidth: 1,
                    borderColor: theme.muted,
                  }}
                />
              )}
              <Text
                style={{
                  color: t.isDone ? theme.muted : theme.text,
                  fontSize: 16,
                  lineHeight: 24,
                  flex: 1,
                  textDecorationLine: t.isDone ? 'line-through' : 'none',
                }}
              >
                {t.text}
              </Text>
            </View>
            <Text style={{ color: theme.muted, marginTop: 5, fontSize: 14 }}>
              {source?.name ?? (folder.isDefaultMyDay ? 'My Day' : folder.name)}
            </Text>
            {!!t.dueDay && (
              <View style={[styles.row, { marginTop: 6 }]}>
                <CalendarDays size={16} color={theme.accent} />
                <Text style={[styles.muted, { color: theme.accent }]}>
                  Đến hạn: {formatDueDay(t.dueDay)}
                </Text>
              </View>
            )}
          </Pressable>
        </View>
      </View>
    );
  };
  return (
    <View style={styles.screen}>
      {folder.isDefaultMyDay && (
        <Image
          source={require('../assets/my-day-background.jpg')}
          resizeMode="cover"
          accessible={false}
          pointerEvents="none"
          style={screenStyles.wallpaper}
        />
      )}
      <ScrollView
        keyboardDismissMode="on-drag"
        contentContainerStyle={[styles.content, { paddingTop: 12 }]}
        keyboardShouldPersistTaps="handled"
      >
        <View
          style={
            folder.isDefaultMyDay ? screenStyles.wallpaperHeader : undefined
          }
        >
          <View style={styles.row}>
            {!folder.isDefaultMyDay && (
              <IconButton label="Về danh sách" onPress={onBack}>
                <ChevronLeft size={24} color={theme.text} />
              </IconButton>
            )}
            <Text
              accessibilityRole="header"
              style={[styles.title, { fontSize: 28, flex: 1 }]}
            >
              {folder.name}
            </Text>
            {folder.isDefaultMyDay && (
              <IconButton
                label="Thêm từ thư mục khác"
                onPress={() => setImporting(true)}
              >
                <FolderPlus size={22} color={theme.accent} />
              </IconButton>
            )}
            <IconButton
              label="Thêm công việc"
              onPress={() => setCreatingTask(true)}
            >
              <Plus size={24} color={theme.accent} />
            </IconButton>
            <IconButton label="Thao tác thư mục" onPress={() => setMenu(true)}>
              <MoreHorizontal size={24} color={theme.muted} />
            </IconButton>
          </View>
          <Text style={{ color: theme.muted, fontSize: 14 }}>
            {new Date().toLocaleDateString('vi-VN', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
            })}
          </Text>
          <Text style={{ color: theme.muted, fontSize: 14 }}>
            {done.length}/{tasks.length} hoàn thành
          </Text>
        </View>
        <View style={{ marginTop: 8 }}>
          {!tasks.length && (
            <View style={[styles.card, { paddingVertical: 38 }]}>
              <Text style={styles.text}>Một khởi đầu nhẹ nhàng</Text>
              <Text style={[styles.muted, { marginTop: 8 }]}>
                Thêm công việc đầu tiên cho {folder.name}.
              </Text>
            </View>
          )}
          {active.map(renderTask)}
        </View>
        {!!done.length && (
          <>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: showDone }}
              onPress={() => setShowDone(!showDone)}
              style={({ pressed }) => [
                styles.row,
                { minHeight: 48, paddingVertical: 12 },
                folder.isDefaultMyDay && screenStyles.completedHeader,
                pressed && styles.pressed,
              ]}
            >
              <ChevronDown size={20} color={theme.text} />
              <Text style={styles.text}>Đã hoàn thành · {done.length}</Text>
            </Pressable>
            {showDone && done.map(renderTask)}
          </>
        )}
      </ScrollView>
      {creatingTask && (
        <TaskFormModal
          onClose={() => setCreatingTask(false)}
          onSave={(text, dueDay) => {
            addTask(id, text, dueDay);
            setCreatingTask(false);
          }}
        />
      )}
      {importing && <AddFromOtherModal onClose={() => setImporting(false)} />}
      {editingFolder && (
        <FolderFormModal
          folder={folder}
          onClose={() => setEditingFolder(false)}
        />
      )}
      {editingTask && (
        <TaskFormModal
          task={editingTask}
          onClose={() => setEditingTask(null)}
          onSave={(text, dueDay) => {
            editTask(id, editingTask.id, text, dueDay);
            setEditingTask(null);
          }}
        >
          <View style={[styles.row, { marginTop: 16, flexWrap: 'wrap' }]}>
            {!editingTask.isDone && (
              <>
                <IconButton
                  label="Đưa lên"
                  disabled={active[0]?.id === editingTask.id}
                  onPress={() => move(id, editingTask.id, -1)}
                >
                  <ArrowUp color={theme.accent} size={20} />
                </IconButton>
                <IconButton
                  label="Đưa xuống"
                  disabled={active[active.length - 1]?.id === editingTask.id}
                  onPress={() => move(id, editingTask.id, 1)}
                >
                  <ArrowDown color={theme.accent} size={20} />
                </IconButton>
              </>
            )}
            <IconButton
              label="Xóa công việc"
              onPress={() =>
                confirm('Xóa công việc này?', () => {
                  deleteTask(id, editingTask.id);
                  setEditingTask(null);
                })
              }
            >
              <Trash2 color={theme.danger} size={20} />
            </IconButton>
          </View>
        </TaskFormModal>
      )}
      {menu && (
        <Sheet title="Thao tác thư mục" onClose={() => setMenu(false)}>
          <View style={{ gap: 12 }}>
            <Button
              label="Hoàn thành tất cả"
              onPress={() => {
                bulk(id, 'done');
                setMenu(false);
              }}
            />
            <Button
              label="Bỏ tích tất cả"
              onPress={() => {
                bulk(id, 'reset');
                setMenu(false);
              }}
            />
            <Button
              variant="danger"
              label="Xóa các mục đã xong"
              disabled={!done.length}
              onPress={() => {
                setMenu(false);
                confirm('Xóa các mục đã xong?', () => bulk(id, 'delete'));
              }}
            />
            {!folder.isDefaultMyDay && (
              <>
                <Button
                  label="Sửa thư mục"
                  onPress={() => {
                    setMenu(false);
                    setEditingFolder(true);
                  }}
                />
                <Button
                  variant="danger"
                  label="Xóa thư mục"
                  onPress={() => {
                    setMenu(false);
                    confirm(`Xóa thư mục “${folder.name}”?`, () => {
                      onBack();
                      deleteFolder(id);
                    });
                  }}
                />
              </>
            )}
          </View>
        </Sheet>
      )}
    </View>
  );
}

const screenStyles = StyleSheet.create({
  wallpaper: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
  wallpaperHeader: {
    backgroundColor: theme.panel,
    padding: 12,
    borderRadius: 18,
    gap: 12,
  },
  completedHeader: {
    backgroundColor: theme.panel,
    paddingHorizontal: 12,
    borderRadius: 14,
  },
});
