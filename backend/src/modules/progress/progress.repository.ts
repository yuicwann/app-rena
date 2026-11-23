import * as fs from 'node:fs';
import * as path from 'node:path';
import { PrismaClient } from '../../db/client';
import { STEP_ORDER, UserProgressData } from './progress.types';

export class ProgressRepository {
  // Penyimpanan in-memory per userId dengan sinkronisasi persisten ke disk
  private memoryStore = new Map<string, UserProgressData>();
  private filePath: string;

  constructor(
    private prisma: PrismaClient,
    private options: { persistToDisk?: boolean } = { persistToDisk: true }
  ) {
    const dataDir = path.resolve(process.cwd(), 'data');
    this.filePath = path.resolve(dataDir, 'progress-store.json');
    if (this.options.persistToDisk !== false) {
      this.loadFromDisk();
    }
  }

  private loadFromDisk() {
    try {
      if (fs.existsSync(this.filePath)) {
        const raw = fs.readFileSync(this.filePath, 'utf-8');
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          for (const [key, value] of Object.entries(parsed)) {
            this.memoryStore.set(key, value as UserProgressData);
          }
        }
      }
    } catch {
      // Abaikan jika belum ada file atau saat unit testing
    }
  }

  private saveToDisk() {
    if (this.options.persistToDisk === false) {
      return;
    }
    try {
      const dir = path.dirname(this.filePath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      const data = Object.fromEntries(this.memoryStore.entries());
      fs.writeFileSync(this.filePath, JSON.stringify(data, null, 2), 'utf-8');
    } catch {
      // Best-effort persistance
    }
  }

  private createDefaultProgress(userId: string): UserProgressData {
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

  async findByUserId(userId: string): Promise<UserProgressData> {
    const existing = this.memoryStore.get(userId);
    if (existing) {
      return existing;
    }

    const defaultProg = this.createDefaultProgress(userId);
    this.memoryStore.set(userId, defaultProg);
    this.saveToDisk();
    return defaultProg;
  }

  async save(userId: string, progress: UserProgressData): Promise<UserProgressData> {
    this.memoryStore.set(userId, progress);
    this.saveToDisk();
    return progress;
  }

  async reset(userId: string): Promise<UserProgressData> {
    const defaultProg = this.createDefaultProgress(userId);
    return this.save(userId, defaultProg);
  }
}
