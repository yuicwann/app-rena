import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { authSecureStorage } from './storage';
import { useSettingsStore } from './settingsStore';
import {
  authApi,
  getApiErrorMessage,
  AuthUser,
  AuthTokens,
  LoginPayload,
  RegisterStudentPayload,
  RegisterClassPayload,
  UpdateProfilePayload,
} from '@/shared/api';

export type { AuthUser, AuthTokens };

export interface AuthState {
  user: AuthUser | null;
  tokens: AuthTokens | null;
  isAuthenticated: boolean;
  isGuest: boolean;
  isLoading: boolean;
  hasHydrated: boolean;
  error: string | null;

  setHasHydrated: (hydrated: boolean) => void;
  clearError: () => void;
  login: (params: LoginPayload) => Promise<{ success: boolean; error?: string }>;
  registerStudent: (params: RegisterStudentPayload) => Promise<{ success: boolean; error?: string }>;
  registerClass: (params: RegisterClassPayload) => Promise<{ success: boolean; error?: string }>;
  updateProfile: (params: UpdateProfilePayload) => Promise<{ success: boolean; error?: string }>;
  guestLogin: (nickname?: string) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      tokens: null,
      isAuthenticated: false,
      isGuest: false,
      isLoading: false,
      hasHydrated: process.env.JEST_WORKER_ID !== undefined,
      error: null,

      setHasHydrated: (hydrated: boolean) => set({ hasHydrated: hydrated }),
      clearError: () => set({ error: null }),

      login: async ({ className, password, username }: LoginPayload) => {
        set({ isLoading: true, error: null });

        try {
          const data = await authApi.login({ className, password, username });

          const resolvedUsername = data.user?.username || username;
          const userWithUsername = data.user
            ? { ...data.user, username: resolvedUsername || data.user.username }
            : data.user;

          set({
            user: userWithUsername,
            tokens: data.tokens,
            isAuthenticated: true,
            isGuest: false,
            isLoading: false,
            error: null,
          });

          // Sinkronisasi nickname siswa & status onboarding dengan settingsStore
          if (resolvedUsername) {
            useSettingsStore.getState().setNickname(resolvedUsername);
          }
          useSettingsStore.getState().setOnboardingCompleted(true);

          // Reset progress lokal user sebelumnya & sinkronisasi data progres riil siswa dari server
          try {
            const { useProgressStore } = await import('./progressStore');
            useProgressStore.getState().resetProgress(data.user?.id || null);
            const activeToken = data.tokens.sessionToken || data.tokens.accessToken;
            await useProgressStore.getState().syncWithServer(activeToken, data.user?.id);
          } catch {
            // Best-effort sinkronisasi
          }

          return { success: true };
        } catch (err: unknown) {
          const userFriendlyError = getApiErrorMessage(err);
          set({ error: userFriendlyError, isLoading: false });
          return { success: false, error: userFriendlyError };
        }
      },

      registerStudent: async ({ className, password, username }: RegisterStudentPayload) => {
        set({ isLoading: true, error: null });

        try {
          const data = await authApi.registerStudent({ className, password, username });

          const resolvedUsername = data.user?.username || username;
          const userWithUsername = data.user
            ? { ...data.user, username: resolvedUsername || data.user.username }
            : data.user;

          set({
            user: userWithUsername,
            tokens: data.tokens,
            isAuthenticated: true,
            isGuest: false,
            isLoading: false,
            error: null,
          });

          // Sinkronisasi nickname siswa & status onboarding dengan settingsStore
          if (resolvedUsername) {
            useSettingsStore.getState().setNickname(resolvedUsername);
          }
          useSettingsStore.getState().setOnboardingCompleted(true);

          // Akun murid baru: pastikan progress lokal direset bersih ke 0% & sinkron dengan server
          try {
            const { useProgressStore } = await import('./progressStore');
            useProgressStore.getState().resetProgress(data.user?.id || null);
            const activeToken = data.tokens.sessionToken || data.tokens.accessToken;
            await useProgressStore.getState().syncWithServer(activeToken, data.user?.id);
          } catch {
            // Best-effort sinkronisasi
          }

          return { success: true };
        } catch (err: unknown) {
          const userFriendlyError = getApiErrorMessage(err);
          set({ error: userFriendlyError, isLoading: false });
          return { success: false, error: userFriendlyError };
        }
      },

