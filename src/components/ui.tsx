import React from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
export function Button({
  label,
  onPress,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={[styles.button, disabled && { opacity: 0.4 }]}
    >
      <Text style={styles.buttonText}>{label}</Text>
    </Pressable>
  );
}
export function Sheet({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <Modal transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <View style={styles.row}>
            <Text style={styles.title}>{title}</Text>
            <Button label="Đóng" onPress={onClose} />
          </View>
          <ScrollView keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
export const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#080B10' },
  content: { padding: 22, gap: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  title: { color: '#F8FAFC', fontSize: 25, fontWeight: '700', flex: 1 },
  text: { color: '#EEF2F6', fontSize: 17 },
  muted: { color: '#99A7B5', fontSize: 14 },
  button: {
    paddingHorizontal: 13,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#253442',
  },
  buttonText: { color: '#BFE6EF', fontWeight: '600', fontSize: 14 },
  input: {
    backgroundColor: '#1C2631',
    color: '#FFFFFF',
    borderRadius: 12,
    padding: 15,
    fontSize: 17,
    marginVertical: 10,
  },
  overlay: {
    flex: 1,
    backgroundColor: '#00000099',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#111923',
    padding: 22,
    paddingBottom: 40,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '88%',
    gap: 16,
  },
  card: {
    padding: 18,
    borderRadius: 16,
    backgroundColor: '#17202B',
    marginBottom: 10,
  },
});
