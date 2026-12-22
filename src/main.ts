import './style.css';
import { amplitudeForSnrDb, createObservation, ENGINE_VERSION, type DurationSeconds, type SignalSettings } from './signal.ts';
import { DETECTOR_VERSION, powerToDisplayDb, scoreDetection } from './detector.ts';
import { drawHistory, drawSpectrum, drawWaveform, measuredPlots, type PlotData } from './plots.ts';
import { spectrogramFrames } from './frames.ts';
import { mysteryCase, type MysteryCase } from './mystery.ts';
import { makeObservationCard } from './card.ts';
import { type Manifest, type TrialRow, type summarizeRows } from './experiment.ts';

const root = document.querySelector<HTMLDivElement>('#app')!;
const DEMO_SEED = 220226;
let settings: SignalSettings = { namespace: 'lab', masterSeed: DEMO_SEED, condition: 'station', trialIndex: 0, amplitude: 0.141, noiseSigma: 1, frequencyHz: 320 };
let revision = 1, duration: DurationSeconds = 1, acquired = 1024, target: DurationSeconds | null = null;
let paused = false, startedAt = 0, startedSamples = 0, animation = 0, truthVisible = false;
let observation = createObservation(settings).observation;
let data: PlotData = measuredPlots(observation.prefix(1), settings.noiseSigma);
let decision: PlotData['decision'] | null = null;
let mystery: MysteryCase | null = null, choice: 'Yes' | 'No' | 'Unsure' | 'Skipped' | null = null;
let preview: { rows: TrialRow[]; manifest: Manifest; summary: ReturnType<typeof summarizeRows>; csv: string } | null = null;
let previewWorker: Worker | null = null;
let savedLabSettings: SignalSettings | null = null;
let lastAnalysedTrigger = false;
const orbit = '<svg class="orbit" viewBox="0 0 96 76" aria-hidden="true"><ellipse cx="48" cy="38" rx="45" ry="19" transform="rotate(-35 48 38)" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="69" cy="18" r="3" fill="currentColor"/><path d="M22 45h9l4-9 5 17 6-29 5 32 6-26 5 18 4-5h8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const segments = Array.from({ length: 32 }, (_, i) => { const a = Math.PI + (i + .5) * Math.PI / 32; return '<line x1="' + (160 + 94 * Math.cos(a)) + '" y1="' + (132 + 94 * Math.sin(a)) + '" x2="' + (160 + 111 * Math.cos(a)) + '" y2="' + (132 + 111 * Math.sin(a)) + '"/>'; }).join('');
function plot(name: string, title: string, y: string, x: string): string {
  return '<section class="frame ' + name + '" aria-labelledby="' + name + '-title"><div class="section-heading"><h2 id="' + name + '-title">' + title + '</h2><span id="' + name + '-duration"></span></div><div class="plot ' + name + '-plot"><div class="axis-y">' + y + '</div><div class="chart-field"><canvas id="' + name + '-canvas" role="img" aria-label="' + title + '" aria-describedby="' + name + '-summary" tabindex="0"></canvas>' + (name === 'history' ? '<div class="acquisition-line" aria-hidden="true"></div>' : '') + '</div></div><div class="axis-x" id="' + name + '-axis">' + x + '</div><p class="chart-caption">' + (name === 'waveform' ? 'Time (s)' : 'Frequency (Hz)') + '</p>' + (name === 'history' ? '<div class="legend" aria-label="History power scale from −20 to +12 decibels"><span>−20</span><span class="legend-bar"></span><span>+12 dB</span></div><p class="chart-caption">Power (dB) · clipped below −20 / above +12</p>' : '') + (name === 'spectrum' ? '<p class="guide-label" id="truth-guide" hidden></p>' : '') + '<p class="plot-summary" id="' + name + '-summary"></p></section>';
}
root.innerHTML = '<header class="hero"><div class="hero-content"><div class="brand-symbol">' + orbit + '</div><div class="hero-copy"><p class="eyebrow">MinervaRose Codex Labs <span aria-hidden="true">/</span> Mission 02</p><div class="title-line"><h1>The Listening Station</h1><span class="badge">Synthetic</span></div><p class="subtitle">Can you find a signal? Listen for another second.</p></div></div></header><main class="console"><section class="instrument" aria-label="Observation instrument"><div class="plots">' +
  plot('history', 'Observation history', '<span>0 s</span><span>4 s</span><span>8 s</span>', '<span>64</span><span>192</span><span>320</span><span>448</span>') +
  plot('spectrum', 'Cumulative spectrum', '<span>+22</span><span>0</span><span>−20 dB</span>', '<span>64</span><span>192</span><span>320</span><span>448</span>') +
  plot('waveform', 'Waveform', '<span>+6</span><span>0</span><span>−6</span>', '<span>0</span><span>0.5</span><span>1 s</span>') +
  '</div><aside class="frame controls" aria-label="Observation controls"><p class="control-kicker">Observation <span id="observation-id"></span></p><div class="timer" role="img"><svg viewBox="0 0 320 144" aria-hidden="true">' + segments + '</svg><div class="timer-text"><strong id="timer-value"></strong><span>of 8 s</span></div></div><p class="record-status" id="record-status"></p><p class="result-status" id="result-status" aria-live="polite"></p><div class="action-group"><button class="primary" id="listen" type="button">Listen Longer <span aria-hidden="true">→</span></button><button class="secondary" id="analyse" type="button">Analyse Signal</button><div class="interval-actions"><button class="secondary" id="pause" type="button" hidden>Pause</button><button class="secondary" id="finish" type="button" hidden>Finish interval</button></div></div><details id="more-controls" open><summary>More controls</summary><div class="control-divider"></div><button id="new-observation" class="text-action" type="button">New Observation <span aria-hidden="true">↗</span></button><button id="demo" class="text-action" type="button">Curated demo <span class="soon">seed ' + DEMO_SEED + '</span></button><button id="random" class="text-action" type="button">Random observation <span aria-hidden="true">↗</span></button><button id="reveal" class="text-action" type="button">Reveal Ground Truth <span aria-hidden="true">↗</span></button><p id="truth" class="truth" hidden></p><button class="text-action" type="button" disabled>Mystery Observation <span class="soon">Later</span></button><button class="text-action" type="button" disabled>Export Observation <span class="soon">Later</span></button><details class="settings" id="settings"><summary>Lab settings <span aria-hidden="true">⌄</span></summary><form id="settings-form"><p class="drawer-note">Applying settings starts a fresh one-second observation with the same noise seed.</p><label for="amplitude">Signal amplitude <output id="amplitude-value"></output></label><input id="amplitude" name="amplitude" type="range" min="0" max="1" step="any"/><label for="sigma">Noise standard deviation <output id="sigma-value"></output></label><input id="sigma" name="sigma" type="range" min="0.1" max="2" step="0.01"/><label for="frequency">Frequency <output id="frequency-value"></output></label><input id="frequency" name="frequency" type="range" min="64" max="448" step="1"/><div class="presets"><span>SNR presets</span>' + [-30, -25, -20, -15, -10].map(v => '<button type="button" data-snr="' + v + '">' + v + ' dB</button>').join('') + '</div><p id="range-note" class="drawer-note"></p><p class="snr">Derived SNR <strong id="snr-value"></strong></p><div class="drawer-actions"><button type="submit" class="apply">Apply settings</button><button type="button" id="cancel-settings" class="cancel">Cancel</button></div></form></details><div class="replay"><label for="replay-code">Replay code</label><textarea id="replay-code" rows="2" spellcheck="false"></textarea><button id="replay" type="button" class="secondary">Replay</button><p id="replay-error" role="alert"></p></div><p class="configuration" id="configuration-id"></p></details></aside></section></main>';

