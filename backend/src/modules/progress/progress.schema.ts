import { z } from 'zod';
import { QUIZ_ANSWER_KEY } from './progress.assessment';

const SECTION_KEY_RE = /^[a-z0-9_-]{1,40}$/i;

const MateriSectionSchema = z.object({
  cardsSeen: z.array(z.string().max(64)).max(50).default([]),
  completed: z.boolean().default(false),
  quickCheckPassedFirstTry: z.boolean().default(false),
});

const SimulasiRunSchema = z.object({
  mode: z.enum(['AM', 'FM']),
  date: z.string().min(1).max(64),
});

const SimulasiSchema = z.object({
  runs: z.array(SimulasiRunSchema).max(100).optional(),
  inspectedBlocks: z.array(z.string().max(32)).max(20).optional(),
});

export const UpdateStepProgressSchema = z.object({
  stepId: z.string().trim().min(1, 'stepId tidak boleh kosong.').max(32),
  completed: z.boolean().default(true),
  score: z.number().min(0).max(100).optional(),
  materiSectionId: z.string().trim().min(1).max(40).optional(),
});

export const SyncProgressSchema = z.object({
  completedSteps: z.array(z.string().max(32)).max(5).optional(),
  activeStepId: z.string().max(32).optional(),
  progressPercentage: z.number().min(0).max(100).optional(),
  materi: z
    .record(z.string(), MateriSectionSchema)
    .refine(
      (record) => {
        const keys = Object.keys(record);
        return keys.length <= 20 && keys.every((k) => SECTION_KEY_RE.test(k));
      },
      { message: 'Kunci atau jumlah bagian materi melebihi batas yang diizinkan.' }
    )
    .optional(),
  simulasi: SimulasiSchema.optional(),
});

export const SubmitQuizAttemptSchema = z.object({
  answers: z
    .array(z.number().int().min(0).max(5).nullable())
    .length(QUIZ_ANSWER_KEY.length || 5),
});

export const SubmitTroubleshootAttemptSchema = z.object({
  caseId: z.enum(['case-01', 'case-02', 'case-03', 'case-04']),
  suspectBlock: z.enum(['ANT', 'TUN', 'IF', 'LIM', 'DET', 'AMP']),
  measurements: z.number().int().min(0).max(20),
  wrongAttempts: z.number().int().min(0).max(20),
});

export type UpdateStepProgressBody = z.infer<typeof UpdateStepProgressSchema>;
export type SyncProgressBody = z.infer<typeof SyncProgressSchema>;
export type SubmitQuizAttemptBody = z.infer<typeof SubmitQuizAttemptSchema>;
export type SubmitTroubleshootAttemptBody = z.infer<typeof SubmitTroubleshootAttemptSchema>;
