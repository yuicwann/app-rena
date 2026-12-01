export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export interface Logger {
  debug(data: Record<string, unknown> | string, msg?: string): void;
  info(data: Record<string, unknown> | string, msg?: string): void;
  warn(data: Record<string, unknown> | string, msg?: string): void;
  error(data: Record<string, unknown> | string, msg?: string): void;
}

const LEVEL_WEIGHT: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};

const SENSITIVE_KEY_RE = /password|secret|token|authorization|private_?key|credential|cookie/i;

function sanitizeLogObject(obj: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (SENSITIVE_KEY_RE.test(k)) {
      out[k] = '[REDACTED]';
    } else if (v && typeof v === 'object' && !Array.isArray(v) && !(v instanceof Error)) {
      out[k] = sanitizeLogObject(v as Record<string, unknown>);
    } else {
      out[k] = v;
    }
  }
  return out;
}

export function createLogger(minLevel: LogLevel = 'info'): Logger {
  const minWeight = LEVEL_WEIGHT[minLevel];

  const log = (level: LogLevel, data: Record<string, unknown> | string, msg?: string) => {
    if (LEVEL_WEIGHT[level] < minWeight) return;

    const rawPayload: Record<string, unknown> =
      typeof data === 'string'
        ? { time: new Date().toISOString(), level, msg: data }
        : { time: new Date().toISOString(), level, msg, ...data };

    const payload = sanitizeLogObject(rawPayload);

    console.log(JSON.stringify(payload));
  };

  return {
    debug: (d, m) => log('debug', d, m),
    info: (d, m) => log('info', d, m),
    warn: (d, m) => log('warn', d, m),
    error: (d, m) => log('error', d, m),
  };
}
