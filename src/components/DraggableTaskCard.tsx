import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  PanResponder,
  StyleSheet,
  StyleProp,
  ViewStyle,
} from 'react-native';
import { styles, theme } from './ui';

export function DraggableTaskCard({
  disabled,
  onDraggingChange,
  onDrop,
  onDragMove,
  previewOffset = 0,
  onMeasure,
  children,
  style,
}: {
  style?: StyleProp<ViewStyle>;
  disabled: boolean;
  onDraggingChange: (dragging: boolean) => void;
  onDrop: (offset: number) => void;
  onDragMove: (offset: number) => void;
  previewOffset?: number;
  onMeasure: (y: number, height: number) => void;
  children: (beginDrag: () => void) => React.ReactNode;
}) {
  const offset = useRef(new Animated.Value(0)).current;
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
      onMoveShouldSetPanResponderCapture: () => active.current,
      onPanResponderGrant: () => {
        captured.current = true;
      },
      onPanResponderMove: (_event, gesture) => {
        offset.setValue(gesture.dy);
        latest.current.onDragMove(gesture.dy);
      },
      onPanResponderRelease: (_event, gesture) => finish(gesture.dy),
      onPanResponderTerminate: () => finish(),
      onPanResponderTerminationRequest: () => !active.current,
      onShouldBlockNativeResponder: () => active.current,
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
    <Animated.View
      {...handlers.panHandlers}
      onTouchEnd={() => {
        if (active.current && !captured.current) {
          finish();
        }
      }}
      onLayout={event =>
        onMeasure(event.nativeEvent.layout.y, event.nativeEvent.layout.height)
      }
      style={[
        styles.card,
        styles.row,
        cardStyles.card,
        style,
        dragging && cardStyles.dragging,
        { transform: [{ translateY: dragging ? offset : previewOffset }] },
      ]}
    >
      {children(() => {
        if (latest.current.disabled) {
          return;
        }
        active.current = true;
        setDragging(true);
        latest.current.onDraggingChange(true);
      })}
    </Animated.View>
  );
}
const cardStyles = StyleSheet.create({
  card: { minHeight: 88, borderWidth: 2 },
  dragging: {
    zIndex: 100,
    elevation: 8,
    opacity: 0.9,
    borderWidth: 2,
    borderColor: theme.accent,
  },
});
