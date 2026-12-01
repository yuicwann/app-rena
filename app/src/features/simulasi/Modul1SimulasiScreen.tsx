import React, { useCallback, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { tokens } from '@/shared/theme/tokens';
import { Text } from '@/shared/ui/Text';
import { useAuthStore } from '@/store/authStore';
import { useProgressStore } from '@/store/progressStore';
import { SimulasiTabBar, SimulationTab } from './components/SimulasiTabBar';
import { RadioReceptionSim } from './components/RadioReceptionSim';
import { OscilloscopeSim } from './components/OscilloscopeSim';

export function Modul1SimulasiScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const auth = useAuthStore();
  const progress = useProgressStore();
  const [activeTab, setActiveTab] = useState<SimulationTab>('reception');
  const [isFocused, setIsFocused] = useState<boolean>(true);
  const [error, setError] = useState('');

  const signedIn = !auth.isGuest && !!auth.tokens?.accessToken;
  const owned =
    signedIn &&
    !!auth.user?.id &&
    (progress.userId === auth.user.id || progress.userId === null);
  const simulated = owned && progress.simulasi.runs.length > 0;
  const bottomPadding = Math.max(insets.bottom, Platform.OS === 'android' ? 16 : 8) + 12;

  useFocusEffect(
    useCallback(() => {
      setIsFocused(true);
      return () => {
        setIsFocused(false);
      };
    }, [])
  );

  const handleFinishSimulation = () => {
    if (auth.isGuest) {
      setError('Masuk dengan akun kelas untuk menyimpan progres belajar.');
      return;
    }
    setError('');
    progress.recordSimulasiRun(
      activeTab === 'reception' ? 'AM' : 'FM',
      new Date().toISOString()
    );
    router.dismissTo('/(tabs)/troubleshoot');
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.topAppBar}>
        <View style={styles.topRow}>
          <Pressable
            onPress={() => router.dismissTo('/(tabs)/materi')}
            style={({ pressed }) => [styles.backButton, pressed && styles.buttonPressed]}
            accessibilityRole="button"
            accessibilityLabel="Keluar ke Daftar Modul"
          >
            <Ionicons name="arrow-back" size={20} color={tokens.colors.text} />
          </Pressable>
          <View style={styles.headerTitleCol}>
            <Text style={styles.breadcrumb}>Modul 1 / Tahap 2</Text>
            <Text style={styles.mainTitle}>Simulasi Alur Sinyal Radio</Text>
          </View>
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerBanner}>
          <Text variant="titleMedium" style={styles.bannerTitle}>
            Simulasi Interaktif Penerima Radio
          </Text>
          <Text variant="bodySmall" color="#526049">
            {activeTab === 'reception'
              ? 'Standar AM & Fisika Penalaan Antena'
              : 'Analisis Sinyal Superheterodyne & Osiloskop CRT'}
          </Text>
        </View>

        <SimulasiTabBar activeTab={activeTab} onTabChange={setActiveTab} />

        {activeTab === 'reception' && <RadioReceptionSim isFocused={isFocused} />}

        {activeTab === 'oscilloscope' && <OscilloscopeSim isFocused={isFocused} />}
      </ScrollView>

      <View style={[styles.bottomControlBar, { paddingBottom: bottomPadding }]}>
        {!!error && (
          <View style={styles.footerError} accessibilityLiveRegion="polite">
            <Text color={tokens.colors.error} style={styles.errorText}>
              {error}
            </Text>
          </View>
        )}
        <View style={styles.bottomControlContent}>
          <Pressable
            onPress={() => router.dismissTo('/materi/tahap-5')}
            style={({ pressed }) => [styles.prevButton, pressed && styles.buttonPressed]}
            accessibilityRole="button"
            accessibilityLabel="Kembali ke Materi 5"
          >
            <Ionicons name="arrow-back" size={24} color={tokens.colors.textSecondary} />
            <Text style={styles.prevButtonText}>Materi 5</Text>
          </Pressable>

          <Pressable
            onPress={handleFinishSimulation}
            style={({ pressed }) => [styles.nextStepButton, pressed && styles.buttonPressed]}
            accessibilityRole="button"
            accessibilityLabel="Selesai Simulasi dan Lanjut ke Troubleshooting"
          >
            <Ionicons name="checkmark" size={22} color="#ffffff" />
            <Text style={styles.nextStepButtonText}>
              {simulated ? 'Lanjut ke Troubleshooting' : 'Selesai & Lanjut'}
            </Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#fbf9f9',
  },
  topAppBar: {
    backgroundColor: '#ffffff',
    borderBottomWidth: 1.5,
    borderBottomColor: '#e2e8f0',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 12,
    gap: 10,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#f5f3f3',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    borderBottomWidth: 3,
    borderBottomColor: '#cbd5e1',
  },
  headerTitleCol: {
    flex: 1,
  },
  breadcrumb: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '700',
    color: '#526049',
  },
  mainTitle: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '900',
    color: tokens.colors.text,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
    paddingHorizontal: tokens.spacing.lg,
    paddingTop: tokens.spacing.md,
    paddingBottom: 32,
    gap: tokens.spacing.md,
  },
  headerBanner: {
    gap: 2,
  },
  bannerTitle: {
    fontWeight: '800',
    color: tokens.colors.text,
  },
  bottomControlBar: {
    backgroundColor: '#ffffff',
    borderTopWidth: 1.5,
    borderTopColor: '#e2e8f0',
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  footerError: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    paddingBottom: 12,
  },
  errorText: {
    fontSize: 14,
    lineHeight: 20,
  },
  bottomControlContent: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    gap: 10,
  },
  prevButton: {
    minWidth: 96,
    minHeight: 52,
    paddingVertical: 12,
    paddingHorizontal: 12,
    marginRight: 'auto',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    borderRadius: 16,
    backgroundColor: '#ffffff',
    borderWidth: 2,
    borderColor: '#e2e8f0',
    borderBottomWidth: 4,
    borderBottomColor: '#cbd5e1',
  },
  prevButtonText: {
    fontSize: 12,
    fontWeight: '900',
    color: tokens.colors.textSecondary,
  },
  nextStepButton: {
    flex: 1,
    minHeight: 52,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 14,
    borderRadius: 16,
    backgroundColor: '#58cc02',
    borderBottomWidth: 4,
    borderBottomColor: '#46a302',
  },
  nextStepButtonText: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '800',
    color: '#ffffff',
    flexShrink: 1,
    textAlign: 'center',
  },
  buttonPressed: {
    transform: [{ translateY: 1 }],
    opacity: 0.92,
  },
});
