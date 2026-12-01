export interface Hasher {
  hash(password: string): Promise<string>;
  verify(password: string, hash: string): Promise<boolean>;
}

export class BunHasher implements Hasher {
  private active = 0;
  private queue: Array<() => void> = [];

  constructor(
    private memoryCost: number = 19456,
    private timeCost: number = 2,
    private maxConcurrency: number = 4
  ) {}

  private async withSlot<T>(fn: () => Promise<T>): Promise<T> {
    if (this.active >= this.maxConcurrency) {
      await new Promise<void>((resolve) => this.queue.push(resolve));
    }
    this.active += 1;
    try {
      return await fn();
    } finally {
      this.active -= 1;
      const next = this.queue.shift();
      if (next) next();
    }
  }

  async hash(password: string): Promise<string> {
    return this.withSlot(() =>
      Bun.password.hash(password, {
        algorithm: 'argon2id',
        memoryCost: this.memoryCost,
        timeCost: this.timeCost,
      })
    );
  }

  async verify(password: string, hash: string): Promise<boolean> {
    try {
      return await this.withSlot(() => Bun.password.verify(password, hash));
    } catch {
      return false;
    }
  }
}
