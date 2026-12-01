export interface LimiterChainBlock {
  id: 'if' | 'lim' | 'det';
  label: string;
  sub: string;
  highlighted: boolean;
}

export const LIMITER_CHAIN_BLOCKS: readonly LimiterChainBlock[] = [
  { id: 'if', label: 'Penguat IF', sub: '10,7 MHz', highlighted: false },
  { id: 'lim', label: 'Limiter', sub: 'Perata amplitudo', highlighted: true },
  { id: 'det', label: 'Diskriminator', sub: 'Detektor FM', highlighted: false },
];

export interface LimiterKeyPoint {
  title: string;
  body: string;
}

export const LIMITER_KEY_POINTS: readonly LimiterKeyPoint[] = [
  {
    title: 'Informasi FM ada di frekuensi',
    body: 'Sinyal suara pada FM tersimpan dalam perubahan frekuensi gelombang, bukan pada tinggi-rendah amplitudo.',
  },
  {
    title: 'Noise mengubah amplitudo',
    body: 'Gangguan listrik dan derau (noise) terutama memunculkan lonjakan pada amplitudo gelombang.',
  },
  {
    title: 'Limiter meratakan puncak',
    body: 'Limiter memangkas puncak amplitudo di atas ambang tertentu agar variasi akibat noise terbuang sebelum sinyal masuk ke diskriminator.',
  },
];

export interface LimiterCompareRow {
  aspect: string;
  fm: string;
  am: string;
}

export const LIMITER_COMPARE_ROWS: readonly LimiterCompareRow[] = [
  { aspect: 'Letak informasi', fm: 'Perubahan frekuensi', am: 'Perubahan amplitudo' },
  { aspect: 'Pengaruh noise amplitudo', fm: 'Dibuang oleh limiter', am: 'Ikut masuk ke selubung' },
  { aspect: 'Pemakaian limiter', fm: 'Dipakai setelah IF', am: 'Tidak dipakai' },
  { aspect: 'Penstabil penguatan', fm: 'Detektor AGC (opsional)', am: 'Jalur AVC / AGC' },
];

export const LIMITER_SOURCE_CITATION = 'Sumber: Prihono & Sahisnu (2019); Kennedy & Davis (1992).';
