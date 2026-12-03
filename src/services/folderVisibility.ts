import { isSystemFolder } from './planned';
import { Folder } from '../types/task';
import { OVERDUE_ID } from './overdue';

export const isEmptyOverdue = (folder: Folder) =>
  folder.id === OVERDUE_ID && folder.tasks.length === 0;
export const isFolderVisible = (folder: Folder) =>
  isSystemFolder(folder) || !folder.isHidden;
export const canDeleteFolder = (folder: Folder) => !isSystemFolder(folder);
export function updateFoldersSelection(
  folders: Folder[],
  ids: string[],
  action: 'delete' | 'hide' | 'show',
): Folder[] {
  const selected = new Set(ids);
  if (action === 'delete') {
    return folders.filter(
      folder => !selected.has(folder.id) || !canDeleteFolder(folder),
    );
  }
  return folders.map(folder =>
    selected.has(folder.id) && !isSystemFolder(folder)
      ? {
          ...folder,
          isHidden: action === 'hide',
          ...(folder.id === OVERDUE_ID
            ? { showWhenEmpty: action === 'show' }
            : {}),
        }
      : folder,
  );
}
