import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Redirect } from 'expo-router';
import { useAuthStore } from '@/store/authStore';
import { tokens } from '@/shared/theme/tokens';

export default function IndexRoute() {
  const hasHydrated = useAuthStore((s) => s.hasHydrated);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  // Tunggu pembacaan sesi login dari AsyncStorage & SecureStore selesai
  if (!hasHydrated) {
    return (
      <View style={styles.loadingWrap}>
        <ActivityIndicator size="large" color={tokens.colors.primary} />
      </View>
    );
  }

  // Jika belum pernah login (atau sudah logout), arahkan ke halaman login
  if (!isAuthenticated) {
    return <Redirect href="/login" />;
  }

  // Jika sudah login, langsung masuk ke halaman utama tanpa perlu login ulang
  return <Redirect href="/(tabs)/materi" />;
}

const styles = StyleSheet.create({
  loadingWrap: {
    flex: 1,
    backgroundColor: tokens.colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
