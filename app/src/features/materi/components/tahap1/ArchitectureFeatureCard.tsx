import React from 'react';
import { View, StyleSheet } from 'react-native';
import { tokens } from '@/shared/theme/tokens';
import { Text } from '@/shared/ui/Text';
import { FM_ADVANTAGES } from './tahap1Data';

export function ArchitectureFeatureCard() {
  return (
    <View style={styles.card}>
      <Text style={styles.title}>Keunggulan Arsitektur Penerima FM</Text>

      <View style={styles.list}>
        {FM_ADVANTAGES.map((item) => (
          <View key={item.title} style={styles.itemRow}>
            <Text style={styles.itemTextBold}>{item.title}</Text>
            <Text style={styles.itemText}>{item.detail}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderTopWidth: 1,
    borderTopColor: '#dbdad9',
    paddingTop: 24,
    gap: 16,
  },
  title: {
    fontSize: 18,
    lineHeight: 26,
    fontWeight: '800',
    color: tokens.colors.text,
  },
  list: {
    gap: 16,
  },
  itemRow: {
    gap: 4,
  },
  itemText: {
    fontSize: 15,
    lineHeight: 23,
    color: tokens.colors.textSecondary,
  },
  itemTextBold: {
    fontSize: 15,
    lineHeight: 23,
    fontWeight: '700',
    color: tokens.colors.text,
  },
});
