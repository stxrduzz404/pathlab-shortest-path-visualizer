export function reconstruct(parent, start, goal, limit) {
  if (start === goal) return [start];
  const path = [], seen = new Set(); let node = goal;
  while (node !== undefined && !seen.has(node) && path.length <= limit) { seen.add(node); path.push(node); if (node === start) return path.reverse(); node = parent.get(node); }
  return [];
}
export function pathCost(graph, path) { let cost = 0; for (let i = 1; i < path.length; i++) { const edge = graph.neighbors(path[i - 1]).find(e => e.to === path[i]); if (!edge) return Infinity; cost += edge.weight; } return cost; }
export function setup(graph, start, goal, trace = true) { start = String(start); goal = String(goal); if (!graph.nodes.has(start) || !graph.nodes.has(goal)) throw new Error('起點或終點不存在'); return { trace, start, goal, parent: new Map(), distance: new Map([[start, 0]]), explored: new Set(), events: [], relaxations: 0, operations: 0 }; }
export function record(state, type, current, frontier, note = '') {
  if (!state.trace || state.events.length >= 2499) return;
  const candidates = frontier();
  state.events.push({
    type, current, note,
    frontier: candidates.slice(0, 48),
    frontierTotal: candidates.length,
    explored: [...state.explored],
    distance: [...state.distance].slice(-120),
    parent: [...state.parent].slice(-120)
  });
}
export function finish(graph, state, algorithm, status = 'ok') {
  const path = status === 'negative-cycle' ? [] : reconstruct(state.parent, state.start, state.goal, graph.nodes.size);
  const found = path.length > 0;
  if (state.trace) {
    state.events.push({
      type: 'complete', current: null, note: '搜尋結束', frontier: [], frontierTotal: 0,
      explored: [...state.explored], distance: [...state.distance].slice(-120),
      parent: [...state.parent].slice(-120)
    });
  }
  return {
    algorithm, status: status === 'ok' && !found ? 'unreachable' : status,
    found, path, steps: found ? path.length - 1 : null,
    cost: found ? state.distance.get(state.goal) : null,
    explored: state.explored.size, relaxations: state.relaxations,
    operations: state.operations, events: state.events,
    distances: Object.fromEntries(state.distance), parents: Object.fromEntries(state.parent)
  };
}
