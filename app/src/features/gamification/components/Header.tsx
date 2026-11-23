import React from 'react';
import { View, StyleSheet, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { tokens } from '@/shared/theme/tokens';
import { Text } from '@/shared/ui/Text';
import { DuoBadge } from '@/shared/ui/DuoBadge';
import { getInitials } from '@/shared/lib/initials';
import { getMaterialProgress } from '@/shared/lib/learningProgress';
import { useAuthStore } from '@/store/authStore';
import { useSettingsStore } from '@/store/settingsStore';
import { useProgressStore } from '@/store/progressStore';

export function Header() {
  const router = useRouter();
  const auth = useAuthStore();
  const progress = useProgressStore();
  const storeNickname = useSettingsStore((s) => s.nickname);

  const signedIn = !auth.isGuest && !!auth.tokens?.accessToken;
  const owned =
    signedIn &&
    !!auth.user?.id &&
    (progress.userId === auth.user.id || progress.userId === null);
  const completed = owned ? progress.completedSteps : [];
  const material = getMaterialProgress(completed);
  const simulated = owned && progress.simulasi.runs.length > 0;
  const troubleshootSolved =
    owned && Object.values(progress.troubleshoot).some((entry) => entry.solved);
  const evaluated = owned && progress.quiz.history.length > 0;

  const flowPercent = signedIn
    ? Math.min(
        100,
        material.count * 15 +
          (simulated ? 15 : 0) +
          (troubleshootSolved ? 10 : 0) +
          (evaluated ? 15 : 0)
      )
    : 0;

  const studentName =
    auth.user?.username ||
    storeNickname ||
    (auth.isGuest ? 'Siswa Tamu' : 'Aris Pratama');
  const studentProgram = auth.user?.class?.name
    ? `${auth.user.class.name} : TAV`
    : 'SMK Jurusan Audio Video (TAV)';
  const initials = getInitials(studentName);

  return (
    <View style={styles.container}>
      <View style={styles.greetingCol}>
        <Text variant="titleMedium" style={styles.greetingTitle}>
          Halo, {studentName}
        </Text>
        <Text variant="bodySmall" style={styles.programSubtitle}>
          {studentProgram}
        </Text>
      </View>

      <View style={styles.rightSection}>
        <DuoBadge
          label={!signedIn ? 'Mode Tamu' : `${flowPercent}%`}
          variant={!signedIn ? 'amber' : 'greenWash'}
          textStyle={styles.progressBadgeText}
        />

        <Pressable
          onPress={() => router.push('/profil')}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel={`Profil ${studentName}`}
          style={({ pressed }) => [styles.avatarButton, pressed && styles.avatarPressed]}
        >
          <View style={styles.avatarRing}>
            <View style={styles.avatarInner}>
              <Text style={styles.avatarInitials}>{initials}</Text>
            </View>
          </View>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: tokens.spacing.sm,
    marginBottom: tokens.spacing.sm,
  },
  greetingCol: {
    flex: 1,
    paddingRight: tokens.spacing.sm,
  },
  greetingTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: tokens.colors.text,
    letterSpacing: -0.3,
  },
  programSubtitle: {
    fontSize: 13,
    color: '#526049',
    fontWeight: '600',
    marginTop: 2,
  },
  rightSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: tokens.spacing.sm,
  },
  progressBadgeText: {
    fontSize: 12,
    fontWeight: '900',
  },
  avatarButton: {
    position: 'relative',
  },
  avatarPressed: {
    transform: [{ scale: 0.95 }],
  },
  avatarRing: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: tokens.colors.surface,
    borderWidth: 2,
    borderColor: tokens.colors.border,
    borderBottomWidth: 3,
    borderBottomColor: tokens.colors.borderDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInner: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: tokens.colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitials: {
    fontSize: 14,
    fontWeight: '900',
    color: tokens.colors.primaryDarkText,
  },
});
