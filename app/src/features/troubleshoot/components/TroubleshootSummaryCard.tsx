import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { tokens } from '@/shared/theme/tokens';
import { Text } from '@/shared/ui/Text';
import { DuoCard } from '@/shared/ui/DuoCard';
import { DuoButton } from '@/shared/ui/DuoButton';

interface TroubleshootSummaryCardProps {
  outOfHearts: boolean;
  hearts: number;
  maxHearts: number;
  accuracy: number;
  solvedCount: number;
  totalCases: number;
  onEvaluate: () => void;
  onRestart: () => void;
  onBackToList: () => void;
}

export function TroubleshootSummaryCard({
  outOfHearts,
  hearts,
  maxHearts,
  accuracy,
  solvedCount,
  totalCases,
  onEvaluate,
  onRestart,
  onBackToList,
}: TroubleshootSummaryCardProps) {
  return (
    <DuoCard variant={outOfHearts ? 'default' : 'active'} style={styles.card}>
      <View
        style={[
          styles.trophyBox,
          outOfHearts ? styles.trophyBoxError : styles.trophyBoxSuccess,
        ]}
      >
        <Ionicons
          name={outOfHearts ? 'heart-dislike' : 'trophy'}
          size={40}
          color={outOfHearts ? '#BA1A1A' : '#755B00'}
        />
      </View>

      <Text style={styles.title}>
        {outOfHearts ? 'Nyawa Habis!' : 'Praktikum Selesai!'}
      </Text>
      <Text style={styles.subtitle}>
        {outOfHearts
          ? 'Ukur sinyal blok lebih teliti pada langkah pertama untuk membandingkan sinyal masuk dan keluar sebelum memilih biang kerok.'
          : `Kamu berhasil mendiagnosis ${solvedCount} dari ${totalCases} studi kasus kerusakan radio penerima.`}
      </Text>

      <View style={styles.statsRow}>
        <View style={[styles.statCard, styles.statCardRose]}>
          <Text style={styles.statLabelRose}>SISA DARAH</Text>
          <Text style={styles.statValueRose}>
            {hearts}/{maxHearts}
          </Text>
        </View>
        <View style={[styles.statCard, styles.statCardBlue]}>
          <Text style={styles.statLabelBlue}>AKURASI DIAGNOSIS</Text>
          <Text style={styles.statValueBlue}>{accuracy}%</Text>
        </View>
      </View>

      <View style={styles.actions}>
        {!outOfHearts && (
          <DuoButton
            label="Lanjut ke Evaluasi"
            variant="green"
            size="medium"
            icon={<Ionicons name="ribbon" size={18} color="#FFFFFF" />}
            onPress={onEvaluate}
          />
        )}
        <DuoButton
          label="Ulangi Latihan"
          variant={outOfHearts ? 'green' : 'white'}
          size="medium"
          icon={
            <Ionicons
              name="refresh"
              size={18}
              color={outOfHearts ? '#FFFFFF' : '#4B4B4B'}
            />
          }
          onPress={onRestart}
        />
        <DuoButton
          label="Kembali ke Daftar Kasus"
          variant="white"
          size="medium"
          onPress={onBackToList}
        />
      </View>
    </DuoCard>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    gap: 14,
    padding: 20,
  },
  trophyBox: {
    width: 80,
    height: 80,
    borderRadius: 24,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  trophyBoxSuccess: {
    backgroundColor: '#FFFBEA',
    borderColor: '#FFC800',
  },
  trophyBoxError: {
    backgroundColor: '#FFDAD6',
    borderColor: '#BA1A1A',
  },
  title: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '900',
    color: tokens.colors.text,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
    color: '#526049',
    textAlign: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    width: '100%',
    gap: 12,
  },
  statCard: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 2,
    padding: 12,
    alignItems: 'center',
    gap: 4,
  },
  statCardRose: {
    backgroundColor: '#FFDAD6',
    borderColor: '#FCA5A5',
  },
  statCardBlue: {
    backgroundColor: tokens.colors.secondaryLight,
    borderColor: '#BAE6FD',
  },
  statLabelRose: {
    fontSize: 11,
    fontWeight: '900',
    color: '#93000A',
    textAlign: 'center',
  },
  statValueRose: {
    fontSize: 22,
    fontWeight: '900',
    color: '#93000A',
  },
  statLabelBlue: {
    fontSize: 11,
    fontWeight: '900',
    color: '#006590',
    textAlign: 'center',
  },
  statValueBlue: {
    fontSize: 22,
    fontWeight: '900',
    color: '#006590',
  },
  actions: {
    width: '100%',
    gap: 10,
  },
});
