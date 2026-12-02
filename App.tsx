import React, { useEffect, useState } from 'react';
import {
  BackHandler,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StatusBar,
  Text,
  View,
} from 'react-native';
import { List, Sun } from 'lucide-react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { TaskProvider, useTasks } from './src/context/TaskContext';
import { HomeScreen } from './src/screens/HomeScreen';
import { FolderDetailScreen } from './src/screens/FolderDetailScreen';
import { Button, styles, theme } from './src/components/ui';
import { LaunchScreen } from './src/components/LaunchScreen';
function Planner() {
  const { ready, error, retry } = useTasks();
  const [selected, setSelected] = useState<string | null>(null);
  useEffect(() => {
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!selected) {
        return false;
      }
      setSelected(null);
      return true;
    });
    return () => listener.remove();
  }, [selected]);
  if (!ready && !error) {
    return (
      <View style={styles.screen}>
        <StatusBar barStyle="dark-content" />
        <LaunchScreen />
      </View>
    );
  }
  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar barStyle="dark-content" />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {!!error && (
          <View style={styles.content}>
            <Text style={styles.text} accessibilityRole="alert">
              {error}
            </Text>
            <Button label="Thử lại" onPress={retry} />
          </View>
        )}
        {!ready ? null : selected ? (
          <FolderDetailScreen
            key={selected}
            id={selected}
            onBack={() => setSelected(null)}
          />
        ) : (
          <HomeScreen onSelect={setSelected} />
        )}
        {ready && (!selected || selected === 'my-day') && (
          <View accessibilityRole="tablist" style={[styles.dock, styles.row]}>
            {[
              { label: 'Ngày của tôi', value: 'my-day', Icon: Sun },
              { label: 'Danh sách', value: null, Icon: List },
            ].map(tab => {
              const active =
                tab.value === selected ||
                (tab.value === null && selected !== 'my-day');
              return (
                <Pressable
                  key={tab.label}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: active }}
                  onPress={() => setSelected(tab.value)}
                  style={({ pressed }) => [
                    {
                      flex: 1,
                      minHeight: 56,
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 4,
                      borderRadius: 14,
                      backgroundColor: active ? theme.selected : 'transparent',
                    },
                    pressed && styles.pressed,
                  ]}
                >
                  <tab.Icon
                    size={20}
                    color={active ? theme.accent : theme.muted}
                  />
                  <Text
                    style={[
                      styles.muted,
                      active && { color: theme.accent, fontWeight: '700' },
                    ]}
                  >
                    {tab.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
export default function App() {
  return (
    <SafeAreaProvider>
      <TaskProvider>
        <Planner />
      </TaskProvider>
    </SafeAreaProvider>
  );
}
