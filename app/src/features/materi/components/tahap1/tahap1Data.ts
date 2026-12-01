export type ReceiverMode = 'fm' | 'am';
export type ReceiverSystemId = 'superheterodyne' | 'straight';
export type DiagramNodeId =
  | 'ant'
  | 'rf'
  | 'rfmix'
  | 'mix'
  | 'if'
  | 'lim'
  | 'det'
  | 'de'
  | 'af'
  | 'spk';

export interface DiagramNode {
  id: DiagramNodeId;
  t: string;
  s: string;
  x: number;
  y: number;
}

export interface NodeCaption {
  title: string;
  desc: string;
}

export interface BlockDiagramConfig {
  mode: ReceiverMode;
  heading: string;
  ifBadge: string;
  banner: string;
  loLabel: string;
  loSub: string;
  fbLabel: string;
  nodes: readonly DiagramNode[];
  captions: Partial<Record<DiagramNodeId, NodeCaption>>;
}

export interface ReceiverSystemComparison {
  id: ReceiverSystemId;
  label: string;
  title: string;
  badge: string;
  description: string;
  flow: readonly string[];
}

export interface TuningSystemItem {
  id: string;
  shortLabel: string;
  name: string;
  tag: string;
  body: string;
  pro: string;
  con: string;
}

export const NODE_WIDTH = 74;
export const NODE_HEIGHT = 38;

export const RECEIVER_FOUR_STAGES: readonly string[] = [
  'Memilih sinyal radio yang dikehendaki & menolak saluran lain',
  'Menguatkan sinyal RF lemah dari antena',
  'Memisahkan audio dari sinyal pembawa (carrier / demodulasi)',
  'Menguatkan sinyal audio (AF) ke loudspeaker',
];

export const RECEIVER_SYSTEMS: Record<ReceiverSystemId, ReceiverSystemComparison> = {
  superheterodyne: {
    id: 'superheterodyne',
    label: 'Superheterodyne',
    title: 'Penerima Superheterodyne',
    badge: 'Selektivitas Tinggi',
    description:
      'Menggiring semua frekuensi yang diterima ke satu frekuensi seragam (IF) sehingga rangkaian penguat berikutnya mudah ditala pada frekuensi tetap walaupun stasiun berganti.',
    flow: ['Antena', 'RF + Mixer', 'IF Tetap', 'Detektor', 'Speaker'],
  },
  straight: {
    id: 'straight',
    label: 'Straight',
    title: 'Penerima Langsung (Radio Straight)',
    badge: 'Tanpa Konversi IF',
    description:
      'Sinyal diterima tanpa perubahan besar frekuensi sampai tingkat demodulator. Kekurangannya, tiap berpindah pemancar, rangkaian resonator RF harus ditala ulang dan butuh banyak resonator.',
    flow: ['Antena', 'Tuning (Penala)', 'Detektor', 'Audio Amp + Speaker'],
  },
};

