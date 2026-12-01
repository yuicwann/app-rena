import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, Alert, Switch, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { tokens } from '@/shared/theme/tokens';
import { Text } from '@/shared/ui/Text';
import { DuoCard } from '@/shared/ui/DuoCard';
import { DuoButton } from '@/shared/ui/DuoButton';
import { DuoTextInput } from '@/shared/ui/DuoTextInput';
import { DuoSelect } from '@/shared/ui/DuoSelect';
import { DuoAlert } from '@/shared/ui/DuoAlert';
import { FIXED_CLASSES } from '@/shared/constants/classes';
import { useSettingsStore } from '@/store/settingsStore';
import { useProgressStore } from '@/store/progressStore';
import { useAuthStore } from '@/store/authStore';
import { getInitials } from '@/shared/lib/initials';
import { t } from '@/i18n';

export function ProfilScreen() {
  const router = useRouter();
  const authUser = useAuthStore((s) => s.user);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isGuest = useAuthStore((s) => s.isGuest);
  const isLoading = useAuthStore((s) => s.isLoading);
  const updateProfile = useAuthStore((s) => s.updateProfile);
  const clearError = useAuthStore((s) => s.clearError);
  const logout = useAuthStore((s) => s.logout);

  const storeNickname = useSettingsStore((s) => s.nickname);
  const nickname = authUser?.username || storeNickname || 'Siswa';
  const currentClassName = authUser?.class?.name || '';
  const sound = useSettingsStore((s) => s.sound);
  const setSound = useSettingsStore((s) => s.setSound);
  const haptics = useSettingsStore((s) => s.haptics);
  const setHaptics = useSettingsStore((s) => s.setHaptics);
  const resetProgress = useProgressStore((s) => s.resetProgress);

  const defaultSelectedClass = FIXED_CLASSES.includes(
    currentClassName as (typeof FIXED_CLASSES)[number]
  )
    ? currentClassName
    : FIXED_CLASSES[0];

  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(nickname);
  const [editClass, setEditClass] = useState(defaultSelectedClass);
  const [formError, setFormError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const initials = getInitials(nickname);

  const openEditor = () => {
    setEditName(nickname);
    setEditClass(
      FIXED_CLASSES.includes(currentClassName as (typeof FIXED_CLASSES)[number])
        ? currentClassName
        : FIXED_CLASSES[0]
    );
    setFormError(null);
    setSaveSuccess(false);
    clearError();
    setIsEditing(true);
  };

  const cancelEditor = () => {
    setFormError(null);
    clearError();
    setIsEditing(false);
  };

  const handleSaveProfile = async () => {
    const cleanName = editName.trim();
    const cleanClass = editClass.trim();

    if (cleanName.length < 2) {
      setFormError('Nama siswa minimal 2 karakter.');
      return;
    }
    if (!cleanClass) {
      setFormError('Nama kelas wajib dipilih.');
      return;
    }

    setFormError(null);
    const result = await updateProfile({ username: cleanName, className: cleanClass });
    if (result.success) {
      setIsEditing(false);
      setSaveSuccess(true);
    } else {
      setFormError(result.error || 'Gagal memperbarui profil.');
    }
  };

  const handleReset = () => {
    Alert.alert(
      'Reset Progres Belajar?',
      'Semua progres materi dan skor kuis akan dikembalikan ke awal. Tindakan ini tidak dapat dibatalkan.',
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: () => {
            resetProgress();
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.page} edges={['top', 'bottom']}>
      <View style={styles.topAppBar}>
        <View style={styles.topRow}>
          <Pressable
            onPress={() => router.back()}
            style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel="Kembali"
          >
            <Ionicons name="arrow-back" size={20} color={tokens.colors.text} accessible={false} />
          </Pressable>
          <Text style={styles.topTitle}>Profil Siswa</Text>
        </View>
      </View>

      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <DuoCard variant="subtle" style={styles.profileCard}>
          <View style={styles.avatarRow}>
            <View style={styles.avatarCircle}>
              <Text variant="titleMedium" style={styles.avatarText}>
                {initials}
              </Text>
            </View>
            <View style={styles.nameDetails}>
              <Text variant="titleSmall" style={styles.nickname}>
                {nickname}
              </Text>
              <Text variant="bodySmall" color={tokens.colors.textSecondary}>
                {currentClassName || 'Belum pilih kelas'}
              </Text>
            </View>
            {!isEditing && (
              <Pressable
                onPress={openEditor}
                style={({ pressed }) => [styles.editToggleBtn, pressed && styles.pressed]}
                accessibilityRole="button"
                accessibilityLabel="Edit Profil"
              >
                <Ionicons name="create-outline" size={16} color="#2B6C00" accessible={false} />
                <Text style={styles.editToggleText}>Edit</Text>
              </Pressable>
            )}
          </View>

          {saveSuccess && !isEditing && (
            <DuoAlert variant="success" message="Profil berhasil diperbarui." />
          )}

          {isEditing && (
            <View style={styles.editForm}>
              {formError && <DuoAlert variant="error" message={formError} />}

              <DuoTextInput
                label="Nama Siswa"
                placeholder="Nama siswa"
                value={editName}
                onChangeText={(text) => {
                  setEditName(text);
                  if (formError) setFormError(null);
                }}
                leftIcon="person-outline"
                autoCapitalize="words"
                maxLength={50}
              />

              <DuoSelect
                label="Kelas"
                placeholder="Pilih kelas"
                value={editClass}
                options={[...FIXED_CLASSES]}
                onSelect={(val) => {
                  setEditClass(val);
                  if (formError) setFormError(null);
                }}
                leftIcon="school-outline"
                allowCustom={false}
              />

              <View style={styles.editActions}>
                <DuoButton
                  label="Batal"
                  variant="white"
                  size="medium"
                  onPress={cancelEditor}
                  disabled={isLoading}
                  style={styles.editActionBtn}
                />
                <DuoButton
                  label="Simpan"
                  variant="green"
                  size="medium"
                  loading={isLoading}
                  onPress={handleSaveProfile}
                  style={styles.editActionBtn}
                />
              </View>
            </View>
          )}
        </DuoCard>

        <DuoCard variant="subtle" style={styles.sectionCard}>
          <Text variant="titleSmall" style={styles.sectionTitle}>
            Akun &amp; Kelas
          </Text>
          <View style={styles.accountInfoRow}>
            <View style={styles.accountTextCol}>
              <Text variant="bodySmall" style={styles.accountStatusLabel}>
                {isAuthenticated && !isGuest
                  ? 'Status: Terdaftar di Kelas'
                  : 'Status: Mode Tamu'}
              </Text>
              <Text variant="body" style={styles.accountClassName}>
                {currentClassName || 'Belum Terhubung ke Kelas'}
              </Text>
            </View>
          </View>
          <DuoButton
            label={isAuthenticated && !isGuest ? 'Logout / Ganti Akun' : 'Masuk atau Daftarkan Kelas'}
            variant={isAuthenticated && !isGuest ? 'danger' : 'green'}
            size="medium"
            onPress={() => {
              if (isAuthenticated) {
                logout();
              }
              router.push('/login');
            }}
          />
        </DuoCard>

        <DuoCard variant="subtle" style={styles.sectionCard}>
          <Text variant="titleSmall" style={styles.sectionTitle}>
            {t('profil.settings')}
          </Text>

          <View style={styles.settingRow}>
            <Text variant="body">{t('profil.sound')}</Text>
            <Switch
              value={sound}
              onValueChange={setSound}
              trackColor={{ false: tokens.colors.border, true: tokens.colors.primary }}
            />
          </View>

          <View style={styles.settingRow}>
            <Text variant="body">{t('profil.haptics')}</Text>
            <Switch
              value={haptics}
              onValueChange={setHaptics}
              trackColor={{ false: tokens.colors.border, true: tokens.colors.primary }}
            />
          </View>

          <View style={styles.dangerZone}>
            <DuoButton
              label={t('profil.resetProgress')}
              variant="danger"
              size="medium"
              onPress={handleReset}
            />
          </View>
        </DuoCard>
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
    paddingVertical: 10,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
  },
  backBtn: {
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
  topTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: tokens.colors.text,
  },
  container: {
    flex: 1,
  },
  scrollContent: {
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
    padding: tokens.spacing.lg,
    paddingBottom: tokens.spacing.xxl,
    gap: tokens.spacing.lg,
  },
  profileCard: {
    gap: tokens.spacing.md,
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: tokens.spacing.md,
  },
  avatarCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#D7FFB8',
    borderWidth: 2,
    borderColor: tokens.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontWeight: '800',
    color: '#1E5000',
  },
  nameDetails: {
    flex: 1,
    gap: 2,
  },
  nickname: {
    fontWeight: '800',
    color: tokens.colors.text,
  },
  editToggleBtn: {
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#B8ED9F',
    backgroundColor: '#D7FFB8',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  editToggleText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#1E5000',
  },
  editForm: {
    borderTopWidth: 1,
    borderTopColor: tokens.colors.border,
    paddingTop: tokens.spacing.md,
    gap: tokens.spacing.md,
  },
  editActions: {
    flexDirection: 'row',
    gap: tokens.spacing.sm,
  },
  editActionBtn: {
    flex: 1,
  },
  sectionCard: {
    gap: tokens.spacing.md,
  },
  sectionTitle: {
    fontWeight: '700',
  },
  accountInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: tokens.spacing.xs,
  },
  accountTextCol: {
    flex: 1,
    gap: 2,
  },
  accountStatusLabel: {
    color: tokens.colors.textMuted,
    fontWeight: '700',
    fontSize: 12,
  },
  accountClassName: {
    fontWeight: '800',
    fontSize: 16,
    color: tokens.colors.text,
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: tokens.spacing.xs,
  },
  dangerZone: {
    marginTop: tokens.spacing.sm,
    borderTopWidth: 1,
    borderTopColor: tokens.colors.border,
    paddingTop: tokens.spacing.md,
  },
  pressed: {
    transform: [{ translateY: 1 }],
    opacity: 0.9,
  },
});
