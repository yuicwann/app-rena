import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import { useAudioPlayer } from 'expo-audio';
import { EvaluasiScreen } from '../src/features/evaluasi/EvaluasiScreen';
import { TroubleshootListScreen } from '../src/features/troubleshoot/TroubleshootListScreen';
import { SignalFlow } from '../src/features/simulasi/components/SignalFlow';
import { getMaterialProgress } from '../src/shared/lib/learningProgress';
import { gradeQuiz } from '../src/features/evaluasi/gradeQuiz';
import { getUpstreamBlockId } from '../src/features/troubleshoot/troubleshootHelpers';
import { QuizContentSchema } from '../src/shared/content/schema';
import quiz from '../content/quiz.json';

const mockPush = jest.fn();
const mockRecordQuiz = jest.fn();
const mockRecordCase = jest.fn();
const mockRecordRun = jest.fn();
const mockProgress = {
  userId: 'student', completedSteps: [], quiz: { best: null, history: [] }, troubleshoot: {},
  recordQuizResult: mockRecordQuiz, recordTroubleshootResult: mockRecordCase,
  recordSimulasiRun: mockRecordRun, inspectSimulasiBlock: jest.fn(),
};
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock('@/features/gamification', () => ({ Header: () => null }));
jest.mock('../src/features/simulasi/components/OscilloscopeSim/OscilloscopeCanvas', () => ({ OscilloscopeCanvas: () => null }));
jest.mock('@/store/authStore', () => ({ useAuthStore: (select?: (state: unknown) => unknown) => {
  const state = { user: { id: 'student' }, isGuest: false }; return select ? select(state) : state;
} }));
jest.mock('@/store/progressStore', () => ({ useProgressStore: Object.assign(() => mockProgress, { getState: () => mockProgress }) }));
jest.mock('react-native-safe-area-context', () => ({
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  SafeAreaView: require('react-native').View,
}));
beforeEach(() => jest.clearAllMocks());

it('counts only the four material stages and finds the first gap', () => {
  expect(getMaterialProgress(['m1-s1', 'm1-s3', 'm2-s1', 'm1-s1'])).toEqual({ count: 2, percent: 50, next: 'm1-s2', finished: false });
  expect(getMaterialProgress(['m1-s1', 'm1-s2', 'm1-s3', 'm1-s4']).percent).toBe(100);
});

it('scores mixed answers by topic and rejects incomplete submissions', () => {
  const questions = QuizContentSchema.parse(quiz).questions;
  const answers = questions.map((q) => q.correctIndex);
  answers[0] = 0;
  expect(gradeQuiz(questions, answers)).toMatchObject({ score: 88, correct: 7, byTopic: { IF: { correct: 2, total: 3 } } });
  expect(() => gradeQuiz(questions, [null])).toThrow();
  expect(() => gradeQuiz(questions, questions.map(() => null))).toThrow();
});

it('finishes a quiz once, shows explanations, and resets on retry', async () => {
  const screen = await render(<EvaluasiScreen />);
  await fireEvent.press(screen.getByRole('button', { name: 'Mulai Kuis' }));
  expect(screen.getByRole('button', { name: 'Soal Berikutnya' })).toBeDisabled();
  for (let i = 0; i < quiz.questions.length; i++) {
    const q = quiz.questions[i]!;
    await fireEvent.press(screen.getAllByRole('radio')[q.correctIndex]!);
    await fireEvent.press(screen.getByRole('button', { name: i === quiz.questions.length - 1 ? 'Selesai & Lihat Nilai' : 'Soal Berikutnya' }));
  }
  expect(screen.getByText('100/100')).toBeTruthy();
  expect(screen.getByText(quiz.questions[0]!.explanation)).toBeTruthy();
  expect(mockRecordQuiz).toHaveBeenCalledTimes(1);
  expect(mockRecordQuiz).toHaveBeenCalledWith(100, expect.any(Object));
  await fireEvent.press(screen.getByRole('button', { name: 'Ulangi Kuis' }));
  expect(screen.getByRole('button', { name: 'Soal Berikutnya' })).toBeDisabled();
});

