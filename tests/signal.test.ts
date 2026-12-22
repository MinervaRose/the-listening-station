import { describe, expect, it } from 'vitest';
import {
  amplitudeForSnrDb, createObservation, DURATIONS_SECONDS, frequencyForTrial,
  SAMPLE_RATE_HZ, validateSettings, type SignalSettings,
} from '../src/signal';

const base: SignalSettings = {
  namespace: 'lab', masterSeed: 220226, condition: 'reference', trialIndex: 0,
  noiseSigma: 1, amplitude: 0, frequencyHz: 128,
};

describe('versioned signal engine', () => {
  it('replays the frozen first noise samples', () => {
    const expected = [
      0.27438197173886125, 0.35100994601500607, 0.7779676367536497,
      1.2633625743466737, 1.2037838458043923, 0.27507245763138877,
      -0.2820606540548173, 0.9430476088559016,
    ];
    const first = createObservation(base).observation.prefix(1);
    expect(Array.from(first.slice(0, 8))).toEqual(expected);
    expect(createObservation(base).observation.prefix(8)).toEqual(createObservation(base).observation.prefix(8));
    expect(createObservation({ ...base, masterSeed: 220227 }).observation.prefix(1)).not.toEqual(first);
  });

  it('preserves copied prefixes of one uninterrupted record', () => {
    const record = createObservation({ ...base, amplitude: 0.2 });
    const full = record.observation.prefix(8);
    for (const seconds of DURATIONS_SECONDS) {
      const prefix = record.observation.prefix(seconds);
      expect(prefix.length).toBe(seconds * SAMPLE_RATE_HZ);
      expect(prefix).toEqual(full.slice(0, prefix.length));
      prefix[0] = 999;
      expect(record.observation.prefix(seconds)[0]).toBe(full[0]);
    }
    expect(() => record.observation.prefix(3 as 1)).toThrow(RangeError);
    expect(Object.isFrozen(record.observation)).toBe(true);
    expect(Object.isFrozen(record.truth)).toBe(true);
  });

  it('keeps lab noise independent of editable tone settings', () => {
    const noise = createObservation(base).observation.prefix(8);
    for (const frequencyHz of [128, 256]) {
      const amplitude = 0.7;
      const phaseRad = 0;
      const samples = createObservation({ ...base, amplitude, frequencyHz, phaseRad }).observation.prefix(8);
      for (let n = 0; n < samples.length; n++) {
        const tone = amplitude * Math.sin(2 * Math.PI * frequencyHz * n / SAMPLE_RATE_HZ + phaseRad);
        expect(samples[n]).toBe(noise[n] + tone);
      }
    }
    const randomPhase = createObservation(base).truth.phaseRad;
    expect(createObservation({ ...base, amplitude: 1, frequencyHz: 256 }).truth.phaseRad).toBe(randomPhase);
    const frequency = frequencyForTrial(base);
    expect(frequency).toBeGreaterThanOrEqual(64);
    expect(frequency).toBeLessThanOrEqual(448);
    const edited = { ...base, amplitude: 2, frequencyHz: 448 };
    expect(frequencyForTrial(edited)).toBe(frequency);
  });

  it('checks silence, sine power, and SNR conversion', () => {
    const silent = createObservation({ ...base, noiseSigma: 0 }).observation.prefix(1);
    expect(silent.every((value) => value === 0)).toBe(true);
    const sine = createObservation({ ...base, noiseSigma: 0, amplitude: 1, phaseRad: 0 }).observation.prefix(1);
    const meanSquare = sine.reduce((sum, value) => sum + value * value, 0) / sine.length;
    expect(meanSquare).toBeCloseTo(0.5, 12);
    expect(amplitudeForSnrDb(0, 1)).toBeCloseTo(Math.SQRT2, 14);
    expect(amplitudeForSnrDb(-20, 2)).toBeCloseTo(2 * Math.sqrt(0.02), 14);
  });

  it('checks fixed-seed Gaussian noise statistics', () => {
    const samples = createObservation(base).observation.prefix(8);
    const mean = samples.reduce((sum, value) => sum + value, 0) / samples.length;
    const meanSquare = samples.reduce((sum, value) => sum + value * value, 0) / samples.length;
    expect(Math.abs(mean)).toBeLessThan(0.04);
    expect(Math.abs(meanSquare - 1)).toBeLessThan(0.06);
  });

  it('rejects invalid settings', () => {
    const changes: Partial<SignalSettings>[] = [
      { namespace: 'other' as 'lab' }, { masterSeed: -1 }, { masterSeed: 0.5 },
      { condition: '' }, { trialIndex: -1 }, { noiseSigma: -1 },
      { noiseSigma: Number.NaN }, { amplitude: -1 }, { amplitude: Infinity },
      { frequencyHz: 63 }, { frequencyHz: 449 }, { frequencyHz: 128.5 },
      { phaseRad: -0.1 }, { phaseRad: 2 * Math.PI },
    ];
    for (const change of changes) expect(() => validateSettings({ ...base, ...change })).toThrow(RangeError);
    expect(() => amplitudeForSnrDb(0, 0)).toThrow(RangeError);
    expect(() => amplitudeForSnrDb(Infinity, 1)).toThrow(RangeError);
  });
});
