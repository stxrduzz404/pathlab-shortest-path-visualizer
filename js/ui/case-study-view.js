import { caseStudies, evaluateCase } from '../core/case-study.js';
import { names } from '../core/benchmark.js';
import { graphMarkup } from './graph-editor.js';
import { escapeHtml as esc } from './render.js';

export function miniatureGrid(grid, path = []) {
  const { cols, rows } = grid;
  const points = path.map(id => `${Number(id) % cols + .5},${Math.floor(Number(id) / cols) + .5}`);
  const end = (index, label, cls) => `<text class="mini-end ${cls}" x="${index % cols + .5}" y="${Math.floor(index / cols) + .70}">${label}</text>`;
  return `<svg class="mini-grid" viewBox="0 0 ${cols} ${rows}" role="img" aria-label="網格地形與找到的路徑">
    ${grid.cells.map((terrain, index) => `<rect class="${terrain}" x="${index % cols + .035}" y="${Math.floor(index / cols) + .035}" width=".93" height=".93" rx=".07"/>`).join('')}
    ${points.length ? `<polyline points="${points.join(' ')}"/>` : ''}
    ${end(grid.start, 'S', 'start')}${end(grid.goal, 'G', 'goal')}
  </svg>`;
}

function resultCard(scene, data, result, side) {
  const status = result.affectsGoal ? '終點受負環影響，沒有有限最短成本'
    : result.found ? '找到可行路徑' : '終點不可達';
  const graphic = scene.mode === 'grid' ? miniatureGrid(data, result.path)
    : graphMarkup(data, { type: 'complete', explored: [], frontier: [], distance: [] }, result.path, result)
      .replace('id="graph-svg"', 'class="case-graph"')
      .replaceAll('id="arrow"', `id="arrow-${side}"`)
      .replaceAll('url(#arrow)', `url(#arrow-${side})`)
      .replaceAll('tabindex="0" role="button"', '');
  return `<article class="panel case-result"><h3>${esc(names[result.algorithm])}</h3><p>${status}</p>
    <dl class="case-metrics"><div><dt>步數</dt><dd>${result.steps ?? '—'}</dd></div><div><dt>成本</dt><dd>${result.cost ?? '—'}</dd></div><div><dt>探索</dt><dd>${result.explored}</dd></div></dl>
    <div class="case-graphic">${graphic}</div></article>`;
}

export function casePage(study) {
  const result = evaluateCase(study);
  return `<div class="page-head"><div><span class="eyebrow">案例研究室</span><h1>${esc(study.question)}</h1><p>每張結果圖都由目前版本的演算法即時計算。切換案例可檢視不同研究問題。</p></div></div>
    <div class="case-tabs tabs" aria-label="研究案例">${caseStudies.map(item => `<a class="button ${item.id === study.id ? 'active' : ''}" ${item.id === study.id ? 'aria-current="page"' : ''} href="#cases?id=${item.id}">${esc(item.title)}</a>`).join('')}</div>
    <section class="panel case-brief"><div><h2>${esc(study.title)}</h2><p>${esc(study.prompt)}</p></div>
      <a id="open-case-lab" class="button primary" data-scene="${study.scene}" data-algorithm="${study.right}" href="#${result.scene.mode}">載入原始場景 →</a></section>
    <section class="case-pair">${resultCard(result.scene, result.data, result.left, 'left')}${resultCard(result.scene, result.data, result.right, 'right')}</section>
    <section class="panel case-brief"><div><h2>讀懂結果</h2><p>${esc(study.reading)}</p></div><a class="button" href="#compare">自訂演算法比較</a></section>`;
}

export function homeCasePreview() {
  const item = caseStudies[0];
  const { data, left, right } = evaluateCase(item);
  return `<aside class="hero-preview panel"><div class="preview-title"><span class="eyebrow">即時實驗</span><span>加權網格</span></div>
    <h2>步數少，成本可能更高</h2><div class="case-graphic">${miniatureGrid(data, right.path)}</div>
    <div class="preview-stats"><div><b>BFS</b><span>${left.steps} 步</span><strong>${left.cost} 成本</strong></div>
    <div><b>Dijkstra</b><span>${right.steps} 步</span><strong>${right.cost} 成本</strong></div></div>
    <a class="button" href="#cases?id=terrain">並排查看兩條路徑 →</a></aside>`;
}
