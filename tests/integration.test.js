import test from 'node:test';
import assert from 'node:assert/strict';
import { AnimationPlayer } from '../js/core/animation.js';
import { caseStudies, evaluateCase, getCase } from '../js/core/case-study.js';
import { benchmark, runAlgorithm } from '../js/core/benchmark.js';
import { createGrid, gridGraph, gridHeuristic } from '../js/core/grid.js';
import { branchingMaze, randomWalls } from '../js/core/maze.js';
import { validateGraph, validateGrid } from '../js/core/validation.js';
import { Graph } from '../js/structures/graph.js';
import { scenarios } from '../js/data/scenarios.js';

test('18 個教學場景均可驗證與搜尋', () => {
  assert.equal(scenarios.length, 18);
  for (const scenario of scenarios) {
    assert.ok(scenario.name && scenario.observation && scenario.recommended);
    if (scenario.mode === 'grid') {
      const grid = validateGrid(JSON.parse(JSON.stringify(scenario.make())));
      const graph = gridGraph(grid);
      const reference = runAlgorithm('dijkstra', graph, grid.start, grid.goal, undefined, false);
      const actual = runAlgorithm('astar', graph, grid.start, grid.goal, gridHeuristic(grid), false);
      assert.equal(actual.cost, reference.cost, scenario.name);
    } else {
      const data = validateGraph(JSON.parse(JSON.stringify(scenario.data)));
      const graph = new Graph(data.directed);
      data.nodes.forEach(node => graph.addNode(node.id));
      data.edges.forEach(edge => graph.addEdge(edge.from, edge.to, edge.weight));
      const result = runAlgorithm('bellman-ford', graph, data.start, data.goal, undefined, false);
      assert.ok(['ok', 'unreachable', 'cycle-elsewhere', 'negative-cycle'].includes(result.status), scenario.name);
    }
  }
});

test('大型網格上 A* 與 Dijkstra 在十二個固定加權地圖的結果一致', () => {
  for (let seed = 1; seed <= 12; seed++) {
    const grid = randomWalls(createGrid(30, 45), seed, .18);
    grid.cells = grid.cells.map((cell, index) => cell === 'road' && index % 7 === 0 ? 'mud' : cell);
    const graph = gridGraph(grid);
    const reference = runAlgorithm('dijkstra', graph, grid.start, grid.goal, undefined, false);
    const actual = runAlgorithm('astar', graph, grid.start, grid.goal, gridHeuristic(grid), false);
    assert.equal(actual.cost, reference.cost);
  }
});

test('最大網格的動畫保留完整結果而且事件總量有上限', () => {
  const grid = createGrid(30, 45);
  const result = runAlgorithm('bfs', gridGraph(grid), grid.start, grid.goal);
  assert.equal(result.events.length, 2500);
  assert.equal(result.events.at(-1).type, 'complete');
  assert.equal(result.events.at(-1).explored.length, 1350);
  assert.equal(result.steps, 73);
});

test('固定種子的分岔迷宮可重製，偏移的端點仍連通', () => {
  const make = () => {
    const grid = createGrid(16, 24);
    grid.start = 25;
    return branchingMaze(grid, 777);
  };
  const grid = make();
  assert.deepEqual(grid, make());
  assert.equal(runAlgorithm('bfs', gridGraph(grid), grid.start, grid.goal, undefined, false).found, true);
});

test('終點受可達負環影響時不顯示有限距離，另可辨認不可達負環', () => {
  const graph = new Graph(true);
  for (const id of 'ABCDEFG') graph.addNode(id);
  for (const edge of [['A','B',1],['B','C',-3],['C','B',1],['C','D',1],['E','F',-3],['F','E',1],['A','G',2]]) graph.addEdge(...edge);
  const result = runAlgorithm('bellman-ford', graph, 'A', 'D');
  assert.equal(result.unreachableNegativeCycle, true);
  assert.equal(result.affectsGoal, true);
  assert.equal(Object.hasOwn(result.distances, 'D'), false);
  assert.equal(result.distances.G, 2);
  assert.equal(result.cost, null);
});

test('比較樣本與偶數次中位數，可拒絕無效次數', () => {
  const grid = createGrid(5, 5);
  const graph = gridGraph(grid);
  const rows = benchmark(['bfs', 'dijkstra'], graph, grid.start, grid.goal, gridHeuristic(grid), 4);
  for (const row of rows) {
    const sorted = row.samples.toSorted((a, b) => a - b);
    assert.equal(row.ms, (sorted[1] + sorted[2]) / 2);
    assert.equal(row.samples.length, 4);
    assert.equal(row.cost, 8);
    assert.equal(Object.hasOwn(row, 'events'), false);
  }
  assert.throws(() => benchmark(['bfs'], graph, grid.start, grid.goal, undefined, 0), /重複次數/);
});

test('動畫可單步、停止與重新載入，不會越界讀取', () => {
  const frames = [];
  const player = new AnimationPlayer(frame => frames.push(frame), () => {});
  player.load(['a', 'b']);
  player.step();
  player.pause();
  player.step();
  player.step();
  player.stop();
  player.step();
  player.load(['c']);
  player.step();
  assert.deepEqual(frames, ['a','b','c']);
  assert.equal(player.timer, null);
});

test('研究案例由實際搜尋產生，最低成本與無有限最短路徑皆可驗證', () => {
  assert.equal(caseStudies.length, 6);
  const terrain = evaluateCase(getCase('terrain'));
  assert.deepEqual([terrain.left.steps, terrain.left.cost, terrain.right.steps, terrain.right.cost], [8, 57, 10, 10]);
  const heuristic = evaluateCase(getCase('heuristic'));
  assert.equal(heuristic.left.cost, heuristic.right.cost);
  assert.ok(heuristic.right.explored < heuristic.left.explored);
  const cycle = evaluateCase(getCase('cycle'));
  assert.equal(cycle.left.found, true);
  assert.equal(cycle.right.affectsGoal, true);
  assert.equal(cycle.right.cost, null);
  const negative = evaluateCase(getCase('negative'));
  assert.ok(negative.right.cost < negative.left.cost);
});

test('事件時間軸可回看、跳到結尾，並從選定畫面繼續', () => {
  const frames = [];
  const player = new AnimationPlayer(frame => frames.push(frame), () => {});
  player.load(['建立', '探索', '完成']);
  player.seek(99);
  player.seek(-7);
  player.step();
  assert.deepEqual(frames, ['完成', '建立', '探索']);
  assert.equal(player.index, 2);
});
