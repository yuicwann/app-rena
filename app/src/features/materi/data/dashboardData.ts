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
    title: 'Pengertian & Macam Penerima Radio',
    description: 'Pengertian penerima radio, empat fungsi utama, serta perbedaan penerima Straight dan Superheterodyne.',
    route: '/materi/tahap-1',
  },
  {
    id: 'm1-s2',
    topicNumber: 2,
    title: 'Sistem Penala (Tuning) Radio',
    description: 'Perkembangan enam sistem penala dari radio kristal (Simple Tuned) hingga Superheterodyne.',
    route: '/materi/tahap-2',
  },
  {
    id: 'm1-s3',
    topicNumber: 3,
    title: 'Diagram Blok Penerima Radio (AM/FM)',
    description: 'Urutan blok dan fungsi tiap bagian pada penerima superheterodyne AM (5 bagian) dan FM (10 bagian).',
    route: '/materi/tahap-3',
  },
  {
    id: 'm1-s4',
    topicNumber: 4,
    title: 'IF & Standar Frekuensi (AM/FM)',
    description: 'Cara mixer dan LPF mengubah frekuensi stasiun menjadi IF tetap (IF = fo - fs), lengkap dengan standar AM dan FM.',
    route: '/materi/tahap-4',
  },
  {
    id: 'm1-s5',
    topicNumber: 5,
    title: 'Fungsi Komponen Limiter',
    description: 'Posisi limiter pada penerima FM, pemangkasan derau amplitudo, dan alasan AM tidak memakai limiter.',
    route: '/materi/tahap-5',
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
        title: 'Materi Konseptual Penerima Radio (5 Topik)',
        description:
          'Pelajari pengertian penerima radio, sistem penala, diagram blok AM/FM, IF & standar frekuensi, serta fungsi limiter.',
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
        conditionText: 'Syarat: Selesaikan 5 topik Materi terlebih dahulu',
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
];
