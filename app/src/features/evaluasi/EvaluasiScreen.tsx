import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { tokens } from '@/shared/theme/tokens';
import { Text } from '@/shared/ui/Text';
import { useProgressStore } from '@/store/progressStore';
import { useAuthStore } from '@/store/authStore';
import { progressApi } from '@/shared/api';
import { exitToModuleList as exitToModulesTab } from '@/shared/lib/navigation';
import { QuizContentSchema, QuizQuestion } from '@/shared/content/schema';
import quizContent from '@/content/quiz.json';
import {
  PASS_SCORE,
  QUESTION_TIME_SECONDS,
  QuizGradeResult,
  formatTimer,
  getTimerUrgency,
  gradeQuiz,
} from './gradeQuiz';
import { QuizResultView } from './components/QuizResultView';

const parsed = QuizContentSchema.safeParse(quizContent);
const fallbackQuestions: QuizQuestion[] = parsed.success
  ? parsed.data.questions.filter((q) => !q.needs_review)
  : [];

export function EvaluasiScreen() {
  const userId = useAuthStore((state) => state.user?.id);
  return <QuizSession key={userId || 'guest'} />;
}

function QuizSession() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const auth = useAuthStore();
  const progress = useProgressStore();
  const owned = !auth.isGuest && !!auth.user?.id && auth.user.id === progress.userId;

  const [questions, setQuestions] = useState<QuizQuestion[]>(fallbackQuestions);
  const [phase, setPhase] = useState<'intro' | 'questions' | 'results'>('intro');
  const [index, setIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(QUESTION_TIME_SECONDS);
  const [answers, setAnswers] = useState<(number | null)[]>(() =>
    fallbackQuestions.map(() => null)
  );
  const [result, setResult] = useState<QuizGradeResult | null>(null);

  const submitted = useRef(false);
  const timeLeftRef = useRef(QUESTION_TIME_SECONDS);
  const indexRef = useRef(0);
  const answersRef = useRef<(number | null)[]>(fallbackQuestions.map(() => null));
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);

  useEffect(() => {
    let cancelled = false;
    progressApi
      .getQuizQuestions(auth.tokens?.accessToken)
      .then((catalog) => {
        if (cancelled || !Array.isArray(catalog?.questions) || !catalog.questions.length) {
          return;
        }
        setQuestions((prev) => {
          const merged: QuizQuestion[] = catalog.questions.map((remoteQ, idx) => {
            const localMatch =
              prev.find((p) => p.id === remoteQ.id) ?? fallbackQuestions[idx];
            return {
              id: remoteQ.id,
              topic: remoteQ.topic,
              question: remoteQ.question,
              options: remoteQ.options,
              correctIndex:
                typeof remoteQ.correctIndex === 'number'
                  ? remoteQ.correctIndex
                  : localMatch?.correctIndex ?? 0,
              explanation:
                remoteQ.explanation ??
                localMatch?.explanation ??
                'Pembahasan akan ditampilkan setelah penilaian server selesai.',
              difficulty: remoteQ.difficulty ?? localMatch?.difficulty ?? 1,
              needs_review: false,
            };
          });
          return merged;
        });
      })
      .catch(() => {
        // Fallback ke daftar soal lokal jika offline
      });

    return () => {
      cancelled = true;
    };
  }, [auth.tokens?.accessToken]);

  const bottomBarPadding = Math.max(insets.bottom, Platform.OS === 'android' ? 16 : 8) + 12;
  const question = questions[index];

  const completeQuiz = useCallback(
    (finalAnswers: (number | null)[]) => {
      if (submitted.current) return;
      submitted.current = true;
      const scored = gradeQuiz(questions, finalAnswers);
      setResult(scored);
      setPhase('results');
      scroll.current?.scrollTo({ y: 0, animated: false });

      useProgressStore
        .getState()
        .recordQuizResult(scored.score, scored.byTopic, finalAnswers, (serverEval) => {
          const evalWithDetails = serverEval as typeof serverEval & {
            correctIndices?: number[];
            explanations?: string[];
          };
          if (
            Array.isArray(evalWithDetails.correctIndices) ||
            Array.isArray(evalWithDetails.explanations)
          ) {
            setQuestions((prev) =>
              prev.map((q, idx) => ({
                ...q,
                correctIndex:
                  typeof evalWithDetails.correctIndices?.[idx] === 'number'
                    ? evalWithDetails.correctIndices[idx]!
                    : q.correctIndex,
                explanation:
                  typeof evalWithDetails.explanations?.[idx] === 'string'
                    ? evalWithDetails.explanations[idx]!
                    : q.explanation,
              }))
            );
          }
          setResult((prev) =>
            prev
              ? {
                  ...prev,
                  correct: serverEval.correct,
                  wrong: serverEval.wrong,
                  unanswered: serverEval.unanswered,
                  total: serverEval.total,
                  score: serverEval.score,
                  byTopic: serverEval.byTopic ?? prev.byTopic,
                }
              : prev
          );
        });
    },
    [questions]
  );

  const start = () => {
    const emptyAnswers = questions.map(() => null);
    answersRef.current = emptyAnswers;
    indexRef.current = 0;
    timeLeftRef.current = QUESTION_TIME_SECONDS;
    submitted.current = false;
    setAnswers(emptyAnswers);
    setIndex(0);
    setTimeLeft(QUESTION_TIME_SECONDS);
    setResult(null);
    setPhase('questions');
    scroll.current?.scrollTo({ y: 0, animated: false });
  };

  useEffect(() => {
    if (phase !== 'questions') return;
    const timer = setInterval(() => {
      if (timeLeftRef.current > 1) {
        timeLeftRef.current -= 1;
        setTimeLeft(timeLeftRef.current);
        return;
      }

      if (indexRef.current < questions.length - 1) {
        const nextIdx = indexRef.current + 1;
        indexRef.current = nextIdx;
        timeLeftRef.current = QUESTION_TIME_SECONDS;
        setIndex(nextIdx);
        setTimeLeft(QUESTION_TIME_SECONDS);
        scroll.current?.scrollTo({ y: 0, animated: false });
      } else {
        timeLeftRef.current = 0;
        setTimeLeft(0);
        completeQuiz(answersRef.current);
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [phase, index, completeQuiz, questions.length]);

  const exitToModuleList = () => exitToModulesTab(router);

  const urgency = getTimerUrgency(timeLeft);
  const timerRatio = Math.max(0, Math.min(1, timeLeft / QUESTION_TIME_SECONDS));
  const hasSelection = answers[index] !== null && answers[index] !== undefined;
  const isLastQuestion = index === questions.length - 1;
  const quizBest = progress.quiz.best;
  const quizHistory = progress.quiz.history;

  return (
    <SafeAreaView style={styles.page} edges={['top']}>
      <View style={styles.topAppBar}>
        <View style={styles.topRow}>
          <Pressable
            onPress={exitToModuleList}
            style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel="Keluar ke Daftar Modul"
          >
            <Ionicons name="arrow-back" size={20} color={tokens.colors.text} />
          </Pressable>
          <View style={styles.headerTitleCol}>
            <Text style={styles.breadcrumb}>Modul 1 / Evaluasi</Text>
            <Text style={styles.mainTitle}>Kuis Penerima Radio</Text>
          </View>
        </View>

        {phase === 'questions' && questions.length > 0 && (
          <View style={styles.segmentedBar}>
            {questions.map((item, i) => (
              <View
                key={item.id}
                style={[styles.segment, i <= index && styles.segmentActive]}
              />
            ))}
          </View>
        )}
      </View>

      <ScrollView
        ref={scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {!questions.length ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>Soal belum tersedia</Text>
            <Text style={styles.body}>
              Kembali ke daftar modul untuk melanjutkan pembelajaran Materi 1.
            </Text>
          </View>
        ) : (
          <>
            {phase === 'intro' && (
              <View style={styles.phaseWrap}>
                <View style={styles.introHeader}>
                  <Text style={styles.pageHeading}>Evaluasi Pemahaman</Text>
                  <Text style={styles.body}>
                    Uji pemahaman konsep penerima radio AM dan FM. Tiap soal dibatasi 30 detik, diikuti hasil dan pembahasan lengkap.
                  </Text>
                </View>

                <View style={styles.focalCard}>
                  <View style={styles.ruleStrip}>
                    <View style={styles.ruleCell}>
                      <Text style={styles.ruleValue}>{questions.length} Soal</Text>
                      <Text style={styles.ruleLabel}>Pilihan ganda</Text>
                    </View>
                    <View style={styles.ruleDivider} />
                    <View style={styles.ruleCell}>
                      <Text style={styles.ruleValue}>{QUESTION_TIME_SECONDS} Detik</Text>
                      <Text style={styles.ruleLabel}>Batas tiap soal</Text>
                    </View>
                    <View style={styles.ruleDivider} />
                    <View style={styles.ruleCell}>
                      <Text style={styles.ruleValue}>Target {PASS_SCORE}</Text>
                      <Text style={styles.ruleLabel}>Nilai lulus</Text>
                    </View>
                  </View>

                  <Text style={styles.body}>
                    Topik: Diagram Blok, IF, Limiter, Standar AM, dan Troubleshooting.
                  </Text>

                  <View
                    style={[
                      styles.historyRow,
                      owned && quizBest !== null ? styles.historyRowFilled : styles.historyRowEmpty,
                    ]}
                  >
                    <Ionicons
                      name="ribbon-outline"
                      size={18}
                      color={owned && quizBest !== null ? '#246303' : '#526049'}
                      accessible={false}
                    />
                    <Text
                      style={[
                        styles.historyText,
                        owned && quizBest !== null && styles.historyTextFilled,
                      ]}
                    >
                      {owned && quizBest !== null
                        ? `Nilai terbaik: ${quizBest}/100. Hasil terakhir: ${
                            quizHistory[0]?.score ?? quizBest
                          }/100.`
                        : 'Belum ada riwayat nilai tersimpan.'}
                    </Text>
                  </View>
                </View>
              </View>
            )}

            {phase === 'questions' && question && (
              <View style={styles.phaseWrap}>
                <View style={styles.questionMetaWrap}>
                  <View style={styles.questionMetaRow}>
                    <View style={styles.counterGroup}>
                      <Text style={styles.questionCounter}>
                        Soal {index + 1} dari {questions.length}
                      </Text>
                      <Text style={styles.topicTag}>{question.topic}</Text>
                    </View>

                    <View
                      style={[
                        styles.timerPill,
                        urgency === 'warning' && styles.timerPillWarning,
                        urgency === 'critical' && styles.timerPillCritical,
                      ]}
                      accessibilityLabel={`Sisa waktu ${timeLeft} detik`}
                    >
                      <Ionicons
                        name="time-outline"
                        size={16}
                        color={
                          urgency === 'critical'
                            ? '#93000a'
                            : urgency === 'warning'
                            ? '#755b00'
                            : '#1b1c1c'
                        }
                        accessible={false}
                      />
                      <Text
                        style={[
                          styles.timerText,
                          urgency === 'warning' && styles.timerTextWarning,
                          urgency === 'critical' && styles.timerTextCritical,
                        ]}
                      >
                        {formatTimer(timeLeft)}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.timerTrack}>
                    <View
                      style={[
                        styles.timerFill,
                        { width: `${timerRatio * 100}%` },
                        urgency === 'warning' && styles.timerFillWarning,
                        urgency === 'critical' && styles.timerFillCritical,
                      ]}
                    />
                  </View>
                </View>

                <View style={styles.focalCard}>
                  <Text style={styles.questionText}>{question.question}</Text>
                </View>

                <View style={styles.optionsList}>
                  {question.options.map((option, optionIndex) => {
                    const letter = String.fromCharCode(65 + optionIndex);
                    const isSelected = answers[index] === optionIndex;

                    return (
                      <Pressable
                        key={`${question.id}-${optionIndex}`}
                        accessibilityRole="radio"
                        accessibilityLabel={`${letter}. ${option}`}
                        accessibilityState={{ checked: isSelected }}
                        style={({ pressed }) => [
                          styles.optionCard,
                          isSelected && styles.optionCardSelected,
                          pressed && styles.pressed,
                        ]}
                        onPress={() => {
                          const nextAnswers = answers.map((answer, i) =>
                            i === index ? optionIndex : answer
                          );
                          answersRef.current = nextAnswers;
                          setAnswers(nextAnswers);
                        }}
                      >
                        <View
                          style={[
                            styles.letterBadge,
                            isSelected && styles.letterBadgeSelected,
                          ]}
                        >
                          <Text
                            style={[
                              styles.letterText,
                              isSelected && styles.letterTextSelected,
                            ]}
                          >
                            {letter}
                          </Text>
                        </View>
                        <Text
                          style={[
                            styles.optionText,
                            isSelected && styles.optionTextSelected,
                          ]}
                        >
                          {option}
                        </Text>
                        {isSelected && (
                          <Ionicons
                            name="checkmark-circle"
                            size={20}
                            color="#2b6c00"
                            accessible={false}
                          />
                        )}
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            )}

            {phase === 'results' && result && (
              <QuizResultView
                questions={questions}
                answers={answers}
                result={result}
              />
            )}
          </>
        )}

        {auth.isGuest && phase !== 'questions' && (
          <View style={styles.guestNotice}>
            <Text style={styles.guestNoticeText}>
              Mode tamu: nilai hanya tampil selama sesi ini dan tidak disimpan ke akun.
            </Text>
          </View>
        )}
      </ScrollView>

      {questions.length > 0 && (
        <View style={[styles.bottomControlBar, { paddingBottom: bottomBarPadding }]}>
          <View style={styles.bottomControlContent}>
            {phase === 'intro' && (
              <>
                <Pressable
                  onPress={exitToModuleList}
                  style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}
                  accessibilityRole="button"
                  accessibilityLabel="Kembali"
                >
                  <Text style={styles.secondaryButtonText}>Kembali</Text>
                </Pressable>
                <Pressable
                  onPress={start}
                  style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}
                  accessibilityRole="button"
                  accessibilityLabel="Mulai Kuis"
                >
                  <Ionicons name="play" size={18} color="#ffffff" accessible={false} />
                  <Text style={styles.primaryButtonText}>Mulai Kuis</Text>
                </Pressable>
              </>
            )}

            {phase === 'questions' && (
              <Pressable
                onPress={() => {
                  if (isLastQuestion) {
                    completeQuiz(answers);
                  } else {
                    const nextIdx = index + 1;
                    indexRef.current = nextIdx;
                    timeLeftRef.current = QUESTION_TIME_SECONDS;
                    setIndex(nextIdx);
                    setTimeLeft(QUESTION_TIME_SECONDS);
                    scroll.current?.scrollTo({ y: 0, animated: false });
                  }
                }}
                disabled={!hasSelection}
                style={({ pressed }) => [
                  styles.primaryButton,
                  !hasSelection && styles.primaryButtonDisabled,
                  pressed && hasSelection && styles.pressed,
                ]}
                accessibilityRole="button"
                accessibilityLabel={isLastQuestion ? 'Selesai & Lihat Nilai' : 'Soal Berikutnya'}
                accessibilityState={{ disabled: !hasSelection }}
              >
                <Text
                  style={[
                    styles.primaryButtonText,
                    !hasSelection && styles.primaryButtonDisabledText,
                  ]}
                >
                  {isLastQuestion ? 'Selesai & Lihat Nilai' : 'Soal Berikutnya'}
                </Text>
                <Ionicons
                  name="arrow-forward"
                  size={18}
                  color={hasSelection ? '#ffffff' : '#526049'}
                  accessible={false}
                />
              </Pressable>
            )}

            {phase === 'results' && (
              <>
                <Pressable
                  onPress={exitToModuleList}
                  style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}
                  accessibilityRole="button"
                  accessibilityLabel="Kembali ke Materi"
                >
                  <Text style={styles.secondaryButtonText}>Kembali ke Materi</Text>
                </Pressable>
                <Pressable
                  onPress={start}
                  style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}
                  accessibilityRole="button"
                  accessibilityLabel="Ulangi Kuis"
                >
                  <Ionicons name="refresh" size={18} color="#ffffff" accessible={false} />
                  <Text style={styles.primaryButtonText}>Ulangi Kuis</Text>
                </Pressable>
              </>
            )}
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: tokens.colors.background,
  },
  topAppBar: {
    backgroundColor: '#ffffff',
    borderBottomWidth: 1.5,
    borderBottomColor: '#e2e8f0',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 12,
    gap: 10,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#f5f3f3',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    borderBottomWidth: 3,
    borderBottomColor: '#cbd5e1',
  },
  headerTitleCol: {
    flex: 1,
  },
  breadcrumb: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '700',
    color: '#526049',
  },
  mainTitle: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '900',
    color: tokens.colors.text,
  },
  segmentedBar: {
    flexDirection: 'row',
    gap: 6,
    paddingTop: 2,
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
  },
  segment: {
    flex: 1,
    height: 7,
    borderRadius: 9999,
    backgroundColor: '#e5e5e5',
  },
  segmentActive: {
    backgroundColor: '#58cc02',
  },
  content: {
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 32,
    gap: 20,
  },
  phaseWrap: {
    gap: 18,
  },
  introHeader: {
    gap: 6,
  },
  pageHeading: {
    fontSize: 26,
    lineHeight: 32,
    fontWeight: '900',
    color: tokens.colors.text,
  },
  body: {
    fontSize: 14,
    lineHeight: 21,
    color: tokens.colors.textSecondary,
  },
  emptyCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 18,
    gap: 8,
  },
  emptyTitle: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '800',
    color: tokens.colors.text,
  },
  focalCard: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#e2e8f0',
    borderBottomWidth: 4,
    borderBottomColor: '#cbd5e1',
    padding: 18,
    gap: 14,
  },
  ruleStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f5f3f3',
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 8,
  },
  ruleCell: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  ruleDivider: {
    width: 1,
    height: 28,
    backgroundColor: '#e2e8f0',
  },
  ruleValue: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '900',
    color: tokens.colors.text,
  },
  ruleLabel: {
    fontSize: 11,
    lineHeight: 15,
    fontWeight: '700',
    color: '#526049',
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 12,
    padding: 12,
  },
  historyRowEmpty: {
    backgroundColor: '#f5f3f3',
  },
  historyRowFilled: {
    backgroundColor: '#eefce6',
  },
  historyText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '700',
    color: '#526049',
  },
  historyTextFilled: {
    color: '#246303',
  },
  questionMetaWrap: {
    gap: 10,
  },
  questionMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  counterGroup: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    gap: 8,
  },
  questionCounter: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '900',
    color: tokens.colors.text,
  },
  topicTag: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '700',
    color: '#526049',
  },
  timerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#f5f3f3',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  timerPillWarning: {
    backgroundColor: '#fffbea',
    borderColor: '#e5c158',
  },
  timerPillCritical: {
    backgroundColor: '#fff2f0',
    borderColor: '#f5b5b0',
  },
  timerText: {
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '900',
    color: tokens.colors.text,
    fontVariant: ['tabular-nums'],
  },
  timerTextWarning: {
    color: '#755b00',
  },
  timerTextCritical: {
    color: '#93000a',
  },
  timerTrack: {
    height: 5,
    borderRadius: 9999,
    backgroundColor: '#e2e8f0',
    overflow: 'hidden',
  },
  timerFill: {
    height: 5,
    borderRadius: 9999,
    backgroundColor: '#2b6c00',
  },
  timerFillWarning: {
    backgroundColor: '#c79a00',
  },
  timerFillCritical: {
    backgroundColor: '#ba1a1a',
  },
  questionText: {
    fontSize: 18,
    lineHeight: 26,
    fontWeight: '800',
    color: tokens.colors.text,
  },
  optionsList: {
    gap: 10,
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 56,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    backgroundColor: '#ffffff',
  },
  optionCardSelected: {
    borderWidth: 2,
    borderColor: '#2b6c00',
    backgroundColor: '#eefce6',
  },
  letterBadge: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: '#f5f3f3',
    alignItems: 'center',
    justifyContent: 'center',
  },
  letterBadgeSelected: {
    backgroundColor: '#2b6c00',
  },
  letterText: {
    fontSize: 13,
    lineHeight: 17,
    fontWeight: '800',
    color: tokens.colors.text,
  },
  letterTextSelected: {
    color: '#ffffff',
  },
  optionText: {
    flex: 1,
    fontSize: 14.5,
    lineHeight: 21,
    fontWeight: '600',
    color: tokens.colors.text,
  },
  optionTextSelected: {
    fontWeight: '800',
    color: '#1e5000',
  },
  guestNotice: {
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#fffbea',
    borderWidth: 1,
    borderColor: '#e5c158',
  },
  guestNoticeText: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '700',
    color: '#755b00',
  },
  bottomControlBar: {
    backgroundColor: '#ffffff',
    borderTopWidth: 1.5,
    borderTopColor: '#e2e8f0',
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  bottomControlContent: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
    gap: 10,
  },
  secondaryButton: {
    minHeight: 50,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: '#ffffff',
    borderWidth: 2,
    borderColor: '#e2e8f0',
    borderBottomWidth: 4,
    borderBottomColor: '#cbd5e1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButtonText: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '800',
    color: tokens.colors.textSecondary,
  },
  primaryButton: {
    flex: 1,
    minHeight: 50,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: '#2b6c00',
    borderBottomWidth: 4,
    borderBottomColor: '#1e5000',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryButtonDisabled: {
    backgroundColor: '#e9e8e7',
    borderBottomWidth: 2,
    borderBottomColor: '#cbd5e1',
  },
  primaryButtonText: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '800',
    color: '#ffffff',
  },
  primaryButtonDisabledText: {
    color: '#526049',
  },
  pressed: {
    transform: [{ translateY: 1 }],
    opacity: 0.92,
  },
});
