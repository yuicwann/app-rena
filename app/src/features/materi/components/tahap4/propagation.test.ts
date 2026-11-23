import { getAtmosphere } from './propagation';

it('shows strong D absorption at noon and long-distance reception at night', () => {
  expect(getAtmosphere(12)).toMatchObject({ hour: 12, nightFactor: 0, absorption: 100, remoteSignal: 0, isNight: false });
  expect(getAtmosphere(22)).toMatchObject({ hour: 22, nightFactor: 1, absorption: 0, remoteSignal: 70, isNight: true });
});

it('keeps dawn and dusk transitions gradual and consistent with receiver status', () => {
  expect(getAtmosphere(7)).toMatchObject({ nightFactor: 0.5, absorption: 50, remoteSignal: 35, period: 'Pagi / transisi' });
  expect(getAtmosphere(8).nightFactor).toBe(0);
  expect(getAtmosphere(16).nightFactor).toBe(0);
  expect(getAtmosphere(17).remoteSignal).toBe(23);
  expect(getAtmosphere(18)).toMatchObject({ absorption: 33, remoteSignal: 47, isNight: true, period: 'Senja / transisi' });
  expect(getAtmosphere(19).nightFactor).toBe(1);
  for (let hour = 6; hour <= 24; hour++) {
    const state = getAtmosphere(hour);
    expect(state.remoteStatus.includes('mencapai')).toBe(state.isNight);
    expect(state.absorption).toBeGreaterThanOrEqual(0);
    expect(state.absorption).toBeLessThanOrEqual(100);
  }
});

it('normalizes time inputs to whole hours within the slider range', () => {
  expect(getAtmosphere(-10).clock).toBe('06:00 WIB');
  expect(getAtmosphere(99).clock).toBe('24:00 WIB');
  expect(getAtmosphere(17.8).hour).toBe(18);
  expect(getAtmosphere(Number.NaN).hour).toBe(12);
  expect(getAtmosphere(Infinity).hour).toBe(12);
});
