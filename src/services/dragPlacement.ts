export interface CardLayout {
  y: number;
  height: number;
}
export function dragPlacement(
  ids: string[],
  id: string,
  offset: number,
  layouts: Map<string, CardLayout>,
  gap = 8,
) {
  const from = ids.indexOf(id);
  const layout = layouts.get(id);
  if (from < 0 || !layout) {
    return null;
  }
  const center = layout.y + layout.height / 2 + offset;
  let target = from;
  ids.forEach((otherId, index) => {
    const other = layouts.get(otherId);
    if (!other) {
      return;
    }
    const midpoint = other.y + other.height / 2;
    if (index > from && center > midpoint) {
      target = Math.max(target, index);
    }
    if (index < from && center < midpoint) {
      target = Math.min(target, index);
    }
  });
  const targetLayout = layouts.get(ids[target])!;
  const shifts = new Map<string, number>();
  ids.forEach((otherId, index) => {
    if (index > from && index <= target) {
      shifts.set(otherId, -layout.height - gap);
    }
    if (index < from && index >= target) {
      shifts.set(otherId, layout.height + gap);
    }
  });
  return {
    targetId: ids[target],
    height: layout.height,
    top:
      target > from
        ? targetLayout.y + targetLayout.height - layout.height
        : targetLayout.y,
    shifts,
  };
}
