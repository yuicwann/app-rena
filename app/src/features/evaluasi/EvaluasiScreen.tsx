import React, { useRef, useState } from 'react';
import { View, ScrollView, Pressable, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { tokens } from '@/shared/theme/tokens';
import { Text } from '@/shared/ui/Text';
import { DuoCard } from '@/shared/ui/DuoCard';
import { DuoButton } from '@/shared/ui/DuoButton';
import { DuoBadge } from '@/shared/ui/DuoBadge';
import { ProgressBar } from '@/shared/ui/ProgressBar';
import { useProgressStore } from '@/store/progressStore';
import { useAuthStore } from '@/store/authStore';
import { QuizContentSchema } from '@/shared/content/schema';
import quizContent from '@/content/quiz.json';
import { gradeQuiz } from './gradeQuiz';

const parsed = QuizContentSchema.safeParse(quizContent);
const questions = parsed.success ? parsed.data.questions.filter((q) => !q.needs_review) : [];

export function EvaluasiScreen() {
  const userId = useAuthStore((state) => state.user?.id);
  return <QuizSession key={userId || 'guest'} />;
}

function QuizSession() {
  const router = useRouter();
  const auth = useAuthStore();
  const progress = useProgressStore();
  const owned = !auth.isGuest && !!auth.user?.id && auth.user.id === progress.userId;

  const [phase, setPhase] = useState<'intro' | 'questions' | 'results'>('intro');
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<(number | null)[]>(questions.map(() => null));
  const [result, setResult] = useState<ReturnType<typeof gradeQuiz> | null>(null);
  const submitted = useRef(false);
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const question = questions[index];

  const start = () => {
    setAnswers(questions.map(() => null));
    setIndex(0);
    setResult(null);
    submitted.current = false;
    setPhase('questions');
    scroll.current?.scrollTo({ y: 0, animated: false });
  };

  const finish = () => {
    if (submitted.current || answers.some((answer) => answer === null)) return;
    submitted.current = true;
    const scored = gradeQuiz(questions, answers);
    progress.recordQuizResult(scored.score, scored.byTopic);
    setResult(scored);
    setPhase('results');
    scroll.current?.scrollTo({ y: 0, animated: false });
  };

  const exitToModuleList = () => {
    if (typeof router.dismissTo === 'function') {
      router.dismissTo('/(tabs)/materi');
    } else {
      router.push('/(tabs)/materi');
    }
  };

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
            <Text style={styles.breadcrumb}>Modul 1 / Tahap 4</Text>
            <Text style={styles.mainTitle}>Evaluasi Pemahaman</Text>
          </View>
        </View>
      </View>

      <ScrollView
        ref={scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.introSection}>
          <Text style={styles.title}>Evaluasi</Text>
          <Text style={styles.body}>
            Uji pemahaman setelah membaca materi dan mengamati simulasi. Nilai otomatis beserta pembahasan jawaban tampil begitu kuis selesai.
          </Text>
        </View>

        {!questions.length ? (
          <DuoCard variant="default">
            <Text style={styles.errorText}>
              Soal belum tersedia. Kembali ke Materi untuk melanjutkan belajar.
            </Text>
          </DuoCard>
        ) : (
          <>
            {phase === 'intro' && (
              <View style={styles.section}>
                <DuoCard variant="active" style={styles.overviewCard}>
                  <View style={styles.overviewHeader}>
                    <DuoBadge label="KUIS PILIHAN GANDA" variant="greenPill" />
                    <Text style={styles.targetTag}>Target Nilai : 75</Text>
                  </View>

                  <Text style={styles.heading}>
                    {questions.length} soal pilihan ganda
                  </Text>

                  <Text style={styles.body}>
                    Topik mencakup Diagram Blok AM/FM, Konversi IF (455 kHz & 10,7 MHz), Limiter, Standar AM, dan Troubleshooting.
                  </Text>

                  <View style={styles.scoreSummaryBox}>
                    <Ionicons name="ribbon" size={20} color="#246303" />
                    <Text style={styles.scoreSummaryText}>
                      {owned && progress.quiz.best !== null
                        ? `Nilai terbaik: ${progress.quiz.best}/100. Hasil terakhir: ${
                            progress.quiz.history[0]?.score ?? progress.quiz.best
                          }/100.`
                        : 'Belum ada nilai tersimpan.'}
                    </Text>
                  </View>
                </DuoCard>

                <DuoButton
                  label="Mulai Kuis"
                  variant="green"
                  size="large"
                  icon={<Ionicons name="play" size={18} color="#FFFFFF" />}
                  onPress={start}
                />

                <DuoButton
                  label="Buka Simulasi"
                  variant="white"
                  size="medium"
                  onPress={() => router.push('/materi/simulasi')}
                />
              </View>
            )}

            {phase === 'questions' && question && (
              <View style={styles.section}>
                <View style={styles.progressWrap}>
                  <View style={styles.progressHeader}>
                    <Text style={styles.questionCounter}>
                      Soal {index + 1} dari {questions.length} / {question.topic}
                    </Text>
                    <DuoBadge label={question.topic} variant="slate" />
                  </View>
                  <ProgressBar progress={(index + 1) / questions.length} height={8} />
                </View>

                <DuoCard variant="default" style={styles.questionCard}>
                  <Text style={styles.questionText}>{question.question}</Text>
                </DuoCard>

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
                        onPress={() =>
                          setAnswers((previous) =>
                            previous.map((answer, i) =>
                              i === index ? optionIndex : answer
                            )
                          )
                        }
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
                          {letter}. {option}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                <DuoButton
                  label={
                    index === questions.length - 1
                      ? 'Selesai & Lihat Nilai'
                      : 'Soal Berikutnya'
                  }
                  variant="green"
                  size="large"
                  disabled={answers[index] === null}
                  onPress={() => {
                    if (index === questions.length - 1) {
                      finish();
                    } else {
                      setIndex(index + 1);
                      scroll.current?.scrollTo({ y: 0, animated: false });
                    }
                  }}
                />

                {index > 0 && (
                  <DuoButton
                    label="Soal Sebelumnya"
                    variant="white"
                    size="medium"
                    onPress={() => setIndex(index - 1)}
                  />
                )}
              </View>
            )}

            {phase === 'results' && result && (
              <View style={styles.section}>
                <DuoCard
                  variant="default"
                  style={[
                    styles.resultBanner,
                    result.score >= 75 ? styles.resultPass : styles.resultRetry,
                  ]}
                >
                  <View style={styles.resultTopRow} accessibilityLiveRegion="polite">
                    <View>
                      <Text style={styles.resultLabel}>NILAI AKHIR</Text>
                      <Text style={styles.resultScore}>{result.score}/100</Text>
                    </View>
                    <DuoBadge
                      label={result.score >= 75 ? 'LULUS TARGET' : 'PERLU LATIHAN'}
                      variant={result.score >= 75 ? 'greenPill' : 'amber'}
                    />
                  </View>

                  <Text style={styles.heading}>
                    {result.score >= 75 ? 'Target tercapai' : 'Masih bisa ditingkatkan'}
                  </Text>

                  <Text style={styles.body}>
                    {result.correct} dari {questions.length} jawaban benar.{' '}
                    {result.score >= 75
                      ? 'Tinjau pembahasan untuk menguatkan pemahamanmu.'
                      : 'Pelajari pembahasan di bawah, lalu coba lagi saat siap.'}
                  </Text>

                  <View style={styles.topicGrid}>
                    {Object.entries(result.byTopic).map(([topic, stat]) => (
                      <View key={topic} style={styles.topicStatPill}>
                        <Text style={styles.topicStatLabel}>{topic}</Text>
                        <Text style={styles.topicStatValue}>
                          {stat.correct}/{stat.total}
                        </Text>
                      </View>
                    ))}
                  </View>
                </DuoCard>

                <Text style={styles.heading}>Pembahasan jawaban</Text>

                {questions.map((item, i) => {
                  const isCorrect = answers[i] === item.correctIndex;
                  return (
                    <DuoCard
                      key={item.id}
                      variant="default"
                      style={[
                        styles.reviewCard,
                        isCorrect ? styles.reviewCardCorrect : styles.reviewCardWrong,
                      ]}
                    >
                      <View style={styles.reviewHeader}>
                        <Text
                          style={[
                            styles.reviewStatus,
                            isCorrect ? styles.statusCorrectText : styles.statusWrongText,
                          ]}
                        >
                          {i + 1}. {isCorrect ? 'Benar' : 'Salah'} / {item.topic}
                        </Text>
                        <Ionicons
                          name={isCorrect ? 'checkmark-circle' : 'close-circle'}
                          size={20}
                          color={isCorrect ? '#1E5000' : '#93000A'}
                        />
                      </View>

                      <Text style={styles.reviewQuestion}>{item.question}</Text>

                      <View style={styles.answerCompareBox}>
                        <Text style={styles.answerRow}>
                          Jawabanmu: {item.options[answers[i]!]}
                        </Text>
                        <Text style={styles.correctAnswerRow}>
                          Jawaban benar: {item.options[item.correctIndex]}
                        </Text>
                      </View>

                      <Text style={styles.explanationText}>{item.explanation}</Text>
                    </DuoCard>
                  );
                })}

                <DuoButton
                  label="Ulangi Kuis"
                  variant="green"
                  size="large"
                  icon={<Ionicons name="refresh" size={18} color="#FFFFFF" />}
                  onPress={start}
                />
              </View>
            )}
          </>
        )}

        {auth.isGuest && (
          <View style={styles.guestNotice}>
            <Text style={styles.guestNoticeText}>
              Mode tamu: nilai hanya tampil selama sesi ini dan tidak disimpan ke akun.
            </Text>
          </View>
        )}

        {phase !== 'questions' && (
          <DuoButton
            label="Kembali ke Materi"
            variant="white"
            size="medium"
            onPress={() => router.push('/(tabs)/materi')}
          />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: tokens.colors.background,
  },
  topAppBar: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1.5,
    borderBottomColor: tokens.colors.border,
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 12,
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
    backgroundColor: '#F5F3F3',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: tokens.colors.border,
    borderBottomWidth: 3,
    borderBottomColor: tokens.colors.borderDark,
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
  content: {
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
    paddingHorizontal: tokens.spacing.lg,
    paddingTop: tokens.spacing.md,
    paddingBottom: 48,
    gap: 18,
  },
  introSection: {
    gap: 6,
  },
  title: {
    fontSize: 26,
    lineHeight: 32,
    fontWeight: '900',
    color: tokens.colors.text,
  },
  heading: {
    fontSize: 18,
    lineHeight: 25,
    fontWeight: '800',
    color: tokens.colors.text,
  },
  body: {
    fontSize: 14,
    lineHeight: 21,
    color: tokens.colors.textSecondary,
  },
  section: {
    gap: 14,
  },
  overviewCard: {
    gap: 12,
  },
  overviewHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  targetTag: {
    fontSize: 12,
    fontWeight: '800',
    color: '#526049',
  },
  scoreSummaryBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#EEFCE6',
  },
  scoreSummaryText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '700',
    color: '#1E5000',
  },
  progressWrap: {
    gap: 8,
  },
  progressHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  questionCounter: {
    fontSize: 13,
    fontWeight: '800',
    color: '#526049',
  },
  questionCard: {
    paddingVertical: 18,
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
    minHeight: 58,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: tokens.radii.lg,
    borderWidth: 2,
    borderColor: tokens.colors.border,
    borderBottomWidth: 4,
    borderBottomColor: tokens.colors.borderDark,
    backgroundColor: tokens.colors.surface,
  },
  optionCardSelected: {
    borderColor: '#2B6C00',
    borderBottomColor: '#2B6C00',
    backgroundColor: '#EEFCE6',
  },
  pressed: {
    transform: [{ translateY: 1 }],
    opacity: 0.9,
  },
  letterBadge: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: '#EFEDED',
    alignItems: 'center',
    justifyContent: 'center',
  },
  letterBadgeSelected: {
    backgroundColor: '#58CC02',
  },
  letterText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#526049',
  },
  letterTextSelected: {
    color: '#FFFFFF',
  },
  optionText: {
    flex: 1,
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '600',
    color: tokens.colors.text,
  },
  optionTextSelected: {
    fontWeight: '800',
    color: '#1E5000',
  },
  resultBanner: {
    gap: 10,
  },
  resultPass: {
    backgroundColor: '#EEFCE6',
    borderColor: '#58CC02',
    borderBottomColor: '#46A302',
  },
  resultRetry: {
    backgroundColor: '#FFFBEA',
    borderColor: '#F59E0B',
    borderBottomColor: '#D97706',
  },
  resultTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  resultLabel: {
    fontSize: 11,
    fontWeight: '900',
    color: '#526049',
    letterSpacing: 0.4,
  },
  resultScore: {
    fontSize: 34,
    lineHeight: 40,
    fontWeight: '900',
    color: tokens.colors.text,
  },
  topicGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  topicStatPill: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: tokens.colors.border,
    paddingHorizontal: 10,
    paddingVertical: 6,
    gap: 2,
  },
  topicStatLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#526049',
  },
  topicStatValue: {
    fontSize: 13,
    fontWeight: '800',
    color: tokens.colors.text,
  },
  reviewCard: {
    gap: 10,
  },
  reviewCardCorrect: {
    borderColor: '#86EFAC',
    borderBottomColor: '#4ADE80',
    backgroundColor: '#FFFFFF',
  },
  reviewCardWrong: {
    borderColor: '#FCA5A5',
    borderBottomColor: '#F87171',
    backgroundColor: '#FFFFFF',
  },
  reviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  reviewStatus: {
    fontSize: 12,
    fontWeight: '900',
  },
  statusCorrectText: {
    color: '#1E5000',
  },
  statusWrongText: {
    color: '#93000A',
  },
  reviewQuestion: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '800',
    color: tokens.colors.text,
  },
  answerCompareBox: {
    backgroundColor: '#F5F3F3',
    borderRadius: 10,
    padding: 10,
    gap: 4,
  },
  answerRow: {
    fontSize: 13,
    lineHeight: 19,
    color: tokens.colors.textSecondary,
    fontWeight: '600',
  },
  correctAnswerRow: {
    fontSize: 13,
    lineHeight: 19,
    color: '#1E5000',
    fontWeight: '800',
  },
  explanationText: {
    fontSize: 14,
    lineHeight: 20,
    color: tokens.colors.textSecondary,
  },
  errorText: {
    fontSize: 14,
    lineHeight: 20,
    color: '#93000A',
    fontWeight: '700',
  },
  guestNotice: {
    padding: 12,
    borderRadius: tokens.radii.md,
    backgroundColor: '#FFFBEA',
    borderWidth: 1.5,
    borderColor: '#FDE68A',
  },
  guestNoticeText: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '700',
    color: '#92400E',
  },
});
