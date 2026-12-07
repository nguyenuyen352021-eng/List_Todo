import React from 'react';
import {
  Animated,
  PanResponder,
  PanResponderCallbacks,
  StyleSheet,
  Text,
} from 'react-native';
import { act, create } from 'react-test-renderer';
import { DraggableTaskCard } from '../DraggableTaskCard';

describe('task swipe', () => {
  afterEach(() => jest.restoreAllMocks());

  it.each([164, 246])('reveals folder actions on the right at width %i', width => {
    let handlers: PanResponderCallbacks = {};
    const originalCreate = PanResponder.create;
    jest.spyOn(PanResponder, 'create').mockImplementation(config => {
      handlers = config;
      return originalCreate(config);
    });
    const spring = jest.spyOn(Animated, 'spring');
    const onSwipeOpen = jest.fn();
    let tree: ReturnType<typeof create>;
    act(() => {
      tree = create(
        <DraggableTaskCard
          disabled={false}
          swipeActions={<Text>Sửa · Ẩn</Text>}
          swipeWidth={width}
          onSwipeOpen={onSwipeOpen}
          onDrop={jest.fn()}
          onDragMove={jest.fn()}
          onDraggingChange={jest.fn()}
          onMeasure={jest.fn()}
        >
          {() => null}
        </DraggableTaskCard>,
      );
    });
    const underlay = StyleSheet.flatten(
      tree!.root.findAllByType(Animated.View)[1].props.style,
    );
    expect(underlay).toEqual(expect.objectContaining({ right: 0, width }));
    expect(underlay.left).toBeUndefined();
    const event = {} as Parameters<NonNullable<typeof handlers.onPanResponderGrant>>[0];
    const gesture = { dx: -70, dy: 2 } as Parameters<NonNullable<typeof handlers.onPanResponderMove>>[1];
    act(() => {
      handlers.onPanResponderGrant!(event, gesture);
      handlers.onPanResponderMove!(event, gesture);
      handlers.onPanResponderRelease!(event, gesture);
    });
    expect(spring).toHaveBeenLastCalledWith(
      expect.anything(),
      expect.objectContaining({ toValue: -width }),
    );
    expect(onSwipeOpen).toHaveBeenCalledTimes(1);
    act(() => tree!.unmount());
  });

  it('keeps card dimensions stable and drops at the preview offset', () => {
    let handlers: PanResponderCallbacks = {};
    const originalCreate = PanResponder.create;
    jest.spyOn(PanResponder, 'create').mockImplementation(config => {
      handlers = config;
      return originalCreate(config);
    });
    const onDrop = jest.fn();
    const onDragMove = jest.fn();
    const onDraggingChange = jest.fn();
    let beginDrag = () => {};
    let tree: ReturnType<typeof create>;
    act(() => {
      tree = create(
        <DraggableTaskCard
          disabled={false}
          onDrop={onDrop}
          onDragMove={onDragMove}
          onDraggingChange={onDraggingChange}
          onMeasure={jest.fn()}
          style={{ borderWidth: 0, marginBottom: 8 }}
        >
          {begin => {
            beginDrag = begin;
            return null;
          }}
        </DraggableTaskCard>,
      );
    });
    const cardStyle = () =>
      StyleSheet.flatten(
        tree!.root.findAllByType(Animated.View)[1].props.style,
      );
    const before = cardStyle();
    act(() => beginDrag());
    expect(cardStyle().borderWidth).toBe(before.borderWidth);
    expect(cardStyle().marginBottom).toBe(0);
    const event = {} as Parameters<
      NonNullable<typeof handlers.onPanResponderGrant>
    >[0];
    const gesture = { dx: 0, dy: 210 } as Parameters<
      NonNullable<typeof handlers.onPanResponderMove>
    >[1];
    act(() => {
      handlers.onPanResponderGrant!(event, gesture);
      handlers.onPanResponderMove!(event, gesture);
    });
    expect(onDragMove).toHaveBeenLastCalledWith(210);
    act(() => {
      handlers.onPanResponderRelease!(event, gesture);
    });
    expect(onDrop).toHaveBeenCalledTimes(1);
    expect(onDrop).toHaveBeenCalledWith(210);
    expect(onDraggingChange.mock.calls).toEqual([[true], [false]]);
    act(() => tree!.unmount());
  });

  it('keeps the swipe responder and leaves delete open after release or cancellation', () => {
    let handlers: PanResponderCallbacks = {};
    const originalCreate = PanResponder.create;
    jest.spyOn(PanResponder, 'create').mockImplementation(config => {
      handlers = config;
      return originalCreate(config);
    });
    const spring = jest.spyOn(Animated, 'spring');
    const stop = jest.spyOn(Animated.Value.prototype, 'stopAnimation');
    const onDraggingChange = jest.fn();
    let beginDrag = () => {};
    let tree: ReturnType<typeof create>;
    act(() => {
      tree = create(
        <DraggableTaskCard
          disabled={false}
          onDelete={jest.fn()}
          onDraggingChange={onDraggingChange}
          onDrop={jest.fn()}
          onDragMove={jest.fn()}
          onMeasure={jest.fn()}
        >
          {begin => {
            beginDrag = begin;
            return null;
          }}
        </DraggableTaskCard>,
      );
    });
    const event = {} as Parameters<
      NonNullable<typeof handlers.onPanResponderGrant>
    >[0];
    const gesture = { dx: -70, dy: 2 } as Parameters<
      NonNullable<typeof handlers.onPanResponderMove>
    >[1];
    act(() => {
      handlers.onPanResponderGrant!(event, gesture);
      handlers.onPanResponderMove!(event, gesture);
      beginDrag();
    });
    expect(stop).toHaveBeenCalled();
    expect(onDraggingChange).not.toHaveBeenCalled();
    expect(handlers.onPanResponderTerminationRequest!(event, gesture)).toBe(
      false,
    );
    expect(handlers.onShouldBlockNativeResponder!(event, gesture)).toBe(true);
    act(() => {
      handlers.onPanResponderRelease!(event, gesture);
    });
    expect(spring).toHaveBeenLastCalledWith(
      expect.anything(),
      expect.objectContaining({ toValue: -88 }),
    );
    act(() => {
      handlers.onPanResponderTerminate!(event, gesture);
    });
    expect(spring).toHaveBeenLastCalledWith(
      expect.anything(),
      expect.objectContaining({ toValue: -88 }),
    );
    act(() => tree!.unmount());
  });
});
