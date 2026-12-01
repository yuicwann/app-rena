import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { tokens } from '@/shared/theme/tokens';
import { Text } from '@/shared/ui/Text';
import { lessonStyles } from '../lessonStyles';
import { IfBand, WORKED_EXAMPLES } from './tahap2Data';

interface WorkedExamplesSectionProps {
  activeBand: IfBand;
  activeFs: number;
  onLoadExample: (band: IfBand, fs: number) => void;
}

export function WorkedExamplesSection({
  activeBand,
  activeFs,
  onLoadExample,
}: WorkedExamplesSectionProps) {
  return (
    <View style={styles.section}>
      <Text style={lessonStyles.sectionTitle}>3. Contoh Hitung di Buku</Text>
      <Text style={lessonStyles.explanation}>
        Lihat dua contoh hitungan AM dan FM berikut, lalu ketuk tombolnya untuk mencoba angkanya di simulasi:
      </Text>

      <View style={styles.cardsColumn}>
        {WORKED_EXAMPLES.map((item) => {
          const isLoaded = activeBand === item.band && activeFs === item.fs;
          return (
            <View key={item.id} style={styles.card}>
              <Text style={styles.cardTitle}>{item.title}</Text>
              <Text style={styles.cardSummary}>{item.summary}</Text>
              <Pressable
                onPress={() => onLoadExample(item.band, item.fs)}
                style={({ pressed }) => [
                  styles.loadButton,
                  isLoaded && styles.loadButtonActive,
                  pressed && lessonStyles.buttonPressed,
                ]}
                accessibilityRole="button"
                accessibilityLabel={item.buttonLabel}
                accessibilityState={{ selected: isLoaded }}
              >
                <Text style={styles.loadButtonText}>
                  {isLoaded ? 'Sedang aktif di simulasi' : item.buttonLabel}
                </Text>
              </Pressable>
            </View>
          );
        })}
      </View>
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
  cardsColumn: {
    gap: 12,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 14,
    gap: 10,
  },
  cardTitle: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '800',
    color: tokens.colors.text,
  },
  cardSummary: {
    fontSize: 13.5,
    lineHeight: 20,
    color: tokens.colors.textSecondary,
  },
  loadButton: {
    minHeight: 44,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2b6c00',
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadButtonActive: {
    backgroundColor: '#eefce6',
  },
  loadButtonText: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '800',
    color: '#246303',
  },
});
