import React, { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Text } from '@/shared/ui/Text';
import { tokens } from '@/shared/theme/tokens';
import { useReducedMotion } from '@/shared/hooks/useReducedMotion';
import { useAuthStore } from '@/store/authStore';
import { useProgressStore } from '@/store/progressStore';
import { MateriLessonShell } from '../components/MateriLessonShell';
import { lessonStyles } from '../components/lessonStyles';
import { useLessonAnimationActive } from '../hooks/useLessonAnimationActive';
import { BlockCaptionCard } from '../components/tahap1/BlockCaptionCard';
import { BlockDiagramSvg } from '../components/tahap1/BlockDiagramSvg';
import { LiveOscilloscope } from '../components/tahap1/LiveOscilloscope';
import { StepDotsAndControls } from '../components/tahap1/StepDotsAndControls';
import {
  AM_BLOCK_FUNCTIONS,
  BLOCK_SOURCE_CITATION,
  FM_BLOCK_FUNCTIONS,
  ReceiverMode,
  getDiagramConfig,
} from '../components/tahap1/tahap1Data';

export function MateriAjarTopik3Screen() {
  const router = useRouter();
  const animationActive = useLessonAnimationActive();
  const reducedMotion = useReducedMotion();
  const [mode, setMode] = useState<ReceiverMode>('fm');
  const [activeStageIndex, setActiveStageIndex] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const isGuest = useAuthStore((state) => state.isGuest);
  const completeStep = useProgressStore((state) => state.completeStep);
  const isCompleted = useProgressStore((state) => state.completedSteps.includes('m1-s3'));

  const diagramConfig = getDiagramConfig(mode);
  const nodeCount = diagramConfig.nodes.length;
  const isFM = mode === 'fm';
  const blockFunctions = isFM ? FM_BLOCK_FUNCTIONS : AM_BLOCK_FUNCTIONS;

  useEffect(() => {
    if (!isAutoPlaying || !animationActive || reducedMotion) return;
    const timer = setInterval(() => {
      setActiveStageIndex((prev) => (prev + 1) % nodeCount);
    }, 3500);
    return () => clearInterval(timer);
  }, [isAutoPlaying, animationActive, reducedMotion, nodeCount]);

  const handleSelectMode = (nextMode: ReceiverMode) => {
    setMode(nextMode);
    setActiveStageIndex(0);
  };

  const handleSelectBlock = (index: number) => {
    setIsAutoPlaying(false);
    setActiveStageIndex(index);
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

  return (
    <MateriLessonShell
      step={3}
      breadcrumb="Modul 1 / Materi 3"
      contentStyle={styles.scrollContent}
      prevLabel="Materi 2"
      prevAccessibilityLabel="Kembali ke Materi 2"
      onPrev={() => router.dismissTo('/materi/tahap-2')}
      nextLabel="Lanjut Materi 4"
      nextAccessibilityLabel="Lanjut ke Materi 4"
      onNext={finish}
      isSubmitting={isSubmitting}
      footerError={error}
    >
      <View style={lessonStyles.introduction}>
        <Text style={lessonStyles.topicHeading}>Diagram Blok Penerima Radio</Text>
        <Text style={lessonStyles.explanation}>
          Kenali urutan blok dan fungsi tiap bagian pada penerima superheterodyne AM dan FM.
        </Text>
      </View>

      <View style={lessonStyles.simulator}>
        <View style={styles.simHeader}>
          <View style={styles.simTitleCol}>
            <Text style={styles.simSectionLabel}>1. Diagram Blok Interaktif</Text>
            <Text style={lessonStyles.sectionTitle}>{diagramConfig.heading}</Text>
          </View>
          <View style={styles.ifBadge}>
            <Text style={styles.ifBadgeText}>{diagramConfig.ifBadge}</Text>
          </View>
        </View>

        <View style={lessonStyles.modeRow}>
          <Text style={lessonStyles.controlLabel}>Pita siaran</Text>
          <View style={lessonStyles.modeToggle}>
            <Pressable
              onPress={() => handleSelectMode('fm')}
              style={({ pressed }) => [
                lessonStyles.modeChip,
                isFM && styles.modeChipActive,
                pressed && lessonStyles.buttonPressed,
              ]}
              accessibilityRole="button"
              accessibilityLabel="Pilih Mode FM"
              accessibilityState={{ selected: isFM }}
            >
              <Text style={[lessonStyles.modeText, isFM && lessonStyles.modeTextActive]}>
                FM
              </Text>
            </Pressable>
            <Pressable
              onPress={() => handleSelectMode('am')}
              style={({ pressed }) => [
                lessonStyles.modeChip,
                !isFM && styles.modeChipActive,
                pressed && lessonStyles.buttonPressed,
              ]}
              accessibilityRole="button"
              accessibilityLabel="Pilih Mode AM"
              accessibilityState={{ selected: !isFM }}
            >
              <Text style={[lessonStyles.modeText, !isFM && lessonStyles.modeTextActive]}>
                AM
              </Text>
            </Pressable>
          </View>
        </View>

        <Text style={styles.modeSummary}>{diagramConfig.banner}</Text>

        <BlockDiagramSvg
          mode={mode}
          activeIndex={activeStageIndex}
          onSelectNode={handleSelectBlock}
        />

        <View style={lessonStyles.monitor}>
          <LiveOscilloscope
            activeIndex={activeStageIndex}
            mode={mode}
            isPaused={!isAutoPlaying || !animationActive || reducedMotion}
          />
        </View>

        <BlockCaptionCard mode={mode} activeIndex={activeStageIndex} />

        <StepDotsAndControls
          totalSteps={nodeCount}
          activeIndex={activeStageIndex}
          mode={mode}
          onSelectIndex={handleSelectBlock}
          isAutoPlaying={isAutoPlaying}
          onToggleAuto={() => setIsAutoPlaying((value) => !value)}
        />
      </View>

      <View style={styles.functionsSection}>
        <Text style={lessonStyles.sectionTitle}>
          {isFM ? '2. Fungsi Bagian Penerima FM (10 Bagian)' : '2. Fungsi Bagian Penerima AM (5 Bagian)'}
        </Text>
        <Text style={lessonStyles.explanation}>
          {isFM
            ? 'Penerima FM memperbaiki selektivitas saluran berdekatan dengan frekuensi menengah tetap 10,7 MHz:'
            : 'Penerima AM menggunakan jalur umpan balik AGC dan menguatkan sinyal pada frekuensi menengah tetap 455 kHz:'}
        </Text>

        <View style={styles.listCard}>
          {blockFunctions.map((item, index) => (
            <View key={item.name} style={[styles.stepRow, index > 0 && styles.stepRowBorder]}>
              <View style={styles.stepBadge}>
                <Text style={styles.stepBadgeText}>{index + 1}</Text>
              </View>
              <View style={styles.stepBodyCol}>
                <Text style={styles.stepTitle}>{item.name}</Text>
                <Text style={styles.stepBody}>{item.desc}</Text>
              </View>
            </View>
          ))}
        </View>

        <Text style={styles.sourceNote}>{BLOCK_SOURCE_CITATION}</Text>
      </View>
    </MateriLessonShell>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    gap: 24,
  },
  simHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  simTitleCol: {
    flexShrink: 1,
    gap: 2,
  },
  simSectionLabel: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '800',
    color: tokens.colors.textMuted,
  },
  ifBadge: {
    backgroundColor: '#f5f3f3',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  ifBadgeText: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '800',
    color: '#246303',
  },
  modeChipActive: {
    backgroundColor: '#2b6c00',
  },
  modeSummary: {
    fontSize: 13.5,
    lineHeight: 20,
    color: tokens.colors.textSecondary,
  },
  functionsSection: {
    borderTopWidth: 1,
    borderTopColor: '#e5e5e5',
    paddingTop: 20,
    gap: 12,
  },
  listCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    paddingHorizontal: 14,
    paddingVertical: 4,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingVertical: 12,
  },
  stepRowBorder: {
    borderTopWidth: 1,
    borderTopColor: '#efeded',
  },
  stepBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#efeded',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  stepBadgeText: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '800',
    color: tokens.colors.text,
  },
  stepBodyCol: {
    flex: 1,
    gap: 2,
  },
  stepTitle: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '800',
    color: tokens.colors.text,
  },
  stepBody: {
    fontSize: 13.5,
    lineHeight: 19,
    color: tokens.colors.textSecondary,
  },
  sourceNote: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '600',
    color: '#526049',
  },
});
