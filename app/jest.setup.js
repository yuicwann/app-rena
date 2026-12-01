/* eslint-disable @typescript-eslint/no-require-imports */
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

const mockSecureStoreMemory = new Map();
jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(async (key) => mockSecureStoreMemory.get(key) ?? null),
  setItemAsync: jest.fn(async (key, value) => {
    mockSecureStoreMemory.set(key, value);
  }),
  deleteItemAsync: jest.fn(async (key) => {
    mockSecureStoreMemory.delete(key);
  }),
}));

jest.mock('expo-audio', () => {
  const mockPlayer = {
    play: jest.fn(),
    pause: jest.fn(),
    seekTo: jest.fn(() => Promise.resolve()),
    replace: jest.fn(),
    remove: jest.fn(),
    muted: false,
    volume: 1,
    playing: false,
    currentTime: 0,
  };
  return {
    __esModule: true,
    useAudioPlayer: jest.fn(() => mockPlayer),
    createAudioPlayer: jest.fn(() => mockPlayer),
    setAudioModeAsync: jest.fn(() => Promise.resolve()),
  };
});
