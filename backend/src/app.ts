import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { cors } from 'hono/cors';
import { Deps } from './deps';
import { requestId } from './middleware/requestId';
import { accessLog } from './middleware/logger';
import { secureHeaders } from './middleware/secureHeaders';
import { rateLimit } from './middleware/rateLimit';
import { errorHandler } from './middleware/errorHandler';
import { healthRoutes } from './modules/health/routes';
import { authRoutes } from './modules/auth/auth.routes';
import { progressRoutes } from './modules/progress/progress.routes';
import { docsRoutes } from './modules/docs/routes';
import { requireAuth } from './middleware/auth';
import { AppError } from './shared/errors';

export type AppEnv = {
  Variables: {
    requestId: string;
    auth?: {
      userId: string;
      role: 'student' | 'teacher' | 'admin';
      classId?: string;
    };
  };
};

const LOCALHOST_ORIGIN_RE = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i;

export function createApp(deps: Deps) {
  const app = new Hono<AppEnv>();

  // Global Middlewares
  app.use(requestId());
  app.use(accessLog(deps.logger));

  // CORS Middleware - strict allowlist in production; localhost-only default in dev/test
  const allowedOrigins = deps.env.CORS_ORIGINS
    ? deps.env.CORS_ORIGINS.split(',')
        .map((o) => o.trim())
        .filter((o) => o.length > 0 && o !== '*')
    : [];

  app.use(
    '*',
    cors({
      origin: (origin) => {
        if (!origin) {
          return null;
        }
        if (allowedOrigins.includes(origin)) {
          return origin;
        }
        if (
          deps.env.NODE_ENV !== 'production' &&
          allowedOrigins.length === 0 &&
          LOCALHOST_ORIGIN_RE.test(origin)
        ) {
          return origin;
        }
        return null;
      },
      allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
      allowHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'X-Request-Id', 'Accept'],
      exposeHeaders: ['Content-Length', 'X-Request-Id'],
      maxAge: 86400,
      credentials: true,
    })
  );

  app.use(secureHeaders());

  // Body limit (256 KB)
  app.use(
    '/v1/*',
    bodyLimit({
      maxSize: 256 * 1024,
      onError: () => {
        throw new AppError('PAYLOAD_TOO_LARGE', 413, 'Ukuran payload melebihi batas 256 KB.');
      },
    })
  );

  const hops = deps.env.TRUSTED_PROXY_HOPS;
  app.use(
    '/v1/auth/login',
    rateLimit({ windowMs: 60_000, max: 15, keyPrefix: 'auth-login', trustedProxyHops: hops })
  );
  app.use(
    '/v1/auth/register-student',
    rateLimit({ windowMs: 60_000, max: 10, keyPrefix: 'auth-register', trustedProxyHops: hops })
  );
  app.use(
    '/v1/auth/register',
    rateLimit({ windowMs: 60_000, max: 10, keyPrefix: 'auth-register', trustedProxyHops: hops })
  );
  app.use(
    '/v1/auth/classes',
    rateLimit({ windowMs: 60_000, max: 30, keyPrefix: 'auth-classes', trustedProxyHops: hops })
  );
  app.use(
    '/v1/auth/refresh',
    rateLimit({ windowMs: 60_000, max: 30, keyPrefix: 'auth-refresh', trustedProxyHops: hops })
  );
  app.use(
    '/v1/auth/logout',
    rateLimit({ windowMs: 60_000, max: 30, keyPrefix: 'auth-logout', trustedProxyHops: hops })
  );
  app.use(
    '/docs/*',
    rateLimit({ windowMs: 60_000, max: 30, keyPrefix: 'docs', trustedProxyHops: hops })
  );

  // Error handling
  app.onError(errorHandler(deps.logger));

  // 404 Handler
  app.notFound((c) => {
    return c.json(
      {
        error: {
          code: 'NOT_FOUND',
          message: 'Endpoint tidak ditemukan.',
          requestId: c.get('requestId'),
        },
      },
      404
    );
  });

  // Root & Modular Routes
  const authMiddleware = requireAuth(deps.tokenService, deps.sessionService, deps.prisma);

  app.use('/v1/auth/me', authMiddleware);
  app.use(
    '/v1/auth/me',
    rateLimit({ windowMs: 60_000, max: 60, keyPrefix: 'auth-me', trustedProxyHops: hops, keyByUser: true })
  );

  app.use('/v1/progress/*', async (c, next) => {
    if (c.req.path === '/v1/progress/quiz-questions' && c.req.method === 'GET') {
      return next();
    }
    return authMiddleware(c, next);
  });
  app.use(
    '/v1/progress/quiz-attempt',
    rateLimit({ windowMs: 60_000, max: 5, keyPrefix: 'quiz-attempt', trustedProxyHops: hops, keyByUser: true })
  );
  app.use(
    '/v1/progress/quiz-spreadsheet',
    rateLimit({ windowMs: 60_000, max: 5, keyPrefix: 'quiz-spreadsheet', trustedProxyHops: hops, keyByUser: true })
  );
  app.use(
    '/v1/progress/*',
    rateLimit({ windowMs: 60_000, max: 120, keyPrefix: 'progress', trustedProxyHops: hops, keyByUser: true })
  );

  return app
    .route('/', healthRoutes(deps))
    .route('/v1/auth', authRoutes(deps.authController, authMiddleware))
    .route('/v1/progress', progressRoutes(deps.progressController, authMiddleware))
    .route('/docs', docsRoutes(deps));
}

export type AppType = ReturnType<typeof createApp>;
