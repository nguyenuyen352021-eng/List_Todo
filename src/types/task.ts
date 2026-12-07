export type TaskType = 'normal' | 'daily';
export interface TaskItem {
  taskType?: TaskType;
  overdueDays?: string[];
  id: string;
  text: string;
  isDone: boolean;
  order: number;
  sourceFolderId?: string | null;
  sourceTaskId?: string;
  createdAt: number;
  dueDay?: string | null;
  trackingDay?: number;
  plannedDay?: string;
  plannedAddedDay?: string;
  dailyDate?: string;
  missedDays?: string[];
}
export interface TrackingSchedule {
  deletedDays?: number[];
  mode: 'range' | 'week' | 'month';
  startDate: string;
  endDate: string;
}
export interface Folder {
  manualTaskOrder?: boolean;
  type?: 'default' | 'tracking' | 'daily';
  schedule?: TrackingSchedule;
  id: string;
  name: string;
  description?: string;
  color: string;
  icon?: string;
  priority: number;
  listOrder?: number;
  isHidden?: boolean;
  showWhenEmpty?: boolean;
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
  | 'name'
  | 'description'
  | 'color'
  | 'icon'
  | 'priority'
  | 'autoResetDaily'
  | 'type'
  | 'schedule'
>;
