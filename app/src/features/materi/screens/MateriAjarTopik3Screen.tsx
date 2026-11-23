import React, { useState } from 'react';
import { ActivityIndicator, Alert, GestureResponderEvent, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '@/shared/ui/Text';
import { tokens } from '@/shared/theme/tokens';
import { clamp } from '@/shared/lib/clamp';
import { useAuthStore } from '@/store/authStore';
import { useProgressStore } from '@/store/progressStore';
import { lessonStyles } from '../components/lessonStyles';
import { LimiterWaves } from '../components/tahap3/LimiterWaves';
import { LimiterMode, limiterVerdict } from '../components/tahap3/limiterSignal';

export function MateriAjarTopik3Screen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState<LimiterMode>('fm');
  const [enabled, setEnabled] = useState(true);
  const [threshold, setThreshold] = useState(62);
  const [trackWidth, setTrackWidth] = useState(0);
  const [paused, setPaused] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const isGuest = useAuthStore((state) => state.isGuest);
  const completeStep = useProgressStore((state) => state.completeStep);
  const isCompleted = useProgressStore((state) => state.completedSteps.includes('m1-s3'));
  const bottomPadding = Math.max(insets.bottom, Platform.OS === 'android' ? 16 : 8) + 12;

  const changeThreshold = (event: GestureResponderEvent) => {
    if (trackWidth > 0) {
      setThreshold(clamp(Math.round(25 + event.nativeEvent.locationX / trackWidth * 70), 25, 95));
    }
  };
  const finish = async () => {
    if (isGuest) {
      Alert.alert('Masuk akun kelas', 'Masuk untuk menyimpan progres belajar.');
      return;
    }
    if (isCompleted) {
      router.push('/materi/tahap-4');
      return;
    }
    setError('');
    setIsSubmitting(true);
    try {
      const result = await completeStep('m1-s3', undefined, 'modul-1');
      if (result.success) router.push('/materi/tahap-4');
      else setError(result.error || 'Progres belum tersimpan. Silakan coba lagi.');
    } catch {
      setError('Progres belum tersimpan. Silakan coba lagi.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const verdictStyle = enabled && mode === 'fm'
    ? styles.verdictSuccess
    : !enabled && mode === 'am' ? styles.verdictInfo : styles.verdictWarning;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.topAppBar}>
        <View style={styles.topRow}>
          <Pressable onPress={() => router.dismissTo('/(tabs)/materi')} style={({ pressed }) => [styles.backButton, pressed && styles.buttonPressed]} accessibilityRole="button" accessibilityLabel="Keluar ke Daftar Modul">
            <Ionicons name="arrow-back" size={20} color={tokens.colors.text} />
          </Pressable>
          <View style={styles.headerTitleCol}>
            <Text style={styles.breadcrumb}>Modul 1 / Materi 3</Text>
            <Text style={styles.mainTitle}>Teori Penerima Radio</Text>
          </View>
        </View>
        <View style={styles.segmentedBar}>
          <View style={[styles.segment, styles.segmentActive]} />
          <View style={[styles.segment, styles.segmentActive]} />
          <View style={[styles.segment, styles.segmentActive]} />
          <View style={styles.segment} />
        </View>
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.introduction}>
          <Text style={styles.topicHeading}>Limiter: Pemotong Derau</Text>
          <Text style={styles.explanation}>Pengaruh pembatasan amplitudo pada FM dan AM</Text>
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
          <View style={styles.monitor}>
            <View style={styles.monitorHeader}>
              <View style={styles.monitorTitle}>
                <Text style={styles.monitorLabel}>Sinyal masuk & keluar</Text>
              </View>
              <Pressable onPress={() => setPaused((value) => !value)} style={({ pressed }) => [styles.playButton, pressed && styles.buttonPressed]} accessibilityRole="button" accessibilityLabel={paused ? 'Putar gelombang' : 'Jeda gelombang'}>
                <Ionicons name={paused ? 'play' : 'pause'} size={18} color="#ffffff" />
                <Text style={styles.playButtonText}>{paused ? 'Putar' : 'Jeda'}</Text>
              </Pressable>
            </View>
            <LimiterWaves mode={mode} enabled={enabled} threshold={threshold} paused={paused} />
            <Text style={styles.monitorLegend}>Garis kuning: ambang potong. Garis biru: selubung AM asli.</Text>
          </View>
          <View style={styles.controls}>
            <View style={styles.modeRow}>
              <Text style={styles.controlLabel}>Pembatas amplitudo</Text>
              <Pressable onPress={() => setEnabled((value) => !value)} style={({ pressed }) => [styles.limiterButton, enabled && styles.limiterEnabled, pressed && styles.buttonPressed]} accessibilityRole="switch" accessibilityLabel="Limiter" accessibilityState={{ checked: enabled }}>
                <Ionicons name={enabled ? 'checkmark-circle' : 'ellipse-outline'} size={20} color={enabled ? '#ffffff' : tokens.colors.textSecondary} />
                <Text style={[styles.modeText, enabled && styles.modeTextActive]}>Limiter {enabled ? 'ON' : 'OFF'}</Text>
              </Pressable>
            </View>
            <View style={styles.thresholdControl}>
              <View style={styles.thresholdHeader}>
                <Text style={styles.controlLabel}>Ambang batas potong</Text>
                <Text style={styles.thresholdValue}>{threshold}%</Text>
              </View>
              <View
                style={styles.sliderTouchArea}
                onLayout={(event) => setTrackWidth(event.nativeEvent.layout.width)}
                onStartShouldSetResponder={() => true}
                onResponderGrant={changeThreshold}
                onResponderMove={changeThreshold}
                onResponderTerminationRequest={() => false}
                accessible accessibilityRole="adjustable" accessibilityLabel="Ambang batas potong"
                accessibilityValue={{ min: 25, max: 95, now: threshold, text: `${threshold} persen` }}
                accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
                onAccessibilityAction={(event) => {
                  if (event.nativeEvent.actionName === 'increment') setThreshold((value) => clamp(value + 1, 25, 95));
                  if (event.nativeEvent.actionName === 'decrement') setThreshold((value) => clamp(value - 1, 25, 95));
                }}
              >
                <View pointerEvents="none" style={styles.sliderTrack}>
                  <View style={[styles.sliderFill, { width: `${(threshold - 25) / 70 * 100}%` }]} />
                  <View style={[styles.sliderThumb, { left: `${(threshold - 25) / 70 * 100}%` }]} />
                </View>
              </View>
              <View style={styles.thresholdHeader}><Text style={styles.legend}>25%</Text><Text style={styles.legend}>95%</Text></View>
            </View>
          </View>
          <View style={[styles.verdict, verdictStyle]} accessibilityLiveRegion="polite">
            <Ionicons name={enabled && mode === 'fm' ? 'checkmark-circle-outline' : 'information-circle-outline'} size={22} color={tokens.colors.textSecondary} />
            <Text style={styles.verdictText}>{limiterVerdict(mode, enabled, threshold)}</Text>
          </View>
        </View>

        <View style={styles.explanationSection}>
          <Text style={styles.sectionTitle}>Kenapa limiter tidak dipakai sebelum detektor AM?</Text>
          <Text style={styles.explanation}>Pada AM, informasi suara tersimpan pada perubahan amplitudo. Pemotongan selubung sinyal ikut mengubah pesan audio dan menyebabkan distorsi.</Text>
          <Text style={styles.explanation}>Pada FM, informasi tersimpan pada perubahan frekuensi. Limiter menekan variasi amplitudo sebelum demodulator. Derau yang mengubah fase atau frekuensi masih dapat memengaruhi penerimaan.</Text>
        </View>
        {!!error && <Text color={tokens.colors.error}>{error}</Text>}
      </ScrollView>

      <View style={[styles.bottomControlBar, { paddingBottom: bottomPadding }]}>
        <View style={styles.bottomControlContent}>
          <Pressable onPress={() => router.dismissTo('/materi/tahap-2')} style={({ pressed }) => [styles.prevButton, pressed && styles.buttonPressed]} accessibilityRole="button" accessibilityLabel="Kembali ke Materi 2">
            <Ionicons name="arrow-back" size={24} color={tokens.colors.textSecondary} />
            <Text style={styles.prevButtonText}>Materi 2</Text>
          </Pressable>
          <Pressable onPress={finish} disabled={isSubmitting} style={({ pressed }) => [styles.nextStepButton, isSubmitting && styles.buttonDisabled, pressed && styles.buttonPressed]} accessibilityRole="button" accessibilityLabel="Lanjut ke Materi 4" accessibilityState={{ disabled: isSubmitting, busy: isSubmitting }}>
            {isSubmitting ? <ActivityIndicator color="#ffffff" /> : <>
              <Text style={styles.nextStepButtonText}>Lanjut Materi 4</Text>
              <Ionicons name="arrow-forward" size={24} color="#ffffff" />
            </>}
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  ...lessonStyles,
  controls: { gap: 20 },
  limiterButton: { minHeight: 44, paddingHorizontal: 12, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 10, borderWidth: 1, borderColor: '#777777', backgroundColor: '#ffffff' },
  limiterEnabled: { backgroundColor: '#58cc02', borderColor: '#46a302' },
  thresholdControl: { gap: 4 },
  thresholdHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  thresholdValue: { fontSize: 22, lineHeight: 28, fontWeight: '800', color: tokens.colors.text, fontVariant: ['tabular-nums'] },
  verdict: { flexDirection: 'row', alignItems: 'flex-start', padding: 16, borderRadius: 12, gap: 10 },
  verdictSuccess: { backgroundColor: '#eefce6' },
  verdictInfo: { backgroundColor: '#efeded' },
  verdictWarning: { backgroundColor: '#fffbea' },
  verdictText: { flex: 1, fontSize: 14, lineHeight: 22, color: tokens.colors.textSecondary },
});
