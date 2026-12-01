import React from 'react';
import { act, render, fireEvent } from '@testing-library/react-native';
import { useAudioPlayer } from 'expo-audio';
import { EvaluasiScreen } from '../src/features/evaluasi/EvaluasiScreen';
import { getBunnyMoodForScore } from '../src/features/evaluasi/components/QuizResultView';
import { TroubleshootListScreen } from '../src/features/troubleshoot/TroubleshootListScreen';
import { getMaterialProgress } from '../src/shared/lib/learningProgress';
import { gradeQuiz } from '../src/features/evaluasi/gradeQuiz';
import { getUpstreamBlockId } from '../src/features/troubleshoot/troubleshootHelpers';
import { QuizContentSchema } from '../src/shared/content/schema';
import quiz from '../content/quiz.json';

const mockPush = jest.fn();
const mockReplace = jest.fn();
const mockDismissTo = jest.fn();
const mockRecordQuiz = jest.fn();
const mockRecordCase = jest.fn();
const mockRecordRun = jest.fn();
const mockProgress = {
  userId: 'student', completedSteps: [], quiz: { best: null, history: [] }, troubleshoot: {},
  recordQuizResult: mockRecordQuiz, recordTroubleshootResult: mockRecordCase,
  recordSimulasiRun: mockRecordRun, inspectSimulasiBlock: jest.fn(),
};
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush, replace: mockReplace, dismissTo: mockDismissTo }),
}));
jest.mock('@/features/gamification', () => ({ Header: () => null }));
jest.mock('../src/features/simulasi/components/OscilloscopeSim/OscilloscopeCanvas', () => ({ OscilloscopeCanvas: () => null }));
jest.mock('@/store/authStore', () => ({ useAuthStore: (select?: (state: unknown) => unknown) => {
  const state = { user: { id: 'student' }, isGuest: false }; return select ? select(state) : state;
} }));
jest.mock('@/store/progressStore', () => ({ useProgressStore: Object.assign(() => mockProgress, { getState: () => mockProgress }) }));
jest.mock('react-native-safe-area-context', () => ({
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  SafeAreaView: require('react-native').View,
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
beforeEach(() => jest.clearAllMocks());

it('counts only the five material stages and finds the first gap', () => {
  expect(getMaterialProgress(['m1-s1', 'm1-s3', 'unknown-step', 'm1-s1'])).toEqual({ count: 2, percent: 40, next: 'm1-s2', finished: false });
  expect(getMaterialProgress(['m1-s1', 'm1-s2', 'm1-s3', 'm1-s4', 'm1-s5']).percent).toBe(100);
});

it('scores mixed and timed-out answers by topic and rejects invalid submissions', () => {
  const questions = QuizContentSchema.parse(quiz).questions;
  expect(questions).toHaveLength(5);
  const answers = questions.map((q) => q.correctIndex) as (number | null)[];
  answers[0] = 1; // wrong
  answers[1] = null; // timed out
  expect(gradeQuiz(questions, answers)).toMatchObject({
    score: 60,
    correct: 3,
    wrong: 1,
    unanswered: 1,
    byTopic: { 'Diagram Blok': { correct: 0, total: 1 }, IF: { correct: 0, total: 1 } },
  });
  expect(() => gradeQuiz(questions, [null])).toThrow();
  expect(() => gradeQuiz(questions, [0, 0, 0, 0, 99])).toThrow();
});

it('finishes a 5-question quiz once, shows explanations, and resets on retry', async () => {
  const screen = await render(<EvaluasiScreen />);
  expect(screen.getByText('Target 77')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Mulai Kuis' }));
  expect(screen.getByText('00:30')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Soal Berikutnya' })).toBeDisabled();
  for (let i = 0; i < quiz.questions.length; i++) {
    const q = quiz.questions[i]!;
    await fireEvent.press(screen.getAllByRole('radio')[q.correctIndex]!);
    await fireEvent.press(
      screen.getByRole('button', {
        name: i === quiz.questions.length - 1 ? 'Selesai & Lihat Nilai' : 'Soal Berikutnya',
      })
    );
  }
  expect(screen.getByText('100/100')).toBeTruthy();
  expect(screen.getByTestId('quiz-bunny-happy')).toBeTruthy();
  expect(screen.getByLabelText('Maskot kelinci senang')).toBeTruthy();
  expect(getBunnyMoodForScore(20).mood).toBe('sad');
  expect(screen.getByText(quiz.questions[0]!.explanation)).toBeTruthy();
  expect(mockRecordQuiz).toHaveBeenCalledTimes(1);
  expect(mockRecordQuiz).toHaveBeenCalledWith(
    100,
    expect.any(Object),
    [0, 2, 1, 1, 2],
    expect.any(Function)
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Ulangi Kuis' }));
  expect(screen.getByText('00:30')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Soal Berikutnya' })).toBeDisabled();
});

it('auto-advances after 30 seconds per question and shows timeout feedback in results', async () => {
  jest.useFakeTimers();
  try {
    const screen = await render(<EvaluasiScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Mulai Kuis' }));
    expect(screen.getByText('Soal 1 dari 5')).toBeTruthy();
    expect(screen.getByText('00:30')).toBeTruthy();

    // Advance 30s on Soal 1 -> auto-advances to Soal 2 with fresh 30s timer
    for (let s = 0; s < 30; s++) {
      await act(async () => {
        jest.advanceTimersByTime(1000);
      });
    }
    expect(screen.getByText('Soal 2 dari 5')).toBeTruthy();
    expect(screen.getByText('00:30')).toBeTruthy();

    // Answer Soal 2..4 normally
    for (let i = 1; i < quiz.questions.length - 1; i++) {
      const q = quiz.questions[i]!;
      await fireEvent.press(screen.getAllByRole('radio')[q.correctIndex]!);
      await fireEvent.press(screen.getByRole('button', { name: 'Soal Berikutnya' }));
    }

    // Let Soal 5 expire after 30s -> auto-finishes quiz
    expect(screen.getByText('Soal 5 dari 5')).toBeTruthy();
    for (let s = 0; s < 30; s++) {
      await act(async () => {
        jest.advanceTimersByTime(1000);
      });
    }

    expect(screen.getByText('60/100')).toBeTruthy();
    expect(screen.getByTestId('quiz-bunny-encouraging')).toBeTruthy();
    expect(screen.getByLabelText('Maskot kelinci menyemangati')).toBeTruthy();
    expect(screen.getAllByText('Tidak dijawab (waktu habis)').length).toBe(2);
    expect(screen.getByText(quiz.questions[0]!.explanation)).toBeTruthy();
    expect(screen.getByText(quiz.questions[4]!.explanation)).toBeTruthy();
    expect(mockRecordQuiz).toHaveBeenCalledWith(
      60,
      expect.any(Object),
      [null, 2, 1, 1, null],
      expect.any(Function)
    );

    await fireEvent.press(screen.getByRole('button', { name: 'Ulangi Kuis' }));
    expect(screen.getByText('Soal 1 dari 5')).toBeTruthy();
    expect(screen.getByText('00:30')).toBeTruthy();
  } finally {
    jest.useRealTimers();
  }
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
  expect(screen.getByTestId('probe-modal-backdrop')).toBeTruthy();
  await fireEvent.press(screen.getByTestId('probe-modal-backdrop'));
  expect(screen.queryByTestId('probe-modal-backdrop')).toBeNull();
  expect(
    screen.getByRole('button', { name: 'Lanjut pilih biang kerok' })
  ).toBeDisabled();

  await fireEvent.press(screen.getByRole('button', { name: 'Ukur Penguat IF' }));
  await fireEvent.press(
    screen.getByRole('button', { name: 'Lanjut pilih biang kerok' })
  );

  expect(
    screen.getByRole('button', {
      name: 'Ukur Tuner + Mixer dulu',
    })
  ).not.toBeDisabled();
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
  expect(mockRecordCase).toHaveBeenLastCalledWith('case-01', { solved: true, stars: 2, measurements: 3, wrong: 1, suspectBlock: 'TUN' });
});

it('runs sequential 4-case troubleshooting lab with AM Case 4, Darah, and summary', async () => {
  const screen = await render(<TroubleshootListScreen />);
  await fireEvent.press(screen.getByRole('button', { name: 'Mulai dari Kasus 1' }));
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

it('lets the student measure unmeasured blocks directly in step 2 instead of locking them', async () => {
  const screen = await render(<TroubleshootListScreen />);
  await fireEvent.press(screen.getByRole('button', { name: 'Mulai Kasus 2' }));

  await fireEvent.press(screen.getByRole('button', { name: 'Ukur Antena' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Ukur Tuner + Mixer' }));
  await fireEvent.press(
    screen.getByRole('button', { name: 'Lanjut pilih biang kerok' })
  );

  expect(screen.getByText('BELUM ADA GANGGUAN')).toBeTruthy();

  await fireEvent.press(
    screen.getByRole('button', { name: 'Ukur Penguat Audio dulu' })
  );
  expect(screen.getByText('Sinyal hilang di keluaran')).toBeTruthy();
  expect(
    screen.getByRole('button', { name: 'Pilih blok ini sebagai sumber kerusakan' })
  ).toBeDisabled();

  await fireEvent.press(
    screen.getByRole('button', { name: 'Pilih Penguat Audio sebagai biang kerok' })
  );
  expect(screen.getByText('TERSANGKA')).toBeTruthy();
  await fireEvent.press(
    screen.getByRole('button', { name: 'Pilih blok ini sebagai sumber kerusakan' })
  );
  expect(screen.getByText('BENAR')).toBeTruthy();
  expect(mockRecordCase).toHaveBeenLastCalledWith('case-02', {
    solved: true,
    stars: 3,
    measurements: 3,
    wrong: 0,
    suspectBlock: 'AMP',
  });
});

it('navigates back from Tahap 3 Troubleshoot and Evaluasi to Materi tab using replace instead of dismissTo', async () => {
  const troubleshootScreen = await render(<TroubleshootListScreen />);
  await fireEvent.press(
    troubleshootScreen.getByRole('button', { name: 'Keluar ke Daftar Modul' })
  );
  expect(mockReplace).toHaveBeenCalledWith('/(tabs)/materi');
  expect(mockDismissTo).not.toHaveBeenCalled();

  mockReplace.mockClear();
  mockDismissTo.mockClear();

  const evaluasiScreen = await render(<EvaluasiScreen />);
  await fireEvent.press(
    evaluasiScreen.getByRole('button', { name: 'Keluar ke Daftar Modul' })
  );
  expect(mockReplace).toHaveBeenCalledWith('/(tabs)/materi');
  expect(mockDismissTo).not.toHaveBeenCalled();
});
