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
import { Button, Sheet, styles } from '../components/ui';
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
    const backgroundColor = folder.isDefaultMyDay
      ? source?.color ?? '#FFFFFF'
      : folder.color;
    const index = active.findIndex(x => x.id === t.id);
    return (
      <View
        key={t.id}
        style={{
          backgroundColor,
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
            hitSlop={8}
            style={{
              width: 29,
              height: 29,
              borderRadius: 15,
              borderWidth: 2,
              borderColor: '#657B84',
              backgroundColor: t.isDone ? '#657B84' : 'transparent',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {t.isDone && <Check color="#FFFFFF" size={20} />}
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Sửa: ${t.text}`}
            onPress={() => {
              setEditingTask(t);
              setDraft(t.text);
            }}
            style={{ flex: 1 }}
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
                  color: t.isDone ? '#69767C' : '#1B3039',
                  fontSize: 18,
                  flex: 1,
                  textDecorationLine: t.isDone ? 'line-through' : 'none',
                }}
              >
                {t.text}
              </Text>
            </View>
            <Text style={{ color: '#64757D', marginTop: 5, fontSize: 13 }}>
              {source?.name ?? (folder.isDefaultMyDay ? 'My Day' : folder.name)}
            </Text>
          </Pressable>
        </View>
        <View
          style={[styles.row, { justifyContent: 'flex-end', marginTop: 10 }]}
        >
          {!t.isDone && (
            <>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Đưa lên: ${t.text}`}
                disabled={index === 0}
                onPress={() => move(id, t.id, -1)}
                hitSlop={5}
                style={{ padding: 6, opacity: index === 0 ? 0.25 : 1 }}
              >
                <ArrowUp size={18} color="#526973" />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Đưa xuống: ${t.text}`}
                disabled={index === active.length - 1}
                onPress={() => move(id, t.id, 1)}
                hitSlop={5}
                style={{
                  padding: 6,
                  opacity: index === active.length - 1 ? 0.25 : 1,
                }}
              >
                <ArrowDown size={18} color="#526973" />
              </Pressable>
            </>
          )}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Xóa: ${t.text}`}
            onPress={() =>
              confirm('Xóa công việc này?', () => deleteTask(id, t.id))
            }
            style={{ padding: 6 }}
          >
            <Trash2 size={17} color="#526973" />
          </Pressable>
        </View>
      </View>
    );
  };
  return (
    <View style={[styles.screen, { backgroundColor: '#285B63' }]}>
      <View style={[styles.row, { padding: 20 }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Về danh sách"
          onPress={onBack}
          style={styles.row}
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
          hitSlop={12}
        >
          <MoreHorizontal size={28} color="#FFFFFF" />
        </Pressable>
      </View>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: 4 }]}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={[styles.title, { fontSize: 38 }]}>{folder.name}</Text>
        <Text style={{ color: '#D8ECEE', fontSize: 17 }}>
          {new Date().toLocaleDateString('vi-VN', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
          })}
        </Text>
        <Text style={{ color: '#C7E1E2' }}>
          {done.length}/{tasks.length} hoàn thành
        </Text>
        {folder.isDefaultMyDay && (
          <Button
            label="＋ Thêm từ thư mục khác"
            onPress={() => setImporting(true)}
          />
        )}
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
              style={[styles.row, { paddingVertical: 12 }]}
            >
              <ChevronDown size={20} color="#FFFFFF" />
              <Text style={styles.text}>Đã hoàn thành · {done.length}</Text>
            </Pressable>
            {showDone && done.map(renderTask)}
          </>
        )}
      </ScrollView>
      <View style={[styles.row, { padding: 16, backgroundColor: '#183D44' }]}>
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
          label="Thêm"
          disabled={!text.trim()}
          onPress={() => {
            addTask(id, text);
            setText('');
          }}
        />
      </View>
      {importing && <AddFromOtherModal onClose={() => setImporting(false)} />}
      {editingFolder && (
        <FolderFormModal
          folder={folder}
          onClose={() => setEditingFolder(false)}
        />
      )}
      {editingTask && (
        <Sheet title="Sửa công việc" onClose={() => setEditingTask(null)}>
          <TextInput
            accessibilityLabel="Nội dung công việc"
            multiline
            autoFocus
            value={draft}
            onChangeText={setDraft}
            style={styles.input}
          />
          <Button
            label="Lưu thay đổi"
            disabled={!draft.trim()}
            onPress={() => {
              editTask(id, editingTask.id, draft);
              setEditingTask(null);
            }}
          />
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
