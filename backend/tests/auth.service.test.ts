import { describe, expect, it } from 'bun:test';
import { AuthService } from '../src/modules/auth/auth.service';
import { AuthRepository } from '../src/modules/auth/auth.repository';
import { Hasher } from '../src/services/hasher';
import { IpBlockerService } from '../src/services/ipBlocker';
import { TokenService } from '../src/services/tokens';
import { SessionService } from '../src/services/betterAuth';

describe('AuthService Business Logic Unit Tests', () => {
  it('rejects login when IP is blocked by rate limiter', async () => {
    const mockIpBlocker = {
      checkIp: async () => ({ blocked: true, remainingSeconds: 280, failureCount: 5 }),
      recordFailure: async () => ({ blocked: true, remainingSeconds: 280, failureCount: 5 }),
      recordSuccess: async () => {},
    } as unknown as IpBlockerService;

    const service = new AuthService(
      {} as AuthRepository,
      {} as Hasher,
      {} as TokenService,
      mockIpBlocker,
      {} as SessionService
    );

    try {
      await service.login('1.2.3.4', { className: 'TAV 1', password: 'secret' });
      expect(true).toBe(false); // Should not reach
    } catch (err: unknown) {
      const error = err as { code: string; status: number };
      expect(error.code).toBe('RATE_LIMITED');
      expect(error.status).toBe(429);
    }
  });

  it('rejects login when class does not exist', async () => {
    let failureRecorded = false;
    let attemptLogged = false;

    const mockRepo = {
      findClassByKey: async () => null,
      createLoginAttempt: async () => {
        attemptLogged = true;
      },
    } as unknown as AuthRepository;

    const mockIpBlocker = {
      checkIp: async () => ({ blocked: false, remainingSeconds: 0, failureCount: 0 }),
      recordFailure: async () => {
        failureRecorded = true;
        return { blocked: false, remainingSeconds: 0, failureCount: 1 };
      },
    } as unknown as IpBlockerService;

    const service = new AuthService(
      mockRepo,
      {} as Hasher,
      {} as TokenService,
      mockIpBlocker,
      {} as SessionService
    );

    try {
      await service.login('1.2.3.4', { className: 'Kelas Palsu', password: 'secret' });
      expect(true).toBe(false);
    } catch (err: unknown) {
      const error = err as { code: string; status: number };
      expect(error.code).toBe('INVALID_CREDENTIALS');
      expect(error.status).toBe(401);
      expect(attemptLogged).toBe(true);
      expect(failureRecorded).toBe(true);
    }
  });

  it('rejects login when class is inactive', async () => {
    const mockRepo = {
      findClassByKey: async () => ({
        id: 'c1',
        name: 'Kelas Nonaktif',
        key: 'kelas nonaktif',
        isActive: false,
        passwordHash: 'hash',
      }),
    } as unknown as AuthRepository;

    const mockIpBlocker = {
      checkIp: async () => ({ blocked: false, remainingSeconds: 0, failureCount: 0 }),
    } as unknown as IpBlockerService;

    const service = new AuthService(
      mockRepo,
      {} as Hasher,
      {} as TokenService,
      mockIpBlocker,
      {} as SessionService
    );

    try {
      await service.login('1.2.3.4', { className: 'Kelas Nonaktif', password: 'secret' });
      expect(true).toBe(false);
    } catch (err: unknown) {
      const error = err as { code: string; status: number };
      expect(error.code).toBe('ACCOUNT_DISABLED');
      expect(error.status).toBe(403);
    }
  });

  it('rejects login when password verification fails', async () => {
    const mockRepo = {
      findClassByKey: async () => ({
        id: 'c1',
        name: 'Kelas TAV',
        key: 'kelas tav',
        isActive: true,
        passwordHash: 'hashed_password',
      }),
      createLoginAttempt: async () => {},
    } as unknown as AuthRepository;

    const mockHasher = {
      verify: async () => false,
    } as unknown as Hasher;

    const mockIpBlocker = {
      checkIp: async () => ({ blocked: false, remainingSeconds: 0, failureCount: 0 }),
      recordFailure: async () => ({ blocked: false, remainingSeconds: 0, failureCount: 1 }),
    } as unknown as IpBlockerService;

    const service = new AuthService(
      mockRepo,
      mockHasher,
      {} as TokenService,
      mockIpBlocker,
      {} as SessionService
    );

    try {
      await service.login('1.2.3.4', { className: 'Kelas TAV', password: 'wrong' });
      expect(true).toBe(false);
    } catch (err: unknown) {
      const error = err as { code: string; status: number };
      expect(error.code).toBe('INVALID_CREDENTIALS');
      expect(error.status).toBe(401);
    }
  });

  it('successfully logs in and orchestrates session creation', async () => {
    const mockClass = {
      id: 'class-123',
      name: 'Kelas Audio Video',
      key: 'kelas audio video',
      isActive: true,
      passwordHash: 'correct_hash',
    };

    const mockUser = {
      id: 'user-789',
      name: 'Aris Pratama',
      username: 'Aris Pratama',
      role: 'student',
    };

    const mockRepo = {
      findClassByKey: async () => mockClass,
      findStudentInClass: async () => mockUser,
      createLoginAttempt: async () => {},
      upsertStudent: async () => mockUser,
    } as unknown as AuthRepository;

    const mockHasher = {
      verify: async () => true,
    } as unknown as Hasher;

    const mockIpBlocker = {
      checkIp: async () => ({ blocked: false, remainingSeconds: 0, failureCount: 0 }),
      recordSuccess: async () => {},
    } as unknown as IpBlockerService;

    const mockSessionService = {
      createSession: async () => ({
        id: 'sess-1',
        sessionToken: 'better_auth_token_xyz',
        expiresAt: new Date(Date.now() + 3600000),
      }),
    } as unknown as SessionService;

    const mockTokenService = {
      issueTokens: async () => ({
        accessToken: 'jwt_access_abc',
        refreshToken: 'refresh_def',
        expiresIn: 900,
      }),
    } as unknown as TokenService;

    const service = new AuthService(
      mockRepo,
      mockHasher,
      mockTokenService,
      mockIpBlocker,
      mockSessionService
    );

    const result = await service.login('1.2.3.4', {
      className: 'Kelas Audio Video',
      password: 'password_valid',
      username: 'Aris Pratama',
    });

    expect(result.user.id).toBe('user-789');
    expect(result.user.username).toBe('Aris Pratama');
    expect(result.tokens.accessToken).toBe('jwt_access_abc');
    expect(result.tokens.sessionToken).toBe('better_auth_token_xyz');
    expect(result.session?.sessionToken).toBe('better_auth_token_xyz');
  });

  it('updates student username and class in updateProfile', async () => {
    const mockRepo = {
      findUserByIdWithClass: async () => ({
        id: 'user-789',
        name: 'Aris',
        username: 'Aris',
        role: 'student',
        isActive: true,
        class: { id: 'class-1', name: 'X TAV 1' },
      }),
      findClassByKey: async () => ({
        id: 'class-2',
        name: 'XI TAV 2',
        key: 'xi tav 2',
        isActive: true,
      }),
      findStudentInClass: async () => null,
      updateStudentProfile: async (
        _userId: string,
        data: { displayName: string; classId: string }
      ) => ({
        id: 'user-789',
        name: data.displayName,
        username: data.displayName,
        role: 'student',
        class: { id: data.classId, name: 'XI TAV 2' },
      }),
    } as unknown as AuthRepository;

    const service = new AuthService(
      mockRepo,
      {} as Hasher,
      {} as TokenService,
      {} as IpBlockerService,
      {} as SessionService
    );

    const updated = await service.updateProfile('user-789', {
      username: 'Aris Pratama',
      className: 'XI TAV 2',
    });

    expect(updated).toEqual({
      id: 'user-789',
      username: 'Aris Pratama',
      role: 'student',
      class: { id: 'class-2', name: 'XI TAV 2' },
    });
  });

  it('rejects updateProfile when target class does not exist or name conflicts', async () => {
    const missingClassRepo = {
      findUserByIdWithClass: async () => ({ id: 'u1', isActive: true }),
      findClassByKey: async () => null,
    } as unknown as AuthRepository;

    const missingService = new AuthService(
      missingClassRepo,
      {} as Hasher,
      {} as TokenService,
      {} as IpBlockerService,
      {} as SessionService
    );

    await expect(
      missingService.updateProfile('u1', { username: 'Budi', className: 'XII TAV 9' })
    ).rejects.toMatchObject({ code: 'NOT_FOUND', status: 404 });

    const conflictRepo = {
      findUserByIdWithClass: async () => ({ id: 'u1', isActive: true }),
      findClassByKey: async () => ({ id: 'c2', name: 'XI TAV 1', key: 'xi tav 1', isActive: true }),
      findStudentInClass: async () => ({ id: 'u-other' }),
    } as unknown as AuthRepository;

    const conflictService = new AuthService(
      conflictRepo,
      {} as Hasher,
      {} as TokenService,
      {} as IpBlockerService,
      {} as SessionService
    );

    await expect(
      conflictService.updateProfile('u1', { username: 'Budi', className: 'XI TAV 1' })
    ).rejects.toMatchObject({
      code: 'CONFLICT',
      status: 409,
      message: "User dengan username 'Budi' di kelas XI TAV 1 sudah pernah mendaftar.",
    });
  });

  it('rejects registerStudent with warning when username in the exact same class is already registered', async () => {
    const mockClass = {
      id: 'class-tav-1',
      name: 'XI TAV 1',
      key: 'xi tav 1',
      isActive: true,
      passwordHash: 'class_hash',
    };

    const existingStudent = {
      id: 'student-1',
      name: 'Budi Santoso',
      username: 'Budi Santoso',
      usernameKey: 'budi santoso',
      classId: 'class-tav-1',
    };

    const mockRepo = {
      findClassByKey: async (key: string) => (key === 'xi tav 1' ? mockClass : null),
      findStudentInClass: async (classId: string, usernameKey: string) =>
        classId === 'class-tav-1' && usernameKey === 'budi santoso' ? existingStudent : null,
    } as unknown as AuthRepository;

    const mockIpBlocker = {
      checkIp: async () => ({ blocked: false, remainingSeconds: 0, failureCount: 0 }),
    } as unknown as IpBlockerService;

    const service = new AuthService(
      mockRepo,
      {} as Hasher,
      {} as TokenService,
      mockIpBlocker,
      {} as SessionService
    );

    await expect(
      service.registerStudent('1.2.3.4', {
        className: '  XI   TAV 1 ',
        username: '  budi   santoso ',
        password: 'password123',
      })
    ).rejects.toMatchObject({
      code: 'CONFLICT',
      status: 409,
      message: "User dengan username 'budi santoso' di kelas XI TAV 1 sudah pernah mendaftar.",
    });
  });

  it('auto-provisions built-in class XI TAV 1 or XI TAV 2 on registerStudent when class table is empty', async () => {
    let ensuredClassKey = '';
    const mockRepo = {
      findClassByKey: async () => null,
      ensureClass: async (data: { name: string; key: string; passwordHash: string }) => {
        ensuredClassKey = data.key;
        return {
          id: 'class-tav-1',
          name: data.name,
          key: data.key,
          passwordHash: data.passwordHash,
          isActive: true,
        };
      },
      findStudentInClass: async () => null,
      createLoginAttempt: async () => {},
      createStudent: async (_classId: string, data: { displayName: string }) => ({
        id: 'student-new',
        name: data.displayName,
        username: data.displayName,
        role: 'student',
      }),
    } as unknown as AuthRepository;

    const mockHasher = {
      hash: async () => 'hashed_pwd',
    } as unknown as Hasher;

    const mockIpBlocker = {
      checkIp: async () => ({ blocked: false, remainingSeconds: 0, failureCount: 0 }),
    } as unknown as IpBlockerService;

    const mockSessionService = {
      createSession: async () => ({
        id: 'sess-1',
        sessionToken: 'sess_tok',
        expiresAt: new Date(Date.now() + 3600000),
      }),
    } as unknown as SessionService;

    const mockTokenService = {
      issueTokens: async () => ({
        accessToken: 'jwt_tok',
        refreshToken: 'ref_tok',
        expiresIn: 900,
      }),
    } as unknown as TokenService;

    const service = new AuthService(
      mockRepo,
      mockHasher,
      mockTokenService,
      mockIpBlocker,
      mockSessionService
    );

    const res = await service.registerStudent('1.2.3.4', {
      className: 'XI TAV 1',
      username: 'Rina Wati',
      password: 'password123',
    });

    expect(ensuredClassKey).toBe('xi tav 1');
    expect(res.user.username).toBe('Rina Wati');
    expect(res.user.class?.name).toBe('XI TAV 1');
  });
});
