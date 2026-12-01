import React from 'react';
import { StyleSheet, View } from 'react-native';
import { tokens } from '@/shared/theme/tokens';
import { Text } from '@/shared/ui/Text';
import { lessonStyles } from '../lessonStyles';
import { IF_CONVERSION_STEPS } from './tahap2Data';

export function IfConceptStepsSection() {
  return (
    <View style={styles.section}>
      <Text style={lessonStyles.sectionTitle}>1. Bagaimana IF Terbentuk?</Text>
      <Text style={lessonStyles.explanation}>
        Mixer mencampur dua gelombang berfrekuensi berbeda pada rangkaian tidak linier, lalu Low Pass Filter (LPF) memilih komponen yang dipakai:
      </Text>

      <View style={styles.listCard}>
        {IF_CONVERSION_STEPS.map((step, index) => (
          <View key={step.title} style={[styles.stepRow, index > 0 && styles.stepRowBorder]}>
            <View style={styles.stepBadge}>
              <Text style={styles.stepBadgeText}>{index + 1}</Text>
            </View>
            <View style={styles.stepBodyCol}>
              <Text style={styles.stepTitle}>{step.title}</Text>
              <Text style={styles.stepBody}>{step.body}</Text>
            </View>
          </View>
        ))}
      </View>

      <View style={styles.formulaCard}>
        <View style={styles.formulaRow}>
          <View style={styles.formulaPill}>
            <Text style={styles.formulaHeading}>IF = fo - fs</Text>
          </View>
          <View style={styles.formulaPill}>
            <Text style={styles.formulaHeading}>fo = fs + IF</Text>
          </View>
        </View>
        <Text style={styles.formulaCaption}>
          fs: frekuensi siaran | fo: osilator lokal | IF: frekuensi menengah
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 14,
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
  formulaCard: {
    backgroundColor: '#eefce6',
    borderRadius: 14,
    padding: 14,
    gap: 10,
    borderWidth: 1,
    borderColor: '#cdebb9',
  },
  formulaRow: {
    flexDirection: 'row',
    gap: 10,
  },
  formulaPill: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#cdebb9',
  },
  formulaHeading: {
    fontSize: 14.5,
    lineHeight: 20,
    fontWeight: '900',
    color: '#246303',
  },
  formulaCaption: {
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '600',
    color: '#246303',
    textAlign: 'center',
  },
});
