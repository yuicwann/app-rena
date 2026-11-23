import { useProgressStore } from '../src/store/progressStore';
import { useAuthStore } from '../src/store/authStore';
import { ApiError, progressApi } from '../src/shared/api';
import type { ServerProgressData } from '../src/shared/api/progressApi';

describe('Progress Store & Real Progress Flow', () => {
  beforeEach(() => {
    useProgressStore.getState().resetProgress();
    useAuthStore.getState().logout();
  });

  it('initializes with default zero progress for new users', () => {
    const state = useProgressStore.getState();
    expect(state.completedSteps).toEqual([]);
    expect(state.activeStepId).toBe('m1-s1');
    expect(state.progressPercentage).toBe(0);
  });

  it('blocks progress advancement when user is in guest mode', async () => {
    useAuthStore.getState().guestLogin('Siswa Tamu');
    expect(useAuthStore.getState().isGuest).toBe(true);

    const result = await useProgressStore.getState().completeStep('m1-s1');

    expect(result.success).toBe(false);
    expect(result.error).toContain('Harus login dengan akun kelas valid');

    // Progress remains locked at 0
    const state = useProgressStore.getState();
    expect(state.completedSteps).toEqual([]);
    expect(state.progressPercentage).toBe(0);
  });

  it('allows progress advancement when user is logged in with valid tokens', async () => {
    // Mock user login state with real tokens
    useAuthStore.setState({
      isAuthenticated: true,
      isGuest: false,
      user: {
        id: 'real-user-123',
        username: 'Budi Santoso',
        role: 'student',
        class: { id: 'c1', name: 'XII TAV 1' },
      },
      tokens: {
        accessToken: 'mock-access-token-jwt',
        refreshToken: 'mock-refresh-token',
        sessionToken: 'mock-session-token',
        expiresIn: 900,
      },
    });

    // Mock progressApi updateStep to avoid real network wait during unit test
    const spy = jest.spyOn(progressApi, 'updateStep').mockResolvedValueOnce({
      userId: 'real-user-123',
      completedSteps: ['m1-s1'],
      activeStepId: 'm1-s2',
      progressPercentage: 13,
      materi: { 'modul-1': { cardsSeen: [], completed: true, quickCheckPassedFirstTry: false } },
      simulasi: { runs: [], inspectedBlocks: [] },
      troubleshoot: {},
      quiz: { best: null, history: [] },
      updatedAt: new Date().toISOString(),
    });

    const result = await useProgressStore.getState().completeStep('m1-s1', 95, 'modul-1');

    expect(result.success).toBe(true);
    spy.mockRestore();

    const state = useProgressStore.getState();
    expect(state.completedSteps).toContain('m1-s1');
    expect(state.activeStepId).toBe('m1-s2');
    expect(state.progressPercentage).toBeGreaterThan(0);
    expect(state.materi['modul-1']?.completed).toBe(true);
  });

  it('resets progress correctly with user scoping', () => {
    useProgressStore.setState({
      userId: 'old-user-999',
      completedSteps: ['m1-s1', 'm1-s2'],
      activeStepId: 'm1-s3',
      progressPercentage: 25,
      materi: { 'modul-1': { cardsSeen: ['c1'], completed: true, quickCheckPassedFirstTry: true } },
    });

    useProgressStore.getState().resetProgress('new-user-001');

    const state = useProgressStore.getState();
    expect(state.userId).toBe('new-user-001');
    expect(state.completedSteps).toEqual([]);
    expect(state.activeStepId).toBe('m1-s1');
    expect(state.progressPercentage).toBe(0);
    expect(state.materi).toEqual({});
  });

  it('syncWithServer replaces stale local state completely with server data', async () => {
    // Stale local state from an old user
    useProgressStore.setState({
      userId: 'old-user-999',
      completedSteps: ['m1-s1', 'm1-s2'],
      activeStepId: 'm1-s3',
      progressPercentage: 25,
      materi: { 'modul-1': { cardsSeen: ['c1'], completed: true, quickCheckPassedFirstTry: true } },
    });

    // Mock server returning pristine zero progress for a new user
    const spy = jest.spyOn(progressApi, 'getProgress').mockResolvedValueOnce({
      userId: 'new-user-777',
      completedSteps: [],
      activeStepId: 'm1-s1',
      progressPercentage: 0,
      materi: {},
      simulasi: { runs: [], inspectedBlocks: [] },
      troubleshoot: {},
      quiz: { best: null, history: [] },
      updatedAt: new Date().toISOString(),
    });

    await useProgressStore.getState().syncWithServer('valid-mock-token', 'new-user-777');
    spy.mockRestore();

    const state = useProgressStore.getState();
    expect(state.userId).toBe('new-user-777');
    expect(state.completedSteps).toEqual([]);
    expect(state.activeStepId).toBe('m1-s1');
    expect(state.progressPercentage).toBe(0);
    expect(state.materi).toEqual({});
  });

  it('blocks out-of-order completeStep before previous step is completed', async () => {
    useAuthStore.setState({
      isAuthenticated: true,
      isGuest: false,
      user: {
        id: 'student-seq-check',
        username: 'Andi',
        role: 'student',
        class: { id: 'c1', name: 'XII TAV 1' },
      },
      tokens: {
        accessToken: 'valid-token',
        refreshToken: 'refresh-token',
        expiresIn: 900,
      },
    });
    useProgressStore.getState().resetProgress('student-seq-check');
    const spy = jest.spyOn(progressApi, 'updateStep');

    const result = await useProgressStore.getState().completeStep('m1-s2', undefined, 'modul-1');

    expect(result.success).toBe(false);
    expect(result.error).toContain('berurutan');
    expect(spy).not.toHaveBeenCalled();
    expect(useProgressStore.getState().completedSteps).toEqual([]);
    spy.mockRestore();
  });

  it('allows sequential completeStep m1-s1 followed by m1-s2 and syncs both', async () => {
    useAuthStore.setState({
      isAuthenticated: true,
      isGuest: false,
      user: {
        id: 'student-seq-ok',
        username: 'Citra',
        role: 'student',
        class: { id: 'c1', name: 'XII TAV 1' },
      },
      tokens: {
        accessToken: 'valid-token',
        refreshToken: 'refresh-token',
        expiresIn: 900,
      },
    });
    useProgressStore.getState().resetProgress('student-seq-ok');

    const spy = jest
      .spyOn(progressApi, 'updateStep')
      .mockResolvedValueOnce({
        userId: 'student-seq-ok',
        completedSteps: ['m1-s1'],
        activeStepId: 'm1-s2',
        progressPercentage: 13,
        materi: { 'modul-1': { cardsSeen: [], completed: true, quickCheckPassedFirstTry: false } },
        simulasi: { runs: [], inspectedBlocks: [] },
        troubleshoot: {},
        quiz: { best: null, history: [] },
        updatedAt: new Date().toISOString(),
      })
      .mockResolvedValueOnce({
        userId: 'student-seq-ok',
        completedSteps: ['m1-s1', 'm1-s2'],
        activeStepId: 'm1-s3',
        progressPercentage: 25,
        materi: { 'modul-1': { cardsSeen: [], completed: true, quickCheckPassedFirstTry: false } },
        simulasi: { runs: [], inspectedBlocks: [] },
        troubleshoot: {},
        quiz: { best: null, history: [] },
        updatedAt: new Date().toISOString(),
      });

    const first = await useProgressStore.getState().completeStep('m1-s1', undefined, 'modul-1');
    const second = await useProgressStore.getState().completeStep('m1-s2', undefined, 'modul-1');

    expect(first.success).toBe(true);
    expect(second.success).toBe(true);
    expect(spy).toHaveBeenCalledTimes(2);
    expect(useProgressStore.getState().completedSteps).toEqual(['m1-s1', 'm1-s2']);
    expect(useProgressStore.getState().activeStepId).toBe('m1-s3');
    spy.mockRestore();
  });

  it('rolls back optimistic state when server rejects step with 403 FORBIDDEN', async () => {
    useAuthStore.setState({
      isAuthenticated: true,
      isGuest: false,
      user: {
        id: 'student-rollback',
        username: 'Dewi',
        role: 'student',
        class: { id: 'c1', name: 'XII TAV 1' },
      },
      tokens: {
        accessToken: 'valid-token',
        refreshToken: 'refresh-token',
        expiresIn: 900,
      },
    });
    useProgressStore.getState().resetProgress('student-rollback');

    const spy = jest
      .spyOn(progressApi, 'updateStep')
      .mockRejectedValueOnce(
        new ApiError(
          'Tahap "m1-s1" masih terkunci. Selesaikan "m1-s0" terlebih dahulu.',
          403,
          'FORBIDDEN'
        )
      );

    const result = await useProgressStore.getState().completeStep('m1-s1', undefined, 'modul-1');

    expect(result.success).toBe(false);
    expect(result.error).toContain('masih terkunci');
    expect(useProgressStore.getState().completedSteps).toEqual([]);
    expect(useProgressStore.getState().activeStepId).toBe('m1-s1');
    expect(useProgressStore.getState().progressPercentage).toBe(0);
    spy.mockRestore();
  });

  it('catches up backend via syncProgress when m1-s1 is completed locally and server rejects m1-s2 with 403', async () => {
    useAuthStore.setState({
      isAuthenticated: true,
      isGuest: false,
      user: {
        id: 'student-catchup',
        username: 'Eko',
        role: 'student',
        class: { id: 'c1', name: 'XII TAV 1' },
      },
      tokens: {
        accessToken: 'valid-token',
        refreshToken: 'refresh-token',
        sessionToken: 'session-token',
        expiresIn: 900,
      },
    });
    useProgressStore.setState({
      userId: 'student-catchup',
      completedSteps: ['m1-s1'],
      activeStepId: 'm1-s2',
      progressPercentage: 13,
    });

    const updateSpy = jest
      .spyOn(progressApi, 'updateStep')
      .mockRejectedValueOnce(
        new ApiError(
          'Tahap "m1-s2" masih terkunci. Selesaikan "m1-s1" terlebih dahulu.',
          403,
          'FORBIDDEN'
        )
      );
    const syncSpy = jest.spyOn(progressApi, 'syncProgress').mockResolvedValueOnce({
      userId: 'student-catchup',
      completedSteps: ['m1-s1', 'm1-s2'],
      activeStepId: 'm1-s3',
      progressPercentage: 25,
      materi: { 'modul-1': { cardsSeen: [], completed: true, quickCheckPassedFirstTry: false } },
      simulasi: { runs: [], inspectedBlocks: [] },
      troubleshoot: {},
      quiz: { best: null, history: [] },
      updatedAt: new Date().toISOString(),
    });

    const result = await useProgressStore.getState().completeStep('m1-s2', undefined, 'modul-1');

    expect(result.success).toBe(true);
    expect(syncSpy).toHaveBeenCalledWith(
      'session-token',
      expect.objectContaining({ completedSteps: ['m1-s1', 'm1-s2'] })
    );
    expect(useProgressStore.getState().completedSteps).toEqual(['m1-s1', 'm1-s2']);
    expect(useProgressStore.getState().activeStepId).toBe('m1-s3');
    updateSpy.mockRestore();
    syncSpy.mockRestore();
  });

  it('preserves local progress m1-s1 when updateStep returns 401 expired token so Materi 2 unlocks', async () => {
    useAuthStore.setState({
      isAuthenticated: true,
      isGuest: false,
      user: {
        id: 'student-expired-token',
        username: 'Fajar',
        role: 'student',
        class: { id: 'c1', name: 'XII TAV 1' },
      },
      tokens: {
        accessToken: 'expired-jwt',
        refreshToken: 'refresh-token',
        expiresIn: 900,
      },
    });
    useProgressStore.getState().resetProgress('student-expired-token');

    const updateSpy = jest
      .spyOn(progressApi, 'updateStep')
      .mockRejectedValueOnce(new ApiError('Token kedaluwarsa.', 401, 'TOKEN_INVALID'));

    const result = await useProgressStore.getState().completeStep('m1-s1', undefined, 'modul-1');

    expect(result.success).toBe(true);
    expect(useProgressStore.getState().completedSteps).toEqual(['m1-s1']);
    expect(useProgressStore.getState().activeStepId).toBe('m1-s2');
    updateSpy.mockRestore();
  });
});

