import React from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { X } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export const theme = {
  background: '#080B10',
  surface: '#111923',
  card: '#17202B',
  border: '#2D3C49',
  text: '#F8FAFC',
  muted: '#A6B5C4',
  accent: '#A3D9E1',
  accentInk: '#102F36',
  danger: '#FFB4AB',
};
export function Button({
  label,
  onPress,
  disabled = false,
  variant = 'secondary',
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  variant?: 'primary' | 'secondary' | 'danger';
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        variant === 'primary' && { backgroundColor: theme.accent },
        variant === 'danger' && { borderColor: theme.danger, borderWidth: 1 },
        disabled && { opacity: 0.45 },
        pressed && styles.pressed,
      ]}
    >
      <Text
        style={[
          styles.buttonText,
          variant === 'primary' && { color: theme.accentInk },
          variant === 'danger' && { color: theme.danger },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}
export function IconButton({
  label,
  onPress,
  children,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  children: React.ReactNode;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.iconButton,
        disabled && { opacity: 0.35 },
        pressed && styles.pressed,
      ]}
    >
      {children}
    </Pressable>
  );
}
export function FieldError({ message }: { message: string }) {
  return message ? (
    <Text
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={styles.error}
    >
      {message}
    </Text>
  ) : null;
}
export function Sheet({
  title,
  onClose,
  children,
  footer,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <Modal
      transparent
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View
          accessibilityViewIsModal
          style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 16) }]}
        >
          <View style={styles.handle} />
          <View style={styles.row}>
            <Text
              accessibilityRole="header"
              style={[styles.title, { fontSize: 22 }]}
            >
              {title}
            </Text>
            <IconButton label="Đóng" onPress={onClose}>
              <X size={22} color={theme.text} />
            </IconButton>
          </View>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingBottom: 8 }}
          >
            {children}
          </ScrollView>
          {footer && <View style={styles.sheetFooter}>{footer}</View>}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
export const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.background },
  content: {
    padding: 20,
    gap: 16,
    width: '100%',
    maxWidth: 600,
    alignSelf: 'center',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: {
    color: theme.text,
    fontSize: 28,
    fontWeight: '700',
    flexShrink: 1,
    flexGrow: 1,
  },
  text: { color: theme.text, fontSize: 16, lineHeight: 24 },
  muted: { color: theme.muted, fontSize: 14, lineHeight: 21 },
  section: {
    color: theme.muted,
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: 1,
  },
  button: {
    minHeight: 48,
    minWidth: 48,
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderRadius: 14,
    backgroundColor: '#253442',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    color: '#BFE6EF',
    fontWeight: '700',
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
  iconButton: {
    width: 48,
    minHeight: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.65, backgroundColor: '#36515D' },
  input: {
    minHeight: 52,
    backgroundColor: '#1C2631',
    color: theme.text,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 14,
    padding: 14,
    fontSize: 16,
    lineHeight: 24,
    marginVertical: 8,
  },
  error: {
    color: theme.danger,
    fontSize: 14,
    lineHeight: 21,
    marginBottom: 12,
  },
  overlay: {
    flex: 1,
    backgroundColor: '#00000099',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: theme.surface,
    paddingHorizontal: 20,
    paddingTop: 10,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    maxHeight: '90%',
    gap: 12,
    width: '100%',
    maxWidth: 600,
    alignSelf: 'center',
  },
  handle: {
    width: 36,
    height: 4,
    backgroundColor: theme.border,
    borderRadius: 2,
    alignSelf: 'center',
  },
  sheetFooter: {
    borderTopWidth: 1,
    borderColor: theme.border,
    paddingTop: 12,
    gap: 8,
  },
  dock: {
    padding: 16,
    gap: 8,
    backgroundColor: theme.surface,
    borderTopWidth: 1,
    borderColor: theme.border,
  },
  card: {
    padding: 16,
    borderRadius: 18,
    backgroundColor: theme.card,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: theme.border,
  },
});
