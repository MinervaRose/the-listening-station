import { writeFileSync } from 'node:fs';

const pages = await (await fetch('http://127.0.0.1:9222/json/list')).json();
const page = pages.find(item => item.type === 'page');
if (!page) throw new Error('No browser page');
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  ws.addEventListener('open', resolve, { once: true });
  ws.addEventListener('error', reject, { once: true });
});
let nextId = 0;
const pending = new Map();
ws.addEventListener('message', event => {
  const message = JSON.parse(event.data);
  if (!message.id) return;
  const job = pending.get(message.id);
  if (!job) return;
  pending.delete(message.id);
  if (message.error) job.reject(new Error(message.error.message));
  else job.resolve(message.result);
});
function call(method, params = {}) {
  const id = ++nextId;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
}
async function evaluate(expression) {
  const response = await call('Runtime.evaluate', { expression, returnByValue: true });
  if (response.exceptionDetails) throw new Error(response.exceptionDetails.text);
  return response.result.value;
}
await call('Page.enable');
await call('Runtime.enable');
await call('Page.navigate', { url: 'http://127.0.0.1:4173/' });
await new Promise(resolve => setTimeout(resolve, 800));
for (const [name, width, height] of [['desktop', 1366, 768], ['mobile', 390, 844], ['zoom-200', 683, 384]]) {
  await call('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: name === 'mobile' });
  await new Promise(resolve => setTimeout(resolve, 250));
  const metrics = await evaluate(`({
    innerWidth, scrollWidth: document.documentElement.scrollWidth,
    horizontalOverflow: document.documentElement.scrollWidth > innerWidth,
    title: document.querySelector('h1')?.textContent,
    primaryVisible: (() => { const r = document.querySelector('.primary').getBoundingClientRect(); return r.top >= 0 && r.top < innerHeight && r.right <= innerWidth; })(),
    imageLoaded: getComputedStyle(document.querySelector('.hero')).backgroundImage.includes('observatory'),
    externalResources: performance.getEntriesByType('resource').filter(r => !r.name.startsWith('http://127.0.0.1:4173/')).map(r => r.name)
  })`);
  console.log(name, JSON.stringify(metrics));
  if (metrics.horizontalOverflow || !metrics.primaryVisible || !metrics.imageLoaded || metrics.externalResources.length)
    throw new Error(`${name} layout or local-resource check failed`);
  if (name !== 'zoom-200') {
    const screenshot = await call('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
    writeFileSync(`artifacts/wo-006-${name}.png`, Buffer.from(screenshot.data, 'base64'));
  }
}
await call('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
await call('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
const reducedMotion = await evaluate("matchMedia('(prefers-reduced-motion: reduce)').matches");
console.log('reducedMotion', reducedMotion);
if (!reducedMotion) throw new Error('Reduced motion setting was not applied');
await evaluate('document.body.focus()');
const focus = [];
for (let i = 0; i < 6; i++) {
  await call('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
  await call('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
  focus.push(await evaluate("document.activeElement?.outerHTML.slice(0, 100)"));
}
console.log('keyboard', JSON.stringify(focus));
const controls = await evaluate(`(() => {
  const before = document.querySelector('#observation-id').textContent;
  document.querySelector('#settings summary').click();
  const field = document.querySelector('#amplitude');
  field.value = '0';
  field.dispatchEvent(new Event('input', { bubbles: true }));
  const off = document.querySelector('#snr-value').textContent;
  document.querySelector('#settings-form button[type=submit]').click();
  const applied = document.querySelector('#observation-id').textContent;
  document.querySelector('#new-observation').click();
  const fresh = document.querySelector('#observation-id').textContent;
  return { before, off, applied, fresh, drawerClosed: !document.querySelector('#settings').open };
})()`);
console.log('controls', controls);
if (controls.off !== 'Signal off' || controls.before === controls.applied ||
    controls.applied === controls.fresh || !controls.drawerClosed)
  throw new Error('Control transition check failed');
ws.close();

