import { benchmark } from '../js/core/benchmark.js';
import { gridGraph, gridHeuristic } from '../js/core/grid.js';
import { csv } from '../js/core/storage.js';
import { scenarios } from '../js/data/scenarios.js';

const cases = ['最少步數非最低成本', 'Dijkstra 與 A* 範圍', '複雜迷宮'];
const algorithms = ['bfs', 'dfs', 'dijkstra', 'astar', 'greedy', 'bellman-ford'];
const rows = [['場景','演算法','結果','步數','成本','探索數','鬆弛檢查','操作數','中位數 ms','樣本序號','單次樣本 ms']];
for (const name of cases) {
  const grid = scenarios.find(item => item.name === name).make();
  const results = benchmark(algorithms, gridGraph(grid), grid.start, grid.goal, gridHeuristic(grid), 15);
  for (const result of results) {
    for (const [index, sample] of result.samples.entries()) {
      rows.push([name, result.algorithm, result.status, result.steps, result.cost, result.explored,
        result.relaxations, result.operations, result.ms.toFixed(6), index + 1, sample.toFixed(6)]);
    }
  }
}
process.stdout.write(csv(rows) + '\r\n');
