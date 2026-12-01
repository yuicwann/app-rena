import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';
import { TroubleshootCase } from '@/shared/content/schema';
import { RADIO_BLOCKS, RadioBlockId } from '@/shared/ui/RadioBlockDiagram';
import { useSettingsStore } from '@/store/settingsStore';

export type TroubleshootPhase = 'measure' | 'diagnose';

export interface StatusPillStyle {
  label: string;
  bg: string;
  text: string;
  border: string;
}

export interface ComparisonSummary {
  upstreamId: RadioBlockId | null;
  upstreamBlock: (typeof RADIO_BLOCKS)[number] | null;
  upstreamMeasured: boolean;
  upstreamReading: TroubleshootCase['readings'][string] | undefined;
  currentReading: TroubleshootCase['readings'][string];
  note: string;
  isSuspiciousTransition: boolean;
}

export interface MascotDialogue {
  tag: string;
  text: string;
  tone: 'neutral' | 'alert' | 'success' | 'oops';
}

export type TroubleshootHapticKind =
  | 'probeNormal'
  | 'probeFault'
  | 'select'
  | 'step'
  | 'success'
  | 'error';

const AM_CHAIN: readonly RadioBlockId[] = ['ANT', 'TUN', 'IF', 'DET', 'AMP'];
const FM_CHAIN: readonly RadioBlockId[] = ['ANT', 'TUN', 'IF', 'LIM', 'DET', 'AMP'];

export function getStatusPill(status: string): StatusPillStyle {
  if (status === 'NORMAL') {
    return { label: 'NORMAL', bg: '#D7FFB8', text: '#1E5000', border: '#B8ED9F' };
  }
  if (status === 'LOST' || status === 'WEAK' || status === 'DISTORTED') {
    return {
      label: status === 'LOST' ? 'HILANG' : 'ABNORMAL',
      bg: '#FFDAD6',
      text: '#93000A',
      border: '#FCA5A5',
    };
  }
  if (status === 'BYPASS') {
    return { label: 'BYPASS', bg: '#EFEDED', text: '#526049', border: '#CBD5E1' };
  }
  return { label: 'DERAU', bg: '#FFFBEA', text: '#92400E', border: '#FDE68A' };
}

export function isAbnormalStatus(status: string): boolean {
  return status !== 'NORMAL' && status !== 'BYPASS';
}

export function getUpstreamBlockId(
  blockId: RadioBlockId,
  mode: 'AM' | 'FM'
): RadioBlockId | null {
  const chain = mode === 'AM' ? AM_CHAIN : FM_CHAIN;
  const idx = chain.indexOf(blockId);
  return idx > 0 ? chain[idx - 1]! : null;
}

export function getComparisonSummary({
  activeProbe,
  mode,
  measured,
  readings,
}: {
  activeProbe: RadioBlockId;
  mode: 'AM' | 'FM';
  measured: readonly RadioBlockId[];
  readings: TroubleshootCase['readings'];
}): ComparisonSummary | null {
  if (activeProbe === 'LIM' && mode === 'AM') {
    return null;
  }
  const currentReading = readings[activeProbe];
  if (!currentReading) {
    return null;
  }

  const upstreamId = getUpstreamBlockId(activeProbe, mode);
  const upstreamBlock = upstreamId
    ? RADIO_BLOCKS.find((block) => block.id === upstreamId) ?? null
    : null;
  const upstreamMeasured = upstreamId ? measured.includes(upstreamId) : false;
  const upstreamReading =
    upstreamId && upstreamMeasured ? readings[upstreamId] : undefined;

  let note = '';
  let isSuspiciousTransition = false;

  if (activeProbe === 'ANT') {
    if (currentReading.status === 'NORMAL') {
      note = 'Antena menangkap sinyal RF dengan normal. Lanjut ukur blok berikutnya.';
    } else {
      note = 'Sinyal RF di keluaran antena sudah bermasalah sejak awal jalur.';
      isSuspiciousTransition = true;
    }
  } else if (upstreamId && !upstreamMeasured) {
    note = `Ukur ${upstreamBlock?.label ?? 'blok sebelumnya'} untuk memastikan apakah gangguan berasal dari blok ini atau sebelumnya.`;
  } else if (upstreamReading) {
    const upstreamNormal = upstreamReading.status === 'NORMAL';
    const currentAbnormal = isAbnormalStatus(currentReading.status);
    if (upstreamNormal && currentAbnormal) {
      note = 'Masukan masih normal, tetapi keluaran di blok ini sudah abnormal.';
      isSuspiciousTransition = true;
    } else if (!upstreamNormal && currentAbnormal) {
      note =
        'Masukan dari blok sebelumnya sudah bermasalah, sehingga gangguan ikut terbawa ke sini.';
    } else {
      note = 'Sinyal masuk dan keluar sama-sama normal. Coba cek blok setelahnya.';
    }
  }

  return {
    upstreamId,
    upstreamBlock,
    upstreamMeasured,
    upstreamReading,
    currentReading,
    note,
    isSuspiciousTransition,
  };
}

