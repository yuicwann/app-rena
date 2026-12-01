import React, { memo, useEffect, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, {
  Circle,
  G,
  Line,
  Path,
  Rect,
  Text as SvgText,
} from 'react-native-svg';
import { tokens } from '@/shared/theme/tokens';
import { Text } from '@/shared/ui/Text';
import { TroubleshootCase } from '@/shared/content/schema';
import { RADIO_BLOCKS, RadioBlockId } from '@/shared/ui/RadioBlockDiagram';
import { MascotDialogue, TroubleshootPhase } from '../troubleshootHelpers';
import { TroubleshootRiveMascot } from './TroubleshootRiveMascot';

export type MascotMood = 'thinking' | 'happy' | 'oops';

interface TroubleshootRadioStageProps {
  current: TroubleshootCase;
  selected: RadioBlockId | null;
  reading?: TroubleshootCase['readings'][string];
  solved: boolean;
  mascotMood: MascotMood;
  paused?: boolean;
  phase?: TroubleshootPhase;
  measured: readonly RadioBlockId[];
  suspect: RadioBlockId | null;
  wrongBlocks?: readonly RadioBlockId[];
  dialogue: MascotDialogue;
}

const CHAIN_NODES: readonly { id: RadioBlockId; short: string; cx: number }[] = [
  { id: 'ANT', short: 'ANT', cx: 28 },
  { id: 'TUN', short: 'TUN', cx: 83 },
  { id: 'IF', short: 'IF', cx: 138 },
  { id: 'LIM', short: 'LIM', cx: 193 },
  { id: 'DET', short: 'DET', cx: 248 },
  { id: 'AMP', short: 'AMP', cx: 303 },
];

const LEGEND_ITEMS = [
  { label: 'Normal', color: '#22C55E' },
  { label: 'Bermasalah', color: '#DC2626' },
  { label: 'Derau', color: '#D97706' },
  { label: 'Belum diukur', color: '#CBD5E1' },
] as const;

function getChainSignalStyle(
  status: string | undefined,
  solved: boolean
): { color: string; dashed: boolean; pulse: boolean } {
  if (solved || status === 'NORMAL') {
    return { color: '#16A34A', dashed: false, pulse: true };
  }
  if (!status || status === 'BYPASS') {
    return { color: '#94A3B8', dashed: false, pulse: false };
  }
  if (status === 'LOST') {
    return { color: '#DC2626', dashed: true, pulse: false };
  }
  return { color: '#D97706', dashed: true, pulse: false };
}

function getChainNodePresentation({
  id,
  culprit,
  solved,
  phase,
  suspect,
  wrongBlocks,
  isBypassed,
  status,
}: {
  id: RadioBlockId;
  culprit: TroubleshootCase['culprit'];
  solved: boolean;
  phase: TroubleshootPhase;
  suspect: RadioBlockId | null;
  wrongBlocks: readonly RadioBlockId[];
  isBypassed: boolean;
  status: string | undefined;
}): { fill: string; stroke: string; text: string; dashed: boolean } {
  if (solved && culprit === id) {
    return { fill: '#2B6C00', stroke: '#1E5000', text: '#FFFFFF', dashed: false };
  }
  if (phase === 'diagnose' && suspect === id) {
    return { fill: '#B45309', stroke: '#92400E', text: '#FFFFFF', dashed: false };
  }
  if (wrongBlocks.includes(id)) {
    return { fill: '#FFF1F2', stroke: '#BA1A1A', text: '#93000A', dashed: false };
  }
  if (isBypassed) {
    return { fill: '#EFEDED', stroke: '#94A3B8', text: '#526049', dashed: true };
  }
  if (status === 'NORMAL') {
    return { fill: '#D7FFB8', stroke: '#2B6C00', text: '#1E5000', dashed: false };
  }
  if (status === 'LOST' || status === 'WEAK' || status === 'DISTORTED') {
    return { fill: '#FFDAD6', stroke: '#BA1A1A', text: '#93000A', dashed: false };
  }
  if (status) {
    return { fill: '#FEF3C7', stroke: '#B45309', text: '#78350F', dashed: false };
  }
  return { fill: '#FFFFFF', stroke: '#CBD5E1', text: '#526049', dashed: false };
}

function getRadioStatusPresentation(
  culprit: TroubleshootCase['culprit'],
  solved: boolean
): {
  label: string;
  bg: string;
  border: string;
  text: string;
  dot: string;
  sigColor: string;
} {
  if (solved) {
    return {
      label: 'SIARAN JERNIH!',
      bg: '#D7FFB8',
      border: '#58CC02',
      text: '#1E5000',
      dot: '#2B6C00',
      sigColor: '#22C55E',
    };
  }
  if (culprit === 'TUN') {
    return {
      label: 'DESIS / NO LOCK',
      bg: '#FEF3C7',
      border: '#F59E0B',
      text: '#92400E',
      dot: '#D97706',
      sigColor: '#64748B',
    };
  }
  if (culprit === 'AMP') {
    return {
      label: 'AUDIO BISU',
      bg: '#FFDAD6',
      border: '#BA1A1A',
      text: '#93000A',
      dot: '#BA1A1A',
      sigColor: '#22C55E',
    };
  }
  return {
    label: 'SUARA SEMBER',
    bg: '#FFEDD5',
    border: '#F97316',
    text: '#9A3412',
    dot: '#EA580C',
    sigColor: '#F59E0B',
  };
}

function buildSineWavePath(phase: number): string {
  const parts: string[] = [];
  for (let x = 0; x <= 120; x += 6) {
    const y = 12 - Math.sin((x / 120) * Math.PI * 6 - phase * 2) * 8;
    parts.push(`${x === 0 ? 'M' : 'L'}${x} ${y.toFixed(1)}`);
  }
  return parts.join(' ');
}

function buildNoiseWavePath(phase: number): string {
  const parts: string[] = [];
  for (let x = 0; x <= 120; x += 6) {
    const raw =
      Math.sin(x * 1.15 + phase * 4.2) * 5.5 +
      Math.cos(x * 0.65 - phase * 3.1) * 4.0;
    const y = Math.max(3, Math.min(21, 12 + raw));
    parts.push(`${x === 0 ? 'M' : 'L'}${x} ${y.toFixed(1)}`);
  }
  return parts.join(' ');
}

function buildDistortedWavePath(phase: number): string {
  const parts: string[] = [];
  for (let x = 0; x <= 120; x += 4) {
    const raw = 12 - Math.sin((x / 120) * Math.PI * 5 - phase * 1.8) * 13;
    const y = Math.max(3, Math.min(18, raw));
    parts.push(`${x === 0 ? 'M' : 'L'}${x} ${y.toFixed(1)}`);
  }
  return parts.join(' ');
}

function getOscilloscopeTrace(
  reading: TroubleshootCase['readings'][string] | undefined,
  solved: boolean,
  phase: number
): { path: string; color: string; badge: string } {
  if (solved) {
    return {
      path: buildSineWavePath(phase),
      color: '#4ADE80',
      badge: 'NORMAL (OK)',
    };
  }
  if (!reading) {
    return {
      path: 'M0 12 L120 12',
      color: '#38BDF8',
      badge: 'STANDBY',
    };
  }
  if (reading.status === 'NORMAL') {
    return {
      path: buildSineWavePath(phase),
      color: '#4ADE80',
      badge: reading.voltage,
    };
  }
  if (
    reading.status === 'NOISE_ONLY' ||
    reading.status === 'INTERFERENCE' ||
    reading.scope.includes('noise')
  ) {
    return {
      path: buildNoiseWavePath(phase),
      color: '#FB7185',
      badge: reading.voltage,
    };
  }
  if (
    reading.status === 'DISTORTED' ||
    reading.status === 'UNEVEN_AMPLITUDE' ||
    reading.status === 'WEAK'
  ) {
    return {
      path: buildDistortedWavePath(phase),
      color: '#FBBF24',
      badge: reading.voltage,
    };
  }
  return {
    path: 'M0 12 L120 12',
    color: reading.status === 'BYPASS' ? '#94A3B8' : '#FB7185',
    badge: reading.voltage,
  };
}

function getFloatingCalloutFrame(phase: number, baseX: number, baseY: number) {
  const cycle = ((phase / (Math.PI * 2)) % 1 + 1) % 1;
  const x = baseX + Math.sin(phase) * 3.5;
  const y = baseY - cycle * 12;
  const opacity =
    cycle < 0.3
      ? 0.35 + (cycle / 0.3) * 0.65
      : 1 - ((cycle - 0.3) / 0.7) * 0.65;
  return {
    x: Number(x.toFixed(1)),
    y: Number(y.toFixed(1)),
    opacity: Number(Math.max(0.35, Math.min(1, opacity)).toFixed(2)),
  };
}

export const TroubleshootRadioStage = memo(function TroubleshootRadioStage({
  current,
  selected,
  reading,
  solved,
  mascotMood,
  paused = false,
  phase: interactionPhase = 'measure',
  measured,
  suspect,
  wrongBlocks = [],
  dialogue,
}: TroubleshootRadioStageProps) {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (process.env.JEST_WORKER_ID !== undefined || paused) return;
    const timer = setInterval(() => {
      setTick((prev) => prev + 1);
    }, 160);
    return () => clearInterval(timer);
  }, [paused]);

  const phase = (tick * 0.28) % (Math.PI * 2);
  const statusInfo = getRadioStatusPresentation(current.culprit, solved);
  const scopeTrace = getOscilloscopeTrace(reading, solved, phase);
  const selectedLabel = selected
    ? RADIO_BLOCKS.find((block) => block.id === selected)?.label.toUpperCase() ||
      'BLOK TERPILIH'
    : interactionPhase === 'diagnose'
    ? 'PILIH BIANG KEROK'
    : 'TAP BLOK UNTUK UKUR';
  const pulseProgress = Number((((phase / (Math.PI * 2)) % 1 + 1) % 1).toFixed(3));
  const probeBob = Number((Math.sin(phase * 2) * 1.2).toFixed(1));
  const selectedChainNode =
    selected && !solved ? CHAIN_NODES.find((node) => node.id === selected) : undefined;
  const isAmMode = current.mode === 'AM';
  const connectorPairs: readonly [number, number][] = isAmMode
    ? [
        [0, 1],
        [1, 2],
        [4, 5],
      ]
    : [
        [0, 1],
        [1, 2],
        [2, 3],
        [3, 4],
        [4, 5],
      ];

  const isAlertDialogue = !solved && mascotMood !== 'oops' && dialogue.tone === 'alert';
  const isOopsDialogue = !solved && (mascotMood === 'oops' || dialogue.tone === 'oops');
  const isSuccessDialogue = solved || dialogue.tone === 'success';
  const tailFill = isSuccessDialogue
    ? '#F0FDF4'
    : isOopsDialogue
    ? '#FFF1F2'
    : isAlertDialogue
    ? '#FFFBEB'
    : '#FFFFFF';
  const tailStroke = isSuccessDialogue
    ? '#2B6C00'
    : isOopsDialogue
    ? '#BA1A1A'
    : isAlertDialogue
    ? '#B45309'
    : '#334155';

  const showStaticCallouts = !solved && current.culprit !== 'AMP';
  const showMuteBadge = !solved && current.culprit === 'AMP';

  // Speaker cone vibration / pulse dynamics
  let coneCx = 102;
  let coneCy = 86;
  let coneOuterR = 22;
  let coneMidR = 14;
  let coneCapR = 7;

  if (solved) {
    const pulse = Math.sin(phase);
    coneOuterR = 22 + pulse * 2;
    coneMidR = 14 + pulse * 1.3;
    coneCapR = 7 + pulse * 0.6;
  } else if (current.culprit === 'TUN') {
    coneCx = 102 + Math.sin(phase * 3) * 1.5;
    coneCy = 86 + Math.cos(phase * 3.5) * 1.5;
    coneOuterR = 22 + Math.sin(phase * 2.5) * 1.2;
    coneMidR = 14 + Math.sin(phase * 2.5) * 0.8;
    coneCapR = 7 + Math.sin(phase * 2.5) * 0.4;
  } else if (current.culprit === 'LIM' || current.culprit === 'DET') {
    coneCx = 102 + Math.sin(phase * 2.2) * 2;
    coneCy = 86 + Math.cos(phase * 1.7) * 1.6;
    coneOuterR = 22 + Math.cos(phase * 2.5) * 1.6;
    coneMidR = 14 + Math.cos(phase * 2.5) * 1.0;
    coneCapR = 7 + Math.cos(phase * 2.5) * 0.5;
  }

  const needleX =
    !solved && current.culprit === 'TUN' ? 208 + Math.sin(phase * 1.2) * 6 : 208;
  const dotOpacity = Number(
    (0.4 + ((Math.sin(phase * 1.5) + 1) / 2) * 0.6).toFixed(2)
  );
  const callout1 = getFloatingCalloutFrame(phase, 52, 27);
  const callout2 = getFloatingCalloutFrame(phase + 2.1, 114, 25);

  return (
    <View
      style={[
        styles.card,
        solved && styles.cardSolved,
        !solved && mascotMood === 'oops' && styles.cardOops,
      ]}
    >
      <View style={styles.mascotRow}>
        <TroubleshootRiveMascot
          mascotMood={mascotMood}
          solved={solved}
          tick={tick}
        />

        <View
          style={[
            styles.speechBubble,
            isSuccessDialogue && styles.speechBubbleSolved,
            isOopsDialogue && styles.speechBubbleOops,
            isAlertDialogue && styles.speechBubbleAlert,
          ]}
        >
          <View style={styles.speechTailBox} accessible={false}>
            <Svg viewBox="0 0 18 28" width={18} height={28}>
              <Path d="M18 5 L2 14 L18 22 Z" fill={tailFill} />
              <Path
                d="M18 5 L2 14 L18 22"
                fill="none"
                stroke={tailStroke}
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
            </Svg>
          </View>
          <View
            style={[
              styles.cloudPuffSmall,
              { backgroundColor: tailFill, borderColor: tailStroke },
            ]}
            accessible={false}
          />
          <View
            style={[
              styles.cloudPuffLarge,
              { backgroundColor: tailFill, borderColor: tailStroke },
            ]}
            accessible={false}
          />
          <Text
            style={[
              styles.speechTag,
              isSuccessDialogue && styles.speechTagSolved,
              isOopsDialogue && styles.speechTagOops,
              isAlertDialogue && styles.speechTagAlert,
            ]}
          >
            {dialogue.tag}
          </Text>
          <Text style={styles.symptomText}>{dialogue.text}</Text>
        </View>
      </View>

      <View style={styles.symptomStrip}>
        <Text style={styles.symptomStripTag}>KELUHAN ({current.mode})</Text>
        <Text style={styles.symptomStripText}>{`"${current.symptom}"`}</Text>
      </View>

      <View style={styles.radioStage}>
        <View style={styles.stageHeaderRow}>
          <Text style={styles.stageModelLabel}>
            PENERIMA SUPERHETERODYNE {current.mode}
          </Text>
          <View
            style={[
              styles.statusPill,
              {
                backgroundColor: statusInfo.bg,
                borderColor: statusInfo.border,
              },
            ]}
          >
            <View
              style={[
                styles.statusDot,
                { backgroundColor: statusInfo.dot, opacity: dotOpacity },
              ]}
            />
            <Text style={[styles.statusText, { color: statusInfo.text }]}>
              {statusInfo.label}
            </Text>
          </View>
        </View>

        <View
          style={styles.radioSvgBox}
          accessible
          accessibilityLabel={`Ilustrasi unit radio ${current.mode} berstatus ${statusInfo.label}`}
        >
          <Svg
            viewBox="0 0 340 155"
            width="100%"
            height="100%"
            preserveAspectRatio="xMidYMid meet"
          >
            <Line
              x1="70"
              y1="32"
              x2="220"
              y2="6"
              stroke="#64748B"
              strokeWidth="4"
              strokeLinecap="round"
            />
            <Circle cx="222" cy="6" r="4" fill="#94A3B8" />

            <Rect
              x="35"
              y="30"
              width="270"
              height="112"
              rx="22"
              fill="#334155"
              stroke="#1E293B"
              strokeWidth="3"
            />
            <Rect x="45" y="40" width="250" height="92" rx="16" fill="#F8FAFC" />

            <G>
              <Circle
                cx="102"
                cy="86"
                r="36"
                fill="#E2E8F0"
                stroke="#CBD5E1"
                strokeWidth="2"
              />
              <Circle cx="102" cy="86" r="28" fill="#475569" />
              <Circle
                cx={coneCx}
                cy={coneCy}
                r={coneOuterR}
                fill="#334155"
                stroke="#64748B"
                strokeWidth="1.5"
              />
              <Circle cx={coneCx} cy={coneCy} r={coneMidR} fill="#1E293B" />
              <Circle cx={coneCx} cy={coneCy} r={coneCapR} fill="#64748B" />
              {showMuteBadge && (
                <G>
                  <Circle cx="126" cy="62" r="12" fill="#BA1A1A" />
                  <Line
                    x1="121"
                    y1="57"
                    x2="131"
                    y2="67"
                    stroke="#FFFFFF"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                  <Line
                    x1="131"
                    y1="57"
                    x2="121"
                    y2="67"
                    stroke="#FFFFFF"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                </G>
              )}
            </G>

            <Rect x="152" y="48" width="130" height="36" rx="8" fill="#1E293B" />
            <Rect
              x="155"
              y="51"
              width="124"
              height="30"
              rx="6"
              fill={solved ? '#FDE047' : '#FEF08A'}
              opacity={solved ? 1 : 0.85}
            />
            <Line
              x1="164"
              y1="68"
              x2="270"
              y2="68"
              stroke="#78350F"
              strokeWidth="1.5"
              strokeDasharray="3 3"
            />
            <SvgText
              x="162"
              y="61"
              fontSize="7"
              fontWeight="700"
              fill="#78350F"
              fontFamily="monospace"
            >
              {current.mode === 'AM'
                ? '535  700  1000  1605 kHz'
                : '88   94   100   108 MHz'}
            </SvgText>
            <Rect x={needleX} y="52" width="3" height="28" rx="1.5" fill="#EF4444" />

            <Circle cx="164" cy="100" r="5" fill="#CBD5E1" />
            <Circle cx="164" cy="100" r="4" fill="#EF4444" />
            <SvgText x="156" y="114" fontSize="6.5" fontWeight="800" fill="#64748B">
              PWR
            </SvgText>

            <Circle cx="186" cy="100" r="5" fill="#CBD5E1" />
            <Circle cx="186" cy="100" r="4" fill={statusInfo.sigColor} />
            <SvgText x="179" y="114" fontSize="6.5" fontWeight="800" fill="#64748B">
              SIG
            </SvgText>

            <Circle
              cx="224"
              cy="104"
              r="14"
              fill="#CBD5E1"
              stroke="#94A3B8"
              strokeWidth="2"
            />
            <Line
              x1="224"
              y1="104"
              x2="231"
              y2="96"
              stroke="#334155"
              strokeWidth="2.5"
              strokeLinecap="round"
            />

            <Circle
              cx="264"
              cy="104"
              r="14"
              fill="#CBD5E1"
              stroke="#94A3B8"
              strokeWidth="2"
            />
            <Line
              x1="264"
              y1="104"
              x2="257"
              y2="96"
              stroke="#334155"
              strokeWidth="2.5"
              strokeLinecap="round"
            />

            {showStaticCallouts && (
              <G>
                <SvgText
                  x={callout1.x}
                  y={callout1.y}
                  opacity={callout1.opacity}
                  fontSize="11"
                  fontWeight="900"
                  fill="#D97706"
                >
                  {current.culprit === 'TUN' ? 'SHHH!' : 'SEMBER!'}
                </SvgText>
                <SvgText
                  x={callout2.x}
                  y={callout2.y}
                  opacity={callout2.opacity}
                  fontSize="10"
                  fontWeight="900"
                  fill="#DC2626"
                >
                  KREK!
                </SvgText>
              </G>
            )}

            {solved && (
              <G>
                <SvgText
                  x={callout1.x}
                  y={callout1.y}
                  opacity={callout1.opacity}
                  fontSize="11"
                  fontWeight="900"
                  fill="#1E5000"
                >
                  JERNIH!
                </SvgText>
                <SvgText
                  x={callout2.x}
                  y={callout2.y}
                  opacity={callout2.opacity}
                  fontSize="10"
                  fontWeight="900"
                  fill="#006590"
                >
                  NORMAL
                </SvgText>
              </G>
            )}
          </Svg>
        </View>

        <View style={styles.scopeBar}>
          <View style={styles.scopeHeaderRow}>
            <View style={styles.scopeLeft}>
              <View style={[styles.scopeDot, { backgroundColor: scopeTrace.color }]} />
              <Text style={styles.scopeTargetLabel}>{selectedLabel}</Text>
            </View>

            <View style={styles.scopeBadge}>
              <Text style={[styles.scopeBadgeText, { color: scopeTrace.color }]}>
                {scopeTrace.badge}
              </Text>
            </View>
          </View>

          <View style={styles.scopeWaveBox}>
            <Svg
              viewBox="0 0 120 24"
              width="100%"
              height="100%"
              preserveAspectRatio="none"
            >
              <Path
                d={scopeTrace.path}
                stroke={scopeTrace.color}
                strokeWidth="2"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </Svg>
          </View>
        </View>

        <View style={styles.signalChainBox}>
          <View style={styles.signalChainHeader}>
            <Text style={styles.signalChainTitle}>ALUR SINYAL & PROBE</Text>
            <Text style={styles.signalChainMode}>JALUR {current.mode}</Text>
          </View>

          <View
            style={styles.signalChainSvgBox}
            accessible
            accessibilityLabel="Diagram alur sinyal dari Antena ke Penguat Audio"
          >
            <Svg
              viewBox="0 0 330 74"
              width="100%"
              height="100%"
              preserveAspectRatio="xMidYMid meet"
            >
              {connectorPairs.map(([fromIdx, toIdx]) => {
                const fromNode = CHAIN_NODES[fromIdx]!;
                const toNode = CHAIN_NODES[toIdx]!;
                const x1 = fromNode.cx + 19;
                const x2 = toNode.cx - 19;
                const upstreamStatus = measured.includes(fromNode.id)
                  ? current.readings[fromNode.id]?.status
                  : undefined;
                const signal = getChainSignalStyle(upstreamStatus, solved);
                const pulseX = Number((x1 + (x2 - x1) * pulseProgress).toFixed(1));

                return (
                  <G key={`${fromNode.id}-${toNode.id}`}>
                    <Line
                      x1={x1}
                      y1="44"
                      x2={x2}
                      y2="44"
                      stroke={signal.color}
                      strokeWidth="2.4"
                      strokeDasharray={signal.dashed ? '4 3' : undefined}
                      strokeLinecap="round"
                    />
                    {signal.pulse && (
                      <Circle cx={pulseX} cy="44" r="2.6" fill="#16A34A" />
                    )}
                  </G>
                );
              })}

              {isAmMode &&
                (() => {
                  const ifStatus = measured.includes('IF')
                    ? current.readings.IF?.status
                    : undefined;
                  const bypassSignal = getChainSignalStyle(ifStatus, solved);
                  const inv = 1 - pulseProgress;
                  const bx = Number(
                    (
                      inv * inv * 157 +
                      2 * inv * pulseProgress * 193 +
                      pulseProgress * pulseProgress * 229
                    ).toFixed(1)
                  );
                  const by = Number(
                    (
                      inv * inv * 48 +
                      2 * inv * pulseProgress * 69 +
                      pulseProgress * pulseProgress * 48
                    ).toFixed(1)
                  );
                  return (
                    <G>
                      <Path
                        d="M 157 48 Q 193 69 229 48"
                        fill="none"
                        stroke={bypassSignal.color}
                        strokeWidth="2.2"
                        strokeDasharray={bypassSignal.dashed ? '4 3' : undefined}
                        strokeLinecap="round"
                      />
                      {bypassSignal.pulse && (
                        <Circle cx={bx} cy={by} r="2.5" fill="#16A34A" />
                      )}
                      <SvgText
                        x="193"
                        y="72"
                        textAnchor="middle"
                        fontSize="7"
                        fontWeight="800"
                        fill="#526049"
                      >
                        BYPASS
                      </SvgText>
                    </G>
                  );
                })()}

              {CHAIN_NODES.map((node) => {
                const isNodeMeasured = measured.includes(node.id);
                const isBypassed = node.id === 'LIM' && isAmMode;
                const status = isNodeMeasured
                  ? current.readings[node.id]?.status
                  : undefined;
                const visual = getChainNodePresentation({
                  id: node.id,
                  culprit: current.culprit,
                  solved,
                  phase: interactionPhase,
                  suspect,
                  wrongBlocks,
                  isBypassed,
                  status,
                });
                const isProbedNow = selected === node.id && !solved;

                return (
                  <G key={node.id}>
                    {isProbedNow && (
                      <Rect
                        x={node.cx - 22}
                        y="29"
                        width="44"
                        height="30"
                        rx="9"
                        fill="none"
                        stroke="#0284C7"
                        strokeWidth="2"
                      />
                    )}
                    <Rect
                      x={node.cx - 19}
                      y="32"
                      width="38"
                      height="24"
                      rx="7"
                      fill={visual.fill}
                      stroke={visual.stroke}
                      strokeWidth="1.8"
                      strokeDasharray={visual.dashed ? '3 2' : undefined}
                    />
                    <SvgText
                      x={node.cx}
                      y="47.5"
                      textAnchor="middle"
                      fontSize="9.5"
                      fontWeight="900"
                      fill={visual.text}
                    >
                      {node.short}
                    </SvgText>
                  </G>
                );
              })}

              {selectedChainNode && (
                <G>
                  <Rect
                    x={selectedChainNode.cx - 3.5}
                    y={3 + probeBob}
                    width="7"
                    height="14"
                    rx="2"
                    fill="#DC2626"
                  />
                  <Path
                    d={`M${selectedChainNode.cx - 2} ${17 + probeBob} L${
                      selectedChainNode.cx + 2
                    } ${17 + probeBob} L${selectedChainNode.cx} ${29 + probeBob} Z`}
                    fill="#334155"
                  />
                  <Circle
                    cx={selectedChainNode.cx}
                    cy="31"
                    r="3"
                    fill="#0284C7"
                    opacity={dotOpacity}
                  />
                </G>
              )}
            </Svg>
          </View>

          <View style={styles.signalLegendRow}>
            {LEGEND_ITEMS.map((item) => (
              <View key={item.label} style={styles.signalLegendItem}>
                <View
                  style={[styles.signalLegendDot, { backgroundColor: item.color }]}
                />
                <Text style={styles.signalLegendText}>{item.label}</Text>
              </View>
            ))}
          </View>
        </View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    backgroundColor: tokens.colors.surface,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: tokens.colors.border,
    borderBottomWidth: 4,
    borderBottomColor: tokens.colors.borderDark,
    padding: 14,
    gap: 12,
  },
  cardOops: {
    backgroundColor: '#FFF1F2',
    borderColor: '#EF4444',
    borderBottomColor: '#BA1A1A',
  },
  cardSolved: {
    backgroundColor: '#EEFCE6',
    borderColor: '#58CC02',
    borderBottomColor: '#46A302',
  },
  mascotRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 8,
  },
  speechTailBox: {
    position: 'absolute',
    left: -16,
    top: 22,
    width: 18,
    height: 28,
    zIndex: 2,
  },
  speechBubble: {
    flex: 1,
    flexShrink: 1,
    minWidth: 0,
    marginLeft: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    borderWidth: 2,
    borderColor: '#334155',
    borderBottomWidth: 4,
    borderBottomColor: '#CBD5E1',
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 4,
    position: 'relative',
  },
  speechBubbleAlert: {
    backgroundColor: '#FFFBEB',
    borderColor: '#B45309',
    borderBottomColor: '#F59E0B',
  },
  speechBubbleOops: {
    backgroundColor: '#FFF1F2',
    borderColor: '#BA1A1A',
    borderBottomColor: '#FCA5A5',
  },
  speechBubbleSolved: {
    backgroundColor: '#F0FDF4',
    borderColor: '#2B6C00',
    borderBottomColor: '#86EFAC',
  },
  cloudPuffSmall: {
    position: 'absolute',
    top: -7,
    left: 22,
    width: 18,
    height: 12,
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 2,
    borderLeftWidth: 2,
    borderRightWidth: 2,
    borderColor: '#334155',
  },
  cloudPuffLarge: {
    position: 'absolute',
    top: -10,
    right: 26,
    width: 26,
    height: 15,
    borderTopLeftRadius: 13,
    borderTopRightRadius: 13,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 2,
    borderLeftWidth: 2,
    borderRightWidth: 2,
    borderColor: '#334155',
  },
  speechTag: {
    fontSize: 11,
    fontWeight: '900',
    color: '#006590',
    letterSpacing: 0.3,
    flexShrink: 1,
  },
  speechTagAlert: {
    color: '#92400E',
  },
  speechTagOops: {
    color: '#93000A',
  },
  speechTagSolved: {
    color: '#1E5000',
  },
  symptomText: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '700',
    color: tokens.colors.text,
    flexShrink: 1,
  },
  symptomStrip: {
    backgroundColor: '#FFFBEA',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#FDE68A',
    paddingHorizontal: 12,
    paddingVertical: 9,
    gap: 3,
  },
  symptomStripTag: {
    fontSize: 10,
    fontWeight: '900',
    color: '#755B00',
    letterSpacing: 0.4,
  },
  symptomStripText: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '800',
    color: tokens.colors.text,
    flexShrink: 1,
  },
  radioStage: {
    backgroundColor: '#EFEDED',
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: tokens.colors.borderDark,
    padding: 12,
    gap: 10,
  },
  stageHeaderRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  stageModelLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#526049',
    letterSpacing: 0.3,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 9999,
    borderWidth: 1.5,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '900',
  },
  radioSvgBox: {
    width: '100%',
    maxWidth: 320,
    height: 150,
    alignSelf: 'center',
    overflow: 'hidden',
  },
  scopeBar: {
    backgroundColor: '#09151C',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#1E293B',
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: 'column',
    gap: 8,
    overflow: 'hidden',
  },
  scopeHeaderRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  scopeLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
  },
  scopeDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  scopeTargetLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#E2E8F0',
    flexShrink: 1,
  },
  scopeWaveBox: {
    width: '100%',
    height: 26,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scopeBadge: {
    backgroundColor: '#1E293B',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    flexShrink: 1,
  },
  scopeBadgeText: {
    fontSize: 11,
    fontWeight: '800',
  },
  signalChainBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: tokens.colors.border,
    paddingHorizontal: 10,
    paddingVertical: 9,
    gap: 6,
  },
  signalChainHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  signalChainTitle: {
    fontSize: 10,
    fontWeight: '900',
    color: '#006590',
    letterSpacing: 0.4,
  },
  signalChainMode: {
    fontSize: 10,
    fontWeight: '800',
    color: '#526049',
  },
  signalChainSvgBox: {
    width: '100%',
    height: 74,
    alignItems: 'center',
    justifyContent: 'center',
  },
  signalLegendRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 10,
  },
  signalLegendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  signalLegendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  signalLegendText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#526049',
  },
});
