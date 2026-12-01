import React from 'react';
import { AccessibilityInfo } from 'react-native';
import { fireEvent, render } from '@testing-library/react-native';
import { MateriAjarTopik1Screen } from './MateriAjarTopik1Screen';
import { MateriAjarTopik2Screen } from './MateriAjarTopik2Screen';
import { MateriAjarTopik3Screen } from './MateriAjarTopik3Screen';
import { MateriAjarTopik4Screen } from './MateriAjarTopik4Screen';
import { MateriAjarTopik5Screen } from './MateriAjarTopik5Screen';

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

async function scrollToBottom(screen: Awaited<ReturnType<typeof render>>) {
  const scrollView = screen.getByTestId('materi-lesson-scroll');
  await fireEvent(scrollView, 'layout', { nativeEvent: { layout: { height: 600 } } });
  await fireEvent(scrollView, 'contentSizeChange', 360, 1400);
  await fireEvent.scroll(scrollView, {
    nativeEvent: {
      contentOffset: { y: 800, x: 0 },
      layoutMeasurement: { height: 600, width: 360 },
      contentSize: { height: 1400, width: 360 },
    },
  });
}

it('requires scrolling to bottom before continuing, and unlocks short screens automatically', async () => {
  const screen = await render(<MateriAjarTopik1Screen />);
  const nextBtn = screen.getByRole('button', { name: 'Lanjut ke Materi 2' });
  expect(nextBtn).toBeDisabled();
  expect(screen.getByText('Gulir ke bawah untuk melanjutkan')).toBeTruthy();

  const scrollView = screen.getByTestId('materi-lesson-scroll');
  await fireEvent(scrollView, 'layout', { nativeEvent: { layout: { height: 600 } } });
  await fireEvent(scrollView, 'contentSizeChange', 360, 1400);
  await fireEvent.scroll(scrollView, {
    nativeEvent: {
      contentOffset: { y: 200, x: 0 },
      layoutMeasurement: { height: 600, width: 360 },
      contentSize: { height: 1400, width: 360 },
    },
  });
  expect(screen.getByRole('button', { name: 'Lanjut ke Materi 2' })).toBeDisabled();

  await fireEvent.scroll(scrollView, {
    nativeEvent: {
      contentOffset: { y: 800, x: 0 },
      layoutMeasurement: { height: 600, width: 360 },
      contentSize: { height: 1400, width: 360 },
    },
  });
  expect(screen.getByRole('button', { name: 'Lanjut ke Materi 2' })).not.toBeDisabled();
  expect(screen.queryByText('Gulir ke bawah untuk melanjutkan')).toBeNull();

  // Stays unlocked if the user scrolls back up after reading.
  await fireEvent.scroll(scrollView, {
    nativeEvent: {
      contentOffset: { y: 100, x: 0 },
      layoutMeasurement: { height: 600, width: 360 },
      contentSize: { height: 1400, width: 360 },
    },
  });
  expect(screen.getByRole('button', { name: 'Lanjut ke Materi 2' })).not.toBeDisabled();

  // Short screens whose content fits within the viewport unlock automatically.
  const shortScreen = await render(<MateriAjarTopik2Screen />);
  const shortScroll = shortScreen.getByTestId('materi-lesson-scroll');
  expect(shortScreen.getByRole('button', { name: 'Lanjut ke Materi 3' })).toBeDisabled();
  await fireEvent(shortScroll, 'layout', { nativeEvent: { layout: { height: 600 } } });
  await fireEvent(shortScroll, 'contentSizeChange', 360, 500);
  expect(shortScreen.getByRole('button', { name: 'Lanjut ke Materi 3' })).not.toBeDisabled();
});

