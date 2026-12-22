import { DETECTOR_VERSION, powerToDisplayDb, scoreDetection, type Detection } from './detector.ts';
import { ENGINE_VERSION, type DurationSeconds, type SignalSettings } from './signal.ts';
import { drawHistory, drawSpectrum, type PlotData } from './plots.ts';

export interface CardState {
  id: string; duration: DurationSeconds; settings: SignalSettings; data: PlotData;
  decision: Detection; revealed: boolean; replay: string; mysteryKind?: string;
}
const ink = '#f5f3fc', muted = '#d4c7ee', gold = '#f3d69a';
function label(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size = 22, color = ink): void {
  ctx.fillStyle = color; ctx.font = `${size}px Inter, system-ui, sans-serif`; ctx.fillText(text, x, y);
}
function line(ctx: CanvasRenderingContext2D, x: number, y: number, width: number): void {
  ctx.fillStyle = '#7358a1'; ctx.fillRect(x, y, width, 1);
}
function plotCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
  canvas.style.width = width + 'px'; canvas.style.height = height + 'px'; return canvas;
}
export async function makeObservationCard(state: CardState): Promise<HTMLCanvasElement> {
  const canvas = plotCanvas(1600, 1000), ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#0b0b20'; ctx.fillRect(0, 0, 1600, 1000);
  const panorama = new Image(); panorama.src = new URL('../assets/observatory.png', import.meta.url).href; await panorama.decode();
  const scale = Math.max(1600 / panorama.width, 190 / panorama.height);
  ctx.drawImage(panorama, (1600 - panorama.width * scale) / 2, (190 - panorama.height * scale) / 2,
    panorama.width * scale, panorama.height * scale);
  const shade = ctx.createLinearGradient(0, 0, 900, 0);
  shade.addColorStop(0, 'rgba(11,11,32,.96)'); shade.addColorStop(1, 'rgba(11,11,32,.05)');
  ctx.fillStyle = shade; ctx.fillRect(0, 0, 1600, 190);
  label(ctx, 'The Listening Station', 64, 87, 43);
  label(ctx, 'MinervaRose Codex Labs  /  Mission 02', 66, 131, 20, muted);
  ctx.fillStyle = '#211b40'; ctx.strokeStyle = '#b8a4ff'; ctx.lineWidth = 2;
  ctx.fillRect(640, 45, 136, 48); ctx.strokeRect(640, 45, 136, 48); label(ctx, 'Synthetic', 655, 77, 20);
  ctx.strokeStyle = '#8e73c4'; ctx.strokeRect(44, 210, 978, 688); ctx.strokeRect(1040, 210, 516, 688);
  label(ctx, 'Observation history', 68, 250, 28);
  const history = plotCanvas(900, 338);
  drawHistory(history, state.data.frames, state.duration * 1024,
    state.revealed && state.settings.amplitude > 0 ? state.settings.frequencyHz : null);
  ctx.drawImage(history, 100, 274); ctx.strokeStyle = '#7358a1'; ctx.strokeRect(100, 274, 900, 338);
  label(ctx, '0 s', 58, 286, 15, muted); label(ctx, '4 s', 58, 448, 15, muted); label(ctx, '8 s', 58, 610, 15, muted);
  for (const [i, hz] of [64, 192, 320, 448].entries()) label(ctx, String(hz), 91 + i * 300, 637, 16, muted);
  label(ctx, 'Frequency (Hz)     ·     Power (dB), clipped below −20 / above +12', 100, 666, 17, muted);
  const gradient = ctx.createLinearGradient(100, 0, 1000, 0);
  for (const [position, color] of [[0, '#0b0b20'], [.375, '#211b40'], [.6875, '#4c237e'], [.8125, '#8b3097'], [.90625, '#f18bb5'], [1, '#f3d69a']] as [number, string][]) gradient.addColorStop(position, color);
  ctx.fillStyle = gradient; ctx.fillRect(152, 676, 800, 12); label(ctx, '−20', 100, 689, 15, muted); label(ctx, '+12 dB', 954, 689, 15, muted);
  label(ctx, 'Cumulative spectrum', 68, 735, 28);
  const spectrum = plotCanvas(900, 112);
  drawSpectrum(spectrum, state.data.spectrum, state.decision,
    state.revealed && state.settings.amplitude > 0 ? state.settings.frequencyHz : null);
  ctx.drawImage(spectrum, 100, 752); ctx.strokeStyle = '#7358a1'; ctx.strokeRect(100, 752, 900, 112);
  label(ctx, '+22', 60, 765, 14, muted); label(ctx, '0', 76, 813, 14, muted); label(ctx, '−20 dB', 48, 862, 14, muted);
  for (const [i, hz] of [64, 192, 320, 448].entries()) label(ctx, String(hz), 91 + i * 300, 887, 15, muted);
  label(ctx, 'Frequency (Hz)', 461, 888, 16, muted);
  label(ctx, state.id, 1072, 262, 25, gold); line(ctx, 1072, 282, 450);
  const outcome = state.decision.trigger ? 'Candidate detected' : 'No candidate';
  label(ctx, outcome, 1072, 333, 30, state.decision.trigger ? gold : ink);
  const items = [
    ['Duration', state.duration.toFixed(1) + ' s'],
    ['Peak frequency', state.decision.peakHz.toFixed(3) + ' Hz'],
    ['Peak power', powerToDisplayDb(state.decision.linearPower).toFixed(1) + ' dB'],
    ['Threshold', powerToDisplayDb(state.decision.threshold).toFixed(1) + ' dB'],
  ];
  for (const [i, [name, value]] of items.entries()) {
    const y = 394 + i * 65; label(ctx, name, 1072, y, 20, muted); label(ctx, value, 1270, y, 21); line(ctx, 1072, y + 15, 450);
  }
  if (state.revealed) {
    const origin = state.mysteryKind ?? (state.settings.amplitude === 0 ? 'Noise alone' : 'Injected tone');
    label(ctx, 'Revealed origin: ' + origin, 1072, 684, 20, gold);
    if (state.settings.amplitude > 0) label(ctx, 'Injected: ' + state.settings.frequencyHz + ' Hz', 1072, 719, 20);
    label(ctx, 'Outcome: ' + scoreDetection(state.decision, state.settings.amplitude > 0 ? state.settings.frequencyHz : null), 1072, 754, 20);
    label(ctx, 'A line does not establish its source.', 1072, 791, 17, muted);
    label(ctx, `A ${state.settings.amplitude.toFixed(4)}  ·  σ ${state.settings.noiseSigma.toFixed(2)}`, 1072, 827, 17, muted);
  } else if (state.mysteryKind) label(ctx, 'Blind case · origin undisclosed', 1072, 690, 20, muted);
  ctx.strokeStyle = '#8e73c4'; ctx.strokeRect(44, 906, 1512, 82);
  label(ctx, `Synthetic observation  ·  ${ENGINE_VERSION}+${DETECTOR_VERSION}`, 64, 929, 16, muted);
  label(ctx, 'MinervaRose Codex Labs', 1320, 929, 15, gold);
  ctx.fillStyle = ink; ctx.font = '12px ui-monospace, monospace';
  const code = 'Replay: ' + state.replay;
  for (let i = 0; i < code.length; i += 170) ctx.fillText(code.slice(i, i + 170), 64, 950 + 14 * Math.floor(i / 170));
  return canvas;
}
