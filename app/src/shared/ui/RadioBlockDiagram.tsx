import React from 'react';
import { View, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { tokens } from '@/shared/theme/tokens';
import { Text } from './Text';

export const RADIO_BLOCKS = [
  { id: 'ANT', label: 'Antena' },
  { id: 'TUN', label: 'Tuner + Mixer' },
  { id: 'IF', label: 'Penguat IF' },
  { id: 'LIM', label: 'Limiter' },
  { id: 'DET', label: 'Detektor' },
  { id: 'AMP', label: 'Penguat Audio' },
] as const;

export type RadioBlockId = (typeof RADIO_BLOCKS)[number]['id'];

export interface BlockReadingPreview {
  status: string;
  voltage: string;
}

function getBlockSubtitle(id: RadioBlockId, mode: 'AM' | 'FM'): string {
  switch (id) {
    case 'ANT':
      return 'Menangkap gelombang RF dari udara';
    case 'TUN':
      return mode === 'AM'
        ? 'Memilih stasiun & konversi ke IF 455 kHz'
        : 'Memilih stasiun & konversi ke IF 10,7 MHz';
    case 'IF':
      return mode === 'AM'
        ? 'Memperkuat sinyal tetap IF 455 kHz'
        : 'Memperkuat sinyal tetap IF 10,7 MHz';
    case 'LIM':
      return mode === 'AM'
        ? 'Tidak dipakai pada jalur AM'
        : 'Memotong lonjakan noise amplitudo';
    case 'DET':
      return mode === 'AM'
        ? 'Mengambil sinyal audio dari selubung AM'
        : 'Demodulasi variasi frekuensi FM ke audio';
    case 'AMP':
      return 'Menguatkan sinyal suara ke speaker';
  }
}

function getReadingBadge(status: string): {
  label: string;
  bg: string;
  text: string;
} {
  if (status === 'NORMAL') {
    return { label: 'NORMAL', bg: '#D7FFB8', text: '#1E5000' };
  }
  if (status === 'LOST' || status === 'WEAK' || status === 'DISTORTED') {
    return {
      label: status === 'LOST' ? 'HILANG' : 'ABNORMAL',
      bg: '#FFDAD6',
      text: '#93000A',
    };
  }
  if (status === 'BYPASS') {
    return { label: 'BYPASS', bg: '#EFEDED', text: '#526049' };
  }
  return { label: 'DERAU', bg: '#FFFBEA', text: '#92400E' };
}

export function RadioBlockDiagram({
  selected,
  onSelect,
  visited = [],
  mode = 'FM',
  readings,
}: {
  selected: RadioBlockId | null;
  onSelect: (id: RadioBlockId) => void;
  visited?: readonly string[];
  mode?: 'AM' | 'FM';
  readings?: Record<string, BlockReadingPreview>;
}) {
  return (
    <View style={styles.container}>
      {RADIO_BLOCKS.map((block, index) => {
        const isSelected = selected === block.id;
        const isVisited = visited.includes(block.id);
        const isBypassed = block.id === 'LIM' && mode === 'AM';
        const reading = isVisited ? readings?.[block.id] : undefined;
        const badge = reading ? getReadingBadge(reading.status) : null;

        return (
          <React.Fragment key={block.id}>
            {index > 0 && (
              <View style={styles.connectorRow} accessible={false}>
                <View
                  style={[
                    styles.connectorStem,
                    visited.includes(RADIO_BLOCKS[index - 1]!.id) &&
                      styles.connectorStemActive,
                  ]}
                />
                <Ionicons
                  name="chevron-down"
                  size={15}
                  color={
                    visited.includes(RADIO_BLOCKS[index - 1]!.id)
                      ? '#2B6C00'
                      : '#526049'
                  }
                />
              </View>
            )}

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Periksa ${block.label}`}
              accessibilityHint={
                isVisited
                  ? 'Sudah diperiksa'
                  : 'Ketuk untuk memeriksa keluaran sinyal'
              }
              accessibilityState={{ selected: isSelected }}
              onPress={() => onSelect(block.id)}
              style={({ pressed }) => [
                styles.block,
                isBypassed && styles.blockBypassed,
                isVisited && !isSelected && styles.blockVisited,
                isSelected && styles.selected,
                pressed && styles.pressed,
              ]}
            >
              <View
                style={[
                  styles.numberBadge,
                  isSelected && styles.numberBadgeSelected,
                  isVisited && !isSelected && styles.numberBadgeVisited,
                ]}
              >
                <Text
                  style={[
                    styles.numberText,
                    isVisited && !isSelected && styles.numberTextVisited,
                    isSelected && styles.numberTextSelected,
                  ]}
                >
                  {index + 1}
                </Text>
              </View>

              <View style={styles.textCol}>
                <Text style={styles.name}>
                  {block.label}
                  {isBypassed ? ' (dilewati)' : ''}
                </Text>
                <Text style={styles.subtitle}>
                  {getBlockSubtitle(block.id, mode)}
                </Text>

                {reading && badge && (
                  <View style={styles.readingRow}>
                    <View
                      style={[
                        styles.readingBadge,
                        { backgroundColor: badge.bg },
                      ]}
                    >
                      <Text
                        style={[styles.readingBadgeText, { color: badge.text }]}
                      >
                        {badge.label}
                      </Text>
                    </View>
                    <Text style={styles.readingVoltage}>{reading.voltage}</Text>
                  </View>
                )}
              </View>

              {isVisited ? (
                <Ionicons
                  name="checkmark-circle"
                  size={22}
                  color={isSelected ? '#1E5000' : '#2B6C00'}
                />
              ) : (
                <Ionicons name="radio-button-off" size={20} color="#526049" />
              )}
            </Pressable>
          </React.Fragment>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  connectorRow: {
    alignItems: 'center',
    justifyContent: 'center',
    height: 22,
  },
  connectorStem: {
    width: 3,
    height: 8,
    borderRadius: 2,
    backgroundColor: tokens.colors.borderDark,
    marginBottom: -3,
  },
  connectorStemActive: {
    backgroundColor: tokens.colors.primary,
  },
  block: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 60,
    borderRadius: tokens.radii.lg,
    borderWidth: 2,
    borderColor: tokens.colors.border,
    borderBottomWidth: 4,
    borderBottomColor: tokens.colors.borderDark,
    backgroundColor: tokens.colors.surface,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  blockBypassed: {
    backgroundColor: '#F5F3F3',
  },
  blockVisited: {
    borderColor: '#BBF7D0',
    borderBottomColor: '#86EFAC',
  },
  selected: {
    backgroundColor: '#EEFCE6',
    borderColor: '#2B6C00',
    borderBottomColor: '#2B6C00',
  },
  pressed: {
    transform: [{ translateY: 1 }],
    opacity: 0.9,
  },
  numberBadge: {
    width: 32,
    height: 32,
    borderRadius: 12,
    backgroundColor: '#EFEDED',
    alignItems: 'center',
    justifyContent: 'center',
  },
  numberBadgeVisited: {
    backgroundColor: '#D7FFB8',
  },
  numberBadgeSelected: {
    backgroundColor: '#58CC02',
  },
  numberText: {
    color: '#526049',
    fontSize: 13,
    fontWeight: '800',
  },
  numberTextVisited: {
    color: '#1E5000',
  },
  numberTextSelected: {
    color: '#FFFFFF',
  },
  textCol: {
    flex: 1,
    gap: 2,
  },
  name: {
    fontSize: 15,
    fontWeight: '800',
    color: tokens.colors.text,
  },
  subtitle: {
    fontSize: 12,
    lineHeight: 17,
    color: '#526049',
  },
  readingRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  readingBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  readingBadgeText: {
    fontSize: 11,
    fontWeight: '800',
  },
  readingVoltage: {
    fontSize: 12,
    fontWeight: '700',
    color: tokens.colors.text,
  },
});
