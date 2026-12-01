import { clamp } from '@/shared/lib/clamp';

export type IfBand = 'am' | 'fm';

export interface IfBandConfig {
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  defaultFs: number;
  ifValue: number;
  presets: readonly number[];
}

export const IF_BAND_CONFIG: Record<IfBand, IfBandConfig> = {
  am: {
    label: 'AM',
    unit: 'kHz',
    min: 535,
    max: 1605,
    step: 5,
    defaultFs: 1000,
    ifValue: 455,
    presets: [535, 1000, 1605],
  },
  fm: {
    label: 'FM',
    unit: 'MHz',
    min: 88,
    max: 108,
    step: 0.5,
    defaultFs: 100,
    ifValue: 10.7,
    presets: [88, 100, 108],
  },
};

export interface IfConversionStep {
  title: string;
  body: string;
}

export const IF_CONVERSION_STEPS: readonly IfConversionStep[] = [
  {
    title: 'Sinyal masuk ke mixer',
    body: 'Mixer menerima sinyal siaran dari antena (fs) dan sinyal dari osilator lokal (fo), lalu mencampur keduanya.',
  },
  {
    title: 'Muncul dua komponen baru',
    body: 'Pencampuran pada fungsi transfer tidak linier menghasilkan komponen frekuensi tinggi (fo + fs) dan frekuensi rendah (fo - fs).',
  },
  {
    title: 'LPF mengambil nilai IF',
    body: 'Low Pass Filter (LPF) membuang komponen frekuensi tinggi (fo + fs) sehingga hanya meloloskan frekuensi menengah tetap, yaitu IF = fo - fs.',
  },
];

export interface WorkedExampleItem {
  id: string;
  band: IfBand;
  fs: number;
  title: string;
  summary: string;
  buttonLabel: string;
}

export const WORKED_EXAMPLES: readonly WorkedExampleItem[] = [
  {
    id: 'ex-am',
    band: 'am',
    fs: 1000,
    title: 'Penerima AM (IF 455 kHz)',
    summary:
      'Jika radio disetel ke stasiun 1000 kHz, osilator lokal bekerja pada 1000 + 455 = 1455 kHz sehingga selisih fo - fs tetap 455 kHz.',
    buttonLabel: 'Pakai angka AM ini',
  },
  {
    id: 'ex-fm',
    band: 'fm',
    fs: 100,
    title: 'Penerima FM (IF 10,7 MHz)',
    summary:
      'Jika radio disetel ke stasiun 100 MHz, osilator lokal bekerja pada 100 + 10,7 = 110,7 MHz sehingga selisih fo - fs tetap 10,7 MHz.',
    buttonLabel: 'Pakai angka FM ini',
  },
];

export interface StandardFreqCell {
  primary: string;
  secondary?: string;
}

export interface StandardFreqRow {
  parameter: string;
  am: StandardFreqCell;
  fm: StandardFreqCell;
}

export const STANDARD_FREQ_ROWS: readonly StandardFreqRow[] = [
  {
    parameter: 'Rentang siaran',
    am: { primary: '535-1605 kHz' },
    fm: { primary: '88-108 MHz' },
  },
  {
    parameter: 'Frekuensi IF',
    am: { primary: '455 kHz' },
    fm: { primary: '10,7 MHz' },
  },
  {
    parameter: 'Osilator lokal (fo)',
    am: { primary: 'fo = fs + IF', secondary: '(990-2060 kHz)' },
    fm: { primary: 'fo = fs + 10,7 MHz', secondary: '(98,7-118,7 MHz)' },
  },
];

export const SOURCE_CITATION = 'Sumber: Prihono & Sahisnu (2019); Kennedy & Davis (1992).';

export function formatBandValue(value: number, band: IfBand): string {
  if (band === 'am') {
    return `${Math.round(value)} kHz`;
  }
  return `${value.toFixed(1).replace('.', ',')} MHz`;
}

export function calculateIfConversion(band: IfBand, fsInput: number) {
  const cfg = IF_BAND_CONFIG[band];
  const safeFs = Number.isFinite(fsInput) ? fsInput : cfg.defaultFs;
  const clamped = clamp(safeFs, cfg.min, cfg.max);
  const fs =
    band === 'am'
      ? clamp(Math.round(clamped / cfg.step) * cfg.step, cfg.min, cfg.max)
      : clamp(Math.round(clamped * 2) / 2, cfg.min, cfg.max);

  const fo = Math.round((fs + cfg.ifValue) * 10) / 10;
  const sumFreq = Math.round((fo + fs) * 10) / 10;
  const ratio = (fs - cfg.min) / (cfg.max - cfg.min);

  return {
    band,
    fs,
    fo,
    ifValue: cfg.ifValue,
    sumFreq,
    ratio,
    fsText: formatBandValue(fs, band),
    foText: formatBandValue(fo, band),
    ifText: formatBandValue(cfg.ifValue, band),
    sumText: formatBandValue(sumFreq, band),
  };
}

export type IfConversionResult = ReturnType<typeof calculateIfConversion>;
