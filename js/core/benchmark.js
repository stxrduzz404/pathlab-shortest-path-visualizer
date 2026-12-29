import { bfs } from '../algorithms/bfs.js';
import { dfs } from '../algorithms/dfs.js';
import { dijkstra } from '../algorithms/dijkstra.js';
import { astar } from '../algorithms/astar.js';
import { greedy } from '../algorithms/greedy.js';
import { bellmanFord } from '../algorithms/bellman-ford.js';
export const algorithms = { bfs, dfs, dijkstra, astar, greedy, 'bellman-ford': bellmanFord };
export const names = { bfs: 'BFS', dfs: 'DFS', dijkstra: 'Dijkstra', astar: 'A*', greedy: 'Greedy Best-First', 'bellman-ford': 'Bellman-Ford' };
export function runAlgorithm(name, graph, start, goal, heuristic, trace = true) { if (!algorithms[name]) throw new Error('未知演算法'); return algorithms[name](graph, start, goal, heuristic, trace); }
export function benchmark(namesToRun, graph, start, goal, heuristic, repeats = 5) { const results = []; for (const name of namesToRun) { runAlgorithm(name, graph, start, goal, heuristic, false); const times = []; let result; for (let i = 0; i < repeats; i++) { const before = performance.now(); result = runAlgorithm(name, graph, start, goal, heuristic, false); times.push(performance.now() - before); } times.sort((a, b) => a - b); results.push({ ...result, ms: (times[Math.floor((times.length - 1) / 2)] + times[Math.floor(times.length / 2)]) / 2, samples: times, repeats, events: undefined }); } return results; }