export const TUNING_SYSTEMS: readonly TuningSystemItem[] = [
  {
    id: 'simple-tuned',
    shortLabel: '1. Simple Tuned',
    name: 'a) Simple Tuned Circuit (Radio Kristal)',
    tag: 'Pasif • Dioda Germanium',
    body: 'Rangkaian tala beresonansi saat setara dengan sinyal radio, lalu carrier dan sinyal audio dipisahkan oleh dioda germanium.',
    pro: 'Struktur sangat sederhana dan bekerja tanpa sumber listrik.',
    con: 'Selektivitas sangat rendah, mudah terganggu frekuensi di atas dan di bawahnya.',
  },
  {
    id: 'trf',
    shortLabel: '2. TRF',
    name: 'b) Tuned Radio Frequency (TRF)',
    tag: 'Penguatan Bertingkat',
    body: 'Menguatkan frekuensi yang ditala melalui beberapa level penguatan RF, di mana tiap level harus diatur agar hanya menguatkan frekuensi yang diinginkan.',
    pro: 'Mampu menangkap sinyal radio yang lebih lemah.',
    con: 'Penalaan multi-tingkat rumit dan kurang stabil di frekuensi tinggi.',
  },
  {
    id: 'regenerative',
    shortLabel: '3. Regenerative',
    name: 'c) Regenerative Circuit',
    tag: 'Feedback Loop Positif',
    body: 'Menambah satu stage penguat berupa umpan balik positif (feedback loop) sehingga sinyal yang ditala dikuatkan berkali-kali.',
    pro: 'Sensitivitas naik signifikan hanya dengan sedikit komponen.',
    con: 'Rentan berosilasi sendiri bila umpan balik terlalu besar.',
  },
  {
    id: 'super-regen',
    shortLabel: '4. Super Regen',
    name: 'd) Super Regenerative',
    tag: 'Injeksi Penguat Tambahan',
    body: 'Prinsipnya sama dengan regenerative, hanya saja ditambah satu stage penguat yang diinjeksikan ke sinyal.',
    pro: 'Penerimaan sangat sensitif untuk menangkap sinyal lemah.',
    con: 'Masalah selektivitas saluran berdekatan belum terpecahkan.',
  },
  {
    id: 'freemodyne',
    shortLabel: '5. Freemodyne',
    name: 'e) Freemodyne',
    tag: 'Prototipe Superheterodyne',
    body: 'Menghasilkan sinyal keluaran berfrekuensi tetap (umumnya 21,75 MHz) dengan menyuntikkan tuned oscillator ke tuned frequency.',
    pro: 'Meningkatkan selektivitas & menjadi prototipe awal sistem superheterodyne.',
    con: 'Kestabilan osilator awal masih terbatas.',
  },
  {
    id: 'superheterodyne',
    shortLabel: '6. Superheterodyne',
    name: 'f) Superheterodyne',
    tag: 'Standar Modern (IF Tetap)',
    body: 'Mengubah frekuensi tinggi menjadi frekuensi tetap (IF) dengan mencampur sinyal dari filter bandpass dengan osilator lokal (LO). Bagian masukan tidak ditala; hanya osilator lokal yang ditala.',
    pro: 'Hanya osilator lokal yang ditala; selektivitas & penguatan optimal.',
    con: 'Memerlukan tahapan rangkaian pencampur dan filter IF.',
  },
];

