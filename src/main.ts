import './style.css';
import { createObservation, ENGINE_VERSION, type SignalSettings } from './signal.ts';

const root = document.querySelector<HTMLDivElement>('#app');
if (!root) throw new Error('Missing app root');

let seed = 220226;
let revision = 1;
let settings: SignalSettings = {
  namespace: 'lab', masterSeed: seed, condition: 'station', trialIndex: 0,
  amplitude: 0.141, noiseSigma: 1, frequencyHz: 320,
};
let observation = createObservation(settings).observation;
let visibleSamples = observation.prefix(1);
const orbit = '<svg class="orbit" viewBox="0 0 96 76" aria-hidden="true"><ellipse cx="48" cy="38" rx="45" ry="19" transform="rotate(-35 48 38)" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="69" cy="18" r="3" fill="currentColor"/><path d="M22 45h9l4-9 5 17 6-29 5 32 6-26 5 18 4-5h8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
function segments(): string {
  return Array.from({ length: 32 }, (_, i) => {
    const a = Math.PI + (i + 0.5) * Math.PI / 32;
    const x1 = 160 + 94 * Math.cos(a), y1 = 132 + 94 * Math.sin(a);
    const x2 = 160 + 111 * Math.cos(a), y2 = 132 + 111 * Math.sin(a);
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${i < 4 ? 'lit' : 'unlit'}"/>`;
  }).join('');
}
function snr(a: number, sigma: number): string {
  return a === 0 ? 'Signal off' : `${(10 * Math.log10(a * a / (2 * sigma * sigma))).toFixed(1)} dB`;
}
function plot(name: string, label: string, note: string, y: string, x: string): string {
  return `<section class="frame ${name}" aria-labelledby="${name}-title">
    <div class="section-heading"><h2 id="${name}-title">${label}</h2><span>${name === 'history' ? '0–8 s' : '1.0 s'}</span></div>
    <div class="plot ${name}-plot" role="img" aria-label="${label} pending; no measurements are drawn yet.">
      <div class="axis-y">${y}</div><div class="chart-field"><p class="pending"><strong>${label} display pending</strong><span>${note}</span></p></div>
    </div><div class="axis-x">${x}</div>
    <p class="chart-caption">${name === 'waveform' ? 'Time (s)' : 'Frequency (Hz)'}${name === 'history' ? '<span>Power scale −20 to +12 dB · pending</span>' : ''}</p>
  </section>`;
}
root.innerHTML = `
  <header class="hero"><div class="hero-content"><div class="brand-symbol">${orbit}</div><div class="hero-copy">
    <p class="eyebrow">MinervaRose Codex Labs <span aria-hidden="true">/</span> Mission 02</p>
    <div class="title-line"><h1>The Listening Station</h1><span class="badge">Synthetic</span></div>
    <p class="subtitle">Can you find a signal? Listen for another second.</p>
  </div></div></header>
  <main class="console"><section class="instrument" aria-label="Observation instrument">
    <div class="plots">
      ${plot('history', 'Observation history', '1,024 measured samples loaded', '<span>0 s</span><span>4 s</span><span>8 s</span>', '<span>64</span><span>192</span><span>320</span><span>448 Hz</span>')}
      ${plot('spectrum', 'Cumulative spectrum', 'Analysis available in WO-004', '<span>Power</span>', '<span>64</span><span>192</span><span>320</span><span>448 Hz</span>')}
      ${plot('waveform', 'Waveform', 'Plot available in WO-004', '<span>Amplitude</span>', '<span>0</span><span>0.5</span><span>1 s</span>')}
    </div>
    <aside class="frame controls" aria-label="Observation controls">
      <p class="control-kicker">Observation <span id="observation-id"></span></p>
      <div class="timer" role="img" aria-label="1 of 8 seconds collected. Four of 32 segments illuminated.">
        <svg viewBox="0 0 320 144" aria-hidden="true">${segments()}</svg>
        <div class="timer-text"><strong>1.0 <span>s</span></strong><span>of 8 s</span></div>
      </div>
      <p class="record-status" id="record-status">1.0 s collected · synthetic observation</p>
      <p class="result-status"><span aria-hidden="true" class="status-dot"></span> Awaiting analysis</p>
      <div class="action-group">
        <button class="primary" type="button" disabled aria-describedby="pending-note">Listen Longer <span aria-hidden="true">→</span></button>
        <button class="secondary" type="button" disabled aria-describedby="pending-note">Analyse Signal</button>
        <p id="pending-note" class="pending-note">Listening and analysis available in WO-004.</p>
      </div>
      <div class="control-divider"></div>
      <button id="new-observation" class="text-action" type="button">New Observation <span aria-hidden="true">↗</span></button>
      <button class="text-action" type="button" disabled>Reveal Ground Truth <span class="soon">Later</span></button>
      <button class="text-action" type="button" disabled>Mystery Observation <span class="soon">Later</span></button>
      <button class="text-action" type="button" disabled>Export Observation <span class="soon">Later</span></button>
      <details class="settings" id="settings"><summary>Lab settings <span aria-hidden="true">⌄</span></summary>
        <form id="settings-form">
          <p class="drawer-note">Applying settings starts a fresh one-second observation with the same noise seed.</p>
          <label for="amplitude">Signal amplitude <output id="amplitude-value"></output></label>
          <input id="amplitude" name="amplitude" type="range" min="0" max="1" step="0.001" />
          <label for="sigma">Noise standard deviation <output id="sigma-value"></output></label>
          <input id="sigma" name="sigma" type="range" min="0.1" max="2" step="0.01" />
          <label for="frequency">Frequency <output id="frequency-value"></output></label>
          <input id="frequency" name="frequency" type="range" min="64" max="448" step="1" />
          <p class="snr">Derived SNR <strong id="snr-value"></strong></p>
          <div class="drawer-actions"><button type="submit" class="apply">Apply settings</button><button type="button" id="cancel-settings" class="cancel">Cancel</button></div>
        </form>
      </details><p class="configuration" id="configuration-id"></p>
    </aside>
  </section></main>`;

