import React, { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { tokens } from '@/shared/theme/tokens';
import { Text } from '@/shared/ui/Text';
import { RADIO_BLOCKS, RadioBlockId } from '@/shared/ui/RadioBlockDiagram';
import { TroubleshootCase } from '@/shared/content/schema';
import { getStatusPill, TroubleshootPhase } from '../troubleshootHelpers';

export type { TroubleshootPhase };

interface TroubleshootBlockGridProps {
  phase: TroubleshootPhase;
  onBackToMeasure?: () => void;
  onProceedToDiagnose?: () => void;
  activeProbe: RadioBlockId | null;
  suspect: RadioBlockId | null;
  measured: readonly RadioBlockId[];
  activeMeasuredCount: number;
  measurableTotal: number;
  canProceedToDiagnose: boolean;
  disabledAll?: boolean;
  wrongBlocks?: readonly RadioBlockId[];
  activeWrongBlock?: RadioBlockId | null;
  solvedBlock?: RadioBlockId | null;
  mode: 'AM' | 'FM';
  readings: TroubleshootCase['readings'];
  onBlockPress: (id: RadioBlockId) => void;
}

const BLOCK_ICONS: Record<RadioBlockId, React.ComponentProps<typeof Ionicons>['name']> = {
  ANT: 'radio-outline',
  TUN: 'options-outline',
  IF: 'pulse-outline',
  LIM: 'cut-outline',
  DET: 'analytics-outline',
  AMP: 'volume-high-outline',
};

export const TroubleshootBlockGrid = memo(function TroubleshootBlockGrid({
  phase,
  onBackToMeasure,
  onProceedToDiagnose,
  activeProbe,
  suspect,
  measured,
  activeMeasuredCount,
  measurableTotal,
  canProceedToDiagnose,
  disabledAll = false,
  wrongBlocks = [],
  activeWrongBlock = null,
  solvedBlock = null,
  mode,
  readings,
  onBlockPress,
}: TroubleshootBlockGridProps) {
  const isMeasurePhase = phase === 'measure';
  const isDiagnosePhase = phase === 'diagnose';

  return (
    <View style={styles.section}>
      <View style={styles.stepperBar}>
        {isDiagnosePhase ? (
          <Pressable
            onPress={onBackToMeasure}
            disabled={disabledAll}
            accessibilityRole="button"
            accessibilityLabel="Kembali ke langkah 1: Ukur Sinyal"
            accessibilityState={{ disabled: disabledAll }}
            style={({ pressed }) => [
              styles.stepPill,
              styles.stepPillDone,
              pressed && !disabledAll && styles.pressed,
            ]}
          >
            <Ionicons name="checkmark-circle" size={16} color="#1E5000" />
            <Text style={styles.stepPillTextDone}>1. Ukur Sinyal</Text>
          </Pressable>
        ) : (
          <View style={[styles.stepPill, styles.stepPillMeasureActive]}>
            <Text style={styles.stepPillTextActive}>1. Ukur Sinyal</Text>
          </View>
        )}

        <Ionicons
          name="chevron-forward"
          size={16}
          color={isDiagnosePhase ? '#2B6C00' : '#6F7B64'}
        />

        {!isDiagnosePhase && canProceedToDiagnose && onProceedToDiagnose ? (
          <Pressable
            onPress={onProceedToDiagnose}
            disabled={disabledAll}
            accessibilityRole="button"
            accessibilityLabel="Lanjut ke langkah 2: Pilih Biang"
            accessibilityState={{ disabled: disabledAll }}
            style={({ pressed }) => [
              styles.stepPill,
              styles.stepPillReady,
              pressed && !disabledAll && styles.pressed,
            ]}
          >
            <Text style={[styles.stepPillText, styles.stepPillTextReady]}>
              2. Pilih Biang
            </Text>
          </Pressable>
        ) : (
          <View
            style={[
              styles.stepPill,
              isDiagnosePhase ? styles.stepPillDiagnoseActive : styles.stepPillLocked,
            ]}
          >
            {isDiagnosePhase && <Ionicons name="locate" size={16} color="#FFFFFF" />}
            <Text
              style={[
                styles.stepPillText,
                isDiagnosePhase ? styles.stepPillTextActive : styles.stepPillTextLocked,
              ]}
            >
              2. Pilih Biang
            </Text>
          </View>
        )}
      </View>

      <View style={styles.headerRow}>
        <Text style={styles.instructionHint}>
          {isMeasurePhase
            ? 'Ketuk blok di bawah untuk mengukur sinyalnya:'
            : 'Pilih blok terukur sebagai biang kerok, atau ketuk blok lain untuk mengukurnya dulu:'}
        </Text>
        <View style={styles.countBadge}>
          <Text style={styles.countBadgeText}>
            {activeMeasuredCount}/{measurableTotal} Diukur
          </Text>
        </View>
      </View>

      <View style={styles.grid}>
        {RADIO_BLOCKS.map((block, index) => {
          const isProbed = measured.includes(block.id);
          const isBypassed = block.id === 'LIM' && mode === 'AM';
          const isSolved = solvedBlock === block.id;
          const isActiveWrong = !isSolved && activeWrongBlock === block.id;
          const isWrong = !isSolved && (isActiveWrong || wrongBlocks.includes(block.id));
          const isSuspect = isDiagnosePhase && suspect === block.id;
          const isActiveProbe = activeProbe === block.id && !isSuspect;
          const isUnmeasuredInDiagnose =
            isDiagnosePhase && !isProbed && !isBypassed && !isWrong && !solvedBlock;
          const isBlockedInDiagnose =
            isDiagnosePhase && (isBypassed || isWrong || !!solvedBlock);
          const isCardDisabled = disabledAll || isBlockedInDiagnose;
          const reading = isProbed ? readings[block.id] : undefined;
          const pill = reading ? getStatusPill(reading.status) : null;

          return (
            <Pressable
              key={block.id}
              onPress={() => onBlockPress(block.id)}
              disabled={isCardDisabled}
              accessibilityRole="button"
              accessibilityLabel={
                isMeasurePhase
                  ? `Ukur ${block.label}`
                  : isUnmeasuredInDiagnose
                  ? `Ukur ${block.label} dulu`
                  : `Pilih ${block.label} sebagai biang kerok`
              }
              accessibilityState={{
                selected: isSuspect || isActiveProbe,
                disabled: isCardDisabled,
              }}
              style={({ pressed }) => [
                styles.blockCard,
                isBypassed && !isProbed && !isSuspect && styles.blockCardBypass,
                isProbed && !isSuspect && !isWrong && !isSolved && styles.blockCardProbed,
                isActiveProbe && !isWrong && !isSolved && styles.blockCardActiveProbe,
                isSuspect && !isWrong && !isSolved && styles.blockCardSuspect,
                isUnmeasuredInDiagnose && styles.blockCardUnmeasuredDiagnose,
                isBlockedInDiagnose && !isWrong && !isSolved && styles.blockCardLocked,
                isWrong && styles.blockCardWrong,
                isActiveWrong && styles.blockCardActiveWrong,
                isSolved && styles.blockCardSolved,
                pressed && !isCardDisabled && styles.pressed,
              ]}
            >
              {isSolved ? (
                <View style={[styles.suspectBadge, styles.solvedBadge]}>
                  <Ionicons name="checkmark-circle" size={12} color="#FFFFFF" />
                  <Text style={styles.suspectBadgeText}>BENAR</Text>
                </View>
              ) : isWrong ? (
                <View style={[styles.suspectBadge, styles.wrongBadge]}>
                  <Ionicons name="warning" size={12} color="#FFFFFF" />
                  <Text style={styles.suspectBadgeText}>SALAH</Text>
                </View>
              ) : (
                isSuspect && (
                  <View style={styles.suspectBadge}>
                    <Ionicons name="locate" size={12} color="#FFFFFF" />
                    <Text style={styles.suspectBadgeText}>TERSANGKA</Text>
                  </View>
                )
              )}

              <View style={styles.cardTopRow}>
                <View
                  style={[
                    styles.iconCircle,
                    isUnmeasuredInDiagnose && styles.iconCircleUnmeasured,
                    isProbed &&
                      !isSuspect &&
                      !isWrong &&
                      !isSolved &&
                      !isBlockedInDiagnose &&
                      styles.iconCircleProbed,
                    isSuspect && !isWrong && !isSolved && styles.iconCircleSuspect,
                    isWrong && styles.iconCircleWrong,
                    isSolved && styles.iconCircleSolved,
                  ]}
                >
                  <Ionicons
                    name={
                      isSolved
                        ? 'checkmark'
                        : isWrong
                        ? 'close'
                        : isSuspect
                        ? 'locate'
                        : isBypassed && isDiagnosePhase
                        ? 'return-down-forward-outline'
                        : BLOCK_ICONS[block.id]
                    }
                    size={17}
                    color={
                      isSolved ||
                      isWrong ||
                      isSuspect ||
                      (isProbed && !isBlockedInDiagnose)
                        ? '#FFFFFF'
                        : isUnmeasuredInDiagnose
                        ? '#006590'
                        : '#526049'
                    }
                  />
                </View>

                <View style={styles.cardRightTop}>
                  {isSolved ? (
                    <View style={[styles.suspectTargetCircle, styles.solvedTargetCircle]}>
                      <Ionicons name="checkmark" size={12} color="#FFFFFF" />
                    </View>
                  ) : isWrong ? (
                    <View style={[styles.suspectTargetCircle, styles.wrongTargetCircle]}>
                      <Ionicons name="close" size={12} color="#FFFFFF" />
                    </View>
                  ) : (
                    isSuspect && (
                      <View style={styles.suspectTargetCircle}>
                        <Ionicons name="flag" size={12} color="#FFFFFF" />
                      </View>
                    )
                  )}
                  <View style={styles.blockNumBadge}>
                    <Text style={styles.blockNumText}>BLOK {index + 1}</Text>
                  </View>
                </View>
              </View>

              <Text
                style={[
                  styles.blockTitle,
                  isWrong && styles.blockTitleWrong,
                  isSolved && styles.blockTitleSolved,
                ]}
              >
                {block.label}
                {isBypassed ? ' (AM bypass)' : ''}
              </Text>

              {reading && pill ? (
                <View style={styles.readingMeta}>
                  <View
                    style={[
                      styles.statusPill,
                      {
                        backgroundColor: pill.bg,
                        borderColor: pill.border,
                      },
                    ]}
                  >
                    <Text style={[styles.statusPillText, { color: pill.text }]}>
                      {pill.label}
                    </Text>
                  </View>
                  <Text style={styles.voltageText}>
                    {isBypassed && isDiagnosePhase
                      ? 'Dilewati pada mode AM'
                      : reading.voltage}
                  </Text>
                </View>
              ) : isBypassed && isDiagnosePhase ? (
                <Text style={styles.unmeasuredText}>Dilewati pada mode AM</Text>
              ) : isUnmeasuredInDiagnose ? (
                <View style={styles.unmeasuredActionCol}>
                  <Text style={styles.unmeasuredText}>Belum diukur</Text>
                  <View style={styles.unmeasuredActionRow}>
                    <Ionicons name="pulse-outline" size={12} color="#006590" />
                    <Text style={styles.measurePromptText}>Ketuk untuk ukur dulu</Text>
                  </View>
                </View>
              ) : (
                <Text style={styles.measurePromptText}>Ketuk untuk ukur</Text>
              )}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  section: {
    gap: 10,
  },
  stepperBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 2,
    borderColor: tokens.colors.border,
    padding: 6,
    gap: 6,
  },
  stepPill: {
    flex: 1,
    minHeight: 44,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  stepPillMeasureActive: {
    backgroundColor: '#006590',
    borderBottomWidth: 3,
    borderBottomColor: '#004666',
  },
  stepPillDone: {
    backgroundColor: '#D7FFB8',
    borderWidth: 1.5,
    borderColor: '#58CC02',
    borderBottomWidth: 3,
    borderBottomColor: '#46A302',
  },
  stepPillDiagnoseActive: {
    backgroundColor: '#B45309',
    borderBottomWidth: 3,
    borderBottomColor: '#92400E',
  },
  stepPillReady: {
    backgroundColor: '#FFFBEB',
    borderWidth: 1.5,
    borderColor: '#F59E0B',
    borderBottomWidth: 3,
    borderBottomColor: '#B45309',
  },
  stepPillLocked: {
    backgroundColor: '#F5F3F3',
    borderWidth: 1.5,
    borderColor: tokens.colors.border,
  },
  stepPillText: {
    fontSize: 12,
    fontWeight: '800',
    textAlign: 'center',
    flexShrink: 1,
  },
  stepPillTextActive: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
    textAlign: 'center',
    flexShrink: 1,
  },
  stepPillTextDone: {
    fontSize: 12,
    fontWeight: '800',
    color: '#1E5000',
    textAlign: 'center',
    flexShrink: 1,
  },
  stepPillTextReady: {
    color: '#92400E',
  },
  stepPillTextLocked: {
    color: '#526049',
  },
  headerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 2,
  },
  instructionHint: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '700',
    color: '#526049',
  },
  countBadge: {
    backgroundColor: tokens.colors.secondaryLight,
    borderWidth: 1,
    borderColor: '#BAE6FD',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  countBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#006590',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  blockCard: {
    flexBasis: '47%',
    flexGrow: 1,
    minHeight: 112,
    backgroundColor: tokens.colors.surface,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: tokens.colors.border,
    borderBottomWidth: 4,
    borderBottomColor: tokens.colors.borderDark,
    padding: 12,
    gap: 8,
    position: 'relative',
  },
  blockCardBypass: {
    backgroundColor: '#F5F3F3',
  },
  blockCardProbed: {
    borderColor: tokens.colors.secondary,
    borderBottomColor: tokens.colors.secondaryDark,
    backgroundColor: '#F0F9FF',
  },
  blockCardActiveProbe: {
    borderColor: '#0284C7',
    borderBottomColor: '#0369A1',
    backgroundColor: '#E0F2FE',
  },
  blockCardSuspect: {
    borderColor: '#F59E0B',
    borderBottomColor: '#B45309',
    backgroundColor: '#FFFBEB',
  },
  blockCardUnmeasuredDiagnose: {
    backgroundColor: '#FFFFFF',
    borderColor: '#94A3B8',
    borderBottomWidth: 2,
    borderBottomColor: '#94A3B8',
    borderStyle: 'dashed',
  },
  blockCardLocked: {
    backgroundColor: '#F5F3F3',
    borderColor: tokens.colors.border,
    borderBottomColor: tokens.colors.borderDark,
    opacity: 0.68,
  },
  blockCardWrong: {
    borderColor: '#BA1A1A',
    borderBottomColor: '#93000A',
    backgroundColor: '#FFF1F2',
  },
  blockCardActiveWrong: {
    backgroundColor: '#FFDAD6',
  },
  blockCardSolved: {
    borderColor: '#58CC02',
    borderBottomColor: '#46A302',
    backgroundColor: '#D7FFB8',
  },
  suspectBadge: {
    position: 'absolute',
    top: -11,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#B45309',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 9999,
  },
  wrongBadge: {
    backgroundColor: '#BA1A1A',
  },
  solvedBadge: {
    backgroundColor: '#58CC02',
  },
  suspectBadgeText: {
    fontSize: 10,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  cardRightTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  iconCircle: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCircleUnmeasured: {
    backgroundColor: '#F0F9FF',
  },
  iconCircleProbed: {
    backgroundColor: '#006590',
  },
  iconCircleSuspect: {
    backgroundColor: '#B45309',
  },
  iconCircleWrong: {
    backgroundColor: '#BA1A1A',
  },
  iconCircleSolved: {
    backgroundColor: '#58CC02',
  },
  suspectTargetCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#B45309',
    alignItems: 'center',
    justifyContent: 'center',
  },
  wrongTargetCircle: {
    backgroundColor: '#BA1A1A',
  },
  solvedTargetCircle: {
    backgroundColor: '#58CC02',
  },
  blockNumBadge: {
    backgroundColor: '#F1F5F9',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  blockNumText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#526049',
  },
  blockTitle: {
    fontSize: 14,
    lineHeight: 19,
    fontWeight: '800',
    color: tokens.colors.text,
  },
  blockTitleWrong: {
    color: '#93000A',
  },
  blockTitleSolved: {
    color: '#1E5000',
  },
  readingMeta: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: 4,
  },
  unmeasuredActionCol: {
    gap: 3,
  },
  unmeasuredActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statusPill: {
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  statusPillText: {
    fontSize: 10,
    fontWeight: '900',
  },
  voltageText: {
    fontSize: 11,
    fontWeight: '700',
    color: tokens.colors.textSecondary,
    flexShrink: 1,
  },
  measurePromptText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#006590',
    flexShrink: 1,
  },
  unmeasuredText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#526049',
  },
  pressed: {
    transform: [{ translateY: 1 }],
    opacity: 0.92,
  },
});
