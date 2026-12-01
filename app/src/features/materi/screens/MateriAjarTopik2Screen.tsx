import React from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuthStore } from '@/store/authStore';
import { useProgressStore } from '@/store/progressStore';
import { tokens } from '@/shared/theme/tokens';
import { Text } from '@/shared/ui/Text';
import { MateriLessonShell } from '../components/MateriLessonShell';
import { lessonStyles } from '../components/lessonStyles';
import { TuningEvolutionSection } from '../components/tahap1/TuningEvolutionSection';
import {
  BLOCK_SOURCE_CITATION,
  TUNING_SUMMARY_ROWS,
} from '../components/tahap1/tahap1Data';

export function MateriAjarTopik2Screen() {
  const router = useRouter();
  const completedSteps = useProgressStore((state) => state.completedSteps);
  const completeStep = useProgressStore((state) => state.completeStep);
  const isGuest = useAuthStore((state) => state.isGuest);
  const isAlreadyCompleted = completedSteps.includes('m1-s2');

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
    <MateriLessonShell
      step={2}
      breadcrumb="Modul 1 / Materi 2"
      contentStyle={styles.scrollContent}
      keyboardShouldPersistTaps="handled"
      prevLabel="Materi 1"
      prevAccessibilityLabel="Kembali ke Materi 1"
      onPrev={() => router.dismissTo('/materi/tahap-1')}
      nextLabel="Lanjut Materi 3"
      nextAccessibilityLabel="Lanjut ke Materi 3"
      onNext={continueToTopic3}
    >
      <View style={lessonStyles.introduction}>
        <Text style={lessonStyles.topicHeading}>Sistem Penala (Tuning)</Text>
        <Text style={lessonStyles.explanation}>
          Sistem penala adalah cara mengambil dan memilih frekuensi stasiun pada radio penerima.
        </Text>
      </View>

      <TuningEvolutionSection />

      <View style={styles.summarySection}>
        <Text style={lessonStyles.sectionTitle}>2. Ringkasan 6 Sistem Penala</Text>
        <Text style={lessonStyles.explanation}>
          Perkembangan penala bergerak dari rangkaian pasif sederhana hingga sistem superheterodyne yang hanya menala osilator lokal:
        </Text>

        <View style={styles.tableWrapper}>
          <View style={[styles.tableRow, styles.tableHeaderRow]}>
            <View style={styles.colName}>
              <Text style={styles.tableHeaderText}>Sistem</Text>
            </View>
            <View style={styles.colFeature}>
              <Text style={styles.tableHeaderText}>Ciri Utama</Text>
            </View>
            <View style={styles.colSel}>
              <Text style={[styles.tableHeaderText, styles.centeredText]}>Selektivitas</Text>
            </View>
          </View>
          {TUNING_SUMMARY_ROWS.map((row) => (
            <View key={row.name} style={styles.tableRow}>
              <View style={styles.colName}>
                <Text style={styles.cellName}>{row.name}</Text>
              </View>
              <View style={styles.colFeature}>
                <Text style={styles.cellBody}>{row.feature}</Text>
              </View>
              <View style={styles.colSel}>
                <Text style={[styles.cellBody, styles.centeredText]}>{row.selectivity}</Text>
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
  summarySection: {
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
  colName: {
    flex: 1,
    paddingHorizontal: 10,
    paddingVertical: 10,
    justifyContent: 'center',
  },
  colFeature: {
    flex: 1.2,
    paddingHorizontal: 8,
    paddingVertical: 10,
    justifyContent: 'center',
    borderLeftWidth: 1,
    borderLeftColor: '#efeded',
  },
  colSel: {
    flex: 0.9,
    paddingHorizontal: 8,
    paddingVertical: 10,
    alignItems: 'center',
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
  cellName: {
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
