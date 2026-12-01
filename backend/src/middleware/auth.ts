import { Context, Next } from 'hono';
import { PrismaClient } from '../db/client';
import { TokenService } from '../services/tokens';
import { SessionService } from '../services/betterAuth';
import { AppError, forbiddenError } from '../shared/errors';

export type AuthRole = 'student' | 'teacher' | 'admin';

export function requireAuth(
  tokenService: TokenService,
  sessionService?: SessionService,
  prisma?: PrismaClient
) {
  return async (c: Context, next: Next) => {
    const authHeader = c.req.header('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError('TOKEN_INVALID', 401, 'Header otorisasi Bearer token diperlukan.');
    }

    const token = authHeader.substring(7).trim();
    if (!token) {
      throw new AppError('TOKEN_INVALID', 401, 'Token autentikasi tidak ditemukan.');
    }

    // 1. Coba validasi sebagai session token Better Auth terlebih dahulu jika sessionService tersedia
    if (sessionService) {
      const activeSession = await sessionService.validateSession(token);
      if (activeSession) {
        c.set('auth', {
          userId: activeSession.user.id,
          role: (activeSession.user.role as AuthRole) || 'student',
          classId: activeSession.user.classId ?? undefined,
        });
        await next();
        return;
      }
    }

    // 2. Fallback ke validasi JWT Access Token
    const payload = await tokenService.verifyAccessToken(token);

    let role = (payload.role as AuthRole) || 'student';
    let classId = payload.classId;

    if (prisma) {
      const user = await prisma.user.findUnique({
        where: { id: payload.sub },
        select: { id: true, role: true, classId: true, isActive: true },
      });
      if (!user) {
        throw new AppError('TOKEN_INVALID', 401, 'Pengguna tidak ditemukan.');
      }
      if (!user.isActive) {
        throw new AppError('ACCOUNT_DISABLED', 403, 'Akun pengguna dinonaktifkan.');
      }
      role = (user.role as AuthRole) || 'student';
      classId = user.classId ?? undefined;
    }

    c.set('auth', {
      userId: payload.sub,
      role,
      classId,
    });

    await next();
  };
}

export function requireRole(allowedRoles: ReadonlyArray<AuthRole>) {
  return async (c: Context, next: Next) => {
    const auth = (c.get as (key: string) => { userId: string; role: AuthRole } | undefined)('auth');
    if (!auth?.userId) {
      throw new AppError('TOKEN_INVALID', 401, 'Autentikasi diperlukan.');
    }
    if (!allowedRoles.includes(auth.role)) {
      throw forbiddenError('Akses ditolak. Peran Anda tidak memiliki izin untuk aksi ini.');
    }
    await next();
  };
}
