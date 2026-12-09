import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import {
  ArrowUp,
  CalendarDays,
  ArrowDown,
  Check,
  ChevronLeft,
  MoreHorizontal,
  Info,
  Plus,
  Trash2,
} from 'lucide-react-native';
import { useTasks } from '../context/TaskContext';
import { Folder, TaskItem } from '../types/task';
import { formatDueDay } from '../services/dueDay';
import { localDay } from '../services/storageService';
import { readDate, trackingColumns } from '../services/tracking';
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
  const {
    addTask,
    editTask,
    toggle,
    deleteTask,
    deleteFolder,
    moveTracking,
    transferTracking,
    copyTracking,
    deleteTrackingColumn,
    updateSelectedTasks,
  } = useTasks();
  const { fontScale, height: windowHeight } = useWindowDimensions();
  const columnHeight = Math.max(
    Math.ceil(82 * fontScale + 24) + 120,
    windowHeight * 0.7,
  );
  const headerHeight = Math.max(110, Math.ceil(82 * fontScale + 24));
  const [dragging, setDragging] = useState(false);
  const horizontalScroll = useRef<React.ElementRef<typeof ScrollView>>(null);
  const scrollX = useRef(0);
  const viewport = useRef({ x: 0, width: 0 });
  const dragStartScroll = useRef(0);
  const dragGesture = useRef<{
    task: TaskItem;
    dy: number;
    dx: number;
    pageX: number;
  } | null>(null);
  const [dragScrollOffset, setDragScrollOffset] = useState(0);
  const cardLayouts = useRef(new Map<string, { y: number; height: number }>());
  const [dropPreview, setDropPreview] = useState<{
    taskId: string;
    column: number;
    top: number;
    height: number;
    shifts: Map<string, number>;
  } | null>(null);
  const columnScrollOffsets = useRef(new Map<number, number>());
  const findDropTarget = (task: TaskItem, offset: number, dx = 0) => {
    const layout = cardLayouts.current.get(task.id);
    if (!layout || task.trackingDay === undefined) return;
    const visible = trackingColumns(folder.schedule!);
    const sourcePosition = visible.findIndex(
      column => column.index === task.trackingDay,
    );
    if (sourcePosition < 0) return;
    const targetPosition = Math.floor((sourcePosition * 260 + 130 + dx) / 260);
    const day = visible[targetPosition]?.index;
    if (day === undefined) return;
    const column = folder.tasks
      .filter(item => item.trackingDay === day && item.id !== task.id)
      .sort((a, b) => a.order - b.order);
    const center =
      layout.y +
      layout.height / 2 +
      offset -
      (columnScrollOffsets.current.get(task.trackingDay) ?? 0) +
      (columnScrollOffsets.current.get(day) ?? 0);
    const target = column.filter(item => {
      const other = cardLayouts.current.get(item.id);
      return other && center > other.y + other.height / 2;
    }).length;
    const previous =
      target > 0 ? cardLayouts.current.get(column[target - 1].id) : undefined;
    const top = previous ? previous.y + previous.height + 8 : 0;
    return { column, target, layout, day, top };
  };
  const previewDrop = (task: TaskItem, offset: number, dx = 0) => {
    const result = findDropTarget(task, offset, dx);
    if (!result) {
      setDropPreview(null);
      return;
    }
    const { column, target, layout, day, top } = result;
    const shifts = new Map<string, number>();
    const from = folder.tasks
      .filter(item => item.trackingDay === task.trackingDay)
      .sort((a, b) => a.order - b.order)
      .findIndex(item => item.id === task.id);
    if (day === task.trackingDay) {
      column.forEach((item, index) => {
        if (index < from && index >= target)
          shifts.set(item.id, layout.height + 8);
        if (index >= from && index < target)
          shifts.set(item.id, -(layout.height + 8));
      });
    } else {
      column
        .slice(target)
        .forEach(item => shifts.set(item.id, layout.height + 8));
    }
    // Existing cards after the source close its gap in the preview.
    const adjustedTop =
      day === task.trackingDay && target > from ? top - layout.height - 8 : top;
    setDropPreview({
      taskId: task.id,
      column: day,
      height: layout.height,
      top: adjustedTop,
      shifts,
    });
  };
  const dropTask = (task: TaskItem, offset: number, dx = 0) => {
    const result = findDropTarget(task, offset, dx);
    if (result) transferTracking(folder.id, task.id, result.day, result.target);
  };
  const autoScrollTick = useRef(() => {});
  autoScrollTick.current = () => {
    const gesture = dragGesture.current;
    if (!gesture || !viewport.current.width) return;
    const relativeX = gesture.pageX - viewport.current.x;
    const direction =
      relativeX < 48 ? -1 : relativeX > viewport.current.width - 48 ? 1 : 0;
    if (!direction) return;
    const max = Math.max(
      0,
      trackingColumns(folder.schedule!).length * 260 +
        32 -
        viewport.current.width,
    );
    const next = Math.max(0, Math.min(max, scrollX.current + direction * 16));
    if (next === scrollX.current) return;
    scrollX.current = next;
    horizontalScroll.current?.scrollTo({ x: next, animated: false });
    const delta = next - dragStartScroll.current;
    setDragScrollOffset(delta);
    previewDrop(gesture.task, gesture.dy, gesture.dx + delta);
  };
  useEffect(() => {
    if (!dragging) return;
    const timer = setInterval(() => autoScrollTick.current(), 32);
    return () => clearInterval(timer);
  }, [dragging]);
  const [addingDays, setAddingDays] = useState<number[] | null>(null);
  const [selecting, setSelecting] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const toggleSelection = (id: string) =>
    setSelectedIds(ids =>
      ids.includes(id) ? ids.filter(item => item !== id) : [...ids, id],
    );
  const finishSelection = () => {
    setSelectedIds([]);
    setSelecting(false);
  };
  const deleteSelected = () => {
    const ids = selectedIds.filter(id =>
      folder.tasks.some(task => task.id === id),
    );
    Alert.alert(
      `Xóa ${ids.length} công việc đã chọn?`,
      'Thao tác này không thể hoàn tác.',
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Xóa',
          style: 'destructive',
          onPress: () => {
            updateSelectedTasks(folder.id, ids, { type: 'delete' });
            finishSelection();
          },
        },
      ],
    );
  };
  const [editing, setEditing] = useState<TaskItem | null>(null);
  const [copyDays, setCopyDays] = useState<number[] | null>(null);
  const [choosingColumn, setChoosingColumn] = useState(false);
  const [menu, setMenu] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const [editingFolder, setEditingFolder] = useState(false);
  const schedule = folder.schedule!;
  const isWeekly = schedule.mode === 'week';
  const ended = schedule.mode === 'range' && localDay() > schedule.endDate;
  const columns = trackingColumns(schedule);
  const confirmDeleteColumn = (index: number, day: string) => {
    const count = folder.tasks.filter(
      task => task.trackingDay === index,
    ).length;
    Alert.alert(
      `Xóa cột ${readDate(day).toLocaleDateString('vi-VN', {
        weekday: 'long',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      })}?`,
      `Toàn bộ ${count} công việc trong cột này sẽ bị xóa. Thao tác này không thể hoàn tác.`,
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Xóa cột',
          style: 'destructive',
          onPress: () => {
            deleteTrackingColumn(folder.id, index);
            setDropPreview(null);
            setSelectedIds(ids =>
              ids.filter(
                id =>
                  !folder.tasks.some(
                    task => task.id === id && task.trackingDay === index,
                  ),
              ),
            );
          },
        },
      ],
    );
  };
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
          <IconButton
            label="Thêm công việc vào các ngày"
            disabled={ended || selecting || !columns.length}
            onPress={() => setAddingDays([columns[0].index])}
          >
            <Plus color={theme.accent} size={24} />
          </IconButton>
          <IconButton label="Thao tác thư mục" onPress={() => setMenu(true)}>
            <MoreHorizontal color={theme.text} size={24} />
          </IconButton>
        </View>
      </View>
      <ScrollView
        testID="tracking-page-scroll"
        showsVerticalScrollIndicator={false}
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 32 }}
        scrollEnabled={!dragging}
        nestedScrollEnabled
      >
        <View
          style={[
            styles.content,
            { paddingBottom: 8 },
            isWeekly && screenStyles.compactHeader,
          ]}
        >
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
              Vuốt ngang để xem các ngày. Nhấn giữ task rồi kéo để sắp xếp hoặc
              chuyển sang cột khác.
            </Text>
          )}
        </View>
        {!ended && (
          <View style={{ paddingHorizontal: 16, paddingBottom: 8, gap: 8 }}>
            <Button
              label={selecting ? 'Hủy chọn' : 'Chọn nhiều'}
              onPress={() =>
                selecting ? finishSelection() : setSelecting(true)
              }
            />
            {selecting && (
              <>
                <Text style={styles.text}>
                  Đã chọn {selectedIds.length} công việc
                </Text>
                <View style={[styles.row, { flexWrap: 'wrap' }]}>
                  <Button
                    label={
                      selectedIds.length === folder.tasks.length
                        ? 'Bỏ chọn tất cả'
                        : 'Chọn tất cả'
                    }
                    onPress={() =>
                      setSelectedIds(
                        selectedIds.length === folder.tasks.length
                          ? []
                          : folder.tasks.map(task => task.id),
                      )
                    }
                  />
                  <Button
                    label="Hoàn thành"
                    disabled={!selectedIds.length}
                    onPress={() => {
                      updateSelectedTasks(folder.id, selectedIds, {
                        type: 'completion',
                        isDone: true,
                      });
                      finishSelection();
                    }}
                  />
                  <Button
                    label="Bỏ hoàn thành"
                    disabled={!selectedIds.length}
                    onPress={() => {
                      updateSelectedTasks(folder.id, selectedIds, {
                        type: 'completion',
                        isDone: false,
                      });
                      finishSelection();
                    }}
                  />
                  <Button
                    label="Xóa đã chọn"
                    variant="danger"
                    disabled={!selectedIds.length}
                    onPress={deleteSelected}
                  />
                </View>
              </>
            )}
          </View>
        )}
        {!columns.length && (
          <View style={styles.content}>
            <Text style={styles.muted}>
              Không còn cột ngày nào trong bảng theo dõi này.
            </Text>
          </View>
        )}
        <ScrollView
          ref={horizontalScroll}
          style={{ flexGrow: 0 }}
          nestedScrollEnabled
          onLayout={() =>
            horizontalScroll.current?.measureInWindow((x, _y, width) => {
              viewport.current = { x, width };
            })
          }
          onScroll={event => {
            scrollX.current = event.nativeEvent.contentOffset.x;
          }}
          scrollEventThrottle={16}
          removeClippedSubviews={false}
          horizontal
          scrollEnabled={!dragging}
          contentContainerStyle={{ paddingHorizontal: 16 }}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'stretch',
              paddingBottom: 32,
            }}
          >
            {columns.map(({ day, index }) => (
              <View
                key={day}
                style={{
                  width: 260,
                  height: columnHeight,
                  borderWidth: 1,
                  borderColor: theme.border,
                  padding: 10,
                  zIndex:
                    dragging &&
                    folder.tasks.some(
                      task =>
                        task.id === dropPreview?.taskId &&
                        task.trackingDay === index,
                    )
                      ? 10
                      : 0,
                }}
              >
                <View
                  style={[
                    styles.row,
                    screenStyles.dayHeader,
                    { height: headerHeight },
                  ]}
                >
                  <View style={screenStyles.dayHeading}>
                    <Text
                      accessibilityRole="header"
                      numberOfLines={1}
                      style={screenStyles.dayLabel}
                    >
                      {readDate(day).toLocaleDateString('vi-VN', {
                        weekday: 'long',
                      })}
                    </Text>
                    <Text numberOfLines={1} style={screenStyles.dayDate}>
                      {readDate(day).toLocaleDateString('vi-VN', {
                        day: '2-digit',
                        month: '2-digit',
                        year: 'numeric',
                      })}
                    </Text>
                    <Text numberOfLines={2} style={screenStyles.daySummary}>
                      {day === localDay() ? 'Hôm nay · ' : ''}
                      {
                        folder.tasks.filter(
                          task => task.trackingDay === index && task.isDone,
                        ).length
                      }
                      /
                      {
                        folder.tasks.filter(task => task.trackingDay === index)
                          .length
                      }{' '}
                      hoàn thành
                    </Text>
                  </View>
                  <IconButton
                    label={`Thêm task ngày ${day}`}
                    disabled={ended || selecting}
                    onPress={() => setAddingDays([index])}
                  >
                    <Plus color={theme.accentInk} size={24} />
                  </IconButton>
                  <IconButton
                    label={`Xóa cột ngày ${day}`}
                    disabled={selecting || dragging}
                    onPress={() => confirmDeleteColumn(index, day)}
                  >
                    <Trash2 color={theme.accentInk} size={21} />
                  </IconButton>
                </View>
                <ScrollView
                  testID={`tracking-column-scroll-${index}`}
                  nestedScrollEnabled
                  scrollEnabled={!dragging}
                  showsVerticalScrollIndicator={false}
                  directionalLockEnabled
                  bounces={false}
                  scrollEventThrottle={16}
                  onScroll={event => {
                    columnScrollOffsets.current.set(
                      index,
                      event.nativeEvent.contentOffset.y,
                    );
                  }}
                  style={{ flex: 1, marginHorizontal: -10 }}
                >
                  <View
                    style={{
                      paddingHorizontal: 10,
                      minHeight:
                        dropPreview?.column === index
                          ? dropPreview.top + dropPreview.height + 18
                          : undefined,
                    }}
                  >
                    {folder.tasks
                      .filter(task => task.trackingDay === index)
                      .sort((a, b) => a.order - b.order)
                      .map((task, taskIndex) => (
                        <DraggableTaskCard
                          key={task.id}
                          dragAcrossColumns
                          dragScrollOffset={dragScrollOffset}
                          disabled={ended || selecting}
                          style={
                            selectedIds.includes(task.id)
                              ? {
                                  borderColor: theme.accent,
                                  backgroundColor: theme.selected,
                                }
                              : undefined
                          }
                          onDraggingChange={active => {
                            setDragging(active);
                            if (active) {
                              dragStartScroll.current = scrollX.current;
                              setDragScrollOffset(0);
                              previewDrop(task, 0);
                            } else {
                              dragGesture.current = null;
                              setDropPreview(null);
                            }
                          }}
                          onDragMove={(offset, dx = 0, pageX = 0) => {
                            dragGesture.current = {
                              task,
                              dy: offset,
                              dx,
                              pageX,
                            };
                            previewDrop(
                              task,
                              offset,
                              dx + scrollX.current - dragStartScroll.current,
                            );
                          }}
                          previewOffset={dropPreview?.shifts.get(task.id) ?? 0}
                          onMeasure={(y, height) =>
                            cardLayouts.current.set(task.id, { y, height })
                          }
                          onDrop={(offset, dx = 0) =>
                            dropTask(
                              task,
                              offset,
                              dx + scrollX.current - dragStartScroll.current,
                            )
                          }
                        >
                          {beginDrag => (
                            <>
                              <Pressable
                                accessibilityRole="checkbox"
                                accessibilityLabel={`${
                                  selecting ? 'Chọn' : 'Hoàn thành'
                                }: ${task.text}`}
                                accessibilityState={{
                                  checked: selecting
                                    ? selectedIds.includes(task.id)
                                    : task.isDone,
                                }}
                                disabled={ended}
                                onPress={() =>
                                  selecting
                                    ? toggleSelection(task.id)
                                    : toggle(folder.id, task.id)
                                }
                                style={styles.iconButton}
                              >
                                <View
                                  style={[
                                    screenStyles.copyCheckbox,
                                    selecting
                                      ? screenStyles.selectionCheckbox
                                      : screenStyles.completionCircle,
                                  ]}
                                >
                                  {(selecting
                                    ? selectedIds.includes(task.id)
                                    : task.isDone) && (
                                    <Check size={18} color={theme.accent} />
                                  )}
                                </View>
                              </Pressable>
                              <Pressable
                                accessibilityRole="button"
                                accessibilityLabel={`${
                                  selecting ? 'Chọn' : 'Sửa'
                                }: ${task.text}`}
                                disabled={ended}
                                onPress={() =>
                                  selecting
                                    ? toggleSelection(task.id)
                                    : setEditing(task)
                                }
                                onLongPress={selecting ? undefined : beginDrag}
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
                </ScrollView>
              </View>
            ))}
          </View>
        </ScrollView>
      </ScrollView>
      {addingDays !== null && (
        <TaskFormModal
          hideDueDay
          saveDisabled={!addingDays.length}
          initialPosition={
            folder.tasks.filter(t => t.trackingDay === addingDays[0]).length + 1
          }
          onClose={() => setAddingDays(null)}
          onSave={(text, dueDay, taskType, position) => {
            addingDays.forEach(day =>
              addTask(
                folder.id,
                text,
                null,
                day,
                undefined,
                taskType,
                position,
              ),
            );
            setAddingDays(null);
          }}
        >
          <Text style={styles.text}>
            Thêm vào các ngày (chọn ít nhất một ngày)
          </Text>
          <View style={[styles.row, { flexWrap: 'wrap' }]}>
            <Button
              label="Chọn tất cả ngày"
              onPress={() => setAddingDays(columns.map(column => column.index))}
            />
            <Button label="Bỏ chọn ngày" onPress={() => setAddingDays([])} />
          </View>
          {columns.map(({ day, index }) => (
            <Pressable
              key={day}
              accessibilityRole="checkbox"
              accessibilityLabel={`Thêm vào ngày ${day}`}
              accessibilityState={{ checked: addingDays.includes(index) }}
              onPress={() =>
                setAddingDays(current =>
                  current?.includes(index)
                    ? current.filter(item => item !== index)
                    : [...(current ?? []), index],
                )
              }
              style={screenStyles.addDayRow}
            >
              <Text style={screenStyles.addDayLabel}>
                {readDate(day).toLocaleDateString('vi-VN', {
                  weekday: 'long',
                  day: '2-digit',
                  month: '2-digit',
                  year: 'numeric',
                })}
              </Text>
              <View
                style={[
                  screenStyles.addDayCheckbox,
                  addingDays.includes(index) && screenStyles.addDayChecked,
                ]}
              >
                {addingDays.includes(index) && (
                  <Check size={22} color={theme.accentInk} />
                )}
              </View>
            </Pressable>
          ))}
        </TaskFormModal>
      )}
      {editing && (
        <TaskFormModal
          hideDueDay
          task={editing}
          initialPosition={editingIndex + 1}
          onClose={() => {
            setEditing(null);
            setChoosingColumn(false);
            setCopyDays(null);
          }}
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
            setCopyDays(null);
            setChoosingColumn(false);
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
            label="Di chuyển đến cột"
            disabled={ended}
            onPress={() => {
              setCopyDays(null);
              setChoosingColumn(value => !value);
            }}
          />
          {choosingColumn && (
            <Sheet
              title="Di chuyển đến cột"
              onClose={() => setChoosingColumn(false)}
            >
              <Text style={styles.muted}>
                Chọn ngày/thứ để chuyển công việc đến cuối cột đó.
              </Text>
              {columns.map(({ day, index }) => (
                <Button
                  key={day}
                  label={`${readDate(day).toLocaleDateString('vi-VN', {
                    weekday: 'long',
                    day: '2-digit',
                    month: '2-digit',
                    year: 'numeric',
                  })}${index === editing.trackingDay ? ' · Cột hiện tại' : ''}`}
                  disabled={ended || index === editing.trackingDay}
                  onPress={() => {
                    if (ended || index === editing.trackingDay) return;
                    transferTracking(folder.id, editing.id, index);
                    setEditing(current =>
                      current ? { ...current, trackingDay: index } : null,
                    );
                    setChoosingColumn(false);
                  }}
                />
              ))}
              <Button
                label="Hủy di chuyển"
                onPress={() => setChoosingColumn(false)}
              />
            </Sheet>
          )}
          <Button
            label="Copy qua cột khác"
            disabled={ended}
            onPress={() => {
              setChoosingColumn(false);
              setCopyDays(current => (current === null ? [] : null));
            }}
          />
          {copyDays !== null && (
            <Sheet
              title="Copy qua cột khác"
              onClose={() => setCopyDays(null)}
              footer={
                <View style={styles.row}>
                  <Button label="Hủy copy" onPress={() => setCopyDays(null)} />
                  <Button
                    label="Xong"
                    variant="primary"
                    disabled={ended || !copyDays.length}
                    onPress={() => {
                      if (ended || !copyDays.length) return;
                      copyTracking(folder.id, editing.id, copyDays);
                      setCopyDays(null);
                    }}
                  />
                </View>
              }
            >
              <Text style={styles.text}>Chọn các cột để copy công việc</Text>
              {columns.map(({ day, index }) =>
                index === editing.trackingDay ? null : (
                  <Pressable
                    key={day}
                    accessibilityRole="checkbox"
                    accessibilityLabel={`Copy vào ngày ${day}`}
                    accessibilityState={{
                      checked: copyDays.includes(index),
                      disabled: ended,
                    }}
                    disabled={ended}
                    onPress={() =>
                      setCopyDays(current =>
                        current?.includes(index)
                          ? current.filter(item => item !== index)
                          : [...(current ?? []), index],
                      )
                    }
                    style={[styles.row, { paddingVertical: 12 }]}
                  >
                    <View style={screenStyles.copyCheckbox}>
                      {copyDays.includes(index) && (
                        <Check size={18} color={theme.accent} />
                      )}
                    </View>
                    <Text style={styles.text}>
                      {readDate(day).toLocaleDateString('vi-VN', {
                        weekday: 'long',
                        day: '2-digit',
                        month: '2-digit',
                        year: 'numeric',
                      })}
                    </Text>
                  </Pressable>
                ),
              )}
            </Sheet>
          )}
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
  addDayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    minHeight: 72,
    paddingVertical: 18,
    paddingHorizontal: 4,
    borderBottomWidth: 1,
    borderBottomColor: theme.border,
  },
  addDayLabel: {
    flex: 1,
    color: theme.text,
    fontSize: 17,
    lineHeight: 26,
    fontWeight: '600',
  },
  addDayCheckbox: {
    width: 32,
    height: 32,
    borderWidth: 2,
    borderColor: theme.accent,
    borderRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addDayChecked: { backgroundColor: theme.accent },
  copyCheckbox: {
    width: 24,
    height: 24,
    borderWidth: 2,
    borderColor: theme.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  completionCircle: { borderRadius: 12 },
  selectionCheckbox: { borderRadius: 3 },
  dayHeading: { flex: 1, minWidth: 0, gap: 3 },
  dayDate: {
    color: theme.accentInk,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
  },
  daySummary: { color: theme.accentInk, fontSize: 12, lineHeight: 18 },
  dayHeader: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginTop: -10,
    marginHorizontal: -10,
    marginBottom: 12,
    backgroundColor: theme.accent,
    borderBottomWidth: 2,
    borderBottomColor: theme.danger,
  },
  dayLabel: {
    color: theme.accentInk,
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
