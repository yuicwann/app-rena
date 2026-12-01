import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { tokens } from '@/shared/theme/tokens';
import { Text } from '@/shared/ui/Text';
import { lessonStyles } from '../lessonStyles';
import { TUNING_SYSTEMS } from './tahap1Data';

export function TuningEvolutionSection() {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const current = TUNING_SYSTEMS[selectedIdx] ?? TUNING_SYSTEMS[0]!;

  return (
    <View style={styles.section}>
      <Text style={lessonStyles.sectionTitle}>1. Enam Jenis Sistem Penala (Tuning)</Text>
      <Text style={lessonStyles.explanation}>
        Sistem penala berkembang dalam enam jenis. Ketuk tiap tahap di bawah untuk melihat cara kerja, keunggulan, dan kekurangannya:
      </Text>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.tabsRow}
      >
        {TUNING_SYSTEMS.map((item, idx) => {
          const selected = idx === selectedIdx;
          return (
            <Pressable
              key={item.id}
              onPress={() => setSelectedIdx(idx)}
              style={({ pressed }) => [
                styles.tabChip,
                selected && styles.tabChipActive,
                pressed && lessonStyles.buttonPressed,
              ]}
              accessibilityRole="tab"
              accessibilityLabel={`Pilih sistem penala ${item.shortLabel}`}
              accessibilityState={{ selected }}
            >
              <Text style={[styles.tabText, selected && styles.tabTextActive]}>
                {item.shortLabel}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={styles.detailCard}>
        <View style={styles.detailHeader}>
          <Text style={styles.detailName}>{current.name}</Text>
          <Text style={styles.tagText}>{current.tag}</Text>
        </View>

        <Text style={styles.detailBody}>{current.body}</Text>

        <View style={styles.divider} />

        <View style={styles.proConRow}>
          <View style={styles.proConCol}>
            <Text style={styles.proLabel}>+ Keunggulan</Text>
            <Text style={styles.proConText}>{current.pro}</Text>
          </View>
          <View style={styles.proConCol}>
            <Text style={styles.conLabel}>- Kekurangan</Text>
            <Text style={styles.proConText}>{current.con}</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 12,
  },
  tabsRow: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 2,
  },
  tabChip: {
    minHeight: 44,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabChipActive: {
    backgroundColor: '#2b6c00',
    borderColor: '#2b6c00',
  },
  tabText: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '800',
    color: tokens.colors.textSecondary,
  },
  tabTextActive: {
    color: '#ffffff',
  },
  detailCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    gap: 12,
  },
  detailHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 8,
  },
  detailName: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '900',
    color: tokens.colors.text,
    flexShrink: 1,
  },
  tagText: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '700',
    color: '#526049',
  },
  detailBody: {
    fontSize: 13.5,
    lineHeight: 20,
    color: tokens.colors.textSecondary,
  },
  divider: {
    height: 1,
    backgroundColor: '#efeded',
  },
  proConRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  proConCol: {
    minWidth: 135,
    flexGrow: 1,
    flexBasis: '46%',
    gap: 4,
  },
  proLabel: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '900',
    color: '#246303',
  },
  conLabel: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '900',
    color: '#93000a',
  },
  proConText: {
    fontSize: 12.5,
    lineHeight: 18,
    fontWeight: '600',
    color: tokens.colors.textSecondary,
  },
});
