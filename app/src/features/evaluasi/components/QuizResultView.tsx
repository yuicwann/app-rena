import React, { useEffect, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import type { QuizQuestion } from '@/shared/content/schema';
import { useReducedMotion } from '@/shared/hooks/useReducedMotion';
import { tokens } from '@/shared/theme/tokens';
import { Text } from '@/shared/ui/Text';
import { PASS_SCORE, QuizGradeResult } from '../gradeQuiz';

export type BunnyScoreMood = 'happy' | 'encouraging' | 'sad';

export function getBunnyMoodForScore(score: number): {
  mood: BunnyScoreMood;
  label: string;
  caption: string;
} {
  if (score >= PASS_SCORE) {
    return {
      mood: 'happy',
      label: 'Maskot kelinci senang',
      caption: 'Mantap! Sinyalmu jernih!',
    };
  }
  if (score >= 50) {
    return {
      mood: 'encouraging',
      label: 'Maskot kelinci menyemangati',
      caption: 'Sedikit lagi lulus target!',
    };
  }
  return {
    mood: 'sad',
    label: 'Maskot kelinci sedih',
    caption: 'Yuk pelajari pembahasannya dulu!',
  };
}

function QuizBunnyMascot({ score }: { score: number }) {
  const reducedMotion = useReducedMotion();
  const isTestEnv = process.env.JEST_WORKER_ID !== undefined;
  const skipAnim = reducedMotion || isTestEnv;
  const useNativeDriver = Platform.OS !== 'web';
  const { mood, label } = getBunnyMoodForScore(score);

  const [scale] = useState(() => new Animated.Value(skipAnim ? 1 : 0.82));
  const [translateY] = useState(() => new Animated.Value(skipAnim ? 0 : 12));

  useEffect(() => {
    if (skipAnim) {
      scale.setValue(1);
      translateY.setValue(0);
      return;
    }

    scale.setValue(0.82);
    translateY.setValue(mood === 'happy' ? 14 : 8);

    const anim = Animated.parallel([
      Animated.spring(scale, {
        toValue: 1,
        damping: mood === 'happy' ? 12 : 18,
        stiffness: 220,
        mass: 0.75,
        useNativeDriver,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 260,
        easing: Easing.out(Easing.cubic),
        useNativeDriver,
      }),
    ]);

    anim.start();
    return () => anim.stop();
  }, [mood, score, skipAnim, useNativeDriver, scale, translateY]);

  const isHappy = mood === 'happy';
  const isSad = mood === 'sad';
  const leftEarAngle = isSad ? -24 : isHappy ? -8 : -4;
  const rightEarAngle = isSad ? 24 : isHappy ? 8 : 4;
  const pawAngle = isHappy ? -28 : isSad ? 12 : -6;

  return (
    <Animated.View
      testID={`quiz-bunny-${mood}`}
      accessible
      accessibilityLabel={label}
      style={[
        styles.mascotBox,
        isHappy
          ? styles.mascotBoxHappy
          : isSad
          ? styles.mascotBoxSad
          : styles.mascotBoxEncouraging,
        {
          transform: [{ translateY }, { scale }],
        },
      ]}
    >
      <Svg viewBox="0 0 88 86" width={72} height={72}>
        <G>
          <G transform={`rotate(${leftEarAngle} 34 32)`}>
            <Ellipse
              cx="33"
              cy="20"
              rx="7.5"
              ry="16"
              fill="#FFFFFF"
              stroke="#334155"
              strokeWidth="2"
            />
            <Ellipse cx="33" cy="21" rx="4" ry="10.5" fill="#FBCFE8" />
          </G>
          <G transform={`rotate(${rightEarAngle} 54 32)`}>
            <Ellipse
              cx="55"
              cy="20"
              rx="7.5"
              ry="16"
              fill="#FFFFFF"
              stroke="#334155"
              strokeWidth="2"
            />
            <Ellipse cx="55" cy="21" rx="4" ry="10.5" fill="#FBCFE8" />
          </G>

          {/* Topi teknisi radio */}
          <Path d="M29 29 C30 21, 58 21, 59 29 Z" fill="#1CB0F6" />
          <Rect x="27" y="27" width="34" height="4" rx="2" fill="#006590" />

          {/* Kepala kelinci */}
          <Ellipse
            cx="44"
            cy="42"
            rx="18"
            ry="15.5"
            fill="#FFFFFF"
            stroke="#334155"
            strokeWidth="2"
          />

          {/* Pipi */}
          <Ellipse cx="31" cy="45" rx="3.4" ry="2.1" fill="#F9A8D4" opacity={0.75} />
          <Ellipse cx="57" cy="45" rx="3.4" ry="2.1" fill="#F9A8D4" opacity={0.75} />

          {/* Mata sesuai ekspresi nilai */}
          {isHappy ? (
            <G>
              <Path
                d="M33 40.5 Q36.5 36.2 40 40.5"
                stroke="#1E293B"
                strokeWidth="2.3"
                fill="none"
                strokeLinecap="round"
              />
              <Path
                d="M48 40.5 Q51.5 36.2 55 40.5"
                stroke="#1E293B"
                strokeWidth="2.3"
                fill="none"
                strokeLinecap="round"
              />
            </G>
          ) : isSad ? (
            <G>
              <Path
                d="M32 36.5 L39.5 33.8"
                stroke="#334155"
                strokeWidth="1.9"
                strokeLinecap="round"
              />
              <Path
                d="M48.5 33.8 L56 36.5"
                stroke="#334155"
                strokeWidth="1.9"
                strokeLinecap="round"
              />
              <Circle cx="36.5" cy="40" r="3" fill="#1E293B" />
              <Circle cx="37.4" cy="39" r="1.1" fill="#FFFFFF" />
              <Circle cx="51.5" cy="40" r="3" fill="#1E293B" />
              <Circle cx="52.4" cy="39" r="1.1" fill="#FFFFFF" />
              <Path
                d="M55 44 C55 44, 57.4 47, 57.4 48.4 C57.4 49.8, 56.3 50.8, 55 50.8 C53.7 50.8, 52.6 49.8, 52.6 48.4 C52.6 47, 55 44, 55 44 Z"
                fill="#38BDF8"
              />
            </G>
          ) : (
            <G>
              <Path
                d="M33 35.2 L40 36.2"
                stroke="#334155"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
              <Path
                d="M55 35.2 L48 36.2"
                stroke="#334155"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
              <Circle cx="36.5" cy="39.5" r="3.2" fill="#1E293B" />
              <Circle cx="37.5" cy="38.5" r="1.1" fill="#FFFFFF" />
              <Circle cx="51.5" cy="39.5" r="3.2" fill="#1E293B" />
              <Circle cx="52.5" cy="38.5" r="1.1" fill="#FFFFFF" />
            </G>
          )}

          {/* Hidung & Mulut */}
          <Ellipse cx="44" cy="44" rx="2.3" ry="1.6" fill="#F472B6" />
          {isHappy ? (
            <Path
              d="M38.5 47.5 Q44 55 49.5 47.5 Z"
              fill="#F43F5E"
              stroke="#1E293B"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
          ) : isSad ? (
            <Path
              d="M39.5 51 Q44 47 48.5 51"
              stroke="#1E293B"
              strokeWidth="2"
              fill="none"
              strokeLinecap="round"
            />
          ) : (
            <Path
              d="M40 48.2 Q44 51.5 48 48.2"
              stroke="#1E293B"
              strokeWidth="2"
              fill="none"
              strokeLinecap="round"
            />
          )}

          {/* Baju wearpack teknisi */}
          <Path
            d="M27 78 C27 60, 61 60, 61 78 Z"
            fill="#FF9600"
            stroke="#334155"
            strokeWidth="2"
          />
          <Rect x="38" y="61" width="12" height="16" rx="3" fill="#FDE68A" />

          <G transform={`rotate(${pawAngle} 60 66)`}>
            <Ellipse
              cx="66"
              cy="63"
              rx="6.5"
              ry="4.5"
              fill="#FFFFFF"
              stroke="#334155"
              strokeWidth="2"
            />
          </G>
        </G>
      </Svg>
    </Animated.View>
  );
}

interface QuizResultViewProps {
  questions: readonly QuizQuestion[];
  answers: readonly (number | null)[];
  result: QuizGradeResult;
}

export function QuizResultView({
  questions,
  answers,
  result,
}: QuizResultViewProps) {
  const passed = result.score >= PASS_SCORE;
  const bunnyInfo = getBunnyMoodForScore(result.score);

  return (
    <View style={styles.wrapper}>
      <View style={styles.summaryCard}>
        <View style={styles.summaryTopRow} accessibilityLiveRegion="polite">
          <QuizBunnyMascot score={result.score} />

          <View style={styles.scoreCol}>
            <View style={styles.scoreHeaderLine}>
              <Text style={styles.summaryLabel}>Nilai Akhir</Text>
              <View style={[styles.statusPill, passed ? styles.passPill : styles.retryPill]}>
                <Text style={passed ? styles.passPillText : styles.retryPillText}>
                  {passed ? 'Lulus Target' : 'Perlu Latihan'}
                </Text>
              </View>
            </View>
            <Text style={styles.summaryScore}>{result.score}/100</Text>
            <Text style={styles.bunnyCaption}>{bunnyInfo.caption}</Text>
          </View>
        </View>

        <Text style={styles.summaryBody}>
          {passed
            ? 'Target nilai tercapai. Tinjau kembali pembahasan di bawah untuk memperkuat konsep.'
            : 'Pelajari pembahasan tiap soal di bawah, lalu ulangi kuis saat siap.'}
        </Text>

        <View style={styles.statsStrip}>
          <View style={styles.statCell}>
            <Text style={styles.statLabel}>Benar</Text>
            <Text style={styles.statCorrect}>{result.correct}</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statCell}>
            <Text style={styles.statLabel}>Salah</Text>
            <Text style={styles.statWrong}>{result.wrong}</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statCell}>
            <Text style={styles.statLabel}>Waktu Habis</Text>
            <Text style={styles.statTimeout}>{result.unanswered}</Text>
          </View>
        </View>

        <View style={styles.topicGrid}>
          {Object.entries(result.byTopic).map(([topic, stat]) => (
            <View key={topic} style={styles.topicChip}>
              <Text style={styles.topicLabel}>{topic}</Text>
              <Text style={styles.topicValue}>
                {stat.correct}/{stat.total}
              </Text>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.reviewSection}>
        <Text style={styles.reviewHeading}>Pembahasan Jawaban</Text>

        {questions.map((item, i) => {
          const chosen = answers[i] ?? null;
          const isTimedOut = chosen === null;
          const isCorrect = chosen === item.correctIndex;
          const chosenOption = chosen !== null ? item.options[chosen] : undefined;
          const chosenLetter = chosen !== null ? String.fromCharCode(65 + chosen) : '';
          const correctLetter = String.fromCharCode(65 + item.correctIndex);
          const correctOption = item.options[item.correctIndex] ?? '';

          const statusIcon = isCorrect
            ? 'checkmark-circle'
            : isTimedOut
            ? 'time'
            : 'close-circle';
          const statusColor = isCorrect
            ? '#246303'
            : isTimedOut
            ? '#755b00'
            : '#93000a';
          const statusText = isCorrect
            ? 'Benar'
            : isTimedOut
            ? 'Waktu Habis'
            : 'Salah';

          return (
            <View key={item.id} style={styles.reviewCard}>
              <View style={styles.reviewHeader}>
                <Text style={styles.reviewMeta}>
                  Soal {i + 1} • {item.topic}
                </Text>
                <View style={styles.reviewStatusRow}>
                  <Ionicons name={statusIcon} size={18} color={statusColor} accessible={false} />
                  <Text style={[styles.reviewStatusText, { color: statusColor }]}>
                    {statusText}
                  </Text>
                </View>
              </View>

              <Text style={styles.reviewQuestion}>{item.question}</Text>

              <View style={styles.answerCompareBox}>
                <Text style={styles.answerCompareLabel}>
                  Jawabanmu:{' '}
                  <Text style={[styles.answerCompareValue, { color: statusColor }]}>
                    {isTimedOut
                      ? 'Tidak dijawab (waktu habis)'
                      : `${chosenLetter}. ${chosenOption ?? ''}`}
                  </Text>
                </Text>
                {!isCorrect && (
                  <Text style={styles.answerCompareLabel}>
                    Jawaban benar:{' '}
                    <Text style={[styles.answerCompareValue, styles.correctAnswerText]}>
                      {`${correctLetter}. ${correctOption}`}
                    </Text>
                  </Text>
                )}
              </View>

              <View style={styles.explanationBlock}>
                <Text style={styles.explanationLabel}>Penjelasan</Text>
                <Text style={styles.explanationText}>{item.explanation}</Text>
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: 24,
  },
  summaryCard: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#e2e8f0',
    borderBottomWidth: 4,
    borderBottomColor: '#cbd5e1',
    padding: 18,
    gap: 14,
  },
  summaryTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  mascotBox: {
    width: 78,
    height: 80,
    borderRadius: 18,
    borderWidth: 2,
    borderBottomWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mascotBoxHappy: {
    backgroundColor: '#eefce6',
    borderColor: '#b8ed9f',
    borderBottomColor: '#58cc02',
  },
  mascotBoxEncouraging: {
    backgroundColor: '#fffbea',
    borderColor: '#fde68a',
    borderBottomColor: '#ddad00',
  },
  mascotBoxSad: {
    backgroundColor: '#fff1f2',
    borderColor: '#fecdd3',
    borderBottomColor: '#ba1a1a',
  },
  scoreCol: {
    flex: 1,
    gap: 2,
  },
  scoreHeaderLine: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  bunnyCaption: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '700',
    color: '#3f4a36',
  },
  summaryLabel: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '800',
    color: '#526049',
  },
  summaryScore: {
    fontSize: 36,
    lineHeight: 42,
    fontWeight: '900',
    color: tokens.colors.text,
    fontVariant: ['tabular-nums'],
  },
  statusPill: {
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  passPill: {
    backgroundColor: '#eefce6',
  },
  retryPill: {
    backgroundColor: '#fffbea',
  },
  passPillText: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '800',
    color: '#246303',
  },
  retryPillText: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '800',
    color: '#755b00',
  },
  summaryBody: {
    fontSize: 14,
    lineHeight: 20,
    color: tokens.colors.textSecondary,
  },
  statsStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f5f3f3',
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 8,
  },
  statCell: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  statDivider: {
    width: 1,
    height: 28,
    backgroundColor: '#e2e8f0',
  },
  statLabel: {
    fontSize: 11,
    lineHeight: 15,
    fontWeight: '700',
    color: '#526049',
  },
  statCorrect: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '900',
    color: '#246303',
    fontVariant: ['tabular-nums'],
  },
  statWrong: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '900',
    color: '#93000a',
    fontVariant: ['tabular-nums'],
  },
  statTimeout: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '900',
    color: '#755b00',
    fontVariant: ['tabular-nums'],
  },
  topicGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  topicChip: {
    backgroundColor: '#ffffff',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    paddingHorizontal: 10,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  topicLabel: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '700',
    color: '#526049',
  },
  topicValue: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '900',
    color: tokens.colors.text,
    fontVariant: ['tabular-nums'],
  },
  reviewSection: {
    borderTopWidth: 1,
    borderTopColor: '#e5e5e5',
    paddingTop: 20,
    gap: 12,
  },
  reviewHeading: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '800',
    color: tokens.colors.text,
  },
  reviewCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 16,
    gap: 10,
  },
  reviewHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  reviewMeta: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '800',
    color: '#526049',
  },
  reviewStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  reviewStatusText: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '900',
  },
  reviewQuestion: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '800',
    color: tokens.colors.text,
  },
  answerCompareBox: {
    backgroundColor: '#f5f3f3',
    borderRadius: 12,
    padding: 12,
    gap: 6,
  },
  answerCompareLabel: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '700',
    color: tokens.colors.textSecondary,
  },
  answerCompareValue: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '800',
  },
  correctAnswerText: {
    color: '#246303',
  },
  explanationBlock: {
    borderTopWidth: 1,
    borderTopColor: '#efeded',
    paddingTop: 10,
    gap: 4,
  },
  explanationLabel: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '800',
    color: '#526049',
  },
  explanationText: {
    fontSize: 13.5,
    lineHeight: 20,
    color: tokens.colors.textSecondary,
  },
});
