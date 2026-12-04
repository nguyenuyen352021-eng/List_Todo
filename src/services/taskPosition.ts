import { TaskItem } from '../types/task';

// Insert into a visible list using a one-based position and normalize its order.
export function placeTaskAtPosition(
  tasks: TaskItem[],
  id: string,
  position: number,
): TaskItem[] {
  const task = tasks.find(t => t.id === id);
  if (!task || !Number.isSafeInteger(position) || position < 1) {
    return tasks;
  }
  const rest = tasks.filter(t => t.id !== id);
  rest.splice(Math.min(position - 1, rest.length), 0, task);
  return rest.map((t, order) => ({ ...t, order }));
}
