import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { StateStorage } from 'zustand/middleware';

const AUTH_TOKENS_SECURE_KEY = 'sinyallab-auth-tokens';

async function readSecureTokens(): Promise<unknown | null> {
  if (Platform.OS === 'web') {
    return null;
  }
  try {
    const raw = await SecureStore.getItemAsync(AUTH_TOKENS_SECURE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

async function writeSecureTokens(tokens: unknown): Promise<void> {
  if (Platform.OS === 'web') {
    return;
  }
  try {
    if (tokens === null || tokens === undefined) {
      await SecureStore.deleteItemAsync(AUTH_TOKENS_SECURE_KEY);
    } else {
      await SecureStore.setItemAsync(AUTH_TOKENS_SECURE_KEY, JSON.stringify(tokens));
    }
  } catch {
    // Ignore secure store errors gracefully
  }
}

export const appStorage: StateStorage = {
  getItem: async (name: string): Promise<string | null> => {
    try {
      return await AsyncStorage.getItem(name);
    } catch {
      return null;
    }
  },
  setItem: async (name: string, value: string): Promise<void> => {
    try {
      await AsyncStorage.setItem(name, value);
    } catch {
      // Ignore write errors or log gracefully
    }
  },
  removeItem: async (name: string): Promise<void> => {
    try {
      await AsyncStorage.removeItem(name);
    } catch {
      // Ignore remove errors
    }
  },
};

/**
 * Storage aman untuk authStore:
 * Token sesi & JWT disimpan di Keychain/Keystore (`expo-secure-store`),
 * sementara metadata profil non-sensitif tetap berada di AsyncStorage.
 */
export const authSecureStorage: StateStorage = {
  getItem: async (name: string): Promise<string | null> => {
    try {
      const raw = await AsyncStorage.getItem(name);
      if (!raw) {
        return null;
      }

      const parsed = JSON.parse(raw) as { state?: Record<string, unknown>; version?: number };
      if (!parsed || typeof parsed !== 'object' || !parsed.state) {
        return raw;
      }

      if (Platform.OS === 'web') {
        return raw;
      }

      let secureTokens = await readSecureTokens();

      // Migrasi otomatis token lama dari AsyncStorage ke SecureStore jika ada
      if (!secureTokens && parsed.state.tokens) {
        secureTokens = parsed.state.tokens;
        await writeSecureTokens(secureTokens);
        const sanitized = {
          ...parsed,
          state: {
            ...parsed.state,
            tokens: null,
          },
        };
        await AsyncStorage.setItem(name, JSON.stringify(sanitized));
      }

      if (secureTokens) {
        parsed.state.tokens = secureTokens;
      }

      return JSON.stringify(parsed);
    } catch {
      return null;
    }
  },

  setItem: async (name: string, value: string): Promise<void> => {
    try {
      if (Platform.OS === 'web') {
        await AsyncStorage.setItem(name, value);
        return;
      }

      const parsed = JSON.parse(value) as { state?: Record<string, unknown>; version?: number };
      if (parsed?.state && typeof parsed.state === 'object') {
        const tokens = parsed.state.tokens ?? null;
        await writeSecureTokens(tokens);

        const sanitized = {
          ...parsed,
          state: {
            ...parsed.state,
            tokens: null,
          },
        };
        await AsyncStorage.setItem(name, JSON.stringify(sanitized));
        return;
      }

      await AsyncStorage.setItem(name, value);
    } catch {
      // Ignore write errors
    }
  },

  removeItem: async (name: string): Promise<void> => {
    try {
      await AsyncStorage.removeItem(name);
      if (Platform.OS !== 'web') {
        await SecureStore.deleteItemAsync(AUTH_TOKENS_SECURE_KEY);
      }
    } catch {
      // Ignore remove errors
    }
  },
};
