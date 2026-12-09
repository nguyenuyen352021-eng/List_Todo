import { PLANNED_ID, isSystemFolder } from '../services/planned';
import { dateKey, readDate } from '../services/tracking';
import { DueDayPicker } from '../components/DueDayPicker';
import React, { useRef, useState } from 'react';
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
  Info,
  Plus,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  MoreHorizontal,
  Trash2,
} from 'lucide-react-native';
import { useTasks } from '../context/TaskContext';
import { TaskItem } from '../types/task';
import {
  localDay,
  myDayTaskPriority,
  sortedTasks,
} from '../services/storageService';
import {
  isOverdue,
  isOverdueForOrdering,
  OVERDUE_ID,
} from '../services/overdue';
import { Button, IconButton, Sheet, styles, theme } from '../components/ui';
import { AddFromOtherModal } from '../components/AddFromOtherModal';
import { formatDueDay } from '../services/dueDay';
import { TaskFormModal } from '../components/TaskFormModal';
import { BulkDueDayModal } from '../components/BulkDueDayModal';
import { MoveTaskModal } from '../components/MoveTaskModal';
import { FolderFormModal } from '../components/FolderFormModal';
import { DraggableTaskCard } from '../components/DraggableTaskCard';
import { CardLayout, dragPlacement } from '../services/dragPlacement';
import { FolderDescriptionModal } from '../components/FolderDescriptionModal';
import { SystemFolderInfoModal } from '../components/SystemFolderInfoModal';
import { TrackingFolderScreen } from './TrackingFolderScreen';
export function FolderDetailScreen(props: { id: string; onBack: () => void }) {
  const { folders } = useTasks();
  const folder = folders.find(f => f.id === props.id);
  if (!folder) {
    return null;
  }
  return folder.type === 'tracking' && folder.schedule ? (
    <TrackingFolderScreen folder={folder} onBack={props.onBack} />
  ) : (
    <DefaultFolderDetailScreen {...props} />
  );
}
function DefaultFolderDetailScreen({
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
    updateSelectedTasks,
  } = useTasks();
  const folder = folders.find(f => f.id === id)!;
  const isPlanned = id === PLANNED_ID;
  const [dayOption, setDayOption] = useState<
    'yesterday' | 'today' | 'tomorrow' | 'custom'
  >('today');
  const [customDay, setCustomDay] = useState(localDay());
  const relativeDate = readDate(localDay());
  relativeDate.setDate(
    relativeDate.getDate() +
      (dayOption === 'yesterday' ? -1 : dayOption === 'tomorrow' ? 1 : 0),
  );
  const selectedDay =
    dayOption === 'custom' ? customDay : dateKey(relativeDate);
  const [editingPlannedDay, setEditingPlannedDay] = useState(localDay());
  const [creatingTask, setCreatingTask] = useState(false);
  const [importing, setImporting] = useState(false);
  const [menu, setMenu] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const [editingFolder, setEditingFolder] = useState(false);
  const [movingTask, setMovingTask] = useState<TaskItem | null>(null);
  const [editingTask, setEditingTask] = useState<TaskItem | null>(null);
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [bulkDialog, setBulkDialog] = useState<'move' | 'dueDay' | null>(null);
  const finishSelection = () => {
    setSelecting(false);
    setSelected([]);
    setBulkDialog(null);
  };
  const toggleSelection = (taskId: string) =>
    setSelected(ids =>
      ids.includes(taskId) ? ids.filter(x => x !== taskId) : [...ids, taskId],
    );
  const applyCompletion = (isDone: boolean) => {
    updateSelectedTasks(id, selected, { type: 'completion', isDone });
    finishSelection();
  };
  const [dragging, setDragging] = useState(false);
  const cardLayouts = useRef(new Map<string, CardLayout>());
  const [dropPreview, setDropPreview] =
    useState<ReturnType<typeof dragPlacement>>(null);
  const [showDone, setShowDone] = useState(true);
  const tasks = sortedTasks(
    isPlanned
      ? folder.tasks.filter(task => task.plannedDay === selectedDay)
      : folder.tasks,
    folder.isDefaultMyDay ? folders : undefined,
    folder.type,
    folder.manualTaskOrder,
  );
  const active = folder.manualTaskOrder ? tasks : tasks.filter(t => !t.isDone);
  const completedCount = tasks.filter(t => t.isDone).length;
  const done = folder.manualTaskOrder ? [] : tasks.filter(t => t.isDone);
  const removableIds = folder.isDefaultMyDay
    ? tasks
        .filter(
          t =>
            selected.includes(t.id) &&
            folders.some(f => f.id === t.sourceFolderId),
        )
        .map(t => t.id)
    : [];
  const canMove = (task: TaskItem, direction: number) => {
    const neighbor =
      active[active.findIndex(t => t.id === task.id) + direction];
    return (
      !!neighbor &&
      (folder.manualTaskOrder ||
        isOverdueForOrdering(task, localDay(), folder.type) ===
          isOverdueForOrdering(neighbor, localDay(), folder.type)) &&
      (folder.manualTaskOrder ||
        !folder.isDefaultMyDay ||
        myDayTaskPriority(task, folders) ===
          myDayTaskPriority(neighbor, folders))
    );
  };
  const findDrop = (task: TaskItem, offset: number) =>
    dragPlacement(
      active
        .filter(
          item =>
            (folder.manualTaskOrder ||
              isOverdueForOrdering(item, localDay(), folder.type) ===
                isOverdueForOrdering(task, localDay(), folder.type)) &&
            (folder.manualTaskOrder ||
              !folder.isDefaultMyDay ||
              myDayTaskPriority(item, folders) ===
                myDayTaskPriority(task, folders)),
        )
        .map(item => item.id),
      task.id,
      offset,
      cardLayouts.current,
    );
  const dropTask = (task: TaskItem, offset: number) => {
    const placement = findDrop(task, offset);
    if (!placement) {
      return;
    }
    const from = active.findIndex(item => item.id === task.id);
    const target = active.findIndex(item => item.id === placement.targetId);
    const direction = target > from ? 1 : -1;
    for (let step = 0; step < Math.abs(target - from); step++) {
      move(id, task.id, direction);
    }
  };
  const confirm = (title: string, action: () => void) =>
    Alert.alert(title, 'Thao tác này không thể hoàn tác.', [
      { text: 'Hủy', style: 'cancel' },
      { text: 'Xóa', style: 'destructive', onPress: action },
    ]);
  const renderTask = (t: TaskItem, index: number) => {
    const source = folders.find(f => f.id === t.sourceFolderId);
    const daily =
      (t.taskType ?? (folder.type === 'daily' ? 'daily' : 'normal')) ===
      'daily';
    const showOverdueWarning = id === OVERDUE_ID || !daily;
    const expired = showOverdueWarning && isOverdue(t, localDay());
    return (
      <DraggableTaskCard
        key={t.id}
        onDelete={selecting ? undefined : () => deleteTask(id, t.id)}
        disabled={selecting || t.isDone}
        onDraggingChange={isDragging => {
          setDragging(isDragging);
          setDropPreview(isDragging ? findDrop(t, 0) : null);
        }}
        onDragMove={offset => setDropPreview(findDrop(t, offset))}
        onDrop={offset => dropTask(t, offset)}
        onMeasure={(y, height) => cardLayouts.current.set(t.id, { y, height })}
        previewOffset={dropPreview?.shifts.get(t.id) ?? 0}
        style={{
          flexDirection: 'column',
          alignItems: 'stretch',
          borderWidth: 0,
          backgroundColor:
            selecting && selected.includes(t.id)
              ? theme.selected
              : expired || (folder.isDefaultMyDay && !source && !daily)
              ? '#FADBD8'
              : theme.card,
          borderLeftWidth: 3,
          borderLeftColor: source?.color ?? folder.color,
          borderRadius: 15,
          padding: 16,
          marginBottom: 8,
        }}
      >
        {beginDrag => (
          <View style={styles.row}>
            <Pressable
              accessibilityRole="checkbox"
              accessibilityLabel={`${selecting ? 'Chọn' : 'Hoàn thành'}: ${
                t.text
              }`}
              accessibilityState={{
                checked: selecting ? selected.includes(t.id) : t.isDone,
              }}
              onPress={() =>
                selecting ? toggleSelection(t.id) : toggle(id, t.id)
              }
              style={({ pressed }) => [
                styles.iconButton,
                pressed && styles.pressed,
              ]}
            >
              <View
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: selecting ? 6 : 12,
                  borderWidth: 2,
                  borderColor: theme.accent,
                  backgroundColor: (
                    selecting ? selected.includes(t.id) : t.isDone
                  )
                    ? theme.accent
                    : 'transparent',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {(selecting ? selected.includes(t.id) : t.isDone) && (
                  <Check color={theme.accentInk} size={16} />
                )}
              </View>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onLongPress={beginDrag}
              delayLongPress={350}
              accessibilityLabel={`${selecting ? 'Chọn công việc' : 'Sửa'}: ${
                t.text
              }`}
              onPress={() => {
                if (selecting) {
                  toggleSelection(t.id);
                } else {
                  setEditingPlannedDay(t.plannedDay ?? selectedDay);
                  setEditingTask(t);
                }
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
                  {index + 1}. {t.text}
                </Text>
              </View>
              <Text style={{ color: theme.muted, marginTop: 5, fontSize: 14 }}>
                {(t.taskType ??
                  (folder.type === 'daily' ? 'daily' : 'normal')) === 'daily'
                  ? 'daily · '
                  : ''}
                {source?.name ??
                  (folder.isDefaultMyDay ? 'My Day' : folder.name)}
              </Text>
              {!!t.plannedDay && !isPlanned && (
                <Text style={styles.muted}>
                  Ngày thực hiện: {formatDueDay(t.plannedDay)}
                </Text>
              )}
              {!!t.dueDay && (
                <View style={[styles.row, { marginTop: 6 }]}>
                  <CalendarDays size={16} color={theme.accent} />
                  <Text style={[styles.muted, { color: theme.accent }]}>
                    Đến hạn: {formatDueDay(t.dueDay)}
                  </Text>
                </View>
              )}
              {showOverdueWarning && !!t.missedDays?.length && (
                <Text style={{ color: theme.danger, marginTop: 6 }}>
                  Bạn đã không thực hiện task này vào ngày{' '}
                  {t.missedDays.map(day => formatDueDay(day)).join(', ')}.
                </Text>
              )}
              {expired && (
                <Text
                  style={{
                    color: theme.danger,
                    fontWeight: '700',
                    marginTop: 6,
                  }}
                >
                  Hết hạn
                </Text>
              )}
            </Pressable>
          </View>
        )}
      </DraggableTaskCard>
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
      <View
        style={[
          styles.content,
          { paddingTop: 12, paddingBottom: 0 },
          folder.isDefaultMyDay && screenStyles.wallpaperHeader,
        ]}
      >
        <View style={screenStyles.navigationHeader}>
          {!folder.isDefaultMyDay && (
            <View style={screenStyles.navigationSide}>
              <IconButton label="Về danh sách" onPress={onBack}>
                <ChevronLeft size={24} color={theme.text} />
              </IconButton>
            </View>
          )}
          <Text
            accessibilityRole="header"
            numberOfLines={1}
            ellipsizeMode="tail"
            style={[
              styles.title,
              screenStyles.navigationTitle,
              folder.isDefaultMyDay && screenStyles.myDayTitle,
            ]}
          >
            {folder.name}
          </Text>
          <View style={screenStyles.navigationActions}>
            {(isSystemFolder(folder) || !!folder.description?.trim()) && (
              <IconButton
                label={`Thông tin thư mục ${folder.name}`}
                onPress={() => setShowInfo(true)}
              >
                <Info size={22} color={theme.accent} />
              </IconButton>
            )}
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
        </View>
      </View>
      <ScrollView
        scrollEnabled={!dragging}
        keyboardDismissMode="on-drag"
        contentContainerStyle={[styles.content, { paddingTop: 12 }]}
        keyboardShouldPersistTaps="handled"
      >
        <View
          style={
            folder.isDefaultMyDay ? screenStyles.wallpaperHeader : undefined
          }
        >
          {isPlanned && (
            <View style={{ gap: 8 }}>
              <Text style={styles.text}>Ngày thực hiện</Text>
              <View style={[styles.row, { flexWrap: 'wrap' }]}>
                {(
                  [
                    ['yesterday', 'Yesterday'],
                    ['today', 'Today'],
                    ['tomorrow', 'Tomorrow'],
                    ['custom', 'Chọn ngày bất kỳ'],
                  ] as const
                ).map(([option, label]) => (
                  <Button
                    key={option}
                    label={label}
                    variant={dayOption === option ? 'primary' : 'secondary'}
                    onPress={() => {
                      setDayOption(option);
                      finishSelection();
                    }}
                  />
                ))}
              </View>
              {dayOption === 'custom' && (
                <DueDayPicker
                  label="Ngày thực hiện"
                  value={customDay}
                  onChange={day => {
                    setCustomDay(day);
                    finishSelection();
                  }}
                />
              )}
              <Text style={styles.muted}>
                Ngày thực hiện: {formatDueDay(selectedDay)}
              </Text>
            </View>
          )}
          {folder.type === 'daily' && (
            <Text style={styles.muted}>
              Hoàn thành mỗi ngày. Task trong thư mục này tự bỏ check khi sang
              ngày mới; ngày bỏ lỡ được ghi vào Task quá hạn.
            </Text>
          )}
          <View style={screenStyles.headerSummary}>
            <Text style={[screenStyles.summaryText, screenStyles.summaryDate]}>
              {(isPlanned
                ? readDate(selectedDay)
                : new Date()
              ).toLocaleDateString('vi-VN', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
              })}
            </Text>
            <Text style={screenStyles.summaryText}>
              {completedCount}/{tasks.length} hoàn thành
            </Text>
          </View>
        </View>
        {!!tasks.length && (
          <View style={[styles.row, { flexWrap: 'wrap' }]}>
            {selecting ? (
              <>
                <Text accessibilityLiveRegion="polite" style={styles.text}>
                  Đã chọn {selected.length}/{tasks.length}
                </Text>
                <Button
                  label={
                    selected.length === tasks.length
                      ? 'Bỏ chọn tất cả'
                      : 'Chọn tất cả'
                  }
                  onPress={() => {
                    setSelected(
                      selected.length === tasks.length
                        ? []
                        : tasks.map(t => t.id),
                    );
                    setShowDone(true);
                  }}
                />
                <Button label="Hủy chọn" onPress={finishSelection} />
              </>
            ) : (
              <Button
                label="Chọn nhiều"
                onPress={() => {
                  setSelecting(true);
                  setShowDone(true);
                }}
              />
            )}
          </View>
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
          {dropPreview && (
            <View
              pointerEvents="none"
              accessibilityLabel="Vị trí thả công việc"
              style={[
                screenStyles.dropTarget,
                { top: dropPreview.top, height: dropPreview.height },
              ]}
            />
          )}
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
              <ChevronDown
                size={20}
                color={folder.isDefaultMyDay ? theme.accent : theme.text}
              />
              <Text
                style={[
                  styles.text,
                  folder.isDefaultMyDay && screenStyles.completedTitle,
                ]}
              >
                Đã hoàn thành · {done.length}
              </Text>
            </Pressable>
            {showDone &&
              done.map((task, index) =>
                renderTask(task, active.length + index),
              )}
          </>
        )}
      </ScrollView>
      {selecting && (
        <View style={styles.dock}>
          <View style={[styles.row, { flexWrap: 'wrap' }]}>
            <Button
              label="Hoàn thành"
              disabled={!selected.length}
              onPress={() => applyCompletion(true)}
            />
            <Button
              label="Bỏ hoàn thành"
              disabled={!selected.length}
              onPress={() => applyCompletion(false)}
            />
            {id !== OVERDUE_ID && (
              <Button
                label="Di chuyển"
                disabled={!selected.length}
                onPress={() => setBulkDialog('move')}
              />
            )}
            <Button
              label="Ngày đến hạn"
              disabled={!selected.length}
              onPress={() => setBulkDialog('dueDay')}
            />
            {folder.isDefaultMyDay && (
              <Button
                label="Gỡ khỏi thư mục"
                disabled={!removableIds.length}
                onPress={() => {
                  updateSelectedTasks(id, removableIds, { type: 'delete' });
                  finishSelection();
                }}
              />
            )}
            <Button
              label="Xóa"
              variant="danger"
              disabled={!selected.length}
              onPress={() =>
                confirm(`Xóa ${selected.length} công việc đã chọn?`, () => {
                  updateSelectedTasks(id, selected, { type: 'delete' });
                  finishSelection();
                })
              }
            />
          </View>
        </View>
      )}
      {bulkDialog === 'move' && (
        <MoveTaskModal
          tasks={tasks.filter(t => selected.includes(t.id))}
          sourceId={id}
          onClose={() => setBulkDialog(null)}
          onMoved={finishSelection}
        />
      )}
      {bulkDialog === 'dueDay' && (
        <BulkDueDayModal
          count={selected.length}
          onClose={() => setBulkDialog(null)}
          onSave={dueDay => {
            updateSelectedTasks(id, selected, { type: 'dueDay', dueDay });
            finishSelection();
          }}
        />
      )}
      {creatingTask && (
        <TaskFormModal
          initialPosition={tasks.length + 1}
          onClose={() => setCreatingTask(false)}
          onSave={(text, dueDay, taskType, position) => {
            addTask(
              id,
              text,
              dueDay,
              undefined,
              isPlanned ? selectedDay : undefined,
              taskType,
              position,
            );
            setCreatingTask(false);
          }}
        >
          {isPlanned && (
            <Text style={styles.text}>
              Ngày thực hiện: {formatDueDay(selectedDay)}
            </Text>
          )}
        </TaskFormModal>
      )}
      {importing && <AddFromOtherModal onClose={() => setImporting(false)} />}
      {editingFolder && (
        <FolderFormModal
          folder={folder}
          onClose={() => setEditingFolder(false)}
        />
      )}
      {movingTask && (
        <MoveTaskModal
          task={movingTask}
          sourceId={id}
          onClose={() => setMovingTask(null)}
        />
      )}
      {editingTask && (
        <TaskFormModal
          task={editingTask}
          initialPosition={tasks.findIndex(t => t.id === editingTask.id) + 1}
          defaultTaskType={folder.type === 'daily' ? 'daily' : 'normal'}
          onClose={() => setEditingTask(null)}
          onSave={(text, dueDay, taskType, position) => {
            editTask(
              id,
              editingTask.id,
              text,
              dueDay,
              isPlanned ? editingPlannedDay : undefined,
              taskType,
              position,
            );
            setEditingTask(null);
          }}
        >
          {isPlanned && (
            <>
              <Text style={styles.text}>Ngày thực hiện</Text>
              <DueDayPicker
                label="Ngày thực hiện"
                value={editingPlannedDay}
                onChange={setEditingPlannedDay}
              />
            </>
          )}
          {id !== OVERDUE_ID && (
            <Button
              label="Di chuyển tới thư mục"
              onPress={() => {
                setMovingTask(editingTask);
                setEditingTask(null);
              }}
            />
          )}
          <View style={[styles.row, { marginTop: 16, flexWrap: 'wrap' }]}>
            {!editingTask.isDone && (
              <>
                <IconButton
                  label="Đưa lên"
                  disabled={!canMove(editingTask, -1)}
                  onPress={() => move(id, editingTask.id, -1)}
                >
                  <ArrowUp color={theme.accent} size={20} />
                </IconButton>
                <IconButton
                  label="Đưa xuống"
                  disabled={!canMove(editingTask, 1)}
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
      {showInfo && isSystemFolder(folder) && (
        <SystemFolderInfoModal
          folder={folder}
          onClose={() => setShowInfo(false)}
        />
      )}
      {showInfo && !isSystemFolder(folder) && !!folder.description?.trim() && (
        <FolderDescriptionModal
          folder={folder}
          onClose={() => setShowInfo(false)}
        />
      )}
      {menu && (
        <Sheet title="Thao tác thư mục" onClose={() => setMenu(false)}>
          <View style={{ gap: 8 }}>
            <Button
              label="Hoàn thành tất cả"
              onPress={() => {
                if (isPlanned) {
                  updateSelectedTasks(
                    id,
                    tasks.map(t => t.id),
                    { type: 'completion', isDone: true },
                  );
                } else {
                  bulk(id, 'done');
                }
                setMenu(false);
              }}
            />
            <Button
              label="Bỏ tích tất cả"
              onPress={() => {
                if (isPlanned) {
                  updateSelectedTasks(
                    id,
                    tasks.map(t => t.id),
                    { type: 'completion', isDone: false },
                  );
                } else {
                  bulk(id, 'reset');
                }
                setMenu(false);
              }}
            />
            <Button
              variant="danger"
              label="Xóa các mục đã xong"
              disabled={!completedCount}
              onPress={() => {
                setMenu(false);
                confirm('Xóa các mục đã xong?', () =>
                  isPlanned
                    ? updateSelectedTasks(
                        id,
                        done.map(t => t.id),
                        { type: 'delete' },
                      )
                    : bulk(id, 'delete'),
                );
              }}
            />
            {!isSystemFolder(folder) && (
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
  dropTarget: {
    position: 'absolute',
    left: 0,
    right: 0,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderRadius: 15,
    borderColor: theme.accent,
    backgroundColor: theme.selected,
    zIndex: 1,
  },
  navigationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
  },
  navigationSide: { width: 96, flexDirection: 'row' },
  navigationTitle: {
    flex: 1,
    minWidth: 0,
    fontSize: 18,
    textAlign: 'center',
  },
  myDayTitle: { textAlign: 'left', fontSize: 24 },
  navigationActions: { flexDirection: 'row', alignItems: 'center' },
  headerSummary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 8,
    marginBottom: 12,
  },
  summaryText: { color: theme.muted, fontSize: 13 },
  summaryDate: { flexShrink: 1 },
  wallpaper: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
  wallpaperHeader: {
    backgroundColor: theme.panel,
    padding: 12,
    borderRadius: 18,
    gap: 12,
  },
  completedTitle: { color: theme.accent, fontWeight: '700' },
  completedHeader: {
    backgroundColor: '#EAC6A5',
    borderWidth: 1,
    borderColor: '#B7865D',
    paddingHorizontal: 12,
    borderRadius: 14,
  },
});
