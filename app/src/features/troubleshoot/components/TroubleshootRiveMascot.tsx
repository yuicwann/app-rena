import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, {
  Circle,
  Ellipse,
  G,
  Line,
  Path,
  Rect,
} from 'react-native-svg';
import { tokens } from '@/shared/theme/tokens';
import type { MascotMood } from './TroubleshootRadioStage';

export const BUNNY_RIVE_SPEC = {
  assetPath: 'assets/rive/24876-46460-interactive-bunny-character.riv',
  artboard: 'Artboard',
  stateMachine: 'State Machine 1',
  timelines: {
    idle: 'Idle Loop',
    blink: 'Kedip',
    wavePrimary: '01 Wave 1',
    waveSecondary: '01 Wave 2',
    poseLoop: 'Pose 1 loop',
  },
} as const;

interface TroubleshootRiveMascotProps {
  mascotMood: MascotMood;
  solved: boolean;
  tick?: number;
  size?: number;
  animateSelf?: boolean;
  accessibilityLabel?: string;
  testID?: string;
}

export function TroubleshootRiveMascot({
  mascotMood,
  solved,
  tick = 0,
  size = 84,
  animateSelf = false,
  accessibilityLabel = 'Maskot teknisi radio',
  testID,
}: TroubleshootRiveMascotProps) {
  const [selfTick, setSelfTick] = useState(0);

  useEffect(() => {
    if (!animateSelf || process.env.JEST_WORKER_ID !== undefined) return;
    const timer = setInterval(() => {
      setSelfTick((prev) => (prev + 1) % 360);
    }, 140);
    return () => clearInterval(timer);
  }, [animateSelf]);

  const activeTick = animateSelf ? selfTick : tick;
  const phase = (activeTick * 0.28) % (Math.PI * 2);
  const isHappy = solved || mascotMood === 'happy';
  const isOops = mascotMood === 'oops';
  const isBlinking = !isOops && !isHappy && Math.sin(phase * 0.65) > 0.92;

  const breathY = isHappy
    ? Number((-Math.abs(Math.sin(phase * 1.8)) * 3.0).toFixed(1))
    : isOops
    ? Number((1.2 + Math.sin(phase * 0.8) * 1.3).toFixed(1))
    : Number((Math.sin(phase) * 1.8).toFixed(1));
  const earSway = isOops
    ? Number((26 + Math.sin(phase * 0.9) * 3).toFixed(1))
    : isHappy
    ? Number((Math.sin(phase * 2.2) * 7.5).toFixed(1))
    : Number((Math.sin(phase * 0.8) * 3).toFixed(1));
  const pawSwing = isHappy
    ? Number((-34 + Math.sin(phase * 3.8) * 20).toFixed(1))
    : isOops
    ? Number((12 + Math.sin(phase * 0.8) * 3).toFixed(1))
    : Number((Math.sin(phase) * 4).toFixed(1));
  const tearDropY = Number(((activeTick % 10) * 0.35).toFixed(1));
  const sparkleScale = Number((0.75 + Math.abs(Math.sin(phase * 2)) * 0.4).toFixed(2));
  const sparkleScaleAlt = Number((0.75 + Math.abs(Math.cos(phase * 2)) * 0.4).toFixed(2));

  const stageWidth = size;
  const stageHeight = Math.round(size * (88 / 84));
  const stageRadius = Math.round(size * 0.22);
  const svgWidth = Math.max(40, stageWidth - 4);
  const svgHeight = Math.max(40, stageHeight - 6);

  const containerTone = isHappy
    ? styles.stageHappy
    : isOops
    ? styles.stageOops
    : styles.stageIdle;

  return (
    <View
      testID={testID}
      style={[
        styles.stage,
        containerTone,
        {
          width: stageWidth,
          height: stageHeight,
          borderRadius: stageRadius,
        },
      ]}
      accessible
      accessibilityLabel={accessibilityLabel}
    >
      <View style={[styles.svgBox, { width: svgWidth, height: svgHeight }]}>
        <Svg viewBox="0 0 88 86" width="100%" height="100%">
          {isHappy && (
            <G>
              <G transform={`translate(14, 19) scale(${sparkleScale})`}>
                <Path
                  d="M0 -4.5 L1.3 -1.3 L4.5 0 L1.3 1.3 L0 4.5 L-1.3 1.3 L-4.5 0 L-1.3 -1.3 Z"
                  fill="#FACC15"
                />
              </G>
              <G transform={`translate(74, 17) scale(${sparkleScaleAlt})`}>
                <Path
                  d="M0 -4 L1.1 -1.1 L4 0 L1.1 1.1 L0 4 L-1.1 1.1 L-4 0 L-1.1 -1.1 Z"
                  fill="#FACC15"
                />
              </G>
            </G>
          )}
          <G transform={`translate(0, ${breathY})`}>
            <G transform={`rotate(${-earSway} 34 32)`}>
              <Ellipse
                cx="33"
                cy="20"
                rx="7.5"
                ry="16"
                fill="#FFFFFF"
                stroke="#334155"
                strokeWidth="2"
              />
              <Ellipse cx="33" cy="21" rx="4" ry="10.5" fill="#FBCFE8" />
            </G>
            <G transform={`rotate(${earSway} 54 32)`}>
              <Ellipse
                cx="55"
                cy="20"
                rx="7.5"
                ry="16"
                fill="#FFFFFF"
                stroke="#334155"
                strokeWidth="2"
              />
              <Ellipse cx="55" cy="21" rx="4" ry="10.5" fill="#FBCFE8" />
            </G>

            <Path d="M29 29 C30 21, 58 21, 59 29 Z" fill="#1CB0F6" />
            <Rect x="27" y="27" width="34" height="4" rx="2" fill="#0284C7" />

            <Ellipse
              cx="44"
              cy="42"
              rx="18"
              ry="15.5"
              fill="#FFFFFF"
              stroke="#334155"
              strokeWidth="2"
            />

            <Ellipse cx="31" cy="45" rx="3.4" ry="2.1" fill="#F9A8D4" opacity={0.75} />
            <Ellipse cx="57" cy="45" rx="3.4" ry="2.1" fill="#F9A8D4" opacity={0.75} />

            {isHappy ? (
              <G>
                <Path
                  d="M33 40.5 Q36.5 36.5 40 40.5"
                  stroke="#1E293B"
                  strokeWidth="2.3"
                  fill="none"
                  strokeLinecap="round"
                />
                <Path
                  d="M48 40.5 Q51.5 36.5 55 40.5"
                  stroke="#1E293B"
                  strokeWidth="2.3"
                  fill="none"
                  strokeLinecap="round"
                />
              </G>
            ) : isOops ? (
              <G>
                <Path
                  d="M32 36.5 L39.5 33.5"
                  stroke="#334155"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                />
                <Path
                  d="M48.5 33.5 L56 36.5"
                  stroke="#334155"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                />
                <Circle cx="36.5" cy="40" r="3.1" fill="#1E293B" />
                <Circle cx="37.4" cy="39" r="1.15" fill="#FFFFFF" />
                <Circle cx="51.5" cy="40" r="3.1" fill="#1E293B" />
                <Circle cx="52.4" cy="39" r="1.15" fill="#FFFFFF" />
                <G transform={`translate(0, ${tearDropY})`}>
                  <Path
                    d="M55 43.5 C55 43.5, 57.6 46.8, 57.6 48.2 C57.6 49.7, 56.4 50.8, 55 50.8 C53.6 50.8, 52.4 49.7, 52.4 48.2 C52.4 46.8, 55 43.5, 55 43.5 Z"
                    fill="#38BDF8"
                  />
                </G>
              </G>
            ) : isBlinking ? (
              <G>
                <Path
                  d="M33 40 Q36.5 43 40 40"
                  stroke="#1E293B"
                  strokeWidth="2"
                  fill="none"
                  strokeLinecap="round"
                />
                <Path
                  d="M48 40 Q51.5 43 55 40"
                  stroke="#1E293B"
                  strokeWidth="2"
                  fill="none"
                  strokeLinecap="round"
                />
              </G>
            ) : (
              <G>
                <Circle cx="36.5" cy="39.5" r="3.2" fill="#1E293B" />
                <Circle cx="37.5" cy="38.5" r="1.1" fill="#FFFFFF" />
                <Circle cx="51.5" cy="39.5" r="3.2" fill="#1E293B" />
                <Circle cx="52.5" cy="38.5" r="1.1" fill="#FFFFFF" />
              </G>
            )}

            <Ellipse cx="44" cy="44" rx="2.3" ry="1.6" fill="#F472B6" />
            {isOops ? (
              <Path
                d="M39 51 Q44 46.5 49 51"
                stroke="#1E293B"
                strokeWidth="2"
                fill="none"
                strokeLinecap="round"
              />
            ) : isHappy ? (
              <Path
                d="M38.5 47.5 Q44 55 49.5 47.5 Z"
                fill="#F43F5E"
                stroke="#1E293B"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
            ) : (
              <Path
                d="M40 48 Q44 51 48 48"
                stroke="#1E293B"
                strokeWidth="2"
                fill="none"
                strokeLinecap="round"
              />
            )}

            <Path
              d="M27 78 C27 60, 61 60, 61 78 Z"
              fill="#FF9600"
              stroke="#334155"
              strokeWidth="2"
            />
            <Rect x="38" y="61" width="12" height="16" rx="3" fill="#FDE68A" />

            {mascotMood === 'thinking' && !solved && (
              <G transform="translate(18, 63)">
                <Rect
                  x="0"
                  y="0"
                  width="15"
                  height="13"
                  rx="2.5"
                  fill="#1CB0F6"
                  stroke="#0284C7"
                  strokeWidth="1.5"
                />
                <Line
                  x1="4"
                  y1="4"
                  x2="11"
                  y2="4"
                  stroke="#FFFFFF"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
                <Line
                  x1="4"
                  y1="8"
                  x2="11"
                  y2="8"
                  stroke="#FFFFFF"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </G>
            )}

            <G transform={`rotate(${pawSwing} 60 66)`}>
              <Ellipse
                cx="66"
                cy="63"
                rx="6.5"
                ry="4.5"
                fill="#FFFFFF"
                stroke="#334155"
                strokeWidth="2"
              />
            </G>
          </G>
        </Svg>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: {
    width: 84,
    height: 88,
    borderRadius: 18,
    borderWidth: 2,
    borderBottomWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  stageIdle: {
    backgroundColor: tokens.colors.secondaryLight,
    borderColor: '#7DD3FC',
    borderBottomColor: '#1CB0F6',
  },
  stageHappy: {
    backgroundColor: '#EEFCE6',
    borderColor: '#86EFAC',
    borderBottomColor: '#58CC02',
  },
  stageOops: {
    backgroundColor: '#FFF1F2',
    borderColor: '#FCA5A5',
    borderBottomColor: '#EF4444',
  },
  svgBox: {
    width: 80,
    height: 82,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
