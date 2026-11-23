import type { QuizQuestion } from '@/shared/content/schema';

export function gradeQuiz(questions: readonly QuizQuestion[], answers: readonly (number | null)[]) {
  if (!questions.length || questions.length !== answers.length || questions.some((q, i) => !Number.isInteger(answers[i]) || answers[i]! < 0 || answers[i]! >= q.options.length)) {
    throw new Error('Jawab semua soal sebelum menyelesaikan kuis.');
  }
  const byTopic: Record<string, { correct: number; total: number }> = {};
  let correct = 0;
  questions.forEach((question, index) => {
    const topic = byTopic[question.topic] ?? { correct: 0, total: 0 };
    topic.total += 1;
    if (answers[index] === question.correctIndex) { correct += 1; topic.correct += 1; }
    byTopic[question.topic] = topic;
  });
  return { correct, score: Math.round(correct / questions.length * 100), byTopic };
}