const later = Array.from(root.querySelectorAll<HTMLButtonElement>('button[disabled]'));
later[0].outerHTML = '<button id="mystery" class="text-action" type="button">Mystery Observation <span aria-hidden="true">↗</span></button>';
later[1].outerHTML = '<button id="export" class="text-action" type="button">Export Observation <span aria-hidden="true">↗</span></button><p id="export-error" role="alert"></p>';
root.querySelector('#reveal')!.insertAdjacentHTML('beforebegin', '<div id="challenge" class="challenge" hidden><p>Would you recommend a follow-up?</p><div class="choices"><button type="button" data-choice="Yes">Yes</button><button type="button" data-choice="No">No</button><button type="button" data-choice="Unsure">Unsure</button></div><button id="skip-choice" type="button" class="secondary">Skip and reveal</button><p id="choice-note" aria-live="polite"></p></div>');
root.querySelector('.action-group')!.insertAdjacentElement('afterend', root.querySelector('#challenge')!);
root.querySelector('#mystery')!.insertAdjacentHTML('afterend', '<button id="restart-mystery" class="text-action" type="button" hidden>Restart this mystery <span aria-hidden="true">↗</span></button>');
root.querySelector('main')!.insertAdjacentHTML('beforeend', '<section class="repeated frame" aria-labelledby="repeated-title"><h2 id="repeated-title">Try repeated observations</h2><p>Quick preview: 20 records per SNR and 100 noise-only controls. Recovery means the correct injected frequency won; a control trigger is a false alarm at that duration.</p><button id="run-preview" class="secondary" type="button">Run quick preview</button><button id="cancel-preview" class="secondary" type="button" hidden>Cancel run</button><p id="preview-status" role="status">No preview run yet.</p><div id="preview-results"></div><div id="preview-downloads" hidden><button id="download-csv" class="secondary" type="button">Download CSV</button><button id="download-manifest" class="secondary" type="button">Download manifest</button></div></section>');

