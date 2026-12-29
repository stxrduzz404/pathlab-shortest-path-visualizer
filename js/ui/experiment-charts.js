import { names } from '../core/benchmark.js';
import { escapeHtml as esc } from './render.js';

const metrics = {
  explored: '已探索節點', cost: '路徑總成本', steps: '路徑步數',
  operations: '操作次數', ms: '中位數（ms）'
};
const number = value => Number.isInteger(value) ? String(value) : String(Number(value.toFixed(4)));

export function metricChart(rows, metric) {
  const key = Object.hasOwn(metrics, metric) ? metric : 'explored';
  const data = rows.filter(row => Number.isFinite(row[key]));
  if (!data.length) return '<p class="empty">這次比較沒有可繪製的數值。</p>';
  const min = Math.min(0, ...data.map(row => row[key]));
  const max = Math.max(0, ...data.map(row => row[key]));
  const width = max - min || 1;
  const position = value => (value - min) / width * 100;
  return `<div class="bars" aria-label="${metrics[key]}長條圖">
    ${data.map(row => `<div><span>${esc(names[row.algorithm])}</span><div class="chart-track"><span class="chart-zero" style="left:${position(0)}%"></span>
      <i class="${row[key] < 0 ? 'negative' : ''}" style="left:${position(Math.min(0,row[key]))}%;width:${Math.abs(row[key]) / width * 100}%"></i>
    </div><b>${number(row[key])}</b></div>`).join('')}
  </div>`;
}

export function chartControls(rows) {
  return `<section class="chart-panel"><label for="chart-metric">圖表指標</label>
    <select id="chart-metric">${Object.entries(metrics).map(([key, label]) => `<option value="${key}">${label}</option>`).join('')}</select>
    <div id="metric-chart">${metricChart(rows, 'explored')}</div>
    <details class="sample-summary"><summary>查看計時樣本範圍</summary>
      <div class="table-wrap"><table><thead><tr><th>演算法</th><th>樣本數</th><th>最小 ms</th><th>中位數 ms</th><th>最大 ms</th></tr></thead>
      <tbody>${rows.map(row => {
        const samples = row.samples?.length ? row.samples : [row.ms];
        return `<tr><td>${esc(names[row.algorithm])}</td><td>${samples.length}</td><td>${number(Math.min(...samples))}</td><td>${number(row.ms)}</td><td>${number(Math.max(...samples))}</td></tr>`;
      }).join('')}</tbody></table></div>
    </details></section>`;
}

export function heapTree(candidates) {
  const entries = candidates.slice(0, 7);
  if (!entries.length) return '';
  const positions = [[144, 25], [72, 77], [216, 77], [36, 129], [108, 129], [180, 129], [252, 129]];
  return `<svg class="heap-tree" viewBox="0 0 288 155" role="img" aria-label="最小堆的根節點與前兩層">
    ${entries.slice(1).map((_, index) => {
      const [x1,y1] = positions[Math.floor(index / 2)], [x2,y2] = positions[index + 1];
      return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
    }).join('')}
    ${entries.map(({ value, priority }, index) => {
      const [x,y] = positions[index];
      return `<g transform="translate(${x} ${y})"><rect x="-30" y="-17" width="60" height="34" rx="6"/><text y="-2">${esc(String(value).slice(0, 7))}</text><text class="priority" y="12">${number(priority)}</text></g>`;
    }).join('')}
  </svg>`;
}
