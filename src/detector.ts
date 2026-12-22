import { fft } from './fft.ts';

export const DETECTOR_VERSION = 'detector-v1';
export const SEARCH_MIN_HZ = 64;
export const SEARCH_MAX_HZ = 448;
export const FALSE_ALARM_ALPHA = 0.01;

export interface ReceiverSettings {
  sampleRateHz: number;
  noiseSigma: number;
  minHz: number;
  maxHz: number;
  alpha: number;
}

export interface Detection {
  readonly peakBin: number;
  readonly peakHz: number;
  readonly linearPower: number;
  readonly threshold: number;
  readonly trigger: boolean;
  readonly searchedBins: number;
}

export interface Spectrum {
  readonly firstBin: number;
  readonly lastBin: number;
  readonly binWidthHz: number;
  readonly linearPowers: Float64Array;
}

export const STUDY_RECEIVER: Readonly<ReceiverSettings> = Object.freeze({
  sampleRateHz: 1024, noiseSigma: 1, minHz: SEARCH_MIN_HZ,
  maxHz: SEARCH_MAX_HZ, alpha: FALSE_ALARM_ALPHA,
});

export function thresholdForBins(count: number, alpha: number): number {
  if (!Number.isSafeInteger(count) || count < 1 || !(alpha > 0 && alpha < 1))
    throw new RangeError('invalid bin count or false-alarm probability');
  return -Math.log(-Math.expm1(Math.log1p(-alpha) / count));
}

export function powerToDisplayDb(power: number, floorDb = -20): number {
  if (!Number.isFinite(power) || power < 0 || !Number.isFinite(floorDb))
    throw new RangeError('invalid display power or floor');
  return Math.max(floorDb, power === 0 ? -Infinity : 10 * Math.log10(power));
}

export function decidePeak(peakBin: number, linearPower: number, threshold: number,
  sampleRateHz: number, sampleCount: number, searchedBins: number): Detection {
  return Object.freeze({ peakBin, peakHz: peakBin * sampleRateHz / sampleCount,
    linearPower, threshold, trigger: linearPower > threshold, searchedBins });
}

export function cumulativeSpectrum(samples: Float64Array,
  receiver: ReceiverSettings = STUDY_RECEIVER): Spectrum {
  const n = samples.length;
  const { sampleRateHz, noiseSigma, minHz, maxHz, alpha } = receiver;
  if (n < 2 || (n & (n - 1)) !== 0 || !Number.isFinite(sampleRateHz) || sampleRateHz <= 0 ||
      !Number.isFinite(noiseSigma) || noiseSigma <= 0 || !Number.isFinite(minHz) ||
      !Number.isFinite(maxHz) || minHz < 0 || maxHz <= minHz || maxHz >= sampleRateHz / 2)
    throw new RangeError('invalid receiver or sample length');
  const first = Math.ceil(minHz * n / sampleRateHz);
  const last = Math.floor(maxHz * n / sampleRateHz);
  if (first < 1 || last < first || last >= n / 2) throw new RangeError('empty or invalid search band');
  const { real, imag } = fft(samples);
  const linearPowers = new Float64Array(last - first + 1);
  for (let bin = first; bin <= last; bin++) {
    linearPowers[bin - first] = (real[bin] ** 2 + imag[bin] ** 2) / (n * noiseSigma ** 2);
  }
  return { firstBin: first, lastBin: last, binWidthHz: sampleRateHz / n, linearPowers };
}

export function detect(samples: Float64Array, receiver: ReceiverSettings = STUDY_RECEIVER): Detection {
  const spectrum = cumulativeSpectrum(samples, receiver);
  let peakBin = spectrum.firstBin, maxPower = -Infinity;
  for (let i = 0; i < spectrum.linearPowers.length; i++) {
    const power = spectrum.linearPowers[i];
    if (power > maxPower) { maxPower = power; peakBin = spectrum.firstBin + i; }
  }
  return decidePeak(peakBin, maxPower,
    thresholdForBins(spectrum.linearPowers.length, receiver.alpha),
    receiver.sampleRateHz, samples.length, spectrum.linearPowers.length);
}

export type Score = 'recovery' | 'miss' | 'wrong-bin' | 'control-trigger' | 'control-clear';
export function scoreDetection(decision: Detection, injectedHz: number | null): Score {
  if (injectedHz === null) return decision.trigger ? 'control-trigger' : 'control-clear';
  if (!decision.trigger) return 'miss';
  return decision.peakHz === injectedHz ? 'recovery' : 'wrong-bin';
}
