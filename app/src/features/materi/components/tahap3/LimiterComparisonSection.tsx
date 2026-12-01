import React from 'react';
import { StyleSheet, View } from 'react-native';
import { tokens } from '@/shared/theme/tokens';
import { Text } from '@/shared/ui/Text';
import { lessonStyles } from '../lessonStyles';
import { LIMITER_COMPARE_ROWS, LIMITER_SOURCE_CITATION } from './tahap3Data';

export function LimiterComparisonSection() {
  return (
    <View style={styles.section}>
      <Text style={lessonStyles.sectionTitle}>3. Kenapa AM Tidak Memakai Limiter?</Text>
      <Text style={lessonStyles.explanation}>
        Pada penerima AM, informasi suara tersimpan pada selubung amplitudo. Jika limiter dipasang sebelum detektor AM, sebagian selubung ikut terpotong sehingga suara menjadi cacat.
      </Text>

      <View style={styles.tableWrapper}>
        <View style={[styles.tableRow, styles.tableHeaderRow]}>
          <View style={styles.colAspect}>
            <Text style={styles.tableHeaderText}>Aspek</Text>
          </View>
          <View style={styles.colBand}>
            <Text style={[styles.tableHeaderText, styles.centeredText]}>Penerima FM</Text>
          </View>
          <View style={styles.colBand}>
            <Text style={[styles.tableHeaderText, styles.centeredText]}>Penerima AM</Text>
          </View>
        </View>
        {LIMITER_COMPARE_ROWS.map((row) => (
          <View key={row.aspect} style={styles.tableRow}>
            <View style={styles.colAspect}>
              <Text style={styles.cellAspect}>{row.aspect}</Text>
            </View>
            <View style={styles.colBand}>
              <Text style={[styles.cellBody, styles.centeredText]}>{row.fm}</Text>
            </View>
            <View style={styles.colBand}>
              <Text style={[styles.cellBody, styles.centeredText]}>{row.am}</Text>
            </View>
          </View>
        ))}
      </View>

      <Text style={styles.sourceNote}>{LIMITER_SOURCE_CITATION}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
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
  colBand: {
    flex: 1,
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
