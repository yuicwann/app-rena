import React, { useState, useCallback } from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import { tokens } from '@/shared/theme/tokens';
import { Text } from '@/shared/ui/Text';
import { Header } from '@/features/gamification';
import { t } from '@/i18n';
import { SimulasiTabBar, SimulationTab } from './components/SimulasiTabBar';
import { RadioReceptionSim } from './components/RadioReceptionSim';
import { OscilloscopeSim } from './components/OscilloscopeSim';

export function SimulasiScreen() {
  const [activeTab, setActiveTab] = useState<SimulationTab>('reception');
  const [isFocused, setIsFocused] = useState<boolean>(true);

  // Hentikan animasi saat layar tidak fokus / user berpindah tab
  useFocusEffect(
    useCallback(() => {
      setIsFocused(true);
      return () => {
        setIsFocused(false);
      };
    }, [])
  );

  return (
    <SafeAreaView style={styles.page} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Header />

        <View style={styles.headerBanner}>
          <Text variant="titleMedium" style={styles.title}>
            {t('simulasi.title')}
          </Text>
          <Text variant="bodySmall" color="#526049">
            {activeTab === 'reception'
              ? 'Standar AM & Fisika Penalaan Antena'
              : 'Analisis Sinyal Superheterodyne & Osiloskop CRT'}
          </Text>
        </View>

        <SimulasiTabBar activeTab={activeTab} onTabChange={setActiveTab} />

        {activeTab === 'reception' && <RadioReceptionSim isFocused={isFocused} />}

        {activeTab === 'oscilloscope' && <OscilloscopeSim isFocused={isFocused} />}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: tokens.colors.background,
  },
  content: {
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
    paddingHorizontal: tokens.spacing.lg,
    paddingTop: 4,
    paddingBottom: 100,
    gap: tokens.spacing.md,
  },
  headerBanner: {
    gap: 2,
  },
  title: {
    fontWeight: '800',
    color: tokens.colors.text,
  },
});
