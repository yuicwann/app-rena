import { LearningModule, MateriSubTopic, StudentProfile } from '../types/dashboard';

export const defaultStudent: StudentProfile = {
  name: 'Aris Pratama',
  progressPercentage: 0,
  program: 'SMK Jurusan Audio Video (TAV)',
  semester: 'Sem. Ganjil',
  initials: 'AP',
};

export const materiTopics: MateriSubTopic[] = [
  {
    id: 'm1-s1',
    topicNumber: 1,
    title: 'Diagram Blok Penerima Radio (AM/FM)',
    description: 'Alur sinyal penerima superheterodyne dari antena hingga speaker.',
    route: '/materi/tahap-1',
  },
  {
    id: 'm1-s2',
    topicNumber: 2,
    title: 'Konversi Frekuensi IF (455 kHz & 10,7 MHz)',
    description: 'Proses pencampuran RF dengan osilator lokal di mixer menghasilkan frekuensi antara tetap.',
    route: '/materi/tahap-2',
  },
  {
    id: 'm1-s3',
    topicNumber: 3,
    title: 'Fungsi Komponen Limiter',
    description: 'Pemangkasan derau amplitudo pada jalur FM dan alasan AM tidak memakai limiter.',
    route: '/materi/tahap-3',
  },
  {
    id: 'm1-s4',
    topicNumber: 4,
    title: 'Standar Frekuensi & Propagasi Gelombang AM',
    description: 'Rentang frekuensi AM, spasi kanal 9 kHz, serta perambatan ground wave dan sky wave.',
    route: '/materi/tahap-4',
  },
];

export const modulesData: LearningModule[] = [
  {
    id: 'modul-1',
    moduleNumber: 1,
    title: 'Sistem Penerima Radio Superheterodyne AM & FM',
    description:
      'Pelajari teori penerima AM/FM, amati alur sinyal normal di simulasi, lacak gangguan, lalu kerjakan evaluasi.',
    status: 'in_progress',
    progressPercentage: 0,
    steps: [
      {
        id: 'm1-s1',
        stepNumber: 1,
        type: 'material',
        status: 'active',
        title: 'Materi Konseptual Penerima Radio (4 Topik)',
        description:
          'Pelajari diagram blok AM/FM, konversi frekuensi IF, fungsi limiter, dan standar frekuensi AM.',
        buttonLabel: 'Buka Materi Ajar',
        topics: materiTopics,
      },
      {
        id: 'm1-simulasi',
        stepNumber: 2,
        type: 'practical',
        status: 'locked',
        title: 'Simulasi Alur Sinyal Radio Normal',
        description:
          'Visualisasi real-time perjalanan sinyal dari Antena, Tuner, IF, Limiter, Detektor, hingga Penguat Audio.',
        conditionText: 'Syarat: Selesaikan 4 topik Materi terlebih dahulu',
        buttonLabel: 'Mulai Simulasi Sinyal',
      },
      {
        id: 'm1-troubleshoot',
        stepNumber: 3,
        type: 'troubleshoot',
        status: 'locked',
        title: 'Studi Kasus Troubleshooting Radio',
        description:
          'Ukur tegangan tiap blok pada diagram radio utuh dan temukan blok yang menjadi biang kerok kerusakan.',
        conditionText: 'Syarat: Amati alur sinyal normal di Simulasi terlebih dahulu',
        buttonLabel: 'Mulai Kasus Troubleshooting',
      },
      {
        id: 'm1-evaluasi',
        stepNumber: 4,
        type: 'quiz',
        status: 'locked',
        title: 'Evaluasi Pemahaman (Kuis Pilihan Ganda)',
        description:
          'Uji pemahaman materi dan simulasi dengan penilaian otomatis serta pembahasan jawaban.',
        conditionText: 'Syarat: Selesaikan Tahap 3 (Troubleshooting) terlebih dahulu',
        buttonLabel: 'Mulai Kuis Evaluasi',
      },
    ],
  },
  {
    id: 'modul-2',
    moduleNumber: 2,
    title: 'Penguat RF, IF & Demodulator FM/AM',
    description:
      'Pelajari penguatan sinyal frekuensi radio, pencampuran mixer frekuensi menengah (IF), dan deteksi modulasi suara.',
    status: 'ready',
    progressPercentage: 0,
    steps: [
      {
        id: 'm2-s1',
        stepNumber: 1,
        type: 'material',
        status: 'active',
        title: 'Teori Penguat Frekuensi Tinggi & Mixer',
        description: 'Prinsip penguatan sinyal RF, pencampuran frekuensi, dan osilator lokal.',
        buttonLabel: 'Mulai Baca Modul',
      },
      {
        id: 'm2-s2',
        stepNumber: 2,
        type: 'quiz',
        status: 'locked',
        title: 'Latihan Soal Filter IF & Selektivitas',
        description: 'Kalkulasi bandwidth IF, faktor kualitas (Q), dan selektivitas penala.',
        conditionText: 'Terbuka setelah Tahap 1 diselesaikan',
        buttonLabel: 'Mulai Latihan Soal',
      },
      {
        id: 'm2-s3',
        stepNumber: 3,
        type: 'troubleshoot',
        status: 'locked',
        title: 'Studi Kasus Penurunan Distorsi Sinyal',
        description: 'Analisis distorsi harmonik dan perbaikan respon demodulator FM.',
        conditionText: 'Terbuka setelah Tahap 2 diselesaikan',
        buttonLabel: 'Mulai Kasus Troubleshooting',
      },
      {
        id: 'm2-s4',
        stepNumber: 4,
        type: 'practical',
        status: 'locked',
        title: 'Praktik Virtual Demodulasi Audio',
        description:
          'Simulasi sinyal demodulator FM dan visualisasi keluaran suara audio.',
        conditionText: 'Terbuka setelah Tahap 3 diselesaikan',
        buttonLabel: 'Mulai Praktik Audio',
      },
    ],
  },
];
