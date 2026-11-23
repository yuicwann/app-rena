import React, { memo, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { useLessonAnimationActive } from '../../hooks/useLessonAnimationActive';
import { Atmosphere } from './propagation';

export const PropagationCanvas = memo(function PropagationCanvas({ atmosphere, paused, pulse }: {
  atmosphere: Atmosphere;
  paused: boolean;
  pulse: number;
}) {
  const active = useLessonAnimationActive();
  const [offset, setOffset] = useState(0);
  const [highlightPulse, setHighlightPulse] = useState(false);
  const { nightFactor, isNight, absorption } = atmosphere;

  useEffect(() => {
    if (!active || paused) return;
    const timer = setInterval(() => setOffset((value) => (value - 2) % 12), 80);
    return () => clearInterval(timer);
  }, [active, paused]);

  useEffect(() => {
    if (pulse === 0) return;
    setHighlightPulse(true);
    const timer = setTimeout(() => setHighlightPulse(false), 1600);
    return () => clearTimeout(timer);
  }, [pulse]);

  return (
    <View accessible accessibilityLabel={`Propagasi AM: ${atmosphere.period}. Ground wave mencapai penerima lokal. ${atmosphere.remoteStatus}.`}>
      <Svg viewBox="0 0 360 280" style={styles.svg} fontFamily="sans-serif">
        <Rect width="360" height="280" rx="10" fill="#d9eff9" />
        <Rect width="360" height="280" rx="10" fill="#0f2137" opacity={nightFactor} />
        <G opacity={nightFactor} fill="#ffffff">
          <Circle cx="24" cy="24" r="1.4" /><Circle cx="65" cy="68" r="1.2" />
          <Circle cx="265" cy="18" r="1.4" /><Circle cx="340" cy="82" r="1.2" />
        </G>
        <Circle cx="324" cy="26" r="12" fill="#ffc800" opacity={1 - nightFactor} />
        <G opacity={nightFactor}>
          <Circle cx="324" cy="26" r="11" fill="#ffffff" />
          <Circle cx="329" cy="22" r="9" fill="#0f2137" />
        </G>

        <Rect y="45" width="360" height="18" fill="#38bdf8" opacity="0.2" />
        <Line x1="0" x2="360" y1="63" y2="63" stroke="#006590" strokeDasharray="5 4" />
        <Rect x="75" y="19" width="198" height="24" rx="5" fill="#263c49" />
        <SvgText x="174" y="35" textAnchor="middle" fontSize="12" fill="#ffffff">Lapisan F (~250 km)</SvgText>

        <Rect y="98" width="360" height="22" fill="#d97706" opacity={(1 - nightFactor) * 0.55} />
        <Line x1="0" x2="360" y1="120" y2="120" stroke={isNight ? '#526477' : '#9a5b00'} strokeDasharray="4 4" />

        <Path d="M0 222 Q180 196 360 222 L360 280 L0 280 Z" fill="#245120" />
        <Path d="M0 222 Q180 196 360 222" fill="none" stroke="#a5ed6e" strokeWidth="2" />

        <Path d="M36 212 Q92 196 153 211" fill="none" stroke={isNight ? '#87fe45' : '#246303'} strokeWidth={highlightPulse ? 5 : 3} strokeDasharray="6 6" strokeDashoffset={offset} />
        <Path d="M36 176 Q75 132 117 108" fill="none" stroke={isNight ? '#ff7d7d' : '#ba1a1a'} strokeWidth={highlightPulse ? 5 : 3} strokeDasharray="6 6" strokeDashoffset={offset} opacity={1 - nightFactor} />
        <Path d="M36 176 Q100 64 178 58 Q250 64 316 211" fill="none" stroke="#ffc800" strokeWidth={highlightPulse ? 5 : 3} strokeDasharray="6 6" strokeDashoffset={offset} opacity={nightFactor} />
        <G opacity={1 - nightFactor}>
          <Circle cx="117" cy="108" r="9" fill="#ba1a1a" />
          <Path d="M113 104 L121 112 M121 104 L113 112" stroke="#ffffff" strokeWidth="2" />
        </G>
        <Circle cx="178" cy="58" r="4" fill="#ffc800" opacity={nightFactor} />
        <Rect x="155" y="96" width="195" height="24" rx="5" fill="#263c49" />
        <SvgText x="252" y="112" textAnchor="middle" fontSize="11" fill="#ffffff">{absorption > 0 ? 'Lapisan D (60-90 km)' : 'Lapisan D melemah'}</SvgText>

        <Path d="M24 220 L36 170 L48 220 M28 205 L44 205 M31 190 L41 190 M31 190 L44 205 M41 190 L28 205" fill="none" stroke={isNight ? '#ffffff' : '#263c49'} strokeWidth="2" />
        <Circle cx="36" cy="170" r={highlightPulse ? 7 : 4} fill="#ba1a1a" />
        <Rect x="8" y="232" width="70" height="22" rx="4" fill="#09151c" />
        <SvgText x="43" y="247" textAnchor="middle" fontSize="11" fill="#ffffff">TX 999 kHz</SvgText>

        <G>
          <Rect x="139" y="202" width="28" height="20" rx="4" fill="#ffffff" stroke="#263c49" strokeWidth="2" />
          <Line x1="144" y1="202" x2="139" y2="188" stroke={isNight ? '#ffffff' : '#263c49'} strokeWidth="2" />
          <Circle cx="147" cy="212" r={highlightPulse ? 4 : 3} fill="#2b6c00" />
          <Line x1="154" x2="162" y1="210" y2="210" stroke="#263c49" strokeWidth="2" />
          <Line x1="154" x2="162" y1="215" y2="215" stroke="#263c49" strokeWidth="2" />
          <SvgText x="153" y="244" textAnchor="middle" fontSize="12" fill="#ffffff">RX lokal</SvgText>
          <SvgText x="153" y="262" textAnchor="middle" fontSize="11" fill="#d7ffb8">~80 km</SvgText>
        </G>
        <G>
          <Rect x="302" y="209" width="28" height="20" rx="4" fill="#ffffff" stroke="#263c49" strokeWidth="2" />
          <Line x1="307" y1="209" x2="302" y2="195" stroke={isNight ? '#ffffff' : '#263c49'} strokeWidth="2" />
          <Circle cx="310" cy="219" r={highlightPulse && isNight ? 4 : 3} fill={isNight ? '#2b6c00' : '#ba1a1a'} />
          <Line x1="317" x2="325" y1="217" y2="217" stroke="#263c49" strokeWidth="2" />
          <Line x1="317" x2="325" y1="222" y2="222" stroke="#263c49" strokeWidth="2" />
          <SvgText x="316" y="248" textAnchor="middle" fontSize="12" fill="#ffffff">RX jauh</SvgText>
          <SvgText x="316" y="266" textAnchor="middle" fontSize="11" fill="#d7ffb8">~800 km</SvgText>
        </G>
      </Svg>
    </View>
  );
});

const styles = StyleSheet.create({
  svg: { width: '100%', aspectRatio: 360 / 280 },
});