it('measures before diagnosing and provides feedback for a wrong block', async () => {
  const screen = await render(<TroubleshootListScreen />);
  await fireEvent.press(screen.getByRole('button', { name: 'Mulai Kasus 1' }));

  expect(
    screen.queryByRole('button', { name: 'Pilih blok ini sebagai sumber kerusakan' })
  ).toBeNull();
  expect(
    screen.getByRole('button', { name: 'Lanjut pilih biang kerok' })
  ).toBeDisabled();

  await fireEvent.press(screen.getByRole('button', { name: 'Ukur Antena' }));
  expect(screen.getByText('Sinyal RF normal')).toBeTruthy();
  expect(
    screen.getByRole('button', { name: 'Lanjut pilih biang kerok' })
  ).toBeDisabled();

  await fireEvent.press(screen.getByRole('button', { name: 'Ukur Penguat IF' }));
  await fireEvent.press(
    screen.getByRole('button', { name: 'Lanjut pilih biang kerok' })
  );

  expect(
    screen.getByRole('button', {
      name: 'Pilih Tuner + Mixer sebagai biang kerok',
    })
  ).toBeDisabled();
  expect(
    screen.getByRole('button', { name: 'Pilih blok ini sebagai sumber kerusakan' })
  ).toBeDisabled();

  await fireEvent.press(
    screen.getByRole('button', { name: 'Pilih Penguat IF sebagai biang kerok' })
  );
  expect(screen.getByText('TERSANGKA')).toBeTruthy();
  await fireEvent.press(
    screen.getByRole('button', { name: 'Pilih blok ini sebagai sumber kerusakan' })
  );
  expect(screen.getByText('Belum tepat')).toBeTruthy();
  expect(screen.getByText('SALAH')).toBeTruthy();
  expect(screen.queryByTestId('troubleshoot-confetti')).toBeNull();
  const player = (useAudioPlayer as jest.Mock).mock.results[0]?.value as { play: jest.Mock };
  expect(player.play).toHaveBeenCalledTimes(1);

  await fireEvent.press(
    screen.getByRole('button', { name: 'Coba Ukur & Tebak Lagi' })
  );
  await fireEvent.press(
    screen.getByRole('button', { name: 'Ukur Tuner + Mixer' })
  );
  expect(screen.getByText('Sinyal IF hilang, hanya noise')).toBeTruthy();
  await fireEvent.press(
    screen.getByRole('button', { name: 'Lanjut pilih biang kerok' })
  );
  await fireEvent.press(
    screen.getByRole('button', {
      name: 'Pilih Tuner + Mixer sebagai biang kerok',
    })
  );
  await fireEvent.press(
    screen.getByRole('button', { name: 'Pilih blok ini sebagai sumber kerusakan' })
  );
  expect(screen.getByText('BENAR')).toBeTruthy();
  expect(screen.getByText('Diagnosis benar / 2 dari 3 bintang')).toBeTruthy();
  expect(screen.getByTestId('troubleshoot-confetti')).toBeTruthy();
  expect(player.play).toHaveBeenCalledTimes(2);
  expect(mockRecordCase).toHaveBeenLastCalledWith('case-01', { solved: true, stars: 2, measurements: 3, wrong: 1 });
});

