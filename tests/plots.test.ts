import { describe, expect, it } from 'vitest';
import { createObservation, amplitudeForSnrDb, type SignalSettings } from '../src/signal.ts';
import { spectrogramFrames } from '../src/frames.ts';
import { detect, powerToDisplayDb } from '../src/detector.ts';
import { frequencyX, historyColor, historyY, measuredPlots, spectrumY } from '../src/plots.ts';

const base: SignalSettings = { namespace: 'demo', masterSeed: 220226, condition: 'station', trialIndex: 0, amplitude: amplitudeForSnrDb(-20, 1), noiseSigma: 1, frequencyHz: 320 };
describe('WO-004 measured plots', () => {
  it('aligns the fixed axes, scale and clipping', () => {
    expect(frequencyX(64, 384)).toBe(0);
    expect(frequencyX(320, 384)).toBe(256);
    expect(frequencyX(448, 384)).toBe(384);
    expect(historyY(4, 200)).toBe(100);
    expect(historyY(8, 200)).toBe(200);
    expect(spectrumY(-20, 100)).toBe(100);
    expect(spectrumY(22, 100)).toBe(0);
    expect(historyColor(-100)).toBe(historyColor(-20));
    expect(historyColor(100)).toBe(historyColor(12));
  });
  it('keeps acquired prefixes and completed frames unchanged through 8 seconds', () => {
    const observation = createObservation(base).observation;
    let previousSamples: Float64Array<ArrayBufferLike> = new Float64Array(), previousFrames = measuredPlots(observation.prefix(1), 1).frames.slice(0, 0);
    for (const seconds of [1, 2, 4, 8] as const) {
      const samples = observation.prefix(seconds);
      expect(samples.slice(0, previousSamples.length)).toEqual(previousSamples);
      const plots = measuredPlots(samples, 1, previousFrames);
      expect(plots.frames.slice(0, previousFrames.length)).toEqual(previousFrames);
      expect(plots.frames).toEqual(spectrogramFrames(samples));
      expect(plots.decision).toEqual(detect(samples));
      expect(plots.spectrum.linearPowers.length).toBe(384 * seconds + 1);
      expect(powerToDisplayDb(plots.decision.threshold)).toBeCloseTo(powerToDisplayDb(detect(samples).threshold));
      previousSamples = samples; previousFrames = plots.frames;
    }
  });
  it('uses the same threshold for quiet and injected records without truth input', () => {
    const signal = createObservation(base).observation.prefix(1);
    const quiet = createObservation({ ...base, amplitude: 0 }).observation.prefix(1);
    const a = measuredPlots(signal, 1), b = measuredPlots(quiet, 1);
    expect(a.decision.threshold).toBe(b.decision.threshold);
    expect(a.spectrum.linearPowers).not.toEqual(b.spectrum.linearPowers);
    expect(a.frames[0].linearPowers).not.toEqual(b.frames[0].linearPowers);
  });
  it('plots the numerical 128 Hz sine fixture at its measured power and coordinate', () => {
    const samples = Float64Array.from({ length: 1024 }, (_, n) => Math.sin(2 * Math.PI * 128 * n / 1024));
    const plotted = measuredPlots(samples, 1);
    expect(plotted.decision.peakHz).toBe(128);
    expect(plotted.decision.linearPower).toBeCloseTo(256, 9);
    expect(plotted.spectrum.linearPowers[128 - 64]).toBeCloseTo(256, 9);
    expect(frequencyX(plotted.decision.peakHz, 384)).toBe(64);
    expect(spectrumY(powerToDisplayDb(plotted.decision.threshold), 100)).toBeGreaterThan(0);
    expect(spectrumY(powerToDisplayDb(plotted.decision.threshold), 100)).toBeLessThan(100);
  });
});
