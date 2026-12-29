import { scenarios } from '../data/scenarios.js';
import { gridGraph, gridHeuristic } from './grid.js';
import { Graph } from '../structures/graph.js';
import { runAlgorithm } from './benchmark.js';

export const caseStudies = [
  { id: 'terrain', scene: 7, title: '最少步數與最低成本', left: 'bfs', right: 'dijkstra',
    question: '穿過山地比較短，需要改走普通道路嗎？',
    prompt: '先預測步數和成本各由哪個演算法取得最低值。',
    reading: 'BFS 依邊數逐層搜尋。Dijkstra 用累積權重排序，因此願意多走普通道路。' },
  { id: 'branches', scene: 14, title: '佇列與堆疊的選擇', left: 'bfs', right: 'dfs',
    question: '同一張圖，先發現終點的路有多長？',
    prompt: '觀察 DFS 從堆疊頂端選擇的分支。',
    reading: '固定鄰接順序下，BFS 先走直接邊，DFS 深入分支。交換邊的順序可能改變 DFS 結果。' },
  { id: 'heuristic', scene: 9, title: '啟發式與探索範圍', left: 'dijkstra', right: 'astar',
    question: '知道終點方向後，能減少多少探索？',
    prompt: '同時查看路徑成本及探索數，不以單次耗時下結論。',
    reading: '曼哈頓距離為 A* 的排序提供方向。本站四方向網格上，此啟發式不會高估。' },
  { id: 'greedy', scene: 7, title: '靠近終點與節省成本', left: 'greedy', right: 'astar',
    question: '只選最接近終點的候選會怎樣？',
    prompt: '比較 Greedy 與 A* 對同一個山地帶的決策。',
    reading: 'Greedy 以 h 排序，A* 加上已花費的 g。較少探索仍可能得到較高成本。' },
  { id: 'negative', scene: 10, title: '負權重邊的鬆弛', left: 'bfs', right: 'bellman-ford',
    question: '一條較長的路可因負權重而更便宜嗎？',
    prompt: '找出 Bellman-Ford 更新終點距離時所走過的分支。',
    reading: 'BFS 依邊數選路，而 Bellman-Ford 能鬆弛負邊。本案例不能用本站的 Dijkstra 或 A*。' },
  { id: 'cycle', scene: 11, title: '負環與有限最短路徑', left: 'bfs', right: 'bellman-ford',
    question: '可以到達終點時，一定有有限最短成本嗎？',
    prompt: '比較可行走法與最短路徑的數學定義。',
    reading: 'BFS 可以回傳一條可行走法。只要先繞負環再走向終點，成本就能繼續下降。' }
];

export function getCase(id) {
  return caseStudies.find(study => study.id === id);
}

export function evaluateCase(study) {
  const scene = scenarios[study.scene];
  const data = scene.mode === 'grid' ? scene.make() : structuredClone(scene.data);
  let graph;
  let heuristic = () => 0;
  if (scene.mode === 'grid') {
    graph = gridGraph(data);
    heuristic = gridHeuristic(data);
  } else {
    graph = new Graph(data.directed);
    for (const node of data.nodes) graph.addNode(node.id, node);
    for (const edge of data.edges) graph.addEdge(edge.from, edge.to, edge.weight);
  }
  const measure = algorithm => runAlgorithm(algorithm, graph, data.start, data.goal, heuristic, false);
  return { scene, data, left: measure(study.left), right: measure(study.right) };
}
