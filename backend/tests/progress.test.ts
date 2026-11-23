import { describe, it, expect, beforeEach } from 'bun:test';
import { ProgressRepository } from '../src/modules/progress/progress.repository';
import { ProgressService } from '../src/modules/progress/progress.service';
import { ProgressController } from '../src/modules/progress/progress.controller';
import { AppError } from '../src/shared/errors';

describe('Progress Module Unit Tests', () => {
  let repo: ProgressRepository;
  let service: ProgressService;
  let controller: ProgressController;

  const mockPrisma = {} as any;

  beforeEach(() => {
    repo = new ProgressRepository(mockPrisma, { persistToDisk: false });
    service = new ProgressService(repo);
    controller = new ProgressController(service);
  });

  it('rejects access for guest user without real login session', async () => {
    const guestId = 'guest-1730000000';

    try {
      await service.getProgress(guestId);
      expect(true).toBe(false); // should not reach
    } catch (err: any) {
      expect(err).toBeInstanceOf(AppError);
      expect(err.status).toBe(401);
      expect(err.message).toContain('hanya dapat diakses oleh siswa yang sudah login');
    }
  });

  it('rejects step update for guest user', async () => {
    const guestId = 'guest-9999';

    try {
      await service.recordStep(guestId, { stepId: 'm1-s1', completed: true });
      expect(true).toBe(false);
    } catch (err: any) {
      expect(err).toBeInstanceOf(AppError);
      expect(err.status).toBe(401);
      expect(err.message).toContain('hanya dapat diperbarui oleh siswa yang sudah login');
    }
  });

  it('returns valid initial progress for authenticated student', async () => {
    const validUserId = 'student-uuid-123';
    const progress = await service.getProgress(validUserId);

    expect(progress.userId).toBe(validUserId);
    expect(progress.completedSteps).toEqual([]);
    expect(progress.activeStepId).toBe('m1-s1');
    expect(progress.progressPercentage).toBe(0);
  });

  it('updates completed step, advances activeStep, and calculates percentage', async () => {
    const validUserId = 'student-uuid-456';
    await service.resetProgress(validUserId);

    const updated = await service.recordStep(validUserId, {
      stepId: 'm1-s1',
      completed: true,
      score: 100,
    });

    expect(updated.completedSteps).toContain('m1-s1');
    expect(updated.activeStepId).toBe('m1-s2'); // advances to next step
    expect(updated.progressPercentage).toBeGreaterThan(0); // 1/8 = 13%
  });

  it('rejects out-of-order step completion with 403 FORBIDDEN', async () => {
    const userId = 'student-skip-test-1';
    await service.resetProgress(userId);

    try {
      await service.recordStep(userId, { stepId: 'm1-s2', completed: true });
      expect(true).toBe(false);
    } catch (err: unknown) {
      expect(err).toBeInstanceOf(AppError);
      const appErr = err as AppError;
      expect(appErr.status).toBe(403);
      expect(appErr.code).toBe('FORBIDDEN');
      expect(appErr.message).toContain('m1-s1');
    }

    await service.recordStep(userId, { stepId: 'm1-s1', completed: true });

    try {
      await service.recordStep(userId, { stepId: 'm1-s4', completed: true });
      expect(true).toBe(false);
    } catch (err: unknown) {
      expect(err).toBeInstanceOf(AppError);
      const appErr = err as AppError;
      expect(appErr.status).toBe(403);
      expect(appErr.code).toBe('FORBIDDEN');
      expect(appErr.message).toContain('m1-s2');
    }
  });

  it('rejects unknown stepId with 422 VALIDATION_FAILED', async () => {
    const userId = 'student-invalid-step';
    await service.resetProgress(userId);

    try {
      await service.recordStep(userId, { stepId: 'm1-s99', completed: true });
      expect(true).toBe(false);
    } catch (err: unknown) {
      expect(err).toBeInstanceOf(AppError);
      const appErr = err as AppError;
      expect(appErr.status).toBe(422);
      expect(appErr.code).toBe('VALIDATION_FAILED');
    }
  });

  it('allows full sequential progression from m1-s1 through m1-s4', async () => {
    const userId = 'student-seq-1';
    await service.resetProgress(userId);

    await service.recordStep(userId, { stepId: 'm1-s1', completed: true });
    await service.recordStep(userId, { stepId: 'm1-s2', completed: true });
    await service.recordStep(userId, { stepId: 'm1-s3', completed: true });
    const finalProg = await service.recordStep(userId, { stepId: 'm1-s4', completed: true });

    expect(finalProg.completedSteps).toEqual(['m1-s1', 'm1-s2', 'm1-s3', 'm1-s4']);
    expect(finalProg.activeStepId).toBe('m2-s1');
    expect(finalProg.progressPercentage).toBe(50);
  });

  it('rejects out-of-order steps during syncProgress with 403 FORBIDDEN', async () => {
    const userId = 'student-sync-skip';
    await service.resetProgress(userId);

    try {
      await service.syncProgress(userId, { completedSteps: ['m1-s3'] });
      expect(true).toBe(false);
    } catch (err: unknown) {
      expect(err).toBeInstanceOf(AppError);
      const appErr = err as AppError;
      expect(appErr.status).toBe(403);
      expect(appErr.code).toBe('FORBIDDEN');
      expect(appErr.message).toContain('m1-s1');
    }
  });

  it('rejects un-completing an earlier step after dependent step is completed', async () => {
    const userId = 'student-uncomplete-guard';
    await service.resetProgress(userId);

    await service.recordStep(userId, { stepId: 'm1-s1', completed: true });
    await service.recordStep(userId, { stepId: 'm1-s2', completed: true });

    try {
      await service.recordStep(userId, { stepId: 'm1-s1', completed: false });
      expect(true).toBe(false);
    } catch (err: unknown) {
      expect(err).toBeInstanceOf(AppError);
      const appErr = err as AppError;
      expect(appErr.status).toBe(403);
      expect(appErr.code).toBe('FORBIDDEN');
    }
  });

  it('controller blocks unauthenticated request without auth context', async () => {
    const mockContext = {
      get: (key: string) => (key === 'auth' ? null : undefined),
      req: {
        json: async () => ({ stepId: 'm1-s1' }),
      },
    } as any;

    try {
      await controller.get(mockContext);
      expect(true).toBe(false);
    } catch (err: any) {
      expect(err).toBeInstanceOf(AppError);
      expect(err.status).toBe(401);
    }
  });

  it('controller updates step successfully when student is authenticated', async () => {
    await service.resetProgress('real-student-789');
    let responseData: any = null;
    let responseStatus: number = 0;

    const mockContext = {
      get: (key: string) => {
        if (key === 'auth') return { userId: 'real-student-789', role: 'student' };
        if (key === 'requestId') return 'test-req-id';
        return undefined;
      },
      req: {
        json: async () => ({ stepId: 'm1-s1', completed: true }),
      },
      json: (payload: any, status: number) => {
        responseData = payload;
        responseStatus = status;
        return payload;
      },
    } as any;

    await controller.updateStep(mockContext);

    expect(responseStatus).toBe(200);
    expect(responseData.status).toBe('success');
    expect(responseData.data.completedSteps).toContain('m1-s1');
  });
});
