import React, { memo, useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Line, Path, Text as SvgText } from 'react-native-svg';
import { useLessonAnimationActive } from '../../hooks/useLessonAnimationActive';
import { limiterPaths, LimiterMode } from './limiterSignal';

export const LimiterWaves = memo(function LimiterWaves({ mode, enabled, threshold, paused }: {
  mode: LimiterMode;
  enabled: boolean;
  threshold: number;
  paused: boolean;
}) {
  const active = useLessonAnimationActive();
  const [time, setTime] = useState(0);

  useEffect(() => {
    if (!active || paused) return;
    const timer = setInterval(() => setTime((value) => value + 0.05), 50);
    return () => clearInterval(timer);
  }, [active, paused]);

  const paths = useMemo(() => limiterPaths(time, mode, enabled, threshold), [time, mode, enabled, threshold]);
  const offset = (threshold / 100) * 32;

  return (
    <View
      style={styles.panel}
      accessible
      accessibilityLabel={`Gelombang masuk dan keluar ${mode.toUpperCase()}, limiter ${enabled ? 'aktif' : 'nonaktif'}, ambang ${threshold} persen`}
    >
      <Svg viewBox="0 0 340 196" width="100%" height="100%" preserveAspectRatio="none" style={styles.svg}>
        <SvgText x="6" y="14" fontFamily="sans-serif" fontSize="11.5" fontWeight="700" fill="#fca5a5">
          1. Sinyal masuk + derau
        </SvgText>
        <SvgText x="6" y="108" fontFamily="sans-serif" fontSize="11.5" fontWeight="700" fill="#a5ed6e">
          2. Keluaran limiter
        </SvgText>
        <Line x1="0" x2="340" y1="55" y2="55" stroke="#1b3240" />
        <Line x1="0" x2="340" y1="150" y2="150" stroke="#1b3240" />
        {enabled &&
          [55 - offset, 55 + offset, 150 - offset, 150 + offset].map((y) => (
            <Line
              key={y}
              x1="0"
              x2="340"
              y1={y}
              y2={y}
              stroke="#ffc800"
              strokeDasharray="4 4"
              strokeWidth={1.5}
            />
          ))}
        <Path d={paths.input} fill="none" stroke="#ff6b6b" strokeWidth={2} strokeLinejoin="round" />
        <Path d={paths.output} fill="none" stroke="#a5ed6e" strokeWidth={2.4} strokeLinejoin="round" />
        {mode === 'am' && (
          <Path d={paths.envelope} fill="none" stroke="#7cd5ff" strokeWidth={2} strokeDasharray="3 3" />
        )}
      </Svg>
    </View>
  );
});

const styles = StyleSheet.create({
  panel: {
    backgroundColor: '#09151c',
    width: '100%',
    height: 196,
    borderRadius: 12,
    overflow: 'hidden',
  },
  svg: {
    width: '100%',
    height: '100%',
  },
});
