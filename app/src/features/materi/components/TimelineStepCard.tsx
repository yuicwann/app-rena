import React from 'react';
import { View, StyleSheet, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { tokens } from '@/shared/theme/tokens';
import { Text } from '@/shared/ui/Text';
import { DuoCard } from '@/shared/ui/DuoCard';
import { DuoBadge } from '@/shared/ui/DuoBadge';
import { DuoButton } from '@/shared/ui/DuoButton';
import { MateriSubTopic, TimelineStepItem } from '../types/dashboard';

export interface TimelineStepCardProps {
  step: TimelineStepItem;
  onPressAction?: () => void;
  isGuestLocked?: boolean;
  completedTopicIds?: readonly string[];
  nextTopicId?: string;
  onSelectTopic?: (topicIndex: number) => void;
}

function getStageTag(step: TimelineStepItem): string {
  if (step.type === 'material') {
    return `TAHAP ${step.stepNumber} : MATERI AJAR`;
  }
  if (step.type === 'practical') {
    return `TAHAP ${step.stepNumber} : SIMULASI ALUR SINYAL`;
  }
  if (step.type === 'troubleshoot') {
    return `TAHAP ${step.stepNumber} : TROUBLESHOOTING`;
  }
  return `TAHAP ${step.stepNumber} : EVALUASI & KUIS`;
}

function MateriList({
  topics,
  completedTopicIds,
  nextTopicId,
  isGuestLocked,
  onSelectTopic,
}: {
  topics: readonly MateriSubTopic[];
  completedTopicIds: readonly string[];
  nextTopicId?: string;
  isGuestLocked: boolean;
  onSelectTopic?: (topicIndex: number) => void;
}) {
  return (
    <View style={styles.topicList}>
      {topics.map((topic, index) => {
        const isDone = !isGuestLocked && completedTopicIds.includes(topic.id);
        const isNext = !isGuestLocked && topic.id === nextTopicId;
        const canOpen = isGuestLocked || isDone || isNext;

        return (
          <Pressable
            key={topic.id}
            disabled={!canOpen}
            onPress={() => onSelectTopic?.(index)}
            accessibilityRole="button"
            accessibilityLabel={`${topic.title}${isDone ? ', selesai' : !canOpen ? ', terkunci' : ''}`}
            accessibilityState={{ disabled: !canOpen }}
            style={({ pressed }) => [
              styles.topicRow,
              isNext && styles.topicRowNext,
              isDone && styles.topicRowDone,
              !canOpen && styles.topicRowLocked,
              pressed && canOpen && styles.cardPressed,
            ]}
          >
            <View
              style={[
                styles.topicNumberCircle,
                isDone && styles.topicNumberDone,
                isNext && styles.topicNumberNext,
              ]}
            >
              <Text
                style={[
                  styles.topicNumberText,
                  (isDone || isNext) && styles.topicNumberTextActive,
                ]}
              >
                {isDone ? '\u2713' : topic.topicNumber}
              </Text>
            </View>

            <Text style={styles.topicTitle}>{topic.title}</Text>

            <Ionicons
              name={canOpen && !isGuestLocked ? 'chevron-forward' : 'lock-closed-outline'}
              size={18}
              color={isDone || isNext ? '#246303' : '#526049'}
            />
          </Pressable>
        );
      })}
    </View>
  );
}

export function TimelineStepCard({
  step,
  onPressAction,
  isGuestLocked = false,
  completedTopicIds = [],
  nextTopicId,
  onSelectTopic,
}: TimelineStepCardProps) {
  const isCompleted = !isGuestLocked && step.status === 'completed';
  const isActive = !isGuestLocked && step.status === 'active';

  // 1. ACTIVE STEP: Primary Focal Point
  if (isActive) {
    return (
      <DuoCard variant="active" style={styles.activeCard}>
        <View style={styles.cardHeader}>
          <Text style={styles.activePillText}>{getStageTag(step)}</Text>
        </View>

        <Text variant="titleSmall" style={styles.activeTitle}>
          {step.title}
        </Text>

        <Text variant="bodySmall" style={styles.activeDescription}>
          {step.description}
        </Text>

        {step.topics && (
          <MateriList
            topics={step.topics}
            completedTopicIds={completedTopicIds}
            nextTopicId={nextTopicId}
            isGuestLocked={isGuestLocked}
            onSelectTopic={onSelectTopic}
          />
        )}

        <View style={styles.activeButtonWrapper}>
          <DuoButton
            label={step.buttonLabel ?? 'Lanjut Belajar'}
            variant="green"
            size="medium"
            icon={<Ionicons name="play" size={16} color="#FFFFFF" />}
            onPress={() => onPressAction?.()}
          />
        </View>
      </DuoCard>
    );
  }

  // 2. COMPLETED STEP: Clean, Rewarded, and Accessible for Review
  if (isCompleted) {
    const scoreBadgeLabel =
      step.score !== undefined
        ? step.type === 'troubleshoot'
          ? `${step.score}/3 Bintang`
          : `Nilai ${step.score}`
        : undefined;

    return (
      <DuoCard variant="default" style={styles.completedCard}>
        <Pressable
          onPress={() => onPressAction?.()}
          style={({ pressed }) => [styles.completedPressable, pressed && styles.cardPressed]}
          accessibilityRole="button"
          accessibilityLabel={`Tahap ${step.stepNumber} selesai: ${step.title}`}
        >
          <View style={styles.completedHeader}>
            <Text style={styles.completedTag}>
              TAHAP {step.stepNumber} : SELESAI
            </Text>
            {scoreBadgeLabel && (
              <DuoBadge
                label={scoreBadgeLabel}
                variant="greenWash"
                textStyle={styles.scoreText}
              />
            )}
          </View>

          <View style={styles.completedContentRow}>
            <Text style={styles.completedTitle}>{step.title}</Text>
            <Ionicons name="chevron-forward" size={18} color="#246303" />
          </View>
        </Pressable>

        {step.topics && (
          <MateriList
            topics={step.topics}
            completedTopicIds={completedTopicIds}
            nextTopicId={nextTopicId}
            isGuestLocked={isGuestLocked}
            onSelectTopic={onSelectTopic}
          />
        )}
      </DuoCard>
    );
  }

  // 3. LOCKED STEP (or GUEST LOCKED): Strictly locked until prerequisite stage is completed
  const canPressLocked = isGuestLocked && !!onPressAction;

  return (
    <DuoCard variant="default" style={styles.lockedCard}>
      <Pressable
        onPress={canPressLocked ? () => onPressAction?.() : undefined}
        disabled={!canPressLocked}
        accessibilityRole="button"
        accessibilityLabel={`Tahap ${step.stepNumber} terkunci: ${step.title}`}
        accessibilityState={{ disabled: !canPressLocked }}
        style={({ pressed }) => [styles.lockedPressable, pressed && canPressLocked && styles.cardPressed]}
      >
        <View style={styles.lockedHeader}>
          <Text style={styles.lockedTag}>{getStageTag(step)}</Text>
          <Ionicons name="lock-closed" size={14} color="#526049" />
        </View>

        <Text style={styles.lockedTitle}>{step.title}</Text>

        <Text style={styles.lockedDescription} numberOfLines={2}>
          {step.description}
        </Text>
      </Pressable>

      {step.topics && (
        <MateriList
          topics={step.topics}
          completedTopicIds={completedTopicIds}
          nextTopicId={nextTopicId}
          isGuestLocked={isGuestLocked}
          onSelectTopic={onSelectTopic}
        />
      )}

      {isGuestLocked ? (
        <Text style={styles.lockedConditionAmber}>
          Masuk akun kelas untuk membuka tahap ini
        </Text>
      ) : (
        step.conditionText && (
          <View style={styles.lockedFooter}>
            <Text style={styles.lockedCondition}>{step.conditionText}</Text>
          </View>
        )
      )}
    </DuoCard>
  );
}

const styles = StyleSheet.create({
  activeCard: {
    flex: 1,
    padding: tokens.spacing.md,
    gap: 8,
    borderWidth: 2,
    borderColor: tokens.colors.primary,
    backgroundColor: '#FFFFFF',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2,
  },
  activePillText: {
    fontSize: 11,
    fontWeight: '900',
    color: tokens.colors.primaryDarkText,
    letterSpacing: 0.4,
  },
  activeTitle: {
    fontSize: 16,
    fontWeight: '800',
    lineHeight: 22,
    color: tokens.colors.text,
  },
  activeDescription: {
    fontSize: 13,
    lineHeight: 19,
    color: tokens.colors.textSecondary,
  },
  activeButtonWrapper: {
    marginTop: 4,
  },
  topicList: {
    gap: 8,
    marginTop: 4,
  },
  topicRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 48,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: tokens.radii.md,
    borderWidth: 1.5,
    borderColor: tokens.colors.border,
    backgroundColor: '#FBF9F9',
  },
  topicRowNext: {
    borderColor: tokens.colors.primary,
    backgroundColor: '#EEFCE6',
  },
  topicRowDone: {
    borderColor: '#BBF7D0',
    backgroundColor: '#FFFFFF',
  },
  topicRowLocked: {
    backgroundColor: '#F5F3F3',
  },
  topicNumberCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#EFEDED',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topicNumberDone: {
    backgroundColor: '#58CC02',
  },
  topicNumberNext: {
    backgroundColor: '#58CC02',
  },
  topicNumberText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#526049',
  },
  topicNumberTextActive: {
    color: '#FFFFFF',
  },
  topicTitle: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '800',
    color: tokens.colors.text,
  },
  completedCard: {
    flex: 1,
    padding: tokens.spacing.md,
    gap: 10,
    backgroundColor: '#FFFFFF',
  },
  completedPressable: {
    gap: 4,
  },
  completedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  completedTag: {
    fontSize: 11,
    fontWeight: '900',
    color: tokens.colors.primaryDarkText,
    letterSpacing: 0.4,
  },
  scoreText: {
    fontSize: 11,
    fontWeight: '900',
  },
  completedContentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: tokens.spacing.sm,
  },
  completedTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: '800',
    color: tokens.colors.text,
  },
  lockedCard: {
    flex: 1,
    backgroundColor: '#F8F9FA',
    borderRadius: tokens.radii.lg,
    paddingVertical: 12,
    paddingHorizontal: tokens.spacing.md,
    borderWidth: 1.5,
    borderColor: tokens.colors.border,
    borderBottomWidth: 3,
    borderBottomColor: tokens.colors.borderDark,
    gap: 8,
  },
  lockedPressable: {
    gap: 4,
  },
  cardPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.99 }],
  },
  lockedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  lockedTag: {
    fontSize: 11,
    fontWeight: '800',
    color: '#526049',
    letterSpacing: 0.3,
    flex: 1,
  },
  lockedTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: tokens.colors.textSecondary,
  },
  lockedDescription: {
    fontSize: 12,
    lineHeight: 18,
    color: '#526049',
  },
  lockedFooter: {
    gap: 2,
    marginTop: 2,
  },
  lockedCondition: {
    fontSize: 12,
    color: '#526049',
    fontWeight: '600',
  },
  lockedConditionAmber: {
    fontSize: 12,
    color: '#92400E',
    fontWeight: '700',
    marginTop: 2,
  },
});