const form = document.querySelector<HTMLFormElement>('#settings-form')!;
const drawer = document.querySelector<HTMLDetailsElement>('#settings')!;
const amplitude = form.elements.namedItem('amplitude') as HTMLInputElement;
const sigma = form.elements.namedItem('sigma') as HTMLInputElement;
const frequency = form.elements.namedItem('frequency') as HTMLInputElement;
function refreshSettings(): void {
  (document.querySelector('#amplitude-value') as HTMLOutputElement).value = Number(amplitude.value).toFixed(3);
  (document.querySelector('#sigma-value') as HTMLOutputElement).value = Number(sigma.value).toFixed(2);
  (document.querySelector('#frequency-value') as HTMLOutputElement).value = `${frequency.value} Hz`;
  document.querySelector('#snr-value')!.textContent = snr(Number(amplitude.value), Number(sigma.value));
}
function restoreSettings(): void {
  amplitude.value = String(settings.amplitude);
  sigma.value = String(settings.noiseSigma);
  frequency.value = String(settings.frequencyHz);
  refreshSettings();
}
function updateObservation(): void {
  document.querySelector('#observation-id')!.textContent = `LAB-${String(seed).padStart(6, '0')}-${String(revision).padStart(2, '0')}`;
  document.querySelector('#configuration-id')!.textContent = `${ENGINE_VERSION} · configuration ${revision} · ${visibleSamples.length.toLocaleString('en-US')} samples`;
}
restoreSettings();
updateObservation();
form.addEventListener('input', refreshSettings);
form.addEventListener('submit', event => {
  event.preventDefault();
  settings = { ...settings, amplitude: Number(amplitude.value), noiseSigma: Number(sigma.value), frequencyHz: Number(frequency.value) };
  observation = createObservation(settings).observation;
  visibleSamples = observation.prefix(1);
  revision++;
  updateObservation();
  drawer.open = false;
});
document.querySelector('#cancel-settings')!.addEventListener('click', () => { restoreSettings(); drawer.open = false; });
document.querySelector('#new-observation')!.addEventListener('click', () => {
  seed++;
  settings = { ...settings, masterSeed: seed };
  observation = createObservation(settings).observation;
  visibleSamples = observation.prefix(1);
  revision++;
  updateObservation();
});
