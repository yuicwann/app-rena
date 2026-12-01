import React from 'react';
import { StyleSheet, View } from 'react-native';
import { tokens } from '@/shared/theme/tokens';
import { Text } from '@/shared/ui/Text';
import { lessonStyles } from '../lessonStyles';
import { SOURCE_CITATION, STANDARD_FREQ_ROWS, StandardFreqCell } from './tahap2Data';

function TableValueCell({ cell }: { cell: StandardFreqCell }) {
  return (
    <View style={styles.valueCell}>
      <Text style={styles.cellBodyPrimary}>{cell.primary}</Text>
      {!!cell.secondary && <Text style={styles.cellBodySecondary}>{cell.secondary}</Text>}
    </View>
  );
}

export function StandardFrequencyTableSection() {
  return (
    <View style={styles.section}>
      <Text style={lessonStyles.sectionTitle}>4. Standar Frekuensi AM dan FM</Text>
      <Text style={lessonStyles.explanation}>
        Walaupun stasiun radio berganti, frekuensi IF selalu sama sehingga penguat IF cukup ditala sekali untuk satu frekuensi tetap.
      </Text>

      <View style={styles.tableWrapper}>
        <View style={[styles.tableRow, styles.tableHeaderRow]}>
          <View style={styles.colParam}>
            <Text style={styles.tableHeaderText}>Parameter</Text>
          </View>
          <View style={styles.colBand}>
            <Text style={[styles.tableHeaderText, styles.centeredHeader]}>Penerima AM</Text>
          </View>
          <View style={styles.colBand}>
            <Text style={[styles.tableHeaderText, styles.centeredHeader]}>Penerima FM</Text>
          </View>
        </View>
        {STANDARD_FREQ_ROWS.map((row) => (
          <View key={row.parameter} style={styles.tableRow}>
            <View style={styles.colParam}>
              <Text style={styles.cellParam}>{row.parameter}</Text>
            </View>
            <View style={styles.colBand}>
              <TableValueCell cell={row.am} />
            </View>
            <View style={styles.colBand}>
              <TableValueCell cell={row.fm} />
            </View>
          </View>
        ))}
      </View>

      <Text style={styles.sourceNote}>{SOURCE_CITATION}</Text>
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
  colParam: {
    flex: 1,
    paddingHorizontal: 10,
    paddingVertical: 10,
    justifyContent: 'center',
  },
  colBand: {
    flex: 1.05,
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
  centeredHeader: {
    textAlign: 'center',
  },
  cellParam: {
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '800',
    color: tokens.colors.text,
  },
  valueCell: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellBodyPrimary: {
    fontSize: 11.5,
    lineHeight: 16,
    fontWeight: '700',
    color: tokens.colors.textSecondary,
    textAlign: 'center',
  },
  cellBodySecondary: {
    fontSize: 11,
    lineHeight: 15,
    fontWeight: '600',
    color: '#526049',
    textAlign: 'center',
    marginTop: 2,
  },
  sourceNote: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '600',
    color: '#526049',
  },
});
