import React, { useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronLeft,
  ChevronDown,
  MoreHorizontal,
  Sun,
  Trash2,
} from 'lucide-react-native';
import { useTasks } from '../context/TaskContext';
import { TaskItem } from '../types/task';
import { sortedTasks } from '../services/storageService';
import {
  Button,
  FieldError,
  IconButton,
  Sheet,
  styles,
  theme,
} from '../components/ui';
import { AddFromOtherModal } from '../components/AddFromOtherModal';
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
  const [text, setText] = useState('');
  const [importing, setImporting] = useState(false);
  const [menu, setMenu] = useState(false);
  const [editingFolder, setEditingFolder] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskItem | null>(null);
  const [draft, setDraft] = useState('');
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
              setDraft(t.text);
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
                    borderColor: '#72838B',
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
          </Pressable>
        </View>
      </View>
    );
  };
  return (
    <View style={styles.screen}>
      <View style={[styles.row, { padding: 20 }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Về danh sách"
          onPress={onBack}
          style={({ pressed }) => [
            styles.row,
            { minHeight: 48, paddingRight: 8 },
            pressed && styles.pressed,
          ]}
        >
          <ChevronLeft size={26} color="#FFFFFF" />
          <Text style={styles.text}>Danh sách</Text>
        </Pressable>
        <View style={{ flex: 1 }} />
        <Sun size={25} color="#DBF1F0" />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Thao tác thư mục"
          onPress={() => setMenu(true)}
          style={({ pressed }) => [
            styles.iconButton,
            pressed && styles.pressed,
          ]}
        >
          <MoreHorizontal size={28} color="#FFFFFF" />
        </Pressable>
      </View>
      <ScrollView
        keyboardDismissMode="on-drag"
        contentContainerStyle={[styles.content, { paddingTop: 4 }]}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={[styles.title, { fontSize: 32 }]}>{folder.name}</Text>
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
                pressed && styles.pressed,
              ]}
            >
              <ChevronDown size={20} color="#FFFFFF" />
              <Text style={styles.text}>Đã hoàn thành · {done.length}</Text>
            </Pressable>
            {showDone && done.map(renderTask)}
          </>
        )}
      </ScrollView>
      <View style={styles.dock}>
        {folder.isDefaultMyDay && (
          <Button
            label="＋ Thêm từ thư mục khác"
            onPress={() => setImporting(true)}
          />
        )}
        <View style={styles.row}>
          <TextInput
            accessibilityLabel="Công việc mới"
            placeholder="Thêm công việc…"
            placeholderTextColor="#A6BCC2"
            value={text}
            onChangeText={setText}
            style={[styles.input, { flex: 1, marginVertical: 0 }]}
            onSubmitEditing={() => {
              if (text.trim()) {
                addTask(id, text);
                setText('');
              }
            }}
            returnKeyType="done"
          />
          <Button
            variant="primary"
            label="Thêm"
            disabled={!text.trim()}
            onPress={() => {
              addTask(id, text);
              setText('');
            }}
          />
        </View>
      </View>
      {importing && <AddFromOtherModal onClose={() => setImporting(false)} />}
      {editingFolder && (
        <FolderFormModal
          folder={folder}
          onClose={() => setEditingFolder(false)}
        />
      )}
      {editingTask && (
        <Sheet
          title="Sửa công việc"
          onClose={() => setEditingTask(null)}
          footer={
            <Button
              variant="primary"
              label="Lưu thay đổi"
              disabled={!draft.trim()}
              onPress={() => {
                editTask(id, editingTask.id, draft);
                setEditingTask(null);
              }}
            />
          }
        >
          <TextInput
            accessibilityLabel="Nội dung công việc"
            multiline
            autoFocus
            value={draft}
            onChangeText={setDraft}
            style={styles.input}
          />
          <FieldError
            message={!draft.trim() ? 'Nhập nội dung công việc để lưu.' : ''}
          />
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
        </Sheet>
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
