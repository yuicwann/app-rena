import type { QuizQuestion } from '@/shared/content/schema';
import quizContent from '@/content/quiz.json';

export const QUESTION_TIME_SECONDS =
  typeof quizContent.timePerQuestionSeconds === 'number'
    ? quizContent.timePerQuestionSeconds
    : 30;
export const PASS_SCORE =
  typeof quizContent.passScore === 'number' ? quizContent.passScore : 77;

export type TimerUrgency = 'normal' | 'warning' | 'critical';

export interface QuizGradeResult {
  correct: number;
  wrong: number;
  unanswered: number;
  total: number;
  score: number;
  byTopic: Record<string, { correct: number; total: number }>;
}

export function formatTimer(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function getTimerUrgency(seconds: number): TimerUrgency {
  if (seconds <= 5) return 'critical';
  if (seconds <= 10) return 'warning';
  return 'normal';
}

export function gradeQuiz(
  questions: readonly QuizQuestion[],
  answers: readonly (number | null)[]
): QuizGradeResult {
  if (!questions.length || questions.length !== answers.length) {
    throw new Error('Jumlah jawaban tidak sesuai dengan daftar soal.');
  }

  const byTopic: Record<string, { correct: number; total: number }> = {};
  let correct = 0;
  let wrong = 0;
  let unanswered = 0;

  questions.forEach((question, index) => {
    const answer = answers[index];
    const topic = byTopic[question.topic] ?? { correct: 0, total: 0 };
    topic.total += 1;

    if (answer === null) {
      unanswered += 1;
    } else if (
      typeof answer !== 'number' ||
      !Number.isInteger(answer) ||
      answer < 0 ||
      answer >= question.options.length
    ) {
      throw new Error('Pilihan jawaban tidak valid.');
    } else if (answer === question.correctIndex) {
      correct += 1;
      topic.correct += 1;
    } else {
      wrong += 1;
    }

    byTopic[question.topic] = topic;
  });

  return {
    correct,
    wrong,
    unanswered,
    total: questions.length,
    score: Math.round((correct / questions.length) * 100),
    byTopic,
  };
}
