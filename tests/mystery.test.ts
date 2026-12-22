import { describe, expect, it } from 'vitest';
import { createObservation } from '../src/signal.ts';
import { mysteryCase } from '../src/mystery.ts';
import { experimentRecords, makeManifest, runExperiment } from '../src/experiment.ts';

describe('WO-005 blind cases and preview reuse', () => {
  it('creates three deterministic case types with paired tone measurements', () => {
    const [noise, tone, local] = [0, 1, 2].map(mysteryCase);
    expect([noise.kind, tone.kind, local.kind]).toEqual(['noise alone', 'weak stationary tone', 'simulated local transmitter']);
    expect(noise.settings.amplitude).toBe(0);
    expect(tone.settings.amplitude).toBe(local.settings.amplitude);
    expect(tone.settings.frequencyHz).toBe(local.settings.frequencyHz);
    expect(createObservation(tone.settings).observation.prefix(8)).toEqual(createObservation(local.settings).observation.prefix(8));
    expect(mysteryCase(1)).toEqual(tone);
    expect(new Set([noise.id, tone.id, local.id]).size).toBe(3);
    expect(() => mysteryCase(-1)).toThrow();
  });
  it('keeps the existing batch runner identical when stepped by record', () => {
    const manifest = makeManifest('preview', 'test', 'test');
    const grouped = [...experimentRecords(manifest)];
    expect(grouped).toHaveLength(200);
    expect(grouped.every(record => record.length === 4)).toBe(true);
    expect(grouped.flat()).toEqual(runExperiment(manifest));
  });
});