export const BLOCK_DIAGRAM_CONFIGS: Record<ReceiverMode, BlockDiagramConfig> = {
  fm: {
    mode: 'fm',
    heading: 'Perjalanan Sinyal FM',
    ifBadge: 'IF Tetap: 10,7 MHz',
    banner:
      'Penerima FM (88-108 MHz) dilengkapi Limiter, Diskriminator, De-emphasis, dan jalur umpan balik Detektor AGC (opsional). Ketuk blok untuk memeriksa sinyal.',
    loLabel: 'OSC LOKAL',
    loSub: 'fs + 10,7 MHz',
    fbLabel: 'DETEKTOR AGC (Opsional)',
    nodes: [
      { id: 'ant', t: 'ANTENA', s: '88-108 MHz', x: 8, y: 42 },
      { id: 'rf', t: 'PENGUAT RF', s: 'Penguat Awal', x: 98, y: 42 },
      { id: 'mix', t: 'MIXER', s: 'Pencampur', x: 188, y: 42 },
      { id: 'if', t: 'PENGUAT IF', s: '10,7 MHz', x: 278, y: 42 },
      { id: 'lim', t: 'LIMITER', s: 'Peredam Amp.', x: 278, y: 112 },
      { id: 'det', t: 'DISKRIM.', s: 'Detektor FM', x: 188, y: 112 },
      { id: 'de', t: 'DE-EMPHASIS', s: 'Filter Nada', x: 98, y: 112 },
      { id: 'af', t: 'AUDIO + SPK', s: 'Penguat Suara', x: 8, y: 112 },
    ],
    captions: {
      ant: {
        title: '1. Antena Penerima',
        desc: 'Menangkap gelombang elektromagnetik termodulasi FM (88-108 MHz) dari antena pemancar di udara.',
      },
      rf: {
        title: '2. Penguat RF',
        desc: 'Menguatkan sinyal lemah tangkapan antena sebelum diteruskan ke tahap pencampur (mixer).',
      },
      mix: {
        title: '3. Mixer + Osilator Lokal (LO)',
        desc: 'Osilator lokal membangkitkan frekuensi 10,7 MHz lebih tinggi dari RF (fo = fs + 10,7 MHz). Mixer mencampurnya menjadi frekuensi menengah tetap 10,7 MHz.',
      },
      if: {
        title: '4. Penguat IF (10,7 MHz)',
        desc: 'Menguatkan sinyal frekuensi menengah tetap 10,7 MHz sehingga selektivitas saluran berdekatan sangat tinggi walaupun stasiun berganti.',
      },
      lim: {
        title: '5. Limiter & Detektor AGC',
        desc: 'Limiter meredam fluktuasi amplitudo akibat derau agar terbentuk sinyal FM murni beramplitudo rata. Detektor AGC (opsional) menjaga keluaran tetap stabil.',
      },
      det: {
        title: '6. Diskriminator (Detektor FM)',
        desc: 'Mengambil kembali informasi dengan mendeteksi perubahan frekuensi termodulasi menjadi sinyal listrik audio.',
      },
      de: {
        title: '7. De-emphasis',
        desc: 'Menekan frekuensi audio tinggi yang berlebihan dari pemancar (pre-emphasis) agar keseimbangan nada kembali alami.',
      },
      af: {
        title: '8. Penguat Audio & Speaker',
        desc: 'Menguatkan sinyal audio hasil de-emphasis lalu mengubahnya melalui speaker menjadi getaran suara.',
      },
    },
  },
  am: {
    mode: 'am',
    heading: 'Perjalanan Sinyal AM',
    ifBadge: 'IF Tetap: 455 kHz',
    banner:
      'Penerima AM (535-1605 kHz) memakai penguat IF tetap 455 kHz, Detektor selubung, dan jalur umpan balik AVC / AGC. Ketuk blok untuk memeriksa sinyal.',
    loLabel: 'OSC LOKAL',
    loSub: 'fs + 455 kHz',
    fbLabel: 'AVC / AGC (Umpan Balik)',
    nodes: [
      { id: 'ant', t: 'ANTENA', s: '535-1605 kHz', x: 8, y: 42 },
      { id: 'rfmix', t: 'RF AMP + MIX', s: 'Penala & Campur', x: 98, y: 42 },
      { id: 'if', t: 'IF AMP', s: '455 kHz', x: 188, y: 42 },
      { id: 'det', t: 'DETEKTOR', s: 'Pemisah Audio', x: 278, y: 42 },
      { id: 'af', t: 'AUDIO AMP', s: 'Penguat AF', x: 230, y: 112 },
      { id: 'spk', t: 'LOUDSPEAKER', s: 'Transduser Suara', x: 110, y: 112 },
    ],
    captions: {
      ant: {
        title: '1. Antena Penerima AM',
        desc: 'Menangkap gelombang radio modulasi amplitudo pada rentang siaran 535-1605 kHz.',
      },
      rfmix: {
        title: '2. RF Amp + Mixer & Osc Lokal',
        desc: 'Osilator lokal membangkitkan frekuensi tinggi (fo = fs + 455 kHz). Mixer mencampurnya menghasilkan fs, fo, (fs-fo), dan (fo-fs) beserta harmonisanya.',
      },
      if: {
        title: '3. Penguat IF (455 kHz)',
        desc: 'Menguatkan frekuensi menengah tetap 455 kHz secara konstan. Penguatan utama terjadi di sini sehingga cukup satu penguat IF.',
      },
      det: {
        title: '4. Detektor AM & Jalur AVC/AGC',
        desc: 'Memisahkan sinyal informasi audio dari selubung pembawa 455 kHz, sekaligus mengirim sinyal umpan balik AGC/AVC ke tahap awal.',
      },
      af: {
        title: '5. Penguat Audio (Audio Amp)',
        desc: 'Menguatkan sinyal informasi audio dari detektor agar berdaya cukup untuk menggerakkan beban loudspeaker.',
      },
      spk: {
        title: '6. Loudspeaker',
        desc: 'Mengubah energi sinyal listrik audio menjadi getaran suara yang dapat didengar telinga manusia.',
      },
    },
  },
};

export const STAGE_COLORS: Record<DiagramNodeId, string> = {
  ant: '#7cd5ff',
  rf: '#7cd5ff',
  rfmix: '#7cd5ff',
  mix: '#7cd5ff',
  if: '#ffc800',
  lim: '#ffc800',
  det: '#a5ed6e',
  de: '#a5ed6e',
  af: '#ffffff',
  spk: '#ffffff',
};

export interface ReceiverCompareRow {
  aspect: string;
  straight: string;
  superheterodyne: string;
}

export const RECEIVER_COMPARE_ROWS: readonly ReceiverCompareRow[] = [
  {
    aspect: 'Frekuensi kerja penguat',
    straight: 'Berubah mengikuti stasiun',
    superheterodyne: 'Tetap pada frekuensi IF',
  },
  {
    aspect: 'Selektivitas saluran berdekatan',
    straight: 'Rendah, mudah terganggu',
    superheterodyne: 'Tinggi dan lebih stabil',
  },
  {
    aspect: 'Penalaan saat pindah stasiun',
    straight: 'Harus menala ulang banyak resonator RF',
    superheterodyne: 'Cukup menala osilator lokal (LO)',
  },
];

