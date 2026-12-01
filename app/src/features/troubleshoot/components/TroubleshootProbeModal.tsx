import React, { memo, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { tokens } from '@/shared/theme/tokens';
import { Text } from '@/shared/ui/Text';
import { RADIO_BLOCKS, RadioBlockId } from '@/shared/ui/RadioBlockDiagram';
import { TroubleshootCase } from '@/shared/content/schema';
import {
  ComparisonSummary,
  getStatusPill,
} from '../troubleshootHelpers';

interface TroubleshootProbeModalProps {
  visible: boolean;
  onClose: () => void;
  activeProbe: RadioBlockId | null;
  mode: 'AM' | 'FM';
  reading: TroubleshootCase['readings'][string] | undefined;
  comparison: ComparisonSummary | null;
  canMeasureUpstream: boolean;
  onMeasureUpstream: (upstreamId: RadioBlockId) => void;
}

function buildSineWavePath(phase: number): string {
  const parts: string[] = [];
  for (let x = 0; x <= 240; x += 6) {
    const y = 36 - Math.sin((x / 240) * Math.PI * 5 - phase * 2) * 18;
    parts.push(`${x === 0 ? 'M' : 'L'}${x} ${y.toFixed(1)}`);
  }
  return parts.join(' ');
}

function buildNoiseWavePath(phase: number): string {
  const parts: string[] = [];
  for (let x = 0; x <= 240; x += 6) {
    const raw =
      Math.sin(x * 1.15 + phase * 4.2) * 13 +
      Math.cos(x * 0.7 - phase * 3.2) * 9;
    const y = Math.max(10, Math.min(62, 36 + raw));
    parts.push(`${x === 0 ? 'M' : 'L'}${x} ${y.toFixed(1)}`);
  }
  return parts.join(' ');
}

function buildDistortedWavePath(phase: number): string {
  const parts: string[] = [];
  for (let x = 0; x <= 240; x += 5) {
    const raw = 36 - Math.sin((x / 240) * Math.PI * 5 - phase * 1.8) * 26;
    const y = Math.max(13, Math.min(59, raw));
    parts.push(`${x === 0 ? 'M' : 'L'}${x} ${y.toFixed(1)}`);
  }
  return parts.join(' ');
}

function getWaveVisual(
  reading: TroubleshootCase['readings'][string],
  phase: number
): {
  path: string;
  stroke: string;
  canvasBg: string;
  canvasBorder: string;
  caption: string;
} {
  if (reading.status === 'NORMAL') {
    return {
      path: buildSineWavePath(phase),
      stroke: '#2B6C00',
      canvasBg: '#F0FDF4',
      canvasBorder: '#B8ED9F',
      caption: 'Gelombang rapi & stabil',
    };
  }
  if (
    reading.status === 'NOISE_ONLY' ||
    reading.status === 'INTERFERENCE' ||
    reading.scope.includes('noise')
  ) {
    return {
      path: buildNoiseWavePath(phase),
      stroke: '#BA1A1A',
      canvasBg: '#FFF1F2',
      canvasBorder: '#FECDD3',
      caption: 'Gelombang acak (kresek / desis)',
    };
  }
  if (
    reading.status === 'DISTORTED' ||
    reading.status === 'UNEVEN_AMPLITUDE' ||
    reading.status === 'WEAK'
  ) {
    return {
      path: buildDistortedWavePath(phase),
      stroke: '#B45309',
      canvasBg: '#FFFBEB',
      canvasBorder: '#FDE68A',
      caption: 'Gelombang terpotong / lemah',
    };
  }
  return {
    path: 'M0 36 L240 36',
    stroke: reading.status === 'BYPASS' ? '#6F7B64' : '#BA1A1A',
    canvasBg: reading.status === 'BYPASS' ? '#F5F3F3' : '#FFF1F2',
    canvasBorder: reading.status === 'BYPASS' ? '#DBDAD9' : '#FECDD3',
    caption:
      reading.status === 'BYPASS'
        ? 'Blok dilewati pada radio AM'
        : 'Tidak ada gelombang keluar (mati)',
  };
}

export const TroubleshootProbeModal = memo(function TroubleshootProbeModal({
  visible,
  onClose,
  activeProbe,
  reading,
  comparison,
  canMeasureUpstream,
  onMeasureUpstream,
}: TroubleshootProbeModalProps) {
  const isTestEnv = process.env.JEST_WORKER_ID !== undefined;
  const useNativeDriver = Platform.OS !== 'web';
  const [tick, setTick] = useState(0);

  const cardScale = useRef(new Animated.Value(isTestEnv ? 1 : 0.94)).current;
  const cardOpacity = useRef(new Animated.Value(isTestEnv ? 1 : 0)).current;

  useEffect(() => {
    if (!visible || isTestEnv) return;
    const timer = setInterval(() => {
      setTick((prev) => prev + 1);
    }, 120);
    return () => clearInterval(timer);
  }, [visible, isTestEnv]);

  useEffect(() => {
    if (!visible) return;
    if (isTestEnv) {
      cardScale.setValue(1);
      cardOpacity.setValue(1);
      return;
    }

    cardScale.setValue(0.94);
    cardOpacity.setValue(0);

    const enterAnim = Animated.parallel([
      Animated.spring(cardScale, {
        toValue: 1,
        damping: 19,
        stiffness: 240,
        mass: 0.75,
        useNativeDriver,
      }),
      Animated.timing(cardOpacity, {
        toValue: 1,
        duration: 160,
        easing: Easing.out(Easing.cubic),
        useNativeDriver,
      }),
    ]);

    enterAnim.start();
    return () => enterAnim.stop();
  }, [visible, activeProbe, isTestEnv, useNativeDriver, cardScale, cardOpacity]);

  if (!activeProbe || !reading) {
    return null;
  }

  const activeProbeBlock = RADIO_BLOCKS.find((b) => b.id === activeProbe);
  const phase = (tick * 0.3) % (Math.PI * 2);
  const wave = getWaveVisual(reading, phase);
  const outPill = getStatusPill(reading.status);

  const probeX = Number((44 + ((Math.sin(phase * 0.85) + 1) / 2) * 152).toFixed(1));
  const probeY =
    reading.status === 'NORMAL'
      ? Number((36 - Math.sin((probeX / 240) * Math.PI * 5 - phase * 2) * 18).toFixed(1))
      : reading.status === 'LOST' || reading.status === 'BYPASS'
      ? 36
      : Number((36 + Math.sin(phase * 3) * 11).toFixed(1));

  const showUpstreamShortcut =
    !!comparison?.upstreamId &&
    !comparison.upstreamMeasured &&
    canMeasureUpstream;

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      animationType="none"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Tutup hasil pengukuran"
          testID="probe-modal-backdrop"
        />

        <Animated.View
          style={[
            styles.modalCard,
            {
              opacity: cardOpacity,
              transform: [{ scale: cardScale }],
            },
          ]}
        >
          {/* Header: Nama blok yang diuji & status singkat */}
          <View style={styles.headerRow} accessibilityLiveRegion="polite">
            <Text style={styles.heading}>Keluaran {activeProbeBlock?.label}</Text>
            <View
              style={[
                styles.statusPill,
                {
                  backgroundColor: outPill.bg,
                  borderColor: outPill.border,
                },
              ]}
            >
              <Text style={[styles.statusPillText, { color: outPill.text }]}>
                {outPill.label}
              </Text>
            </View>
          </View>

          {/* Kartu Visual Gelombang Sinyal (Playful Classroom Style) */}
          <View
            style={[
              styles.waveCard,
              {
                backgroundColor: wave.canvasBg,
                borderColor: wave.canvasBorder,
              },
            ]}
          >
            <View style={styles.waveCanvas}>
              <Svg
                viewBox="0 0 240 72"
                width="100%"
                height="100%"
                preserveAspectRatio="none"
              >
                <Line
                  x1="0"
                  y1="36"
                  x2="240"
                  y2="36"
                  stroke={wave.canvasBorder}
                  strokeWidth="1.5"
                  strokeDasharray="5 5"
                />
                <Path
                  d={wave.path}
                  stroke={wave.stroke}
                  strokeWidth="3.5"
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <Circle
                  cx={probeX}
                  cy={probeY}
                  r="5.5"
                  fill={wave.stroke}
                  stroke="#FFFFFF"
                  strokeWidth="2"
                />
              </Svg>
            </View>

            <View style={styles.waveFooterRow}>
              <Text style={[styles.waveCaption, { color: wave.stroke }]}>
                {wave.caption}
              </Text>
              <Text style={styles.readingVoltage}>{reading.voltage}</Text>
            </View>
          </View>

          {/* Penjelasan kondisi sinyal yang ramah siswa */}
          <Text style={styles.readingStatusText}>{reading.text}</Text>

          {!!comparison?.note && (
            <View
              style={[
                styles.noteBox,
                comparison.isSuspiciousTransition && styles.noteBoxSuspicious,
              ]}
            >
              <Text
                style={[
                  styles.noteText,
                  comparison.isSuspiciousTransition && styles.noteTextSuspicious,
                ]}
              >
                {comparison.note}
              </Text>
            </View>
          )}

          {showUpstreamShortcut && (
            <Pressable
              onPress={() => onMeasureUpstream(comparison!.upstreamId!)}
              accessibilityRole="button"
              accessibilityLabel={`Ukur blok sebelumnya: ${comparison!.upstreamBlock?.label}`}
              style={({ pressed }) => [
                styles.upstreamShortcutBtn,
                pressed && styles.pressed,
              ]}
            >
              <Ionicons name="pulse" size={15} color="#FFFFFF" />
              <Text style={styles.upstreamShortcutText}>
                Cek blok sebelumnya ({comparison!.upstreamBlock?.label})
              </Text>
            </Pressable>
          )}

          <Text style={styles.outsideHintText}>
            Ketuk di luar kartu untuk menutup
          </Text>
        </Animated.View>
      </View>
    </Modal>
  );
});

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(27, 28, 28, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 22,
  },
  modalCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    borderWidth: 2,
    borderColor: tokens.colors.border,
    borderBottomWidth: 4,
    borderBottomColor: tokens.colors.borderDark,
    padding: 18,
    gap: 12,
    zIndex: 2,
    elevation: 4,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  heading: {
    flex: 1,
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '800',
    color: tokens.colors.text,
  },
  statusPill: {
    borderWidth: 1.5,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: '800',
  },
  waveCard: {
    borderRadius: 16,
    borderWidth: 2,
    padding: 12,
    gap: 8,
  },
  waveCanvas: {
    height: 72,
    width: '100%',
  },
  waveFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  waveCaption: {
    fontSize: 12,
    fontWeight: '700',
    flex: 1,
  },
  readingVoltage: {
    fontSize: 13,
    fontWeight: '800',
    color: tokens.colors.textSecondary,
  },
  readingStatusText: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '700',
    color: tokens.colors.text,
  },
  noteBox: {
    backgroundColor: '#F5F3F3',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  noteBoxSuspicious: {
    backgroundColor: '#FFFBEB',
    borderWidth: 1.5,
    borderColor: '#FDE68A',
  },
  noteText: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '600',
    color: '#3F4A36',
  },
  noteTextSuspicious: {
    color: '#574300',
    fontWeight: '700',
  },
  upstreamShortcutBtn: {
    minHeight: 44,
    borderRadius: 14,
    backgroundColor: '#006590',
    borderBottomWidth: 3,
    borderBottomColor: '#004666',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  upstreamShortcutText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  outsideHintText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6F7B64',
    textAlign: 'center',
    marginTop: 2,
  },
  pressed: {
    transform: [{ translateY: 1 }],
    opacity: 0.9,
  },
});
