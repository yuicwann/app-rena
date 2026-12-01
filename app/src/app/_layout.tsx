import React from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerShown: false,
          animation: 'fade',
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="login" />
        <Stack.Screen name="onboarding" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen
          name="profil"
          options={{
            presentation: 'modal',
            animation: 'slide_from_bottom',
          }}
        />
        <Stack.Screen
          name="materi/tahap-1"
          options={{
            animation: 'none',
          }}
        />
        <Stack.Screen
          name="materi/tahap-2"
          options={{
            animation: 'none',
          }}
        />
        <Stack.Screen name="materi/tahap-3" options={{ animation: 'none' }} />
        <Stack.Screen name="materi/tahap-4" options={{ animation: 'none' }} />
        <Stack.Screen name="materi/tahap-5" options={{ animation: 'none' }} />
        <Stack.Screen name="materi/simulasi" options={{ animation: 'none' }} />
      </Stack>
    </SafeAreaProvider>
  );
}
