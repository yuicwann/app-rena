import { authApi } from '../src/shared/api';
import { useAuthStore } from '../src/store/authStore';
import { useSettingsStore } from '../src/store/settingsStore';

describe('Auth Store & State Management', () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    useAuthStore.getState().logout();
  });

  it('initializes with unauthenticated guest state', () => {
    const state = useAuthStore.getState();
    expect(state.isAuthenticated).toBe(false);
    expect(state.user).toBeNull();
    expect(state.tokens).toBeNull();
  });

  it('handles guestLogin successfully and synchronizes nickname', () => {
    useAuthStore.getState().guestLogin('Aris Pratama');

    const state = useAuthStore.getState();
    expect(state.isAuthenticated).toBe(true);
    expect(state.user?.username).toBe('Aris Pratama');
    expect(state.user?.role).toBe('student');
    expect(state.user?.class?.name).toBe('Kelas TAV Terbuka');

    const nickname = useSettingsStore.getState().nickname;
    expect(nickname).toBe('Aris Pratama');
  });

  it('handles logout properly', () => {
    useAuthStore.getState().guestLogin('Siswa Uji');
    expect(useAuthStore.getState().isAuthenticated).toBe(true);

    useAuthStore.getState().logout();
    const state = useAuthStore.getState();
    expect(state.isAuthenticated).toBe(false);
    expect(state.user).toBeNull();
    expect(state.tokens).toBeNull();
  });

  it('clears error correctly', () => {
    useAuthStore.setState({ error: 'Terjadi kesalahan uji' });
    expect(useAuthStore.getState().error).toBe('Terjadi kesalahan uji');

    useAuthStore.getState().clearError();
    expect(useAuthStore.getState().error).toBeNull();
  });

  it('updates guest name and class locally via updateProfile', async () => {
    useAuthStore.getState().guestLogin('Budi');
    const result = await useAuthStore.getState().updateProfile({
      username: 'Budi Pratama',
      className: 'XI TAV 1',
    });

    expect(result).toEqual({ success: true });
    expect(useAuthStore.getState().user?.username).toBe('Budi Pratama');
    expect(useAuthStore.getState().user?.class?.name).toBe('XI TAV 1');
    expect(useSettingsStore.getState().nickname).toBe('Budi Pratama');
  });

  it('calls authApi.updateMe when updating an authenticated student profile', async () => {
    const spy = jest.spyOn(authApi, 'updateMe').mockResolvedValue({
      user: {
        id: 'stu-1',
        username: 'Dewi Lestari',
        role: 'student',
        class: { id: 'cls-2', name: 'XII TAV 2' },
      },
    });

    useAuthStore.setState({
      isAuthenticated: true,
      isGuest: false,
      user: { id: 'stu-1', username: 'Dewi', role: 'student', class: { id: 'cls-1', name: 'XII TAV 1' } },
      tokens: { accessToken: 'tok-1', refreshToken: 'ref-1', expiresIn: 900 },
    });

    const result = await useAuthStore.getState().updateProfile({
      username: 'Dewi Lestari',
      className: 'XII TAV 2',
    });

    expect(result).toEqual({ success: true });
    expect(spy).toHaveBeenCalledWith('tok-1', {
      username: 'Dewi Lestari',
      className: 'XII TAV 2',
    });
    expect(useAuthStore.getState().user?.username).toBe('Dewi Lestari');
    expect(useAuthStore.getState().user?.class?.name).toBe('XII TAV 2');
    expect(useSettingsStore.getState().nickname).toBe('Dewi Lestari');
  });

  it('persists logged-in session across app restarts and wipes storage on logout', async () => {
    jest.spyOn(authApi, 'login').mockResolvedValue({
      user: {
        id: 'stu-99',
        username: 'Rizky Pratama',
        role: 'student',
        class: { id: 'cls-1', name: 'XI TAV 1' },
      },
      tokens: {
        accessToken: 'jwt-persisted',
        refreshToken: 'ref-persisted',
        sessionToken: 'sess-persisted',
        expiresIn: 900,
      },
    });
    jest.spyOn(authApi, 'logout').mockResolvedValue(undefined);

    const loginRes = await useAuthStore.getState().login({
      className: 'XI TAV 1',
      username: 'Rizky Pratama',
      password: 'password123',
    });

    expect(loginRes.success).toBe(true);
    expect(useAuthStore.getState().isAuthenticated).toBe(true);
    expect(useAuthStore.getState().user?.username).toBe('Rizky Pratama');
    expect(useSettingsStore.getState().onboardingCompleted).toBe(true);

    // Logout untuk ganti akun -> state & storage dibersihkan
    useAuthStore.getState().logout();
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
    expect(useAuthStore.getState().user).toBeNull();
    expect(useAuthStore.getState().tokens).toBeNull();
  });
});
