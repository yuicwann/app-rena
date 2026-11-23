import React, { useEffect, useState } from 'react';
import { View, Pressable, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { tokens } from '@/shared/theme/tokens';
import { Text } from '@/shared/ui/Text';
import { DuoCard } from '@/shared/ui/DuoCard';
import { DuoButton } from '@/shared/ui/DuoButton';
import { DuoBadge } from '@/shared/ui/DuoBadge';
import { ProgressBar } from '@/shared/ui/ProgressBar';
import { RadioBlockDiagram, RadioBlockId, RADIO_BLOCKS } from '@/shared/ui/RadioBlockDiagram';
import { useProgressStore } from '@/store/progressStore';
import { OscilloscopeCanvas } from './OscilloscopeSim/OscilloscopeCanvas';

export function SignalFlow({
  active,
  reducedMotion,
}: {
  active: boolean;
  reducedMotion: boolean;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<'AM' | 'FM'>('FM');
  const [selected, setSelected] = useState<RadioBlockId>('ANT');
  const [visited, setVisited] = useState<RadioBlockId[]>(['ANT']);
  const [playing, setPlaying] = useState(false);
  const [finished, setFinished] = useState(false);

  const frequency = mode === 'AM' ? '455 kHz' : '10,7 MHz';

  useEffect(() => {
    if (!playing || !active || reducedMotion) return;
    const timer = setInterval(() => {
      setSelected((previous) => {
        const currentIndex = RADIO_BLOCKS.findIndex((block) => block.id === previous);
        const nextBlock = RADIO_BLOCKS[(currentIndex + 1) % RADIO_BLOCKS.length]!.id;
        setVisited((items) => (items.includes(nextBlock) ? items : [...items, nextBlock]));
        useProgressStore.getState().inspectSimulasiBlock(`${mode}:${nextBlock}`);
        return nextBlock;
      });
    }, 2200);
    return () => clearInterval(timer);
  }, [playing, active, reducedMotion, mode]);

  const stageSpecs: Record<
    RadioBlockId,
    { description: string; input: string; process: string; output: string }
  > = {
    ANT: {
      description:
        'Antena menangkap gelombang elektromagnetik RF dari udara. Sinyalnya masih lemah dan membawa informasi suara.',
      input: 'Gelombang udara',
      process: 'Induksi antena',
      output: mode === 'AM' ? 'RF lemah 535-1605 kHz' : 'RF lemah 88-108 MHz',
    },
    TUN: {
      description: `Tuner memilih stasiun, lalu Mixer mencampur RF dengan osilator lokal sehingga menghasilkan sinyal IF ${frequency}.`,
      input: mode === 'AM' ? 'RF 535-1605 kHz' : 'RF 88-108 MHz',
      process: 'Tuning + Mixer LO',
      output: `Sinyal IF ${frequency}`,
    },
    IF: {
      description: `Penguat IF memperkuat sinyal pada frekuensi tetap ${frequency} agar selektif dan stabil sebelum dideteksi.`,
      input: `IF lemah ${frequency}`,
      process: 'Filter & Penguatan',
      output: `IF kuat ${frequency}`,
    },
    LIM:
      mode === 'FM'
        ? {
            description:
              'Limiter memangkas lonjakan amplitudo akibat noise sehingga sinyal FM lebih bersih sebelum masuk detektor.',
            input: 'IF 10,7 MHz + noise',
            process: 'Pemotongan amplitudo',
            output: 'Amplitudo rata (FM)',
          }
        : {
            description:
              'Pada AM, sinyal melewati jalur tanpa limiter. Perubahan amplitudo harus tetap utuh karena membawa informasi suara.',
            input: 'IF AM 455 kHz',
            process: 'Jalur dilewati (bypass)',
            output: 'Selubung AM utuh',
          },
    DET: {
      description: `Detektor ${mode} mengambil kembali informasi suara dari sinyal termodulasi menjadi sinyal audio dasar.`,
      input: `IF ${frequency}`,
      process: mode === 'FM' ? 'Diskriminator FM' : 'Detektor selubung AM',
      output: 'Sinyal audio lemah',
    },
    AMP: {
      description:
        'Penguat audio memperbesar daya sinyal audio dari detektor agar mampu menggerakkan speaker hingga terdengar suara.',
      input: 'Audio lemah (mV)',
      process: 'Penguatan daya AF',
      output: 'Suara jernih di speaker',
    },
  };

  const select = (id: RadioBlockId) => {
    setSelected(id);
    setVisited((items) => (items.includes(id) ? items : [...items, id]));
    useProgressStore.getState().inspectSimulasiBlock(`${mode}:${id}`);
  };

  const changeMode = (value: 'AM' | 'FM') => {
    if (value === mode) return;
    setMode(value);
    setSelected('ANT');
    setVisited(['ANT']);
    setFinished(false);
    setPlaying(false);
  };

  const stage =
    selected === 'ANT'
      ? 'rf'
      : selected === 'DET' || selected === 'AMP'
      ? 'audio'
      : 'mixer_if';
  const currentSpec = stageSpecs[selected];
  const currentBlockLabel = RADIO_BLOCKS.find((block) => block.id === selected)!.label;

  return (
    <View style={styles.container}>
      <DuoCard variant="default" style={styles.controlCard}>
        <View style={styles.headerRow}>
          <View style={styles.titleCol}>
            <Text style={styles.cardHeading}>Radio bekerja normal</Text>
            <Text style={styles.cardSub}>
              Amati perubahan wujud sinyal dari Antena sampai Penguat Audio.
            </Text>
          </View>
          <View style={styles.modeRow}>
            {(['AM', 'FM'] as const).map((value) => {
              const activeMode = mode === value;
              return (
                <Pressable
                  key={value}
                  accessibilityRole="button"
                  accessibilityLabel={`Mode ${value}`}
                  accessibilityState={{ selected: activeMode }}
                  onPress={() => changeMode(value)}
                  style={({ pressed }) => [
                    styles.modeChip,
                    activeMode && styles.modeChipActive,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text
                    style={[
                      styles.modeChipText,
                      activeMode && styles.modeChipTextActive,
                    ]}
                  >
                    {value}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.progressSection}>
          <View style={styles.progressLabels}>
            <Text style={styles.progressText}>
              {visited.length}/6 blok sudah diamati pada mode {mode}.
            </Text>
            <DuoBadge label={`Mode ${mode}`} variant="greenPill" />
          </View>
          <ProgressBar progress={visited.length / 6} height={8} />
        </View>

        <DuoButton
          variant={playing ? 'white' : 'green'}
          size="medium"
          disabled={reducedMotion}
          label={
            reducedMotion
              ? 'Animasi mengikuti pengaturan kurangi gerakan'
              : playing
              ? 'Jeda sinyal'
              : 'Putar sinyal'
          }
          icon={
            <Ionicons
              name={playing ? 'pause' : 'play'}
              size={18}
              color={playing ? '#4B4B4B' : '#FFFFFF'}
            />
          }
          onPress={() => setPlaying(!playing)}
        />
      </DuoCard>

      <View style={styles.diagramSection}>
        <Text style={styles.sectionLabel}>
          Ketuk blok di bawah atau tekan Putar sinyal untuk melihat perjalanan sinyal secara berurutan:
        </Text>
        <RadioBlockDiagram
          mode={mode}
          selected={selected}
          visited={visited}
          onSelect={select}
        />
      </View>

      <DuoCard variant="active" style={styles.monitorCard}>
        <View style={styles.monitorHeader} accessibilityLiveRegion="polite">
          <Text style={styles.monitorTag}>BLOK TERPILIH</Text>
          <Text style={styles.monitorHeading}>{currentBlockLabel}</Text>
          <Text style={styles.body}>{currentSpec.description}</Text>
        </View>

        <View style={styles.transformGrid}>
          <View style={styles.transformCell}>
            <Text style={styles.transformLabel}>Masuk</Text>
            <Text style={styles.transformValue}>{currentSpec.input}</Text>
          </View>
          <View style={styles.transformCell}>
            <Text style={styles.transformLabel}>Proses</Text>
            <Text style={styles.transformValue}>{currentSpec.process}</Text>
          </View>
          <View style={styles.transformCell}>
            <Text style={styles.transformLabel}>Keluar</Text>
            <Text style={styles.transformValue}>{currentSpec.output}</Text>
          </View>
        </View>

        <OscilloscopeCanvas
          mode={mode}
          stage={stage}
          isPlaying={playing && !reducedMotion}
          isFocused={active}
          timeDivScale={1}
          voltDivScale={selected === 'ANT' ? 0.5 : selected === 'AMP' ? 1.3 : 1}
        />

        <Text style={styles.caption}>
          Ilustrasi bentuk sinyal, bukan skala frekuensi atau tegangan nyata.
        </Text>
      </DuoCard>

      {!finished ? (
        <DuoButton
          variant="green"
          size="large"
          label="Selesaikan pengamatan"
          disabled={visited.length < 6}
          icon={<Ionicons name="checkmark-circle" size={20} color="#FFFFFF" />}
          onPress={() => {
            useProgressStore.getState().recordSimulasiRun(mode, new Date().toISOString());
            setFinished(true);
            setPlaying(false);
          }}
        />
      ) : (
        <View style={styles.successBlock}>
          <DuoCard variant="default" style={styles.successCard}>
            <View style={styles.successHeader}>
              <Ionicons name="checkmark-circle" size={24} color="#246303" />
              <Text style={styles.successTitle}>Pengamatan selesai</Text>
            </View>
            <Text style={styles.body}>
              Kamu sudah mengamati seluruh alur sinyal normal pada mode {mode}. Lanjut ke latihan mencari kerusakan atau uji pemahaman di kuis evaluasi.
            </Text>
          </DuoCard>

          <DuoButton
            variant="green"
            size="large"
            label="Lanjut ke Evaluasi"
            icon={<Ionicons name="ribbon" size={18} color="#FFFFFF" />}
            onPress={() => router.push('/(tabs)/evaluasi')}
          />
          <DuoButton
            variant="white"
            size="medium"
            label="Latihan Troubleshooting"
            icon={<Ionicons name="construct" size={18} color="#4B4B4B" />}
            onPress={() => router.push('/(tabs)/troubleshoot')}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 16,
  },
  controlCard: {
    gap: 14,
  },
  headerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  titleCol: {
    flex: 1,
    minWidth: 180,
    gap: 4,
  },
  cardHeading: {
    fontSize: 18,
    fontWeight: '800',
    color: tokens.colors.text,
  },
  cardSub: {
    fontSize: 13,
    lineHeight: 19,
    color: tokens.colors.textSecondary,
  },
  modeRow: {
    flexDirection: 'row',
    backgroundColor: '#EFEDED',
    padding: 3,
    borderRadius: 12,
    gap: 4,
  },
  modeChip: {
    minWidth: 54,
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modeChipActive: {
    backgroundColor: '#58CC02',
  },
  modeChipText: {
    fontSize: 13,
    fontWeight: '800',
    color: tokens.colors.textSecondary,
  },
  modeChipTextActive: {
    color: '#FFFFFF',
  },
  pressed: {
    opacity: 0.85,
  },
  progressSection: {
    gap: 8,
  },
  progressLabels: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    flexWrap: 'wrap',
  },
  progressText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#526049',
  },
  diagramSection: {
    gap: 10,
  },
  sectionLabel: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '700',
    color: '#526049',
  },
  monitorCard: {
    gap: 12,
  },
  monitorHeader: {
    gap: 2,
  },
  monitorTag: {
    fontSize: 11,
    fontWeight: '900',
    color: tokens.colors.primaryDarkText,
    letterSpacing: 0.4,
  },
  monitorHeading: {
    fontSize: 18,
    fontWeight: '800',
    color: tokens.colors.text,
  },
  body: {
    fontSize: 14,
    lineHeight: 21,
    color: tokens.colors.textSecondary,
  },
  transformGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  transformCell: {
    flex: 1,
    minWidth: 96,
    backgroundColor: '#F5F3F3',
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: tokens.colors.border,
    gap: 2,
  },
  transformLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#526049',
  },
  transformValue: {
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '700',
    color: tokens.colors.text,
  },
  caption: {
    fontSize: 12,
    lineHeight: 18,
    color: '#526049',
  },
  successBlock: {
    gap: 12,
  },
  successCard: {
    backgroundColor: '#EEFCE6',
    borderColor: '#58CC02',
    borderBottomColor: '#46A302',
    gap: 8,
  },
  successHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  successTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#1E5000',
  },
});
