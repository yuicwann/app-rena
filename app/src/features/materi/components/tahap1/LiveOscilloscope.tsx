import React, { useEffect, useState, useRef } from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Line, Path as SvgPath } from 'react-native-svg';
import { Text } from '@/shared/ui/Text';
import { STAGE_COLORS, getDiagramNode } from './tahap1Data';

interface LiveOscilloscopeProps {
  activeIndex: number;
  mode: 'fm' | 'am';
  isPaused?: boolean;
}

const TAU = Math.PI * 2;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

function mkPath(fn: (x: number) => number, w = 340, n = 90): string {
  let d = '';
  for (let i = 0; i <= n; i++) {
    const x = i / n;
    d += (i ? ' L ' : 'M ') + (x * w).toFixed(1) + ' ' + fn(x).toFixed(1);
  }
  return d;
}

export function LiveOscilloscope({
  activeIndex,
  mode,
  isPaused = false,
}: LiveOscilloscopeProps) {
  const node = getDiagramNode(activeIndex);
  const stageId = node.id;
  const isFM = mode === 'fm';
  const strokeColor = STAGE_COLORS[stageId] || '#2fb8ff';

  const [pathD, setPathD] = useState<string>('');
  const timeRef = useRef<number>(0);

  useEffect(() => {
    const scopeFn = (x: number, t: number) => {
      const au = (xi: number) => Math.sin(TAU * (1.3 * xi - 0.5 * t));
      const bump = (xi: number) => 1.6 * Math.exp(-Math.pow((xi - ((t * 0.22) % 1)) * 22, 2));

      let v: number;
      if (stageId === 'det' || stageId === 'af') {
        v = 0.65 * au(x);
        if (!isFM) v += bump(x) * 0.45 * Math.sin(TAU * 36 * x);
        if (stageId === 'af') v *= 1.25 + 0.1 * Math.sin(t * 8);
      } else {
        const cyc = (stageId === 'ant' || stageId === 'rf') ? 28 : 14;
        const hasLimiter = (stageId === 'lim');
        const nb = (hasLimiter && isFM) ? 0 : bump(x);
        const ph = TAU * (cyc * x - 3.2 * t);

        if (isFM) {
          // FM: variasi frekuensi (kerapatan gelombang)
          v = 0.52 * (1 + nb * 0.8) * Math.sin(ph + 3.2 * Math.sin(TAU * (1.4 * x - 0.5 * t)));
          if (hasLimiter) {
            // Limiter memotong puncak amplitudo
            v = clamp(v, -0.42, 0.42) * 1.25;
          }
        } else {
          // AM: variasi amplitudo
          v = 0.5 * (1 + 0.6 * au(x)) * (1 + nb) * Math.sin(ph);
        }
        if (stageId === 'ant') v += 0.08 * Math.sin(TAU * 88 * x + t * 5);
      }
      return 35 - clamp(v, -1.15, 1.15) * 28;
    };

    // Render current frame
    setPathD(mkPath((x) => scopeFn(x, timeRef.current), 340, 90));

    if (isPaused) {
      return;
    }

    let lastTimestamp = performance.now();
    let animId: number;

    const loop = (now: number) => {
      const elapsed = now - lastTimestamp;
      if (elapsed >= 33) {
        const delta = elapsed / 1000;
        lastTimestamp = now;
        timeRef.current += delta;
        setPathD(mkPath((x) => scopeFn(x, timeRef.current), 340, 90));
      }
      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(animId);
    };
  }, [stageId, isFM, isPaused]);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.stageLabel}>{node.t} / {node.s}</Text>
      </View>

      {/* Oscilloscope Screen */}
      <View style={styles.screenWrapper}>
        <Svg viewBox="0 0 340 70" style={styles.svg}>
          {/* Center reference grid line */}
          <Line
            x1="0"
            y1="35"
            x2="340"
            y2="35"
            stroke="#163242"
            strokeWidth="1"
            strokeDasharray="4,4"
          />
          {/* Animated signal waveform path */}
          {!!pathD && (
            <SvgPath
              d={pathD}
              fill="none"
              stroke={strokeColor}
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
        </Svg>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#09151c',
  },
  header: {
    marginBottom: 8,
  },
  stageLabel: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '600',
    color: '#c2cdd3',
  },
  screenWrapper: {
    width: '100%',
    height: 76,
    justifyContent: 'center',
  },
  svg: {
    width: '100%',
    height: '100%',
  },
});
