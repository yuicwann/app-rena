import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Line, Path as SvgPath } from 'react-native-svg';
import { clamp } from '@/shared/lib/clamp';
import { Text } from '@/shared/ui/Text';
import { ReceiverMode, STAGE_COLORS, getDiagramNode } from './tahap1Data';

interface LiveOscilloscopeProps {
  activeIndex: number;
  mode: ReceiverMode;
  isPaused?: boolean;
}

const TAU = Math.PI * 2;

function mkPath(fn: (x: number) => number, w = 340, n = 120): string {
  let d = '';
  for (let i = 0; i <= n; i++) {
    const x = i / n;
    d += `${i ? ' L ' : 'M '}${(x * w).toFixed(1)} ${fn(x).toFixed(1)}`;
  }
  return d;
}

export function LiveOscilloscope({
  activeIndex,
  mode,
  isPaused = false,
}: LiveOscilloscopeProps) {
  const node = getDiagramNode(mode, activeIndex);
  const stageId = node.id;
  const isFM = mode === 'fm';
  const strokeColor = STAGE_COLORS[stageId] ?? '#7cd5ff';

  const [pathD, setPathD] = useState<string>('');
  const timeRef = useRef<number>(0);

  useEffect(() => {
    const scopeFn = (x: number, t: number) => {
      const au = (xi: number) =>
        Math.sin(TAU * (1.4 * xi - 0.5 * t)) + 0.25 * Math.sin(TAU * (4.2 * xi - 1.2 * t));
      const bump = (xi: number) =>
        1.55 * Math.exp(-Math.pow((xi - ((t * 0.22) % 1)) * 22, 2));

      let v: number;
      if (stageId === 'det' || stageId === 'de' || stageId === 'af' || stageId === 'spk') {
        v = 0.62 * au(x);
        if (stageId === 'de') {
          v = 0.65 * Math.sin(TAU * (1.4 * x - 0.5 * t));
        }
        if (!isFM) {
          v += bump(x) * 0.35 * Math.sin(TAU * 36 * x);
        }
        if (stageId === 'af' || stageId === 'spk') {
          v *= 1.3;
        }
      } else {
        const cyc = stageId === 'ant' || stageId === 'rf' || stageId === 'rfmix' ? 28 : 14;
        const hasLimiter = stageId === 'lim';
        const nb = hasLimiter && isFM ? 0 : bump(x);
        const ph = TAU * (cyc * x - 3.2 * t);

        if (isFM) {
          v =
            0.54 *
            (1 + nb * 0.85) *
            Math.sin(ph + 3.2 * Math.sin(TAU * (1.4 * x - 0.5 * t)));
          if (hasLimiter) {
            v = clamp(v, -0.44, 0.44) * 1.35;
          }
        } else {
          v =
            0.5 *
            (1 + 0.55 * Math.sin(TAU * (1.4 * x - 0.5 * t))) *
            (1 + nb) *
            Math.sin(ph);
        }
        if (stageId === 'ant') {
          v += 0.08 * Math.sin(TAU * 85 * x + t * 5);
        }
      }
      return 35 - clamp(v, -1.15, 1.15) * 28;
    };

    setPathD(mkPath((x) => scopeFn(x, timeRef.current)));

    if (isPaused) {
      return;
    }

    let lastTimestamp = performance.now();
    let animId: number;

    const loop = (now: number) => {
      const elapsed = now - lastTimestamp;
      if (elapsed >= 33) {
        lastTimestamp = now;
        timeRef.current += elapsed / 1000;
        setPathD(mkPath((x) => scopeFn(x, timeRef.current)));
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
        <Text style={styles.probeLabel}>Titik Ukur:</Text>
        <View style={styles.stagePill}>
          <Text style={[styles.stageLabel, { color: strokeColor }]}>
            {node.t} ({node.s})
          </Text>
        </View>
      </View>

      <View style={styles.screenWrapper}>
        <Svg viewBox="0 0 340 70" style={styles.svg}>
          <Line
            x1="0"
            y1="35"
            x2="340"
            y2="35"
            stroke="#163242"
            strokeWidth="1"
            strokeDasharray="4,4"
          />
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

      <Text style={styles.legendText}>
        Biru: RF/Mixer • Kuning: IF/Limiter • Hijau: Audio • Putih: Speaker
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#09151c',
    gap: 6,
  },
  header: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  probeLabel: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '700',
    color: '#c2cdd3',
  },
  stagePill: {
    backgroundColor: '#142630',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: '#1b3240',
  },
  stageLabel: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '800',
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
  legendText: {
    fontSize: 11,
    lineHeight: 16,
    fontWeight: '600',
    color: '#c2cdd3',
  },
});
