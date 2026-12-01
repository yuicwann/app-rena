import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { appStorage } from './storage';
import { CURRENT_SCHEMA_VERSION, migrateState } from './migrations';
import { ApiError, progressApi, getApiErrorMessage, type ServerProgressData } from '@/shared/api';
import { useAuthStore } from './authStore';

export interface ProgressState {
  userId: string | null;
  completedSteps: string[];
  activeStepId: string;
  progressPercentage: number;
  isSyncing: boolean;
  syncError: string | null;

  materi: Record<
    string,
    {
      cardsSeen: string[];
      completed: boolean;
      quickCheckPassedFirstTry: boolean;
    }
  >;
  simulasi: {
    runs: { mode: 'AM' | 'FM'; date: string }[];
    inspectedBlocks: string[];
  };
  troubleshoot: Record<
    string,
    {
      solved: boolean;
      bestStars: 0 | 1 | 2 | 3;
      attempts: number;
      lastMeasurements: number;
      lastWrong: number;
    }
  >;
  quiz: {
    best: number | null;
    history: {
      date: string;
      score: number;
      byTopic: Record<string, { correct: number; total: number }>;
    }[];
  };

  markCardSeen: (sectionId: string, cardId: string) => void;
  completeSection: (sectionId: string, passedFirstTry: boolean) => void;
  completeStep: (stepId: string, score?: number, sectionId?: string) => Promise<{ success: boolean; error?: string }>;
  syncWithServer: (token: string, expectedUserId?: string) => Promise<void>;
  recordSimulasiRun: (mode: 'AM' | 'FM', date: string) => void;
  inspectSimulasiBlock: (blockId: string) => void;
  recordTroubleshootResult: (
    caseId: string,
    result: {
      solved: boolean;
      stars: 0 | 1 | 2 | 3;
      measurements: number;
      wrong: number;
      suspectBlock?: 'ANT' | 'TUN' | 'IF' | 'LIM' | 'DET' | 'AMP';
    }
  ) => void;
  recordQuizResult: (
    score: number,
    byTopic: Record<string, { correct: number; total: number }>,
    answers?: (number | null)[],
    onServerEvaluated?: (evaluation: {
      correct: number;
      wrong: number;
      unanswered: number;
      total: number;
      score: number;
      byTopic?: Record<string, { correct: number; total: number }>;
    }) => void
  ) => void;
  resetProgress: (newUserId?: string | null) => void;
}

const STEP_ORDER = ['m1-s1', 'm1-s2', 'm1-s3', 'm1-s4', 'm1-s5'];
const TOTAL_STEPS = STEP_ORDER.length;

function getContiguousCompletedSteps(steps: readonly string[]): string[] {
  const stepSet = new Set(steps);
  const contiguous: string[] = [];
  for (const id of STEP_ORDER) {
    if (!stepSet.has(id)) break;
    contiguous.push(id);
  }
  return contiguous;
}

function canRecord(userId: string | null) {
  const auth = useAuthStore.getState();
  return !auth.isGuest && !!auth.tokens?.accessToken && !!auth.user?.id && auth.user.id === userId;
}

function syncActivityToServer(state: ProgressState) {
  const auth = useAuthStore.getState();
  const token = auth.tokens?.sessionToken || auth.tokens?.accessToken;
  if (!token || !canRecord(state.userId)) return;

  void progressApi
    .syncProgress(token, {
      completedSteps: getContiguousCompletedSteps(state.completedSteps),
      materi: state.materi,
      simulasi: state.simulasi,
    })
    .catch(() => undefined);
}

async function submitStepWithCatchUp(
  activeToken: string,
  fallbackToken: string | undefined,
  curIdx: number,
  payload: { stepId: string; completed: boolean; score?: number; materiSectionId?: string },
  catchUpState: {
    completedSteps: string[];
    activeStepId: string;
    progressPercentage: number;
    materi: ProgressState['materi'];
  }
): Promise<ServerProgressData> {
  const sendUpdate = (token: string) => progressApi.updateStep(token, payload);
  const sendCatchUp = (token: string) => progressApi.syncProgress(token, catchUpState);

  try {
    return await sendUpdate(activeToken);
  } catch (err: unknown) {
    if (
      err instanceof ApiError &&
      err.status === 401 &&
      fallbackToken &&
      fallbackToken !== activeToken
    ) {
      try {
        return await sendUpdate(fallbackToken);
      } catch (retryErr: unknown) {
        if (retryErr instanceof ApiError && retryErr.status === 403 && curIdx > 0) {
          return await sendCatchUp(fallbackToken);
        }
        throw retryErr;
      }
    }
    if (err instanceof ApiError && err.status === 403 && curIdx > 0) {
      return await sendCatchUp(fallbackToken || activeToken);
    }
    throw err;
  }
}

