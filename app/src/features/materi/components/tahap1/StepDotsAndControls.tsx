import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ReceiverMode } from './tahap1Data';

interface StepDotsAndControlsProps {
  totalSteps: number;
  activeIndex: number;
  mode?: ReceiverMode;
  onSelectIndex: (index: number) => void;
  isAutoPlaying: boolean;
  onToggleAuto: () => void;
}

export function StepDotsAndControls({
  totalSteps,
  activeIndex,
  onSelectIndex,
  isAutoPlaying,
  onToggleAuto,
}: StepDotsAndControlsProps) {
  return (
    <View style={styles.container}>
      <View style={styles.dotsRow}>
        {Array.from({ length: totalSteps }, (_, i) => {
          const isActive = i === activeIndex;
          const isDone = i < activeIndex;

          return (
            <Pressable
              key={i}
              onPress={() => onSelectIndex(i)}
              style={styles.dotHitArea}
              accessibilityRole="button"
              accessibilityLabel={`Langkah ${i + 1}`}
              accessibilityState={{ selected: isActive }}
            >
              <View
                style={[
                  styles.dot,
                  isDone && styles.dotDone,
                  isActive && styles.dotActive,
                ]}
              />
            </Pressable>
          );
        })}
      </View>

      <Pressable
        onPress={onToggleAuto}
        style={({ pressed }) => [
          styles.autoButton,
          isAutoPlaying ? styles.autoButtonPlaying : styles.autoButtonPaused,
          pressed && styles.buttonPressed,
        ]}
        accessibilityRole="button"
        accessibilityLabel={isAutoPlaying ? 'Jeda alur sinyal' : 'Putar alur sinyal'}
      >
        <Ionicons
          name={isAutoPlaying ? 'pause' : 'play'}
          size={20}
          color="#ffffff"
          accessible={false}
        />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingTop: 2,
  },
  dotsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 2,
  },
  dotHitArea: {
    minWidth: 24,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#cbd5e1',
  },
  dotDone: {
    backgroundColor: '#a5ed6e',
  },
  dotActive: {
    width: 11,
    height: 11,
    borderRadius: 5.5,
    backgroundColor: '#2b6c00',
  },
  autoButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  autoButtonPlaying: {
    backgroundColor: '#263c49',
  },
  autoButtonPaused: {
    backgroundColor: '#4b4b4b',
  },
  buttonPressed: {
    transform: [{ scale: 0.97 }],
    opacity: 0.92,
  },
});
