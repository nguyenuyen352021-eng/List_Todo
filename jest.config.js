module.exports = {
  preset: '@react-native/jest-preset',
  watchman: false,
  transform: { '^.+\\.(js|jsx|ts|tsx|mjs)$': 'babel-jest' },
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?|lucide-react-native|react-native-svg)/)',
  ],
};
