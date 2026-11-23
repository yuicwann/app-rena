import React from 'react';
import { AccessibilityInfo } from 'react-native';
import { fireEvent, render } from '@testing-library/react-native';
import { MateriAjarTopik1Screen } from './MateriAjarTopik1Screen';
import { MateriAjarTopik2Screen } from './MateriAjarTopik2Screen';
import { MateriAjarTopik3Screen } from './MateriAjarTopik3Screen';
import { MateriAjarTopik4Screen } from './MateriAjarTopik4Screen';

const mockPush = jest.fn();
const mockDismissTo = jest.fn();
const mockCompleteStep = jest.fn();
let mockCompletedSteps: string[] = [];
let mockIsGuest = false;
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush, dismissTo: mockDismissTo, back: jest.fn() }),
}));
jest.mock('@/store/authStore', () => ({
  useAuthStore: (select: (state: { isGuest: boolean }) => unknown) => select({ isGuest: mockIsGuest }),
}));
jest.mock('@/store/progressStore', () => ({
  useProgressStore: (select: (state: unknown) => unknown) => select({
    completedSteps: mockCompletedSteps, completeStep: mockCompleteStep,
  }),
}));
jest.mock('../hooks/useLessonAnimationActive', () => ({ useLessonAnimationActive: () => false }));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('react-native-safe-area-context', () => ({
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  SafeAreaView: require('react-native').View,
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

beforeEach(() => {
  mockPush.mockClear();
  mockDismissTo.mockClear();
  mockCompleteStep.mockReset().mockResolvedValue({ success: true });
  mockCompletedSteps = [];
  mockIsGuest = false;
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
  jest.spyOn(AccessibilityInfo, 'addEventListener').mockReturnValue({ remove: jest.fn() });
});
afterEach(() => jest.restoreAllMocks());

it('keeps Topik 1 mode, block selection, and playback controls working', async () => {
  const screen = await render(<MateriAjarTopik1Screen />);
  await fireEvent.press(screen.getByRole('button', { name: 'Jeda alur sinyal' }));
  expect(screen.getByRole('button', { name: 'Putar alur sinyal' })).toBeTruthy();
  await fireEvent.press(screen.getByLabelText('Pilih blok MIXER'));
  expect(screen.getByText('Mixer + Osilator Lokal (LO)')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Pilih Mode AM' }));
  expect(screen.getByText('Perjalanan Sinyal AM')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Pilih Mode FM' }));
  expect(screen.getByText('Perjalanan Sinyal FM')).toBeTruthy();
});

it('opens Materi 2 while Materi 1 progress sync is pending', async () => {
  mockCompleteStep.mockReturnValue(new Promise(() => {}));
  const screen = await render(<MateriAjarTopik1Screen />);
  await fireEvent.press(screen.getByRole('button', { name: 'Lanjut ke Materi 2' }));
  expect(mockCompleteStep).toHaveBeenCalledWith('m1-s1', undefined, 'modul-1');
  expect(mockPush).toHaveBeenCalledWith('/materi/tahap-2');
});

it('keeps the IF fixed while tuning and clamps the station range in Topik 2', async () => {
  const screen = await render(<MateriAjarTopik2Screen />);
  await fireEvent.press(screen.getByRole('button', { name: 'Naikkan frekuensi' }));
  expect(screen.getByText('1100 kHz')).toBeTruthy();
  expect(screen.getByText('1555 kHz')).toBeTruthy();
  expect(screen.getByText('455 kHz')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Pilih Mode FM' }));
  expect(screen.getByText('98.0 MHz')).toBeTruthy();
  expect(screen.getByText('108.7 MHz')).toBeTruthy();
  const slider = screen.getByRole('adjustable', { name: 'Frekuensi stasiun' });
  await fireEvent(slider, 'layout', { nativeEvent: { layout: { width: 100 } } });
  await fireEvent(slider, 'responderGrant', { nativeEvent: { locationX: 150 } });
  await fireEvent.press(screen.getByRole('button', { name: 'Naikkan frekuensi' }));
  expect(screen.getByRole('adjustable', { name: 'Frekuensi stasiun' }).props.accessibilityValue.now).toBe(108);
  await fireEvent(slider, 'responderGrant', { nativeEvent: { locationX: -20 } });
  await fireEvent.press(screen.getByRole('button', { name: 'Turunkan frekuensi' }));
  expect(screen.getByRole('adjustable', { name: 'Frekuensi stasiun' }).props.accessibilityValue.now).toBe(88);
  await fireEvent(slider, 'accessibilityAction', { nativeEvent: { actionName: 'increment' } });
  expect(screen.getByText('89.0 MHz')).toBeTruthy();
  expect(screen.getByText('10.7 MHz')).toBeTruthy();
});

it('can pause and resume the mixer monitor in Topik 2', async () => {
  const screen = await render(<MateriAjarTopik2Screen />);
  await fireEvent.press(screen.getByRole('button', { name: 'Jeda gelombang' }));
  expect(screen.getByRole('button', { name: 'Putar gelombang' })).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Putar gelombang' }));
  expect(screen.getByRole('button', { name: 'Jeda gelombang' })).toBeTruthy();
});

it('opens Materi 3 immediately from Materi 2 even while progress sync is pending', async () => {
  mockCompleteStep.mockReturnValue(new Promise(() => {}));
  const screen = await render(<MateriAjarTopik2Screen />);
  await fireEvent.press(screen.getByRole('button', { name: 'Lanjut ke Materi 3' }));
  expect(mockCompleteStep).toHaveBeenCalledWith('m1-s2', undefined, 'modul-1');
  expect(mockPush).toHaveBeenCalledWith('/materi/tahap-3');
});

it('does not resubmit a completed Materi 2 when continuing', async () => {
  mockCompletedSteps = ['m1-s2'];
  const screen = await render(<MateriAjarTopik2Screen />);
  await fireEvent.press(screen.getByRole('button', { name: 'Lanjut ke Materi 3' }));
  expect(mockCompleteStep).not.toHaveBeenCalled();
  expect(mockPush).toHaveBeenCalledWith('/materi/tahap-3');
});

it('updates the limiter verdict when changing mode, threshold, and enabled state', async () => {
  const screen = await render(<MateriAjarTopik3Screen />);
  await fireEvent.press(screen.getByRole('button', { name: 'Pilih Mode AM' }));
  expect(screen.getByText(/Ambang memotong sebagian/)).toBeTruthy();
  const slider = screen.getByRole('adjustable', { name: 'Ambang batas potong' });
  await fireEvent(slider, 'layout', { nativeEvent: { layout: { width: 100 } } });
  await fireEvent(slider, 'responderGrant', { nativeEvent: { locationX: 100 } });
  expect(screen.getByRole('adjustable', { name: 'Ambang batas potong' }).props.accessibilityValue.now).toBe(95);
  expect(screen.getByText(/Ambang berada di atas puncak/)).toBeTruthy();
  await fireEvent.press(screen.getByRole('switch', { name: 'Limiter' }));
  expect(screen.getByText('Limiter OFF')).toBeTruthy();
  expect(screen.getByText(/Limiter nonaktif: selubung/)).toBeTruthy();
});

it('exits to module list from top arrow and returns to Materi 2 from bottom back button in Materi 3', async () => {
  const screen = await render(<MateriAjarTopik3Screen />);
  await fireEvent.press(screen.getByRole('button', { name: 'Kembali ke Materi 2' }));
  expect(mockDismissTo).toHaveBeenCalledWith('/materi/tahap-2');
  await fireEvent.press(screen.getByRole('button', { name: 'Keluar ke Daftar Modul' }));
  expect(mockDismissTo).toHaveBeenCalledWith('/(tabs)/materi');
});

it('saves Materi 3 and continues to Materi 4', async () => {
  const screen = await render(<MateriAjarTopik3Screen />);
  await fireEvent.press(screen.getByRole('button', { name: 'Lanjut ke Materi 4' }));
  expect(mockCompleteStep).toHaveBeenCalledWith('m1-s3', undefined, 'modul-1');
  expect(mockPush).toHaveBeenCalledWith('/materi/tahap-4');
});

it('keeps the lesson open when saving progress is rejected', async () => {
  mockCompleteStep.mockResolvedValue({ success: false, error: 'Masuk kembali.' });
  const screen = await render(<MateriAjarTopik3Screen />);
  await fireEvent.press(screen.getByRole('button', { name: 'Lanjut ke Materi 4' }));
  expect(screen.getByText('Masuk kembali.')).toBeTruthy();
  expect(mockDismissTo).not.toHaveBeenCalled();
  expect(mockPush).not.toHaveBeenCalled();
});

it('does not resubmit completed Materi 3 when opening Materi 4', async () => {
  mockCompletedSteps = ['m1-s3'];
  const screen = await render(<MateriAjarTopik3Screen />);
  await fireEvent.press(screen.getByRole('button', { name: 'Lanjut ke Materi 4' }));
  expect(mockCompleteStep).not.toHaveBeenCalled();
  expect(mockPush).toHaveBeenCalledWith('/materi/tahap-4');
});

it('updates propagation, receiver strength, and pulse feedback from the same time setting', async () => {
  const screen = await render(<MateriAjarTopik4Screen />);
  expect(screen.getByText('12:00 WIB')).toBeTruthy();
  expect(screen.getByText('100%')).toBeTruthy();
  expect(screen.getByText('0/100')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Uji pancaran pulsa AM' }));
  expect(screen.getByText('Pulsa diterima RX lokal. Jalur menuju RX jauh teredam di lapisan D.')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Pilih malam hari' }));
  expect(screen.getByText('22:00 WIB')).toBeTruthy();
  expect(screen.getByText('0%')).toBeTruthy();
  expect(screen.getByText('70/100')).toBeTruthy();
  expect(screen.queryByText('Pulsa diterima RX lokal. Jalur menuju RX jauh teredam di lapisan D.')).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Uji pancaran pulsa AM' }));
  expect(screen.getByText('Pulsa diterima RX lokal melalui ground wave dan RX jauh melalui sky wave.')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Pilih siang hari' }));
  expect(screen.getByText('0/100')).toBeTruthy();
});

it('supports touch, stepper, and accessible time adjustments without exceeding bounds', async () => {
  const screen = await render(<MateriAjarTopik4Screen />);
  const slider = screen.getByRole('adjustable', { name: 'Jam atmosfer' });
  await fireEvent(slider, 'layout', { nativeEvent: { layout: { width: 180 } } });
  await fireEvent(slider, 'responderGrant', { nativeEvent: { locationX: 120 } });
  expect(screen.getByText('18:00 WIB')).toBeTruthy();
  expect(screen.getByText('33%')).toBeTruthy();
  expect(screen.getByText('47/100')).toBeTruthy();
  await fireEvent(slider, 'responderMove', { nativeEvent: { locationX: 500 } });
  expect(screen.getByText('24:00 WIB')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Tambah satu jam' }).props.accessibilityState.disabled).toBe(true);
  await fireEvent.press(screen.getByRole('button', { name: 'Kurangi satu jam' }));
  expect(screen.getByText('23:00 WIB')).toBeTruthy();
  await fireEvent(slider, 'responderGrant', { nativeEvent: { locationX: -10 } });
  expect(screen.getByText('06:00 WIB')).toBeTruthy();
  await fireEvent(slider, 'accessibilityAction', { nativeEvent: { actionName: 'increment' } });
  expect(screen.getByText('07:00 WIB')).toBeTruthy();
});

it('respects reduced motion while keeping the pulse experiment usable', async () => {
  const screen = await render(<MateriAjarTopik4Screen />);
  expect(screen.getByRole('button', { name: 'Putar propagasi' }).props.accessibilityState.disabled).toBe(true);
  await fireEvent.press(screen.getByRole('button', { name: 'Uji pancaran pulsa AM' }));
  expect(screen.getByText(/Pulsa diterima RX lokal\./)).toBeTruthy();
});

it('saves the final material step and returns to the module list', async () => {
  const screen = await render(<MateriAjarTopik4Screen />);
  await fireEvent.press(screen.getByRole('button', { name: 'Lanjut ke Simulasi' }));
  expect(mockCompleteStep).toHaveBeenCalledWith('m1-s4', undefined, 'modul-1');
  expect(mockDismissTo).toHaveBeenCalledWith('/materi/simulasi');
});

it('allows retrying a failed final save without leaving the lesson', async () => {
  mockCompleteStep.mockRejectedValueOnce(new Error('Connection failed'));
  const screen = await render(<MateriAjarTopik4Screen />);
  await fireEvent.press(screen.getByRole('button', { name: 'Lanjut ke Simulasi' }));
  expect(screen.getByText('Progres belum tersimpan. Silakan coba lagi.')).toBeTruthy();
  expect(mockDismissTo).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('button', { name: 'Lanjut ke Simulasi' }));
  expect(mockDismissTo).toHaveBeenCalledWith('/materi/simulasi');
});

it('does not resave a completed final step', async () => {
  mockCompletedSteps = ['m1-s4'];
  const screen = await render(<MateriAjarTopik4Screen />);
  await fireEvent.press(screen.getByRole('button', { name: 'Lanjut ke Simulasi' }));
  expect(mockCompleteStep).not.toHaveBeenCalled();
  expect(mockDismissTo).toHaveBeenCalledWith('/materi/simulasi');
});

it('blocks guest completion and preserves back navigation to Materi 3 and module list', async () => {
  mockIsGuest = true;
  const screen = await render(<MateriAjarTopik4Screen />);
  await fireEvent.press(screen.getByRole('button', { name: 'Lanjut ke Simulasi' }));
  expect(mockCompleteStep).not.toHaveBeenCalled();
  expect(mockDismissTo).not.toHaveBeenCalled();
  expect(screen.getByText('Masuk dengan akun kelas untuk menyimpan progres belajar.')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Kembali ke Materi 3' }));
  expect(mockDismissTo).toHaveBeenCalledWith('/materi/tahap-3');
  await fireEvent.press(screen.getByRole('button', { name: 'Keluar ke Daftar Modul' }));
  expect(mockDismissTo).toHaveBeenCalledWith('/(tabs)/materi');
});
