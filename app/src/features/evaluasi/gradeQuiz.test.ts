import { QuizContentSchema } from '@/shared/content/schema';
import quiz from '@/content/quiz.json';
import { PASS_SCORE, formatTimer, getTimerUrgency, gradeQuiz } from './gradeQuiz';

describe('gradeQuiz and timer helpers', () => {
  const questions = QuizContentSchema.parse(quiz).questions;

  it('uses KKTP 77 as the quiz passing score target', () => {
    expect(PASS_SCORE).toBe(77);
  });

  it('scores all 5 correct answers as 100 with zero unanswered', () => {
    const answers = questions.map((q) => q.correctIndex);
    expect(gradeQuiz(questions, answers)).toEqual({
      correct: 5,
      wrong: 0,
      unanswered: 0,
      total: 5,
      score: 100,
      byTopic: {
        'Diagram Blok': { correct: 1, total: 1 },
        IF: { correct: 1, total: 1 },
        Limiter: { correct: 1, total: 1 },
        'Standar AM': { correct: 1, total: 1 },
        Troubleshooting: { correct: 1, total: 1 },
      },
    });
  });

  it('scores mixed correct, wrong, and timed-out (null) answers accurately', () => {
    const answers = questions.map((q) => q.correctIndex) as (number | null)[];
    answers[0] = null; // timed out
    answers[1] = 0; // wrong (correctIndex is 2)

    expect(gradeQuiz(questions, answers)).toEqual({
      correct: 3,
      wrong: 1,
      unanswered: 1,
      total: 5,
      score: 60,
      byTopic: {
        'Diagram Blok': { correct: 0, total: 1 },
        IF: { correct: 0, total: 1 },
        Limiter: { correct: 1, total: 1 },
        'Standar AM': { correct: 1, total: 1 },
        Troubleshooting: { correct: 1, total: 1 },
      },
    });
  });

  it('handles all timed-out (null) answers cleanly with score 0', () => {
    const allNull = questions.map(() => null);
    expect(gradeQuiz(questions, allNull)).toMatchObject({
      correct: 0,
      wrong: 0,
      unanswered: 5,
      total: 5,
      score: 0,
    });
  });

  it('throws on empty questions, mismatched length, or out-of-range answer indices', () => {
    expect(() => gradeQuiz([], [])).toThrow();
    expect(() => gradeQuiz(questions, [null])).toThrow();
    const badNeg = questions.map((q) => q.correctIndex);
    badNeg[0] = -1;
    expect(() => gradeQuiz(questions, badNeg)).toThrow();
    const badHigh = questions.map((q) => q.correctIndex);
    badHigh[0] = 4;
    expect(() => gradeQuiz(questions, badHigh)).toThrow();
  });

  it('formats countdown seconds as MM:SS and maps urgency thresholds', () => {
    expect(formatTimer(30)).toBe('00:30');
    expect(formatTimer(9)).toBe('00:09');
    expect(formatTimer(0)).toBe('00:00');
    expect(formatTimer(-3)).toBe('00:00');

    expect(getTimerUrgency(30)).toBe('normal');
    expect(getTimerUrgency(11)).toBe('normal');
    expect(getTimerUrgency(10)).toBe('warning');
    expect(getTimerUrgency(6)).toBe('warning');
    expect(getTimerUrgency(5)).toBe('critical');
    expect(getTimerUrgency(0)).toBe('critical');
  });
});
