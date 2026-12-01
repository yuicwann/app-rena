import { apiClient } from './client';
import { DEFAULT_API_BASE_URL } from './config';

export interface ServerProgressData {
  userId: string;
  completedSteps: string[];
  activeStepId: string;
  progressPercentage: number;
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
    }
  >;
  quiz: {
    best: number | null;
    history: { date: string; score: number }[];
  };
  updatedAt: string;
}

export interface UserProgressResponse {
  status: 'success';
  data: ServerProgressData;
}

export interface UpdateStepPayload {
  stepId: string;
  completed?: boolean;
  score?: number;
  materiSectionId?: string;
}

export interface QuizCatalogQuestion {
  id: string;
  topic: string;
  question: string;
  options: string[];
  difficulty?: number;
  correctIndex?: number;
  explanation?: string;
}

export interface QuizCatalogResponse {
  status: 'success';
  data: {
    passScore: number;
    timePerQuestionSeconds: number;
    questions: QuizCatalogQuestion[];
  };
}

export interface SubmitQuizAttemptPayload {
  answers: (number | null)[];
}

export interface SubmitQuizAttemptResponse {
  status: 'success';
  data: {
    progress: ServerProgressData;
    evaluation: {
      correct: number;
      wrong: number;
      unanswered: number;
      total: number;
      score: number;
      passed?: boolean;
      correctIndices?: number[];
      explanations?: string[];
      byTopic?: Record<string, { correct: number; total: number }>;
    };
    spreadsheet?: {
      synced: boolean;
      updatedRange?: string;
    };
  };
}

export interface SubmitTroubleshootAttemptPayload {
  caseId: string;
  suspectBlock: 'ANT' | 'TUN' | 'IF' | 'LIM' | 'DET' | 'AMP';
  measurements: number;
  wrongAttempts: number;
}

export interface SubmitTroubleshootAttemptResponse {
  status: 'success';
  data: {
    progress: ServerProgressData;
    evaluation: {
      caseId: string;
      solved: boolean;
      stars: 0 | 1 | 2 | 3;
    };
  };
}

export const progressApi = {
  /**
   * Mengambil katalog soal kuis evaluasi dari backend via HTTP (tanpa kunci jawaban)
   */
  async getQuizQuestions(
    token?: string,
    baseUrl = DEFAULT_API_BASE_URL
  ): Promise<QuizCatalogResponse['data']> {
    const res = await apiClient<QuizCatalogResponse>('/v1/progress/quiz-questions', {
      method: 'GET',
      token,
      baseUrl,
    });
    return res.data;
  },

  /**
   * Mengambil data progres riil siswa yang sedang login dari server
   */
  async getProgress(
    token: string,
    baseUrl = DEFAULT_API_BASE_URL
  ): Promise<ServerProgressData> {
    const res = await apiClient<UserProgressResponse>('/v1/progress', {
      method: 'GET',
      token,
      baseUrl,
    });
    return res.data;
  },

  /**
   * Memperbarui status selesai pada tahapan pembelajaran siswa di server
   */
  async updateStep(
    token: string,
    payload: UpdateStepPayload,
    baseUrl = DEFAULT_API_BASE_URL
  ): Promise<ServerProgressData> {
    const res = await apiClient<UserProgressResponse>('/v1/progress/step', {
      method: 'POST',
      token,
      body: JSON.stringify(payload),
      baseUrl,
    });
    return res.data;
  },

  /**
   * Sinkronisasi progres aktivitas non-penilaian lokal siswa ke backend
   */
  async syncProgress(
    token: string,
    payload: Partial<
      Pick<ServerProgressData, 'completedSteps' | 'activeStepId' | 'progressPercentage' | 'materi' | 'simulasi'>
    >,
    baseUrl = DEFAULT_API_BASE_URL
  ): Promise<ServerProgressData> {
    const res = await apiClient<UserProgressResponse>('/v1/progress/sync', {
      method: 'PUT',
      token,
      body: JSON.stringify(payload),
      baseUrl,
    });
    return res.data;
  },

  /**
   * Mengirim jawaban kuis evaluasi untuk dinilai secara otoritatif oleh server
   * dan otomatis disinkronkan ke Google Spreadsheet
   */
  async submitQuizAttempt(
    token: string,
    payload: SubmitQuizAttemptPayload,
    baseUrl = DEFAULT_API_BASE_URL
  ): Promise<SubmitQuizAttemptResponse['data']> {
    const res = await apiClient<SubmitQuizAttemptResponse>('/v1/progress/quiz-attempt', {
      method: 'POST',
      token,
      body: JSON.stringify(payload),
      baseUrl,
    });
    return res.data;
  },

  /**
   * Mengirim jawaban kuis evaluasi langsung ke endpoint khusus Google Spreadsheet
   */
  async submitQuizSpreadsheet(
    token: string,
    payload: SubmitQuizAttemptPayload,
    baseUrl = DEFAULT_API_BASE_URL
  ): Promise<SubmitQuizAttemptResponse['data']> {
    const res = await apiClient<SubmitQuizAttemptResponse>('/v1/progress/quiz-spreadsheet', {
      method: 'POST',
      token,
      body: JSON.stringify(payload),
      baseUrl,
    });
    return res.data;
  },

  /**
   * Mengirim hasil diagnosis studi kasus untuk diverifikasi secara otoritatif oleh server
   */
  async submitTroubleshootAttempt(
    token: string,
    payload: SubmitTroubleshootAttemptPayload,
    baseUrl = DEFAULT_API_BASE_URL
  ): Promise<SubmitTroubleshootAttemptResponse['data']> {
    const res = await apiClient<SubmitTroubleshootAttemptResponse>(
      '/v1/progress/troubleshoot-attempt',
      {
        method: 'POST',
        token,
        body: JSON.stringify(payload),
        baseUrl,
      }
    );
    return res.data;
  },

  /**
   * Reset progres pembelajaran siswa di server
   */
  async resetProgress(
    token: string,
    baseUrl = DEFAULT_API_BASE_URL
  ): Promise<ServerProgressData> {
    const res = await apiClient<UserProgressResponse>('/v1/progress/reset', {
      method: 'POST',
      token,
      baseUrl,
    });
    return res.data;
  },
};
