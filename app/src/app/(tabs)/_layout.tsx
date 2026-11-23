import React from 'react';
import { Tabs, Redirect } from 'expo-router';
import { useAuthStore } from '@/store/authStore';
import { t } from '@/i18n';

export default function TabsLayout() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  // Auth Guard: Sembarang user yang belum memiliki sesi sah ditolak dan diarahkan ke login depan
  if (!isAuthenticated) {
    return <Redirect href="/login" />;
  }

  return (
    <Tabs
      tabBar={() => null}
      screenOptions={{
        headerShown: false,
        tabBarStyle: { display: 'none' },
      }}
    >
      <Tabs.Screen name="materi" options={{ title: 'Materi' }} />
      <Tabs.Screen name="simulasi" options={{ title: t('tabs.simulasi') }} />
      <Tabs.Screen name="troubleshoot" options={{ title: 'Troubleshooting' }} />
      <Tabs.Screen name="evaluasi" options={{ title: t('tabs.evaluasi') }} />
    </Tabs>
  );
}
