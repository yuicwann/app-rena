import { ProgressRepository } from './progress.repository';
import {
  MateriSectionProgress,
  STEP_ORDER,
  SyncProgressInput,
  TOTAL_STEPS,
  TroubleshootCaseProgress,
  UpdateStepInput,
  UserProgressData,
} from './progress.types';
import {
  forbiddenError,
  stepLockedError,
  tokenInvalidError,
  validationFailedError,
} from '../../shared/errors';

export class ProgressService {
  constructor(private progressRepo: ProgressRepository) {}

  async getProgress(userId: string): Promise<UserProgressData> {
    this.assertAuthenticatedStudent(
      userId,
      'Progres hanya dapat diakses oleh siswa yang sudah login dengan akun kelas valid.'
    );
    return this.progressRepo.findByUserId(userId);
  }

  async recordStep(userId: string, input: UpdateStepInput): Promise<UserProgressData> {
    this.assertAuthenticatedStudent(
      userId,
      'Progres hanya dapat diperbarui oleh siswa yang sudah login dengan akun kelas valid.'
    );
    const stepIndex = this.assertKnownStep(input.stepId);
    const current = await this.progressRepo.findByUserId(userId);
    const isCompleted = input.completed ?? true;

    if (isCompleted) {
      this.assertSequentialPrerequisite(current.completedSteps, stepIndex, input.stepId);
    } else {
      this.assertCanUncomplete(current.completedSteps, stepIndex, input.stepId);
    }

    const completedSteps = this.resolveCompletedSteps(current.completedSteps, input.stepId, isCompleted);
    const updatedProgress: UserProgressData = {
      ...current,
      completedSteps,
      activeStepId: this.resolveNextActiveStep(completedSteps),
      progressPercentage: this.calculatePercentage(completedSteps),
      materi: this.mergeMateriSection(current.materi, input.materiSectionId, isCompleted),
      updatedAt: new Date().toISOString(),
    };

    return this.progressRepo.save(userId, updatedProgress);
  }

  async syncProgress(userId: string, input: SyncProgressInput): Promise<UserProgressData> {
    this.assertAuthenticatedStudent(
      userId,
      'Sinkronisasi progres membutuhkan sesi login akun kelas yang valid.'
    );
    const current = await this.progressRepo.findByUserId(userId);
    const completedSteps = this.validateAndMergeSyncedSteps(
      current.completedSteps,
      input.completedSteps
    );

    const synced: UserProgressData = {
      ...current,
      completedSteps,
      activeStepId: this.resolveNextActiveStep(completedSteps),
      progressPercentage: this.calculatePercentage(completedSteps),
      materi: this.mergeMateriRecords(current.materi, input.materi),
      simulasi: this.mergeSimulasi(current.simulasi, input.simulasi),
      troubleshoot: this.mergeTroubleshoot(current.troubleshoot, input.troubleshoot),
      quiz: this.mergeQuiz(current.quiz, input.quiz),
      updatedAt: new Date().toISOString(),
    };

    return this.progressRepo.save(userId, synced);
  }

  async resetProgress(userId: string): Promise<UserProgressData> {
    this.assertAuthenticatedStudent(
      userId,
      'Progres hanya dapat direset oleh siswa yang sudah login dengan akun kelas valid.'
    );
    return this.progressRepo.reset(userId);
  }

  private assertAuthenticatedStudent(userId: string, message: string): void {
    if (!userId || userId.startsWith('guest-')) {
      throw tokenInvalidError(message);
    }
  }

  private assertKnownStep(stepId: string): number {
    if (!stepId || typeof stepId !== 'string') {
      throw validationFailedError({ stepId }, 'stepId wajib disertakan.');
    }
    const index = (STEP_ORDER as readonly string[]).indexOf(stepId);
    if (index === -1) {
      throw validationFailedError(
        { stepId, allowedSteps: STEP_ORDER },
        `Tahap "${stepId}" tidak terdaftar dalam kurikulum.`
      );
    }
    return index;
  }

  private assertSequentialPrerequisite(
    completedSteps: readonly string[],
    targetIndex: number,
    stepId: string
  ): void {
    for (let i = 0; i < targetIndex; i += 1) {
      const requiredStep = STEP_ORDER[i]!;
      if (!completedSteps.includes(requiredStep)) {
        throw stepLockedError(stepId, requiredStep);
      }
    }
  }

  private assertCanUncomplete(
    completedSteps: readonly string[],
    targetIndex: number,
    stepId: string
  ): void {
    for (let i = targetIndex + 1; i < STEP_ORDER.length; i += 1) {
      const dependentStep = STEP_ORDER[i]!;
      if (completedSteps.includes(dependentStep)) {
        throw forbiddenError(
          `Tahap "${stepId}" tidak dapat dibatalkan karena tahap "${dependentStep}" sudah selesai.`,
          { stepId, dependentStep }
        );
      }
    }
  }

