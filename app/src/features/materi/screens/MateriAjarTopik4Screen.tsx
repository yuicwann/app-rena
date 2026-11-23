import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, ActivityIndicator, GestureResponderEvent, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '@/shared/ui/Text';
import { tokens } from '@/shared/theme/tokens';
import { clamp } from '@/shared/lib/clamp';
import { useAuthStore } from '@/store/authStore';
import { useProgressStore } from '@/store/progressStore';
import { lessonStyles } from '../components/lessonStyles';
import { PropagationCanvas } from '../components/tahap4/PropagationCanvas';
import { getAtmosphere } from '../components/tahap4/propagation';

const AM_SPECS = [
  ['Pita MW pada materi', '535-1605 kHz'],
  ['Spasi kanal (ITU Wilayah 3)', '9 kHz'],
  ['Rambatan', 'Ground & sky wave'],
  ['Frekuensi audio maksimum', '4.5 kHz'],
];

export function MateriAjarTopik4Screen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [hour, setHour] = useState(12);
  const [trackWidth, setTrackWidth] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(true);
  const [pulse, setPulse] = useState(0);
  const [pulseResult, setPulseResult] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const submitting = useRef(false);
  const isGuest = useAuthStore((state) => state.isGuest);
  const completeStep = useProgressStore((state) => state.completeStep);
  const isCompleted = useProgressStore((state) => state.completedSteps.includes('m1-s4'));
  const atmosphere = getAtmosphere(hour);
  const bottomPadding = Math.max(insets.bottom, Platform.OS === 'android' ? 16 : 8) + 12;

  useEffect(() => {
    let mounted = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((value) => {
      if (mounted) setReducedMotion(value);
    }).catch(() => undefined);
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReducedMotion);
    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);

  const changeHour = (value: number) => {
    setHour(getAtmosphere(value).hour);
    setPulseResult('');
  };
  const changeTimeFromTouch = (event: GestureResponderEvent) => {
    if (trackWidth > 0) changeHour(6 + clamp(event.nativeEvent.locationX / trackWidth, 0, 1) * 18);
  };
  const firePulse = () => {
    setPulse((value) => value + 1);
    setPulseResult(atmosphere.isNight
      ? 'Pulsa diterima RX lokal melalui ground wave dan RX jauh melalui sky wave.'
      : 'Pulsa diterima RX lokal. Jalur menuju RX jauh teredam di lapisan D.');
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
      const result = await completeStep('m1-s4', undefined, 'modul-1');
      if (result.success) router.dismissTo('/materi/simulasi');
      else setError(result.error || 'Progres belum tersimpan. Silakan coba lagi.');
    } catch {
      setError('Progres belum tersimpan. Silakan coba lagi.');
    } finally {
      submitting.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.topAppBar}>
        <View style={styles.topRow}>
          <Pressable onPress={() => router.dismissTo('/(tabs)/materi')} style={({ pressed }) => [styles.backButton, pressed && styles.buttonPressed]} accessibilityRole="button" accessibilityLabel="Keluar ke Daftar Modul">
            <Ionicons name="arrow-back" size={20} color={tokens.colors.text} />
          </Pressable>
          <View style={styles.headerTitleCol}>
            <Text style={styles.breadcrumb}>Modul 1 / Materi 4</Text>
            <Text style={styles.mainTitle}>Teori Penerima Radio</Text>
          </View>
        </View>
        <View style={styles.segmentedBar}>
          <View style={[styles.segment, styles.segmentActive]} />
          <View style={[styles.segment, styles.segmentActive]} />
          <View style={[styles.segment, styles.segmentActive]} />
          <View style={[styles.segment, styles.segmentActive]} />
        </View>
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.introduction}>
          <Text style={styles.topicHeading}>Propagasi Gelombang AM</Text>
          <Text style={styles.explanation}>Bandingkan ground wave dan sky wave pada siang dan malam hari.</Text>
        </View>

        <View style={styles.simulator}>
          <View style={styles.modeRow}>
            <Text style={styles.controlLabel}>Waktu atmosfer</Text>
            <View style={styles.modeToggle}>
              <Pressable onPress={() => changeHour(12)} style={({ pressed }) => [styles.modeChip, !atmosphere.isNight && styles.modeChipActive, pressed && styles.buttonPressed]} accessibilityRole="button" accessibilityLabel="Pilih siang hari" accessibilityState={{ selected: !atmosphere.isNight }}>
                <Text style={[styles.modeText, !atmosphere.isNight && styles.modeTextActive]}>Siang</Text>
              </Pressable>
              <Pressable onPress={() => changeHour(22)} style={({ pressed }) => [styles.modeChip, atmosphere.isNight && styles.modeChipActive, pressed && styles.buttonPressed]} accessibilityRole="button" accessibilityLabel="Pilih malam hari" accessibilityState={{ selected: atmosphere.isNight }}>
                <Text style={[styles.modeText, atmosphere.isNight && styles.modeTextActive]}>Malam</Text>
              </Pressable>
            </View>
          </View>

          <View style={styles.monitor}>
            <View style={styles.monitorHeader}>
              <View style={styles.monitorTitle}><Text style={styles.monitorLabel}>Pemancar AM 999 kHz</Text></View>
              <Pressable onPress={() => setPaused((value) => !value)} disabled={reducedMotion} style={({ pressed }) => [styles.playButton, reducedMotion && styles.buttonDisabled, pressed && styles.buttonPressed]} accessibilityRole="button" accessibilityLabel={paused || reducedMotion ? 'Putar propagasi' : 'Jeda propagasi'} accessibilityState={{ disabled: reducedMotion }}>
                <Ionicons name={paused || reducedMotion ? 'play' : 'pause'} size={18} color="#ffffff" />
                <Text style={styles.playButtonText}>{paused || reducedMotion ? 'Putar' : 'Jeda'}</Text>
              </Pressable>
            </View>
            <PropagationCanvas atmosphere={atmosphere} paused={paused || reducedMotion} pulse={pulse} />
            <Text style={styles.monitorLegend}>Hijau: ground wave. Kuning: sky wave. Tanda silang: penyerapan di lapisan D.</Text>
          </View>
          {reducedMotion && <Text style={styles.legend}>Animasi dijeda mengikuti pengaturan kurangi gerakan perangkat.</Text>}

          <View style={styles.timeControl}>
            <View style={styles.modeRow}>
              <View style={styles.introduction}>
                <Text style={styles.controlLabel}>Jam atmosfer</Text>
                <Text style={styles.legend}>{atmosphere.period}</Text>
              </View>
              <Text style={styles.timeValue}>{atmosphere.clock}</Text>
            </View>
            <View style={styles.stepperRow}>
              <Pressable onPress={() => changeHour(hour - 1)} disabled={hour === 6} style={({ pressed }) => [styles.stepperButton, hour === 6 && styles.buttonDisabled, pressed && styles.buttonPressed]} accessibilityRole="button" accessibilityLabel="Kurangi satu jam" accessibilityState={{ disabled: hour === 6 }}>
                <Ionicons name="remove" size={20} color={tokens.colors.textSecondary} />
              </Pressable>
              <View
                style={styles.timeTrackTouchArea}
                onLayout={(event) => setTrackWidth(event.nativeEvent.layout.width)}
                onStartShouldSetResponder={() => true}
                onResponderGrant={changeTimeFromTouch}
                onResponderMove={changeTimeFromTouch}
                accessible accessibilityRole="adjustable" accessibilityLabel="Jam atmosfer"
                accessibilityValue={{ min: 6, max: 24, now: hour, text: atmosphere.clock }}
                accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
                onAccessibilityAction={(event) => {
                  if (event.nativeEvent.actionName === 'increment') changeHour(hour + 1);
                  if (event.nativeEvent.actionName === 'decrement') changeHour(hour - 1);
                }}
              >
                <View pointerEvents="none" style={styles.sliderTrack}>
                  <View style={[styles.sliderFill, { width: `${(hour - 6) / 18 * 100}%` }]} />
                  <View style={[styles.sliderThumb, { left: `${(hour - 6) / 18 * 100}%` }]} />
                </View>
              </View>
              <Pressable onPress={() => changeHour(hour + 1)} disabled={hour === 24} style={({ pressed }) => [styles.stepperButton, hour === 24 && styles.buttonDisabled, pressed && styles.buttonPressed]} accessibilityRole="button" accessibilityLabel="Tambah satu jam" accessibilityState={{ disabled: hour === 24 }}>
                <Ionicons name="add" size={20} color={tokens.colors.textSecondary} />
              </Pressable>
            </View>
            <View style={styles.modeRow}><Text style={styles.legend}>06:00</Text><Text style={styles.legend}>12:00</Text><Text style={styles.legend}>18:00</Text><Text style={styles.legend}>24:00</Text></View>
          </View>

          <View style={styles.modeRow}>
            <Text style={styles.controlLabel}>Indeks penyerapan D</Text>
            <Text style={styles.measureValue}>{atmosphere.absorption}%</Text>
          </View>
          <Pressable onPress={firePulse} style={({ pressed }) => [styles.pulseButton, pressed && styles.buttonPressed]} accessibilityRole="button" accessibilityLabel="Uji pancaran pulsa AM">
            <Ionicons name="radio-outline" size={20} color="#246303" />
            <Text style={styles.pulseButtonText}>Uji pancaran pulsa AM</Text>
          </Pressable>
          {!!pulseResult && <View style={styles.result} accessibilityLiveRegion="polite"><Text style={styles.explanation}>{pulseResult}</Text></View>}

          <View style={styles.receivers}>
            <Text style={styles.sectionTitle}>Penerimaan sinyal</Text>
            <View style={styles.receiver}>
              <View style={styles.modeRow}><Text style={styles.controlLabel}>Lokal (~80 km)</Text><Text style={styles.measureValue}>75/100</Text></View>
              <View style={styles.meterTrack}><View style={[styles.meterFill, { width: '75%' }]} /></View>
              <Text style={styles.legend}>Ground wave mengikuti permukaan bumi.</Text>
            </View>
            <View style={styles.receiver}>
              <View style={styles.modeRow}><Text style={styles.controlLabel}>Jarak jauh (~800 km)</Text><Text style={styles.measureValue}>{atmosphere.remoteSignal}/100</Text></View>
              <View style={styles.meterTrack}><View style={[styles.meterFill, { width: `${atmosphere.remoteSignal}%` }]} /></View>
              <Text style={styles.legend}>{atmosphere.remoteStatus}.</Text>
            </View>
            <Text style={styles.legend}>Model ilustratif: jarak, indeks penyerapan, dan kekuatan relatif bukan hasil pengukuran. Jangkauan nyata bergantung pada pemancar, tanah, frekuensi, dan ionosfer.</Text>
          </View>
        </View>

        <View style={styles.explanationSection}>
          <Text style={styles.sectionTitle}>{atmosphere.isNight ? 'Kenapa AM menjangkau lebih jauh saat malam?' : 'Kenapa sky wave melemah saat siang?'}</Text>
          <Text style={styles.explanation}>{atmosphere.isNight
            ? 'Setelah matahari terbenam, ionisasi lapisan D berkurang karena rekombinasi. Penyerapan gelombang AM menurun sehingga sinyal dapat mencapai lapisan ionosfer yang lebih tinggi dan dibelokkan kembali ke bumi.'
            : 'Radiasi matahari meningkatkan ionisasi di lapisan D pada ketinggian sekitar 60-90 km. Tumbukan elektron menyerap energi gelombang medium wave sehingga penerimaan jarak jauh melalui sky wave melemah.'}</Text>
          <Text style={styles.explanation}>Ground wave tetap merambat di dekat permukaan bumi. Jalur sky wave pada diagram memakai lapisan F sebagai penyederhanaan; ketinggian dan pembelokan gelombang berubah mengikuti kondisi ionosfer.</Text>
        </View>

        <View style={styles.explanationSection}>
          <Text style={styles.sectionTitle}>Karakteristik AM medium wave</Text>
          {AM_SPECS.map(([label, value]) => (
            <View key={label} style={styles.specRow}><Text style={styles.specLabel}>{label}</Text><Text style={styles.specValue}>{value}</Text></View>
          ))}
          <Text style={styles.legend}>Modulasi AM dua pita sisi memerlukan bandwidth 2 x frekuensi audio. Audio 4.5 kHz memerlukan lebar kanal 9 kHz.</Text>
        </View>
      </ScrollView>

      <View style={[styles.bottomControlBar, { paddingBottom: bottomPadding }]}>
        {!!error && <View style={styles.footerError} accessibilityLiveRegion="polite"><Text color={tokens.colors.error} style={styles.errorText}>{error}</Text></View>}
        <View style={styles.bottomControlContent}>
          <Pressable onPress={() => router.dismissTo('/materi/tahap-3')} style={({ pressed }) => [styles.prevButton, pressed && styles.buttonPressed]} accessibilityRole="button" accessibilityLabel="Kembali ke Materi 3">
            <Ionicons name="arrow-back" size={24} color={tokens.colors.textSecondary} />
            <Text style={styles.prevButtonText}>Materi 3</Text>
          </Pressable>
          <Pressable onPress={finish} disabled={isSubmitting} style={({ pressed }) => [styles.nextStepButton, isSubmitting && styles.buttonDisabled, pressed && styles.buttonPressed]} accessibilityRole="button" accessibilityLabel="Lanjut ke Simulasi" accessibilityState={{ disabled: isSubmitting, busy: isSubmitting }}>
            {isSubmitting ? <ActivityIndicator color="#ffffff" /> : <Ionicons name="checkmark" size={22} color="#ffffff" />}
            <Text style={styles.nextStepButtonText}>{isSubmitting ? 'Menyimpan...' : 'Lanjut ke Simulasi'}</Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  ...lessonStyles,
  timeControl: { gap: 8 },
  timeValue: { fontSize: 22, lineHeight: 28, fontWeight: '800', color: tokens.colors.text, fontVariant: ['tabular-nums'] },
  timeTrackTouchArea: { ...lessonStyles.sliderTouchArea, flex: 1 },
  stepperRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  stepperButton: { width: 44, height: 44, borderRadius: 10, backgroundColor: '#ffffff', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#777777' },
  measureValue: { fontSize: 16, lineHeight: 24, fontWeight: '700', color: tokens.colors.text, fontVariant: ['tabular-nums'] },
  pulseButton: { minHeight: 48, padding: 12, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, borderRadius: 12, borderWidth: 1, borderColor: '#246303', backgroundColor: '#ffffff' },
  pulseButtonText: { fontSize: 14, lineHeight: 20, fontWeight: '700', color: '#246303', flexShrink: 1 },
  result: { padding: 16, borderRadius: 12, backgroundColor: '#eefce6' },
  receivers: { gap: 16, marginTop: 8 },
  receiver: { gap: 8 },
  meterTrack: { height: 6, borderRadius: 3, backgroundColor: '#dbdad9' },
  meterFill: { height: 6, borderRadius: 3, backgroundColor: '#2b6c00' },
  specRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8, borderBottomWidth: 1, borderBottomColor: '#e5e5e5', paddingBottom: 12 },
  specLabel: { fontSize: 14, lineHeight: 22, color: tokens.colors.textSecondary },
  specValue: { fontSize: 14, lineHeight: 22, fontWeight: '700', color: tokens.colors.text },
  footerError: { width: '100%', maxWidth: 640, alignSelf: 'center', paddingBottom: 12 },
  errorText: { fontSize: 14, lineHeight: 20 },
});