describe('Activity retention and account isolation', () => {
  const remote: ServerProgressData = {
    userId: 'student', completedSteps: [], activeStepId: 'm1-s1', progressPercentage: 0,
    materi: {}, simulasi: { runs: [], inspectedBlocks: [] }, troubleshoot: {},
    quiz: { best: null, history: [] }, updatedAt: '2026-11-20',
  };
  beforeEach(() => {
    useAuthStore.setState({ isGuest: false, user: { id: 'student', username: 'Siswa', role: 'student', class: { id: 'c1', name: 'TAV' } }, tokens: { accessToken: 'token', refreshToken: 'refresh', expiresIn: 900 } });
    useProgressStore.getState().resetProgress('student');
    jest.spyOn(progressApi, 'syncProgress').mockResolvedValue(remote);
  });
  afterEach(() => jest.restoreAllMocks());

  it('retains local activity, scores and completed lessons on repeated server refresh', async () => {
    const store = useProgressStore.getState();
    store.recordSimulasiRun('FM', '2026-11-20T12:00:00Z');
    store.inspectSimulasiBlock('FM:TUN');
    store.recordQuizResult(88, { IF: { correct: 2, total: 3 } });
    store.recordTroubleshootResult('case-01', { solved: true, stars: 3, measurements: 2, wrong: 0 });
    useProgressStore.setState({ completedSteps: ['m1-s1'] });
    jest.spyOn(progressApi, 'getProgress').mockResolvedValue(remote);
    await store.syncWithServer('token', 'student');
    await store.syncWithServer('token', 'student');
    const state = useProgressStore.getState();
    expect(state.quiz.best).toBe(88);
    expect(state.quiz.history).toHaveLength(1);
    expect(state.quiz.history[0]?.byTopic.IF?.correct).toBe(2);
    expect(state.simulasi.runs).toHaveLength(1);
    expect(state.troubleshoot['case-01']?.solved).toBe(true);
    expect(state.completedSteps).toEqual(['m1-s1']);
  });

  it('does not save guest activity or write into another account', () => {
    useAuthStore.setState({ isGuest: true });
    useProgressStore.getState().recordQuizResult(100, {});
    useProgressStore.getState().recordSimulasiRun('AM', 'today');
    useProgressStore.getState().recordTroubleshootResult('case-01', { solved: true, stars: 3, measurements: 2, wrong: 0 });
    expect(useProgressStore.getState().quiz.history).toHaveLength(0);
    expect(useProgressStore.getState().simulasi.runs).toHaveLength(0);
    expect(useProgressStore.getState().troubleshoot).toEqual({});
    useAuthStore.setState({ isGuest: false });
    useProgressStore.setState({ userId: 'someone-else' });
    useProgressStore.getState().recordQuizResult(100, {});
    expect(useProgressStore.getState().quiz.best).toBeNull();
  });

  it('ignores a response arriving after the session changed', async () => {
    let resolve!: (data: ServerProgressData) => void;
    jest.spyOn(progressApi, 'getProgress').mockReturnValue(new Promise((done) => { resolve = done; }));
    const pending = useProgressStore.getState().syncWithServer('token', 'student');
    useAuthStore.setState({ tokens: null, user: null });
    useProgressStore.getState().resetProgress(null);
    resolve(remote);
    await pending;
    expect(useProgressStore.getState().userId).toBeNull();
  });

  it('does not delete server progress when switching users', () => {
    const reset = jest.spyOn(progressApi, 'resetProgress').mockResolvedValue(remote);
    useProgressStore.getState().resetProgress('another-student');
    expect(reset).not.toHaveBeenCalled();
  });
});