const initialProgress = {
  userId: null as string | null,
  completedSteps: [] as string[],
  activeStepId: 'm1-s1',
  progressPercentage: 0,
  isSyncing: false,
  syncError: null as string | null,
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
};

export const useProgressStore = create<ProgressState>()(
  persist(
    (set, get) => ({
      ...initialProgress,

      completeStep: async (stepId: string, score?: number, sectionId?: string) => {
        const auth = useAuthStore.getState();

        // Guard: Guest atau user tanpa token valid dilarang menyimpan progress
        if (auth.isGuest || !auth.tokens?.accessToken) {
          return {
            success: false,
            error: 'Harus login dengan akun kelas valid untuk membuka dan menyimpan progress.',
          };
        }

        const curIdx = STEP_ORDER.indexOf(stepId);
        if (curIdx === -1) {
          return {
            success: false,
            error: 'Tahap materi tidak valid.',
          };
        }

        const currentState = get();
        const state =
          !currentState.userId || currentState.userId === auth.user?.id
            ? currentState
            : { ...currentState, ...initialProgress };
        const baseSteps = getContiguousCompletedSteps(state.completedSteps);

        for (let i = 0; i < curIdx; i += 1) {
          const reqId = STEP_ORDER[i];
          if (reqId && !baseSteps.includes(reqId)) {
            return {
              success: false,
              error: 'Selesaikan materi sebelumnya secara berurutan terlebih dahulu.',
            };
          }
        }

        const prevCompletedSteps = state.completedSteps;
        const prevActiveStepId = state.activeStepId;
        const prevPercentage = state.progressPercentage;
        const prevMateri = state.materi;

        const completedSteps = getContiguousCompletedSteps([...baseSteps, stepId]);

        let nextStep = state.activeStepId;
        if (curIdx < STEP_ORDER.length - 1) {
          const candidate = STEP_ORDER[curIdx + 1];
          if (candidate) {
            nextStep = candidate;
          }
        }

        const progressPercentage = Math.min(
          100,
          Math.round((completedSteps.length / TOTAL_STEPS) * 100)
        );

        const updatedMateri = { ...state.materi };
        if (sectionId) {
          const prev = updatedMateri[sectionId] || {
            cardsSeen: [],
            completed: false,
            quickCheckPassedFirstTry: false,
          };
          updatedMateri[sectionId] = {
            ...prev,
            completed: true,
          };
        }

        const ownerUserId = auth.user?.id || currentState.userId || null;
        set({
          userId: ownerUserId,
          completedSteps,
          activeStepId: nextStep,
          progressPercentage,
          materi: updatedMateri,
        });

        const activeToken = auth.tokens.accessToken;
        const fallbackToken = auth.tokens.sessionToken;

        // Upayakan sinkronisasi ke server endpoint progress secara real
        try {
          const serverData = await submitStepWithCatchUp(
            activeToken,
            fallbackToken,
            curIdx,
            { stepId, completed: true, score, materiSectionId: sectionId },
            {
              completedSteps,
              activeStepId: nextStep,
              progressPercentage,
              materi: updatedMateri,
            }
          );

          if (
            serverData &&
            useAuthStore.getState().tokens?.accessToken === activeToken &&
            get().userId === ownerUserId
          ) {
            const mergedSet = new Set([
              ...get().completedSteps,
              ...(serverData.completedSteps || []),
            ]);
            const mergedSteps = getContiguousCompletedSteps(
              STEP_ORDER.filter((id) => mergedSet.has(id))
            );
            set({
              completedSteps: mergedSteps,
              activeStepId:
                STEP_ORDER.find((id) => !mergedSteps.includes(id)) ||
                STEP_ORDER[STEP_ORDER.length - 1]!,
              progressPercentage: Math.min(
                100,
                Math.round((mergedSteps.length / TOTAL_STEPS) * 100)
              ),
              materi: { ...updatedMateri, ...serverData.materi },
              syncError: null,
            });
          }

          return { success: true };
        } catch (err: unknown) {
          const msg =
            err instanceof ApiError && err.code === 'FORBIDDEN'
              ? err.message || 'Tahap materi masih terkunci.'
              : getApiErrorMessage(err);
          const sameSession =
            useAuthStore.getState().tokens?.accessToken === activeToken &&
            get().userId === ownerUserId;

          if (
            err instanceof ApiError &&
            (err.status === 422 || (err.status === 403 && curIdx === 0))
          ) {
            if (sameSession) {
              set({
                completedSteps: prevCompletedSteps,
                activeStepId: prevActiveStepId,
                progressPercentage: prevPercentage,
                materi: prevMateri,
                syncError: msg,
              });
            }
            return { success: false, error: msg };
          }

          if (useAuthStore.getState().tokens?.accessToken === activeToken) {
            set({ syncError: msg });
          }
          // Progres berurutan lokal tetap tersimpan saat token kedaluwarsa atau gangguan jaringan
          return { success: true };
        }
      },

      syncWithServer: async (token: string, expectedUserId?: string) => {
        const sessionToken = useAuthStore.getState().tokens?.accessToken;
        set({ isSyncing: true, syncError: null });

        try {
          const serverData = await progressApi.getProgress(token);
          if (useAuthStore.getState().tokens?.accessToken !== sessionToken) return;
          if (expectedUserId && serverData?.userId !== expectedUserId) throw new Error('Progres tidak sesuai dengan akun aktif.');
          if (serverData) {
            const local = get();
            const owner = serverData.userId || expectedUserId || null;
            const sameUser = !!owner && (local.userId === owner || local.userId === null);
            const normalizedTroubleshoot: ProgressState['troubleshoot'] = {};
            if (serverData.troubleshoot) {
              for (const [k, v] of Object.entries(serverData.troubleshoot)) {
                normalizedTroubleshoot[k] = {
                  solved: v.solved,
                  bestStars: v.bestStars,
                  attempts: v.attempts,
                  lastMeasurements: 0,
                  lastWrong: 0,
                };
              }
            }

            const normalizedQuiz: ProgressState['quiz'] = {
              best: serverData.quiz?.best ?? null,
              history: (serverData.quiz?.history || []).map((h) => ({
                date: h.date,
                score: h.score,
                byTopic: {},
              })),
            };

            // Server refresh must not erase activity saved locally by the same student.
            if (sameUser) {
              for (const [id, result] of Object.entries(local.troubleshoot)) {
                const remote = normalizedTroubleshoot[id];
                normalizedTroubleshoot[id] = { ...result,
                  solved: result.solved || !!remote?.solved,
                  bestStars: Math.max(result.bestStars, remote?.bestStars ?? 0) as 0 | 1 | 2 | 3,
                  attempts: Math.max(result.attempts, remote?.attempts ?? 0),
                };
              }
              const scores = [normalizedQuiz.best, local.quiz.best].filter((score): score is number => score !== null);
              normalizedQuiz.best = scores.length ? Math.max(...scores) : null;
              normalizedQuiz.history = [...new Map([...normalizedQuiz.history, ...local.quiz.history].map((entry) => [entry.date, entry])).values()]
                .sort((a, b) => b.date.localeCompare(a.date)).slice(0, 20);
            }
            const completedSteps = getContiguousCompletedSteps([
              ...new Set([...(serverData.completedSteps || []), ...(sameUser ? local.completedSteps : [])]),
            ]);
            const mergedMateri = { ...serverData.materi, ...(sameUser ? local.materi : {}) };
            const remoteSim = serverData.simulasi || { runs: [], inspectedBlocks: [] };
            const simulasi = sameUser ? {
              runs: [...new Map([...remoteSim.runs, ...local.simulasi.runs].map((run) => [`${run.mode}:${run.date}`, run])).values()],
              inspectedBlocks: [...new Set([...remoteSim.inspectedBlocks, ...local.simulasi.inspectedBlocks])],
            } : remoteSim;

            set({
              userId: owner,
              completedSteps,
              activeStepId: STEP_ORDER.find((id) => !completedSteps.includes(id)) || STEP_ORDER[STEP_ORDER.length - 1]!,
              progressPercentage: Math.min(100, Math.round(completedSteps.length / TOTAL_STEPS * 100)),
              materi: mergedMateri,
              simulasi,
              troubleshoot: normalizedTroubleshoot,
              quiz: normalizedQuiz,
              isSyncing: false,
              syncError: null,
            });

            if (sameUser && completedSteps.length > (serverData.completedSteps || []).length) {
              void progressApi
                .syncProgress(token, { completedSteps, materi: mergedMateri })
                .catch(() => undefined);
            }
          }
        } catch (err: unknown) {
          if (useAuthStore.getState().tokens?.accessToken === sessionToken) {
            set({
              isSyncing: false,
              syncError: getApiErrorMessage(err),
              ...(get().userId === null && expectedUserId ? { userId: expectedUserId } : {}),
            });
          }
        }
      },

      markCardSeen: (sectionId: string, cardId: string) => {
        const state = get();
        const sectionProgress = state.materi[sectionId] || {
          cardsSeen: [],
          completed: false,
          quickCheckPassedFirstTry: false,
        };
        if (!sectionProgress.cardsSeen.includes(cardId)) {
          set({
            materi: {
              ...state.materi,
              [sectionId]: {
                ...sectionProgress,
                cardsSeen: [...sectionProgress.cardsSeen, cardId],
              },
            },
          });
        }
      },

      completeSection: (sectionId: string, passedFirstTry: boolean) => {
        const state = get();
        const sectionProgress = state.materi[sectionId] || {
          cardsSeen: [],
          completed: false,
          quickCheckPassedFirstTry: false,
        };
        set({
          materi: {
            ...state.materi,
            [sectionId]: {
              ...sectionProgress,
              completed: true,
              quickCheckPassedFirstTry:
                sectionProgress.quickCheckPassedFirstTry || passedFirstTry,
            },
          },
        });
        syncActivityToServer(get());
      },

      recordSimulasiRun: (mode: 'AM' | 'FM', date: string) => {
        const state = get();
        if (!canRecord(state.userId)) return;
        set({
          simulasi: {
            ...state.simulasi,
            runs: [...state.simulasi.runs, { mode, date }],
          },
        });
        syncActivityToServer(get());
      },

      inspectSimulasiBlock: (blockId: string) => {
        const state = get();
        if (!canRecord(state.userId)) return;
        if (!state.simulasi.inspectedBlocks.includes(blockId)) {
          set({
            simulasi: {
              ...state.simulasi,
              inspectedBlocks: [...state.simulasi.inspectedBlocks, blockId],
            },
          });
          syncActivityToServer(get());
        }
      },

      recordTroubleshootResult: (caseId, result) => {
        const state = get();
        if (!canRecord(state.userId)) return;
        const prev = state.troubleshoot[caseId] || {
          solved: false,
          bestStars: 0,
          attempts: 0,
          lastMeasurements: 0,
          lastWrong: 0,
        };
        set({
          troubleshoot: {
            ...state.troubleshoot,
            [caseId]: {
              solved: prev.solved || result.solved,
              bestStars: Math.max(prev.bestStars, result.stars) as 0 | 1 | 2 | 3,
              attempts: prev.attempts + 1,
              lastMeasurements: result.measurements,
              lastWrong: result.wrong,
            },
          },
        });

        const auth = useAuthStore.getState();
        const token = auth.tokens?.sessionToken || auth.tokens?.accessToken;
        if (token && result.suspectBlock) {
          void progressApi
            .submitTroubleshootAttempt(token, {
              caseId,
              suspectBlock: result.suspectBlock,
              measurements: result.measurements,
              wrongAttempts: result.wrong,
            })
            .then(({ progress: serverProgress }) => {
              const serverCase = serverProgress.troubleshoot?.[caseId];
              if (!serverCase || get().userId !== state.userId) return;
              set((latest) => ({
                troubleshoot: {
                  ...latest.troubleshoot,
                  [caseId]: {
                    ...(latest.troubleshoot[caseId] || prev),
                    solved: serverCase.solved,
                    bestStars: serverCase.bestStars,
                    attempts: serverCase.attempts,
                  },
                },
              }));
            })
            .catch(() => undefined);
        }
      },

      recordQuizResult: (score, byTopic, answers, onServerEvaluated) => {
        const state = get();
        if (!canRecord(state.userId)) return;
        const prevBest = state.quiz.best;
        const nextBest = prevBest === null ? score : Math.max(prevBest, score);
        const historyItem = {
          date: new Date().toISOString(),
          score,
          byTopic,
        };
        set({
          quiz: {
            best: nextBest,
            history: [historyItem, ...state.quiz.history.slice(0, 19)],
          },
        });

        const auth = useAuthStore.getState();
        const token = auth.tokens?.sessionToken || auth.tokens?.accessToken;
        if (token && answers) {
          void progressApi
            .submitQuizAttempt(token, { answers })
            .then(({ progress: serverProgress, evaluation }) => {
              if (get().userId !== state.userId) return;
              onServerEvaluated?.(evaluation);
              set((latest) => ({
                quiz: {
                  best: serverProgress.quiz.best,
                  history: serverProgress.quiz.history.slice(0, 20).map((entry) => ({
                    date: entry.date,
                    score: entry.score,
                    byTopic:
                      evaluation.byTopic ||
                      latest.quiz.history.find((h) => h.score === entry.score)?.byTopic ||
                      {},
                  })),
                },
              }));
            })
            .catch(() => undefined);
        }
      },

      resetProgress: (newUserId?: string | null) => {
        const auth = useAuthStore.getState();
        set({
          ...initialProgress,
          userId: newUserId === undefined ? auth.user?.id || null : newUserId,
        });
        if (newUserId === undefined && !auth.isGuest && auth.tokens?.accessToken) {
          progressApi.resetProgress(auth.tokens.accessToken).catch(() => {});
        }
      },
    }),
    {
      name: 'sinyallab-progress-storage',
      storage: createJSONStorage(() => appStorage),
      version: CURRENT_SCHEMA_VERSION,
      migrate: migrateState,
    }
  )
);
