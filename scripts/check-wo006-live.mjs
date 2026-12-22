import { writeFileSync } from 'node:fs';

const pages = await (await fetch('http://127.0.0.1:9222/json/list')).json();
const page = pages.find(item => item.type === 'page');
if (!page) throw Error('No browser page');
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((resolve, reject) => { ws.addEventListener('open', resolve, { once: true }); ws.addEventListener('error', reject, { once: true }); });
let nextId = 0;
const pending = new Map();
ws.addEventListener('message', event => { const message = JSON.parse(event.data); if (!message.id) return; const job = pending.get(message.id); if (!job) return; pending.delete(message.id); if (message.error) job.reject(Error(message.error.message)); else job.resolve(message.result); });
function call(method, params = {}) { const id = ++nextId; return new Promise((resolve, reject) => { pending.set(id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params })); }); }
async function evaluate(expression) { const result = await call('Runtime.evaluate', { expression, returnByValue: true }); if (result.exceptionDetails) throw Error(result.exceptionDetails.text); return result.result.value; }
async function state() { return evaluate("({id:document.querySelector('#observation-id').textContent, timer:document.querySelector('#timer-value').textContent, status:document.querySelector('#record-status').textContent, result:document.querySelector('#result-status').textContent, history:document.querySelector('#history-summary').textContent, spectrum:document.querySelector('#spectrum-summary').textContent, truth:document.querySelector('#truth').textContent, replay:document.querySelector('#replay-code').value, overflow:document.documentElement.scrollWidth>innerWidth})"); }
function check(value, message) { if (!value) throw Error(message); }
await call('Page.enable'); await call('Runtime.enable');
await call('Page.navigate', { url: 'http://127.0.0.1:4173/' });
await new Promise(resolve => setTimeout(resolve, 600));
await call('Emulation.setDeviceMetricsOverride', { width: 1366, height: 768, deviceScaleFactor: 1, mobile: false });
await new Promise(resolve => setTimeout(resolve, 200));
let s = await state();
check(s.timer.includes('1.0') && s.history.includes('13 complete') && !s.overflow, 'initial view');
await evaluate("document.querySelector('#demo').click()");
s = await state(); check(s.id.startsWith('DEMO-220226'), 'demo seed');
await evaluate("document.querySelector('#analyse').click()");
s = await state(); check(s.result.includes('No candidate') && s.spectrum.includes('385 bins'), '1 s demo analysis');
await evaluate("document.querySelector('#listen').click()");
await new Promise(resolve => setTimeout(resolve, 350));
s = await state(); check(s.timer !== '1.0 s' && s.result.includes('result at 1 s'), 'acquisition progress');
await evaluate("document.querySelector('#pause').click()");
const paused = await state(); await new Promise(resolve => setTimeout(resolve, 200)); s = await state(); check(s.timer === paused.timer && s.status.includes('paused'), 'pause');
await evaluate("document.querySelector('#pause').click()");
await new Promise(resolve => setTimeout(resolve, 100));
await evaluate("document.querySelector('#finish').click()");
s = await state(); check(s.timer.includes('2.0') && s.result === 'Awaiting analysis' && s.history.includes('29 complete'), 'finish and stale result');
await evaluate("document.querySelector('#analyse').click()");
s = await state(); check(s.result.includes('Candidate detected') && s.result.includes('320.000 Hz'), '2 s crossing');
await evaluate("document.querySelector('#reveal').click()");
s = await state(); check(s.truth.includes('Original 2 s decision') && s.truth.includes('recovery') && s.status.includes('Truth visible'), 'reveal preserves decision');
const image = await call('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
writeFileSync('artifacts/wo-006-candidate-desktop.png', Buffer.from(image.data, 'base64'));
for (const seconds of [4, 8]) {
  await evaluate("document.querySelector('#listen').click(); document.querySelector('#finish').click()");
  s = await state(); check(s.timer.includes(seconds + '.0') && s.status.includes('Truth visible'), 'extend after reveal ' + seconds);
}
check(s.history.includes('125 complete') && s.status.includes('Full recording collected') && s.id.startsWith('DEMO-220226'), '8 s full history');
const full = await call('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
writeFileSync('artifacts/wo-006-full-desktop.png', Buffer.from(full.data, 'base64'));
const saved = s.replay;
await evaluate("document.querySelector('#new-observation').click()");
s = await state(); check(!s.truth && s.id !== 'DEMO-220226-02', 'new observation reset');
await evaluate("document.querySelector('#settings').open=true; document.querySelector('#amplitude').value='0'; document.querySelector('#amplitude').dispatchEvent(new Event('input',{bubbles:true})); document.querySelector('#settings-form button[type=submit]').click(); document.querySelector('#analyse').click()");
s = await state(); check(s.result.includes('No candidate') && s.history.includes('13 complete'), 'quiet record');
const quiet = await call('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
writeFileSync('artifacts/wo-006-quiet-desktop.png', Buffer.from(quiet.data, 'base64'));
await evaluate("document.querySelector('#replay-code').value='invalid'; document.querySelector('#replay').click()");
check((await state()).id === s.id, 'invalid replay retains record');
await evaluate("document.querySelector('#replay-code').value=" + JSON.stringify(saved) + "; document.querySelector('#replay').click()");
s = await state(); check(s.timer.includes('8.0') && s.id.startsWith('DEMO-220226'), 'valid replay');
await call('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
await new Promise(resolve => setTimeout(resolve, 200));
s = await state(); check(!s.overflow, 'mobile overflow');
const mobile = await call('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
writeFileSync('artifacts/wo-006-mobile.png', Buffer.from(mobile.data, 'base64'));
await call('Emulation.setDeviceMetricsOverride', { width: 683, height: 384, deviceScaleFactor: 1, mobile: false });
await new Promise(resolve => setTimeout(resolve, 150));
s = await state(); check(!s.overflow && await evaluate("document.querySelector('#listen').getBoundingClientRect().top < innerHeight"), '200% equivalent reflow');
await call('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
await call('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
await evaluate("document.querySelector('#new-observation').click(); document.querySelector('#listen').click()");
s = await state(); check(s.timer.includes('2.0'), 'reduced motion endpoint');
const beforeCancel = s.id;
await evaluate("document.querySelector('#settings').open=true; document.querySelector('#amplitude').value='0'; document.querySelector('#cancel-settings').click()");
check((await state()).id === beforeCancel && await evaluate("document.querySelector('#amplitude').value !== '0'"), 'settings cancel');
await evaluate("document.querySelector('#settings').open=true; document.querySelector('[data-snr=\"-25\"]').click()");
check(await evaluate("document.querySelector('#snr-value').textContent === '-25.0 dB'"), 'SNR preset');
await evaluate("document.querySelector('#cancel-settings').click(); document.querySelector('#random').click()");
s = await state(); check(s.id.startsWith('LAB-') && s.timer.includes('1.0'), 'random new record');
console.log(JSON.stringify({ browser: 'pass', initial: '1 s / 13 frames', demo: 'quiet 1 s then 320 Hz candidate at 2 s', full: '8 s / 125 frames', replay: 'valid and invalid', reducedMotion: 'direct endpoint', screenshots: 4 }));
ws.close();

