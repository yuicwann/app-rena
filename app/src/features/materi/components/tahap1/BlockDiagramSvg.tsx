import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  G,
  Line,
  Marker,
  Path as SvgPath,
  Rect,
  Text as SvgText,
} from 'react-native-svg';
import {
  NODE_HEIGHT,
  NODE_WIDTH,
  ReceiverMode,
  getDiagramConfig,
} from './tahap1Data';

interface BlockDiagramSvgProps {
  mode: ReceiverMode;
  activeIndex: number;
  onSelectNode: (index: number) => void;
}

export function BlockDiagramSvg({
  mode,
  activeIndex,
  onSelectNode,
}: BlockDiagramSvgProps) {
  // React Native Web replaces button-role SVG groups with invalid HTML buttons.
  const nodeRole = Platform.OS === 'web' ? undefined : 'button';
  const cfg = getDiagramConfig(mode);
  const isFM = mode === 'fm';

  return (
    <View style={styles.container}>
      <Svg viewBox="0 0 360 196" style={styles.svg} fontFamily="sans-serif">
        <Defs>
          <Marker
            id="ar"
            markerWidth="6"
            markerHeight="6"
            refX="5"
            refY="3"
            orient="auto"
          >
            <SvgPath d="M0 0 L6 3 L0 6Z" fill="#94a3b8" />
          </Marker>
          <Marker
            id="ar-fb"
            markerWidth="6"
            markerHeight="6"
            refX="5"
            refY="3"
            orient="auto"
          >
            <SvgPath d="M0 0 L6 3 L0 6Z" fill="#64748b" />
          </Marker>
        </Defs>

        {isFM ? (
          <G>
            {/* Top row left to right: ANTENA -> PENGUAT RF -> MIXER -> PENGUAT IF */}
            <Line x1="82" y1="61" x2="96" y2="61" stroke="#94a3b8" strokeWidth="2.2" strokeLinecap="round" markerEnd="url(#ar)" />
            <Line x1="172" y1="61" x2="186" y2="61" stroke="#94a3b8" strokeWidth="2.2" strokeLinecap="round" markerEnd="url(#ar)" />
            <Line x1="262" y1="61" x2="276" y2="61" stroke="#94a3b8" strokeWidth="2.2" strokeLinecap="round" markerEnd="url(#ar)" />

            {/* Down from PENGUAT IF to LIMITER */}
            <Line x1="315" y1="80" x2="315" y2="110" stroke="#94a3b8" strokeWidth="2.2" strokeLinecap="round" markerEnd="url(#ar)" />

            {/* Bottom row right to left: LIMITER -> DISKRIM -> DE-EMPHASIS -> AUDIO + SPK */}
            <Line x1="278" y1="131" x2="264" y2="131" stroke="#94a3b8" strokeWidth="2.2" strokeLinecap="round" markerEnd="url(#ar)" />
            <Line x1="188" y1="131" x2="174" y2="131" stroke="#94a3b8" strokeWidth="2.2" strokeLinecap="round" markerEnd="url(#ar)" />
            <Line x1="98" y1="131" x2="84" y2="131" stroke="#94a3b8" strokeWidth="2.2" strokeLinecap="round" markerEnd="url(#ar)" />

            {/* OSC LOKAL -> MIXER */}
            <Line x1="225" y1="28" x2="225" y2="40" stroke="#94a3b8" strokeWidth="2.2" strokeLinecap="round" markerEnd="url(#ar)" />
            <Rect x="188" y="3" width="74" height="25" rx="7" fill="#fffbea" stroke="#c79a00" strokeWidth="1.2" />
            <SvgText x="225" y="14" fontSize="7.5" fontWeight="900" fill="#594400" textAnchor="middle">
              {cfg.loLabel}
            </SvgText>
            <SvgText x="225" y="23" fontSize="6.5" fontWeight="700" fill="#594400" textAnchor="middle">
              {cfg.loSub}
            </SvgText>

            {/* Feedback loop: DISKRIMINATOR -> DETEKTOR AGC -> PENGUAT RF & PENGUAT IF */}
            <SvgPath
              d="M 225 150 L 225 174 L 135 174 L 135 82"
              fill="none"
              stroke="#64748b"
              strokeWidth="1.5"
              strokeDasharray="3 3"
              markerEnd="url(#ar-fb)"
            />
            <SvgPath
              d="M 225 174 L 356 174 L 356 61 L 353 61"
              fill="none"
              stroke="#64748b"
              strokeWidth="1.5"
              strokeDasharray="3 3"
              markerEnd="url(#ar-fb)"
            />
            <Rect x="165" y="163" width="114" height="20" rx="6" fill="#ffffff" stroke="#94a3b8" strokeWidth="1" />
            <SvgText x="222" y="176" fontSize="7" fontWeight="800" fill="#4b4b4b" textAnchor="middle">
              {cfg.fbLabel}
            </SvgText>
          </G>
        ) : (
          <G>
            {/* Top row AM: ANTENA -> RF AMP + MIX -> IF AMP -> DETEKTOR */}
            <Line x1="82" y1="61" x2="96" y2="61" stroke="#94a3b8" strokeWidth="2.2" strokeLinecap="round" markerEnd="url(#ar)" />
            <Line x1="172" y1="61" x2="186" y2="61" stroke="#94a3b8" strokeWidth="2.2" strokeLinecap="round" markerEnd="url(#ar)" />
            <Line x1="262" y1="61" x2="276" y2="61" stroke="#94a3b8" strokeWidth="2.2" strokeLinecap="round" markerEnd="url(#ar)" />

            {/* Down from DETEKTOR -> AUDIO AMP -> LOUDSPEAKER */}
            <SvgPath
              d="M 315 80 L 315 131 L 306 131"
              fill="none"
              stroke="#94a3b8"
              strokeWidth="2.2"
              strokeLinecap="round"
              markerEnd="url(#ar)"
            />
            <Line x1="230" y1="131" x2="186" y2="131" stroke="#94a3b8" strokeWidth="2.2" strokeLinecap="round" markerEnd="url(#ar)" />

            {/* OSC LOKAL -> RF AMP + MIX */}
            <Line x1="135" y1="28" x2="135" y2="40" stroke="#94a3b8" strokeWidth="2.2" strokeLinecap="round" markerEnd="url(#ar)" />
            <Rect x="98" y="3" width="74" height="25" rx="7" fill="#fffbea" stroke="#c79a00" strokeWidth="1.2" />
            <SvgText x="135" y="14" fontSize="7.5" fontWeight="900" fill="#594400" textAnchor="middle">
              {cfg.loLabel}
            </SvgText>
            <SvgText x="135" y="23" fontSize="6.5" fontWeight="700" fill="#594400" textAnchor="middle">
              {cfg.loSub}
            </SvgText>

            {/* Feedback loop: DETEKTOR -> AVC / AGC -> RF AMP + MIX */}
            <SvgPath
              d="M 295 80 L 295 174 L 135 174 L 135 82"
              fill="none"
              stroke="#64748b"
              strokeWidth="1.5"
              strokeDasharray="3 3"
              markerEnd="url(#ar-fb)"
            />
            <Rect x="165" y="163" width="114" height="20" rx="6" fill="#ffffff" stroke="#94a3b8" strokeWidth="1" />
            <SvgText x="222" y="176" fontSize="7" fontWeight="800" fill="#4b4b4b" textAnchor="middle">
              {cfg.fbLabel}
            </SvgText>
          </G>
        )}

        {cfg.nodes.map((n, i) => {
          const isActive = i === activeIndex;
          return (
            <G
              key={`${mode}-${n.id}`}
              onPress={() => onSelectNode(i)}
              accessibilityRole={nodeRole}
              accessibilityLabel={`Pilih blok ${n.t}`}
              accessibilityState={{ selected: isActive }}
            >
              <Rect
                x={n.x}
                y={n.y}
                width={NODE_WIDTH}
                height={NODE_HEIGHT}
                rx="9"
                fill={isActive ? '#d7ffb8' : '#ffffff'}
                stroke={isActive ? '#246303' : '#cbd5e1'}
                strokeWidth={isActive ? 2.2 : 1.2}
              />
              <SvgText
                x={n.x + NODE_WIDTH / 2}
                y={n.y + 16}
                fontSize="7.8"
                fontWeight="900"
                textAnchor="middle"
                fill={isActive ? '#1e5000' : '#1b1c1c'}
              >
                {n.t}
              </SvgText>
              <SvgText
                x={n.x + NODE_WIDTH / 2}
                y={n.y + 28}
                fontSize="6.5"
                fontWeight="700"
                textAnchor="middle"
                fill={isActive ? '#246303' : '#526049'}
              >
                {n.s}
              </SvgText>
              {isActive && (
                <Circle
                  cx={n.x + NODE_WIDTH - 7}
                  cy={n.y + 7}
                  r={3.5}
                  fill="#246303"
                />
              )}
            </G>
          );
        })}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    backgroundColor: '#f5f3f3',
    borderRadius: 16,
    padding: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  svg: {
    width: '100%',
    aspectRatio: 360 / 196,
  },
});