const $ = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const form = $<HTMLFormElement>('#settings-form'), drawer = $<HTMLDetailsElement>('#settings');
const narrowScreen = matchMedia('(max-width: 850px)');
$<HTMLDetailsElement>('#more-controls').open = !narrowScreen.matches;
narrowScreen.addEventListener('change', event => { $<HTMLDetailsElement>('#more-controls').open = !event.matches; });
const amplitude = $<HTMLInputElement>('#amplitude'), sigma = $<HTMLInputElement>('#sigma'), frequency = $<HTMLInputElement>('#frequency');
function replayCode(): string { return btoa(JSON.stringify(mystery
  ? { version: ENGINE_VERSION, detector: DETECTOR_VERSION, mode: 'blind', seed: mystery.seed, duration }
  : { version: ENGINE_VERSION, detector: DETECTOR_VERSION, settings, duration, revision })); }
function refreshSettings(): void {
  const a = Number(amplitude.value), s = Number(sigma.value);
  $('#amplitude-value').textContent = a.toFixed(3); $('#sigma-value').textContent = s.toFixed(2); $('#frequency-value').textContent = frequency.value + ' Hz';
  $('#snr-value').textContent = a === 0 ? 'Signal off' : (10 * Math.log10(a * a / (2 * s * s))).toFixed(1) + ' dB';
  $('#range-note').textContent = a / s > 1 ? 'High signal strength is outside the study SNR range.' : '';
}
function restoreSettings(): void { amplitude.value = String(settings.amplitude); sigma.value = String(settings.noiseSigma); frequency.value = String(settings.frequencyHz); refreshSettings(); }
function render(): void {
  const visible = observation.prefix(target ?? duration).slice(0, acquired);
  if (target) {
    const completeFrames = spectrogramFrames(visible, 1024, settings.noiseSigma);
    if (completeFrames.length > data.frames.length)
      data.frames.push(...completeFrames.slice(data.frames.length));
  }
  drawHistory($<HTMLCanvasElement>('#history-canvas'), data.frames, acquired, truthVisible && settings.amplitude > 0 ? settings.frequencyHz : null);
  drawSpectrum($<HTMLCanvasElement>('#spectrum-canvas'), data.spectrum, data.decision, truthVisible && settings.amplitude > 0 ? settings.frequencyHz : null);
  const overflow = drawWaveform($<HTMLCanvasElement>('#waveform-canvas'), visible);
  const seconds = acquired / 1024, lit = Math.min(32, Math.floor(acquired / 256));
  const scan = $<HTMLElement>('.acquisition-line');
  scan.style.top = (acquired / 8192 * 100) + '%';
  scan.classList.toggle('active', !!target && !paused);
  $<HTMLElement>('.timer').classList.toggle('acquiring', !!target && !paused);
  $('#observation-id').textContent = mystery?.id ?? settings.namespace.toUpperCase() + '-' + String(settings.masterSeed).padStart(6, '0') + '-' + String(revision).padStart(2, '0');
  $('#timer-value').innerHTML = seconds.toFixed(1) + ' <span>s</span>';
  $<HTMLElement>('.timer').setAttribute('aria-label', seconds.toFixed(1) + ' of 8 seconds collected. ' + lit + ' of 32 segments illuminated.');
  document.querySelectorAll<SVGLineElement>('.timer line').forEach((line, i) => line.setAttribute('class', i < lit ? 'lit' : 'unlit'));
  $('#record-status').textContent = seconds.toFixed(1) + ' s collected · ' + acquired.toLocaleString('en-US') + ' samples' + (target ? paused ? ' · paused' : ' · acquiring' : duration === 8 ? ' · Full recording collected' : '') + (truthVisible ? ' · Truth visible' : '');
  $('#result-status').innerHTML = decision ? '<strong>' + (decision.trigger ? 'Candidate detected' : 'No candidate') + '</strong><span class="result-frequency">' + decision.peakHz.toFixed(3) + ' <small>Hz</small></span><span class="result-detail">Measured peak ' + powerToDisplayDb(decision.linearPower).toFixed(1) + ' dB · threshold ' + powerToDisplayDb(decision.threshold).toFixed(1) + ' dB' + (target ? ' · result at ' + duration + ' s' : '') + '</span><span class="result-origin">Physical origin unknown</span>' : target ? 'Collecting ' + target + ' s interval · analyse after completion' : 'Awaiting analysis';
  $('#result-status').classList.toggle('candidate', !!decision?.trigger);
  $('#result-status').classList.toggle('measured', !!decision);
  $<HTMLButtonElement>('#listen').disabled = !!target || duration === 8;
  $('#listen').innerHTML = duration === 8 ? 'Full recording collected' : 'Listen Longer <span aria-hidden="true">→</span>';
  $<HTMLButtonElement>('#analyse').disabled = !!target; $<HTMLButtonElement>('#reveal').disabled = !!target || truthVisible || (!!mystery && !choice);
  $('#analyse').classList.toggle('primary', !target && !decision);
  $('#analyse').classList.toggle('secondary', !!target || !!decision);
  $('#listen').classList.toggle('primary', !target && !!decision && duration !== 8);
  $('#listen').classList.toggle('secondary', !!target || !decision || duration === 8);
  for (const id of ['new-observation', 'demo', 'random', 'replay', 'mystery']) $<HTMLButtonElement>('#' + id).disabled = !!target;
  $<HTMLButtonElement>('#export').disabled = !!target || !decision;
  $<HTMLButtonElement>('#restart-mystery').hidden = !mystery;
  $<HTMLButtonElement>('#restart-mystery').disabled = !!target;
  for (const id of ['demo', 'random', 'settings']) $<HTMLElement>('#' + id).hidden = !!mystery && !truthVisible;
  $('#challenge').hidden = !mystery || truthVisible;
  $('#choice-note').textContent = choice && choice !== 'Skipped' && !truthVisible ? 'Choice recorded: ' + choice + '. Reveal when ready.' : '';
  for (const button of Array.from(document.querySelectorAll<HTMLButtonElement>('[data-choice]'))) button.disabled = !!choice || !!target;
  $<HTMLButtonElement>('#skip-choice').disabled = !!choice || !!target;
  drawer.style.pointerEvents = target ? 'none' : '';
  form.querySelectorAll<HTMLInputElement | HTMLButtonElement>('input,button').forEach(control => { control.disabled = !!target; });
  $<HTMLButtonElement>('#pause').hidden = !target; $<HTMLButtonElement>('#finish').hidden = !target;
  $('#pause').textContent = paused ? 'Resume' : 'Pause';
  $('#history-duration').textContent = seconds.toFixed(1) + ' / 8 s';
  $('#spectrum-duration').textContent = '0–' + duration + ' s · ' + data.spectrum.binWidthHz.toFixed(3) + ' Hz bins';
  $('#truth-guide').textContent = truthVisible && settings.amplitude > 0 ? 'Rose dashed guide: injected ' + settings.frequencyHz + ' Hz · gold caret: original candidate' : '';
  $('#truth-guide').hidden = !truthVisible || settings.amplitude === 0;
  $('#waveform-duration').textContent = '0–' + seconds.toFixed(1) + ' s';
  $('#waveform-axis').innerHTML = '<span>0</span><span>' + (seconds / 2).toFixed(1) + '</span><span>' + seconds.toFixed(1) + ' s</span>';
  $('#history-summary').textContent = data.frames.filter(f => f.startSample + 256 <= acquired).length + ' complete measured frames; ' + seconds.toFixed(1) + ' of 8 seconds observed.' + (truthVisible && settings.amplitude > 0 ? ' Rose guide: injected ' + settings.frequencyHz + ' Hz.' : '');
  $('#spectrum-summary').textContent = 'Measured ' + data.spectrum.linearPowers.length + ' bins from 64 to 448 Hz. Peak ' + data.decision.peakHz.toFixed(3) + ' Hz at ' + powerToDisplayDb(data.decision.linearPower).toFixed(1) + ' dB; 1% single-search threshold ' + powerToDisplayDb(data.decision.threshold).toFixed(1) + ' dB.' + (truthVisible && settings.amplitude > 0 ? ' Rose guide: ' + settings.frequencyHz + ' Hz.' : '');
  $('#waveform-summary').textContent = 'Measured amplitude, fixed ±6 scale' + (overflow ? '; samples outside scale are clipped' : '') + '.';
  $('#configuration-id').textContent = ENGINE_VERSION + '+' + DETECTOR_VERSION + (mystery && !truthVisible ? ' · blind case' : ' · configuration ' + revision);
  if (!target && document.activeElement !== $('#replay-code')) $<HTMLTextAreaElement>('#replay-code').value = replayCode();
}
function stopAnimation(): void { cancelAnimationFrame(animation); animation = 0; }
function reset(newSettings: SignalSettings, newRevision: number, newDuration: DurationSeconds = 1): void {
  stopAnimation(); target = null; paused = false; settings = newSettings; revision = newRevision;
  $('#result-status').classList.remove('candidate-pulse');
  if (newSettings.namespace !== 'challenge') savedLabSettings = null;
  mystery = null; choice = null;
  observation = createObservation(settings).observation; duration = newDuration; acquired = duration * 1024;
  data = measuredPlots(observation.prefix(duration), settings.noiseSigma); decision = null; lastAnalysedTrigger = false; truthVisible = false;
  $('#truth').hidden = true; $('#truth').textContent = ''; $('#replay-error').textContent = ''; $('#export-error').textContent = '';
  restoreSettings(); render();
}
function complete(): void {
  if (!target) return;
  $('#result-status').classList.remove('candidate-pulse');
  stopAnimation(); acquired = target * 1024; duration = target; target = null; paused = false;
  data = measuredPlots(observation.prefix(duration), settings.noiseSigma, data.frames); decision = null; render();
}
function tick(now: number): void {
  if (!target || paused) return;
  acquired = Math.min(target * 1024, startedSamples + Math.floor((now - startedAt) * 1024 / 1000));
  if (acquired >= target * 1024) { complete(); return; }
  render(); animation = requestAnimationFrame(tick);
}
function start(): void {
  if (target || duration === 8) return;
  $('#result-status').classList.remove('candidate-pulse');
  target = ({ 1: 2, 2: 4, 4: 8, 8: 8 })[duration] as DurationSeconds; paused = false;
  drawer.open = false;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { complete(); return; }
  startedSamples = acquired; startedAt = performance.now(); render(); animation = requestAnimationFrame(tick);
}
$('#listen').addEventListener('click', start);
$('#pause').addEventListener('click', () => { if (!target) return; if (paused) { paused = false; startedSamples = acquired; startedAt = performance.now(); animation = requestAnimationFrame(tick); } else { paused = true; stopAnimation(); } render(); });
$('#finish').addEventListener('click', complete);
$('#analyse').addEventListener('click', () => {
  if (target) return;
  decision = data.decision; render();
  if (decision.trigger && !lastAnalysedTrigger && !matchMedia('(prefers-reduced-motion: reduce)').matches)
    $('#result-status').classList.add('candidate-pulse');
  lastAnalysedTrigger = decision.trigger;
});
$<HTMLElement>('#result-status').addEventListener('animationend', () => $('#result-status').classList.remove('candidate-pulse'));
$('#reveal').addEventListener('click', () => {
  if (target || truthVisible) return;
  if (mystery && !choice) return;
  truthVisible = true;
  const truth = mystery ? 'Revealed origin: ' + mystery.kind + '. ' + (settings.amplitude === 0 ? 'No tone was injected.' : 'A ' + settings.frequencyHz + ' Hz tone was injected.') : settings.amplitude === 0 ? 'No tone was injected.' : 'A ' + settings.frequencyHz + ' Hz tone was injected.';
  const comparison = decision ? ' Original ' + duration + ' s decision: ' + (decision.trigger ? 'candidate at ' + decision.peakHz.toFixed(3) + ' Hz' : 'no candidate') + '; ' + scoreDetection(decision, settings.amplitude === 0 ? null : settings.frequencyHz) + '.' : ' No analysis decision was made before reveal.';
  const reflection = mystery ? ' Follow-up choice: ' + (choice === 'Skipped' ? 'skipped' : choice) + '. A candidate supports another observation; a quiet result does not rule out a weak tone. The measured line cannot distinguish a distant tone from a local transmitter.' : '';
  $('#truth').textContent = truth + comparison + reflection + ' A line does not establish its source.'; $('#truth').hidden = false; render();
});
function beginMystery(seed: number, nextDuration: DurationSeconds = 1): void {
  if (!mystery) savedLabSettings = settings;
  const next = mysteryCase(seed);
  reset(next.settings, revision + 1, nextDuration);
  mystery = next; choice = null; drawer.open = false; render();
}
$('#mystery').addEventListener('click', () => beginMystery(crypto.getRandomValues(new Uint32Array(1))[0]));
$('#restart-mystery').addEventListener('click', () => { if (mystery) beginMystery(mystery.seed); });
document.querySelectorAll<HTMLButtonElement>('[data-choice]').forEach(button => button.addEventListener('click', () => {
  if (!mystery || choice || target) return;
  choice = button.dataset.choice as 'Yes' | 'No' | 'Unsure'; render();
}));
$('#skip-choice').addEventListener('click', () => { if (!mystery || target || choice) return; choice = 'Skipped'; render(); $<HTMLButtonElement>('#reveal').click(); });
$('#new-observation').addEventListener('click', () => {
  const basis = savedLabSettings ?? settings;
  reset({ ...basis, namespace: 'lab', masterSeed: basis.masterSeed + 1 }, revision + 1);
  savedLabSettings = null;
});
$('#random').addEventListener('click', () => reset({ ...settings, namespace: 'lab', masterSeed: Math.floor(Math.random() * 0x100000000) }, revision + 1));
$('#demo').addEventListener('click', () => reset({ ...settings, namespace: 'demo', masterSeed: DEMO_SEED, amplitude: amplitudeForSnrDb(-20, 1), noiseSigma: 1, frequencyHz: 320 }, revision + 1));
form.addEventListener('input', refreshSettings);
form.querySelectorAll<HTMLButtonElement>('[data-snr]').forEach(button => button.addEventListener('click', () => { const value = amplitudeForSnrDb(Number(button.dataset.snr), Number(sigma.value)); if (value > 1) { $('#range-note').textContent = 'Preset exceeds the amplitude range; lower noise first.'; return; } amplitude.value = String(value); refreshSettings(); }));
form.addEventListener('submit', event => { event.preventDefault(); if (target) return; reset({ ...settings, amplitude: Number(amplitude.value), noiseSigma: Number(sigma.value), frequencyHz: Number(frequency.value) }, revision + 1); drawer.open = false; });
$('#cancel-settings').addEventListener('click', () => { restoreSettings(); drawer.open = false; });
$('#replay').addEventListener('click', () => {
  try {
    const raw = JSON.parse(atob($<HTMLTextAreaElement>('#replay-code').value.trim()));
    if (raw.version !== ENGINE_VERSION || raw.detector !== DETECTOR_VERSION || ![1, 2, 4, 8].includes(raw.duration)) throw Error();
    if (raw.mode === 'blind') {
      if (Object.keys(raw).some(key => !['version', 'detector', 'mode', 'seed', 'duration'].includes(key))) throw Error();
      mysteryCase(raw.seed);
      beginMystery(raw.seed, raw.duration);
      return;
    }
    if (raw.version !== ENGINE_VERSION || raw.detector !== DETECTOR_VERSION || ![1, 2, 4, 8].includes(raw.duration) || !Number.isSafeInteger(raw.revision) || raw.revision < 1 || !['lab', 'demo'].includes(raw.settings?.namespace) || raw.settings?.noiseSigma < .1 || raw.settings?.noiseSigma > 2 || raw.settings?.amplitude < 0 || raw.settings?.amplitude > 1) throw Error();
    const candidate = createObservation(raw.settings); // validate before changing current state
    void candidate;
    reset(raw.settings, raw.revision, raw.duration);
  } catch { $('#replay-error').textContent = 'Invalid or incompatible replay code. Current observation retained.'; }
});
function download(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob), link = document.createElement('a');
  link.href = url; link.download = filename; document.body.append(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
$('#export').addEventListener('click', async () => {
  if (!decision || target) return;
  $<HTMLButtonElement>('#export').disabled = true; $('#export-error').textContent = '';
  try {
    const card = await makeObservationCard({ id: $('#observation-id').textContent!, duration, settings,
      data, decision, revealed: truthVisible, replay: replayCode(), mysteryKind: mystery?.kind });
    const blob = await new Promise<Blob>((resolve, reject) => card.toBlob(value => value ? resolve(value) : reject(Error('PNG encoding failed')), 'image/png'));
    download(blob, `listening-station-${$('#observation-id').textContent}.png`);
  } catch { $('#export-error').textContent = 'Could not export the PNG. Please try again.'; }
  finally { render(); }
});
function drawPreview(): void {
  if (!preview) return;
  const cells = preview.summary.cells;
  const cell = (condition: string, seconds: number) => {
    const value = cells.find(item => item.condition === condition && item.durationSeconds === seconds)!;
    const [low, high] = value.wilson95.map(n => (100 * n).toFixed(1));
    const detail = `${value.successes} of ${value.total}; 95% Wilson interval ${low} to ${high} percent`;
    const stops = [[11, 11, 32], [66, 39, 93], [167, 75, 120], [241, 139, 181], [243, 214, 154]];
    const position = Math.min(3, Math.floor(value.rate * 4)), blend = value.rate * 4 - position;
    const color = stops[position].map((channel, index) => Math.round(channel + (stops[position + 1][index] - channel) * blend));
    const heat = condition === 'control' ? '' : ` class="heat-cell" style="background-color:rgb(${color.join(',')});color:${value.rate > .54 ? '#000' : '#f5f3fc'}"`;
    return `<td${heat} tabindex="0" aria-label="${condition}, ${seconds} seconds: ${detail}" title="${detail}">${(100 * value.rate).toFixed(1)}%<small>${value.successes}/${value.total}</small></td>`;
  };
  $('#preview-results').innerHTML = '<div class="table-scroll"><table><caption>Quick preview · correct recovery by duration and injected SNR</caption><thead><tr><th scope="col">Duration</th>' + preview.manifest.snrDb.map(snr => `<th scope="col">${snr} dB</th>`).join('') + '</tr></thead><tbody>' + preview.manifest.durationsSeconds.map(seconds => `<tr><th scope="row">${seconds} s</th>${preview!.manifest.snrDb.map(snr => cell('snr' + snr, seconds)).join('')}</tr>`).join('') + '</tbody></table></div>' + '<div class="table-scroll"><table><caption>Noise-only controls · threshold triggers, not recovery</caption><thead><tr><th scope="col">Duration</th><th scope="col">Trigger rate</th></tr></thead><tbody>' + preview.manifest.durationsSeconds.map(seconds => `<tr><th scope="row">${seconds} s</th>${cell('control', seconds)}</tr>`).join('') + '</tbody></table></div>';
  $('#preview-downloads').hidden = false;
}
$('#run-preview').addEventListener('click', () => {
  if (previewWorker) return;
  const worker = new Worker(new URL('./preview-worker.ts', import.meta.url), { type: 'module' }); previewWorker = worker;
  $<HTMLButtonElement>('#run-preview').disabled = true; $('#cancel-preview').hidden = false;
  $('#preview-status').textContent = 'Quick preview running: 0 of 200 records.';
  worker.onmessage = event => {
    const message = event.data;
    if (message.type === 'progress') $('#preview-status').textContent = `Quick preview running: ${message.completed} of ${message.total} records.`;
    if (message.type === 'complete') {
      preview = { rows: message.rows, manifest: message.manifest, summary: message.summary, csv: message.csv };
      $('#preview-status').textContent = `Quick preview complete: ${preview!.rows.length} rows from 200 records.`;
      drawPreview(); worker.terminate(); previewWorker = null;
      $<HTMLButtonElement>('#run-preview').disabled = false; $('#cancel-preview').hidden = true;
    }
  };
  worker.onerror = () => { $('#preview-status').textContent = 'Preview failed. Previous complete grid retained.'; worker.terminate(); previewWorker = null; $<HTMLButtonElement>('#run-preview').disabled = false; $('#cancel-preview').hidden = true; };
  worker.postMessage({ type: 'start' });
});
$('#cancel-preview').addEventListener('click', () => {
  previewWorker?.terminate(); previewWorker = null;
  $<HTMLButtonElement>('#run-preview').disabled = false; $('#cancel-preview').hidden = true;
  $('#preview-status').textContent = 'Preview cancelled. Previous complete grid retained.';
});
$('#download-csv').addEventListener('click', () => { if (preview) download(new Blob([preview.csv], { type: 'text/csv' }), 'listening-station-preview-rows.csv'); });
$('#download-manifest').addEventListener('click', () => { if (preview) download(new Blob([JSON.stringify(preview.manifest, null, 2) + '\n'], { type: 'application/json' }), 'listening-station-preview-manifest.json'); });
new ResizeObserver(() => render()).observe($<HTMLElement>('.plots'));
restoreSettings(); render();
