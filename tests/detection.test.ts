import { describe, expect, it } from 'vitest';
import { fft } from '../src/fft.ts';
import { cumulativeSpectrum, decidePeak, detect, scoreDetection, STUDY_RECEIVER, thresholdForBins } from '../src/detector.ts';
import { spectrogramFrames } from '../src/frames.ts';
import { createObservation, DURATIONS_SECONDS, type SignalSettings } from '../src/signal.ts';

const sine = (n: number) => Float64Array.from({ length: n }, (_, i) => Math.sin(2 * Math.PI * 128 * i / 1024));

describe('blind detector and FFT', () => {
  it('matches direct unnormalised DFT sums for small arrays', () => {
    const values = Float64Array.of(0.5, -2, 1, 3, -1, 0.25, 4, -0.5);
    const result = fft(values);
    for (let k = 0; k < values.length; k++) {
      let real = 0, imag = 0;
      for (let n = 0; n < values.length; n++) {
        real += values[n] * Math.cos(-2 * Math.PI * k * n / values.length);
        imag += values[n] * Math.sin(-2 * Math.PI * k * n / values.length);
      }
      expect(Math.abs(result.real[k] - real)).toBeLessThan(1e-9);
      expect(Math.abs(result.imag[k] - imag)).toBeLessThan(1e-9);
    }
    expect(() => fft([1, 2, 3])).toThrow(RangeError);
  });

  it('finds the 128 Hz fixture at one and two seconds with expected power', () => {
    for (const seconds of [1, 2]) {
      const samples = sine(1024 * seconds);
      const { real, imag } = fft(samples);
      expect(Math.hypot(real[128 * seconds], imag[128 * seconds])).toBeCloseTo(512 * seconds, 9);
      const d = detect(samples);
      expect(d.peakBin).toBe(128 * seconds);
      expect(d.peakHz).toBe(128);
      expect(d.linearPower).toBeCloseTo(256 * seconds, 9);
      expect(d.searchedBins).toBe(384 * seconds + 1);
    }
  });

  it('inverts all four thresholds, with strict equality and lower-bin ties', () => {
    let previous = 0;
    for (const seconds of DURATIONS_SECONDS) {
      const count = 384 * seconds + 1;
      const q = thresholdForBins(count, 0.01);
      expect((1 - Math.exp(-q)) ** count).toBeCloseTo(0.99, 12);
      expect(q).toBeGreaterThan(previous);
      previous = q;
      expect(decidePeak(64, q, q, 1024, 1024, count).trigger).toBe(false);
      expect(decidePeak(64, q - 1e-4, q, 1024, 1024, count).trigger).toBe(false);
      expect(decidePeak(64, q + 1e-4, q, 1024, 1024, count).trigger).toBe(true);
    }
    const tied = Float64Array.from({ length: 1024 }, (_, n) =>
      Math.sin(2 * Math.PI * 128 * n / 1024) + Math.sin(2 * Math.PI * 256 * n / 1024));
    expect(detect(tied).peakHz).toBe(128);
    const outside = Float64Array.from({ length: 1024 }, (_, n) =>
      Math.sin(2 * Math.PI * 32 * n / 1024));
    expect(detect(outside).peakHz).toBeGreaterThanOrEqual(64);
    expect(detect(outside).peakHz).toBeLessThanOrEqual(448);
    const spectrum = cumulativeSpectrum(tied);
    expect([spectrum.firstBin, spectrum.lastBin, spectrum.linearPowers.length]).toEqual([64, 448, 385]);
    for (const edge of [64, 448]) {
      const tone = Float64Array.from({ length: 1024 }, (_, n) => Math.sin(2 * Math.PI * edge * n / 1024));
      expect(detect(tone).peakHz).toBe(edge);
    }
  });

  it('scores wrong bins separately and leaves analysis blind to hidden labels', () => {
    const settings: SignalSettings = { namespace: 'preview', masterSeed: 7,
      condition: 'test', trialIndex: 1, noiseSigma: 1, amplitude: 0.3, frequencyHz: 128 };
    const { observation } = createObservation(settings);
    const visible = observation.prefix(1);
    const decision = detect(visible, STUDY_RECEIVER);
    visible[0] = 900;
    expect(detect(observation.prefix(1))).toEqual(decision);
    expect(detect(observation.prefix(1))).toEqual(decision);
    const wrong = decidePeak(256, 20, 10, 1024, 1024, 385);
    expect(scoreDetection(wrong, 128)).toBe('wrong-bin');
    expect(scoreDetection(wrong, 256)).toBe('recovery');
    expect(scoreDetection(wrong, null)).toBe('control-trigger');
    expect(scoreDetection({ ...wrong, trigger: false }, 128)).toBe('miss');
  });

  it('normalises complete Hann frames and preserves measured frame values', () => {
    expect(spectrogramFrames(new Float64Array(255))).toHaveLength(0);
    const samples = new Float64Array(320).fill(1);
    const frames = spectrogramFrames(samples);
    expect(frames).toHaveLength(2);
    expect(frames[0].centerSeconds).toBe(127.5 / 1024);
    expect(frames[1].startSample).toBe(64);
    // Parseval: sum of all two-sided bin powers equals frame length for unit noise scale.
    const p = frames[0].linearPowers;
    const total = p[0] + p[128] + 2 * p.slice(1, 128).reduce((a, b) => a + b, 0);
    expect(total).toBeCloseTo(256, 9);
    const directDc = Array.from({ length: 256 }, (_, i) =>
      0.5 * (1 - Math.cos(2 * Math.PI * i / 255))).reduce((a, b) => a + b, 0);
    const weightPower = Array.from({ length: 256 }, (_, i) =>
      (0.5 * (1 - Math.cos(2 * Math.PI * i / 255))) ** 2).reduce((a, b) => a + b, 0);
    expect(p[0]).toBeCloseTo(directDc ** 2 / weightPower, 9);
  });
});
