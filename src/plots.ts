import { cumulativeSpectrum, detect, powerToDisplayDb, type Detection, type Spectrum } from './detector.ts';
import { spectrogramFrames, HISTORY_MAX_DB, HISTORY_MIN_DB, type HistoryFrame } from './frames.ts';

export const PLOT_MIN_HZ = 64;
export const PLOT_MAX_HZ = 448;
export const HISTORY_SECONDS = 8;
export const HISTORY_HZ_PER_BIN = 4;
export const SPECTRUM_MIN_DB = -20;
export const SPECTRUM_MAX_DB = 22;
export const WAVEFORM_RANGE = 6;
export const historyY = (seconds: number, height: number) => seconds / HISTORY_SECONDS * height;
export const frequencyX = (hz: number, width: number) => (hz - PLOT_MIN_HZ) / (PLOT_MAX_HZ - PLOT_MIN_HZ) * width;
export const spectrumY = (db: number, height: number) => height * (1 - (Math.min(SPECTRUM_MAX_DB, Math.max(SPECTRUM_MIN_DB, db)) - SPECTRUM_MIN_DB) / (SPECTRUM_MAX_DB - SPECTRUM_MIN_DB));

export interface PlotData { frames: HistoryFrame[]; spectrum: Spectrum; decision: Detection }
export function measuredPlots(samples: Float64Array, noiseSigma: number, priorFrames: HistoryFrame[] = []): PlotData {
  const allFrames = spectrogramFrames(samples, 1024, noiseSigma);
  const frames = priorFrames.length && allFrames.slice(0, priorFrames.length).every((f, i) => f.startSample === priorFrames[i].startSample)
    ? [...priorFrames, ...allFrames.slice(priorFrames.length)] : allFrames;
  const receiver = { sampleRateHz: 1024, noiseSigma, minHz: 64, maxHz: 448, alpha: 0.01 };
  return { frames, spectrum: cumulativeSpectrum(samples, receiver), decision: detect(samples, receiver) };
}
function prepare(canvas: HTMLCanvasElement): [CanvasRenderingContext2D, number, number] {
  const rect = canvas.getBoundingClientRect();
  const width = Math.max(1, Math.round(rect.width || canvas.width));
  const height = Math.max(1, Math.round(rect.height || canvas.height));
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio);
  const context = canvas.getContext('2d')!;
  context.scale(ratio, ratio);
  return [context, width, height];
}
function rgb(a: number[], b: number[], t: number): string {
  return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',')})`;
}
export function historyColor(db: number): string {
  const t = (Math.min(HISTORY_MAX_DB, Math.max(HISTORY_MIN_DB, db)) - HISTORY_MIN_DB) / (HISTORY_MAX_DB - HISTORY_MIN_DB);
  const stops: [number, number[]][] = [
    [0, [11, 11, 32]],       // −20 dB: midnight
    [12 / 32, [33, 27, 64]], // −8 dB: deep violet
    [22 / 32, [76, 35, 126]],// +2 dB: saturated violet
    [26 / 32, [139, 48, 151]],// +6 dB: violet-rose
    [29 / 32, [241, 139, 181]],// +9 dB: luminous rose
    [1, [243, 214, 154]],    // +12 dB: champagne
  ];
  const upper = Math.max(1, stops.findIndex(([position]) => t <= position));
  const [start, a] = stops[upper - 1], [end, b] = stops[upper];
  return rgb(a, b, (t - start) / (end - start));
}
export function drawHistory(canvas: HTMLCanvasElement, frames: HistoryFrame[], acquiredSamples: number, truthHz: number | null): void {
  const [ctx, w, h] = prepare(canvas);
  ctx.fillStyle = '#0b0b20'; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#312652'; ctx.lineWidth = 1;
  for (const hz of [64, 192, 320, 448]) { const x = frequencyX(hz, w); ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
  for (let s = 0; s <= 8; s++) { const y = historyY(s, h); ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
  const cellH = historyY(0.0625, h);
  for (let index = 0; index < frames.length; index++) {
    const frame = frames[index];
    if (frame.startSample + 256 > acquiredSamples) break;
    const y = index === 0 ? 0 : historyY(frame.centerSeconds, h) - cellH / 2;
    const bottom = index === frames.length - 1 ? historyY((frame.startSample + 256) / 1024, h) : historyY(frame.centerSeconds, h) + cellH / 2;
    for (let bin = 16; bin <= 112; bin++) {
      const db = powerToDisplayDb(frame.linearPowers[bin], HISTORY_MIN_DB);
      ctx.fillStyle = historyColor(db);
      const left = frequencyX(bin * HISTORY_HZ_PER_BIN - 2, w);
      const right = frequencyX(bin * HISTORY_HZ_PER_BIN + 2, w);
      ctx.fillRect(Math.max(0, left), y, Math.min(w, right) - Math.max(0, left), Math.max(1, bottom - y + .5));
    }
  }
  const edge = historyY(acquiredSamples / 1024, h);
  ctx.strokeStyle = '#b8a4ff'; ctx.beginPath(); ctx.moveTo(0, edge); ctx.lineTo(w, edge); ctx.stroke();
  if (truthHz !== null) { ctx.strokeStyle = '#f18bb5'; ctx.setLineDash([5, 4]); ctx.beginPath(); const x = frequencyX(truthHz, w); ctx.moveTo(x, 0); ctx.lineTo(x, edge); ctx.stroke(); ctx.setLineDash([]); }
}
export function drawSpectrum(canvas: HTMLCanvasElement, spectrum: Spectrum, decision: Detection | null, truthHz: number | null): void {
  const [ctx, w, h] = prepare(canvas);
  ctx.fillStyle = '#0b0b20'; ctx.fillRect(0, 0, w, h);
  const thresholdY = spectrumY(powerToDisplayDb(decision?.threshold ?? 0), h);
  if (decision) { ctx.strokeStyle = '#f3d69a'; ctx.setLineDash([6, 4]); ctx.beginPath(); ctx.moveTo(0, thresholdY); ctx.lineTo(w, thresholdY); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = '#f3d69a'; ctx.font = '10px ui-monospace, monospace'; ctx.fillText('Threshold', 4, Math.max(11, thresholdY - 3)); }
  ctx.strokeStyle = '#b8a4ff'; ctx.lineWidth = 1;
  const columns = Math.max(1, Math.floor(w));
  ctx.beginPath();
  for (let col = 0; col < columns; col++) {
    const first = Math.floor(col / columns * spectrum.linearPowers.length);
    const end = Math.max(first + 1, Math.ceil((col + 1) / columns * spectrum.linearPowers.length));
    let max = 0; for (let i = first; i < Math.min(end, spectrum.linearPowers.length); i++) max = Math.max(max, spectrum.linearPowers[i]);
    const y = spectrumY(powerToDisplayDb(max), h);
    if (col === 0) ctx.moveTo(col, y); else ctx.lineTo(col, y);
  }
  ctx.stroke();
  if (decision?.trigger) { const x = frequencyX(decision.peakHz, w); ctx.fillStyle = '#f3d69a'; ctx.beginPath(); ctx.moveTo(x, 2); ctx.lineTo(x - 5, 11); ctx.lineTo(x + 5, 11); ctx.fill(); }
  if (truthHz !== null) { const x = frequencyX(truthHz, w); ctx.strokeStyle = '#f18bb5'; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); ctx.setLineDash([]); }
}
export function drawWaveform(canvas: HTMLCanvasElement, samples: Float64Array): boolean {
  const [ctx, w, h] = prepare(canvas);
  ctx.fillStyle = '#0b0b20'; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#493969'; ctx.beginPath(); ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2); ctx.stroke();
  ctx.strokeStyle = '#b8a4ff'; let overflow = false;
  for (let col = 0; col < w; col++) {
    const start = Math.floor(col / w * samples.length);
    const end = Math.max(start + 1, Math.ceil((col + 1) / w * samples.length));
    let min = Infinity, max = -Infinity;
    for (let i = start; i < Math.min(end, samples.length); i++) { min = Math.min(min, samples[i]); max = Math.max(max, samples[i]); }
    if (min < -WAVEFORM_RANGE || max > WAVEFORM_RANGE) overflow = true;
    ctx.beginPath(); ctx.moveTo(col + .5, h * (1 - Math.min(WAVEFORM_RANGE, max) / WAVEFORM_RANGE) / 2); ctx.lineTo(col + .5, h * (1 - Math.max(-WAVEFORM_RANGE, min) / WAVEFORM_RANGE) / 2); ctx.stroke();
  }
  return overflow;
}
