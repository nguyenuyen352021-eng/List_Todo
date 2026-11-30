export interface TaskItem {
  id: string;
  text: string;
  isDone: boolean;
  order: number;
  sourceFolderId?: string | null;
  sourceTaskId?: string;
  createdAt: number;
  dueDay?: string | null;
}
export interface Folder {
  id: string;
  name: string;
  color: string;
  icon?: string;
  priority: number;
  isDefaultMyDay: boolean;
  autoResetDaily: boolean;
  tasks: TaskItem[];
}
export interface DateTracker {
  yesterday: string;
  today: string;
}
export type FolderInput = Pick<
  Folder,
  'name' | 'color' | 'icon' | 'priority' | 'autoResetDaily'
>;
