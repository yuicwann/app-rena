import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { tokens } from '@/shared/theme/tokens';
import { Text } from '@/shared/ui/Text';
import { useProgressStore } from '@/store/progressStore';
import { useAuthStore } from '@/store/authStore';
import {
  BLOCK_SOURCE_CITATION,
  RECEIVER_COMPARE_ROWS,
} from '../components/tahap1/tahap1Data';
import { ReceiverConceptSection } from '../components/tahap1/ReceiverConceptSection';
import { MateriLessonShell } from '../components/MateriLessonShell';
import { lessonStyles } from '../components/lessonStyles';

export function MateriAjarTopik1Screen() {
  const router = useRouter();
  const completedSteps = useProgressStore((s) => s.completedSteps);
  const completeStep = useProgressStore((s) => s.completeStep);
  const isAlreadyCompleted = completedSteps.includes('m1-s1');
  const isGuest = useAuthStore((s) => s.isGuest);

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
    <MateriLessonShell
      step={1}
      breadcrumb="Modul 1 / Materi 1"
      contentStyle={styles.scrollContent}
      keyboardShouldPersistTaps="handled"
      prevLabel="Kembali"
      prevAccessibilityLabel="Kembali ke daftar modul"
      onPrev={() => router.dismissTo('/(tabs)/materi')}
      nextLabel="Lanjut Materi 2"
      nextAccessibilityLabel="Lanjut ke Materi 2"
      onNext={handleCompleteAndFinish}
    >
      <View style={lessonStyles.introduction}>
        <Text style={lessonStyles.topicHeading}>Pengertian &amp; Macam Penerima Radio</Text>
        <Text style={lessonStyles.explanation}>
          Pesawat elektronik yang mengubah gelombang radio menjadi sinyal audio agar dapat didengar telinga manusia.
        </Text>
      </View>

      <ReceiverConceptSection />

      <View style={styles.compareSection}>
        <Text style={lessonStyles.sectionTitle}>2. Ringkasan Straight vs Superheterodyne</Text>
        <Text style={lessonStyles.explanation}>
          Penerima dibedakan berdasarkan sistem penerimaan (langsung/straight dan superheterodyne) serta modulasi (AM dan FM).
        </Text>

        <View style={styles.tableWrapper}>
          <View style={[styles.tableRow, styles.tableHeaderRow]}>
            <View style={styles.colAspect}>
              <Text style={styles.tableHeaderText}>Aspek</Text>
            </View>
            <View style={styles.colSystem}>
              <Text style={[styles.tableHeaderText, styles.centeredText]}>Straight</Text>
            </View>
            <View style={styles.colSystem}>
              <Text style={[styles.tableHeaderText, styles.centeredText]}>Superheterodyne</Text>
            </View>
          </View>
          {RECEIVER_COMPARE_ROWS.map((row) => (
            <View key={row.aspect} style={styles.tableRow}>
              <View style={styles.colAspect}>
                <Text style={styles.cellAspect}>{row.aspect}</Text>
              </View>
              <View style={styles.colSystem}>
                <Text style={[styles.cellBody, styles.centeredText]}>{row.straight}</Text>
              </View>
              <View style={styles.colSystem}>
                <Text style={[styles.cellBody, styles.centeredText]}>{row.superheterodyne}</Text>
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
  compareSection: {
    borderTopWidth: 1,
    borderTopColor: '#e5e5e5',
    paddingTop: 20,
    gap: 12,
  },
  tableWrapper: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    backgroundColor: '#ffffff',
    overflow: 'hidden',
  },
  tableRow: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: '#efeded',
    backgroundColor: '#ffffff',
  },
  tableHeaderRow: {
    borderTopWidth: 0,
    backgroundColor: '#f5f3f3',
  },
  colAspect: {
    flex: 1,
    paddingHorizontal: 10,
    paddingVertical: 10,
    justifyContent: 'center',
  },
  colSystem: {
    flex: 1,
    paddingHorizontal: 8,
    paddingVertical: 10,
    justifyContent: 'center',
    borderLeftWidth: 1,
    borderLeftColor: '#efeded',
  },
  tableHeaderText: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '900',
    color: tokens.colors.text,
  },
  cellAspect: {
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '800',
    color: tokens.colors.text,
  },
  cellBody: {
    fontSize: 11.5,
    lineHeight: 16,
    fontWeight: '600',
    color: tokens.colors.textSecondary,
  },
  centeredText: {
    textAlign: 'center',
  },
  sourceNote: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '600',
    color: '#526049',
  },
});
