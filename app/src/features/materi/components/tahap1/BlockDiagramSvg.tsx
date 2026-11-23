import React from 'react';
import { View, StyleSheet, Platform } from 'react-native';
import Svg, {
  Defs,
  Marker,
  Path as SvgPath,
  Line,
  Rect,
  Text as SvgText,
  G,
} from 'react-native-svg';
import { DIAGRAM_NODES, NODE_WIDTH, NODE_HEIGHT } from './tahap1Data';

interface BlockDiagramSvgProps {
  activeIndex: number;
  onSelectNode: (index: number) => void;
}

export function BlockDiagramSvg({
  activeIndex,
  onSelectNode,
}: BlockDiagramSvgProps) {
  // React Native Web replaces button-role SVG groups with invalid HTML buttons.
  const nodeRole = Platform.OS === 'web' ? undefined : 'button';
  return (
    <View style={styles.container}>
      <Svg viewBox="0 0 360 170" style={styles.svg} fontFamily="sans-serif">
        <Defs>
          <Marker
            id="ar"
            markerWidth="7"
            markerHeight="7"
            refX="5"
            refY="3.5"
            orient="auto"
          >
            <SvgPath d="M0 0 L7 3.5 L0 7Z" fill="#becbb1" />
          </Marker>
        </Defs>

        {/* Connecting signal lines */}
        {/* Antena -> RF */}
        <Line x1="82" y1="60" x2="96" y2="60" stroke="#becbb1" strokeWidth="3" strokeLinecap="round" markerEnd="url(#ar)" />
        {/* RF -> Mixer */}
        <Line x1="172" y1="60" x2="186" y2="60" stroke="#becbb1" strokeWidth="3" strokeLinecap="round" markerEnd="url(#ar)" />
        {/* Mixer -> IF */}
        <Line x1="262" y1="60" x2="276" y2="60" stroke="#becbb1" strokeWidth="3" strokeLinecap="round" markerEnd="url(#ar)" />
        {/* LO -> Mixer */}
        <Line x1="225" y1="30" x2="225" y2="38" stroke="#becbb1" strokeWidth="3" strokeLinecap="round" markerEnd="url(#ar)" />
        {/* IF down to Limiter */}
        <Line x1="315" y1="80" x2="315" y2="118" stroke="#becbb1" strokeWidth="3" strokeLinecap="round" markerEnd="url(#ar)" />
        {/* Limiter -> Diskriminator */}
        <Line x1="276" y1="140" x2="262" y2="140" stroke="#becbb1" strokeWidth="3" strokeLinecap="round" markerEnd="url(#ar)" />
        {/* Diskriminator -> AF */}
        <Line x1="186" y1="140" x2="172" y2="140" stroke="#becbb1" strokeWidth="3" strokeLinecap="round" markerEnd="url(#ar)" />

        {/* Box Osilator Lokal (LO) */}
        <G>
          <Rect x="188" y="4" width="74" height="26" rx="8" fill="#ffc800" />
          <SvgText
            x="225"
            y="15"
            fontSize="8"
            fontWeight="900"
            fill="#241a00"
            textAnchor="middle"
          >
            OSC LO
          </SvgText>
          <SvgText
            x="225"
            y="25"
            fontSize="6.5"
            fontWeight="700"
            fill="#594400"
            textAnchor="middle"
          >
            f_RF + 10.7 MHz
          </SvgText>
        </G>

        {/* 7 Diagram Nodes */}
        {DIAGRAM_NODES.map((n, i) => {
          const isActive = i === activeIndex;

          if (n.id === 'af') {
            return (
              <G
                key={n.id}
                transform={`translate(${n.x}, ${n.y})`}
                onPress={() => onSelectNode(i)}
                accessibilityRole={nodeRole}
                accessibilityLabel={`Pilih blok ${n.t}`}
                accessibilityState={{ selected: isActive }}
              >
                {/* Keep the full node tappable without a visible card. */}
                <Rect width={NODE_WIDTH} height={NODE_HEIGHT} fill="transparent" />
                <SvgPath
                  d="M19 14 L38 4 Q42 2 42 6 V34 Q42 38 38 36 L19 26 Z"
                  fill="#ffc800"
                  stroke={isActive ? '#c76a00' : '#e8920b'}
                  strokeWidth={isActive ? 2.5 : 2}
                  strokeLinejoin="round"
                />
                <Rect
                  x="8"
                  y="14"
                  width="13"
                  height="12"
                  rx="3"
                  fill="#2fb8ff"
                  stroke="#087eb8"
                  strokeWidth="2"
                />
                <SvgPath
                  d="M26 14 L36 9"
                  stroke="#fff3ac"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                <SvgPath
                  d="M37 16 V30"
                  stroke="#ed9700"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
                <SvgPath
                  d="M49 13 Q56 20 49 27"
                  fill="none"
                  stroke="#2fb8ff"
                  strokeWidth={isActive ? 3.5 : 3}
                  strokeLinecap="round"
                />
                <SvgPath
                  d="M57 7 Q70 20 57 33"
                  fill="none"
                  stroke="#58cc02"
                  strokeWidth={isActive ? 3.5 : 3}
                  strokeLinecap="round"
                />
              </G>
            );
          }

          return (
            <G
              key={n.id}
              onPress={() => onSelectNode(i)}
              accessibilityRole={nodeRole}
              accessibilityLabel={`Pilih blok ${n.t}`}
              accessibilityState={{ selected: isActive }}
            >
              {/* Node Card Rectangle */}
              <Rect
                x={n.x}
                y={n.y}
                width={NODE_WIDTH}
                height={NODE_HEIGHT}
                rx="10"
                fill={isActive ? '#d7ffb8' : '#f5f3f3'}
                stroke={isActive ? '#246303' : '#777777'}
                strokeWidth={isActive ? 2 : 1}
              />

              {/* Node Title */}
              <SvgText
                x={n.x + NODE_WIDTH / 2}
                y={n.y + 17}
                fontSize="8.5"
                fontWeight="900"
                textAnchor="middle"
                fill={isActive ? '#246303' : '#1b1c1c'}
              >
                {n.t}
              </SvgText>

              {/* Node Subtitle */}
              <SvgText
                x={n.x + NODE_WIDTH / 2}
                y={n.y + 29}
                fontSize="7"
                fontWeight="700"
                textAnchor="middle"
                fill="#4b4b4b"
              >
                {n.s}
              </SvgText>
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
    paddingVertical: 4,
    paddingHorizontal: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  svg: {
    width: '100%',
    aspectRatio: 360 / 170,
  },
});
