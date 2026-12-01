import React from 'react';
import { StyleSheet, View } from 'react-native';
import { tokens } from '@/shared/theme/tokens';
import { Text } from '@/shared/ui/Text';
import { lessonStyles } from '../lessonStyles';
import { LIMITER_CHAIN_BLOCKS, LIMITER_KEY_POINTS } from './tahap3Data';

export function LimiterConceptSection() {
  return (
    <View style={styles.section}>
      <Text style={lessonStyles.sectionTitle}>1. Posisi dan Tugas Limiter</Text>
      <Text style={lessonStyles.explanation}>
        Pada penerima superheterodyne FM, limiter terpasang tepat setelah penguat IF dan sebelum diskriminator:
      </Text>

      <View style={styles.chainCard}>
        <View style={styles.chainRow}>
          {LIMITER_CHAIN_BLOCKS.map((block, index) => (
            <React.Fragment key={block.id}>
              {index > 0 && <Text style={styles.chainArrow}>{'>'}</Text>}
              <View style={[styles.chainBlock, block.highlighted && styles.chainBlockActive]}>
                <Text style={[styles.chainLabel, block.highlighted && styles.chainLabelActive]}>
                  {block.label}
                </Text>
                <Text style={[styles.chainSub, block.highlighted && styles.chainSubActive]}>
                  {block.sub}
                </Text>
              </View>
            </React.Fragment>
          ))}
        </View>
        <Text style={styles.chainNote}>
          Detektor AGC (opsional) mengambil sinyal dari keluaran limiter agar tegangannya tetap stabil.
        </Text>
      </View>

      <View style={styles.listCard}>
        {LIMITER_KEY_POINTS.map((point, index) => (
          <View key={point.title} style={[styles.stepRow, index > 0 && styles.stepRowBorder]}>
            <View style={styles.stepBadge}>
              <Text style={styles.stepBadgeText}>{index + 1}</Text>
            </View>
            <View style={styles.stepBodyCol}>
              <Text style={styles.stepTitle}>{point.title}</Text>
              <Text style={styles.stepBody}>{point.body}</Text>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 14,
  },
  chainCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 14,
    gap: 10,
  },
  chainRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  chainArrow: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '900',
    color: '#526049',
  },
  chainBlock: {
    flexGrow: 1,
    minWidth: 84,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: '#f5f3f3',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    alignItems: 'center',
    gap: 2,
  },
  chainBlockActive: {
    backgroundColor: '#eefce6',
    borderColor: '#2b6c00',
  },
  chainLabel: {
    fontSize: 12.5,
    lineHeight: 17,
    fontWeight: '800',
    color: tokens.colors.text,
    textAlign: 'center',
  },
  chainLabelActive: {
    color: '#246303',
  },
  chainSub: {
    fontSize: 11,
    lineHeight: 15,
    fontWeight: '600',
    color: '#526049',
    textAlign: 'center',
  },
  chainSubActive: {
    color: '#246303',
  },
  chainNote: {
    fontSize: 12.5,
    lineHeight: 18,
    color: tokens.colors.textSecondary,
    textAlign: 'center',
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
});
