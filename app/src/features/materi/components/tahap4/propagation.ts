import { clamp } from '@/shared/lib/clamp';

export function getAtmosphere(value: number) {
  const hour = clamp(Math.round(Number.isFinite(value) ? value : 12), 6, 24);
  // This teaching model shows relative absorption, not calibrated field strength.
  const nightFactor = hour < 8 ? (8 - hour) / 2 : clamp((hour - 16) / 3, 0, 1);
  const isNight = nightFactor >= 0.55;
  const period = hour < 8 ? 'Pagi / transisi' : hour < 16 ? 'Siang hari' : hour < 19 ? 'Senja / transisi' : 'Malam hari';
  return {
    hour,
    clock: `${String(hour).padStart(2, '0')}:00 WIB`,
    period,
    nightFactor,
    isNight,
    absorption: Math.round((1 - nightFactor) * 100),
    remoteSignal: Math.round(nightFactor * 70),
    remoteStatus: isNight ? 'Sky wave mencapai penerima' : 'Sky wave teredam lapisan D',
  };
}

export type Atmosphere = ReturnType<typeof getAtmosphere>;
