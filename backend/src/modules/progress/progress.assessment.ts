import quizJson from '../../../data/quiz.json';

export interface BackendQuizQuestion {
  id: string;
  topic: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  difficulty?: number;
  needs_review?: boolean;
}

const activeQuizQuestions: readonly BackendQuizQuestion[] = (
  (quizJson.questions || []) as BackendQuizQuestion[]
).filter((q) => !q.needs_review);

export const QUIZ_ANSWER_KEY: readonly number[] = activeQuizQuestions.map(
  (q) => q.correctIndex
);
export const QUIZ_PASS_SCORE: number =
  typeof quizJson.passScore === 'number' ? quizJson.passScore : 77;
export const QUIZ_TIME_PER_QUESTION_SEC: number =
  typeof quizJson.timePerQuestionSeconds === 'number'
    ? quizJson.timePerQuestionSeconds
    : 30;
export const QUIZ_TOPICS: readonly string[] = activeQuizQuestions.map(
  (q) => q.topic
);
export const QUIZ_EXPLANATIONS: readonly string[] = activeQuizQuestions.map(
  (q) => q.explanation
);

export function getPublicQuizCatalog() {
  return {
    passScore: QUIZ_PASS_SCORE,
    timePerQuestionSeconds: QUIZ_TIME_PER_QUESTION_SEC,
    questions: activeQuizQuestions.map((q) => ({
      id: q.id,
      topic: q.topic,
      question: q.question,
      options: q.options,
      difficulty: q.difficulty ?? 1,
    })),
  };
}

export const TROUBLESHOOT_CULPRITS = {
  'case-01': 'TUN',
  'case-02': 'AMP',
  'case-03': 'LIM',
  'case-04': 'DET',
} as const;

export type TroubleshootCaseId = keyof typeof TROUBLESHOOT_CULPRITS;
export type TroubleshootBlockId = 'ANT' | 'TUN' | 'IF' | 'LIM' | 'DET' | 'AMP';

export interface QuizAttemptEvaluation {
  correct: number;
  wrong: number;
  unanswered: number;
  total: number;
  score: number;
  passed: boolean;
  correctIndices: readonly number[];
  explanations?: readonly string[];
  byTopic: Record<string, { correct: number; total: number }>;
}

export interface TroubleshootAttemptEvaluation {
  caseId: TroubleshootCaseId;
  solved: boolean;
  stars: 0 | 1 | 2 | 3;
}

export function gradeQuizAttempt(answers: readonly (number | null)[]): QuizAttemptEvaluation {
  let correct = 0;
  let wrong = 0;
  let unanswered = 0;
  const byTopic: Record<string, { correct: number; total: number }> = {};

  QUIZ_ANSWER_KEY.forEach((expectedIndex, idx) => {
    const answer = answers[idx] ?? null;
    const topicName = QUIZ_TOPICS[idx] ?? `Topik ${idx + 1}`;
    const topicStat = byTopic[topicName] ?? { correct: 0, total: 0 };
    topicStat.total += 1;

    if (answer === null) {
      unanswered += 1;
    } else if (answer === expectedIndex) {
      correct += 1;
      topicStat.correct += 1;
    } else {
      wrong += 1;
    }
    byTopic[topicName] = topicStat;
  });

  const total = QUIZ_ANSWER_KEY.length;
  const score = Math.round((correct / total) * 100);
  return {
    correct,
    wrong,
    unanswered,
    total,
    score,
    passed: score >= QUIZ_PASS_SCORE,
    correctIndices: QUIZ_ANSWER_KEY,
    explanations: QUIZ_EXPLANATIONS,
    byTopic,
  };
}

export function evaluateTroubleshootAttempt(
  caseId: TroubleshootCaseId,
  suspectBlock: TroubleshootBlockId,
  measurements: number,
  wrongAttempts: number
): TroubleshootAttemptEvaluation {
  const solved = TROUBLESHOOT_CULPRITS[caseId] === suspectBlock;
  let stars: 0 | 1 | 2 | 3 = 0;
  if (solved) {
    if (wrongAttempts === 0 && measurements <= 3) {
      stars = 3;
    } else if (wrongAttempts <= 1) {
      stars = 2;
    } else {
      stars = 1;
    }
  }

  return {
    caseId,
    solved,
    stars,
  };
}
