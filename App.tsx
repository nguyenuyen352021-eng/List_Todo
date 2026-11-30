import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  Text,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { TaskProvider, useTasks } from './src/context/TaskContext';
import { HomeScreen } from './src/screens/HomeScreen';
import { FolderDetailScreen } from './src/screens/FolderDetailScreen';
import { Button, styles } from './src/components/ui';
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
  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar barStyle="light-content" />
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
        {!ready ? (
          !error && (
            <ActivityIndicator
              style={{ flex: 1 }}
              color="#A3D9E1"
              accessibilityLabel="Đang tải dữ liệu"
            />
          )
        ) : selected ? (
          <FolderDetailScreen
            key={selected}
            id={selected}
            onBack={() => setSelected(null)}
          />
        ) : (
          <HomeScreen onSelect={setSelected} />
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
