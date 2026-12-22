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
// Keep chart geometry inside the left frame, including labels at the final tick.
const chart = { x: 104, width: 864, historyY: 274, historyHeight: 338, spectrumY: 752, spectrumHeight: 112 };
function chartTicks(ctx: CanvasRenderingContext2D, y: number, size: number): void {
  for (const hz of [64, 192, 320, 448]) {
    const x = chart.x + (hz - 64) / 384 * chart.width;
    ctx.fillStyle = muted; ctx.font = `${size}px Inter, system-ui, sans-serif`;
    ctx.textAlign = hz === 64 ? 'left' : hz === 448 ? 'right' : 'center';
    ctx.fillText(String(hz), x, y);
  }
  ctx.textAlign = 'left';
}
function replayLines(ctx: CanvasRenderingContext2D, code: string, maxWidth: number, maxLines: number): { lines: string[]; size: number } {
  for (let size = 16; size >= 10; size--) {
    ctx.font = `${size}px ui-monospace, monospace`;
    const lines: string[] = [];
    let remaining = code;
    while (remaining) {
      let end = remaining.length;
      while (end > 1 && ctx.measureText(remaining.slice(0, end)).width > maxWidth) end--;
      lines.push(remaining.slice(0, end)); remaining = remaining.slice(end);
    }
    if (lines.length <= maxLines) return { lines, size };
  }
  throw new Error('Replay code is too long for the observation card');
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
  ctx.save(); ctx.translate(94, 91); ctx.rotate(-Math.PI / 5); ctx.strokeStyle = gold; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(0, 0, 53, 24, 0, 0, 2 * Math.PI); ctx.stroke(); ctx.restore();
  ctx.strokeStyle = gold; ctx.lineWidth = 2; ctx.beginPath();
  for (const [i, y] of [0, 0, -10, 17, -25, 23, -12, 0, 0].entries()) {
    if (i === 0) ctx.moveTo(52, 94 + y); else ctx.lineTo(52 + i * 10, 94 + y);
  }
  ctx.stroke();
  label(ctx, 'The Listening Station', 178, 87, 43);
  label(ctx, 'MinervaRose Codex Labs  /  Mission 02', 180, 131, 20, muted);
  ctx.fillStyle = '#211b40'; ctx.strokeStyle = '#b8a4ff'; ctx.lineWidth = 2;
  ctx.fillRect(640, 45, 136, 48); ctx.strokeRect(640, 45, 136, 48); label(ctx, 'Synthetic', 655, 77, 20);
  ctx.strokeStyle = '#b8a4ff'; ctx.lineWidth = 2; ctx.strokeRect(44, 210, 978, 688); ctx.strokeRect(1040, 210, 516, 688);
  ctx.strokeStyle = '#4e3a79'; ctx.lineWidth = 1; ctx.strokeRect(52, 218, 962, 672); ctx.strokeRect(1048, 218, 500, 672);
  ctx.fillStyle = gold;
  for (const [x, y] of [[58, 224], [1000, 882], [1062, 224], [1534, 882]]) ctx.fillRect(x, y, 30, 2);
  label(ctx, 'Observation history', 68, 250, 28);
  const history = plotCanvas(chart.width, chart.historyHeight);
  drawHistory(history, state.data.frames, state.duration * 1024,
    state.revealed && state.settings.amplitude > 0 ? state.settings.frequencyHz : null);
  ctx.save(); ctx.beginPath(); ctx.rect(chart.x, chart.historyY, chart.width, chart.historyHeight); ctx.clip();
  ctx.drawImage(history, chart.x, chart.historyY, chart.width, chart.historyHeight); ctx.restore();
  ctx.strokeStyle = '#7358a1'; ctx.strokeRect(chart.x, chart.historyY, chart.width, chart.historyHeight);
  label(ctx, '0 s', 58, 286, 15, muted); label(ctx, '4 s', 58, 448, 15, muted); label(ctx, '8 s', 58, 610, 15, muted);
  chartTicks(ctx, 637, 16);
  label(ctx, 'Frequency (Hz)     ·     Power (dB), clipped below −20 / above +12', 100, 666, 17, muted);
  const gradient = ctx.createLinearGradient(chart.x, 0, chart.x + chart.width, 0);
  for (const [position, color] of [[0, '#0b0b20'], [.375, '#211b40'], [.6875, '#4c237e'], [.8125, '#8b3097'], [.90625, '#f18bb5'], [1, '#f3d69a']] as [number, string][]) gradient.addColorStop(position, color);
  ctx.fillStyle = gradient; ctx.fillRect(chart.x + 52, 676, chart.width - 104, 12); label(ctx, '−20', chart.x, 689, 15, muted); label(ctx, '+12 dB', chart.x + chart.width - 49, 689, 15, muted);
  label(ctx, 'Cumulative spectrum', 68, 735, 28);
  const spectrum = plotCanvas(chart.width, chart.spectrumHeight);
  drawSpectrum(spectrum, state.data.spectrum, state.decision,
    state.revealed && state.settings.amplitude > 0 ? state.settings.frequencyHz : null);
  ctx.save(); ctx.beginPath(); ctx.rect(chart.x, chart.spectrumY, chart.width, chart.spectrumHeight); ctx.clip();
  ctx.drawImage(spectrum, chart.x, chart.spectrumY, chart.width, chart.spectrumHeight); ctx.restore();
  ctx.strokeStyle = '#7358a1'; ctx.strokeRect(chart.x, chart.spectrumY, chart.width, chart.spectrumHeight);
  label(ctx, '+22', 60, 765, 14, muted); label(ctx, '0', 76, 813, 14, muted); label(ctx, '−20 dB', 48, 862, 14, muted);
  chartTicks(ctx, 887, 15);
  label(ctx, 'Frequency (Hz)', 476, 887, 14, muted);
  label(ctx, state.id, 1072, 262, 25, gold); line(ctx, 1072, 282, 450);
  const outcome = state.decision.trigger ? 'Candidate detected' : 'No candidate';
  ctx.fillStyle = state.decision.trigger ? '#f3d69a' : '#211b40';
  ctx.fillRect(1072, 300, 450, 118);
  ctx.strokeStyle = state.decision.trigger ? '#fff0ca' : '#b8a4ff'; ctx.lineWidth = 2; ctx.strokeRect(1072, 300, 450, 118);
  label(ctx, outcome, 1094, 339, 27, state.decision.trigger ? '#0b0b20' : ink);
  label(ctx, state.decision.peakHz.toFixed(3) + ' Hz', 1094, 394, 42, state.decision.trigger ? '#0b0b20' : gold);
  const items = [
    ['Duration', state.duration.toFixed(1) + ' s'],
    ['Peak power', powerToDisplayDb(state.decision.linearPower).toFixed(1) + ' dB'],
    ['Threshold', powerToDisplayDb(state.decision.threshold).toFixed(1) + ' dB'],
  ];
  for (const [i, [name, value]] of items.entries()) {
    const y = 466 + i * 61; label(ctx, name, 1072, y, 20, muted); label(ctx, value, 1270, y, 21); line(ctx, 1072, y + 15, 450);
  }
  if (state.revealed) {
    const caseType = state.mysteryKind ?? (state.settings.amplitude === 0 ? 'Noise alone' : 'Injected tone');
    label(ctx, 'Simulated case: ' + caseType, 1072, 680, 18, gold);
    if (state.settings.amplitude > 0) label(ctx, 'Injected: ' + state.settings.frequencyHz + ' Hz', 1072, 712, 19);
    label(ctx, 'Outcome: ' + scoreDetection(state.decision, state.settings.amplitude > 0 ? state.settings.frequencyHz : null), 1072, 744, 19);
    label(ctx, 'Case label describes this simulation.', 1072, 780, 17, muted);
    label(ctx, `A ${state.settings.amplitude.toFixed(4)}  ·  σ ${state.settings.noiseSigma.toFixed(2)}`, 1072, 818, 17, muted);
  } else label(ctx, state.mysteryKind ? 'Blind case · simulated type hidden' : 'Simulated type not revealed', 1072, 680, 19, muted);
  label(ctx, 'Physical origin unknown', 1072, 851, 18, muted);
  ctx.strokeStyle = '#8e73c4'; ctx.strokeRect(44, 906, 1512, 82);
  label(ctx, `Synthetic observation  ·  ${ENGINE_VERSION}+${DETECTOR_VERSION}`, 64, 929, 16, muted);
  label(ctx, 'MinervaRose Codex Labs', 1320, 929, 15, gold);
  const code = 'Replay: ' + state.replay;
  const wrapped = replayLines(ctx, code, 1472, 3);
  ctx.fillStyle = ink; ctx.font = `${wrapped.size}px ui-monospace, monospace`;
  wrapped.lines.forEach((text, i) => ctx.fillText(text, 64, 951 + 17 * i));
  return canvas;
}
