import { Folder } from '../types/task';

export function sortedFolders(folders: Folder[]): Folder[] {
  return [...folders].sort((a, b) => {
    const aOrder = a.listOrder ?? Infinity;
    const bOrder = b.listOrder ?? Infinity;
    if (aOrder !== bOrder) {
      return aOrder - bOrder;
    }
    return (
      Number(b.isDefaultMyDay) - Number(a.isDefaultMyDay) ||
      b.priority - a.priority
    );
  });
}
export function reorderFolders(
  folders: Folder[],
  id: string,
  targetId: string,
): Folder[] {
  const ordered = sortedFolders(folders);
  const from = ordered.findIndex(folder => folder.id === id);
  const target = ordered.findIndex(folder => folder.id === targetId);
  if (from < 0 || target < 0 || from === target) {
    return folders;
  }
  const [moving] = ordered.splice(from, 1);
  ordered.splice(target, 0, moving);
  const positions = new Map(ordered.map((folder, index) => [folder.id, index]));
  return folders.map(folder => ({
    ...folder,
    listOrder: positions.get(folder.id)!,
  }));
}
