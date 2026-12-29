import { createGrid, gridGraph, gridHeuristic } from './core/grid.js';
import { Graph } from './structures/graph.js';
import { validateGrid, validateGraph } from './core/validation.js';
import { randomWalls, branchingMaze } from './core/maze.js';
import { load, save, clearAll, download, csv } from './core/storage.js';
import { runAlgorithm, benchmark, names } from './core/benchmark.js';
import { AnimationPlayer } from './core/animation.js';
import { scenarios } from './data/scenarios.js';
import { algorithmInfo } from './data/algorithm-info.js';
import { $, $$, escapeHtml as esc, message } from './ui/render.js';
import { gridMarkup, paintGrid } from './ui/grid-view.js';
import { graphMarkup } from './ui/graph-editor.js';
import { getCase, caseStudies } from './core/case-study.js';
import { casePage, homeCasePreview } from './ui/case-study-view.js';
import { chartControls, metricChart, heapTree } from './ui/experiment-charts.js';

const defaultGraph = structuredClone(scenarios.find(s => s.name === '負權重有向圖').data);
const state = { compareMode: 'grid', scenario: null, seed: load('seed', 42), grid: createGrid(), graph: defaultGraph, mode: 'grid', tool: 'wall', algorithm: 'dijkstra', result: null, frame: null, path: [], dragging: false, dragNode: null, linkFrom: null, history: load('history', []), comparisons: load('comparisons', []), comparisonArchive: load('comparison-archive', []), theme: load('theme', 'dark'), speed: load('speed', 80) };
try { state.grid = validateGrid(load('grid', state.grid)); } catch { state.grid = createGrid(); }
try { state.graph = validateGraph(load('graph', state.graph)); } catch { state.graph = defaultGraph; }
document.documentElement.dataset.theme = state.theme;
const player = new AnimationPlayer((event, index, total) => { state.frame = event; state.path = index + 1 === total ? state.result?.path || [] : []; updateVisual(); const progress = $('#progress'); if (progress) progress.value = index + 1; const counter = $('#frame-count'); if (counter) counter.textContent = `${index + 1} / ${total}`; }, p => { const play = $('#play'); if (play) play.textContent = p.timer ? '暫停' : p.index >= p.events.length && p.index ? '重播' : p.index ? '繼續' : '開始'; const progress = $('#progress'); if (progress) { progress.max = Math.max(p.events.length, 1); progress.value = p.index; } const count = $('#frame-count'); if (count) count.textContent = `${p.index} / ${p.events.length}`; const timeline = $('#timeline'); if (timeline) { timeline.max = Math.max(p.events.length, 1); timeline.disabled = !p.events.length; timeline.value = Math.max(p.index, 1); } });
player.speed = state.speed;
const app = $('#app');
const page = () => (location.hash.slice(1).split('?')[0] || 'home');
function options(list, selected) { return list.map(([value, text]) => `<option value="${value}" ${selected === value ? 'selected' : ''}>${text}</option>`).join(''); }
function algoSelect() {
  const limits = algorithmLimits(state.mode);
  if (limits[state.algorithm]) state.algorithm = state.mode === 'graph' ? 'bellman-ford' : 'dijkstra';
  return `<select id="algorithm" aria-label="演算法">${Object.entries(names).map(([id, name]) =>
    `<option value="${id}" ${state.algorithm === id ? 'selected' : ''} ${limits[id] ? 'disabled' : ''}>${name}${limits[id] ? '（不適用）' : ''}</option>`
  ).join('')}</select>`;
}
function algorithmLimits(mode) {
  if (mode === 'grid') return state.grid.cells.filter(cell => cell !== 'wall').length > 500
    ? { 'bellman-ford': 'Bellman-Ford 網格上限為 500 個可通行格' } : {};
  if (state.graph.edges.some(edge => edge.weight < 0)) return {
    dijkstra: 'Dijkstra 與 A* 的本站實作要求非負權重', astar: 'Dijkstra 與 A* 的本站實作要求非負權重'
  };
  return {};
}
function labNotice() {
  const reason = Object.values(algorithmLimits(state.mode))[0];
  const baseline = state.mode === 'graph' ? '自由圖形的 A* 與 Greedy 採 h=0。' : '用方向鍵選格，以 Enter 或空白鍵套用工具；可直接拖曳 S 或 G。';
  const negative = state.mode === 'graph' && !state.graph.directed && state.graph.edges.some(e => e.weight < 0);
  return [reason, negative ? '無向負邊可來回重複走，形成負環。' : '', baseline].filter(Boolean).join('。').replaceAll('。。', '。');
}
function scenarioDescription() {
  const scenario = scenarios[state.scenario];
  if (!scenario || scenario.mode !== state.mode) return '';
  const conditions = scenario.mode === 'grid' ? '四方向網格，進入格子時計費'
    : scenario.data.directed ? '有向圖，依箭頭方向通行' : '無向圖，連線雙向皆可通行';
  return `<div class="scenario-note"><strong>${esc(scenario.name)}</strong><p>${esc(scenario.purpose)}</p><dl><dt>使用條件</dt><dd>${conditions}</dd><dt>建議比較</dt><dd>${esc(scenario.recommended)}</dd><dt>預期現象</dt><dd>${esc(scenario.observation)}</dd></dl></div>`;
}
function scenarioSelect(mode) { return `<select id="scenario" aria-label="預設場景"><option value="">選擇預設場景…</option>${scenarios.map((s, i) => `<option value="${i}" ${s.mode !== mode ? 'disabled' : ''}>${esc(s.name)}</option>`).join('')}</select>`; }
function resultsMarkup() { const r = state.result; if (!r) return '<div class="empty">執行演算法後顯示步數、成本與探索統計。</div>'; return `<div class="metrics"><div><b>${r.found ? r.steps : '—'}</b><small>路徑步數</small></div><div><b>${r.found ? r.cost : '—'}</b><small>總成本</small></div><div><b>${r.explored}</b><small>已探索節點</small></div><div><b>${r.relaxations}</b><small>邊鬆弛檢查</small></div></div><p class="status">${esc(statusText(r))}</p>`; }
function statusText(result) {
  const text = ({
    ok: '已找到路徑', unreachable: '終點不可達',
    'negative-cycle': '可達負環影響終點，沒有有限最短路徑',
    'cycle-elsewhere': '已找到最短路徑；可達負環無法影響終點',
    'unreachable-cycle-elsewhere': '終點不可達；圖中另有可達負環'
  })[result.status] || result.status;
  return result.unreachableNegativeCycle ? text + '。另有起點無法到達的負環' : text;
}
function structureMarkup() { const e = state.frame, a = state.algorithm; if (!e) return '<div class="empty">按下開始後，這裡展示真實搜尋事件。</div>'; const kind = a === 'bfs' ? 'Queue · FIFO' : a === 'dfs' ? 'Stack · LIFO' : ['dijkstra','astar','greedy'].includes(a) ? 'Priority Queue / Min Heap' : '邊鬆弛'; const itemText = x => typeof x === 'object' ? `${x.value} (${Number(x.priority).toFixed(1)})` : x; return `<div class="live"><p><strong>目前節點</strong><span>${esc(e.current)}</span></p><p><strong>事件</strong><span>${esc(({visit:'取出並處理', enqueue:'加入候選', push:'推入堆疊', relax:'改善距離', complete:'完成'})[e.type] || e.type)} · ${esc(e.note)}</span></p>${['dijkstra','astar','greedy'].includes(a) ? heapTree(e.frontier) : ''}${a === 'bellman-ford' ? '' : `<p><strong>${kind}</strong> ${e.frontierTotal} 項</p><div class="tokens">${(e.frontier || []).slice(0, 30).map(x => `<span>${esc(itemText(x))}</span>`).join('') || '空'}</div>`}<p><strong>已探索</strong> ${e.explored.length} 個</p><details><summary>距離表</summary><div class="tokens">${e.distance.map(([id, d]) => `<span>${esc(id)}: ${esc(d)}</span>`).join('')}</div></details><details><summary>父節點表</summary><div class="tokens">${e.parent.map(([id, parent]) => `<span>${esc(id)} ← ${esc(parent)}</span>`).join('')}</div></details></div>`; }
function playerMarkup() { return `<div class="playbar"><button id="play" class="primary">開始</button><button id="back-step">上一步</button><button id="step">單步</button><button id="stop">停止</button><button id="replay">重播</button><label>每步間隔（ms）<input id="speed" type="range" min="20" max="500" step="10" value="${state.speed}"></label><progress id="progress" max="${Math.max(player.events.length, 1)}" value="0"></progress><span id="frame-count">0 / ${player.events.length}</span></div><label class="timeline" for="timeline">跳到事件 <input type="range" id="timeline" aria-label="搜尋事件時間軸" min="1" max="${Math.max(player.events.length, 1)}" value="${Math.max(player.index, 1)}" ${player.events.length ? '' : 'disabled'}></label>`; }
function lab(mode) { state.mode = mode; const isGrid = mode === 'grid'; return `<div class="page-head"><div><span class="eyebrow">互動實驗室 / ${isGrid ? '01' : '02'}</span><h1>${isGrid ? '網格路徑實驗室' : '自由圖形編輯器'}</h1><p>${isGrid ? '四方向移動，進入格子的地形成本計入總成本。' : '編輯節點與加權連線，檢查負邊與負環。'}</p></div><div class="tag">${isGrid ? `${state.grid.rows} × ${state.grid.cols}` : `${state.graph.nodes.length} 節點 · ${state.graph.edges.length} 連線`}</div></div><div class="lab-layout"><div class="lab-main"><section class="panel toolbar"><div class="control-row"><label>演算法 ${algoSelect()}</label><button id="run" class="primary">執行搜尋</button>${scenarioSelect(mode)}</div><p class="hint" id="algorithm-notice">${esc(labNotice())}</p><div id="scenario-description">${scenarioDescription()}</div><div class="control-row">${isGrid ? `<label>工具 <select id="tool">${options([['wall','障礙物'],['road','普通道路 · 1'],['grass','草地 · 3'],['mud','泥地 · 5'],['mountain','山地 · 8'],['start','設定起點'],['goal','設定終點']], state.tool)}</select></label><label>列 <input id="rows" type="number" min="5" max="30" value="${state.grid.rows}"></label><label>欄 <input id="cols" type="number" min="5" max="45" value="${state.grid.cols}"></label><button id="resize">調整尺寸</button><label>種子 <input id="seed" type="number" min="1" max="4294967295" value="${state.seed}"></label><button id="random">隨機障礙</button><button id="maze">產生迷宮</button>` : `<label>編輯工具 <select id="tool">${options([['move','拖曳節點'],['add','新增節點'],['link','建立連線'],['start','設定起點'],['goal','設定終點'],['delete','刪除節點 / 連線']], state.tool)}</select></label><label><input id="directed" type="checkbox" ${state.graph.directed ? 'checked' : ''}> 有向圖</label><button id="add-center">新增節點</button><span class="hint">點選或用 Enter 操作節點；拖曳模式支援方向鍵移動。點連線改權重，選刪除工具後可移除。</span>`}</div><div class="control-row"><button id="clear-trace">清除痕跡</button><button id="reset">完整重置</button><button id="save-map">儲存</button><button id="load-map">載入儲存</button><button id="export-json">匯出 JSON</button><button id="import-json">匯入 JSON</button></div></section><section class="panel map-panel"><div class="map-title"><h2>${isGrid ? '地形地圖' : '節點與連線'}</h2><span>起點 S / 終點 G</span></div><div id="map-area" class="map-area">${isGrid ? gridMarkup(state.grid) : graphMarkup(state.graph)}</div><div class="legend"><span>● 起點</span><span>● 終點</span><span>● 待探索</span><span>● 已探索</span><span>● 最終路徑</span>${isGrid ? '<span>■ 障礙物</span>' : ''}<span>◆ 處理中</span></div></section><section class="panel">${playerMarkup()}<div id="lab-results" aria-live="polite">${resultsMarkup()}</div></section></div><aside class="panel structure"><span class="eyebrow">LIVE DATA STRUCTURES</span><h2>資料結構即時視覺化</h2><div id="structure">${structureMarkup()}</div><div class="info-note">Queue 先進先出；Stack 後進先出；Min Heap 依優先值取出最小項。最多顯示 2,499 筆中間事件及一筆完整結果。候選節點和表格以摘要顯示。</div></aside></div><div id="toast" class="toast" role="status"></div>`; }
function toGraph(mode = state.mode) { if (mode === 'grid') return { graph: gridGraph(state.grid), start: state.grid.start, goal: state.grid.goal, heuristic: gridHeuristic(state.grid) }; const data = state.graph, graph = new Graph(data.directed); for (const n of data.nodes) graph.addNode(n.id, n); for (const e of data.edges) graph.addEdge(e.from, e.to, e.weight); return { graph, start: data.start, goal: data.goal, heuristic: () => 0 }; }
function invalidate(edited = false) {
  state.result = null;
  state.frame = null;
  state.path = [];
  if (edited) state.scenario = null;
  player.stop();
  const results = $('#lab-results');
  if (results) results.innerHTML = resultsMarkup();
  if (edited && $('#scenario-description')) $('#scenario-description').innerHTML = '';
}
function persistMap(mode = state.mode) { if (!save(mode, state[mode])) message('無法儲存目前地圖，請匯出 JSON 備份', true); }
function updateVisual() { if (page() === 'grid') paintGrid(state.grid, state.frame, state.path); else if (page() === 'graph') $('#map-area').innerHTML = graphMarkup(state.graph, state.frame, state.path, state.result); const target = $('#structure'); if (target) { const open = [...target.querySelectorAll('details')].map(detail => detail.open); target.innerHTML = structureMarkup(); [...target.querySelectorAll('details')].forEach((detail, index) => detail.open = open[index] || false); } }
function run(autoPlay = true) { try { invalidate(); const { graph, start, goal, heuristic } = toGraph(); if (state.mode === 'grid' && state.algorithm === 'bellman-ford' && graph.nodes.size > 500) throw new Error('Bellman-Ford 網格限制 500 個可通行節點，請縮小地圖'); const before = performance.now(); const result = runAlgorithm(state.algorithm, graph, start, goal, heuristic); result.ms = performance.now() - before; state.result = result; state.path = []; player.load(result.events); const entry = { date: new Date().toISOString(), mode: state.mode, algorithm: state.algorithm, status: result.status, steps: result.steps, cost: result.cost, explored: result.explored, ms: result.ms }; state.history.unshift(entry); state.history = state.history.slice(0, 100); if (!save('history', state.history)) message('本機儲存空間不足，請到歷史頁清理紀錄', true); render(); player.load(result.events); if (autoPlay) player.play(); } catch (error) { message(error.message, true); } }
function render() { const route = page(); player.pause(); state.frame = null; if (route === 'grid' || route === 'graph') { if (state.mode !== route) { state.mode = route; state.tool = route === 'grid' ? 'wall' : 'move'; invalidate(); } app.innerHTML = lab(route); bindLab(); updateVisual(); } else if (route === 'home') app.innerHTML = home(); else if (route === 'compare') { app.innerHTML = comparePage(); bindCompare(); } else if (route === 'cases') { const id = new URLSearchParams(location.hash.split('?')[1]).get('id'); app.innerHTML = casePage(getCase(id) || caseStudies[0]); $('#open-case-lab').onclick = event => { event.preventDefault(); loadScenario(Number(event.currentTarget.dataset.scene), event.currentTarget.dataset.algorithm); }; } else if (route === 'learn') { app.innerHTML = learnPage(); bindLearn(); } else if (route === 'history') { app.innerHTML = historyPage(); bindHistory(); } else if (route === 'about') { app.innerHTML = aboutPage(); bindAbout(); } else { location.hash = '#home'; return; } $$('.top nav a').forEach(a => a.classList.toggle('active', a.hash === `#${route}`)); }
function home() { return `<section class="hero hero-rich"><div><span class="eyebrow">DATA STRUCTURES / INTERACTIVE EXPLORATION</span><h1>看見每一步，<br><em>理解最短路徑。</em></h1><p>導航、物流與網路封包都需要在限制與成本之間選路。PathLab 讓你改變地圖，觀察演算法如何選擇下一個節點，以及資料結構如何影響搜尋順序。</p><div class="actions"><a class="button primary" href="#grid">進入網格實驗室 →</a><a class="button" href="#cases">案例研究室</a></div><div class="hero-stats"><div><b>06</b><span>種搜尋演算法</span></div><div><b>02</b><span>種實驗模式</span></div><div><b>${scenarios.length}</b><span>個預設場景</span></div></div></div>${homeCasePreview()}</section><section class="section"><span class="eyebrow">研究問題</span><h2>最少步數，等於最低成本嗎？</h2><div class="cards"><article class="card"><span>01 / EXPLORE</span><h3>畫出你的問題</h3><p>在網格設定障礙與地形，或在自由圖形編輯有向邊、權重與負成本。</p></article><article class="card"><span>02 / OBSERVE</span><h3>追蹤資料結構</h3><p>逐步觀察 Queue、Stack、Priority Queue、距離表與父節點表的實際變化。</p></article><article class="card"><span>03 / COMPARE</span><h3>用實驗驗證</h3><p>固定地圖與起終點，比較路徑成本、探索數與純演算法執行時間。</p></article></div></section><section class="section split"><div><span class="eyebrow">核心觀念</span><h2>搜尋順序由資料結構決定</h2><p>Graph 使用 Adjacency List 保存相鄰節點。BFS 用 Queue 逐層探索，DFS 用 Stack 深入分支。Dijkstra 與 A* 用 Min Heap 維護優先順序。Bellman-Ford 反覆鬆弛所有邊，能處理負權重。</p></div><a class="button" href="#learn">閱讀演算法教學 →</a></section>`; }
function comparePage() { return `<div class="page-head"><div><span class="eyebrow">EXPERIMENT / 03</span><h1>演算法效能比較</h1><p>在目前網格或圖形的相同條件下測試。預熱一次後取多次計時中位數。</p></div></div><section class="panel"><div class="control-row"><label>實驗資料 <select id="compare-mode">${options([['grid','目前網格'],['graph','目前自由圖形']], state.compareMode)}</select></label><label>重複次數 <input id="repeats" type="number" min="1" max="30" value="5"></label><button id="compare-run" class="primary">執行比較</button><button id="compare-export">匯出 CSV</button></div><div class="checks">${Object.entries(names).map(([id, name]) => `<label><input type="checkbox" class="algo-check" value="${id}" ${['bfs','dijkstra','astar'].includes(id) ? 'checked' : ''}> ${name}</label>`).join('')}</div><div class="comparison-archive"><label>比較紀錄 <select id="compare-archive">${archiveOptions()}</select></label></div><p class="hint" id="compare-notice"></p><p class="hint">已探索為實際處理的不同節點；Bellman-Ford 以掃描中有已知距離的邊起點計。鬆弛檢查為主搜尋輪中的檢查數。操作數為候選加入（起點除外）及取出次數，Bellman-Ford 則為主搜尋輪成功改善次數。計時不含動畫與畫面渲染；數值受瀏覽器、硬體與 JavaScript 環境影響。</p></section><section class="panel"><h2>實測結果</h2><div id="comparison-results">${comparisonMarkup()}</div></section><div id="toast" class="toast" role="status"></div>`; }
function comparisonMarkup() { const rows = state.comparisons; if (!rows.length) return '<div class="empty">選擇演算法後執行比較。</div>'; return `<div class="table-wrap"><table><thead><tr><th>演算法</th><th>結果</th><th>步數</th><th>成本</th><th>探索節點</th><th>鬆弛檢查</th><th>操作數</th><th>中位數 ms</th><th>理論複雜度</th><th>最佳解條件</th></tr></thead><tbody>${rows.map(r => `<tr><td>${esc(names[r.algorithm])}</td><td>${esc(statusText(r))}</td><td>${r.steps ?? '—'}</td><td>${r.cost ?? '—'}</td><td>${r.explored}</td><td>${r.relaxations}</td><td>${r.operations ?? '—'}</td><td>${r.ms.toFixed(3)}</td><td>${esc(algorithmInfo.find(a => a.id === r.algorithm)?.complexity)}</td><td>${esc(algorithmInfo.find(a => a.id === r.algorithm)?.guarantee)}</td></tr>`).join('')}</tbody></table></div>${chartControls(rows)}`; }
function learnPage() { return `<div class="page-head"><div><span class="eyebrow">LEARNING CENTER / 04</span><h1>演算法教學中心</h1><p>從資料結構理解搜尋順序，再到最佳解成立條件。</p></div></div><section class="panel"><div class="tabs">${algorithmInfo.map((a, i) => `<button class="learn-tab ${i === 0 ? 'active' : ''}" data-id="${a.id}">${esc(names[a.id])}</button>`).join('')}</div><div id="lesson">${lessonMarkup(algorithmInfo[0])}</div></section><section class="section"><h2>資料結構的分工</h2><p>Graph 是節點與邊的模型，Adjacency List 保存每個節點的鄰居。Set 記錄已訪問節點。距離表儲存目前已知成本，父節點表用來回溯路徑。Queue 與 Stack 分別控制 BFS、DFS 的順序；Priority Queue 以 Min Heap 實作，供 Dijkstra、A* 與 Greedy 取出最高優先的候選節點。</p></section>`; }
function lessonMarkup(a) { return `<div class="lesson"><span class="eyebrow">${esc(a.structure)}</span><h2>${esc(a.name)}</h2><div class="lesson-grid"><div><h3>基本原理與白話說明</h3><p>${esc(a.idea)}</p><h3>運作流程</h3><p>${esc(a.flow)}</p><h3>主要程式邏輯 / 虛擬碼</h3><pre>${esc(a.code)}</pre></div><div><h3>複雜度</h3><p>${esc(a.complexity)}</p><h3>優點</h3><p>${esc(a.good)}</p><h3>限制</h3><p>${esc(a.bad)}</p><h3>最佳解保證條件</h3><p>${esc(a.guarantee)}</p><h3>適用情境與實際應用</h3><p>${esc(a.use)}</p><button class="primary load-lesson" data-scene="${esc(a.scene)}" data-algorithm="${a.id}">載入互動案例 →</button></div></div></div>`; }
function historyPage() { return `<div class="page-head"><div><span class="eyebrow">LOCAL RECORDS / 05</span><h1>實驗歷史紀錄</h1><p>紀錄保存在這台裝置的 LocalStorage。</p></div></div><section class="panel"><div class="control-row"><button id="history-export">匯出實驗 CSV</button><button id="history-clear" class="danger">清除歷史</button></div><div class="table-wrap"><table><thead><tr><th>時間</th><th>模式</th><th>演算法</th><th>結果</th><th>步數</th><th>成本</th><th>探索</th><th>ms</th></tr></thead><tbody>${state.history.map(r => `<tr><td>${esc(new Date(r.date).toLocaleString('zh-TW'))}</td><td>${esc(r.mode)}</td><td>${esc(names[r.algorithm])}</td><td>${esc(r.status)}</td><td>${r.steps ?? '—'}</td><td>${r.cost ?? '—'}</td><td>${r.explored}</td><td>${r.ms.toFixed(3)}</td></tr>`).join('')}</tbody></table></div>${state.history.length ? '' : '<div class="empty">尚無實驗紀錄。</div>'}</section><div id="toast" class="toast" role="status"></div>`; }
function aboutPage() { return `<div class="page-head"><div><span class="eyebrow">ABOUT / 06</span><h1>關於 PathLab</h1><p>資料結構課程期末專題，以互動實驗解釋搜尋演算法。</p></div></div><div class="cards"><article class="card"><h2>研究動機</h2><p>現實中的路徑有障礙、地形成本與方向限制。不同演算法選擇節點的規則不同，最少步數也不一定等於最低成本。</p></article><article class="card"><h2>設計方法</h2><p>使用原生 JavaScript 模組、自行實作核心資料結構與演算法。所有搜尋都在瀏覽器本機完成，不需登入或外部 API。</p></article><article class="card"><h2>使用限制</h2><p>自由圖形的 A* 採 h=0；其排序原理等同 Dijkstra。Greedy 在自由圖形缺乏幾何啟發資訊。大型 Bellman-Ford 網格限制 500 個可通行節點。</p></article></div><section class="panel section"><h2>資料與隱私</h2><p>地圖、主題、速度與紀錄僅存於瀏覽器。匯出檔案由你自行保存。</p><button id="clear-all" class="danger">清除所有本機資料</button></section><div id="toast" class="toast" role="status"></div>`; }
function loadScenario(index, algorithm) {
  const scenario = scenarios[index];
  if (!scenario) return;
  if (scenario.mode === 'grid') state.grid = scenario.make();
  else state.graph = structuredClone(scenario.data);
  persistMap(scenario.mode);
  invalidate();
  state.scenario = index;
  if (algorithm) state.algorithm = algorithm;
  if (page() === scenario.mode) render();
  else location.hash = `#${scenario.mode}`;
}
function bindLab() { $('#algorithm').onchange = e => { invalidate(); state.algorithm = e.target.value; updateVisual(); }; $('#scenario').onchange = e => { if (e.target.value !== '') loadScenario(Number(e.target.value)); }; $('#tool').onchange = e => { state.tool = e.target.value; state.linkFrom = null; }; $('#run').onclick = run; $('#play').onclick = () => { if (!player.events.length) run(); else if (player.timer) player.pause(); else player.play(); }; $('#timeline').oninput = event => player.seek(Number(event.target.value)); $('#back-step').onclick = () => player.seek(player.index - 1); $('#step').onclick = () => { if (!player.events.length) run(false); player.pause(); player.step(); }; $('#stop').onclick = () => { player.stop(); state.frame = null; state.path = []; updateVisual(); }; $('#replay').onclick = () => { if (!player.events.length) run(); else player.replay(); }; $('#speed').oninput = e => { state.speed = Number(e.target.value); player.setSpeed(state.speed); save('speed', state.speed); }; $('#clear-trace').onclick = () => { invalidate(); render(); }; $('#reset').onclick = () => { invalidate(); if (state.mode === 'grid') state.grid = createGrid(state.grid.rows, state.grid.cols); else state.graph = structuredClone(defaultGraph); persistMap(); render(); }; $('#save-map').onclick = () => message(save(`saved-${state.mode}`, state[state.mode]) ? '地圖已儲存到本機' : '本機儲存空間不足', !load(`saved-${state.mode}`, null)); $('#load-map').onclick = () => { try { const data = load(`saved-${state.mode}`, null); if (!data) throw new Error('尚無已儲存地圖'); state[state.mode] = state.mode === 'grid' ? validateGrid(data) : validateGraph(data); invalidate(); render(); message('已載入儲存地圖'); } catch (error) { message(error.message, true); } }; $('#export-json').onclick = () => download(`pathlab-${state.mode}.json`, JSON.stringify(state[state.mode], null, 2)); $('#import-json').onclick = () => { const input = $('#file-input'); input.value = ''; input.onchange = async () => { try { const file = input.files[0]; if (!file || file.size > 2_000_000) throw new Error('檔案不存在或超過 2 MB'); const data = JSON.parse(await file.text()); state[state.mode] = state.mode === 'grid' ? validateGrid(data) : validateGraph(data); invalidate(); persistMap(); render(); message('匯入成功'); } catch (error) { message(`匯入失敗：${error.message}`, true); } }; input.click(); }; if (state.mode === 'grid') bindGrid(); else bindGraph(); }
function bindGrid() {
  const area = $('#map-area');
  const grid = state.grid;
  let activePointer = null;
  let dragTool = null;
  let changed = false;
  const apply = (index, tool) => {
    if (tool === 'start' || tool === 'goal') {
      if (grid.cells[index] === 'wall' || grid[tool] === index) return;
      grid[tool] = index;
    } else {
      if (index === grid.start || index === grid.goal || grid.cells[index] === tool) return;
      grid.cells[index] = tool;
    }
    changed = true;
    invalidate(true);
    paintGrid(grid);
  };
  area.onpointerdown = event => {
    const cell = event.target.closest('.cell');
    if (!cell || activePointer !== null || (event.button !== 0 && event.button !== undefined)) return;
    const index = Number(cell.dataset.index);
    activePointer = event.pointerId;
    dragTool = index === grid.start ? 'start' : index === grid.goal ? 'goal' : state.tool;
    if (event.isTrusted) area.setPointerCapture(event.pointerId);
    apply(index, dragTool);
  };
  area.onpointermove = event => {
    if (activePointer !== event.pointerId) return;
    const cell = document.elementFromPoint(event.clientX, event.clientY)?.closest('.cell');
    if (cell && area.contains(cell)) apply(Number(cell.dataset.index), dragTool);
  };
  const finish = () => {
    if (changed) persistMap();
    changed = false;
    activePointer = null;
    dragTool = null;
  };
  area.onpointerup = finish;
  area.onpointercancel = finish;
  area.onclick = event => {
    const cell = event.target.closest('.cell');
    if (!cell || event.detail !== 0) return;
    apply(Number(cell.dataset.index), state.tool);
    finish();
  };
  area.onfocusin = event => {
    const cell = event.target.closest('.cell');
    if (!cell) return;
    const old = $('.cell[tabindex="0"]', area);
    if (old) old.tabIndex = -1;
    cell.tabIndex = 0;
  };
  area.onkeydown = event => {
    const cell = event.target.closest('.cell');
    const steps = { ArrowUp: -grid.cols, ArrowDown: grid.cols, ArrowLeft: -1, ArrowRight: 1 };
    if (!cell || !Object.hasOwn(steps, event.key)) return;
    event.preventDefault();
    const index = Number(cell.dataset.index);
    if ((event.key === 'ArrowLeft' && index % grid.cols === 0) ||
        (event.key === 'ArrowRight' && index % grid.cols === grid.cols - 1)) return;
    $(`[data-index="${index + steps[event.key]}"]`, area)?.focus();
  };
  $('#resize').onclick = () => {
    try {
      state.grid = createGrid(Number($('#rows').value), Number($('#cols').value));
      invalidate(true);
      persistMap();
      render();
    } catch (error) { message(error.message, true); }
  };
  const generate = (generator, text) => {
    const seed = Number($('#seed').value);
    if (!Number.isInteger(seed) || seed < 1 || seed > 4294967295) return message('請輸入 1 至 4294967295 的整數種子', true);
    state.seed = seed;
    save('seed', seed);
    generator(grid, seed);
    invalidate(true);
    persistMap();
    render();
    message(`${text}，種子 ${seed}`);
  };
  $('#random').onclick = () => generate(randomWalls, '已產生隨機障礙');
  $('#maze').onclick = () => generate(branchingMaze, '已產生分岔迷宮');
}
function bindGraph() {
  const area = $('#map-area');
  const data = state.graph;
  let drag = null;
  const refresh = () => {
    invalidate(true);
    persistMap();
    updateVisual();
    const select = $('#algorithm');
    select.outerHTML = algoSelect();
    $('#algorithm').onchange = event => { invalidate(); state.algorithm = event.target.value; updateVisual(); };
    $('#algorithm-notice').textContent = labNotice();
    $('.page-head .tag').textContent = `${data.nodes.length} 節點 · ${data.edges.length} 連線`;
  };
  const coordinates = event => {
    const svg = $('#graph-svg');
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(svg.getScreenCTM().inverse());
    return { x: Math.max(35, Math.min(965, point.x)), y: Math.max(50, Math.min(600, point.y)) };
  };
  const editWeight = previous => {
    const input = prompt('輸入有限權重（−100000 至 100000）', String(previous));
    if (input === null) return null;
    const weight = Number(input);
    if (!input.trim() || !Number.isFinite(weight) || Math.abs(weight) > 100000) {
      message('請輸入 −100000 至 100000 的有限數值', true);
      return null;
    }
    return weight;
  };
  const editNode = id => {
    if (state.tool === 'link') {
      if (!state.linkFrom) {
        state.linkFrom = id;
        message(`已選擇 ${id}，請指定終點；再次選同一節點可建立自環`);
        return;
      }
      const from = state.linkFrom;
      state.linkFrom = null;
      if (data.edges.length >= 1000 || data.edges.some(edge =>
        (edge.from === from && edge.to === id) || (!data.directed && edge.from === id && edge.to === from))) {
        message('連線已存在或達到上限', true);
        return;
      }
      const weight = editWeight(1);
      if (weight === null) return;
      data.edges.push({ from, to: id, weight });
    } else if (state.tool === 'start' || state.tool === 'goal') {
      data[state.tool] = id;
    } else if (state.tool === 'delete') {
      if (data.nodes.length <= 1) return message('至少保留一個節點', true);
      data.nodes = data.nodes.filter(node => node.id !== id);
      data.edges = data.edges.filter(edge => edge.from !== id && edge.to !== id);
      if (data.start === id) data.start = data.nodes[0].id;
      if (data.goal === id) data.goal = data.nodes.at(-1).id;
    } else return;
    refresh();
  };
  const editEdge = index => {
    if (state.tool === 'delete') data.edges.splice(index, 1);
    else {
      const edge = data.edges[index];
      const weight = editWeight(edge.weight);
      if (weight === null) return;
      edge.weight = weight;
    }
    refresh();
  };
  area.onpointerdown = event => {
    if (event.button !== 0) return;
    const id = event.target.closest('[data-node]')?.dataset.node;
    const edge = event.target.closest('[data-edge]');
    if (id && state.tool === 'move') {
      invalidate(true);
      drag = id;
      area.setPointerCapture(event.pointerId);
    } else if (id) editNode(id);
    else if (edge) editEdge(Number(edge.dataset.edge));
    else if (state.tool === 'add') addNode(coordinates(event));
  };
  const addNode = position => {
    if (data.nodes.length >= 120) return message('最多 120 個節點', true);
    let next = 1;
    const existing = new Set(data.nodes.map(node => node.id));
    while (existing.has(`N${next}`)) next++;
    data.nodes.push({ id: `N${next}`, ...position });
    refresh();
  };
  $('#add-center').onclick = () => addNode({ x: 480 + data.nodes.length % 6 * 30, y: 300 + data.nodes.length % 5 * 30 });
  area.onpointermove = event => {
    if (!drag) return;
    Object.assign(data.nodes.find(node => node.id === drag), coordinates(event));
    area.innerHTML = graphMarkup(data);
  };
  const finishDrag = () => {
    if (!drag) return;
    drag = null;
    refresh();
  };
  area.onpointerup = finishDrag;
  area.onpointercancel = finishDrag;
  area.onkeydown = event => {
    const id = event.target.closest('[data-node]')?.dataset.node;
    const edge = event.target.closest('[data-edge]');
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (id) editNode(id);
      else if (edge) editEdge(Number(edge.dataset.edge));
    }
    const deltas = { ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, -10], ArrowDown: [0, 10] };
    if (!id || state.tool !== 'move' || !Object.hasOwn(deltas, event.key)) return;
    event.preventDefault();
    const [x, y] = deltas[event.key];
    const node = data.nodes.find(item => item.id === id);
    node.x = Math.max(35, Math.min(965, node.x + x));
    node.y = Math.max(50, Math.min(600, node.y + y));
    refresh();
    $(`[data-node="${id}"]`, area)?.focus();
  };
  $('#directed').onchange = event => {
    const next = event.target.checked;
    if (!next) {
      const keys = data.edges.map(edge => [edge.from, edge.to].sort().join(':'));
      if (new Set(keys).size !== keys.length) {
        event.target.checked = true;
        return message('請先移除反向重複邊，再轉成無向圖', true);
      }
    }
    data.directed = next;
    refresh();
  };
}
function bindCompare() {
  const modeControl = $('#compare-mode');
  $('#comparison-results').onchange = event => { if (event.target.id === 'chart-metric') $('#metric-chart').innerHTML = metricChart(state.comparisons, event.target.value); };
  const selectAllowed = () => {
    const limits = algorithmLimits(modeControl.value);
    for (const box of $$('.algo-check')) {
      box.disabled = Boolean(limits[box.value]);

    }
    $('#compare-notice').textContent = Object.values(limits)[0] || '所有演算法皆可使用';
  };
  modeControl.onchange = () => { state.compareMode = modeControl.value; selectAllowed(); };
  selectAllowed();
  $('#compare-run').onclick = () => {
    const chosen = $$('.algo-check:checked').filter(box => !box.disabled).map(box => box.value);
    const repeats = Number($('#repeats').value);
    const mode = modeControl.value;
    if (chosen.length < 2 || !Number.isInteger(repeats) || repeats < 1 || repeats > 30) {
      return message('請選至少兩種演算法，重複次數為 1–30', true);
    }
    try {
      const { graph, start, goal, heuristic } = toGraph(mode);
      state.comparisons = benchmark(chosen, graph, start, goal, heuristic, repeats);
      state.comparisonArchive.unshift({
        date: new Date().toISOString(), mode, start, goal, nodes: graph.nodes.size,
        rows: state.comparisons
      });
      state.comparisonArchive = state.comparisonArchive.slice(0, 12);
      if (!save('comparison-archive', state.comparisonArchive) || !save('comparisons', state.comparisons)) {
        message('本機儲存空間不足，請先匯出 CSV', true);
      }
      $('#comparison-results').innerHTML = comparisonMarkup();
      $('#compare-archive').innerHTML = archiveOptions();
    } catch (error) { message(error.message, true); }
  };
  $('#compare-archive').onchange = event => {
    const saved = state.comparisonArchive[Number(event.target.value)];
    if (!saved || event.target.value === '') return;
    state.comparisons = saved.rows;
    $('#comparison-results').innerHTML = comparisonMarkup();
  };
  $('#compare-export').onclick = () => {
    if (!state.comparisons.length) return message('尚無比較結果', true);
    download('pathlab-comparison.csv', csv([
      ['演算法', '結果', '步數', '成本', '探索數', '鬆弛檢查', '操作數', '中位數ms', '樣本序號', '樣本ms'],
      ...state.comparisons.flatMap(row => (row.samples || [row.ms]).map((sample, index) =>
        [names[row.algorithm], statusText(row), row.steps, row.cost, row.explored, row.relaxations, row.operations, row.ms, index + 1, sample]
      ))
    ]), 'text/csv');
  };
}
function archiveOptions() {
  return '<option value="">選取比較紀錄…</option>' + state.comparisonArchive.map((entry, index) =>
    `<option value="${index}">${esc(new Date(entry.date).toLocaleString('zh-TW'))} · ${entry.mode === 'grid' ? '網格' : '自由圖形'} · ${esc(entry.start)} → ${esc(entry.goal)} · ${entry.nodes} 節點</option>`
  ).join('');
}
function bindLearn() { $$('.learn-tab').forEach(tab => tab.onclick = () => { $$('.learn-tab').forEach(t => t.classList.toggle('active', t === tab)); $('#lesson').innerHTML = lessonMarkup(algorithmInfo.find(a => a.id === tab.dataset.id)); bindLessonButton(); }); bindLessonButton(); }
function bindLessonButton() { $('.load-lesson').onclick = e => loadScenario(scenarios.findIndex(s => s.name === e.currentTarget.dataset.scene), e.currentTarget.dataset.algorithm); }
function bindHistory() { $('#history-export').onclick = () => download('pathlab-history.csv', csv([['時間','模式','演算法','結果','步數','成本','探索節點','ms'], ...state.history.map(r => [r.date, r.mode, names[r.algorithm], r.status, r.steps, r.cost, r.explored, r.ms])]), 'text/csv'); $('#history-clear').onclick = () => { if (!confirm('確定清除所有實驗歷史？')) return; state.history = []; save('history', []); render(); }; }
function bindAbout() { $('#clear-all').onclick = () => { if (!confirm('確定清除 PathLab 所有本機資料？此操作無法復原。')) return; clearAll(); state.history = []; state.comparisons = []; state.comparisonArchive = []; state.grid = createGrid(); state.graph = structuredClone(defaultGraph); state.scenario = null; state.seed = 42; state.speed = 80; player.setSpeed(80); state.theme = 'dark'; document.documentElement.dataset.theme = 'dark'; message('本機資料已清除'); }; }
$('#theme').onclick = () => { state.theme = state.theme === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.theme = state.theme; save('theme', state.theme); };
window.addEventListener('hashchange', render);
render();
