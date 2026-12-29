import { createGrid } from '../core/grid.js';
import { randomWalls, maze, branchingMaze } from '../core/maze.js';
const graph = (name, purpose, nodes, edges, directed = true, start = 'A', goal = 'F', observation = '') => ({
  name, purpose, observation, mode: 'graph',
  recommended: edges.some(edge => edge.weight < 0) ? 'Bellman-Ford' : 'BFS、Dijkstra、A*',
  data: { schemaVersion: 1, kind: 'graph', directed, nodes, edges, start, goal }
});
const nodes = 'ABCDEF'.split('').map((id, i) => ({ id, x: 130 + (i % 3) * 280, y: 140 + Math.floor(i / 3) * 280 }));
export const scenarios = [
  { name: '無障礙物網格', purpose: '觀察四方向等成本搜尋', observation: 'BFS 與 Dijkstra 均可求得最少步數；探索數因順序而異。', mode: 'grid', make: () => createGrid(15, 25), recommended: 'BFS、Dijkstra' },
  { name: '單一道障礙牆', purpose: '觀察繞道', observation: '路徑需繞過牆末端。', mode: 'grid', make: () => { const g = createGrid(); for (let r = 0; r < 13; r++) g.cells[r * g.cols + 11] = 'wall'; return g; }, recommended: 'BFS、A*' },
  { name: '複雜迷宮', purpose: '觀察分岔與死路的探索差異', observation: '固定種子 17 生成分岔迷宮；道路等權重，BFS 與 A* 的成本一致。', mode: 'grid', make: () => branchingMaze(createGrid(), 17), recommended: 'DFS、BFS、A*' },
  { name: '高密度隨機障礙物', purpose: '觀察不可達的可能', observation: '固定種子可重現，終點可能不可達。', mode: 'grid', make: () => randomWalls(createGrid(), 991, .36), recommended: 'BFS、Dijkstra' },
  { name: '加權地形', purpose: '區分步數與成本', observation: 'Dijkstra 可能選較長但成本較低的路。', mode: 'grid', make: () => { const g = createGrid(9, 13); for (let c = 1; c < 12; c++) g.cells[c] = 'mountain'; g.goal = 12; return g; }, recommended: 'BFS、Dijkstra' },
  { name: '終點無法到達', purpose: '驗證不可達狀態', observation: '所有演算法均應回報不可達。', mode: 'grid', make: () => { const g = createGrid(9, 13); g.goal = 6 * 13 + 6; for (const i of [5 * 13 + 6, 7 * 13 + 6, 6 * 13 + 5, 6 * 13 + 7]) g.cells[i] = 'wall'; return g; }, recommended: 'BFS、Bellman-Ford' },
  { name: '多條等步數路徑', purpose: '觀察固定鄰居順序', observation: '可能得到不同但等步數的路徑。', mode: 'grid', make: () => createGrid(7, 7), recommended: 'BFS、DFS' },
  { name: '最少步數非最低成本', purpose: '比較 BFS 與 Dijkstra', observation: 'BFS 偏向少步數，Dijkstra 保證非負權重下最低成本。', mode: 'grid', make: () => { const g = createGrid(7, 9); g.goal = 8; for (let c = 1; c < 8; c++) g.cells[c] = 'mountain'; return g; }, recommended: 'BFS、Dijkstra' },
  { name: 'BFS 與 DFS 差異', purpose: '觀察 Queue 與 Stack', observation: 'DFS 依鄰居順序可能先走較長分支。', mode: 'grid', make: () => createGrid(9, 9), recommended: 'BFS、DFS' },
  { name: 'Dijkstra 與 A* 範圍', purpose: '比較啟發式效果', observation: '曼哈頓距離有效時 A* 可能減少探索。', mode: 'grid', make: () => maze(createGrid(), 45), recommended: 'Dijkstra、A*' },
  graph('負權重有向圖', '驗證負邊鬆弛', nodes, [{from:'A',to:'B',weight:4},{from:'A',to:'C',weight:8},{from:'B',to:'D',weight:-3},{from:'D',to:'F',weight:2},{from:'C',to:'F',weight:1}], true, 'A', 'F', 'Bellman-Ford 可處理負邊，Dijkstra 與 A* 不適用。'),
  graph('可達負權重環', '觀察終點受負環影響', nodes, [{from:'A',to:'B',weight:1},{from:'B',to:'D',weight:-3},{from:'D',to:'B',weight:1},{from:'D',to:'F',weight:2}], true, 'A', 'F', '終點受負環影響時不存在有限最短成本。'),
  graph('不連通圖形', '觀察不可達', nodes, [{from:'A',to:'B',weight:1},{from:'C',to:'F',weight:1}], false, 'A', 'F', '終點應顯示不可達。'),
  graph('多條等成本路徑', '觀察等價最短路徑', nodes, [{from:'A',to:'B',weight:2},{from:'B',to:'F',weight:2},{from:'A',to:'C',weight:2},{from:'C',to:'F',weight:2}], true, 'A', 'F', '兩條路徑成本同為 4。'),
  graph('一般無權重圖', '比較逐層與深入分支', nodes, [{from:'A',to:'F',weight:1},{from:'A',to:'B',weight:1},{from:'B',to:'C',weight:1},{from:'C',to:'F',weight:1}], false, 'A', 'F', 'BFS 走 1 步；按目前鄰接順序，DFS 會先走 3 步的分支。'),
  graph('無向正權重圖', '區分邊數與成本', nodes, [{from:'A',to:'F',weight:12},{from:'A',to:'B',weight:2},{from:'B',to:'F',weight:3}], false, 'A', 'F', '直接邊成本 12，兩段路徑只需 5。'),
  graph('起點不可達的負環', '分辨負環存在與受影響的範圍', nodes, [{from:'A',to:'F',weight:3},{from:'B',to:'C',weight:-3},{from:'C',to:'B',weight:1}], true, 'A', 'F', 'B、C 負環從 A 不可達，F 最短成本仍為 3。'),
  graph('可達負環不影響終點', '觀察負環與終點兩者的可達關係', nodes, [{from:'A',to:'F',weight:3},{from:'A',to:'B',weight:1},{from:'B',to:'C',weight:-3},{from:'C',to:'B',weight:1}], true, 'A', 'F', 'A 可達負環，但負環無法走到 F，最短成本仍為 3。')
];
