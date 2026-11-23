import { z } from 'zod';

const MateriSectionSchema = z.object({
  cardsSeen: z.array(z.string()).default([]),
  completed: z.boolean().default(false),
  quickCheckPassedFirstTry: z.boolean().default(false),
});

const SimulasiRunSchema = z.object({
  mode: z.enum(['AM', 'FM']),
  date: z.string().min(1),
});

const SimulasiSchema = z.object({
  runs: z.array(SimulasiRunSchema).optional(),
  inspectedBlocks: z.array(z.string()).optional(),
});

const TroubleshootCaseSchema = z.object({
  solved: z.boolean(),
  bestStars: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]),
  attempts: z.number().int().min(0),
});

const QuizHistoryEntrySchema = z.object({
  date: z.string().min(1),
  score: z.number().min(0).max(100),
});

const QuizSchema = z.object({
  best: z.number().min(0).max(100).nullable().optional(),
  history: z.array(QuizHistoryEntrySchema).optional(),
});

export const UpdateStepProgressSchema = z.object({
  stepId: z.string().trim().min(1, 'stepId tidak boleh kosong.'),
  completed: z.boolean().default(true),
  score: z.number().min(0).max(100).optional(),
  materiSectionId: z.string().trim().min(1).optional(),
});

export const SyncProgressSchema = z.object({
  completedSteps: z.array(z.string()).optional(),
  activeStepId: z.string().optional(),
  progressPercentage: z.number().min(0).max(100).optional(),
  materi: z.record(z.string(), MateriSectionSchema).optional(),
  simulasi: SimulasiSchema.optional(),
  troubleshoot: z.record(z.string(), TroubleshootCaseSchema).optional(),
  quiz: QuizSchema.optional(),
});

export type UpdateStepProgressBody = z.infer<typeof UpdateStepProgressSchema>;
export type SyncProgressBody = z.infer<typeof SyncProgressSchema>;
