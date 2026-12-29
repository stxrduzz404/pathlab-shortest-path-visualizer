import { escapeHtml } from './render.js';

function edgeGeometry(from, to, curved) {
  if (from.id === to.id) {
    return { path: `M ${from.x - 19} ${from.y - 22} C ${from.x - 60} ${from.y - 92} ${from.x + 60} ${from.y - 92} ${from.x + 19} ${from.y - 22}`,
      x: from.x, y: from.y - 79 };
  }
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = Math.hypot(dx, dy) || 1;
  const radius = Math.min(31, length / 3);
  const x1 = from.x + dx / length * radius;
  const y1 = from.y + dy / length * radius;
  const x2 = to.x - dx / length * radius;
  const y2 = to.y - dy / length * radius;
  const x = (x1 + x2) / 2;
  const y = (y1 + y2) / 2;
  if (!curved) return { path: `M ${x1} ${y1} L ${x2} ${y2}`, x, y };
  const offsetX = -dy / length * 28;
  const offsetY = dx / length * 28;
  return { path: `M ${x1} ${y1} Q ${x + 2 * offsetX} ${y + 2 * offsetY} ${x2} ${y2}`, x: x + offsetX, y: y + offsetY };
}

export function graphMarkup(data, event = null, path = [], result = null) {
  const visited = new Set(event?.explored || []);
  const frontier = new Set((event?.frontier || []).map(item => item.value ?? item));
  const selected = new Set(path);
  const affected = new Set(event?.type === 'complete' ? result?.negativeCycleNodes : []);
  const distances = event?.type === 'complete' ? new Map(Object.entries(result?.distances || {})) : new Map(event?.distance || []);
  const positions = new Map(data.nodes.map(node => [node.id, node]));
  const edgeKey = (a, b) => `${a}:${b}`;
  const edges = new Set(data.edges.map(edge => edgeKey(edge.from, edge.to)));
  const pathEdges = new Set(path.slice(1).map((id, index) => edgeKey(path[index], id)));
  const lines = data.edges.map((edge, index) => {
    const { from, to, weight } = edge;
    const a = positions.get(from);
    const b = positions.get(to);
    const geometry = edgeGeometry(a, b, data.directed && edges.has(edgeKey(to, from)));
    const highlighted = pathEdges.has(edgeKey(from, to)) || (!data.directed && pathEdges.has(edgeKey(to, from)));
    const label = `${from} ${data.directed ? '到' : '連接'} ${to}，權重 ${weight}`;
    const width = Math.max(46, String(weight).length * 10 + 14);
    return `<g class="edge ${highlighted ? 'path' : ''}" data-edge="${index}" tabindex="0" role="button" aria-label="${escapeHtml(label)}">
      <path class="edge-hit" d="${geometry.path}"></path>
      <path class="edge-line" d="${geometry.path}" ${data.directed ? 'marker-end="url(#arrow)"' : ''}></path>
      <rect x="${geometry.x - width / 2}" y="${geometry.y - 16}" width="${width}" height="30" rx="8"></rect>
      <text x="${geometry.x}" y="${geometry.y + 5}" text-anchor="middle">${weight}</text>
    </g>`;
  }).join('');
  const nodes = data.nodes.map(node => {
    const id = node.id;
    const start = id === data.start;
    const goal = id === data.goal;
    const current = event?.current === id;
    const label = [id, start ? '起點' : '', goal ? '終點' : '', affected.has(id) ? '受負環影響' : ''].filter(Boolean).join('，');
    const distance = affected.has(id) ? '−∞' : distances.get(id);
    return `<g class="node ${visited.has(id) ? 'visited' : ''} ${frontier.has(id) ? 'frontier' : ''} ${current ? 'current' : ''} ${selected.has(id) ? 'path' : ''} ${start ? 'start' : ''} ${goal ? 'goal' : ''} ${affected.has(id) ? 'affected' : ''}" data-node="${id}" tabindex="0" role="button" aria-label="${escapeHtml(label)}" transform="translate(${node.x} ${node.y})">
      <circle r="29"></circle><text text-anchor="middle" dy="5">${id.length > 6 ? id.slice(0, 5) + '…' : id}</text>
      ${start || goal ? `<text class="node-role" text-anchor="middle" y="-37">${start && goal ? 'S/G' : start ? 'S' : 'G'}</text>` : ''}
      ${distance === undefined ? '' : `<text class="node-role" text-anchor="middle" y="46">${distance}</text>`}
      <title>${escapeHtml(label)}</title>
    </g>`;
  }).join('');
  return `<svg id="graph-svg" viewBox="0 0 1000 650" role="group" aria-label="可編輯自由圖形"><defs><marker id="arrow" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 Z" fill="currentColor"/></marker></defs>${lines}${nodes}</svg>`;
}
