import { Context } from 'hono';
import { ProgressService } from './progress.service';
import {
  UpdateStepProgressSchema,
  SyncProgressSchema,
  SubmitQuizAttemptSchema,
  SubmitTroubleshootAttemptSchema,
} from './progress.schema';
import { validationFailedError, tokenInvalidError } from '../../shared/errors';
import { sendSuccess } from '../../shared/response';

export class ProgressController {
  constructor(private progressService: ProgressService) {}

  getQuizQuestions = async (c: Context) => {
    const catalog = this.progressService.getQuizCatalog();
    return sendSuccess(c, catalog, 200);
  };

  get = async (c: Context) => {
    const auth = c.get('auth');
    if (!auth?.userId) {
      throw tokenInvalidError('Siswa harus login untuk mengakses data progress.');
    }

    const progress = await this.progressService.getProgress(auth.userId);
    return sendSuccess(c, progress, 200);
  };

  updateStep = async (c: Context) => {
    const auth = c.get('auth');
    if (!auth?.userId) {
      throw tokenInvalidError('Siswa harus login untuk memperbarui progress.');
    }

    const body = await c.req.json().catch(() => ({}));
    const parsed = UpdateStepProgressSchema.safeParse(body);
    if (!parsed.success) {
      throw validationFailedError(
        parsed.error.flatten(),
        'Format data tahapan progress tidak valid.'
      );
    }

    const updated = await this.progressService.recordStep(auth.userId, parsed.data);
    return sendSuccess(c, updated, 200);
  };

  sync = async (c: Context) => {
    const auth = c.get('auth');
    if (!auth?.userId) {
      throw tokenInvalidError('Siswa harus login untuk sinkronisasi progress.');
    }

    const body = await c.req.json().catch(() => ({}));
    const parsed = SyncProgressSchema.safeParse(body);
    if (!parsed.success) {
      throw validationFailedError(
        parsed.error.flatten(),
        'Format data sinkronisasi progress tidak valid.'
      );
    }

    const synced = await this.progressRepoSafeSync(auth.userId, parsed.data);
    return sendSuccess(c, synced, 200);
  };

  private progressRepoSafeSync(
    userId: string,
    data: Parameters<ProgressService['syncProgress']>[1]
  ) {
    return this.progressService.syncProgress(userId, data);
  }

  submitQuizAttempt = async (c: Context) => {
    const auth = c.get('auth');
    if (!auth?.userId) {
      throw tokenInvalidError('Siswa harus login untuk mengirim hasil kuis.');
    }

    const body = await c.req.json().catch(() => ({}));
    const parsed = SubmitQuizAttemptSchema.safeParse(body);
    if (!parsed.success) {
      throw validationFailedError(
        parsed.error.flatten(),
        'Format jawaban kuis tidak valid.'
      );
    }

    const result = await this.progressService.submitQuizAttempt(auth.userId, parsed.data, {
      enforcePrerequisites: true,
    });
    return sendSuccess(c, result, 200);
  };

  submitQuizSpreadsheet = async (c: Context) => {
    const auth = c.get('auth');
    if (!auth?.userId) {
      throw tokenInvalidError('Siswa harus login untuk menyimpan hasil kuis ke spreadsheet.');
    }

    const body = await c.req.json().catch(() => ({}));
    const parsed = SubmitQuizAttemptSchema.safeParse(body);
    if (!parsed.success) {
      throw validationFailedError(
        parsed.error.flatten(),
        'Format jawaban kuis tidak valid.'
      );
    }

    const result = await this.progressService.submitQuizAttempt(auth.userId, parsed.data, {
      requireSpreadsheet: true,
      enforcePrerequisites: true,
    });
    return sendSuccess(c, result, 200);
  };

  submitTroubleshootAttempt = async (c: Context) => {
    const auth = c.get('auth');
    if (!auth?.userId) {
      throw tokenInvalidError('Siswa harus login untuk mengirim hasil studi kasus.');
    }

    const body = await c.req.json().catch(() => ({}));
    const parsed = SubmitTroubleshootAttemptSchema.safeParse(body);
    if (!parsed.success) {
      throw validationFailedError(
        parsed.error.flatten(),
        'Format data studi kasus tidak valid.'
      );
    }

    const result = await this.progressService.submitTroubleshootAttempt(auth.userId, parsed.data);
    return sendSuccess(c, result, 200);
  };

  reset = async (c: Context) => {
    const auth = c.get('auth');
    if (!auth?.userId) {
      throw tokenInvalidError('Siswa harus login untuk mereset progress.');
    }

    const resetData = await this.progressService.resetProgress(auth.userId);
    return sendSuccess(c, resetData, 200);
  };
}
