import { randomGenerator } from './random.js';
export function randomWalls(grid, seed = 42, density = .27) { const random = randomGenerator(seed); for (let i = 0; i < grid.cells.length; i++) if (i !== grid.start && i !== grid.goal) grid.cells[i] = random() < density ? 'wall' : 'road'; return grid; }
export function maze(grid, seed = 42) { grid.cells.fill('road'); const random = randomGenerator(seed); for (let c = 3; c < grid.cols - 1; c += 4) { const gap = Math.floor(random() * grid.rows); for (let r = 0; r < grid.rows; r++) if (r !== gap) grid.cells[r * grid.cols + c] = 'wall'; } grid.cells[grid.start] = 'road'; grid.cells[grid.goal] = 'road'; return grid; }

export function branchingMaze(grid, seed = 42) {
  const { rows, cols, cells } = grid;
  const random = randomGenerator(seed);
  cells.fill('wall');
  cells[0] = 'road';
  const stack = [[0, 0]];
  while (stack.length) {
    const [row, col] = stack.at(-1);
    const candidates = [[row - 2, col], [row, col + 2], [row + 2, col], [row, col - 2]]
      .filter(([r, c]) => r >= 0 && r < rows && c >= 0 && c < cols && cells[r * cols + c] === 'wall');
    if (!candidates.length) {
      stack.pop();
      continue;
    }
    const [r, c] = candidates[Math.floor(random() * candidates.length)];
    cells[((r + row) / 2) * cols + (c + col) / 2] = 'road';
    cells[r * cols + c] = 'road';
    stack.push([r, c]);
  }
  // 原本的端點可能落在奇數座標；開一條短通道接回最近的房間。
  for (const index of [grid.start, grid.goal]) {
    let row = Math.floor(index / cols);
    let col = index % cols;
    cells[index] = 'road';
    if (row % 2) cells[--row * cols + col] = 'road';
    if (col % 2) cells[row * cols + --col] = 'road';
  }
  return grid;
}
