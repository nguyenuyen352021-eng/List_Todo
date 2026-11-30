import React from 'react';
import {
  List,
  Folder,
  Briefcase,
  House,
  BookOpen,
  GraduationCap,
  ShoppingCart,
  Heart,
  Star,
  Target,
  CalendarDays,
  Dumbbell,
  Plane,
  Coffee,
  Music,
  Wallet,
  Code,
  Lightbulb,
  Sun,
} from 'lucide-react-native';
import { Folder as TaskFolder } from '../types/task';

export const folderIcons = [
  { id: 'list', name: 'Danh sách', Icon: List },
  { id: 'folder', name: 'Thư mục', Icon: Folder },
  { id: 'briefcase', name: 'Công việc', Icon: Briefcase },
  { id: 'house', name: 'Nhà cửa', Icon: House },
  { id: 'book', name: 'Đọc sách', Icon: BookOpen },
  { id: 'graduation', name: 'Học tập', Icon: GraduationCap },
  { id: 'shopping', name: 'Mua sắm', Icon: ShoppingCart },
  { id: 'heart', name: 'Sức khỏe', Icon: Heart },
  { id: 'star', name: 'Yêu thích', Icon: Star },
  { id: 'target', name: 'Mục tiêu', Icon: Target },
  { id: 'calendar', name: 'Lịch', Icon: CalendarDays },
  { id: 'dumbbell', name: 'Thể thao', Icon: Dumbbell },
  { id: 'plane', name: 'Du lịch', Icon: Plane },
  { id: 'coffee', name: 'Cà phê', Icon: Coffee },
  { id: 'music', name: 'Âm nhạc', Icon: Music },
  { id: 'wallet', name: 'Tài chính', Icon: Wallet },
  { id: 'code', name: 'Lập trình', Icon: Code },
  { id: 'lightbulb', name: 'Ý tưởng', Icon: Lightbulb },
] as const;

export function FolderIcon({
  folder,
  color,
  size = 24,
}: {
  folder: Pick<TaskFolder, 'icon' | 'isDefaultMyDay'>;
  color: string;
  size?: number;
}) {
  const Icon = folder.isDefaultMyDay
    ? Sun
    : folderIcons.find(option => option.id === folder.icon)?.Icon ?? List;
  return <Icon color={color} size={size} />;
}
