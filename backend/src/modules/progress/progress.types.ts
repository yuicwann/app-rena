import type { TroubleshootBlockId, TroubleshootCaseId } from './progress.assessment';

export const STEP_ORDER = [
  'm1-s1',
  'm1-s2',
  'm1-s3',
  'm1-s4',
  'm1-s5',
] as const;

export type StepId = (typeof STEP_ORDER)[number];
export const TOTAL_STEPS = STEP_ORDER.length;

export interface MateriSectionProgress {
  cardsSeen: string[];
  completed: boolean;
  quickCheckPassedFirstTry: boolean;
}

export interface SimulasiRun {
  mode: 'AM' | 'FM';
  date: string;
}

export interface TroubleshootCaseProgress {
  solved: boolean;
  bestStars: 0 | 1 | 2 | 3;
  attempts: number;
}

export interface QuizHistoryEntry {
  date: string;
  score: number;
}

export interface UserProgressData {
  userId: string;
  completedSteps: string[];
  activeStepId: string;
  progressPercentage: number;
  materi: Record<string, MateriSectionProgress>;
  simulasi: {
    runs: SimulasiRun[];
    inspectedBlocks: string[];
  };
  troubleshoot: Record<string, TroubleshootCaseProgress>;
  quiz: {
    best: number | null;
    history: QuizHistoryEntry[];
  };
  updatedAt: string;
}

export interface UpdateStepInput {
  stepId: string;
  completed?: boolean;
  score?: number;
  materiSectionId?: string;
}

export interface SyncProgressInput {
  completedSteps?: string[];
  activeStepId?: string;
  progressPercentage?: number;
  materi?: Record<string, MateriSectionProgress>;
  simulasi?: {
    runs?: SimulasiRun[];
    inspectedBlocks?: string[];
  };
}

export interface SubmitQuizAttemptInput {
  answers: (number | null)[];
}

export interface SubmitTroubleshootAttemptInput {
  caseId: TroubleshootCaseId;
  suspectBlock: TroubleshootBlockId;
  measurements: number;
  wrongAttempts: number;
}