export function getMascotDialogue({
  phase,
  activeProbe,
  suspect,
  measured,
  activeMeasuredCount,
  minMeasurements,
  mode,
  readings,
  solved,
  hasFeedback,
  probedInDiagnose = null,
}: {
  phase: TroubleshootPhase;
  activeProbe: RadioBlockId | null;
  suspect: RadioBlockId | null;
  measured: readonly RadioBlockId[];
  activeMeasuredCount: number;
  minMeasurements: number;
  mode: 'AM' | 'FM';
  readings: TroubleshootCase['readings'];
  solved: boolean;
  hasFeedback: boolean;
  probedInDiagnose?: RadioBlockId | null;
}): MascotDialogue {
  const activeMeasuredIds = measured.filter(
    (id) => !(id === 'LIM' && mode === 'AM')
  );
  const hasAbnormalMeasured = activeMeasuredIds.some((id) => {
    const status = readings[id]?.status;
    return !!status && isAbnormalStatus(status);
  });
  const totalMeasurable = mode === 'AM' ? AM_CHAIN.length : FM_CHAIN.length;
  const hasUnmeasured = activeMeasuredIds.length < totalMeasurable;

  if (solved) {
    return {
      tag: 'RADIO KEMBALI NORMAL',
      text: 'Mantap! Biang kerok berhasil ditemukan dan siaran kembali jernih.',
      tone: 'success',
    };
  }
  if (hasFeedback) {
    return {
      tag: 'BELUM TEPAT',
      text: 'Tenang, coba bandingkan lagi sinyal masuk dan keluar tiap bloknya.',
      tone: 'oops',
    };
  }
  if (phase === 'diagnose' && suspect) {
    const suspectLabel =
      RADIO_BLOCKS.find((block) => block.id === suspect)?.label ?? 'blok ini';
    return {
      tag: 'SIAP PERIKSA',
      text: `Yakin ${suspectLabel} biang keroknya? Tekan Periksa Jawaban jika sudah mantap.`,
      tone: 'alert',
    };
  }
  if (phase === 'diagnose') {
    if (probedInDiagnose && readings[probedInDiagnose]) {
      const probeLabel =
        RADIO_BLOCKS.find((block) => block.id === probedInDiagnose)?.label ??
        'blok ini';
      const probeReading = readings[probedInDiagnose]!;

      if (probeReading.status === 'NORMAL') {
        return {
          tag: 'SINYAL AMAN',
          text: `Keluaran ${probeLabel} masih normal. Ketuk blok lain yang belum diukur untuk lanjut melacak.`,
          tone: 'neutral',
        };
      }

      const upstreamId = getUpstreamBlockId(probedInDiagnose, mode);
      if (
        upstreamId &&
        measured.includes(upstreamId) &&
        readings[upstreamId]?.status === 'NORMAL'
      ) {
        return {
          tag: 'TITIK MENCURIGAKAN',
          text: `Masukan normal, keluaran ${probeLabel} bermasalah! Ketuk ${probeLabel} sekali lagi untuk memilihnya sebagai biang kerok.`,
          tone: 'alert',
        };
      }
      if (upstreamId && !measured.includes(upstreamId)) {
        const upstreamLabel =
          RADIO_BLOCKS.find((block) => block.id === upstreamId)?.label ??
          'blok sebelumnya';
        return {
          tag: 'HASIL UKUR BARU',
          text: `Keluaran ${probeLabel} bermasalah. Ketuk ${upstreamLabel} untuk memastikan sumbernya, atau ketuk ${probeLabel} lagi untuk memilihnya.`,
          tone: 'alert',
        };
      }
      return {
        tag: 'HASIL UKUR BARU',
        text: `Keluaran ${probeLabel} ikut terganggu. Ketuk blok lebih awal yang belum diukur untuk memastikan sumbernya.`,
        tone: 'alert',
      };
    }

    if (!hasAbnormalMeasured && hasUnmeasured) {
      return {
        tag: 'BELUM ADA GANGGUAN',
        text: 'Semua blok yang sudah diukur masih normal. Ketuk blok yang belum diukur di bawah untuk mengeceknya dulu.',
        tone: 'alert',
      };
    }

    return {
      tag: 'LANGKAH 2: VONIS',
      text: 'Pilih blok terukur sebagai biang kerok. Masih ragu? Ketuk blok yang belum diukur untuk mengukurnya dulu.',
      tone: 'neutral',
    };
  }

  const probeReading = activeProbe ? readings[activeProbe] : undefined;
  if (phase === 'measure' && activeProbe && probeReading) {
    const probeLabel =
      RADIO_BLOCKS.find((block) => block.id === activeProbe)?.label ?? 'blok ini';

    if (probeReading.status === 'BYPASS') {
      return {
        tag: 'INFO JALUR AM',
        text: 'Limiter tidak dipakai di radio AM karena informasinya ada pada amplitudo.',
        tone: 'neutral',
      };
    }

    if (probeReading.status === 'NORMAL') {
      const text =
        activeMeasuredCount < minMeasurements
          ? `Keluaran ${probeLabel} normal. Ukur minimal 1 blok lagi untuk membandingkan.`
          : !hasAbnormalMeasured
          ? `Keluaran ${probeLabel} juga masih normal. Lanjut ukur blok lain sampai menemukan titik gangguan.`
          : `Keluaran ${probeLabel} normal. Lanjut ukur blok lain atau tekan Lanjut Pilih Biang Kerok.`;
      return {
        tag: 'SINYAL AMAN',
        text,
        tone: 'neutral',
      };
    }

    const upstreamId = getUpstreamBlockId(activeProbe, mode);
    const upstreamLabel = upstreamId
      ? RADIO_BLOCKS.find((block) => block.id === upstreamId)?.label ?? 'blok sebelumnya'
      : 'blok sebelumnya';

    if (
      upstreamId &&
      measured.includes(upstreamId) &&
      readings[upstreamId]?.status === 'NORMAL'
    ) {
      return {
        tag: 'TITIK MENCURIGAKAN',
        text: `Masukan normal tetapi keluaran ${probeLabel} bermasalah! Siap pilih biang kerok?`,
        tone: 'alert',
      };
    }
    if (upstreamId && !measured.includes(upstreamId)) {
      return {
        tag: 'SINYAL BERMASALAH',
        text: `Keluaran ${probeLabel} bermasalah. Coba ukur ${upstreamLabel} dulu untuk memastikan sumbernya.`,
        tone: 'alert',
      };
    }
    return {
      tag: 'SINYAL BERMASALAH',
      text: `Keluaran ${probeLabel} ikut terganggu. Telusuri blok lebih awal di jalur sinyal.`,
      tone: 'alert',
    };
  }

  return {
    tag: 'MULAI PELACAKAN',
    text: `Ukur minimal ${minMeasurements} blok untuk mulai membandingkan sinyal. Kamu tetap bebas mengukur blok lain kapan saja.`,
    tone: 'neutral',
  };
}

export function triggerTroubleshootHaptic(kind: TroubleshootHapticKind): void {
  if (Platform.OS === 'web' || useSettingsStore.getState().haptics === false) {
    return;
  }
  try {
    switch (kind) {
      case 'success':
        void Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success
        ).catch(() => {});
        break;
      case 'error':
        void Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Error
        ).catch(() => {});
        break;
      case 'probeFault':
        void Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Warning
        ).catch(() => {});
        break;
      case 'step':
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(
          () => {}
        );
        break;
      case 'select':
        void Haptics.selectionAsync().catch(() => {});
        break;
      case 'probeNormal':
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(
          () => {}
        );
        break;
    }
  } catch {
    // Ignore haptic errors on unsupported environments
  }
}
