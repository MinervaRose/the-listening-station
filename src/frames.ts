import { fft } from './fft.ts';

export const FRAME_SAMPLES = 256;
export const FRAME_HOP_SAMPLES = 64;
export const HISTORY_MIN_DB = -20;
export const HISTORY_MAX_DB = 12;

const weights = Float64Array.from({ length: FRAME_SAMPLES }, (_, n) =>
  0.5 * (1 - Math.cos(2 * Math.PI * n / (FRAME_SAMPLES - 1))));
const weightSquareSum = weights.reduce((sum, weight) => sum + weight * weight, 0);

export interface HistoryFrame {
  readonly centerSeconds: number;
  readonly startSample: number;
  readonly linearPowers: Float64Array;
}

export function spectrogramFrames(samples: Float64Array, sampleRateHz = 1024,
  noiseSigma = 1): HistoryFrame[] {
  if (!(sampleRateHz > 0) || !(noiseSigma > 0)) throw new RangeError('invalid frame scale');
  const frames: HistoryFrame[] = [];
  for (let start = 0; start + FRAME_SAMPLES <= samples.length; start += FRAME_HOP_SAMPLES) {
    const windowed = new Float64Array(FRAME_SAMPLES);
    for (let i = 0; i < FRAME_SAMPLES; i++) windowed[i] = samples[start + i] * weights[i];
    const { real, imag } = fft(windowed);
    const powers = new Float64Array(FRAME_SAMPLES / 2 + 1);
    for (let k = 0; k < powers.length; k++)
      powers[k] = (real[k] ** 2 + imag[k] ** 2) / (noiseSigma ** 2 * weightSquareSum);
    frames.push({ startSample: start,
      centerSeconds: (start + (FRAME_SAMPLES - 1) / 2) / sampleRateHz,
      linearPowers: powers });
  }
  return frames;
}
