import { ProgressRepository } from './progress.repository';
import { AuthRepository } from '../auth/auth.repository';
import { GoogleSheetsService, StudentRosterInput } from '../../services/googleSheets';
import { Logger } from '../../shared/logger';
import {
  evaluateTroubleshootAttempt,
  getPublicQuizCatalog,
  gradeQuizAttempt,
  type QuizAttemptEvaluation,
  type TroubleshootAttemptEvaluation,
} from './progress.assessment';
import {
  STEP_ORDER,
  TOTAL_STEPS,
  UserProgressData,
  UpdateStepInput,
  SyncProgressInput,
  MateriSectionProgress,
  SubmitQuizAttemptInput,
  SubmitTroubleshootAttemptInput,
} from './progress.types';
import {
  tokenInvalidError,
  validationFailedError,
  stepLockedError,
  forbiddenError,
} from '../../shared/errors';

export class ProgressService {
  constructor(
    private progressRepo: ProgressRepository,
    private authRepo?: AuthRepository,
    private googleSheets?: GoogleSheetsService,
    private logger?: Logger
  ) {}

  getQuizCatalog() {
    return getPublicQuizCatalog();
  }

  async getProgress(userId: string): Promise<UserProgressData> {
    this.assertAuthenticatedStudent(
      userId,
      'Progress hanya dapat diakses oleh siswa yang sudah login dengan akun kelas.'
    );
    return this.progressRepo.findByUserId(userId);
  }

  async recordStep(userId: string, input: UpdateStepInput): Promise<UserProgressData> {
    this.assertAuthenticatedStudent(
      userId,
      'Progress hanya dapat diperbarui oleh siswa yang sudah login dengan akun kelas.'
    );
    const targetIndex = this.assertKnownStep(input.stepId);

    const current = await this.progressRepo.findByUserId(userId);
    const isCompleted = input.completed !== false;

    if (isCompleted) {
      this.assertSequentialPrerequisite(current.completedSteps, targetIndex, input.stepId);
    } else {
      this.assertCanUncomplete(current.completedSteps, targetIndex, input.stepId);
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
      // Skor kuis & bintang studi kasus hanya dapat diperbarui lewat endpoint penilaian server-side
      troubleshoot: current.troubleshoot,
      quiz: current.quiz,
      updatedAt: new Date().toISOString(),
    };

    return this.progressRepo.save(userId, synced);
  }

  async submitQuizAttempt(
    userId: string,
    input: SubmitQuizAttemptInput,
    options?: { requireSpreadsheet?: boolean; enforcePrerequisites?: boolean }
  ): Promise<{
    progress: UserProgressData;
    evaluation: QuizAttemptEvaluation;
    spreadsheet: { synced: boolean; updatedRange?: string };
  }> {
    this.assertAuthenticatedStudent(
      userId,
      'Penilaian kuis membutuhkan sesi login akun kelas yang valid.'
    );
    const current = await this.progressRepo.findByUserId(userId);
    if (options?.enforcePrerequisites) {
      const m1FinalIdx = (STEP_ORDER as readonly string[]).indexOf('m1-s5');
      this.assertSequentialPrerequisite(current.completedSteps, m1FinalIdx + 1, 'm1-evaluasi');
    }

    const evaluation = gradeQuizAttempt(input.answers);
    const nowIso = new Date().toISOString();

    const prevBest = current.quiz.best;
    const nextBest = prevBest === null ? evaluation.score : Math.max(prevBest, evaluation.score);
    const attemptNumber = current.quiz.history.length + 1;

    const nextProgress: UserProgressData = {
      ...current,
      quiz: {
        best: nextBest,
        history: [{ date: nowIso, score: evaluation.score }, ...current.quiz.history].slice(0, 50),
      },
      updatedAt: nowIso,
    };

    const saved = await this.progressRepo.save(userId, nextProgress);
    const spreadsheet = await this.syncQuizToSpreadsheet(
      userId,
      nowIso,
      attemptNumber,
      evaluation,
      input.answers,
      options?.requireSpreadsheet ?? false
    );

    return { progress: saved, evaluation, spreadsheet };
  }

