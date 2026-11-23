import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  GestureResponderEvent,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Line, Path, Text as SvgText } from 'react-native-svg';
import { useRouter } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuthStore } from '@/store/authStore';
import { useProgressStore } from '@/store/progressStore';
import { tokens } from '@/shared/theme/tokens';
import { Text } from '@/shared/ui/Text';
import { lessonStyles } from '../components/lessonStyles';
import { useLessonAnimationActive } from '../hooks/useLessonAnimationActive';

type Band = 'am' | 'fm';

const BAND_CONFIG = {
  am: { unit: 'kHz', ifFrequency: 455, min: 600, max: 1500, step: 100, defaultRf: 1000 },
  fm: { unit: 'MHz', ifFrequency: 10.7, min: 88, max: 108, step: 1, defaultRf: 98 },
} as const;

const WAVE_WIDTH = 340;
const WAVE_HEIGHT = 250;

function formatFrequency(value: number, band: Band) {
  return `${band === 'fm' ? value.toFixed(1) : Math.round(value)} ${BAND_CONFIG[band].unit}`;
}

function makePath(fn: (x: number) => number, points = 180) {
  return Array.from({ length: points + 1 }, (_, index) => {
    const x = index / points;
    return `${index === 0 ? 'M' : 'L'}${(x * WAVE_WIDTH).toFixed(1)} ${fn(x).toFixed(1)}`;
  }).join('');
}

const MixerWaves = React.memo(function MixerWaves({ band, rf, paused }: { band: Band; rf: number; paused: boolean }) {
  const animationActive = useLessonAnimationActive();
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    if (!animationActive || paused) return;
    const timer = setInterval(() => setPhase((value) => value + 1), 120);
    return () => clearInterval(timer);
  }, [animationActive, paused]);

  const config = BAND_CONFIG[band];
  const lo = rf + config.ifFrequency;
  const rfCycles = band === 'am' ? rf / 100 : rf / 4;
  const loCycles = band === 'am' ? lo / 100 : lo / 4;
  const ifCycles = band === 'am' ? config.ifFrequency / 100 : config.ifFrequency / 4;
  const paths = useMemo(() => {
    const shift = phase * 0.04;
    const rfPath = makePath((x) => 36 - 16 * Math.sin(Math.PI * 2 * rfCycles * (x - shift)));
    const loPath = makePath((x) => 86 - 16 * Math.sin(Math.PI * 2 * loCycles * (x - shift)));
    const mixPath = makePath(
      (x) =>
        140 -
        18 *
          Math.sin(Math.PI * 2 * rfCycles * (x - shift)) *
          Math.sin(Math.PI * 2 * loCycles * (x - shift)),
      260
    );
    const envelopePath = makePath(
      (x) => 140 - 9 * Math.cos(Math.PI * 2 * ifCycles * (x - shift))
    );
    const ifPath = makePath((x) => 212 - 16 * Math.cos(Math.PI * 2 * ifCycles * (x - shift)));
    return { rfPath, loPath, mixPath, envelopePath, ifPath };
  }, [ifCycles, loCycles, phase, rfCycles]);

  return (
    <View accessible accessibilityLabel={`Sinyal RF, osilator lokal, mixer, dan IF untuk ${band.toUpperCase()} pada ${formatFrequency(rf, band)}`}>
      <Svg viewBox={`0 0 ${WAVE_WIDTH} ${WAVE_HEIGHT}`} style={styles.waveSvg} fontFamily="sans-serif">
        <SvgText x="6" y="14" fontSize="12" fontWeight="700" fill="#58cc02">
          1. Stasiun (RF Input)
        </SvgText>
        <SvgText x="6" y="66" fontSize="12" fontWeight="700" fill="#ffc800">
          2. Osilator Lokal (LO)
        </SvgText>
        <SvgText x="6" y="122" fontSize="12" fontWeight="700" fill="#e2e8f0">
          3. Keluaran Mixer (RF x LO)
        </SvgText>
        <SvgText x="6" y="186" fontSize="12" fontWeight="700" fill="#38bdf8">
          4. Lolos Filter IF (murni)
        </SvgText>
        <Line x1="0" x2={WAVE_WIDTH} y1="168" y2="168" stroke="#25402c" strokeDasharray="3 3" />
        <Path d={paths.rfPath} fill="none" stroke="#58cc02" strokeWidth="2.2" strokeLinecap="round" />
        <Path d={paths.loPath} fill="none" stroke="#ffc800" strokeWidth="2.2" strokeLinecap="round" />
        <Path d={paths.mixPath} fill="none" stroke="#e2e8f0" strokeWidth="1.8" strokeLinecap="round" />
        <Path d={paths.envelopePath} fill="none" stroke="#38bdf8" strokeWidth="1.4" strokeDasharray="3 3" opacity={0.6} />
        <Path d={paths.ifPath} fill="none" stroke="#38bdf8" strokeWidth="3.2" strokeLinecap="round" />
      </Svg>
      <Text style={styles.monitorLegend}>
        Mixer menghasilkan gelombang campuran yang kaya harmonisa. Filter IF menyeleksi komponen selisih dan menghasilkan frekuensi tetap yang bersih.
      </Text>
    </View>
  );
});

