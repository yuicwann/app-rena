import { clamp } from '@/shared/lib/clamp';

export type LimiterMode = 'fm' | 'am';

export function sampleLimiter(x: number, time: number, mode: LimiterMode, enabled: boolean, threshold: number) {
  const audio = Math.sin(2 * Math.PI * (1.5 * x - 0.5 * time));
  const envelope = 0.5 * (1 + 0.75 * audio);
  const spike = (offset: number) => 1.9 * Math.exp(-Math.pow((x - ((time * 0.17 + offset) % 1)) * 24, 2));
  const noise = spike(0.2) + spike(0.65);
  const phase = 2 * Math.PI * (22 * x - 2.5 * time);
  const input = mode === 'fm'
    ? 0.5 * (1 + noise) * Math.sin(phase + 3.2 * audio)
    : envelope * (1 + noise) * Math.sin(phase);
  const limit = clamp(threshold, 25, 95) / 100;

  return { input, output: enabled ? clamp(input, -limit, limit) : input, envelope };
}

export function limiterVerdict(mode: LimiterMode, enabled: boolean, threshold: number) {
  if (!enabled) {
    return mode === 'fm'
      ? 'Limiter nonaktif: lonjakan amplitudo diteruskan ke demodulator dan dapat menambah gangguan suara.'
      : 'Limiter nonaktif: selubung pesan AM tetap utuh, tetapi lonjakan derau juga ikut terbawa.';
  }
  if (mode === 'fm') {
    return `Puncak di atas ambang ${threshold}% dipangkas. Informasi FM pada perubahan frekuensi tetap dipertahankan dalam simulasi ini. Limiter tidak menghilangkan semua jenis derau.`;
  }
  return threshold < 88
    ? 'Ambang memotong sebagian selubung pesan AM, sehingga informasi amplitudo ikut terdistorsi. Garis biru menunjukkan selubung asli sebagai pembanding.'
    : 'Ambang berada di atas puncak pesan AM bersih pada simulasi ini. Lonjakan besar masih dipotong; turunkan ambang untuk melihat distorsi selubung pesan.';
}

export function limiterPaths(time: number, mode: LimiterMode, enabled: boolean, threshold: number) {
  let input = '';
  let output = '';
  let envelope = '';
  for (let i = 0; i <= 240; i++) {
    const x = i / 240;
    const sample = sampleLimiter(x, time, mode, enabled, threshold);
    const prefix = `${i === 0 ? 'M' : 'L'}${(340 * x).toFixed(1)} `;
    input += prefix + (55 - clamp(sample.input, -1.1, 1.1) * 32).toFixed(1);
    output += prefix + (150 - clamp(sample.output, -1.1, 1.1) * 32).toFixed(1);
    if (mode === 'am') envelope += prefix + (150 - sample.envelope * 32).toFixed(1);
  }
  return { input, output, envelope };
}
