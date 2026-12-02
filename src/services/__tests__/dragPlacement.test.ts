import { dragPlacement } from '../dragPlacement';

const layouts = new Map([
  ['a', { y: 0, height: 80 }],
  ['b', { y: 88, height: 140 }],
  ['c', { y: 236, height: 100 }],
]);

test('previews the destination and shifts cards when dragging down across different heights', () => {
  const result = dragPlacement(['a', 'b', 'c'], 'a', 260, layouts)!;
  expect(result.targetId).toBe('c');
  expect(result.top).toBe(256);
  expect(result.height).toBe(80);
  expect([...result.shifts]).toEqual([
    ['b', -88],
    ['c', -88],
  ]);
});

test('previews dragging upward and leaves the other group outside the reorder', () => {
  const result = dragPlacement(['b', 'c'], 'c', -300, layouts)!;
  expect(result.targetId).toBe('b');
  expect(result.top).toBe(88);
  expect([...result.shifts]).toEqual([['b', 108]]);
});

test('keeps the current slot until the adjacent midpoint is crossed', () => {
  const result = dragPlacement(['a', 'b', 'c'], 'a', 118, layouts)!;
  expect(result.targetId).toBe('a');
  expect(result.top).toBe(0);
  expect(result.shifts.size).toBe(0);
});

test('ignores a card without a measured layout', () => {
  expect(dragPlacement(['a', 'missing'], 'missing', 20, layouts)).toBeNull();
});
