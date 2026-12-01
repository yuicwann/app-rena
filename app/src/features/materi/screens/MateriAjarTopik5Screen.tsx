import React, { useRef, useState } from 'react';
import {
  GestureResponderEvent,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Text } from '@/shared/ui/Text';
import { tokens } from '@/shared/theme/tokens';
import { clamp } from '@/shared/lib/clamp';
import { useReducedMotion } from '@/shared/hooks/useReducedMotion';
import { useAuthStore } from '@/store/authStore';
import { useProgressStore } from '@/store/progressStore';
import { MateriLessonShell } from '../components/MateriLessonShell';
import { lessonStyles } from '../components/lessonStyles';
import { LimiterComparisonSection } from '../components/tahap3/LimiterComparisonSection';
import { LimiterConceptSection } from '../components/tahap3/LimiterConceptSection';
import { LimiterWaves } from '../components/tahap3/LimiterWaves';
import { LimiterMode, limiterVerdict } from '../components/tahap3/limiterSignal';

const MIN_THRESHOLD = 25;
const MAX_THRESHOLD = 95;
const THRESHOLD_STEP = 5;

export function MateriAjarTopik5Screen() {
  const router = useRouter();
  const [mode, setMode] = useState<LimiterMode>('fm');
  const [enabled, setEnabled] = useState(true);
  const [threshold, setThreshold] = useState(62);
  const [trackWidth, setTrackWidth] = useState(0);
  const [paused, setPaused] = useState(false);
  const reducedMotion = useReducedMotion();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const submitting = useRef(false);

  const isGuest = useAuthStore((state) => state.isGuest);
  const completeStep = useProgressStore((state) => state.completeStep);
  const isCompleted = useProgressStore((state) => state.completedSteps.includes('m1-s5'));

  const changeThreshold = (event: GestureResponderEvent) => {
    if (trackWidth > 0) {
      const next = Math.round(MIN_THRESHOLD + (event.nativeEvent.locationX / trackWidth) * 70);
      setThreshold(clamp(next, MIN_THRESHOLD, MAX_THRESHOLD));
    }
  };

  const stepThreshold = (delta: number) => {
    setThreshold((value) => clamp(value + delta, MIN_THRESHOLD, MAX_THRESHOLD));
  };

  const finish = async () => {
    if (submitting.current) return;
    if (isGuest) {
      setError('Masuk dengan akun kelas untuk menyimpan progres belajar.');
      return;
    }
    if (isCompleted) {
      router.dismissTo('/materi/simulasi');
      return;
    }
    submitting.current = true;
    setIsSubmitting(true);
    setError('');
    try {
      const result = await completeStep('m1-s5', undefined, 'modul-1');
      if (result.success) router.dismissTo('/materi/simulasi');
      else setError(result.error || 'Progres belum tersimpan. Silakan coba lagi.');
    } catch {
      setError('Progres belum tersimpan. Silakan coba lagi.');
    } finally {
      submitting.current = false;
      setIsSubmitting(false);
    }
  };

  const verdictStyle =
    enabled && mode === 'fm'
      ? styles.verdictSuccess
      : !enabled && mode === 'am'
      ? styles.verdictInfo
      : styles.verdictWarning;

  return (
    <MateriLessonShell
      step={5}
      breadcrumb="Modul 1 / Materi 5"
      contentStyle={styles.scrollContent}
      prevLabel="Materi 4"
      prevAccessibilityLabel="Kembali ke Materi 4"
      onPrev={() => router.dismissTo('/materi/tahap-4')}
      nextLabel="Lanjut ke Simulasi"
      submittingLabel="Menyimpan..."
      nextAccessibilityLabel="Lanjut ke Simulasi"
      onNext={finish}
      nextIconName="checkmark"
      isSubmitting={isSubmitting}
      footerError={error}
    >
        <View style={lessonStyles.introduction}>
          <Text style={lessonStyles.topicHeading}>Fungsi Komponen Limiter</Text>
          <Text style={lessonStyles.explanation}>
            Limiter meratakan puncak amplitudo gelombang sebelum masuk ke diskriminator agar sinyal FM bersih dari lonjakan derau.
          </Text>
        </View>

        <LimiterConceptSection />

        <View style={styles.simSection}>
          <Text style={lessonStyles.sectionTitle}>2. Simulasi Pemangkasan Amplitudo</Text>
          <Text style={lessonStyles.explanation}>
            Bandingkan kerja limiter pada sinyal FM dan AM. Nyalakan atau matikan limiter, lalu geser ambang potong untuk melihat dampaknya.
          </Text>

          <View style={lessonStyles.simulator}>
            <View style={lessonStyles.modeRow}>
              <Text style={lessonStyles.controlLabel}>Pita siaran</Text>
              <View style={lessonStyles.modeToggle}>
                <Pressable
                  onPress={() => setMode('fm')}
                  style={({ pressed }) => [
                    lessonStyles.modeChip,
                    mode === 'fm' && styles.modeChipActive,
                    pressed && lessonStyles.buttonPressed,
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel="Pilih Mode FM"
                  accessibilityState={{ selected: mode === 'fm' }}
                >
                  <Text style={[lessonStyles.modeText, mode === 'fm' && lessonStyles.modeTextActive]}>
                    FM
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => setMode('am')}
                  style={({ pressed }) => [
                    lessonStyles.modeChip,
                    mode === 'am' && styles.modeChipActive,
                    pressed && lessonStyles.buttonPressed,
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel="Pilih Mode AM"
                  accessibilityState={{ selected: mode === 'am' }}
                >
                  <Text style={[lessonStyles.modeText, mode === 'am' && lessonStyles.modeTextActive]}>
                    AM
                  </Text>
                </Pressable>
              </View>
            </View>

            <View style={lessonStyles.monitor}>
              <View style={lessonStyles.monitorHeader}>
                <View style={lessonStyles.monitorTitle}>
                  <Text style={lessonStyles.monitorLabel}>
                    Masukan &amp; Keluaran ({mode.toUpperCase()})
                  </Text>
                </View>
                <Pressable
                  onPress={() => setPaused((value) => !value)}
                  style={({ pressed }) => [styles.playIconButton, pressed && lessonStyles.buttonPressed]}
                  accessibilityRole="button"
                  accessibilityLabel={paused ? 'Putar gelombang' : 'Jeda gelombang'}
                >
                  <Ionicons name={paused ? 'play' : 'pause'} size={20} color="#ffffff" accessible={false} />
                </Pressable>
              </View>
              <LimiterWaves
                mode={mode}
                enabled={enabled}
                threshold={threshold}
                paused={paused || reducedMotion}
              />
              <Text style={lessonStyles.monitorLegend}>
                Merah: sinyal masuk + derau. Hijau: keluaran limiter. Kuning: batas potong. Biru (AM): selubung asli.
              </Text>
            </View>

            <View style={styles.controls}>
              <View style={lessonStyles.modeRow}>
                <Text style={lessonStyles.controlLabel}>Status limiter</Text>
                <Pressable
                  onPress={() => setEnabled((value) => !value)}
                  style={({ pressed }) => [
                    styles.limiterButton,
                    enabled && styles.limiterEnabled,
                    pressed && lessonStyles.buttonPressed,
                  ]}
                  accessibilityRole="switch"
                  accessibilityLabel="Limiter"
                  accessibilityState={{ checked: enabled }}
                >
                  <Ionicons
                    name={enabled ? 'checkmark-circle' : 'ellipse-outline'}
                    size={20}
                    color={enabled ? '#ffffff' : tokens.colors.textSecondary}
                    accessible={false}
                  />
                  <Text style={[lessonStyles.modeText, enabled && lessonStyles.modeTextActive]}>
                    Limiter {enabled ? 'ON' : 'OFF'}
                  </Text>
                </Pressable>
              </View>

              <View style={styles.thresholdControl}>
                <View style={styles.thresholdHeader}>
                  <Text style={lessonStyles.controlLabel}>Ambang batas potong</Text>
                  <Text style={styles.thresholdValue}>{threshold}%</Text>
                </View>
                <View style={styles.stepperRow}>
                  <Pressable
                    onPress={() => stepThreshold(-THRESHOLD_STEP)}
                    disabled={threshold <= MIN_THRESHOLD}
                    style={({ pressed }) => [
                      styles.stepperButton,
                      threshold <= MIN_THRESHOLD && lessonStyles.buttonDisabled,
                      pressed && lessonStyles.buttonPressed,
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel="Turunkan ambang"
                    accessibilityState={{ disabled: threshold <= MIN_THRESHOLD }}
                  >
                    <Ionicons name="remove" size={20} color={tokens.colors.textSecondary} accessible={false} />
                  </Pressable>
                  <View
                    style={styles.thresholdTrackTouchArea}
                    onLayout={(event) => setTrackWidth(event.nativeEvent.layout.width)}
                    onStartShouldSetResponder={() => true}
                    onResponderGrant={changeThreshold}
                    onResponderMove={changeThreshold}
                    onResponderTerminationRequest={() => false}
                    accessible
                    accessibilityRole="adjustable"
                    accessibilityLabel="Ambang batas potong"
                    accessibilityValue={{
                      min: MIN_THRESHOLD,
                      max: MAX_THRESHOLD,
                      now: threshold,
                      text: `${threshold} persen`,
                    }}
                    accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
                    onAccessibilityAction={(event) => {
                      if (event.nativeEvent.actionName === 'increment') stepThreshold(1);
                      if (event.nativeEvent.actionName === 'decrement') stepThreshold(-1);
                    }}
                  >
                    <View pointerEvents="none" style={lessonStyles.sliderTrack}>
                      <View
                        style={[
                          lessonStyles.sliderFill,
                          { width: `${((threshold - MIN_THRESHOLD) / 70) * 100}%` },
                        ]}
                      />
                      <View
                        style={[
                          lessonStyles.sliderThumb,
                          { left: `${((threshold - MIN_THRESHOLD) / 70) * 100}%` },
                        ]}
                      />
                    </View>
                  </View>
                  <Pressable
                    onPress={() => stepThreshold(THRESHOLD_STEP)}
                    disabled={threshold >= MAX_THRESHOLD}
                    style={({ pressed }) => [
                      styles.stepperButton,
                      threshold >= MAX_THRESHOLD && lessonStyles.buttonDisabled,
                      pressed && lessonStyles.buttonPressed,
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel="Naikkan ambang"
                    accessibilityState={{ disabled: threshold >= MAX_THRESHOLD }}
                  >
                    <Ionicons name="add" size={20} color={tokens.colors.textSecondary} accessible={false} />
                  </Pressable>
                </View>
                <View style={styles.thresholdHeader}>
                  <Text style={lessonStyles.legend}>{MIN_THRESHOLD}%</Text>
                  <Text style={lessonStyles.legend}>{MAX_THRESHOLD}%</Text>
                </View>
              </View>
            </View>

            <View style={[styles.verdict, verdictStyle]} accessibilityLiveRegion="polite">
              <Ionicons
                name={enabled && mode === 'fm' ? 'checkmark-circle-outline' : 'information-circle-outline'}
                size={22}
                color={enabled && mode === 'fm' ? '#246303' : tokens.colors.textSecondary}
                accessible={false}
              />
              <Text style={[styles.verdictText, enabled && mode === 'fm' && styles.verdictTextSuccess]}>
                {limiterVerdict(mode, enabled, threshold)}
              </Text>
            </View>
          </View>
        </View>

        <LimiterComparisonSection />
    </MateriLessonShell>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    gap: 24,
  },
  simSection: {
    borderTopWidth: 1,
    borderTopColor: '#e5e5e5',
    paddingTop: 20,
    gap: 12,
  },
  modeChipActive: {
    backgroundColor: '#2b6c00',
  },
  playIconButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#1b3240',
    borderWidth: 1,
    borderColor: '#2c4a5c',
    alignItems: 'center',
    justifyContent: 'center',
  },
  controls: {
    gap: 18,
  },
  limiterButton: {
    minHeight: 44,
    paddingHorizontal: 14,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#777777',
    backgroundColor: '#ffffff',
  },
  limiterEnabled: {
    backgroundColor: '#2b6c00',
    borderColor: '#2b6c00',
  },
  thresholdControl: {
    gap: 8,
  },
  thresholdHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  thresholdValue: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '800',
    color: tokens.colors.text,
    fontVariant: ['tabular-nums'],
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  stepperButton: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#777777',
  },
  thresholdTrackTouchArea: {
    ...lessonStyles.sliderTouchArea,
    flex: 1,
  },
  verdict: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 14,
    borderRadius: 12,
    gap: 10,
  },
  verdictSuccess: {
    backgroundColor: '#eefce6',
  },
  verdictInfo: {
    backgroundColor: '#f5f3f3',
  },
  verdictWarning: {
    backgroundColor: '#fffbea',
  },
  verdictText: {
    flex: 1,
    fontSize: 13.5,
    lineHeight: 20,
    color: tokens.colors.textSecondary,
  },
  verdictTextSuccess: {
    color: '#246303',
    fontWeight: '600',
  },
});
