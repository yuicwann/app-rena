import React, { useEffect, useState } from 'react';
import { View, ScrollView, Pressable, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { tokens } from '@/shared/theme/tokens';
import { Text } from '@/shared/ui/Text';
import { getMaterialProgress } from '@/shared/lib/learningProgress';
import { getInitials } from '@/shared/lib/initials';
import { useAuthStore } from '@/store/authStore';
import { useSettingsStore } from '@/store/settingsStore';
import { useProgressStore } from '@/store/progressStore';
import { defaultStudent, materiTopics, modulesData } from './data/dashboardData';
import { StepStatus } from './types/dashboard';
import {
  ActiveModuleCard,
  DashboardTopBar,
  GuestLoginPromptModal,
  TimelineStepRow,
  UpcomingModuleHeader,
} from './components';

export function MateriScreen() {
  const router = useRouter();
  const auth = useAuthStore();
  const progress = useProgressStore();
  const syncWithServer = progress.syncWithServer;
  const nickname = useSettingsStore((state) => state.nickname);
  const [prompt, setPrompt] = useState('');

  const signedIn = !auth.isGuest && !!auth.tokens?.accessToken;
  const owned =
    signedIn &&
    !!auth.user?.id &&
    (progress.userId === auth.user.id || progress.userId === null);
  const completed = owned ? progress.completedSteps : [];
  const material = getMaterialProgress(completed);
  const simulated = owned && progress.simulasi.runs.length > 0;
  const troubleshootEntries = owned ? Object.values(progress.troubleshoot) : [];
  const troubleshootSolved = troubleshootEntries.some((entry) => entry.solved);
  const bestStars = troubleshootEntries.reduce(
    (max, entry) => Math.max(max, entry.bestStars),
    0
  );
  const evaluated = owned && progress.quiz.history.length > 0;
  const bestQuizScore = owned ? progress.quiz.best : null;

  const flowPercent = signedIn
    ? Math.min(
        100,
        material.count * 15 +
          (simulated ? 15 : 0) +
          (troubleshootSolved ? 10 : 0) +
          (evaluated ? 15 : 0)
      )
    : 0;

  const name =
    auth.user?.username ||
    nickname ||
    (auth.isGuest ? 'Siswa Tamu' : defaultStudent.name);

  const studentProgram = auth.user?.class?.name
    ? `${auth.user.class.name} : TAV`
    : defaultStudent.program;

  useEffect(() => {
    if (signedIn && auth.tokens?.accessToken) {
      void syncWithServer(auth.tokens.accessToken, auth.user?.id);
    }
  }, [signedIn, auth.tokens?.accessToken, auth.user?.id, syncWithServer]);

  const openLesson = (index: number) => {
    const topic = materiTopics[index];
    if (!topic) return;
    if (!signedIn) {
      setPrompt(topic.title);
      return;
    }
    const isDone = completed.includes(topic.id);
    const isNext = topic.id === material.next;
    if (!isDone && !isNext) return;
    router.push(topic.route);
  };

  const openStageTab = (
    route: '/materi/simulasi' | '/(tabs)/simulasi' | '/(tabs)/troubleshoot' | '/(tabs)/evaluasi',
    title: string
  ) => {
    if (!signedIn) {
      setPrompt(title);
      return;
    }
    router.push(route);
  };

  const nextTopicIndex = Math.max(
    0,
    materiTopics.findIndex((topic) => topic.id === material.next)
  );

  const module1 = modulesData[0];
  const module2 = modulesData[1];

  const getStagePresentation = (stepId: string, stepTitle: string) => {
    if (stepId === 'm1-s1') {
      const status: StepStatus = material.finished ? 'completed' : 'active';
      const buttonLabel = material.finished
        ? 'Ulangi Materi'
        : material.count > 0
        ? 'Lanjut Materi'
        : 'Mulai Materi';
      return {
        status,
        buttonLabel,
        score: undefined as number | undefined,
        onPressAction: () => openLesson(material.finished ? 0 : nextTopicIndex),
      };
    }

    if (stepId === 'm1-simulasi') {
      const status: StepStatus = simulated
        ? 'completed'
        : material.finished
        ? 'active'
        : 'locked';
      return {
        status,
        buttonLabel: simulated ? 'Buka Ulang Simulasi' : 'Mulai Simulasi Sinyal',
        score: undefined as number | undefined,
        onPressAction:
          signedIn && status === 'locked'
            ? undefined
            : () => openStageTab('/materi/simulasi', stepTitle),
      };
    }

    if (stepId === 'm1-troubleshoot') {
      const status: StepStatus = troubleshootSolved
        ? 'completed'
        : material.finished && simulated
        ? 'active'
        : 'locked';
      return {
        status,
        buttonLabel: troubleshootSolved
          ? 'Latihan Kasus Lain'
          : 'Mulai Kasus Troubleshooting',
        score: bestStars > 0 ? bestStars : undefined,
        onPressAction:
          signedIn && status === 'locked'
            ? undefined
            : () => openStageTab('/(tabs)/troubleshoot', stepTitle),
      };
    }

    const status: StepStatus = evaluated
      ? 'completed'
      : material.finished && simulated && troubleshootSolved
      ? 'active'
      : 'locked';
    return {
      status,
      buttonLabel: evaluated ? 'Lihat Hasil & Ulangi' : 'Mulai Kuis Evaluasi',
      score: bestQuizScore ?? undefined,
      onPressAction:
        signedIn && status === 'locked'
          ? undefined
          : () => openStageTab('/(tabs)/evaluasi', stepTitle),
    };
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <DashboardTopBar
          student={{
            ...defaultStudent,
            name,
            initials: getInitials(name),
            program: studentProgram,
            progressPercentage: flowPercent,
          }}
          isGuest={!signedIn}
        />

        {!signedIn && (
          <Pressable
            onPress={() => router.push('/login')}
            style={({ pressed }) => [styles.guestStrip, pressed && styles.guestStripPressed]}
            accessibilityRole="button"
            accessibilityLabel="Masuk akun kelas untuk membuka dan menyimpan progres"
          >
            <View style={styles.guestStripLeft}>
              <View style={styles.guestStripIconWrapper}>
                <Ionicons name="lock-closed" size={14} color="#92400E" />
              </View>
              <Text style={styles.guestStripTitle}>Mode Siswa Tamu</Text>
            </View>

            <View style={styles.guestLoginButton}>
              <Text style={styles.guestLoginButtonText}>Masuk</Text>
              <Ionicons name="arrow-forward" size={13} color="#FFFFFF" />
            </View>
          </Pressable>
        )}

        {module1 && (
          <ActiveModuleCard
            module={{
              ...module1,
              progressPercentage: flowPercent,
            }}
            isGuestLocked={!signedIn}
          />
        )}

        {module1 && (
          <View style={styles.timelineSection}>
            {module1.steps.map((step, index) => {
              const stage = getStagePresentation(step.id, step.title);
              return (
                <TimelineStepRow
                  key={step.id}
                  step={{
                    ...step,
                    status: signedIn ? stage.status : 'locked',
                    buttonLabel: stage.buttonLabel,
                    score: signedIn ? stage.score : undefined,
                  }}
                  isLast={index === module1.steps.length - 1}
                  isGuestLocked={!signedIn}
                  completedTopicIds={completed}
                  nextTopicId={material.next}
                  onSelectTopic={openLesson}
                  onPressAction={stage.onPressAction}
                />
              );
            })}
          </View>
        )}

        {module2 && <UpcomingModuleHeader module={module2} />}

        {owned && !!progress.syncError && (
          <View style={styles.syncNoteCard}>
            <Ionicons name="cloud-offline-outline" size={16} color="#526049" />
            <Text style={styles.syncNoteText}>
              Server belum terhubung. Progres lokal tetap tersedia di perangkat ini.
            </Text>
          </View>
        )}
      </ScrollView>

      <GuestLoginPromptModal
        visible={!!prompt}
        stepTitle={prompt}
        onClose={() => setPrompt('')}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: tokens.colors.background,
  },
  container: {
    flex: 1,
    backgroundColor: tokens.colors.background,
  },
  scrollContent: {
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
    paddingHorizontal: tokens.spacing.lg,
    paddingTop: 4,
    paddingBottom: 100,
  },
  guestStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 48,
    backgroundColor: '#FFFBEA',
    borderColor: '#FDE68A',
    borderWidth: 1.5,
    borderRadius: tokens.radii.lg,
    paddingVertical: 10,
    paddingHorizontal: tokens.spacing.md,
    marginBottom: tokens.spacing.md,
  },
  guestStripPressed: {
    opacity: 0.85,
  },
  guestStripLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: tokens.spacing.sm,
    flex: 1,
  },
  guestStripIconWrapper: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#FEF3C7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  guestStripTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#92400E',
  },
  guestLoginButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: tokens.colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: tokens.radii.full,
    borderBottomWidth: 2,
    borderBottomColor: tokens.colors.primaryDark,
  },
  guestLoginButtonText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  timelineSection: {
    marginBottom: tokens.spacing.md,
    overflow: 'visible',
  },
  syncNoteCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: tokens.radii.md,
    backgroundColor: '#F5F3F3',
    borderWidth: 1,
    borderColor: tokens.colors.border,
    marginTop: tokens.spacing.sm,
  },
  syncNoteText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
    color: '#526049',
  },
});
