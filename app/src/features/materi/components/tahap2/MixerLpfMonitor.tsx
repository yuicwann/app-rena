import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { Text } from '@/shared/ui/Text';
import { useLessonAnimationActive } from '../../hooks/useLessonAnimationActive';
import { IfConversionResult } from './tahap2Data';

interface MixerLpfMonitorProps {
  result: IfConversionResult;
  paused: boolean;
}

const WAVE_WIDTH = 340;
const WAVE_HEIGHT = 112;

function buildSinePath(fn: (x: number) => number, points = 120): string {
  let d = '';
  for (let i = 0; i <= points; i++) {
    const x = i / points;
    d += `${i === 0 ? 'M' : 'L'}${(x * WAVE_WIDTH).toFixed(1)} ${fn(x).toFixed(1)}`;
  }
  return d;
}

export const MixerLpfMonitor = React.memo(function MixerLpfMonitor({
  result,
  paused,
}: MixerLpfMonitorProps) {
  const animationActive = useLessonAnimationActive();
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    if (!animationActive || paused) return;
    const timer = setInterval(() => setPhase((value) => (value + 1) % 240), 120);
    return () => clearInterval(timer);
  }, [animationActive, paused]);

  const rfCycles = 4 + result.ratio * 8;
  const ifCycles = 5;

  const { rfPath, ifPath } = useMemo(() => {
    const shift = phase * 0.04;
    return {
      rfPath: buildSinePath((x) => 31 - 12 * Math.sin(Math.PI * 2 * rfCycles * (x - shift))),
      ifPath: buildSinePath((x) => 85 - 12 * Math.sin(Math.PI * 2 * ifCycles * (x - shift))),
    };
  }, [phase, rfCycles]);

  return (
    <View
      style={styles.container}
      accessible
      accessibilityLabel={`Alur Mixer dan LPF: sinyal siaran ${result.fsText} dicampur osilator lokal ${result.foText}. Komponen jumlah ${result.sumText} dibuang oleh LPF, menyisakan frekuensi menengah tetap ${result.ifText}.`}
    >
      <Svg viewBox="0 0 340 128" style={styles.flowSvg} fontFamily="sans-serif">
        {/* Masukan fs & fo */}
        <Rect x="6" y="14" width="80" height="38" rx="8" fill="#142630" stroke="#7cd5ff" strokeWidth="1.4" />
        <SvgText x="46" y="29" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#c2cdd3">
          Siaran (fs)
        </SvgText>
        <SvgText x="46" y="44" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#7cd5ff">
          {result.fsText}
        </SvgText>

        <Rect x="6" y="74" width="80" height="38" rx="8" fill="#142630" stroke="#ffc800" strokeWidth="1.4" />
        <SvgText x="46" y="89" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#c2cdd3">
          Osc Lokal (fo)
        </SvgText>
        <SvgText x="46" y="104" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#ffc800">
          {result.foText}
        </SvgText>

        {/* Garis masuk ke Mixer */}
        <Path d="M 86 33 L 104 33 L 114 54" fill="none" stroke="#7cd5ff" strokeWidth="1.8" />
        <Path d="M 86 93 L 104 93 L 114 72" fill="none" stroke="#ffc800" strokeWidth="1.8" />

        {/* Node Mixer */}
        <Circle cx="128" cy="63" r="18" fill="#142630" stroke="#ffffff" strokeWidth="1.6" />
        <SvgText x="128" y="60" textAnchor="middle" fontSize="9" fontWeight="800" fill="#ffffff">
          MIXER
        </SvgText>
        <SvgText x="128" y="72" textAnchor="middle" fontSize="10" fontWeight="800" fill="#a5ed6e">
          (x)
        </SvgText>

        {/* Jalur atas: komponen jumlah fo + fs dibuang oleh LPF */}
        <Path d="M 143 53 L 156 30 L 172 30" fill="none" stroke="#fca5a5" strokeWidth="1.6" strokeDasharray="4 3" />
        <Rect x="172" y="13" width="128" height="34" rx="8" fill="#261318" stroke="#fca5a5" strokeWidth="1.2" />
        <Circle cx="187" cy="30" r="6.5" fill="#93000a" />
        <Path d="M 184.5 27.5 L 189.5 32.5 M 189.5 27.5 L 184.5 32.5" stroke="#ffffff" strokeWidth="1.7" />
        <SvgText x="201" y="26" textAnchor="start" fontSize="9.5" fontWeight="800" fill="#fca5a5">
          fo + fs = {result.sumText}
        </SvgText>
        <SvgText x="201" y="38" textAnchor="start" fontSize="8.5" fontWeight="700" fill="#f8d7da">
          Dibuang LPF
        </SvgText>

        {/* Jalur bawah: komponen selisih fo - fs lolos LPF */}
        <Path d="M 144 72 L 156 92 L 172 92" fill="none" stroke="#a5ed6e" strokeWidth="2.2" />
        <Rect x="172" y="74" width="54" height="36" rx="8" fill="#1b3240" stroke="#a5ed6e" strokeWidth="1.4" />
        <SvgText x="199" y="89" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#ffffff">
          LPF
        </SvgText>
        <SvgText x="199" y="102" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#a5ed6e">
          Lolos IF
        </SvgText>

        <Line x1="226" y1="92" x2="246" y2="92" stroke="#a5ed6e" strokeWidth="2.2" />

        {/* Keluaran IF Tetap */}
        <Rect x="246" y="72" width="88" height="40" rx="8" fill="#122b18" stroke="#a5ed6e" strokeWidth="1.6" />
        <SvgText x="290" y="88" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#c2cdd3">
          IF Tetap
        </SvgText>
        <SvgText x="290" y="103" textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#a5ed6e">
          {result.ifText}
        </SvgText>
      </Svg>

      <View style={styles.divider} />

      <Svg viewBox={`0 0 ${WAVE_WIDTH} ${WAVE_HEIGHT}`} style={styles.waveSvg} fontFamily="sans-serif">
        <SvgText x="6" y="13" fontSize="10.5" fontWeight="700" fill="#7cd5ff">
          Sinyal stasiun (fs = {result.fsText}) berubah saat digeser
        </SvgText>
        <Path d={rfPath} fill="none" stroke="#7cd5ff" strokeWidth="2.2" strokeLinecap="round" />

        <Line x1="0" y1="56" x2={WAVE_WIDTH} y2="56" stroke="#1e313d" strokeDasharray="3 3" />

        <SvgText x="6" y="69" fontSize="10.5" fontWeight="700" fill="#a5ed6e">
          Keluaran LPF (IF = {result.ifText}) selalu tetap
        </SvgText>
        <Path d={ifPath} fill="none" stroke="#a5ed6e" strokeWidth="2.6" strokeLinecap="round" />
      </Svg>

      <Text style={styles.legend}>
        Biru: sinyal stasiun (fs) ikut berubah saat digeser. Hijau: keluaran LPF (IF) tetap sama.
      </Text>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    gap: 8,
  },
  flowSvg: {
    width: '100%',
    aspectRatio: 340 / 128,
  },
  divider: {
    height: 1,
    backgroundColor: '#1e313d',
  },
  waveSvg: {
    width: '100%',
    aspectRatio: WAVE_WIDTH / WAVE_HEIGHT,
  },
  legend: {
    fontSize: 12,
    lineHeight: 18,
    color: '#c2cdd3',
  },
});
