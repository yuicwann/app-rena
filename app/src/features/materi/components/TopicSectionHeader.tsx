import React, { useMemo } from 'react';
import { PanResponder, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '@/shared/ui/Text';
import { tokens } from '@/shared/theme/tokens';

export const TOPIC_SECTIONS = [
  { number: 1, label: '1. Diagram Blok', route: '/materi/tahap-1' },
  { number: 2, label: '2. Konversi IF', route: '/materi/tahap-2' },
  { number: 3, label: '3. Limiter', route: '/materi/tahap-3' },
  { number: 4, label: '4. Standar AM', route: '/materi/tahap-4' },
] as const;

export function useTopicSwipe(onPrev?: () => void, onNext?: () => void) {
  return useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, gesture) =>
          Math.abs(gesture.dx) > 24 && Math.abs(gesture.dx) > Math.abs(gesture.dy) * 1.8,
        onPanResponderTerminationRequest: () => true,
        onPanResponderRelease: (_, gesture) => {
          if (gesture.dx < -60 && Math.abs(gesture.dx) > Math.abs(gesture.dy) * 1.5) {
            onNext?.();
          } else if (gesture.dx > 60 && Math.abs(gesture.dx) > Math.abs(gesture.dy) * 1.5) {
            onPrev?.();
          }
        },
      }),
    [onPrev, onNext]
  );
}

export function TopicSectionHeader({
  activeTopic,
  onSelectTopic,
}: {
  activeTopic: 1 | 2 | 3 | 4;
  onSelectTopic: (topicNumber: 1 | 2 | 3 | 4) => void;
}) {
  return (
    <View style={styles.container}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.tabsRow}
      >
        {TOPIC_SECTIONS.map((section) => {
          const selected = section.number === activeTopic;
          return (
            <Pressable
              key={section.number}
              onPress={() => {
                if (!selected) onSelectTopic(section.number);
              }}
              accessibilityRole="tab"
              accessibilityLabel={`Buka Section ${section.label}`}
              accessibilityState={{ selected }}
              style={({ pressed }) => [
                styles.tabChip,
                selected && styles.tabChipActive,
                pressed && !selected && styles.tabPressed,
              ]}
            >
              <Text style={[styles.tabText, selected && styles.tabTextActive]}>
                {section.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
      <Text style={styles.swipeHint}>
        Geser layar kiri atau kanan, atau ketuk section untuk berpindah topik.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
    gap: 6,
  },
  tabsRow: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 2,
  },
  tabChip: {
    minHeight: 44,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: '#f5f3f3',
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabChipActive: {
    backgroundColor: '#d7ffb8',
    borderColor: '#246303',
  },
  tabPressed: {
    opacity: 0.8,
  },
  tabText: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '700',
    color: tokens.colors.textSecondary,
  },
  tabTextActive: {
    color: '#1e5000',
    fontWeight: '800',
  },
  swipeHint: {
    fontSize: 11,
    lineHeight: 16,
    color: '#526049',
    fontWeight: '600',
  },
});
