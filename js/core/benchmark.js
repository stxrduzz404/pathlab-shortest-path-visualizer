import { bfs } from '../algorithms/bfs.js';
import { dfs } from '../algorithms/dfs.js';
import { dijkstra } from '../algorithms/dijkstra.js';
import { astar } from '../algorithms/astar.js';
import { greedy } from '../algorithms/greedy.js';
import { bellmanFord } from '../algorithms/bellman-ford.js';
export const algorithms = { bfs, dfs, dijkstra, astar, greedy, 'bellman-ford': bellmanFord };
export const names = { bfs: 'BFS', dfs: 'DFS', dijkstra: 'Dijkstra', astar: 'A*', greedy: 'Greedy Best-First', 'bellman-ford': 'Bellman-Ford' };
export function runAlgorithm(name, graph, start, goal, heuristic, trace = true) {
  if (!Object.hasOwn(algorithms, name)) throw new Error('未知演算法');
  return algorithms[name](graph, start, goal, heuristic, trace);
}

export function benchmark(namesToRun, graph, start, goal, heuristic, repeats = 5) {
  if (!Number.isInteger(repeats) || repeats < 1 || repeats > 30) throw new Error('重複次數須為 1 至 30');
  return namesToRun.map(name => {
    runAlgorithm(name, graph, start, goal, heuristic, false);
    const samples = [];
    let result;
    for (let i = 0; i < repeats; i++) {
      const before = performance.now();
      result = runAlgorithm(name, graph, start, goal, heuristic, false);
      samples.push(performance.now() - before);
    }
    const sorted = samples.toSorted((a, b) => a - b);
    const ms = (sorted[Math.floor((repeats - 1) / 2)] + sorted[Math.floor(repeats / 2)]) / 2;
    const { events, distances, parents, ...summary } = result;
    return { ...summary, ms, samples, repeats };
  });
}