  private async syncQuizToSpreadsheet(
    userId: string,
    submittedAt: string,
    attemptNumber: number,
    evaluation: QuizAttemptEvaluation,
    answers: readonly (number | null)[],
    strict: boolean
  ): Promise<{ synced: boolean; updatedRange?: string }> {
    if (!this.googleSheets || (!strict && !this.googleSheets.isConfigured())) {
      return { synced: false };
    }

    try {
      const user = await this.authRepo?.findUserByIdWithClass(userId).catch(() => null);
      const studentName = user?.username || user?.name || userId;
      const className = user?.class?.name || '-';

      const res = await this.googleSheets.appendQuizResult({
        submittedAt,
        studentName,
        className,
        attemptNumber,
        score: evaluation.score,
        correct: evaluation.correct,
        wrong: evaluation.wrong,
        unanswered: evaluation.unanswered,
        total: evaluation.total,
        answers,
      });

      if (
        typeof this.googleSheets.syncStudentRoster === 'function' &&
        typeof this.authRepo?.listStudentsWithQuizProgress === 'function'
      ) {
        void this.authRepo
          .listStudentsWithQuizProgress()
          .then((students) => {
            const mapped: StudentRosterInput[] = students.map((s) => {
              const quizObj = (s.progress?.quiz ?? null) as {
                history?: Array<{ score?: number; date?: string }>;
              } | null;
              const history = Array.isArray(quizObj?.history) ? quizObj!.history : [];
              const scores = history
                .map((h) => Number(h.score))
                .filter((n) => !Number.isNaN(n));
              return {
                studentName: s.username || s.name,
                className: s.class?.name || '-',
                registeredAt: s.createdAt.toISOString(),
                quizScores: scores,
                lastQuizScore: scores.length > 0 ? scores[0]! : null,
                lastQuizAt: history[0]?.date ?? null,
              };
            });
            return this.googleSheets?.syncStudentRoster(mapped);
          })
          .catch(() => undefined);
      }

      return { synced: true, updatedRange: res.updatedRange };
    } catch (err) {
      if (strict) {
        throw err;
      }
      this.logger?.warn({
        message: 'Sinkronisasi otomatis kuis ke Google Spreadsheet dilewati karena kendala koneksi/konfigurasi.',
        userId,
      });
      return { synced: false };
    }
  }

  async submitTroubleshootAttempt(
    userId: string,
    input: SubmitTroubleshootAttemptInput
  ): Promise<{ progress: UserProgressData; evaluation: TroubleshootAttemptEvaluation }> {
    this.assertAuthenticatedStudent(
      userId,
      'Penilaian studi kasus membutuhkan sesi login akun kelas yang valid.'
    );
    const current = await this.progressRepo.findByUserId(userId);
    const evaluation = evaluateTroubleshootAttempt(
      input.caseId,
      input.suspectBlock,
      input.measurements,
      input.wrongAttempts
    );

    const prev = current.troubleshoot[input.caseId];
    const nextProgress: UserProgressData = {
      ...current,
      troubleshoot: {
        ...current.troubleshoot,
        [input.caseId]: {
          solved: Boolean(prev?.solved || evaluation.solved),
          bestStars: Math.max(prev?.bestStars ?? 0, evaluation.stars) as 0 | 1 | 2 | 3,
          attempts: (prev?.attempts ?? 0) + 1,
        },
      },
      updatedAt: new Date().toISOString(),
    };

    const saved = await this.progressRepo.save(userId, nextProgress);
    return { progress: saved, evaluation };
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
        cardsSeen: Array.from(new Set([...(prev?.cardsSeen ?? []), ...entry.cardsSeen])).slice(
          0,
          50
        ),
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
      runs: Array.from(runMap.values()).slice(-100),
      inspectedBlocks: Array.from(
        new Set([...current.inspectedBlocks, ...(incoming.inspectedBlocks ?? [])])
      ).slice(0, 20),
    };
  }
}
