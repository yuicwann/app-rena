import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { ProfilScreen } from '../src/features/profil/ProfilScreen';
import { useAuthStore } from '../src/store/authStore';
import { useSettingsStore } from '../src/store/settingsStore';

const mockBack = jest.fn();
const mockPush = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({ back: mockBack, push: mockPush }),
}));

jest.mock('@expo/vector-icons', () => ({
  Ionicons: () => null,
}));

jest.mock('react-native-safe-area-context', () => ({
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  SafeAreaView: require('react-native').View,
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

beforeEach(() => {
  jest.clearAllMocks();
  useAuthStore.getState().guestLogin('Budi Santoso');
  useSettingsStore.getState().setNickname('Budi Santoso');
});

afterEach(() => {
  jest.restoreAllMocks();
});

it('omits multi-module curriculum progress and restricts class options to XI TAV 1 and XI TAV 2', async () => {
  const screen = await render(<ProfilScreen />);

  expect(screen.queryByText('Kurikulum Radio TAV')).toBeNull();
  expect(screen.queryByText(/dari 4 Modul/)).toBeNull();
  expect(screen.getByText('Budi Santoso')).toBeTruthy();

  await fireEvent.press(screen.getByRole('button', { name: 'Edit Profil' }));

  const nameInput = screen.getByPlaceholderText('Nama siswa');
  await fireEvent.changeText(nameInput, 'Rina Wijaya');

  await fireEvent.press(screen.getByRole('combobox', { name: 'Kelas' }));
  expect(screen.getAllByText('XI TAV 1').length).toBeGreaterThanOrEqual(1);
  expect(screen.getByText('XI TAV 2')).toBeTruthy();
  expect(screen.queryByText('X TAV 1')).toBeNull();
  expect(screen.queryByText(/Test Class/)).toBeNull();

  await fireEvent.press(screen.getByText('XI TAV 2'));
  await fireEvent.press(screen.getByRole('button', { name: 'Simpan' }));

  expect(screen.getByText('Rina Wijaya')).toBeTruthy();
  expect(screen.getAllByText('XI TAV 2').length).toBeGreaterThanOrEqual(1);
  expect(screen.getByText('Profil berhasil diperbarui.')).toBeTruthy();
  expect(useSettingsStore.getState().nickname).toBe('Rina Wijaya');
});
