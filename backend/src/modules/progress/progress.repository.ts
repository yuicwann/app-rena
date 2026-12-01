import { PrismaClient } from '../../db/client';
import { STEP_ORDER, UserProgressData } from './progress.types';

function cloneDefaultProgress(userId: string): UserProgressData {
  return {
    userId,
    completedSteps: [],
    activeStepId: STEP_ORDER[0],
    progressPercentage: 0,
    materi: {},
    simulasi: {
      runs: [],
      inspectedBlocks: [],
    },
    troubleshoot: {},
    quiz: {
      best: null,
      history: [],
    },
    updatedAt: new Date().toISOString(),
  };
}

export class ProgressRepository {
  // Fallback penyimpanan in-memory untuk unit test tanpa DB nyata
  private memoryStore = new Map<string, UserProgressData>();

  constructor(
    private prisma: PrismaClient,
    private options: { persistToDisk?: boolean } = { persistToDisk: true }
  ) {}

  private shouldUseDatabase(): boolean {
    return this.options.persistToDisk !== false && Boolean(this.prisma?.userProgress);
  }

  async findByUserId(userId: string): Promise<UserProgressData> {
    if (this.shouldUseDatabase()) {
      const record = await this.prisma.userProgress.findUnique({
        where: { userId },
      });
      if (!record) {
        return cloneDefaultProgress(userId);
      }
      return {
        userId: record.userId,
        completedSteps: Array.isArray(record.completedSteps)
          ? (record.completedSteps as string[])
          : [],
        activeStepId: record.activeStepId || STEP_ORDER[0],
        progressPercentage: record.progressPercentage ?? 0,
        materi: (record.materi as unknown as UserProgressData['materi']) || {},
        simulasi: (record.simulasi as unknown as UserProgressData['simulasi']) || {
          runs: [],
          inspectedBlocks: [],
        },
        troubleshoot: (record.troubleshoot as unknown as UserProgressData['troubleshoot']) || {},
        quiz: (record.quiz as unknown as UserProgressData['quiz']) || { best: null, history: [] },
        updatedAt: record.updatedAt.toISOString(),
      };
    }

    const existing = this.memoryStore.get(userId);
    if (existing) {
      return existing;
    }

    const defaultProg = cloneDefaultProgress(userId);
    this.memoryStore.set(userId, defaultProg);
    return defaultProg;
  }

  async save(userId: string, progress: UserProgressData): Promise<UserProgressData> {
    if (this.shouldUseDatabase()) {
      const saved = await this.prisma.userProgress.upsert({
        where: { userId },
        create: {
          userId,
          completedSteps: progress.completedSteps as unknown as object,
          activeStepId: progress.activeStepId,
          progressPercentage: progress.progressPercentage,
          materi: progress.materi as unknown as object,
          simulasi: progress.simulasi as unknown as object,
          troubleshoot: progress.troubleshoot as unknown as object,
          quiz: progress.quiz as unknown as object,
        },
        update: {
          completedSteps: progress.completedSteps as unknown as object,
          activeStepId: progress.activeStepId,
          progressPercentage: progress.progressPercentage,
          materi: progress.materi as unknown as object,
          simulasi: progress.simulasi as unknown as object,
          troubleshoot: progress.troubleshoot as unknown as object,
          quiz: progress.quiz as unknown as object,
        },
      });
      return {
        ...progress,
        updatedAt: saved.updatedAt.toISOString(),
      };
    }

    this.memoryStore.set(userId, progress);
    return progress;
  }

  async reset(userId: string): Promise<UserProgressData> {
    if (this.shouldUseDatabase()) {
      await this.prisma.userProgress.deleteMany({
        where: { userId },
      });
      return cloneDefaultProgress(userId);
    }

    const defaultProg = cloneDefaultProgress(userId);
    return this.save(userId, defaultProg);
  }
}