export interface TuningSummaryRow {
  name: string;
  feature: string;
  selectivity: string;
}

export const TUNING_SUMMARY_ROWS: readonly TuningSummaryRow[] = [
  { name: 'Simple Tuned', feature: 'Pasif, pakai dioda germanium', selectivity: 'Sangat rendah' },
  { name: 'TRF', feature: 'Penguatan RF bertingkat', selectivity: 'Rumit ditala' },
  { name: 'Regenerative', feature: 'Umpan balik positif 1 stage', selectivity: 'Rentan osilasi' },
  { name: 'Super Regenerative', feature: 'Injeksi penguat tambahan', selectivity: 'Belum terpecahkan' },
  { name: 'Freemodyne', feature: 'Keluaran tetap 21,75 MHz', selectivity: 'Prototipe superhet' },
  { name: 'Superheterodyne', feature: 'Konversi ke IF lewat mixer + LO', selectivity: 'Tinggi & stabil' },
];

export interface BlockFunctionItem {
  name: string;
  desc: string;
}

export const AM_BLOCK_FUNCTIONS: readonly BlockFunctionItem[] = [
  {
    name: 'Osilator lokal',
    desc: 'Membangkitkan frekuensi tinggi yang akan dicampur dengan sinyal dari antena.',
  },
  {
    name: 'Mixer',
    desc: 'Mencampur frekuensi dari antena (fs) dengan frekuensi osilator lokal (fo). Keluarannya berupa sinyal fs, fo, (fs-fo), dan (fo-fs), selain harmonisanya.',
  },
  {
    name: 'Penguat IF (455 kHz)',
    desc: 'Menguatkan frekuensi menengah sebesar 455 kHz. Penguatan utama sinyal terjadi di sini dan bernilai konstan sehingga hanya diperlukan satu penguat untuk frekuensi IF.',
  },
  {
    name: 'Detektor',
    desc: 'Memisahkan sinyal informasi dari sinyal pembawanya, dengan jalur umpan balik AGC (Automatic Gain Control).',
  },
  {
    name: 'Penguat audio & loudspeaker',
    desc: 'Menguatkan sinyal informasi, lalu mengubahnya menjadi getaran suara.',
  },
];

export const FM_BLOCK_FUNCTIONS: readonly BlockFunctionItem[] = [
  {
    name: 'Antena penerima',
    desc: 'Menangkap gelombang elektromagnetik termodulasi dari antena pemancar.',
  },
  {
    name: 'Penguat RF',
    desc: 'Menguatkan sinyal tangkapan antena sebelum diteruskan ke mixer.',
  },
  {
    name: 'Osilator lokal',
    desc: 'Membangkitkan frekuensi yang lebih tinggi 10,7 MHz dari frekuensi RF.',
  },
  {
    name: 'Mixer',
    desc: 'Mencampur sinyal dari penguat RF dan osilator lokal menjadi frekuensi menengah 10,7 MHz.',
  },
  {
    name: 'Penguat IF',
    desc: 'Menguatkan sinyal IF 10,7 MHz sebelum diteruskan ke limiter.',
  },
  {
    name: 'Limiter',
    desc: 'Meredam amplitudo gelombang termodulasi agar terbentuk sinyal FM murni.',
  },
  {
    name: 'Detektor AGC (opsional)',
    desc: 'Mengatur tegangan keluaran limiter secara otomatis agar tetap stabil.',
  },
  {
    name: 'Diskriminator (detektor FM)',
    desc: 'Mengambil informasi dengan mendeteksi perubahan frekuensi termodulasi menjadi sinyal audio.',
  },
  {
    name: 'De-emphasis',
    desc: 'Menekan frekuensi audio tinggi yang berlebihan dari pemancar.',
  },
  {
    name: 'Penguat audio & speaker',
    desc: 'Menguatkan sinyal audio lalu mengubahnya menjadi suara.',
  },
];

export const BLOCK_SOURCE_CITATION = 'Sumber: Prihono & Sahisnu (2019).';

export function getDiagramConfig(mode: ReceiverMode): BlockDiagramConfig {
  return BLOCK_DIAGRAM_CONFIGS[mode];
}

export function getDiagramNode(mode: ReceiverMode, index: number): DiagramNode {
  const nodes = BLOCK_DIAGRAM_CONFIGS[mode].nodes;
  return nodes[index] ?? nodes[0]!;
}