export function MateriAjarTopik2Screen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [band, setBand] = useState<Band>('am');
  const [rf, setRf] = useState<number>(BAND_CONFIG.am.defaultRf);
  const [trackWidth, setTrackWidth] = useState(1);
  const [paused, setPaused] = useState(false);
  const completedSteps = useProgressStore((state) => state.completedSteps);
  const completeStep = useProgressStore((state) => state.completeStep);
  const isGuest = useAuthStore((state) => state.isGuest);
  const isAlreadyCompleted = completedSteps.includes('m1-s2');
  const config = BAND_CONFIG[band];
  const lo = rf + config.ifFrequency;
  const ratio = (rf - config.min) / (config.max - config.min);
  const bottomBarPadding = Math.max(insets.bottom, Platform.OS === 'android' ? 16 : 8) + 12;

  const changeBand = (nextBand: Band) => {
    setBand(nextBand);
    setRf(BAND_CONFIG[nextBand].defaultRf);
  };

  const updateFromPosition = (position: number) => {
    const nextRatio = Math.max(0, Math.min(1, position / Math.max(trackWidth, 1)));
    const rawValue = config.min + nextRatio * (config.max - config.min);
    const nextValue = Math.round(rawValue / config.step) * config.step;
    setRf(Math.max(config.min, Math.min(config.max, nextValue)));
  };

  const handleTrackPress = (event: GestureResponderEvent) => {
    updateFromPosition(event.nativeEvent.locationX);
  };

  const changeRf = (direction: -1 | 1) => {
    setRf((value) => Math.max(config.min, Math.min(config.max, value + direction * config.step)));
  };

  const continueToTopic3 = () => {
    if (isGuest) {
      Alert.alert('Masuk akun kelas', 'Masuk untuk menyimpan progres belajar.');
      return;
    }
    if (!isAlreadyCompleted) {
      // The store saves locally before syncing; changing topics need not wait for the network.
      void completeStep('m1-s2', undefined, 'modul-1').catch(() => {
        Alert.alert('Progres belum tersimpan', 'Buka ulang Materi 2 untuk mencoba lagi.');
      });
    }
    router.push('/materi/tahap-3');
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
            <Text style={styles.breadcrumb}>Modul 1 / Materi 2</Text>
            <Text style={styles.mainTitle}>
              Teori Penerima Radio
            </Text>
          </View>

        </View>

        <View style={styles.segmentedBar}>
          <View style={[styles.segment, styles.segmentActive]} />
          <View style={[styles.segment, styles.segmentActive]} />
          <View style={styles.segment} />
          <View style={styles.segment} />
        </View>
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={styles.introduction}>
          <Text style={styles.topicHeading}>Perubahan Frekuensi</Text>
          <Text style={styles.explanation}>Dari RF ke frekuensi antara (IF) melalui mixer heterodyne</Text>
        </View>

        <View style={styles.simulator}>
          <View style={styles.modeRow}>
            <Text style={styles.controlLabel}>Jenis modulasi</Text>
            <View style={styles.modeToggle}>
              <Pressable onPress={() => changeBand('fm')} style={({ pressed }) => [styles.modeChip, band === 'fm' && styles.modeChipActive, pressed && styles.buttonPressed]} accessibilityRole="button" accessibilityLabel="Pilih Mode FM" accessibilityState={{ selected: band === 'fm' }}>
                <Text style={[styles.modeText, band === 'fm' && styles.modeTextActive]}>FM</Text>
              </Pressable>
              <Pressable onPress={() => changeBand('am')} style={({ pressed }) => [styles.modeChip, band === 'am' && styles.modeChipActive, pressed && styles.buttonPressed]} accessibilityRole="button" accessibilityLabel="Pilih Mode AM" accessibilityState={{ selected: band === 'am' }}>
                <Text style={[styles.modeText, band === 'am' && styles.modeTextActive]}>AM</Text>
              </Pressable>
            </View>
          </View>

          <View style={styles.monitor}>
            <View style={styles.monitorHeader}>
              <View style={styles.monitorTitle}>
                <Text style={styles.monitorLabel}>Sinyal RF, LO & IF</Text>
              </View>
              <Pressable onPress={() => setPaused((value) => !value)} style={({ pressed }) => [styles.playButton, pressed && styles.buttonPressed]} accessibilityRole="button" accessibilityLabel={paused ? 'Putar gelombang' : 'Jeda gelombang'}>
                <Ionicons name={paused ? 'play' : 'pause'} size={18} color="#ffffff" />
                <Text style={styles.playButtonText}>{paused ? 'Putar' : 'Jeda'}</Text>
              </Pressable>
            </View>
            <MixerWaves band={band} rf={rf} paused={paused} />
          </View>

          <View style={styles.tunerBox}>
            <View style={styles.tunerHeader}>
              <Text style={styles.controlLabel}>Frekuensi stasiun (RF)</Text>
              <Text style={styles.tunerValue}>{formatFrequency(rf, band)}</Text>
            </View>
            <View style={styles.stepperRow}>
              <Pressable onPress={() => changeRf(-1)} style={({ pressed }) => [styles.stepperButton, pressed && styles.buttonPressed]} accessibilityRole="button" accessibilityLabel="Turunkan frekuensi">
                <Ionicons name="remove" size={20} color={tokens.colors.textSecondary} />
              </Pressable>
              <View
                style={styles.frequencyTrackTouchArea}
                onLayout={(event) => setTrackWidth(event.nativeEvent.layout.width)}
                onStartShouldSetResponder={() => true}
                onResponderGrant={handleTrackPress}
                onResponderMove={handleTrackPress}
                accessible accessibilityRole="adjustable" accessibilityLabel="Frekuensi stasiun"
                accessibilityValue={{ min: config.min, max: config.max, now: rf, text: formatFrequency(rf, band) }}
                accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
                onAccessibilityAction={(event) => {
                  if (event.nativeEvent.actionName === 'increment') changeRf(1);
                  if (event.nativeEvent.actionName === 'decrement') changeRf(-1);
                }}
              >
                <View pointerEvents="none" style={styles.sliderTrack}>
                  <View style={[styles.sliderFill, { width: `${ratio * 100}%` }]} />
                  <View style={[styles.sliderThumb, { left: `${ratio * 100}%` }]} />
                </View>
              </View>
              <Pressable onPress={() => changeRf(1)} style={({ pressed }) => [styles.stepperButton, pressed && styles.buttonPressed]} accessibilityRole="button" accessibilityLabel="Naikkan frekuensi">
                <Ionicons name="add" size={20} color={tokens.colors.textSecondary} />
              </Pressable>
            </View>
          </View>

          <View style={styles.measurements}>
            <Measure label="Osilator lokal (LO)" value={formatFrequency(lo, band)} />
            <Measure label="Frekuensi antara (IF)" value={formatFrequency(config.ifFrequency, band)} />
          </View>
          <View style={styles.formulaResult}>
            <Text style={styles.controlLabel}>fIF = fLO - fRF</Text>
            <Text style={styles.formulaText}>{formatFrequency(lo, band)} - {formatFrequency(rf, band)} = {formatFrequency(config.ifFrequency, band)}</Text>
          </View>
        </View>

        <View style={styles.explanationSection}>
          <Text style={styles.sectionTitle}>Kenapa frekuensi IF tetap?</Text>
          <Text style={styles.explanation}>Osilator lokal ikut bergeser saat stasiun berubah. Pada mixer high-side, selisih fLO - fRF selalu {formatFrequency(config.ifFrequency, band)} agar filter dan penguat bekerja stabil dan selektif.</Text>
          <Text style={styles.explanation}>Standar frekuensi antara: 455 kHz untuk AM dan 10.7 MHz untuk FM.</Text>
        </View>
      </ScrollView>

      <View style={[styles.bottomControlBar, { paddingBottom: bottomBarPadding }]}>
        <View style={styles.bottomControlContent}>
          <Pressable
            onPress={() => router.dismissTo('/materi/tahap-1')}
            style={({ pressed }) => [styles.prevButton, pressed && styles.buttonPressed]}
            accessibilityRole="button"
            accessibilityLabel="Kembali ke Materi 1"
          >
            <Ionicons name="arrow-back" size={24} color={tokens.colors.textSecondary} />
            <Text style={styles.prevButtonText}>Materi 1</Text>
          </Pressable>
          <Pressable
            onPress={continueToTopic3}
            style={({ pressed }) => [styles.nextStepButton, pressed && styles.buttonPressed]}
            accessibilityRole="button"
            accessibilityLabel="Lanjut ke Materi 3"
          >
            <Text style={styles.nextStepButtonText}>Lanjut Materi 3</Text>
            <Ionicons name="arrow-forward" size={24} color="#ffffff" />
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

function Measure({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.measureRow}>
      <Text style={styles.measureLabel}>{label}</Text>
      <Text style={styles.measureValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  ...lessonStyles,
  waveSvg: { width: '100%', aspectRatio: WAVE_WIDTH / WAVE_HEIGHT },
  tunerBox: { gap: 8 },
  tunerHeader: { ...lessonStyles.modeRow, alignItems: 'baseline' },
  tunerValue: { fontSize: 22, lineHeight: 28, fontWeight: '800', color: tokens.colors.text, fontVariant: ['tabular-nums'] },
  frequencyTrackTouchArea: { ...lessonStyles.sliderTouchArea, flex: 1 },
  stepperRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  stepperButton: { width: 44, height: 44, borderRadius: 10, backgroundColor: '#ffffff', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#777777' },
  measurements: { gap: 12 },
  measureRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 },
  measureLabel: { fontSize: 14, lineHeight: 22, color: tokens.colors.textSecondary },
  measureValue: { fontSize: 16, lineHeight: 24, fontWeight: '700', color: tokens.colors.text, fontVariant: ['tabular-nums'] },
  formulaResult: { padding: 16, borderRadius: 12, backgroundColor: '#eefce6', gap: 8 },
  formulaText: { fontSize: 15, lineHeight: 23, fontWeight: '700', color: '#246303' },
});