      registerClass: async ({ name, password, creatorName }: RegisterClassPayload) => {
        set({ isLoading: true, error: null });

        try {
          const tokens = get().tokens;
          const token = tokens?.sessionToken || tokens?.accessToken;
          await authApi.registerClass({ name, password, creatorName }, token);

          set({ isLoading: false, error: null });
          return { success: true };
        } catch (err: unknown) {
          const userFriendlyError = getApiErrorMessage(err);
          set({ error: userFriendlyError, isLoading: false });
          return { success: false, error: userFriendlyError };
        }
      },

      updateProfile: async ({ username, className }: UpdateProfilePayload) => {
        const cleanName = username.trim();
        const cleanClass = className.trim();

        if (cleanName.length < 2) {
          const message = 'Nama siswa minimal 2 karakter.';
          set({ error: message });
          return { success: false, error: message };
        }
        if (!cleanClass) {
          const message = 'Nama kelas wajib dipilih.';
          set({ error: message });
          return { success: false, error: message };
        }

        const { isGuest, tokens, user } = get();
        if (isGuest || !tokens?.accessToken) {
          const updatedGuest: AuthUser = {
            id: user?.id || `guest-${Date.now()}`,
            username: cleanName,
            role: user?.role || 'student',
            class: {
              id: user?.class?.id || 'demo-class',
              name: cleanClass,
            },
          };

          set({
            user: updatedGuest,
            isLoading: false,
            error: null,
          });
          useSettingsStore.getState().setNickname(cleanName);
          return { success: true };
        }

        set({ isLoading: true, error: null });
        try {
          const data = await authApi.updateMe(tokens.accessToken, {
            username: cleanName,
            className: cleanClass,
          });

          set({
            user: data.user,
            isLoading: false,
            error: null,
          });
          if (data.user?.username) {
            useSettingsStore.getState().setNickname(data.user.username);
          }
          return { success: true };
        } catch (err: unknown) {
          const userFriendlyError = getApiErrorMessage(err);
          set({ error: userFriendlyError, isLoading: false });
          return { success: false, error: userFriendlyError };
        }
      },

      guestLogin: (nickname = 'Siswa Tamu') => {
        const guestUser: AuthUser = {
          id: `guest-${Date.now()}`,
          username: nickname,
          role: 'student',
          class: {
            id: 'demo-class',
            name: 'Kelas TAV Terbuka',
          },
        };

        set({
          user: guestUser,
          tokens: null,
          isAuthenticated: true,
          isGuest: true,
          isLoading: false,
          error: null,
        });

        useSettingsStore.getState().setNickname(nickname);
        useSettingsStore.getState().setOnboardingCompleted(true);

        import('./progressStore')
          .then(({ useProgressStore }) => {
            useProgressStore.getState().resetProgress('guest');
          })
          .catch(() => {});
      },

      logout: () => {
        const currentTokens = get().tokens;

        // Best effort revoke sesi di backend
        if (currentTokens?.refreshToken || currentTokens?.sessionToken) {
          authApi.logout({
            refreshToken: currentTokens.refreshToken,
            sessionToken: currentTokens.sessionToken,
          });
        }

        set({
          user: null,
          tokens: null,
          isAuthenticated: false,
          isGuest: false,
          isLoading: false,
          error: null,
        });

        void authSecureStorage.removeItem('sinyallab-auth-storage');

        import('./progressStore')
          .then(({ useProgressStore }) => {
            useProgressStore.getState().resetProgress(null);
          })
          .catch(() => {});
      },
    }),
    {
      name: 'sinyallab-auth-storage',
      storage: createJSONStorage(() => authSecureStorage),
      version: 2,
      migrate: (persistedState: unknown) => {
        if (persistedState && typeof persistedState === 'object') {
          const stateObj = persistedState as Record<string, unknown>;
          delete stateObj.apiBaseUrl;
          return stateObj;
        }
        return persistedState;
      },
      partialize: (state) => ({
        user: state.user,
        tokens: state.tokens,
        isAuthenticated: state.isAuthenticated,
        isGuest: state.isGuest,
      }),
      onRehydrateStorage: () => (rehydratedState) => {
        rehydratedState?.setHasHydrated(true);
        if (rehydratedState?.isAuthenticated && rehydratedState.user) {
          useSettingsStore.getState().setOnboardingCompleted(true);
          if (rehydratedState.user.username) {
            useSettingsStore.getState().setNickname(rehydratedState.user.username);
          }
          const activeToken =
            rehydratedState.tokens?.sessionToken || rehydratedState.tokens?.accessToken;
          if (!rehydratedState.isGuest && activeToken) {
            import('./progressStore')
              .then(({ useProgressStore }) =>
                useProgressStore.getState().syncWithServer(activeToken, rehydratedState.user?.id)
              )
              .catch(() => {});
          }
        }
      },
    }
  )
);
