import React, { useRef, useState } from 'react';
import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  Check,
  ChevronRight,
  MoreHorizontal,
  Plus,
  Search,
  X,
} from 'lucide-react-native';
import { DraggableTaskCard } from '../components/DraggableTaskCard';
import {
  canDeleteFolder,
  isEmptyOverdue,
  isFolderVisible,
} from '../services/folderVisibility';
import { sortedFolders } from '../services/folderOrder';
import { isSystemFolder } from '../services/planned';
import { CardLayout, dragPlacement } from '../services/dragPlacement';
import { formatDueDay } from '../services/dueDay';
import { useTasks } from '../context/TaskContext';
import { Button, IconButton, Sheet, styles, theme } from '../components/ui';
import { FolderIcon } from '../components/FolderIcon';
import { FolderFormModal } from '../components/FolderFormModal';
import { Folder } from '../types/task';
export function HomeScreen({ onSelect }: { onSelect: (id: string) => void }) {
  const { folders, reorderFolder, updateSelectedFolders } = useTasks();
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [menu, setMenu] = useState(false);
  const [showHidden, setShowHidden] = useState(false);
  const finishSelection = () => {
    setSelecting(false);
    setSelected([]);
  };
  const toggleSelection = (id: string) =>
    setSelected(previous =>
      previous.includes(id)
        ? previous.filter(value => value !== id)
        : [...previous, id],
    );
  const [dragging, setDragging] = useState(false);
  const [preview, setPreview] =
    useState<ReturnType<typeof dragPlacement>>(null);
  const layouts = useRef(new Map<string, CardLayout>());
  const [creating, setCreating] = useState(false);
  const [editingFolder, setEditingFolder] = useState<Folder | null>(null);
  const [openSwipeFolderId, setOpenSwipeFolderId] = useState<string | null>(
    null,
  );
  const [search, setSearch] = useState('');
  const query = search.trim().toLocaleLowerCase();
  const allSorted = sortedFolders(folders);
  const sorted = allSorted.filter(isFolderVisible);
  const hidden = allSorted.filter(folder => !isFolderVisible(folder));
  const selectedFolders = sorted.filter(folder => selected.includes(folder.id));
  const selectedIds = selectedFolders.map(folder => folder.id);
  const deletable = selectedFolders.filter(canDeleteFolder);
  const visible = sorted.filter(
    f =>
      !query ||
      f.name.toLocaleLowerCase().includes(query) ||
      f.tasks.some(t => t.text.toLocaleLowerCase().includes(query)),
  );
  const placement = (id: string, offset: number) =>
    dragPlacement(
      visible.map(folder => folder.id),
      id,
      offset,
      layouts.current,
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
        scrollEnabled={!dragging}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        <View style={[styles.row, screenStyles.searchContainer]}>
          <Search size={20} color={theme.muted} />
          <TextInput
            accessibilityLabel="Tìm công việc hoặc thư mục"
            placeholder="Tìm công việc hoặc thư mục"
            placeholderTextColor={theme.muted}
            value={search}
            onChangeText={setSearch}
            returnKeyType="search"
            clearButtonMode="never"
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
          {search.length > 0 && (
            <IconButton
              label="Xóa nội dung tìm kiếm"
              onPress={() => setSearch('')}
            >
              <X size={20} color={theme.muted} />
            </IconButton>
          )}
        </View>
        <View style={[styles.row, screenStyles.section]}>
          <Text style={[styles.text, { flex: 1 }]}>
            DANH SÁCH CỦA BẠN · {sorted.length}
          </Text>
          <IconButton
            label="Tạo thư mục mới"
            onPress={() => setCreating(true)}
            disabled={dragging}
          >
            <Plus size={24} color={theme.accent} />
          </IconButton>
          <IconButton
            label="Thao tác danh sách"
            onPress={() => setMenu(true)}
            disabled={dragging}
          >
            <MoreHorizontal size={24} color={theme.text} />
          </IconButton>
        </View>
        {selecting && (
          <View style={[styles.row, screenStyles.selectionActions]}>
            <Text style={styles.text}>Đã chọn {selectedIds.length}</Text>
            <Button
              label={
                visible.length > 0 &&
                visible.every(folder => selected.includes(folder.id))
                  ? 'Bỏ chọn tất cả'
                  : 'Chọn tất cả'
              }
              onPress={() => {
                if (visible.every(folder => selected.includes(folder.id))) {
                  setSelected(ids =>
                    ids.filter(id => !visible.some(folder => folder.id === id)),
                  );
                } else {
                  setSelected(ids => [
                    ...new Set([...ids, ...visible.map(folder => folder.id)]),
                  ]);
                }
              }}
            />
            <Button label="Hủy chọn" onPress={finishSelection} />
          </View>
        )}
        <Text style={[styles.muted, screenStyles.dragHint]}>
          {selecting
            ? 'Chọn thư mục để ẩn hoặc xóa. My Day, Task quá hạn và Planned không thể xóa.'
            : 'Vuốt sang trái để sửa, xóa hoặc ẩn. Nhấn giữ rồi kéo lên/xuống để sắp xếp.'}
        </Text>
        <View>
          {visible.map(f => {
            const done = f.tasks.filter(t => t.isDone).length;
            return (
              <DraggableTaskCard
                key={f.id}
                style={screenStyles.folderCard}
                swipeWidth={isSystemFolder(f) ? 82 : 246}
                closeSwipe={
                  openSwipeFolderId !== null && openSwipeFolderId !== f.id
                }
                onSwipeOpen={() => setOpenSwipeFolderId(f.id)}
                swipeActions={
                  <View style={screenStyles.folderSwipeActions}>
                    {!isSystemFolder(f) && (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Sửa ${f.name}`}
                        style={[
                          screenStyles.folderAction,
                          { backgroundColor: '#2563EB' },
                        ]}
                        onPress={() => setEditingFolder(f)}
                      >
                        <Text style={screenStyles.folderActionText}>Sửa</Text>
                      </Pressable>
                    )}
                    {canDeleteFolder(f) && (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Xóa ${f.name}`}
                        style={[
                          screenStyles.folderAction,
                          { backgroundColor: theme.danger },
                        ]}
                        onPress={() =>
                          Alert.alert(
                            `Xóa thư mục “${f.name}”?`,
                            'Tất cả task trong thư mục này sẽ bị xóa. Thao tác không thể hoàn tác.',
                            [
                              { text: 'Hủy', style: 'cancel' },
                              {
                                text: 'Xóa',
                                style: 'destructive',
                                onPress: () =>
                                  updateSelectedFolders([f.id], 'delete'),
                              },
                            ],
                          )
                        }
                      >
                        <Text style={screenStyles.folderActionText}>Xóa</Text>
                      </Pressable>
                    )}
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Ẩn ${f.name}`}
                      style={[
                        screenStyles.folderAction,
                        { backgroundColor: theme.muted },
                      ]}
                      onPress={() => updateSelectedFolders([f.id], 'hide')}
                    >
                      <Text style={screenStyles.folderActionText}>Ẩn</Text>
                    </Pressable>
                  </View>
                }
                disabled={selecting}
                onMeasure={(y, height) =>
                  layouts.current.set(f.id, { y, height })
                }
                onDraggingChange={active => {
                  setDragging(active);
                  setPreview(active ? placement(f.id, 0) : null);
                }}
                onDragMove={offset => setPreview(placement(f.id, offset))}
                previewOffset={preview?.shifts.get(f.id) ?? 0}
                onDrop={offset => {
                  const target = placement(f.id, offset);
                  if (target) {
                    reorderFolder(f.id, target.targetId);
                  }
                }}
              >
                {beginDrag => (
                  <Pressable
                    onLongPress={beginDrag}
                    delayLongPress={350}
                    accessibilityRole={selecting ? 'checkbox' : 'button'}
                    accessibilityLabel={f.name}
                    accessibilityState={
                      selecting
                        ? { checked: selected.includes(f.id) }
                        : undefined
                    }
                    onPress={() =>
                      selecting ? toggleSelection(f.id) : onSelect(f.id)
                    }
                    style={({ pressed }) => [
                      styles.row,
                      screenStyles.folderContent,
                      selecting &&
                        selected.includes(f.id) &&
                        screenStyles.selectedFolder,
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
                    {selecting ? (
                      <View
                        style={[
                          screenStyles.checkbox,
                          selected.includes(f.id) &&
                            screenStyles.selectedFolder,
                        ]}
                      >
                        {selected.includes(f.id) && (
                          <Check size={18} color={theme.accent} />
                        )}
                      </View>
                    ) : (
                      <ChevronRight size={20} color={theme.muted} />
                    )}
                  </Pressable>
                )}
              </DraggableTaskCard>
            );
          })}
          {preview && (
            <View
              pointerEvents="none"
              accessibilityLabel="Vị trí thả thư mục"
              style={[
                screenStyles.dropTarget,
                { top: preview.top, height: preview.height },
              ]}
            />
          )}
        </View>
        {!visible.length && (
          <View style={styles.card}>
            <Text style={styles.text}>Không tìm thấy kết quả</Text>
            <Text style={styles.muted}>Thử tên thư mục hoặc từ khóa khác.</Text>
          </View>
        )}
        {!!query &&
          !selecting &&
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
      {selecting && (
        <View style={styles.dock}>
          <View style={[styles.row, screenStyles.selectionActions]}>
            <Button
              label={`Ẩn (${selectedIds.length})`}
              disabled={!selectedIds.length}
              onPress={() => {
                updateSelectedFolders(selectedIds, 'hide');
                finishSelection();
              }}
            />
            <Button
              label={`Xóa (${deletable.length})`}
              variant="danger"
              disabled={!deletable.length}
              onPress={() =>
                Alert.alert(
                  `Xóa ${deletable.length} thư mục?`,
                  'Tất cả task trong các thư mục này sẽ bị xóa. Thao tác không thể hoàn tác.',
                  [
                    { text: 'Hủy', style: 'cancel' },
                    {
                      text: 'Xóa',
                      style: 'destructive',
                      onPress: () => {
                        updateSelectedFolders(
                          deletable.map(folder => folder.id),
                          'delete',
                        );
                        finishSelection();
                      },
                    },
                  ],
                )
              }
            />
          </View>
        </View>
      )}
      {menu && (
        <Sheet title="Thao tác danh sách" onClose={() => setMenu(false)}>
          <Button
            label="Chọn nhiều thư mục"
            onPress={() => {
              setMenu(false);
              setSelecting(true);
            }}
          />
          <Button
            label={`Thư mục đã ẩn (${hidden.length})`}
            onPress={() => {
              setMenu(false);
              setShowHidden(true);
            }}
          />
        </Sheet>
      )}
      {showHidden && (
        <Sheet title="Thư mục đã ẩn" onClose={() => setShowHidden(false)}>
          {!hidden.length && (
            <Text style={styles.muted}>Không có thư mục nào bị ẩn.</Text>
          )}
          {hidden.map(folder => (
            <View key={folder.id} style={styles.card}>
              <View style={styles.row}>
                <FolderIcon folder={folder} size={22} color={folder.color} />
                <Text style={[styles.text, { flex: 1 }]}>{folder.name}</Text>
              </View>
              {isEmptyOverdue(folder) && (
                <Text style={styles.muted}>
                  Thư mục đang trống. Bấm Hiện lại để luôn hiển thị, kể cả khi
                  không có task.
                </Text>
              )}
              <View style={[styles.row, screenStyles.selectionActions]}>
                <Button
                  label="Mở thư mục"
                  onPress={() => {
                    setShowHidden(false);
                    onSelect(folder.id);
                  }}
                />
                <Button
                  label="Hiện lại"
                  onPress={() => updateSelectedFolders([folder.id], 'show')}
                />
              </View>
            </View>
          ))}
        </Sheet>
      )}
      {creating && <FolderFormModal onClose={() => setCreating(false)} />}
      {!!editingFolder && (
        <FolderFormModal
          folder={editingFolder}
          onClose={() => setEditingFolder(null)}
        />
      )}
    </View>
  );
}

const screenStyles = StyleSheet.create({
  searchContainer: {
    backgroundColor: theme.input,
    borderRadius: 14,
    paddingLeft: 14,
    paddingRight: 4,
    borderWidth: 1.5,
    borderColor: theme.muted,
  },
  selectionActions: { flexWrap: 'wrap' },
  selectedFolder: { backgroundColor: theme.selected },
  checkbox: {
    width: 24,
    height: 24,
    borderWidth: 2,
    borderColor: theme.accent,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dragHint: { fontSize: 12 },
  folderCard: { padding: 0, minHeight: 0 },
  folderSwipeActions: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 4,
    width: '100%',
    padding: 0,
  },
  folderAction: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
  },
  folderActionText: { color: '#FFFFFF', fontWeight: '700' },
  folderContent: {
    flex: 1,
    gap: 14,
    paddingHorizontal: 16,
    paddingVertical: 20,
    borderRadius: 16,
  },
  dropTarget: {
    position: 'absolute',
    left: 0,
    right: 0,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderRadius: 18,
    borderColor: theme.accent,
    backgroundColor: theme.selected,
    zIndex: 1,
  },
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
