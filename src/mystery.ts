import { amplitudeForSnrDb, frequencyForTrial, type SignalSettings } from './signal.ts';

export type MysteryKind = 'noise alone' | 'weak stationary tone' | 'simulated local transmitter';
export interface MysteryCase { seed: number; kind: MysteryKind; settings: SignalSettings; id: string }

// Paired tone seeds share every generated sample but have different origin labels.
export function mysteryCase(seed: number): MysteryCase {
  if (!Number.isSafeInteger(seed) || seed < 0 || seed > 0xffffffff) throw new RangeError('invalid mystery seed');
  const recordSeed = Math.floor(seed / 3);
  const kind: MysteryKind = ['noise alone', 'weak stationary tone', 'simulated local transmitter'][seed % 3] as MysteryKind;
  const identity = { namespace: 'challenge' as const, masterSeed: recordSeed,
    condition: kind === 'noise alone' ? 'mystery-noise' : 'mystery-tone', trialIndex: 0 };
  const settings: SignalSettings = { ...identity, noiseSigma: 1,
    amplitude: kind === 'noise alone' ? 0 : amplitudeForSnrDb(-25, 1),
    frequencyHz: frequencyForTrial(identity) };
  let code = (seed ^ 0x9e3779b9) >>> 0;
  code = Math.imul(code ^ (code >>> 16), 0x7feb352d);
  code = Math.imul(code ^ (code >>> 15), 0x846ca68b);
  return { seed, kind, settings, id: 'CASE-' + ((code ^ (code >>> 16)) >>> 0).toString(36).toUpperCase().padStart(7, '0') };
}
