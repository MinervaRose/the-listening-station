import { writeFileSync, readFileSync } from 'node:fs';
import { csvToRows, summarizeRows, rowsToCsv, runExperiment } from '../src/experiment.ts';

const pages = await (await fetch('http://127.0.0.1:9222/json/list')).json();
const page = pages.find(item => item.type === 'page'); if (!page) throw Error('No browser page');
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((resolve, reject) => { ws.addEventListener('open', resolve, { once: true }); ws.addEventListener('error', reject, { once: true }); });
let nextId = 0; const pending = new Map();
ws.addEventListener('message', event => { const m = JSON.parse(event.data), job = pending.get(m.id); if (!job) return; pending.delete(m.id); if (m.error) job.reject(Error(m.error.message)); else job.resolve(m.result); });
function call(method, params = {}) { const id = ++nextId; return new Promise((resolve, reject) => { pending.set(id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params })); }); }
async function evaluate(expression, awaitPromise = false) { const result = await call('Runtime.evaluate', { expression, returnByValue: true, awaitPromise }); if (result.exceptionDetails) throw Error(result.exceptionDetails.text); return result.result.value; }
function check(value, message) { if (!value) throw Error(message); }
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
await call('Page.enable'); await call('Runtime.enable');
await call('Emulation.setDeviceMetricsOverride', { width: 1366, height: 768, deviceScaleFactor: 1, mobile: false });
await call('Page.navigate', { url: 'http://127.0.0.1:4173/' }); await pause(500);
await evaluate("window.__downloads=[];window.__names=[];const old=URL.createObjectURL.bind(URL),oldClick=HTMLAnchorElement.prototype.click;URL.createObjectURL=(blob)=>{window.__downloads.push(blob);return old(blob)};HTMLAnchorElement.prototype.click=function(){window.__names.push(this.download);return oldClick.call(this)}");
for (const [seed, kind, choice] of [[0, 'noise alone', 'Yes'], [1, 'weak stationary tone', 'No'], [2, 'simulated local transmitter', 'Unsure']]) {
  let exported = null;
  const code = Buffer.from(JSON.stringify({ version: 'signal-v1', detector: 'detector-v1', mode: 'blind', seed, duration: 1 })).toString('base64');
  await evaluate(`document.querySelector('#replay-code').value=${JSON.stringify(code)};document.querySelector('#replay').click()`);
  const blind = await evaluate("({id:document.querySelector('#observation-id').textContent,html:document.querySelector('.instrument').innerText,replay:document.querySelector('#replay-code').value,settingsHidden:document.querySelector('#settings').hidden,truth:document.querySelector('#truth').hidden})");
  check(blind.id.startsWith('CASE-') && blind.settingsHidden && blind.truth && !blind.html.includes(kind) && !blind.html.includes('Signal amplitude'), 'blind disclosure ' + seed);
  check(!JSON.stringify(JSON.parse(Buffer.from(blind.replay, 'base64').toString())).includes('settings'), 'opaque replay ' + seed);
  await evaluate("document.querySelector('#analyse').click();document.querySelector('#export').click()"); await pause(600);
  const blindPng = await evaluate("(async()=>{const b=window.__downloads.at(-1),i=await createImageBitmap(b);return {type:b.type,width:i.width,height:i.height,bytes:b.size}})()", true);
  check(blindPng.type === 'image/png' && blindPng.width === 1600 && blindPng.height === 1000, 'blind PNG dimensions');
  if (seed === 1) {
    const data = await evaluate("(async()=>{const b=window.__downloads.at(-1);return await new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result.split(',')[1]);f.readAsDataURL(b)})})()", true);
    writeFileSync('artifacts/wo-006-blind-card.png', Buffer.from(data, 'base64'));
    check(await evaluate("/^listening-station-CASE-[A-Z0-9]+\\.png$/.test(window.__names.at(-1))"), 'blind filename');
    const png = readFileSync('artifacts/wo-006-blind-card.png');
    for (let offset = 8; offset < png.length;) {
      const length = png.readUInt32BE(offset), type = png.toString('ascii', offset + 4, offset + 8);
      check(!['tEXt', 'iTXt', 'zTXt', 'eXIf'].includes(type), 'blind PNG metadata');
      offset += length + 12;
    }
    const shot = await call('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
    writeFileSync('artifacts/wo-006-mystery-blind-desktop.png', Buffer.from(shot.data, 'base64'));
  }
  if (seed === 1) {
    await evaluate("document.querySelector('[data-choice=Yes]').focus()");
    await call('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
    await call('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
    check(await evaluate("document.activeElement.dataset.choice==='No'"), 'keyboard choice focus');
    await call('Input.dispatchKeyEvent', { type: 'keyDown', key: ' ', code: 'Space', windowsVirtualKeyCode: 32 });
    await call('Input.dispatchKeyEvent', { type: 'keyUp', key: ' ', code: 'Space', windowsVirtualKeyCode: 32 });
    check(await evaluate("document.querySelector('#choice-note').textContent.includes('No')"), 'keyboard choice activation');
    await evaluate("document.querySelector('#reveal').click()");
  } else await evaluate(`document.querySelector('[data-choice="${choice}"]').click();document.querySelector('#reveal').click()`);
  check(await evaluate(`document.querySelector('#truth').textContent.includes(${JSON.stringify(kind)})`), 'reveal ' + seed);
  if (seed === 1) {
    for (const seconds of [2, 4, 8]) await evaluate("document.querySelector('#listen').click();document.querySelector('#finish').click()");
    check(await evaluate("document.querySelector('#history-summary').textContent.includes('125 complete')"), 'full history');
    await evaluate("document.querySelector('#analyse').click()");
    await evaluate("document.querySelector('#export').click()"); await pause(500);
    check(await evaluate("(async()=>{const b=window.__downloads.at(-1),i=await createImageBitmap(b),c=document.createElement('canvas');c.width=1600;c.height=1000;const x=c.getContext('2d');x.drawImage(i,0,0);const a=x.getImageData(200,300,1,1).data,d=x.getImageData(200,590,1,1).data;return a[0]+a[1]+a[2]>45&&d[0]+d[1]+d[2]>45})()", true), 'full card measured pixels');
    const data = await evaluate("(async()=>{const b=window.__downloads.at(-1);return await new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result.split(',')[1]);f.readAsDataURL(b)})})()", true);
    writeFileSync('artifacts/wo-006-card.png', Buffer.from(data, 'base64'));
    const half = await evaluate("(async()=>{const image=await createImageBitmap(window.__downloads.at(-1)),canvas=document.createElement('canvas');canvas.width=800;canvas.height=500;canvas.getContext('2d').drawImage(image,0,0,800,500);return canvas.toDataURL('image/png').split(',')[1]})()", true);
    writeFileSync('artifacts/wo-006-card-half.png', Buffer.from(half, 'base64'));
    const shot = await call('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
    writeFileSync('artifacts/wo-006-mystery-desktop.png', Buffer.from(shot.data, 'base64'));
    exported = await evaluate("({id:document.querySelector('#observation-id').textContent,replay:document.querySelector('#replay-code').value,result:document.querySelector('#result-status').textContent})");
  }
  await evaluate("document.querySelector('#restart-mystery').click()");
  check(await evaluate("document.querySelector('#truth').hidden && document.querySelector('#challenge').hidden===false"), 'restart ' + seed);
  if (seed === 1) {
    await evaluate(`document.querySelector('#replay-code').value=${JSON.stringify(exported.replay)};document.querySelector('#replay').click();document.querySelector('#analyse').click()`);
    const replayed = await evaluate("({id:document.querySelector('#observation-id').textContent,result:document.querySelector('#result-status').textContent})");
    check(replayed.id === exported.id && replayed.result === exported.result, 'exported observation replay');
  }
}
await evaluate("document.querySelector('#skip-choice').click()");
check(await evaluate("document.querySelector('#truth').textContent.includes('skipped')"), 'skip reveal');
await evaluate("document.querySelector('#new-observation').click()");
check(await evaluate("document.querySelector('#settings').hidden===false && document.querySelector('#observation-id').textContent.startsWith('LAB-')"), 'return to lab');
await evaluate("window.__ticks=0;window.__heartbeat=setInterval(()=>window.__ticks++,20);document.querySelector('#run-preview').click()");
for (let i = 0; i < 120; i++) { if (await evaluate("document.querySelector('#preview-status').textContent.includes('complete:')")) break; await pause(200); }
const result = await evaluate("({status:document.querySelector('#preview-status').textContent,ticks:window.__ticks,csv:window.__downloads.length,rows:document.querySelectorAll('#preview-results td').length})");
check(result.status.includes('800 rows') && result.ticks > 5 && result.rows === 24, 'preview totals/responsiveness');
await evaluate("document.querySelector('.repeated').scrollIntoView()");
const gridShot = await call('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
writeFileSync('artifacts/wo-006-preview-desktop.png', Buffer.from(gridShot.data, 'base64'));
await evaluate('scrollTo(0,0)');
await evaluate("document.querySelector('#download-csv').click();document.querySelector('#download-manifest').click()");
const exported = await evaluate("(async()=>({csv:await window.__downloads.at(-2).text(),manifest:JSON.parse(await window.__downloads.at(-1).text())}))()", true);
const rows = csvToRows(exported.csv), summary = summarizeRows(rows, exported.manifest);
const regenerated = rowsToCsv(runExperiment(exported.manifest));
const nodeRows = csvToRows(regenerated);
check(rows.length === 800 && summary.cells.length === 24 && nodeRows.every((row, i) =>
  row.recordId === rows[i].recordId && row.trigger === rows[i].trigger && row.outcome === rows[i].outcome &&
  Math.abs(row.linearPower - rows[i].linearPower) < 1e-10), 'CSV regeneration across runtimes');
for (const cell of summary.cells) {
  const label = `${cell.condition}, ${cell.durationSeconds} seconds: ${cell.successes} of ${cell.total}`;
  const expected = (100 * cell.rate).toFixed(1) + '%' + cell.successes + '/' + cell.total;
  check(await evaluate(`document.querySelector('[aria-label^=${JSON.stringify(label)}]')?.textContent.replace(/\\s/g,'')===${JSON.stringify(expected)}`), 'grid agrees with rows: ' + label);
}
const prior = await evaluate("document.querySelector('#preview-results').innerHTML");
await evaluate("document.querySelector('#run-preview').click()");
for (let i = 0; i < 120; i++) { if (await evaluate("document.querySelector('#preview-status').textContent.includes('complete:')")) break; await pause(200); }
await evaluate("document.querySelector('#download-csv').click()");
check(await evaluate(`window.__downloads.at(-1).text().then(text=>text===${JSON.stringify(exported.csv)})`, true), 'same-browser CSV regeneration');
await evaluate("document.querySelector('#run-preview').click();document.querySelector('#cancel-preview').click()");
check(await evaluate(`document.querySelector('#preview-results').innerHTML===${JSON.stringify(prior)}`), 'cancel retains previous grid');
const mobileCode = Buffer.from(JSON.stringify({ version: 'signal-v1', detector: 'detector-v1', mode: 'blind', seed: 1, duration: 1 })).toString('base64');
await evaluate(`document.querySelector('#replay-code').value=${JSON.stringify(mobileCode)};document.querySelector('#replay').click()`);
await call('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true }); await pause(150);
check(await evaluate("document.documentElement.scrollWidth<=innerWidth && !document.querySelector('#challenge').hidden && document.querySelectorAll('.choices button').length===3"), 'mobile mystery layout');
const mobile = await call('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
writeFileSync('artifacts/wo-006-mobile.png', Buffer.from(mobile.data, 'base64'));
await evaluate('clearInterval(window.__heartbeat)');
console.log(JSON.stringify({ mystery: '3 types, Yes/No/Unsure/skip/restart/replay', blindPng: '1600x1000', preview: '800 rows, responsive, grid/CSV agreement, cancel rollback', mobile: 'pass' }));
ws.close();

