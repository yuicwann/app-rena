export const RADIO_BLOCKS = [
  { id: 'ANT', label: 'Antena' },
  { id: 'TUN', label: 'Tuner + Mixer' },
  { id: 'IF', label: 'Penguat IF' },
  { id: 'LIM', label: 'Limiter' },
  { id: 'DET', label: 'Detektor' },
  { id: 'AMP', label: 'Penguat Audio' },
] as const;

export type RadioBlockId = (typeof RADIO_BLOCKS)[number]['id'];
