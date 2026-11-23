import { limiterPaths, limiterVerdict, sampleLimiter } from './limiterSignal';

describe.each(['fm', 'am'] as const)('Limiter %s', (mode) => {
  it.each([25, 62, 95])('clips symmetrically at %s percent and preserves zero crossings', (threshold) => {
    let clipped = 0;
    for (let i = 0; i <= 240; i++) {
      const sample = sampleLimiter(i / 240, 0.3, mode, true, threshold);
      expect(Math.abs(sample.output)).toBeLessThanOrEqual(threshold / 100);
      expect(Math.sign(sample.output)).toBe(Math.sign(sample.input));
      if (Math.abs(sample.input) > threshold / 100) clipped++;
      else expect(sample.output).toBe(sample.input);
    }
    expect(clipped).toBeGreaterThan(0);
  });

  it('passes the input unchanged when disabled', () => {
    for (let i = 0; i <= 240; i++) {
      const sample = sampleLimiter(i / 240, 0.3, mode, false, 25);
      expect(sample.output).toBe(sample.input);
    }
  });

  it('creates finite paths and only shows the AM reference envelope for AM', () => {
    const paths = limiterPaths(1, mode, true, 62);
    expect(paths.input).toMatch(/^M0\.0 /);
    expect(paths.output).toContain('L340.0 ');
    expect(JSON.stringify(paths)).not.toMatch(/NaN|Infinity/);
    expect(paths.envelope.length > 0).toBe(mode === 'am');
  });
});

it('explains the threshold-dependent effect on the AM envelope', () => {
  expect(limiterVerdict('am', true, 62)).toContain('terdistorsi');
  expect(limiterVerdict('am', true, 95)).toContain('di atas puncak');
  expect(limiterVerdict('am', false, 62)).toContain('tetap utuh');
  expect(limiterVerdict('fm', true, 62)).toContain('62%');
  expect(limiterVerdict('fm', false, 62)).toContain('nonaktif');
});