it('requires all six blocks before finishing and resets observation on mode change', async () => {
  const screen = await render(<SignalFlow active reducedMotion={false} />);
  expect(screen.getByRole('button', { name: 'Selesaikan pengamatan' })).toBeDisabled();
  for (const label of ['Tuner + Mixer', 'Penguat IF', 'Limiter', 'Detektor', 'Penguat Audio']) {
    await fireEvent.press(screen.getByRole('button', { name: `Periksa ${label}` }));
  }
  await fireEvent.press(screen.getByRole('button', { name: 'Selesaikan pengamatan' }));
  expect(mockRecordRun).toHaveBeenCalledWith('FM', expect.any(String));
  await fireEvent.press(screen.getByRole('button', { name: 'Lanjut ke Evaluasi' }));
  expect(mockPush).toHaveBeenCalledWith('/(tabs)/evaluasi');
  await fireEvent.press(screen.getByRole('button', { name: 'Mode AM' }));
  expect(screen.getByText('Limiter (dilewati)')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Selesaikan pengamatan' })).toBeDisabled();
});

it('runs sequential 4-case troubleshooting lab with AM Case 4, Darah, and summary', async () => {
  const screen = await render(<TroubleshootListScreen />);
  await fireEvent.press(screen.getByRole('button', { name: 'Mulai Praktikum Berurutan' }));
  expect(screen.getByText('3/3')).toBeTruthy();

  expect(screen.getByLabelText('Maskot teknisi radio')).toBeTruthy();

  // Case 1 (FM, culprit: TUN) using strict 2-step flow
  await fireEvent.press(screen.getByRole('button', { name: 'Ukur Antena' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Ukur Tuner + Mixer' }));
  expect(screen.queryByText('TERSANGKA')).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Lanjut pilih biang kerok' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Kembali ke tahap ukur blok' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Lanjut pilih biang kerok' }));
  await fireEvent.press(
    screen.getByRole('button', { name: 'Pilih Tuner + Mixer sebagai biang kerok' })
  );
  expect(screen.getByText('TERSANGKA')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Pilih blok ini sebagai sumber kerusakan' }));
  expect(screen.getByText('Analisis Tepat!')).toBeTruthy();
  expect(screen.getByLabelText('Maskot kelinci senang')).toBeTruthy();
  expect(screen.getByLabelText('Maskot teknisi radio')).toBeTruthy();
  expect(screen.getByText('3/3 Bintang')).toBeTruthy();
  expect(screen.queryByText(/XP/)).toBeNull();

  // Case 2 (FM, culprit: AMP)
  await fireEvent.press(screen.getByRole('button', { name: 'Lanjut ke Kasus Berikutnya' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Ukur Detektor' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Ukur Penguat Audio' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Lanjut pilih biang kerok' }));
  await fireEvent.press(
    screen.getByRole('button', { name: 'Pilih Penguat Audio sebagai biang kerok' })
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Pilih blok ini sebagai sumber kerusakan' }));
  expect(screen.getByText('3/3 Bintang')).toBeTruthy();

  // Case 3 (FM, culprit: LIM)
  await fireEvent.press(screen.getByRole('button', { name: 'Lanjut ke Kasus Berikutnya' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Ukur Penguat IF' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Ukur Limiter' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Lanjut pilih biang kerok' }));
  await fireEvent.press(
    screen.getByRole('button', { name: 'Pilih Limiter sebagai biang kerok' })
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Pilih blok ini sebagai sumber kerusakan' }));
  expect(screen.getByText('3/3 Bintang')).toBeTruthy();

  // Case 4 (AM, culprit: DET)
  await fireEvent.press(screen.getByRole('button', { name: 'Lanjut ke Kasus Berikutnya' }));
  expect(screen.getByText('Limiter (AM bypass)')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Ukur Limiter' }));
  expect(
    screen.getByRole('button', { name: 'Lanjut pilih biang kerok' })
  ).toBeDisabled();
  await fireEvent.press(screen.getByRole('button', { name: 'Ukur Penguat IF' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Ukur Detektor' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Lanjut pilih biang kerok' }));
  expect(
    screen.getByRole('button', { name: 'Pilih Limiter sebagai biang kerok' })
  ).toBeDisabled();
  await fireEvent.press(
    screen.getByRole('button', { name: 'Pilih Detektor sebagai biang kerok' })
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Pilih blok ini sebagai sumber kerusakan' }));

  await fireEvent.press(screen.getByRole('button', { name: 'Lihat Ringkasan Praktikum' }));
  expect(screen.getByText('Praktikum Selesai!')).toBeTruthy();
  expect(screen.getByText('3/3')).toBeTruthy();
  expect(screen.getByText('100%')).toBeTruthy();
  expect(screen.queryByText(/XP/)).toBeNull();
});

it('handles losing all 3 hearts and lets the student restart the troubleshooting lab', async () => {
  const screen = await render(<TroubleshootListScreen />);
  await fireEvent.press(screen.getByRole('button', { name: 'Mulai Kasus 1' }));

  await fireEvent.press(screen.getByRole('button', { name: 'Ukur Antena' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Ukur Penguat IF' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Lanjut pilih biang kerok' }));
  await fireEvent.press(
    screen.getByRole('button', { name: 'Pilih Penguat IF sebagai biang kerok' })
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Pilih blok ini sebagai sumber kerusakan' }));
  expect(screen.getByLabelText('Maskot kelinci sedih')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Coba Ukur & Tebak Lagi' }));
  expect(screen.getByText('2/3')).toBeTruthy();

  await fireEvent.press(screen.getByRole('button', { name: 'Lanjut pilih biang kerok' }));
  await fireEvent.press(
    screen.getByRole('button', { name: 'Pilih Antena sebagai biang kerok' })
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Pilih blok ini sebagai sumber kerusakan' }));
  expect(screen.getByLabelText('Maskot kelinci sedih')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Coba Ukur & Tebak Lagi' }));
  expect(screen.getByText('1/3')).toBeTruthy();

  expect(
    screen.getByRole('button', { name: 'Lanjut pilih biang kerok' })
  ).toBeDisabled();

  await fireEvent.press(screen.getByRole('button', { name: 'Ukur Limiter' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Lanjut pilih biang kerok' }));
  await fireEvent.press(
    screen.getByRole('button', { name: 'Pilih Limiter sebagai biang kerok' })
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Pilih blok ini sebagai sumber kerusakan' }));
  expect(screen.getByText('0/3')).toBeTruthy();
  expect(screen.getByText('Nyawa habis pada sesi ini.')).toBeTruthy();

  await fireEvent.press(screen.getByRole('button', { name: 'Lihat Hasil & Ulangi' }));
  expect(screen.getByText('Nyawa Habis!')).toBeTruthy();
  expect(screen.getByText('0/3')).toBeTruthy();

  await fireEvent.press(screen.getByRole('button', { name: 'Ulangi Latihan' }));
  expect(screen.getByText('3/3')).toBeTruthy();
});

it('shows live signal chain, input-output comparison shortcut, and reactive mascot dialogue', async () => {
  expect(getUpstreamBlockId('DET', 'FM')).toBe('LIM');
  expect(getUpstreamBlockId('DET', 'AM')).toBe('IF');

  const screen = await render(<TroubleshootListScreen />);
  await fireEvent.press(screen.getByRole('button', { name: 'Mulai Kasus 1' }));

  expect(
    screen.getByLabelText('Diagram alur sinyal dari Antena ke Penguat Audio')
  ).toBeTruthy();
  expect(screen.getByText('MULAI PELACAKAN')).toBeTruthy();

  await fireEvent.press(screen.getByRole('button', { name: 'Ukur Penguat IF' }));
  expect(screen.getByText('SINYAL BERMASALAH')).toBeTruthy();
  await fireEvent.press(
    screen.getByRole('button', { name: 'Ukur blok sebelumnya: Tuner + Mixer' })
  );
  expect(screen.getByText('Sinyal IF hilang, hanya noise')).toBeTruthy();

  await fireEvent.press(
    screen.getByRole('button', { name: 'Ukur blok sebelumnya: Antena' })
  );
  expect(
    screen.getByText('Antena menangkap sinyal RF dengan normal. Lanjut ukur blok berikutnya.')
  ).toBeTruthy();

  await fireEvent.press(screen.getByRole('button', { name: 'Ukur Tuner + Mixer' }));
  expect(
    screen.getByText('Masukan masih normal, tetapi keluaran di blok ini sudah abnormal.')
  ).toBeTruthy();
  expect(screen.getByText('TITIK MENCURIGAKAN')).toBeTruthy();

  await fireEvent.press(
    screen.getByRole('button', { name: 'Lanjut pilih biang kerok' })
  );
  expect(screen.getByText('LANGKAH 2: VONIS')).toBeTruthy();
});
