import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { tokens } from '@/shared/theme/tokens';
import { Text } from '@/shared/ui/Text';
import { lessonStyles } from '../lessonStyles';
import {
  RECEIVER_FOUR_STAGES,
  RECEIVER_SYSTEMS,
  ReceiverSystemId,
} from './tahap1Data';

export function ReceiverConceptSection() {
  const [systemId, setSystemId] = useState<ReceiverSystemId>('superheterodyne');
  const current = RECEIVER_SYSTEMS[systemId];
  const isSuper = systemId === 'superheterodyne';

  return (
    <View style={styles.section}>
      <Text style={lessonStyles.sectionTitle}>1. Konsep &amp; Macam Penerima Radio</Text>
      <Text style={lessonStyles.explanation}>
        Pesawat elektronik yang mengubah gelombang radio (sinyal modulasi) menjadi sinyal audio yang dapat didengar manusia melalui 4 tahap inti:
      </Text>

      <View style={styles.listCard}>
        {RECEIVER_FOUR_STAGES.map((stage, index) => (
          <View
            key={stage}
            style={[styles.stageRow, index > 0 && styles.stageRowBorder]}
          >
            <View style={styles.stageNumberBadge}>
              <Text style={styles.stageNumberText}>{index + 1}</Text>
            </View>
            <Text style={styles.stageText}>{stage}</Text>
          </View>
        ))}
      </View>

      <View style={styles.switchHeader}>
        <Text style={lessonStyles.controlLabel}>Sistem penerimaan</Text>
        <View style={lessonStyles.modeToggle}>
          <Pressable
            onPress={() => setSystemId('superheterodyne')}
            style={({ pressed }) => [
              styles.switchChip,
              isSuper && styles.switchChipActive,
              pressed && lessonStyles.buttonPressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel="Pilih sistem Superheterodyne"
            accessibilityState={{ selected: isSuper }}
          >
            <Text style={[styles.switchChipText, isSuper && styles.switchChipTextActive]}>
              Superheterodyne
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setSystemId('straight')}
            style={({ pressed }) => [
              styles.switchChip,
              !isSuper && styles.switchChipActive,
              pressed && lessonStyles.buttonPressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel="Pilih sistem Straight"
            accessibilityState={{ selected: !isSuper }}
          >
            <Text style={[styles.switchChipText, !isSuper && styles.switchChipTextActive]}>
              Straight
            </Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.detailCard}>
        <View style={styles.detailTitleRow}>
          <Text style={styles.detailTitle}>{current.title}</Text>
          <View style={styles.statusBadge}>
            <Text style={styles.statusBadgeText}>{current.badge}</Text>
          </View>
        </View>

        <Text style={styles.detailDescription}>{current.description}</Text>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.flowRow}
        >
          {current.flow.map((item, idx) => (
            <React.Fragment key={item}>
              {idx > 0 && <Text style={styles.flowArrow}>{'→'}</Text>}
              <View style={styles.flowPill}>
                <Text style={styles.flowPillText}>{item}</Text>
              </View>
            </React.Fragment>
          ))}
        </ScrollView>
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
  stageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 11,
  },
  stageRowBorder: {
    borderTopWidth: 1,
    borderTopColor: '#efeded',
  },
  stageNumberBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#efeded',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stageNumberText: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '800',
    color: tokens.colors.text,
  },
  stageText: {
    flex: 1,
    fontSize: 13.5,
    lineHeight: 19,
    fontWeight: '600',
    color: tokens.colors.text,
  },
  switchHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginTop: 2,
  },
  switchChip: {
    minHeight: 44,
    paddingHorizontal: 14,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 9,
  },
  switchChipActive: {
    backgroundColor: '#2b6c00',
  },
  switchChipText: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '800',
    color: tokens.colors.textSecondary,
  },
  switchChipTextActive: {
    color: '#ffffff',
  },
  detailCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 14,
    gap: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  detailTitleRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  detailTitle: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '900',
    color: tokens.colors.text,
    flexShrink: 1,
  },
  statusBadge: {
    backgroundColor: '#f5f3f3',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusBadgeText: {
    fontSize: 11,
    lineHeight: 15,
    fontWeight: '800',
    color: '#526049',
  },
  detailDescription: {
    fontSize: 13.5,
    lineHeight: 20,
    color: tokens.colors.textSecondary,
  },
  flowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 2,
  },
  flowPill: {
    backgroundColor: '#f5f3f3',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  flowPillText: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '800',
    color: tokens.colors.text,
  },
  flowArrow: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '800',
    color: '#526049',
  },
});
