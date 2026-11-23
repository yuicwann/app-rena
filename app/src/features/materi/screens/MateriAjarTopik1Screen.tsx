import React, { useState, useEffect } from 'react';
import { View, ScrollView, Pressable, Platform } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { tokens } from '@/shared/theme/tokens';
import { Text } from '@/shared/ui/Text';
import { useProgressStore } from '@/store/progressStore';
import { useAuthStore } from '@/store/authStore';
import { DIAGRAM_NODES } from '../components/tahap1/tahap1Data';
import { BlockDiagramSvg } from '../components/tahap1/BlockDiagramSvg';
import { LiveOscilloscope } from '../components/tahap1/LiveOscilloscope';
import { BlockCaptionCard } from '../components/tahap1/BlockCaptionCard';
import { ArchitectureFeatureCard } from '../components/tahap1/ArchitectureFeatureCard';
import { lessonStyles as styles } from '../components/lessonStyles';
import { useLessonAnimationActive } from '../hooks/useLessonAnimationActive';

export function MateriAjarTopik1Screen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const animationActive = useLessonAnimationActive();
  const completedSteps = useProgressStore((s) => s.completedSteps);
  const completeStep = useProgressStore((s) => s.completeStep);
  const isAlreadyCompleted = completedSteps.includes('m1-s1');
  const isGuest = useAuthStore((s) => s.isGuest);
  const [mode, setMode] = useState<'fm' | 'am'>('fm');
  const [activeStageIndex, setActiveStageIndex] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);
  const bottomBarPadding = Math.max(insets.bottom, Platform.OS === 'android' ? 16 : 8) + 12;

  useEffect(() => {
    if (!isAutoPlaying || !animationActive) return;
    const timer = setInterval(() => {
      setActiveStageIndex((prev) => (prev + 1) % DIAGRAM_NODES.length);
    }, 3500);
    return () => clearInterval(timer);
  }, [isAutoPlaying, animationActive]);

  const handleCompleteAndFinish = () => {
    if (isGuest) {
      router.back();
      return;
    }
    if (isAlreadyCompleted) {
      router.push('/materi/tahap-2');
      return;
    }
    // Progress is updated locally before the API request, so navigation is immediate.
    void completeStep('m1-s1', undefined, 'modul-1').catch(() => undefined);
    router.push('/materi/tahap-2');
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.topAppBar}>
        <View style={styles.topRow}>
          <Pressable onPress={() => router.dismissTo('/(tabs)/materi')} style={({ pressed }) => [styles.backButton, pressed && styles.buttonPressed]} accessibilityRole="button" accessibilityLabel="Keluar ke Daftar Modul">
            <Ionicons name="arrow-back" size={20} color={tokens.colors.text} />
          </Pressable>
          <View style={styles.headerTitleCol}>
            <Text style={styles.breadcrumb}>Modul 1 / Materi 1</Text>
            <Text style={styles.mainTitle}>Teori Penerima Radio</Text>
          </View>
        </View>
        <View style={styles.segmentedBar}>
          <View style={[styles.segment, styles.segmentActive]} />
          <View style={styles.segment} />
          <View style={styles.segment} />
          <View style={styles.segment} />
        </View>
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={styles.introduction}>
          <Text style={styles.topicHeading}>{mode === 'fm' ? 'Perjalanan Sinyal FM' : 'Perjalanan Sinyal AM'}</Text>
          <Text style={styles.explanation}>{mode === 'fm' ? 'Penerima superheterodyne 88-108 MHz' : 'Mode pembanding AM'}</Text>
        </View>

        <View style={styles.simulator}>
          <View style={styles.modeRow}>
            <Text style={styles.controlLabel}>Jenis modulasi</Text>
            <View style={styles.modeToggle}>
              <Pressable onPress={() => setMode('fm')} style={({ pressed }) => [styles.modeChip, mode === 'fm' && styles.modeChipActive, pressed && styles.buttonPressed]} accessibilityRole="button" accessibilityLabel="Pilih Mode FM" accessibilityState={{ selected: mode === 'fm' }}>
                <Text style={[styles.modeText, mode === 'fm' && styles.modeTextActive]}>FM</Text>
              </Pressable>
              <Pressable onPress={() => setMode('am')} style={({ pressed }) => [styles.modeChip, mode === 'am' && styles.modeChipActive, pressed && styles.buttonPressed]} accessibilityRole="button" accessibilityLabel="Pilih Mode AM" accessibilityState={{ selected: mode === 'am' }}>
                <Text style={[styles.modeText, mode === 'am' && styles.modeTextActive]}>AM</Text>
              </Pressable>
            </View>
          </View>

          <Text style={styles.legend}>Ketuk blok untuk melihat sinyal dan fungsi setiap bagian.</Text>
          <BlockDiagramSvg activeIndex={activeStageIndex} onSelectNode={setActiveStageIndex} />

          <View style={styles.monitor}>
            <View style={styles.monitorHeader}>
              <View style={styles.monitorTitle}>
                <Text style={styles.monitorLabel}>Sinyal pada blok terpilih</Text>
              </View>
              <Pressable onPress={() => setIsAutoPlaying((value) => !value)} style={({ pressed }) => [styles.playButton, pressed && styles.buttonPressed]} accessibilityRole="button" accessibilityLabel={isAutoPlaying ? 'Jeda alur sinyal' : 'Putar alur sinyal'}>
                <Ionicons name={isAutoPlaying ? 'pause' : 'play'} size={18} color="#ffffff" accessible={false} />
                <Text style={styles.playButtonText}>{isAutoPlaying ? 'Jeda' : 'Putar'}</Text>
              </Pressable>
            </View>
            <LiveOscilloscope activeIndex={activeStageIndex} mode={mode} isPaused={!isAutoPlaying || !animationActive} />
          </View>
          <BlockCaptionCard activeIndex={activeStageIndex} />
          <Text style={styles.explanation}>
            {mode === 'fm'
              ? 'Pada FM, limiter membatasi variasi amplitudo sebelum sinyal diproses oleh diskriminator.'
              : 'Pada AM, sinyal diproses tanpa limiter agar variasi amplitudo yang membawa audio tetap dapat dideteksi.'}
          </Text>
        </View>

        <ArchitectureFeatureCard />
      </ScrollView>

      <View style={[styles.bottomControlBar, { paddingBottom: bottomBarPadding }]}>
        <View style={styles.bottomControlContent}>
          <Pressable onPress={() => router.dismissTo('/(tabs)/materi')} style={({ pressed }) => [styles.prevButton, pressed && styles.buttonPressed]} accessibilityRole="button" accessibilityLabel="Kembali ke daftar modul">
            <Ionicons name="arrow-back" size={24} color={tokens.colors.textSecondary} accessible={false} />
            <Text style={styles.prevButtonText}>Kembali</Text>
          </Pressable>
          <Pressable onPress={handleCompleteAndFinish} style={({ pressed }) => [styles.nextStepButton, pressed && styles.buttonPressed]} accessibilityRole="button" accessibilityLabel="Lanjut ke Materi 2">
            <Text style={styles.nextStepButtonText}>Lanjut Materi 2</Text>
            <Ionicons name="arrow-forward" size={24} color="#ffffff" accessible={false} />
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}
