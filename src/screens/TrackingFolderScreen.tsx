import React, { useRef, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  ArrowUp,
  ArrowRight,
  CalendarDays,
  ArrowDown,
  Check,
  ChevronLeft,
  MoreHorizontal,
  Info,
  Plus,
} from 'lucide-react-native';
import { useTasks } from '../context/TaskContext';
import { Folder, TaskItem } from '../types/task';
import { formatDueDay } from '../services/dueDay';
import { localDay } from '../services/storageService';
import { readDate, trackingDays } from '../services/tracking';
import { Button, IconButton, Sheet, styles, theme } from '../components/ui';
import { TaskFormModal } from '../components/TaskFormModal';
import { DraggableTaskCard } from '../components/DraggableTaskCard';
import { FolderDescriptionModal } from '../components/FolderDescriptionModal';
import { FolderFormModal } from '../components/FolderFormModal';

export function TrackingFolderScreen({
  folder,
  onBack,
}: {
  folder: Folder;
  onBack: () => void;
}) {
  const { addTask, editTask, toggle, deleteTask, deleteFolder, moveTracking } =
    useTasks();
  const [dragging, setDragging] = useState(false);
  const cardLayouts = useRef(new Map<string, { y: number; height: number }>());
  const [dropPreview, setDropPreview] = useState<{
    taskId: string;
    column: number;
    top: number;
    height: number;
    shifts: Map<string, number>;
  } | null>(null);
  const findDropTarget = (task: TaskItem, offset: number) => {
    const column = folder.tasks
      .filter(item => item.trackingDay === task.trackingDay)
      .sort((a, b) => a.order - b.order);
    const from = column.findIndex(item => item.id === task.id);
    const layout = cardLayouts.current.get(task.id);
    if (!layout || from < 0) {
      return;
    }
    const center = layout.y + layout.height / 2 + offset;
    let target = from;
    column.forEach((item, index) => {
      const other = cardLayouts.current.get(item.id);
      if (!other) {
        return;
      }
      const midpoint = other.y + other.height / 2;
      if (index > from && center > midpoint) {
        target = Math.max(target, index);
      }
      if (index < from && center < midpoint) {
        target = Math.min(target, index);
      }
    });
    return { column, from, target, layout };
  };
  const previewDrop = (task: TaskItem, offset: number) => {
    const result = findDropTarget(task, offset);
    if (!result) {
      return;
    }
    const { column, from, target, layout } = result;
    const targetLayout = cardLayouts.current.get(column[target].id)!;
    const shifts = new Map<string, number>();
    const distance = layout.height + 8;
    column.forEach((item, index) => {
      if (index > from && index <= target) {
        shifts.set(item.id, -distance);
      }
      if (index < from && index >= target) {
        shifts.set(item.id, distance);
      }
    });
    setDropPreview({
      taskId: task.id,
      column: task.trackingDay!,
      height: layout.height,
      top:
        target > from
          ? targetLayout.y + targetLayout.height - layout.height
          : targetLayout.y,
      shifts,
    });
  };
  const dropTask = (task: TaskItem, offset: number) => {
    const result = findDropTarget(task, offset);
    if (!result) {
      return;
    }
    const { from, target } = result;
    const direction = target > from ? 1 : -1;
    for (let step = 0; step < Math.abs(target - from); step++) {
      moveTracking(folder.id, task.id, direction);
    }
  };
  const [addingDay, setAddingDay] = useState<number | null>(null);
  const [editing, setEditing] = useState<TaskItem | null>(null);
  const [menu, setMenu] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const [editingFolder, setEditingFolder] = useState(false);
  const schedule = folder.schedule!;
  const isWeekly = schedule.mode === 'week';
  const ended = schedule.mode === 'range' && localDay() > schedule.endDate;
  const days = trackingDays(schedule);
  const editingColumn = editing
    ? folder.tasks
        .filter(task => task.trackingDay === editing.trackingDay)
        .sort((a, b) => a.order - b.order)
    : [];
  const editingIndex = editingColumn.findIndex(task => task.id === editing?.id);
  return (
    <View style={styles.screen}>
      <View
        style={[
          styles.content,
          { paddingBottom: 8 },
          isWeekly && screenStyles.compactHeader,
        ]}
      >
        <View style={styles.row}>
          <IconButton label="Về danh sách" onPress={onBack}>
            <ChevronLeft color={theme.text} size={24} />
          </IconButton>
          <Text
            accessibilityRole="header"
            numberOfLines={1}
            ellipsizeMode="tail"
            style={[
              styles.title,
              { flex: 1 },
              isWeekly && screenStyles.centeredTitle,
            ]}
          >
            {folder.name}
          </Text>
          {!!folder.description?.trim() && (
            <IconButton
              label={`Thông tin thư mục ${folder.name}`}
              onPress={() => setShowInfo(true)}
            >
              <Info color={theme.accent} size={22} />
            </IconButton>
          )}
          <IconButton label="Thao tác thư mục" onPress={() => setMenu(true)}>
            <MoreHorizontal color={theme.text} size={24} />
          </IconButton>
        </View>
        <View style={screenStyles.scheduleCard}>
          <View style={screenStyles.scheduleHeading}>
            <CalendarDays color={theme.accent} size={18} />
            <Text style={screenStyles.scheduleLabel}>Thời gian theo dõi</Text>
            {ended && (
              <View style={screenStyles.endedBadge}>
                <Text style={screenStyles.endedText}>Đã kết thúc</Text>
              </View>
            )}
          </View>
          <View style={screenStyles.scheduleDates}>
            <View style={screenStyles.dateEndpoint}>
              <Text style={screenStyles.dateCaption}>Bắt đầu</Text>
              <Text style={screenStyles.dateValue}>
                {formatDueDay(schedule.startDate)}
              </Text>
            </View>
            <View style={screenStyles.dateEndpoint}>
              <Text style={screenStyles.dateCaption}>Kết thúc</Text>
              <Text style={screenStyles.dateValue}>
                {formatDueDay(schedule.endDate)}
              </Text>
            </View>
          </View>
        </View>
        <Text style={[styles.muted, isWeekly && screenStyles.helperText]}>
          {schedule.mode === 'range'
            ? 'Khoảng ngày cố định, không lặp lại.'
            : schedule.mode === 'week'
            ? 'Tự bỏ check tất cả task khi bắt đầu tuần mới.'
            : 'Tự bỏ tích khi sang tháng mới.'}
        </Text>
        {!ended && (
          <Text style={[styles.muted, isWeekly && screenStyles.helperText]}>
            Nhấn giữ task rồi kéo lên/xuống và thả để sắp xếp vị trí.
          </Text>
        )}
      </View>
      <ScrollView
        horizontal
        scrollEnabled={!dragging}
        contentContainerStyle={{ paddingHorizontal: 16 }}
      >
        <ScrollView
          scrollEnabled={!dragging}
          nestedScrollEnabled
          contentContainerStyle={{
            flexDirection: 'row',
            alignItems: 'stretch',
            paddingBottom: 32,
          }}
        >
          {days.map((day, index) => (
            <View
              key={day}
              style={{
                width: 260,
                borderWidth: 1,
                borderColor: theme.border,
                padding: 10,
              }}
            >
              <View style={[styles.row, { minHeight: 60 }]}>
                <Text style={[styles.text, { flex: 1, fontWeight: '700' }]}>
                  {readDate(day).toLocaleDateString('vi-VN', {
                    day: '2-digit',
                    month: '2-digit',
                    year: 'numeric',
                    weekday: 'long',
                  })}
                </Text>
                <IconButton
                  label={`Thêm task ngày ${day}`}
                  disabled={ended}
                  onPress={() => setAddingDay(index)}
                >
                  <Plus color={theme.accent} size={24} />
                </IconButton>
              </View>
              {folder.tasks
                .filter(task => task.trackingDay === index)
                .sort((a, b) => a.order - b.order)
                .map((task, taskIndex) => (
                  <DraggableTaskCard
                    key={task.id}
                    onDelete={() => deleteTask(folder.id, task.id)}
                    disabled={ended}
                    onDraggingChange={active => {
                      setDragging(active);
                      if (active) {
                        previewDrop(task, 0);
                      } else {
                        setDropPreview(null);
                      }
                    }}
                    onDragMove={offset => previewDrop(task, offset)}
                    previewOffset={dropPreview?.shifts.get(task.id) ?? 0}
                    onMeasure={(y, height) =>
                      cardLayouts.current.set(task.id, { y, height })
                    }
                    onDrop={offset => dropTask(task, offset)}
                  >
                    {beginDrag => (
                      <>
                        <Pressable
                          accessibilityRole="checkbox"
                          accessibilityLabel={`Hoàn thành: ${task.text}`}
                          accessibilityState={{ checked: task.isDone }}
                          disabled={ended}
                          onPress={() => toggle(folder.id, task.id)}
                          style={styles.iconButton}
                        >
                          <View
                            style={{
                              width: 24,
                              height: 24,
                              borderWidth: 2,
                              borderColor: theme.accent,
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                          >
                            {task.isDone && (
                              <Check size={18} color={theme.accent} />
                            )}
                          </View>
                        </Pressable>
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={`Sửa: ${task.text}`}
                          disabled={ended}
                          onPress={() => setEditing(task)}
                          onLongPress={beginDrag}
                          delayLongPress={350}
                          style={{
                            flex: 1,
                            minHeight: 48,
                            justifyContent: 'center',
                          }}
                        >
                          <Text
                            style={[
                              styles.text,
                              {
                                textDecorationLine: task.isDone
                                  ? 'line-through'
                                  : 'none',
                              },
                            ]}
                          >
                            {taskIndex + 1}. {task.text}
                          </Text>
                          {task.taskType === 'daily' && (
                            <Text style={styles.muted}>
                              daily · {folder.name}
                            </Text>
                          )}
                        </Pressable>
                      </>
                    )}
                  </DraggableTaskCard>
                ))}
              {dropPreview?.column === index && (
                <View
                  pointerEvents="none"
                  accessibilityLabel="Vị trí thả công việc"
                  style={{
                    position: 'absolute',
                    left: 10,
                    right: 10,
                    top: dropPreview.top,
                    height: dropPreview.height,
                    borderWidth: 2,
                    borderStyle: 'dashed',
                    borderRadius: 18,
                    borderColor: theme.accent,
                    backgroundColor: theme.selected,
                    zIndex: 1,
                  }}
                />
              )}
            </View>
          ))}
        </ScrollView>
      </ScrollView>
      {addingDay !== null && (
        <TaskFormModal
          hideDueDay
          initialPosition={
            folder.tasks.filter(t => t.trackingDay === addingDay).length + 1
          }
          onClose={() => setAddingDay(null)}
          onSave={(text, dueDay, taskType, position) => {
            addTask(
              folder.id,
              text,
              null,
              addingDay,
              undefined,
              taskType,
              position,
            );
            setAddingDay(null);
          }}
        />
      )}
      {editing && (
        <TaskFormModal
          hideDueDay
          task={editing}
          initialPosition={editingIndex + 1}
          onClose={() => setEditing(null)}
          onSave={(text, dueDay, taskType, position) => {
            editTask(
              folder.id,
              editing.id,
              text,
              undefined,
              undefined,
              taskType,
              position,
            );
            setEditing(null);
          }}
        >
          <View style={[styles.row, { marginBottom: 12 }]}>
            <IconButton
              label="Di chuyển lên trong cột"
              disabled={ended || editingIndex <= 0}
              onPress={() => moveTracking(folder.id, editing.id, -1)}
            >
              <ArrowUp color={theme.accent} size={22} />
            </IconButton>
            <IconButton
              label="Di chuyển xuống trong cột"
              disabled={
                ended ||
                editingIndex < 0 ||
                editingIndex >= editingColumn.length - 1
              }
              onPress={() => moveTracking(folder.id, editing.id, 1)}
            >
              <ArrowDown color={theme.accent} size={22} />
            </IconButton>
            <Text style={styles.muted}>
              Vị trí {editingIndex + 1}/{editingColumn.length}
            </Text>
          </View>
          <Button
            label="Xóa công việc"
            variant="danger"
            onPress={() =>
              Alert.alert('Xóa công việc này?', '', [
                { text: 'Hủy', style: 'cancel' },
                {
                  text: 'Xóa',
                  style: 'destructive',
                  onPress: () => {
                    deleteTask(folder.id, editing.id);
                    setEditing(null);
                  },
                },
              ])
            }
          />
        </TaskFormModal>
      )}
      {editingFolder && (
        <FolderFormModal
          folder={folder}
          onClose={() => setEditingFolder(false)}
        />
      )}
      {showInfo && !!folder.description?.trim() && (
        <FolderDescriptionModal
          folder={folder}
          onClose={() => setShowInfo(false)}
        />
      )}
      {menu && (
        <Sheet title="Thao tác thư mục" onClose={() => setMenu(false)}>
          <Button
            label="Sửa thư mục"
            onPress={() => {
              setMenu(false);
              setEditingFolder(true);
            }}
          />
          <Button
            label="Xóa thư mục"
            variant="danger"
            onPress={() =>
              Alert.alert(
                `Xóa thư mục “${folder.name}”?`,
                'Thao tác này không thể hoàn tác.',
                [
                  { text: 'Hủy', style: 'cancel' },
                  {
                    text: 'Xóa',
                    style: 'destructive',
                    onPress: () => {
                      onBack();
                      deleteFolder(folder.id);
                    },
                  },
                ],
              )
            }
          />
        </Sheet>
      )}
    </View>
  );
}

const screenStyles = StyleSheet.create({
  dayHeader: {
    minHeight: 72,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 12,
    backgroundColor: theme.selected,
    borderRadius: 12,
    borderBottomWidth: 3,
    borderBottomColor: theme.accent,
  },
  dayLabel: {
    flex: 1,
    color: theme.accent,
    fontSize: 18,
    lineHeight: 26,
    fontWeight: '800',
  },
  compactHeader: { paddingTop: 8, paddingHorizontal: 16, gap: 4 },
  centeredTitle: { minWidth: 0, fontSize: 18, textAlign: 'center' },
  helperText: { fontSize: 12, lineHeight: 18 },
  scheduleCard: {
    padding: 14,
    gap: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: theme.border,
    backgroundColor: theme.surface,
  },
  scheduleHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  scheduleLabel: { color: theme.muted, fontSize: 13, fontWeight: '600' },
  scheduleDates: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  dateEndpoint: { flex: 1, gap: 4 },
  dateCaption: { color: theme.muted, fontSize: 12 },
  dateValue: {
    color: theme.text,
    fontSize: 17,
    lineHeight: 24,
    fontWeight: '700',
  },
  endedBadge: {
    backgroundColor: theme.selected,
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  endedText: { color: theme.danger, fontSize: 11, fontWeight: '700' },
});
