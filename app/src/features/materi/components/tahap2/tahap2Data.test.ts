import { calculateIfConversion, formatBandValue } from './tahap2Data';

describe('calculateIfConversion', () => {
  it('computes textbook AM example (1000 kHz -> LO 1455 kHz, IF 455 kHz, sum 2455 kHz)', () => {
    expect(calculateIfConversion('am', 1000)).toEqual({
      band: 'am',
      fs: 1000,
      fo: 1455,
      ifValue: 455,
      sumFreq: 2455,
      ratio: (1000 - 535) / (1605 - 535),
      fsText: '1000 kHz',
      foText: '1455 kHz',
      ifText: '455 kHz',
      sumText: '2455 kHz',
    });
  });

  it('computes textbook FM example (100 MHz -> LO 110,7 MHz, IF 10,7 MHz, sum 210,7 MHz)', () => {
    expect(calculateIfConversion('fm', 100)).toEqual({
      band: 'fm',
      fs: 100,
      fo: 110.7,
      ifValue: 10.7,
      sumFreq: 210.7,
      ratio: (100 - 88) / (108 - 88),
      fsText: '100,0 MHz',
      foText: '110,7 MHz',
      ifText: '10,7 MHz',
      sumText: '210,7 MHz',
    });
  });

  it('clamps out-of-range frequencies to standard AM (535-1605 kHz) and FM (88-108 MHz) bounds', () => {
    expect(calculateIfConversion('am', 400)).toMatchObject({
      fs: 535,
      fo: 990,
      fsText: '535 kHz',
      foText: '990 kHz',
    });
    expect(calculateIfConversion('am', 1800)).toMatchObject({
      fs: 1605,
      fo: 2060,
      fsText: '1605 kHz',
      foText: '2060 kHz',
    });
    expect(calculateIfConversion('fm', 70)).toMatchObject({
      fs: 88,
      fo: 98.7,
      fsText: '88,0 MHz',
      foText: '98,7 MHz',
    });
    expect(calculateIfConversion('fm', 120)).toMatchObject({
      fs: 108,
      fo: 118.7,
      fsText: '108,0 MHz',
      foText: '118,7 MHz',
    });
  });

  it('falls back safely on non-finite inputs and formats values cleanly', () => {
    expect(calculateIfConversion('am', Number.NaN)).toMatchObject({
      fs: 1000,
      fo: 1455,
    });
    expect(calculateIfConversion('fm', Number.POSITIVE_INFINITY)).toMatchObject({
      fs: 100,
      fo: 110.7,
    });
    expect(formatBandValue(455, 'am')).toBe('455 kHz');
    expect(formatBandValue(10.7, 'fm')).toBe('10,7 MHz');
  });
});
