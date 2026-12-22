export const ENGINE_VERSION = 'signal-v1' as const;
export const SAMPLE_RATE_HZ = 1024;
export const MAX_DURATION_SECONDS = 8;
export const DURATIONS_SECONDS = [1, 2, 4, 8] as const;
export type DurationSeconds = (typeof DURATIONS_SECONDS)[number];
export type Namespace = 'demo' | 'lab' | 'challenge' | 'preview' | 'study';

export interface SignalSettings {
  namespace: Namespace;
  masterSeed: number;
  condition: string;
  trialIndex: number;
  noiseSigma: number;
  amplitude: number;
  frequencyHz: number;
  phaseRad?: number;
}

export interface SignalTruth {
  readonly amplitude: number;
  readonly frequencyHz: number;
  readonly phaseRad: number;
}

export interface Observation {
  readonly sampleRateHz: number;
  readonly maxSamples: number;
  prefix(seconds: DurationSeconds): Float64Array;
}

const namespaces: readonly string[] = ['demo', 'lab', 'challenge', 'preview', 'study'];

function finite(name: string, value: number): void {
  if (!Number.isFinite(value)) throw new RangeError(`${name} must be finite`);
}

export function validateSettings(settings: SignalSettings): void {
  if (!namespaces.includes(settings.namespace)) throw new RangeError('unknown namespace');
  if (!Number.isSafeInteger(settings.masterSeed) || settings.masterSeed < 0)
    throw new RangeError('masterSeed must be a nonnegative safe integer');
  if (!settings.condition || settings.condition.length > 128)
    throw new RangeError('condition must contain 1 to 128 characters');
  if (!Number.isSafeInteger(settings.trialIndex) || settings.trialIndex < 0)
    throw new RangeError('trialIndex must be a nonnegative safe integer');
  finite('noiseSigma', settings.noiseSigma);
  if (settings.noiseSigma < 0) throw new RangeError('noiseSigma must be nonnegative');
  finite('amplitude', settings.amplitude);
  if (settings.amplitude < 0) throw new RangeError('amplitude must be nonnegative');
  if (!Number.isInteger(settings.frequencyHz) || settings.frequencyHz < 64 || settings.frequencyHz > 448)
    throw new RangeError('frequencyHz must be an integer from 64 to 448');
  if (settings.phaseRad !== undefined) {
    finite('phaseRad', settings.phaseRad);
    if (settings.phaseRad < 0 || settings.phaseRad >= 2 * Math.PI)
      throw new RangeError('phaseRad must be in [0, 2π)');
  }
}

export function amplitudeForSnrDb(snrDb: number, noiseSigma: number): number {
  finite('snrDb', snrDb);
  finite('noiseSigma', noiseSigma);
  if (noiseSigma <= 0) throw new RangeError('noiseSigma must be positive for SNR conversion');
  const amplitude = noiseSigma * Math.sqrt(2 * 10 ** (snrDb / 10));
  if (!Number.isFinite(amplitude)) throw new RangeError('SNR produces an unrepresentable amplitude');
  return amplitude;
}

// UTF-8 FNV-1a over the canonical JSON tuple, followed by Mulberry32.
// All arithmetic in the generator is unsigned 32-bit; the tuple includes a stream label.
function streamSeed(settings: SignalSettings, label: string): number {
  const tuple = JSON.stringify([
    ENGINE_VERSION, settings.namespace, settings.masterSeed,
    settings.condition, settings.trialIndex, label,
  ]);
  let hash = 0x811c9dc5;
  for (const byte of new TextEncoder().encode(tuple)) {
    hash = Math.imul(hash ^ byte, 0x01000193) >>> 0;
  }
  return hash;
}

function uniformStream(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 0x100000000;
  };
}

function normalStream(uniform: () => number): () => number {
  let spare: number | undefined;
  return () => {
    if (spare !== undefined) {
      const result = spare;
      spare = undefined;
      return result;
    }
    let u = uniform();
    while (u === 0) u = uniform();
    const radius = Math.sqrt(-2 * Math.log(u));
    const angle = 2 * Math.PI * uniform();
    spare = radius * Math.sin(angle);
    return radius * Math.cos(angle);
  };
}

export function frequencyForTrial(settings: Pick<SignalSettings, 'namespace' | 'masterSeed' | 'condition' | 'trialIndex'>): number {
  const seedSettings: SignalSettings = { ...settings, noiseSigma: 1, amplitude: 0, frequencyHz: 64 };
  validateSettings(seedSettings);
  return 64 + Math.floor(385 * uniformStream(streamSeed(seedSettings, 'frequency'))());
}

export function createObservation(settings: SignalSettings): {
  observation: Observation;
  truth: SignalTruth;
} {
  validateSettings(settings);
  const phaseRad = settings.phaseRad ?? 2 * Math.PI * uniformStream(streamSeed(settings, 'phase'))();
  const noise = normalStream(uniformStream(streamSeed(settings, 'noise')));
  const samples = new Float64Array(SAMPLE_RATE_HZ * MAX_DURATION_SECONDS);
  for (let n = 0; n < samples.length; n++) {
    samples[n] = settings.amplitude * Math.sin(2 * Math.PI * settings.frequencyHz * n / SAMPLE_RATE_HZ + phaseRad)
      + settings.noiseSigma * noise();
  }
  const observation: Observation = Object.freeze({
    sampleRateHz: SAMPLE_RATE_HZ,
    maxSamples: samples.length,
    prefix(seconds: DurationSeconds): Float64Array {
      if (!DURATIONS_SECONDS.includes(seconds)) throw new RangeError('duration must be 1, 2, 4 or 8 seconds');
      return samples.slice(0, seconds * SAMPLE_RATE_HZ);
    },
  });
  const truth = Object.freeze({ amplitude: settings.amplitude, frequencyHz: settings.frequencyHz, phaseRad });
  return { observation, truth };
}
