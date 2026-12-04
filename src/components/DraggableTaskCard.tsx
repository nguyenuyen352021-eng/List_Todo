import React, { useEffect, useRef, useState } from 'react';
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
  onDelete,
  onDraggingChange,
  onDrop,
  onDragMove,
  previewOffset = 0,
  onMeasure,
  children,
  style,
}: {
  style?: StyleProp<ViewStyle>;
  onDelete?: () => void;
  disabled: boolean;
  onDraggingChange: (dragging: boolean) => void;
  onDrop: (offset: number) => void;
  onDragMove: (offset: number) => void;
  previewOffset?: number;
  onMeasure: (y: number, height: number) => void;
  children: (beginDrag: () => void) => React.ReactNode;
}) {
  const offset = useRef(new Animated.Value(0)).current;
  const horizontal = useRef(new Animated.Value(0)).current;
  const swipeStart = useRef(0);
  const swiping = useRef(false);
  const swipePosition = useRef(0);
  const latestDelete = useRef(onDelete);
  latestDelete.current = onDelete;
  const settleSwipe = (open: boolean) => {
    swipePosition.current = open ? -88 : 0;
    Animated.spring(horizontal, {
      toValue: open ? -88 : 0,
      useNativeDriver: true,
      bounciness: 0,
    }).start();
  };
  const active = useRef(false);
  const captured = useRef(false);
  const [dragging, setDragging] = useState(false);
  const latest = useRef({ disabled, onDraggingChange, onDrop, onDragMove });
  latest.current = { disabled, onDraggingChange, onDrop, onDragMove };
  const finish = (dy?: number) => {
    if (!active.current) {
      return;
    }
    active.current = false;
    captured.current = false;
    offset.setValue(0);
    setDragging(false);
    latest.current.onDraggingChange(false);
    if (dy !== undefined) {
      latest.current.onDrop(dy);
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
            -88,
            Math.min(0, swipeStart.current + gesture.dx),
          );
          horizontal.setValue(swipePosition.current);
          return;
        }
        offset.setValue(gesture.dy);
        latest.current.onDragMove(gesture.dy);
      },
      onPanResponderRelease: (_event, gesture) => {
        captured.current = false;
        swiping.current = false;
        if (active.current) {
          finish(gesture.dy);
        } else {
          settleSwipe(swipeStart.current + gesture.dx < -44);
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
          transform: [{ translateY: dragging ? offset : previewOffset }],
        }}
      >
        {onDelete && (
          <Animated.View
            style={[
              cardStyles.deleteUnderlay,
              {
                opacity: horizontal.interpolate({
                  inputRange: [-88, 0],
                  outputRange: [1, 0],
                  extrapolate: 'clamp',
                }),
              },
            ]}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Xóa task"
              onPress={onDelete}
              disabled={dragging}
              style={cardStyles.deleteButton}
            >
              <Text style={cardStyles.deleteText}>Xóa</Text>
            </Pressable>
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
    left: 0,
    right: 0,
    alignItems: 'flex-end',
    paddingBottom: 10,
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
