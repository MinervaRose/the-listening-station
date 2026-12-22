import { writeFileSync } from 'node:fs';

const baseUrl = process.env.TEST_BASE_URL ?? 'http://127.0.0.1:4173';
const pages = await (await fetch('http://127.0.0.1:9222/json/list')).json();
const page = pages.find(item => item.type === 'page');
if (!page) throw Error('No browser page');
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((resolve, reject) => { ws.addEventListener('open', resolve, { once: true }); ws.addEventListener('error', reject, { once: true }); });
let nextId = 0;
const pending = new Map();
ws.addEventListener('message', event => {
  const message = JSON.parse(event.data), job = pending.get(message.id);
  if (!job) return;
  pending.delete(message.id);
  if (message.error) job.reject(Error(message.error.message)); else job.resolve(message.result);
});
function call(method, params = {}) {
  const id = ++nextId;
  return new Promise((resolve, reject) => { pending.set(id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params })); });
}
async function evaluate(expression, awaitPromise = false) {
  const result = await call('Runtime.evaluate', { expression, returnByValue: true, awaitPromise });
  if (result.exceptionDetails) throw Error(JSON.stringify(result.exceptionDetails));
  return result.result.value;
}
function check(value, message) { if (!value) throw Error(message); }
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
await call('Page.enable'); await call('Runtime.enable'); await call('Page.bringToFront');
for (const [width, ratio] of [[1600, 1], [1366, 2], [390, 1], [390, 2]]) {
  await call('Emulation.setDeviceMetricsOverride', { width, height: 1000, deviceScaleFactor: ratio, mobile: width < 500 });
  await call('Page.navigate', { url: baseUrl + '/' }); await pause(450);
  await evaluate("window.__cards=[];const create=URL.createObjectURL.bind(URL);URL.createObjectURL=blob=>{window.__cards.push(blob);return create(blob)}");
  for (const blind of [false, true]) {
    if (blind) {
      await evaluate("document.querySelector('#replay-code').value=btoa(JSON.stringify({version:'signal-v1',detector:'detector-v1',mode:'blind',seed:1,duration:1}));document.querySelector('#replay').click()");
    }
    for (const duration of [1, 2, 4, 8]) {
      if (duration > 1) await evaluate("document.querySelector('#listen').click();document.querySelector('#finish').click()");
      const before = await evaluate('window.__cards.length');
      await evaluate("document.querySelector('#analyse').click();document.querySelector('#export').click()");
      for (let attempt = 0; attempt < 150 && await evaluate('window.__cards.length') === before; attempt++) await pause(100);
      check(await evaluate('window.__cards.length') > before, `no PNG: ${JSON.stringify(await evaluate("({error:document.querySelector('#export-error').textContent,disabled:document.querySelector('#export').disabled,resources:performance.getEntriesByType('resource').map(x=>x.name)})"))}`);
      const state = await evaluate(`(async()=>{
        const blob=window.__cards.at(-1),image=await createImageBitmap(blob),canvas=document.createElement('canvas');
        canvas.width=image.width;canvas.height=image.height;const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(image,0,0);
        const pixel=(x,y)=>Array.from(ctx.getImageData(x,y,1,1).data);
        const gap=[300,450,600,775,810,850].map(y=>pixel(1010,y));
        const footer=[945,962,979].map(y=>{const data=ctx.getImageData(65,y,1450,1).data;let count=0;for(let i=0;i<data.length;i+=4)if(data[i]>150&&data[i+1]>150&&data[i+2]>150)count++;return count});
        return {width:image.width,height:image.height,ratio:devicePixelRatio,gap,footer,replay:document.querySelector('#replay-code').value.length,error:document.querySelector('#export-error').textContent}
      })()`, true);
      check(state.width === 1600 && state.height === 1000 && state.ratio === ratio && !state.error, `export ${width}/${ratio}/${blind}/${duration}: ${JSON.stringify(state)}`);
      check(state.gap.every(p => p[0] < 60 && p[1] < 60 && p[2] < 90), `plot escaped left panel ${width}/${ratio}/${blind}/${duration}: ${JSON.stringify(state.gap)}`);
      check(state.footer[0] > 15, `replay footer missing ${width}/${ratio}/${blind}/${duration}`);
      if (width === 1600 && ratio === 1 && duration === 8) {
        const data = await evaluate("(async()=>{const reader=new FileReader();return await new Promise(resolve=>{reader.onload=()=>resolve(reader.result.split(',')[1]);reader.readAsDataURL(window.__cards.at(-1))})})()", true);
        writeFileSync(`artifacts/final-${blind ? 'blind' : 'lab'}-card.png`, Buffer.from(data, 'base64'));
      }
    }
    if (blind) {
      const before = await evaluate('window.__cards.length');
      await evaluate("document.querySelector('#skip-choice').click();document.querySelector('#export').click()");
      for (let attempt = 0; attempt < 150 && await evaluate('window.__cards.length') === before; attempt++) await pause(100);
      const revealed = await evaluate("(async()=>{const blob=window.__cards.at(-1),image=await createImageBitmap(blob),canvas=document.createElement('canvas');canvas.width=1600;canvas.height=1000;const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0);return {shown:!document.querySelector('#truth').hidden,newCard:window.__cards.length,kind:blob.type,gap:Array.from(ctx.getImageData(1010,450,1,1).data)}})()", true);
      check(revealed.shown && revealed.newCard > before && revealed.kind === 'image/png' && revealed.gap[0] < 60 && revealed.gap[1] < 60, `revealed blind export: ${JSON.stringify(revealed)}`);
    }
  }
  console.log(`card exports passed at ${width}px, DPR ${ratio}`);
}
await call('Emulation.setDeviceMetricsOverride', { width: 1366, height: 768, deviceScaleFactor: 1, mobile: false });
await call('Page.navigate', { url: baseUrl + '/' }); await pause(350);
await evaluate("document.querySelector('#demo').click()");
await evaluate("document.querySelector('#listen').click()"); await pause(350);
const moving = await evaluate("({active:document.querySelector('.acquisition-line').classList.contains('active'),top:parseFloat(document.querySelector('.acquisition-line').style.top),lit:document.querySelectorAll('.timer line.lit').length,samples:document.querySelector('#record-status').textContent})");
check(moving.active && moving.top > 12.5 && moving.lit > 4, `acquisition movement: ${JSON.stringify(moving)}`);
const pausedState = await evaluate("document.querySelector('#pause').click();({active:document.querySelector('.acquisition-line').classList.contains('active'),acquiring:document.querySelector('.timer').classList.contains('acquiring'),record:document.querySelector('#record-status').textContent})");
check(!pausedState.active && !pausedState.acquiring && pausedState.record.includes('paused'), `paused motion: ${JSON.stringify(pausedState)}`);
const pulse = await evaluate("document.querySelector('#finish').click();document.querySelector('#analyse').click();({record:document.querySelector('#record-status').textContent,result:document.querySelector('#result-status').textContent,pulse:document.querySelector('#result-status').classList.contains('candidate-pulse')})");
check(pulse.pulse && pulse.result.includes('Candidate detected'), `candidate analysis pulse: ${JSON.stringify(pulse)}`);
await call('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
await evaluate("document.querySelector('#listen').click();document.querySelector('#analyse').click()");
check(await evaluate("document.querySelector('#record-status').textContent.startsWith('4.0 s') && !document.querySelector('.acquisition-line').classList.contains('active') && !document.querySelector('#result-status').classList.contains('candidate-pulse')"), 'reduced motion endpoint');
console.log('acquisition, pause, candidate pulse and reduced motion passed');
ws.close();
