import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  PanResponder,
  Pressable,
  Text,
  StyleSheet,
  StyleProp,
  ViewStyle,
  View,
} from 'react-native';
import { styles, theme } from './ui';

export function DraggableTaskCard({
  disabled,
  dragAcrossColumns = false,
  dragScrollOffset = 0,
  onDelete,
  onDraggingChange,
  onDrop,
  onDragMove,
  previewOffset = 0,
  onMeasure,
  children,
  style,
  swipeActions,
  swipeWidth,
  onSwipeOpen,
  closeSwipe,
}: {
  style?: StyleProp<ViewStyle>;
  swipeActions?: React.ReactNode;
  swipeWidth?: number;
  onSwipeOpen?: () => void;
  closeSwipe?: boolean;
  onDelete?: () => void;
  disabled: boolean;
  dragAcrossColumns?: boolean;
  dragScrollOffset?: number;
  onDraggingChange: (dragging: boolean) => void;
  onDrop: (offset: number, horizontalOffset?: number) => void;
  onDragMove: (
    offset: number,
    horizontalOffset?: number,
    pageX?: number,
  ) => void;
  previewOffset?: number;
  onMeasure: (y: number, height: number) => void;
  children: (beginDrag: () => void) => React.ReactNode;
}) {
  const offset = useRef(new Animated.Value(0)).current;
  const dragX = useRef(new Animated.Value(0)).current;
  const horizontal = useRef(new Animated.Value(0)).current;
  const swipeStart = useRef(0);
  const swiping = useRef(false);
  const swipePosition = useRef(0);
  const latestSwipeOpen = useRef(onSwipeOpen);
  latestSwipeOpen.current = onSwipeOpen;
  const latestDelete = useRef(onDelete);
  latestDelete.current = onDelete ?? (swipeActions ? () => {} : undefined);
  const actionWidth = swipeActions ? swipeWidth ?? 240 : 88;
  const settleSwipe = useCallback(
    (open: boolean) => {
      swipePosition.current = open ? -actionWidth : 0;
      Animated.spring(horizontal, {
        toValue: open ? -actionWidth : 0,
        useNativeDriver: true,
        bounciness: 0,
      }).start();
    },
    [actionWidth, horizontal],
  );
  const active = useRef(false);
  const captured = useRef(false);
  const [dragging, setDragging] = useState(false);
  const latest = useRef({ disabled, onDraggingChange, onDrop, onDragMove });
  latest.current = { disabled, onDraggingChange, onDrop, onDragMove };
  const finish = (dy?: number, dx = 0) => {
    if (!active.current) {
      return;
    }
    active.current = false;
    captured.current = false;
    offset.setValue(0);
    dragX.setValue(0);
    setDragging(false);
    latest.current.onDraggingChange(false);
    if (dy !== undefined) {
      if (dragAcrossColumns) latest.current.onDrop(dy, dx);
      else latest.current.onDrop(dy);
    }
  };
  const handlers = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponderCapture: (_event, gesture) =>
        active.current ||
        (!!latestDelete.current &&
          Math.abs(gesture.dx) > 12 &&
          Math.abs(gesture.dx) > Math.abs(gesture.dy) * 1.5),
      onPanResponderGrant: () => {
        captured.current = true;
        swiping.current = !active.current;
        swipeStart.current = swipePosition.current;
        horizontal.stopAnimation(value => {
          swipeStart.current = value;
        });
      },
      onPanResponderMove: (_event, gesture) => {
        if (!active.current) {
          swipePosition.current = Math.max(
            -actionWidth,
            Math.min(0, swipeStart.current + gesture.dx),
          );
          horizontal.setValue(swipePosition.current);
          return;
        }
        dragX.setValue(dragAcrossColumns ? gesture.dx : 0);
        offset.setValue(gesture.dy);
        if (dragAcrossColumns)
          latest.current.onDragMove(gesture.dy, gesture.dx, gesture.moveX);
        else latest.current.onDragMove(gesture.dy);
      },
      onPanResponderRelease: (_event, gesture) => {
        captured.current = false;
        swiping.current = false;
        if (active.current) {
          finish(gesture.dy, gesture.dx);
        } else {
          // A right swipe from an open card closes it even when the card was
          // already fully translated before this gesture started.
          const open =
            swipeStart.current < -44 ? gesture.dx < 44 : gesture.dx < -44;
          settleSwipe(open);
          if (open) latestSwipeOpen.current?.();
        }
      },
      onPanResponderTerminate: () => {
        captured.current = false;
        swiping.current = false;
        finish();
        settleSwipe(swipePosition.current < -44);
      },
      // Keep the surrounding ScrollView from cancelling a horizontal swipe.
      onPanResponderTerminationRequest: () => false,
      onShouldBlockNativeResponder: () => true,
    }),
  ).current;
  useEffect(
    () => () => {
      if (active.current) {
        latest.current.onDraggingChange(false);
      }
    },
    [],
  );
  useEffect(() => {
    if (closeSwipe && swipePosition.current < 0) {
      settleSwipe(false);
    }
  }, [closeSwipe, settleSwipe]);
  return (
    <View
      onLayout={event =>
        onMeasure(event.nativeEvent.layout.y, event.nativeEvent.layout.height)
      }
      style={[cardStyles.slot, dragging && cardStyles.draggingSlot]}
    >
      <Animated.View
        {...handlers.panHandlers}
        onTouchEnd={() => {
          if (active.current && !captured.current) {
            finish();
          }
        }}
        style={{
          transform: [
            { translateY: dragging ? offset : previewOffset },
            {
              translateX: Animated.add(dragX, dragging ? dragScrollOffset : 0),
            },
          ],
        }}
      >
        {(onDelete || swipeActions) && (
          <Animated.View
            style={[
              cardStyles.deleteUnderlay,
              { width: actionWidth },
              {
                opacity: horizontal.interpolate({
                  inputRange: [-actionWidth, 0],
                  outputRange: [1, 0],
                  extrapolate: 'clamp',
                }),
              },
            ]}
          >
            {swipeActions ?? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Xóa task"
                onPress={onDelete}
                disabled={dragging}
                style={cardStyles.deleteButton}
              >
                <Text style={cardStyles.deleteText}>Xóa</Text>
              </Pressable>
            )}
          </Animated.View>
        )}
        <Animated.View
          style={[
            styles.card,
            styles.row,
            cardStyles.card,
            style,
            cardStyles.stableCard,
            dragging && cardStyles.dragging,
            { transform: [{ translateX: horizontal }] },
          ]}
        >
          {children(() => {
            if (latest.current.disabled || swiping.current) {
              return;
            }
            settleSwipe(false);
            active.current = true;
            setDragging(true);
            latest.current.onDraggingChange(true);
          })}
        </Animated.View>
      </Animated.View>
    </View>
  );
}
const cardStyles = StyleSheet.create({
  deleteUnderlay: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    right: 0,
    alignItems: 'flex-end',
    paddingBottom: 0,
  },
  deleteButton: {
    width: 88,
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.danger,
    borderRadius: 15,
  },
  deleteText: { color: '#FFFFFF', fontWeight: '700' },
  slot: { marginBottom: 8 },
  draggingSlot: { zIndex: 100, elevation: 8 },
  card: { minHeight: 88 },
  // Keep layout measurements identical before and during a drag. The slot
  // owns the gap, so dragPlacement receives only the visible card height.
  stableCard: { marginBottom: 0, borderWidth: 2 },
  dragging: { opacity: 0.75, borderColor: theme.accent },
});