  private resolveCompletedSteps(
    existing: readonly string[],
    stepId: string,
    isCompleted: boolean
  ): string[] {
    const stepSet = new Set(existing);
    if (isCompleted) {
      stepSet.add(stepId);
    } else {
      stepSet.delete(stepId);
    }
    return STEP_ORDER.filter((id) => stepSet.has(id));
  }

  private resolveNextActiveStep(completedSteps: readonly string[]): string {
    return (
      STEP_ORDER.find((id) => !completedSteps.includes(id)) ??
      STEP_ORDER[STEP_ORDER.length - 1] ??
      STEP_ORDER[0]
    );
  }

  private calculatePercentage(completedSteps: readonly string[]): number {
    return Math.min(100, Math.round((completedSteps.length / TOTAL_STEPS) * 100));
  }

  private mergeMateriSection(
    currentMateri: UserProgressData['materi'],
    sectionId: string | undefined,
    isCompleted: boolean
  ): UserProgressData['materi'] {
    if (!sectionId) return currentMateri;
    const prev = currentMateri[sectionId] || {
      cardsSeen: [],
      completed: false,
      quickCheckPassedFirstTry: false,
    };
    return {
      ...currentMateri,
      [sectionId]: {
        ...prev,
        completed: isCompleted,
      },
    };
  }

  private validateAndMergeSyncedSteps(
    existing: readonly string[],
    incoming?: readonly string[]
  ): string[] {
    if (!incoming || incoming.length === 0) {
      return STEP_ORDER.filter((id) => existing.includes(id));
    }

    for (const stepId of incoming) {
      this.assertKnownStep(stepId);
    }

    const mergedSet = new Set([...existing, ...incoming]);
    for (const stepId of incoming) {
      const idx = this.assertKnownStep(stepId);
      for (let i = 0; i < idx; i += 1) {
        const reqId = STEP_ORDER[i]!;
        if (!mergedSet.has(reqId)) {
          throw stepLockedError(stepId, reqId);
        }
      }
    }

    return STEP_ORDER.filter((id) => mergedSet.has(id));
  }

  private mergeMateriRecords(
    current: Record<string, MateriSectionProgress>,
    incoming?: Record<string, MateriSectionProgress>
  ): Record<string, MateriSectionProgress> {
    if (!incoming) return current;
    const merged: Record<string, MateriSectionProgress> = { ...current };
    for (const [sectionId, entry] of Object.entries(incoming)) {
      const prev = merged[sectionId];
      merged[sectionId] = {
        cardsSeen: Array.from(new Set([...(prev?.cardsSeen ?? []), ...entry.cardsSeen])),
        completed: Boolean(prev?.completed || entry.completed),
        quickCheckPassedFirstTry: Boolean(
          prev?.quickCheckPassedFirstTry || entry.quickCheckPassedFirstTry
        ),
      };
    }
    return merged;
  }

  private mergeSimulasi(
    current: UserProgressData['simulasi'],
    incoming?: SyncProgressInput['simulasi']
  ): UserProgressData['simulasi'] {
    if (!incoming) return current;
    const runMap = new Map(
      [...current.runs, ...(incoming.runs ?? [])].map((run) => [`${run.mode}:${run.date}`, run])
    );
    return {
      runs: Array.from(runMap.values()),
      inspectedBlocks: Array.from(
        new Set([...current.inspectedBlocks, ...(incoming.inspectedBlocks ?? [])])
      ),
    };
  }

  private mergeTroubleshoot(
    current: Record<string, TroubleshootCaseProgress>,
    incoming?: Record<string, TroubleshootCaseProgress>
  ): Record<string, TroubleshootCaseProgress> {
    if (!incoming) return current;
    const merged: Record<string, TroubleshootCaseProgress> = { ...current };
    for (const [caseId, entry] of Object.entries(incoming)) {
      const prev = merged[caseId];
      merged[caseId] = {
        solved: Boolean(prev?.solved || entry.solved),
        bestStars: Math.max(prev?.bestStars ?? 0, entry.bestStars) as 0 | 1 | 2 | 3,
        attempts: Math.max(prev?.attempts ?? 0, entry.attempts),
      };
    }
    return merged;
  }

  private mergeQuiz(
    current: UserProgressData['quiz'],
    incoming?: SyncProgressInput['quiz']
  ): UserProgressData['quiz'] {
    if (!incoming) return current;
    const scores = [current.best, incoming.best ?? null].filter(
      (score): score is number => score !== null
    );
    const historyMap = new Map(
      [...current.history, ...(incoming.history ?? [])].map((entry) => [
        `${entry.date}:${entry.score}`,
        entry,
      ])
    );
    return {
      best: scores.length > 0 ? Math.max(...scores) : null,
      history: Array.from(historyMap.values())
        .sort((a, b) => b.date.localeCompare(a.date))
        .slice(0, 50),
    };
  }
}
