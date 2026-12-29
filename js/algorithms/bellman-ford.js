import { setup, record, finish } from '../core/path-utils.js';

function hasUnreachableCycle(graph, edges, reachable) {
  const distances = new Map([...graph.nodes.keys()].filter(id => !reachable.has(id)).map(id => [id, 0]));
  const candidates = edges.filter(edge => distances.has(edge.from) && distances.has(edge.to));
  if (!candidates.some(edge => edge.weight < 0)) return false;
  // 以零成本虛擬起點覆蓋不可達子圖；不改寫從原起點算出的距離。
  for (let round = 1; round <= distances.size; round++) {
    let changed = false;
    for (const { from, to, weight } of candidates) {
      const next = distances.get(from) + weight;
      if (next >= distances.get(to)) continue;
      distances.set(to, next);
      changed = true;
    }
    if (!changed) return false;
  }
  return true;
}

export function bellmanFord(graph, start, goal, _heuristic, trace = true) {
  const state = setup(graph, start, goal, trace);
  const edges = graph.edges();
  for (let round = 1; round < graph.nodes.size; round++) {
    let changed = false;
    for (const { from, to, weight } of edges) {
      const base = state.distance.get(from);
      if (base === undefined) continue;
      state.explored.add(from);
      state.relaxations++;
      const next = base + weight;
      if (next >= (state.distance.get(to) ?? Infinity)) continue;
      state.distance.set(to, next);
      state.parent.set(to, from);
      changed = true;
      state.operations++;
      record(state, 'relax', to, () => [], `第 ${round} 輪：${from} → ${to} = ${next}`);
    }
    if (!changed) break;
  }

  const affected = new Set();
  for (const { from, to, weight } of edges) {
    if (state.distance.has(from) && state.distance.get(from) + weight < (state.distance.get(to) ?? Infinity)) {
      affected.add(to);
    }
  }
  const reachableNegativeCycle = affected.size > 0;
  const pending = [...affected];
  while (pending.length) {
    for (const { to } of graph.neighbors(pending.pop())) {
      if (affected.has(to)) continue;
      affected.add(to);
      pending.push(to);
    }
  }
  const unreachableNegativeCycle = hasUnreachableCycle(graph, edges, state.distance);
  const affectsGoal = affected.has(state.goal);
  let status = affectsGoal ? 'negative-cycle' : 'ok';
  if (reachableNegativeCycle && !affectsGoal) {
    status = state.distance.has(state.goal) ? 'cycle-elsewhere' : 'unreachable-cycle-elsewhere';
  }
  for (const id of affected) {
    state.distance.delete(id);
    state.parent.delete(id);
  }
  const result = finish(graph, state, 'bellman-ford', status);
  return { ...result, reachableNegativeCycle, unreachableNegativeCycle, affectsGoal, negativeCycleNodes: [...affected] };
}
