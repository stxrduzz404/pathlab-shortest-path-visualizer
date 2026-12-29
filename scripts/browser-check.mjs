import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
const endpoint = 'http://127.0.0.1:9227';
const liveUrl = process.env.PATHLAB_TEST_URL;
const base = liveUrl || 'http://127.0.0.1:18089/';
if (!liveUrl) {
  process.env.PORT = '18089';
  await import('./serve.mjs');
}
const sitePath = new URL(base);
const target = await fetch(endpoint + '/json/new?about:blank', {method:'PUT'}).then(r => r.json());
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
let id = 0;
const pending = new Map(), errors = [];
ws.onmessage = ({data}) => {
  const m = JSON.parse(data);
  if (m.id) { const { resolve, reject } = pending.get(m.id); pending.delete(m.id); m.error ? reject(m.error) : resolve(m.result); }
  if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails);
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args);
  if (m.method === 'Network.responseReceived') {
    const { type, response } = m.params;
    if (['Document', 'Script', 'Stylesheet'].includes(type) && response.url.startsWith(sitePath.href) && response.status >= 400) {
      errors.push({ type, url: response.url, status: response.status });
    }
  }
};
function call(method, params = {}) {
  const n = ++id;
  ws.send(JSON.stringify({id:n,method,params}));
  return new Promise((resolve,reject) => pending.set(n,{resolve,reject}));
}
async function evaluate(expression) {
  const r = await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
  if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails));
  return r.result.value;
}
async function waitFor(expression) {
  for (let i = 0; i < 80; i++) {
    if (await evaluate(expression)) return;
    await new Promise(r => setTimeout(r,50));
  }
  throw new Error('等待逾時：'+expression);
}
const click = sel => evaluate(`document.querySelector(${JSON.stringify(sel)}).click()`);
async function route(hash, selector) {
  await evaluate(`location.hash = '${hash}'`);
  await waitFor(`!!document.querySelector(${JSON.stringify(selector)})`);
}
async function screenshot(name) {
  if (liveUrl) return;
  const {data} = await call('Page.captureScreenshot',{format:'png'});
  await writeFile(new URL('../assets/screenshots/'+name+'.png',import.meta.url),Buffer.from(data,'base64'));
}
try {
  await call('Runtime.enable');
  await call('Page.enable');
  await call('Network.enable');
  await call('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false});
  await call('Page.navigate',{url:base});
  await waitFor("!!document.querySelector('.hero')");
  await screenshot('home');
  await route('grid','.grid-map');
  const firstLoad = await evaluate('performance.timeOrigin');
  await call('Page.reload', {ignoreCache:true});
  await waitFor(`performance.timeOrigin !== ${firstLoad} && location.hash === '#grid' && !!document.querySelector('.grid-map')`);
  await evaluate("document.querySelector('[data-index=\"1\"]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))");
  assert.equal(await evaluate("document.querySelector('[data-index=\"1\"]').classList.contains('wall')"),true);
  await click('#run'); await click('#play'); await click('#step');
  assert.equal(await evaluate("+document.querySelector('progress').value > 0"),true);
  await screenshot('grid');
  await click('#stop');
  await route('graph','#graph-svg');
  await evaluate("document.querySelector('#algorithm').value='bellman-ford'; document.querySelector('#algorithm').dispatchEvent(new Event('change'))");
  await click('#run');
  assert.equal(await evaluate("document.querySelector('.metrics div:nth-child(2) b').textContent"),'3');
  await screenshot('graph');
  await route('compare','#compare-run');
  await evaluate("document.querySelector('#compare-mode').value='grid'");
  await click('#compare-run');
  assert.equal(await evaluate("document.querySelectorAll('tbody tr').length"),3);
  await screenshot('compare');
  await route('learn','.load-lesson');
  await route('history','#history-export');
  assert.equal(await evaluate("document.querySelectorAll('tbody tr').length"),2);
  await route('about','#clear-all');
  await click('#theme');
  assert.equal(await evaluate("document.documentElement.dataset.theme"),'light');
  await call('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
  await route('grid','.grid-map');
  assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'),true);
  assert.deepEqual(errors,[]);
  console.log('Chrome：七頁導覽、網格繪製、單步與停止、負邊公認成本、比較、歷史、主題、390px 版面及 Console 通過');
} catch (error) { console.error(await evaluate("document.body?.innerText"), errors); process.exitCode = 1; throw error; } finally { ws.close(); setTimeout(() => process.exit(process.exitCode || 0), 100); }
