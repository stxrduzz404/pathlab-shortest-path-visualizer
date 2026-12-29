import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const endpoint = 'http://127.0.0.1:9227';
const liveUrl = process.env.PATHLAB_TEST_URL;
const base = liveUrl || 'http://127.0.0.1:18089/';
if (!liveUrl) {
  process.env.PORT = '18089';
  await import('./serve.mjs');
}
const sitePath = new URL(base);
const transfers = await mkdtemp(join(tmpdir(), 'pathlab-browser-'));
const downloads = join(transfers, 'downloads');
await mkdir(downloads);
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
async function downloaded(name) {
  for (let i = 0; i < 80; i++) {
    try { return await readFile(join(downloads, name), 'utf8'); }
    catch (error) { if (error.code !== 'ENOENT') throw error; }
    await new Promise(resolve => setTimeout(resolve, 50));
  }
  throw new Error('下載未完成：' + name);
}
async function importGridFile(file) {
  const { root } = await call('DOM.getDocument');
  const { nodeId } = await call('DOM.querySelector', { nodeId: root.nodeId, selector: '#file-input' });
  await call('DOM.setFileInputFiles', { nodeId, files: [file] });
}
async function select(selector, value) {
  await evaluate(`(() => { const control = document.querySelector(${JSON.stringify(selector)}); control.value = ${JSON.stringify(value)}; control.dispatchEvent(new Event('change', {bubbles:true})); })()`);
}
try {
  await call('Runtime.enable');
  await call('Page.enable');
  await call('Network.enable');
  await call('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: downloads });
  await call('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false});
  await call('Page.navigate',{url:base});
  await waitFor("!!document.querySelector('.hero')");
  await screenshot('home');
  await route('cases?id=terrain','.case-result');
  assert.deepEqual(await evaluate("[...document.querySelectorAll('.case-metrics dd')].map(x => x.textContent)"), ['8','57','36','10','10','42']);
  await screenshot('cases');
  await route('cases?id=cycle','.case-result');
  await waitFor("document.querySelector('.case-brief h2').textContent.includes('負環')");
  assert.match(await evaluate("document.querySelectorAll('.case-result')[1].textContent"), /沒有有限最短成本/);
  await screenshot('case-cycle');
  await route('grid','.grid-map');
  const firstLoad = await evaluate('performance.timeOrigin');
  await call('Page.reload', {ignoreCache:true});
  await waitFor(`performance.timeOrigin !== ${firstLoad} && location.hash === '#grid' && !!document.querySelector('.grid-map')`);
  await evaluate("document.querySelector('[data-index=\"1\"]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))");
  assert.equal(await evaluate("document.querySelector('[data-index=\"1\"]').classList.contains('wall')"),true);
  await click('#run'); await click('#play'); await click('#step');
  assert.equal(await evaluate("+document.querySelector('progress').value > 0"),true);
  await evaluate("document.querySelector('#timeline').value=20;document.querySelector('#timeline').dispatchEvent(new Event('input'))");
  assert.equal(await evaluate("+document.querySelector('progress').value"),20);
  assert.ok(await evaluate("!!document.querySelector('.heap-tree')"));
  await click('#back-step');
  assert.equal(await evaluate("+document.querySelector('progress').value"),19);
  await screenshot('grid');
  await click('#stop');
  await route('graph','#graph-svg');
  await evaluate("document.querySelector('#algorithm').value='bellman-ford'; document.querySelector('#algorithm').dispatchEvent(new Event('change'))");
  await click('#run');
  assert.equal(await evaluate("document.querySelector('.metrics div:nth-child(2) b').textContent"),'3');
  await screenshot('graph');
  await route('compare','#compare-run');
  await select('#compare-mode','grid');
  await click('#compare-run');
  assert.equal(await evaluate("document.querySelectorAll('#comparison-results > .table-wrap tbody tr').length"),3);
  await select('#chart-metric','cost');
  assert.match(await evaluate("document.querySelector('#metric-chart [aria-label]').getAttribute('aria-label')"), /路徑總成本/);
  await evaluate("document.querySelector('.sample-summary').open = true");
  await screenshot('compare');
  await route('learn','.load-lesson');
  await route('history','#history-export');
  assert.equal(await evaluate("document.querySelectorAll('tbody tr').length"),2);
  await route('about','#clear-all');
  await click('#theme');
  assert.equal(await evaluate("document.documentElement.dataset.theme"),'light');
  await route('grid','.grid-map');
  await click('#export-json');
  const exported = JSON.parse(await downloaded('pathlab-grid.json'));
  assert.equal(exported.schemaVersion, 1);
  assert.equal(exported.cells[1], 'wall');
  await evaluate("document.querySelector('#file-input').click = () => {}");
  await click('#import-json');
  const valid = join(transfers, 'roundtrip.json');
  exported.start = 2;
  await writeFile(valid, JSON.stringify(exported), 'utf8');
  await importGridFile(valid);
  await waitFor("document.querySelector('[data-index=\"2\"]').classList.contains('start')");
  await click('#import-json');
  const invalid = join(transfers, 'invalid.json');
  await writeFile(invalid, '{bad}', 'utf8');
  await importGridFile(invalid);
  await waitFor("document.querySelector('#toast').textContent.includes('匯入失敗')");
  await evaluate(`document.querySelector('[data-index="2"]').focus()`);
  await call('Input.dispatchKeyEvent', { type:'keyDown', key:'ArrowRight', code:'ArrowRight' });
  await call('Input.dispatchKeyEvent', { type:'keyUp', key:'ArrowRight', code:'ArrowRight' });
  assert.equal(await evaluate('document.activeElement.dataset.index'), '3');
  const point = await evaluate(`[2,3].map(index => { const r = document.querySelector('[data-index="' + index + '"]').getBoundingClientRect(); return {x:(r.x+r.width/2),y:(r.y+r.height/2)}; })`);
  await call('Input.dispatchMouseEvent', { type:'mousePressed', button:'left', buttons:1, clickCount:1, ...point[0] });
  await call('Input.dispatchMouseEvent', { type:'mouseMoved', button:'left', buttons:1, ...point[1] });
  await call('Input.dispatchMouseEvent', { type:'mouseReleased', button:'left', buttons:0, clickCount:1, ...point[1] });
  assert.equal(await evaluate("document.querySelector('.cell.start').dataset.index"), '3');
  await route('graph','#graph-svg');
  assert.equal(await evaluate("document.querySelector('#algorithm option[value=dijkstra]').disabled"), true);
  const oldNodes = await evaluate("document.querySelectorAll('.node').length");
  await click('#add-center');
  assert.equal(await evaluate("document.querySelectorAll('.node').length"), oldNodes + 1);
  await select('#tool','delete');
  await evaluate("document.querySelector('[data-node=N1]').focus()");
  await call('Input.dispatchKeyEvent', { type:'keyDown', key:'Enter', code:'Enter' });
  await call('Input.dispatchKeyEvent', { type:'keyUp', key:'Enter', code:'Enter' });
  assert.equal(await evaluate("document.querySelectorAll('.node').length"), oldNodes);
  await route('compare','#compare-run');
  await click('#compare-export');
  assert.match(await downloaded('pathlab-comparison.csv'), /樣本序號/);
  assert.ok(await evaluate("document.querySelector('#compare-archive').options.length > 1"));
  await call('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
  await route('grid','.grid-map');
  assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'),true);
  assert.deepEqual(errors,[]);
  console.log('Chrome：八頁、案例雙畫面與負環、事件時間軸、堆積圖、指標圖表、JSON 往返、390px 版面及 Console 通過');
} catch (error) { console.error(await evaluate("document.body?.innerText"), errors); process.exitCode = 1; throw error; } finally {
  await call('Browser.setDownloadBehavior', { behavior: 'default' });
  ws.close();
  await rm(transfers, { recursive: true, force: true, maxRetries: 8, retryDelay: 150 });
  setTimeout(() => process.exit(process.exitCode || 0), 100);
}
