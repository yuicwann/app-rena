import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { authSecureStorage } from '../storage';

describe('authSecureStorage', () => {
  const storageKey = 'sinyallab-auth-storage';

  beforeEach(async () => {
    await AsyncStorage.clear();
    await SecureStore.deleteItemAsync('sinyallab-auth-tokens');
  });

  it('stores tokens in SecureStore and strips tokens from AsyncStorage', async () => {
    const payload = JSON.stringify({
      state: {
        user: { id: 'u-1', username: 'Budi', role: 'student' },
        tokens: {
          accessToken: 'jwt-secret-token',
          refreshToken: 'refresh-secret-token',
          expiresIn: 900,
        },
        isAuthenticated: true,
        isGuest: false,
      },
      version: 2,
    });

    await authSecureStorage.setItem(storageKey, payload);

    const asyncRaw = await AsyncStorage.getItem(storageKey);
    expect(asyncRaw).toBeTruthy();
    const asyncParsed = JSON.parse(asyncRaw!);
    expect(asyncParsed.state.tokens).toBeNull();
    expect(asyncParsed.state.user.username).toBe('Budi');

    const secureRaw = await SecureStore.getItemAsync('sinyallab-auth-tokens');
    expect(secureRaw).toBeTruthy();
    expect(JSON.parse(secureRaw!).accessToken).toBe('jwt-secret-token');

    const hydratedRaw = await authSecureStorage.getItem(storageKey);
    const hydrated = JSON.parse(hydratedRaw!);
    expect(hydrated.state.tokens.accessToken).toBe('jwt-secret-token');
    expect(hydrated.state.tokens.refreshToken).toBe('refresh-secret-token');
  });

  it('migrates legacy tokens from AsyncStorage into SecureStore on read', async () => {
    await AsyncStorage.setItem(
      storageKey,
      JSON.stringify({
        state: {
          user: { id: 'u-2', username: 'Ani', role: 'student' },
          tokens: {
            accessToken: 'legacy-jwt',
            refreshToken: 'legacy-refresh',
            expiresIn: 900,
          },
          isAuthenticated: true,
          isGuest: false,
        },
        version: 2,
      })
    );

    const hydratedRaw = await authSecureStorage.getItem(storageKey);
    const hydrated = JSON.parse(hydratedRaw!);
    expect(hydrated.state.tokens.accessToken).toBe('legacy-jwt');

    const migratedAsync = JSON.parse((await AsyncStorage.getItem(storageKey))!);
    expect(migratedAsync.state.tokens).toBeNull();

    const secureRaw = await SecureStore.getItemAsync('sinyallab-auth-tokens');
    expect(JSON.parse(secureRaw!).accessToken).toBe('legacy-jwt');
  });
});
