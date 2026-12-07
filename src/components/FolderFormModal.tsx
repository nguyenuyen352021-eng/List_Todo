import React, { useState } from 'react';
import { Check } from 'lucide-react-native';
import { Pressable, Switch, Text, TextInput, View } from 'react-native';
import { DueDayPicker } from './DueDayPicker';
import { localDay } from '../services/storageService';
import { periodSchedule } from '../services/tracking';
import { Folder, TrackingSchedule } from '../types/task';
import { useTasks } from '../context/TaskContext';
import { Button, FieldError, Sheet, styles, theme } from './ui';
import { folderIcons } from './FolderIcon';
const palette = [
  { color: '#FF9F43', name: 'Cam' },
  { color: '#FF5C5C', name: 'Đỏ' },
  { color: '#FFDC4A', name: 'Vàng' },
  { color: '#63DE77', name: 'Xanh lá' },
  { color: '#44D9E6', name: 'Xanh ngọc' },
  { color: '#579FFF', name: 'Xanh dương' },
  { color: '#B58AFF', name: 'Tím' },
  { color: '#FF80C0', name: 'Hồng' },
];
export function FolderFormModal({
  folder,
  onClose,
  onSaved,
  allowTracking = true,
}: {
  folder?: Folder;
  allowTracking?: boolean;
  onClose: () => void;
  onSaved?: (id: string) => void;
}) {
  const { saveFolder } = useTasks();
  const [type, setType] = useState(folder?.type ?? 'default');
  const [mode, setMode] = useState<TrackingSchedule['mode']>(
    folder?.schedule?.mode ?? 'range',
  );
  const [next, setNext] = useState(false);
  const [startDate, setStartDate] = useState(
    folder?.schedule?.startDate ?? localDay(),
  );
  const [endDate, setEndDate] = useState(
    folder?.schedule?.endDate ?? localDay(),
  );
  const invalidRange =
    type === 'tracking' && mode === 'range' && endDate < startDate;
  const [name, setName] = useState(folder?.name ?? '');
  const [description, setDescription] = useState(folder?.description ?? '');
  const [color, setColor] = useState(folder?.color ?? palette[0].color);
  const [icon, setIcon] = useState(
    folderIcons.find(option => option.id === folder?.icon)?.id ?? 'list',
  );
  const [priority, setPriority] = useState(String(folder?.priority ?? 0));
  const [reset, setReset] = useState(folder?.autoResetDaily ?? false);
  const [touched, setTouched] = useState({ name: false, priority: false });
  const invalidPriority =
    !priority.trim() || !Number.isFinite(Number(priority));
  return (
    <Sheet
      title={folder ? 'Sửa thư mục' : 'Tạo thư mục mới'}
      onClose={onClose}
      footer={
        <Button
          variant="primary"
          label="Lưu thư mục"
          disabled={
            !name.trim() ||
            invalidRange ||
            !priority.trim() ||
            !Number.isFinite(Number(priority))
          }
          onPress={() => {
            const savedId = saveFolder(
              {
                name: name.trim(),
                description: description.trim(),
                color,
                icon,
                priority: Number(priority),
                autoResetDaily:
                  type === 'daily' || (type === 'default' && reset),
                type,
                schedule:
                  type === 'tracking'
                    ? mode === 'range'
                      ? {
                          mode,
                          startDate,
                          endDate,
                          ...(folder?.schedule?.mode === mode &&
                          folder.schedule.startDate === startDate &&
                          folder.schedule.endDate === endDate
                            ? { deletedDays: folder.schedule.deletedDays }
                            : {}),
                        }
                      : folder?.type === 'tracking' &&
                        folder.schedule?.mode === mode
                      ? folder.schedule
                      : periodSchedule(mode, next)
                    : undefined,
              },
              folder?.id,
            );
            onSaved?.(savedId);
            onClose();
          }}
        />
      }
    >
      <Text style={styles.text}>Loại thư mục</Text>
      <View style={[styles.row, { flexWrap: 'wrap', marginVertical: 12 }]}>
        <Button
          label={`${type === 'default' ? '✓ ' : ''}default`}
          onPress={() => setType('default')}
          disabled={!!folder}
        />
        <Button
          label={`${type === 'tracking' ? '✓ ' : ''}Theo dõi task`}
          onPress={() => setType('tracking')}
          disabled={!!folder || !allowTracking}
        />
        <Button
          label={`${type === 'daily' ? '✓ ' : ''}Daily task`}
          onPress={() => setType('daily')}
          disabled={
            !!folder && folder.type !== 'default' && folder.type !== undefined
          }
        />
      </View>
      {folder &&
        type === 'daily' &&
        (folder.type ?? 'default') === 'default' && (
          <Text style={styles.muted}>
            Bắt đầu theo dõi từ hôm nay, giữ nguyên task và ngày đến hạn hiện
            có.
          </Text>
        )}
      {type === 'daily' && (
        <Text style={styles.muted}>
          Task trong thư mục tự bỏ check khi sang ngày mới. Những ngày bỏ lỡ sẽ
          được ghi lại trong Task quá hạn. Nếu có ngày đến hạn, chỉ theo dõi đến
          hết ngày đó.
        </Text>
      )}
      {type === 'tracking' && (
        <>
          <View style={[styles.row, { flexWrap: 'wrap' }]}>
            {(['range', 'week', 'month'] as const).map(value => (
              <Button
                key={value}
                label={`${mode === value ? '✓ ' : ''}${
                  value === 'range'
                    ? 'Từ ngày đến ngày'
                    : value === 'week'
                    ? 'Theo tuần'
                    : 'Theo tháng'
                }`}
                disabled={!!folder}
                onPress={() => setMode(value)}
              />
            ))}
          </View>
          {mode === 'range' ? (
            <>
              <Text style={styles.text}>Từ ngày</Text>
              {folder ? (
                <Text style={styles.muted}>{startDate}</Text>
              ) : (
                <DueDayPicker value={startDate} onChange={setStartDate} />
              )}
              <Text style={styles.text}>Đến ngày</Text>
              {folder ? (
                <Text style={styles.muted}>{endDate}</Text>
              ) : (
                <DueDayPicker value={endDate} onChange={setEndDate} />
              )}
              <FieldError
                message={
                  invalidRange
                    ? 'Ngày kết thúc phải từ ngày bắt đầu trở đi.'
                    : ''
                }
              />
            </>
          ) : (
            !folder && (
              <View
                style={[styles.row, { flexWrap: 'wrap', marginVertical: 12 }]}
              >
                <Button
                  label={`${!next ? '✓ ' : ''}${
                    mode === 'week' ? 'Tuần này' : 'Tháng này'
                  }`}
                  onPress={() => setNext(false)}
                />
                <Button
                  label={`${next ? '✓ ' : ''}${
                    mode === 'week' ? 'Tuần kế tiếp' : 'Tháng kế tiếp'
                  }`}
                  onPress={() => setNext(true)}
                />
              </View>
            )
          )}
        </>
      )}
      <Text style={styles.text}>Tên thư mục</Text>
      <TextInput
        onBlur={() => setTouched(t => ({ ...t, name: true }))}
        accessibilityLabel="Tên thư mục"
        placeholder="Tên thư mục"
        placeholderTextColor={theme.muted}
        value={name}
        onChangeText={setName}
        style={styles.input}
        maxLength={100}
      />
      <FieldError
        message={
          touched.name && !name.trim()
            ? 'Nhập tên thư mục, ví dụ: Công việc.'
            : ''
        }
      />
      <Text style={styles.text}>Mô tả (không bắt buộc)</Text>
      <TextInput
        accessibilityLabel="Mô tả thư mục"
        placeholder="Nhập mô tả thư mục"
        placeholderTextColor={theme.muted}
        value={description}
        onChangeText={setDescription}
        multiline
        textAlignVertical="top"
        style={[styles.input, { minHeight: 100 }]}
      />
      <Text style={styles.text}>Biểu tượng thư mục</Text>
      <View style={[styles.row, { flexWrap: 'wrap', marginVertical: 16 }]}>
        {folderIcons.map(({ id, name: iconName, Icon }) => (
          <Pressable
            key={id}
            accessibilityRole="button"
            accessibilityLabel={`Biểu tượng ${iconName}`}
            accessibilityState={{ selected: icon === id }}
            onPress={() => setIcon(id)}
            style={({ pressed }) => ({
              opacity: pressed ? 0.65 : 1,
              width: 56,
              minHeight: 64,
              paddingVertical: 8,
              alignItems: 'center',
              justifyContent: 'center',
              gap: 4,
              borderRadius: 14,
              backgroundColor: icon === id ? color : theme.input,
              borderWidth: 2,
              borderColor: icon === id ? theme.text : 'transparent',
            })}
          >
            <Icon size={24} color={theme.text} />
            <Text
              style={{ color: theme.text, fontSize: 10, textAlign: 'center' }}
            >
              {iconName}
            </Text>
          </Pressable>
        ))}
      </View>
      <Text style={styles.text}>Màu thư mục</Text>
      <View style={[styles.row, { flexWrap: 'wrap', marginVertical: 16 }]}>
        {palette.map(({ color: c, name: colorName }) => (
          <Pressable
            key={c}
            accessibilityRole="button"
            accessibilityLabel={`Màu ${colorName}`}
            accessibilityState={{ selected: color === c }}
            onPress={() => setColor(c)}
            style={({ pressed }) => ({
              opacity: pressed ? 0.65 : 1,
              width: 48,
              height: 48,
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: 16,
              backgroundColor: c,
              borderWidth: 3,
              borderColor: color === c ? theme.text : 'transparent',
            })}
          >
            {color === c && <Check size={22} color={theme.text} />}
          </Pressable>
        ))}
      </View>
      <Text style={styles.text}>Độ ưu tiên (số lớn xếp trước)</Text>
      <TextInput
        onBlur={() => setTouched(t => ({ ...t, priority: true }))}
        accessibilityLabel="Độ ưu tiên"
        keyboardType="numbers-and-punctuation"
        value={priority}
        onChangeText={setPriority}
        style={styles.input}
      />
      <FieldError
        message={
          touched.priority && invalidPriority
            ? 'Nhập một số hợp lệ, ví dụ: 0 hoặc 5.'
            : ''
        }
      />
      {type === 'default' && (
        <View style={[styles.row, { marginBottom: 20, minHeight: 48 }]}>
          <Text style={[styles.text, { flex: 1 }]}>
            Tự động làm mới mỗi ngày
          </Text>
          <Switch
            accessibilityLabel="Tự động làm mới mỗi ngày"
            style={{ minWidth: 48, minHeight: 48 }}
            trackColor={{ false: theme.border, true: theme.accent }}
            thumbColor={theme.surface}
            value={reset}
            onValueChange={setReset}
          />
        </View>
      )}
    </Sheet>
  );
}