it('keeps Topik 1 receiver systems, comparison table, and navigation working', async () => {
  const screen = await render(<MateriAjarTopik1Screen />);

  expect(screen.getByText('Penerima Superheterodyne')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Pilih sistem Straight' }));
  expect(screen.getByText('Penerima Langsung (Radio Straight)')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Pilih sistem Superheterodyne' }));
  expect(screen.getByText('Penerima Superheterodyne')).toBeTruthy();
  expect(screen.getByText('2. Ringkasan Straight vs Superheterodyne')).toBeTruthy();
  expect(screen.getByText('Sumber: Prihono & Sahisnu (2019).')).toBeTruthy();
});

it('opens Materi 2 while Materi 1 progress sync is pending', async () => {
  mockCompleteStep.mockReturnValue(new Promise(() => {}));
  const screen = await render(<MateriAjarTopik1Screen />);
  await scrollToBottom(screen);
  await fireEvent.press(screen.getByRole('button', { name: 'Lanjut ke Materi 2' }));
  expect(mockCompleteStep).toHaveBeenCalledWith('m1-s1', undefined, 'modul-1');
  expect(mockPush).toHaveBeenCalledWith('/materi/tahap-2');
});

it('switches between the 6 tuning systems and renders the summary table in Topik 2', async () => {
  const screen = await render(<MateriAjarTopik2Screen />);
  await fireEvent.press(screen.getByRole('tab', { name: 'Pilih sistem penala 5. Freemodyne' }));
  expect(screen.getByText('e) Freemodyne')).toBeTruthy();
  expect(screen.getAllByText(/21,75 MHz/).length).toBeGreaterThanOrEqual(1);
  expect(screen.getByText('2. Ringkasan 6 Sistem Penala')).toBeTruthy();
  expect(screen.getByText('Sumber: Prihono & Sahisnu (2019).')).toBeTruthy();
});

it('opens Materi 3 immediately from Materi 2 even while progress sync is pending', async () => {
  mockCompleteStep.mockReturnValue(new Promise(() => {}));
  const screen = await render(<MateriAjarTopik2Screen />);
  await scrollToBottom(screen);
  await fireEvent.press(screen.getByRole('button', { name: 'Lanjut ke Materi 3' }));
  expect(mockCompleteStep).toHaveBeenCalledWith('m1-s2', undefined, 'modul-1');
  expect(mockPush).toHaveBeenCalledWith('/materi/tahap-3');
});

it('does not resubmit a completed Materi 2 when continuing', async () => {
  mockCompletedSteps = ['m1-s2'];
  const screen = await render(<MateriAjarTopik2Screen />);
  await scrollToBottom(screen);
  await fireEvent.press(screen.getByRole('button', { name: 'Lanjut ke Materi 3' }));
  expect(mockCompleteStep).not.toHaveBeenCalled();
  expect(mockPush).toHaveBeenCalledWith('/materi/tahap-3');
});

it('switches FM/AM block diagrams, block captions, and 10/5 function lists in Topik 3', async () => {
  const screen = await render(<MateriAjarTopik3Screen />);
  expect(screen.getByText('2. Fungsi Bagian Penerima FM (10 Bagian)')).toBeTruthy();

  await fireEvent.press(screen.getByRole('button', { name: 'Jeda alur sinyal' }));
  expect(screen.getByRole('button', { name: 'Putar alur sinyal' })).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Putar alur sinyal' }));
  expect(screen.getByRole('button', { name: 'Jeda alur sinyal' })).toBeTruthy();

  await fireEvent.press(screen.getByLabelText('Pilih blok MIXER'));
  expect(screen.getByText('3. Mixer + Osilator Lokal (LO)')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Langkah 5' }));
  expect(screen.getByText('5. Limiter & Detektor AGC')).toBeTruthy();

  await fireEvent.press(screen.getByRole('button', { name: 'Pilih Mode AM' }));
  expect(screen.getByText('Perjalanan Sinyal AM')).toBeTruthy();
  expect(screen.getByText('IF Tetap: 455 kHz')).toBeTruthy();
  expect(screen.getByText('2. Fungsi Bagian Penerima AM (5 Bagian)')).toBeTruthy();
  await fireEvent.press(screen.getByLabelText('Pilih blok IF AMP'));
  expect(screen.getByText('3. Penguat IF (455 kHz)')).toBeTruthy();

  await fireEvent.press(screen.getByRole('button', { name: 'Pilih Mode FM' }));
  expect(screen.getByText('Perjalanan Sinyal FM')).toBeTruthy();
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
  await scrollToBottom(screen);
  await fireEvent.press(screen.getByRole('button', { name: 'Lanjut ke Materi 4' }));
  expect(mockCompleteStep).toHaveBeenCalledWith('m1-s3', undefined, 'modul-1');
  expect(mockPush).toHaveBeenCalledWith('/materi/tahap-4');
});

it('keeps Materi 3 open when saving progress is rejected', async () => {
  mockCompleteStep.mockResolvedValue({ success: false, error: 'Masuk kembali.' });
  const screen = await render(<MateriAjarTopik3Screen />);
  await scrollToBottom(screen);
  await fireEvent.press(screen.getByRole('button', { name: 'Lanjut ke Materi 4' }));
  expect(screen.getByText('Masuk kembali.')).toBeTruthy();
  expect(mockDismissTo).not.toHaveBeenCalled();
  expect(mockPush).not.toHaveBeenCalled();
});

it('does not resubmit completed Materi 3 when opening Materi 4', async () => {
  mockCompletedSteps = ['m1-s3'];
  const screen = await render(<MateriAjarTopik3Screen />);
  await scrollToBottom(screen);
  await fireEvent.press(screen.getByRole('button', { name: 'Lanjut ke Materi 4' }));
  expect(mockCompleteStep).not.toHaveBeenCalled();
  expect(mockPush).toHaveBeenCalledWith('/materi/tahap-4');
});

it('keeps the IF fixed while tuning and clamps AM/FM ranges to textbook standards in Topik 4', async () => {
  const screen = await render(<MateriAjarTopik4Screen />);
  expect(screen.getAllByText('1000 kHz').length).toBeGreaterThanOrEqual(1);
  expect(screen.getAllByText('1455 kHz').length).toBeGreaterThanOrEqual(1);
  expect(screen.getAllByText('455 kHz').length).toBeGreaterThanOrEqual(1);
  expect(screen.getByText(/2455 kHz/)).toBeTruthy();

  await fireEvent.press(screen.getByRole('button', { name: 'Naikkan frekuensi' }));
  expect(screen.getAllByText('1005 kHz').length).toBeGreaterThanOrEqual(1);
  expect(screen.getAllByText('1460 kHz').length).toBeGreaterThanOrEqual(1);
  expect(screen.getAllByText('455 kHz').length).toBeGreaterThanOrEqual(1);

  const slider = screen.getByRole('adjustable', { name: 'Frekuensi stasiun' });
  await fireEvent(slider, 'layout', { nativeEvent: { layout: { width: 100 } } });
  await fireEvent(slider, 'responderGrant', { nativeEvent: { locationX: -20 } });
  expect(screen.getByRole('adjustable', { name: 'Frekuensi stasiun' }).props.accessibilityValue.now).toBe(535);
  await fireEvent(slider, 'responderGrant', { nativeEvent: { locationX: 150 } });
  expect(screen.getByRole('adjustable', { name: 'Frekuensi stasiun' }).props.accessibilityValue.now).toBe(1605);

  await fireEvent.press(screen.getByRole('button', { name: 'Pilih Mode FM' }));
  expect(screen.getAllByText('100,0 MHz').length).toBeGreaterThanOrEqual(1);
  expect(screen.getAllByText('110,7 MHz').length).toBeGreaterThanOrEqual(1);
  expect(screen.getAllByText('10,7 MHz').length).toBeGreaterThanOrEqual(1);
  expect(screen.getByText(/210,7 MHz/)).toBeTruthy();

  await fireEvent(slider, 'responderGrant', { nativeEvent: { locationX: 150 } });
  await fireEvent.press(screen.getByRole('button', { name: 'Naikkan frekuensi' }));
  expect(screen.getByRole('adjustable', { name: 'Frekuensi stasiun' }).props.accessibilityValue.now).toBe(108);
  await fireEvent(slider, 'responderGrant', { nativeEvent: { locationX: -20 } });
  await fireEvent.press(screen.getByRole('button', { name: 'Turunkan frekuensi' }));
  expect(screen.getByRole('adjustable', { name: 'Frekuensi stasiun' }).props.accessibilityValue.now).toBe(88);
  await fireEvent(slider, 'accessibilityAction', { nativeEvent: { actionName: 'increment' } });
  expect(screen.getAllByText('88,5 MHz').length).toBeGreaterThanOrEqual(1);
  expect(screen.getAllByText('10,7 MHz').length).toBeGreaterThanOrEqual(1);
});

it('loads textbook worked examples into the simulation and renders Tabel 2.1 standards in Topik 4', async () => {
  const screen = await render(<MateriAjarTopik4Screen />);
  await fireEvent.press(screen.getByRole('button', { name: 'Pakai angka FM ini' }));
  expect(screen.getAllByText('100,0 MHz').length).toBeGreaterThanOrEqual(1);
  expect(screen.getAllByText('110,7 MHz').length).toBeGreaterThanOrEqual(1);

  await fireEvent.press(screen.getByRole('button', { name: 'Pakai angka AM ini' }));
  expect(screen.getAllByText('1000 kHz').length).toBeGreaterThanOrEqual(1);
  expect(screen.getAllByText('1455 kHz').length).toBeGreaterThanOrEqual(1);

  expect(screen.getByText('535-1605 kHz')).toBeTruthy();
  expect(screen.getByText('88-108 MHz')).toBeTruthy();
  expect(screen.getByText('(990-2060 kHz)')).toBeTruthy();
  expect(screen.getByText('(98,7-118,7 MHz)')).toBeTruthy();
  expect(screen.getByText('Sumber: Prihono & Sahisnu (2019); Kennedy & Davis (1992).')).toBeTruthy();
});

it('can pause and resume the mixer monitor and advance to Materi 5 from Materi 4', async () => {
  const screen = await render(<MateriAjarTopik4Screen />);
  await fireEvent.press(screen.getByRole('button', { name: 'Jeda gelombang' }));
  expect(screen.getByRole('button', { name: 'Putar gelombang' })).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Putar gelombang' }));
  expect(screen.getByRole('button', { name: 'Jeda gelombang' })).toBeTruthy();

  await scrollToBottom(screen);
  await fireEvent.press(screen.getByRole('button', { name: 'Lanjut ke Materi 5' }));
  expect(mockCompleteStep).toHaveBeenCalledWith('m1-s4', undefined, 'modul-1');
  expect(mockPush).toHaveBeenCalledWith('/materi/tahap-5');
});

it('updates the limiter verdict, chain, table, play toggle, and steppers in Topik 5', async () => {
  const screen = await render(<MateriAjarTopik5Screen />);
  expect(screen.getByText('Penguat IF')).toBeTruthy();
  expect(screen.getByText('Diskriminator')).toBeTruthy();
  expect(screen.getByText('Sumber: Prihono & Sahisnu (2019); Kennedy & Davis (1992).')).toBeTruthy();

  await fireEvent.press(screen.getByRole('button', { name: 'Jeda gelombang' }));
  expect(screen.getByRole('button', { name: 'Putar gelombang' })).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Putar gelombang' }));
  expect(screen.getByRole('button', { name: 'Jeda gelombang' })).toBeTruthy();

  await fireEvent.press(screen.getByRole('button', { name: 'Naikkan ambang' }));
  expect(screen.getByText('67%')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Turunkan ambang' }));
  expect(screen.getByText('62%')).toBeTruthy();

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

it('saves the final material step (m1-s5) and opens simulasi', async () => {
  const screen = await render(<MateriAjarTopik5Screen />);
  await scrollToBottom(screen);
  await fireEvent.press(screen.getByRole('button', { name: 'Lanjut ke Simulasi' }));
  expect(mockCompleteStep).toHaveBeenCalledWith('m1-s5', undefined, 'modul-1');
  expect(mockDismissTo).toHaveBeenCalledWith('/materi/simulasi');
});

it('allows retrying a failed final save without leaving Materi 5', async () => {
  mockCompleteStep.mockRejectedValueOnce(new Error('Connection failed'));
  const screen = await render(<MateriAjarTopik5Screen />);
  await scrollToBottom(screen);
  await fireEvent.press(screen.getByRole('button', { name: 'Lanjut ke Simulasi' }));
  expect(screen.getByText('Progres belum tersimpan. Silakan coba lagi.')).toBeTruthy();
  expect(mockDismissTo).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('button', { name: 'Lanjut ke Simulasi' }));
  expect(mockDismissTo).toHaveBeenCalledWith('/materi/simulasi');
});

it('does not resave a completed final step (m1-s5)', async () => {
  mockCompletedSteps = ['m1-s5'];
  const screen = await render(<MateriAjarTopik5Screen />);
  await scrollToBottom(screen);
  await fireEvent.press(screen.getByRole('button', { name: 'Lanjut ke Simulasi' }));
  expect(mockCompleteStep).not.toHaveBeenCalled();
  expect(mockDismissTo).toHaveBeenCalledWith('/materi/simulasi');
});

it('blocks guest completion and preserves back navigation to Materi 4 and module list in Materi 5', async () => {
  mockIsGuest = true;
  const screen = await render(<MateriAjarTopik5Screen />);
  await scrollToBottom(screen);
  await fireEvent.press(screen.getByRole('button', { name: 'Lanjut ke Simulasi' }));
  expect(mockCompleteStep).not.toHaveBeenCalled();
  expect(mockDismissTo).not.toHaveBeenCalled();
  expect(screen.getByText('Masuk dengan akun kelas untuk menyimpan progres belajar.')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Kembali ke Materi 4' }));
  expect(mockDismissTo).toHaveBeenCalledWith('/materi/tahap-4');
  await fireEvent.press(screen.getByRole('button', { name: 'Keluar ke Daftar Modul' }));
  expect(mockDismissTo).toHaveBeenCalledWith('/(tabs)/materi');
});
