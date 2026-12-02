import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

export function LaunchScreen() {
  return (
    <View style={launchStyles.screen} accessibilityLabel="Đang mở list todo">
      <Image
        source={require('../assets/my-day-background.jpg')}
        resizeMode="cover"
        accessible={false}
        style={launchStyles.image}
      />
      <View style={launchStyles.panel}>
        <Text style={launchStyles.title}>list todo.</Text>
        <Text style={launchStyles.author}>by ngọc uyên</Text>
      </View>
    </View>
  );
}

const launchStyles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
  panel: {
    width: 300,
    maxWidth: '90%',
    minHeight: 128,
    padding: 16,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  title: { color: '#A73532', fontSize: 40, fontWeight: '700' },
  author: { color: '#432D21', fontSize: 17 },
});
