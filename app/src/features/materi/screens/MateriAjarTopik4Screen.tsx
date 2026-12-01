import React, { useRef, useState } from 'react';
import {
  Alert,
  GestureResponderEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAuthStore } from '@/store/authStore';
import { useProgressStore } from '@/store/progressStore';
import { useReducedMotion } from '@/shared/hooks/useReducedMotion';
import { tokens } from '@/shared/theme/tokens';
import { Text } from '@/shared/ui/Text';
import { MateriLessonShell } from '../components/MateriLessonShell';
import { lessonStyles } from '../components/lessonStyles';
import { IfConceptStepsSection } from '../components/tahap2/IfConceptStepsSection';
import { MixerLpfMonitor } from '../components/tahap2/MixerLpfMonitor';
import { StandardFrequencyTableSection } from '../components/tahap2/StandardFrequencyTableSection';
import { WorkedExamplesSection } from '../components/tahap2/WorkedExamplesSection';
import {
  IF_BAND_CONFIG,
  IfBand,
  calculateIfConversion,
  formatBandValue,
} from '../components/tahap2/tahap2Data';

export function MateriAjarTopik4Screen() {
  const router = useRouter();
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [labOffsetY, setLabOffsetY] = useState(0);

  const [band, setBand] = useState<IfBand>('am');
  const [fs, setFs] = useState<number>(IF_BAND_CONFIG.am.defaultFs);
  const [trackWidth, setTrackWidth] = useState(1);
  const [paused, setPaused] = useState(false);
  const reducedMotion = useReducedMotion();

  const completedSteps = useProgressStore((state) => state.completedSteps);
  const completeStep = useProgressStore((state) => state.completeStep);
  const isGuest = useAuthStore((state) => state.isGuest);
  const isAlreadyCompleted = completedSteps.includes('m1-s4');

  const config = IF_BAND_CONFIG[band];
  const result = calculateIfConversion(band, fs);

  const changeBand = (nextBand: IfBand) => {
    setBand(nextBand);
    setFs(IF_BAND_CONFIG[nextBand].defaultFs);
  };

  const updateFromPosition = (position: number) => {
    const nextRatio = Math.max(0, Math.min(1, position / Math.max(trackWidth, 1)));
    const rawValue = config.min + nextRatio * (config.max - config.min);
    setFs(calculateIfConversion(band, rawValue).fs);
  };

  const handleTrackPress = (event: GestureResponderEvent) => {
    updateFromPosition(event.nativeEvent.locationX);
  };

  const stepFs = (direction: -1 | 1) => {
    setFs(calculateIfConversion(band, result.fs + direction * config.step).fs);
  };

  const loadExample = (targetBand: IfBand, targetFs: number) => {
    setBand(targetBand);
    setFs(calculateIfConversion(targetBand, targetFs).fs);
    scrollRef.current?.scrollTo({ y: Math.max(0, labOffsetY - 12), animated: false });
  };

  const continueToTopic5 = () => {
    if (isGuest) {
      Alert.alert('Masuk akun kelas', 'Masuk untuk menyimpan progres belajar.');
      return;
    }
    if (!isAlreadyCompleted) {
      // The store saves locally before syncing; changing topics need not wait for the network.
      void completeStep('m1-s4', undefined, 'modul-1').catch(() => {
        Alert.alert('Progres belum tersimpan', 'Buka ulang Materi 4 untuk mencoba lagi.');
      });
    }
    router.push('/materi/tahap-5');
  };

  return (
    <MateriLessonShell
      step={4}
      breadcrumb="Modul 1 / Materi 4"
      scrollRef={scrollRef}
      contentStyle={styles.scrollContent}
      keyboardShouldPersistTaps="handled"
      prevLabel="Materi 3"
      prevAccessibilityLabel="Kembali ke Materi 3"
      onPrev={() => router.dismissTo('/materi/tahap-3')}
      nextLabel="Lanjut Materi 5"
      nextAccessibilityLabel="Lanjut ke Materi 5"
      onNext={continueToTopic5}
    >
        <View style={lessonStyles.introduction}>
          <Text style={lessonStyles.topicHeading}>IF &amp; Standar Frekuensi</Text>
          <Text style={lessonStyles.explanation}>
            Radio superheterodyne mengubah setiap frekuensi stasiun menjadi satu frekuensi menengah (IF) yang tetap agar sinyal lebih mudah diperkuat dan disaring.
          </Text>
        </View>

        <IfConceptStepsSection />

        <View
          style={styles.labSection}
          onLayout={(event) => setLabOffsetY(event.nativeEvent.layout.y)}
        >
          <Text style={lessonStyles.sectionTitle}>2. Simulasi Mixer dan LPF</Text>
          <Text style={lessonStyles.explanation}>
            Coba pindah stasiun di pita AM atau FM. Perhatikan nilai fo + fs yang dibuang LPF, sementara nilai IF tidak pernah berubah.
          </Text>

          <View style={lessonStyles.simulator}>
            <View style={lessonStyles.modeRow}>
              <Text style={lessonStyles.controlLabel}>Pita siaran</Text>
              <View style={lessonStyles.modeToggle}>
                <Pressable
                  onPress={() => changeBand('am')}
                  style={({ pressed }) => [
                    lessonStyles.modeChip,
                    band === 'am' && styles.modeChipActive,
                    pressed && lessonStyles.buttonPressed,
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel="Pilih Mode AM"
                  accessibilityState={{ selected: band === 'am' }}
                >
                  <Text style={[lessonStyles.modeText, band === 'am' && lessonStyles.modeTextActive]}>
                    AM
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => changeBand('fm')}
                  style={({ pressed }) => [
                    lessonStyles.modeChip,
                    band === 'fm' && styles.modeChipActive,
                    pressed && lessonStyles.buttonPressed,
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel="Pilih Mode FM"
                  accessibilityState={{ selected: band === 'fm' }}
                >
                  <Text style={[lessonStyles.modeText, band === 'fm' && lessonStyles.modeTextActive]}>
                    FM
                  </Text>
                </Pressable>
              </View>
            </View>

            <View style={styles.presetRow}>
              {config.presets.map((preset) => {
                const label = formatBandValue(preset, band);
                const selected = result.fs === preset;
                return (
                  <Pressable
                    key={preset}
                    onPress={() => setFs(preset)}
                    style={({ pressed }) => [
                      styles.presetChip,
                      selected && styles.presetChipActive,
                      pressed && lessonStyles.buttonPressed,
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel={`Pilih stasiun ${label}`}
                    accessibilityState={{ selected }}
                  >
                    <Text style={[styles.presetText, selected && styles.presetTextActive]}>
                      {label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={lessonStyles.monitor}>
              <View style={lessonStyles.monitorHeader}>
                <View style={lessonStyles.monitorTitle}>
                  <Text style={lessonStyles.monitorLabel}>Mixer &amp; LPF ({config.label})</Text>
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
              <MixerLpfMonitor result={result} paused={paused || reducedMotion} />
            </View>

            <View style={styles.tunerBox}>
              <View style={styles.tunerHeader}>
                <Text style={lessonStyles.controlLabel}>Frekuensi stasiun (fs)</Text>
                <Text style={styles.tunerValue}>{result.fsText}</Text>
              </View>
              <View style={styles.stepperRow}>
                <Pressable
                  onPress={() => stepFs(-1)}
                  disabled={result.fs <= config.min}
                  style={({ pressed }) => [
                    styles.stepperButton,
                    result.fs <= config.min && lessonStyles.buttonDisabled,
                    pressed && lessonStyles.buttonPressed,
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel="Turunkan frekuensi"
                  accessibilityState={{ disabled: result.fs <= config.min }}
                >
                  <Ionicons name="remove" size={20} color={tokens.colors.textSecondary} accessible={false} />
                </Pressable>
                <View
                  style={styles.frequencyTrackTouchArea}
                  onLayout={(event) => setTrackWidth(event.nativeEvent.layout.width)}
                  onStartShouldSetResponder={() => true}
                  onResponderGrant={handleTrackPress}
                  onResponderMove={handleTrackPress}
                  accessible
                  accessibilityRole="adjustable"
                  accessibilityLabel="Frekuensi stasiun"
                  accessibilityValue={{
                    min: config.min,
                    max: config.max,
                    now: result.fs,
                    text: result.fsText,
                  }}
                  accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
                  onAccessibilityAction={(event) => {
                    if (event.nativeEvent.actionName === 'increment') stepFs(1);
                    if (event.nativeEvent.actionName === 'decrement') stepFs(-1);
                  }}
                >
                  <View pointerEvents="none" style={lessonStyles.sliderTrack}>
                    <View style={[lessonStyles.sliderFill, { width: `${result.ratio * 100}%` }]} />
                    <View style={[lessonStyles.sliderThumb, { left: `${result.ratio * 100}%` }]} />
                  </View>
                </View>
                <Pressable
                  onPress={() => stepFs(1)}
                  disabled={result.fs >= config.max}
                  style={({ pressed }) => [
                    styles.stepperButton,
                    result.fs >= config.max && lessonStyles.buttonDisabled,
                    pressed && lessonStyles.buttonPressed,
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel="Naikkan frekuensi"
                  accessibilityState={{ disabled: result.fs >= config.max }}
                >
                  <Ionicons name="add" size={20} color={tokens.colors.textSecondary} accessible={false} />
                </Pressable>
              </View>
              <View style={styles.scaleRow}>
                <Text style={lessonStyles.legend}>{formatBandValue(config.min, band)}</Text>
                <Text style={lessonStyles.legend}>{formatBandValue(config.max, band)}</Text>
              </View>
            </View>

            <View style={styles.readoutGrid}>
              <View style={styles.readoutCell}>
                <Text style={styles.readoutLabel}>Siaran (fs)</Text>
                <Text style={styles.readoutValue}>{result.fsText}</Text>
              </View>
              <View style={styles.readoutCell}>
                <Text style={styles.readoutLabel}>Osilator Lokal (fo)</Text>
                <Text style={styles.readoutValue}>{result.foText}</Text>
              </View>
              <View style={[styles.readoutCell, styles.ifReadoutCell]}>
                <Text style={styles.ifReadoutLabel}>IF Tetap (fo - fs)</Text>
                <Text style={styles.ifReadoutValue}>{result.ifText}</Text>
              </View>
            </View>

            <View style={styles.formulaResult}>
              <Text style={styles.formulaText}>
                IF = {result.foText} - {result.fsText} = {result.ifText}
              </Text>
              <Text style={styles.rejectedText}>
                Komponen {result.sumText} (fo + fs) dibuang oleh LPF
              </Text>
            </View>
          </View>
        </View>

        <WorkedExamplesSection
          activeBand={band}
          activeFs={result.fs}
          onLoadExample={loadExample}
        />

        <StandardFrequencyTableSection />
    </MateriLessonShell>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    gap: 24,
  },
  labSection: {
    borderTopWidth: 1,
    borderTopColor: '#e5e5e5',
    paddingTop: 20,
    gap: 12,
  },
  modeChipActive: {
    backgroundColor: '#2b6c00',
  },
  presetRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  presetChip: {
    minHeight: 44,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#f5f3f3',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  presetChipActive: {
    backgroundColor: '#2b6c00',
    borderColor: '#2b6c00',
  },
  presetText: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '700',
    color: tokens.colors.text,
  },
  presetTextActive: {
    color: '#ffffff',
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
  tunerBox: {
    gap: 8,
  },
  tunerHeader: {
    ...lessonStyles.modeRow,
    alignItems: 'baseline',
  },
  tunerValue: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '800',
    color: tokens.colors.text,
    fontVariant: ['tabular-nums'],
  },
  frequencyTrackTouchArea: {
    ...lessonStyles.sliderTouchArea,
    flex: 1,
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
  scaleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  readoutGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  readoutCell: {
    flexGrow: 1,
    flexBasis: '30%',
    minWidth: 92,
    backgroundColor: '#f5f3f3',
    borderRadius: 12,
    padding: 10,
    alignItems: 'center',
    gap: 3,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  ifReadoutCell: {
    backgroundColor: '#eefce6',
    borderColor: '#cdebb9',
  },
  readoutLabel: {
    fontSize: 11,
    lineHeight: 15,
    fontWeight: '700',
    color: '#526049',
    textAlign: 'center',
  },
  readoutValue: {
    fontSize: 13.5,
    lineHeight: 18,
    fontWeight: '900',
    color: tokens.colors.text,
    fontVariant: ['tabular-nums'],
  },
  ifReadoutLabel: {
    fontSize: 11,
    lineHeight: 15,
    fontWeight: '700',
    color: '#246303',
    textAlign: 'center',
  },
  ifReadoutValue: {
    fontSize: 13.5,
    lineHeight: 18,
    fontWeight: '900',
    color: '#246303',
    fontVariant: ['tabular-nums'],
  },
  formulaResult: {
    padding: 14,
    borderRadius: 12,
    backgroundColor: '#eefce6',
    gap: 4,
  },
  formulaText: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '800',
    color: '#246303',
    fontVariant: ['tabular-nums'],
  },
  rejectedText: {
    fontSize: 12.5,
    lineHeight: 18,
    fontWeight: '700',
    color: '#526049',
    fontVariant: ['tabular-nums'],
  },
});
