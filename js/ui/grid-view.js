const terrainNames = { road: '普通道路', grass: '草地', mud: '泥地', mountain: '山地', wall: '障礙物' };

export function gridMarkup(grid) {
  return `<div class="grid-map" style="--cols:${grid.cols}" role="group" aria-label="可編輯網格">${grid.cells.map((terrain, index) =>
    `<button class="cell ${terrain}" data-index="${index}" tabindex="${index === grid.start ? 0 : -1}" type="button"></button>`
  ).join('')}</div>`;
}

export function paintGrid(grid, event = null, finalPath = []) {
  const visited = new Set(event?.explored || []);
  const frontier = new Set((event?.frontier || []).map(item => String(item.value ?? item)));
  const path = new Set(finalPath);
  for (const cell of document.querySelectorAll('.cell')) {
    const id = cell.dataset.index;
    const index = Number(id);
    const terrain = grid.cells[index];
    const start = index === grid.start;
    const goal = index === grid.goal;
    const current = event?.current === id;
    const onPath = path.has(id);
    const queued = frontier.has(id);
    const explored = visited.has(id);
    const classes = ['cell', terrain];
    const states = [];
    for (const [active, cls, label] of [
      [start, 'start', '起點'], [goal, 'goal', '終點'], [current, 'current', '處理中'],
      [onPath, 'path', '最終路徑'], [queued, 'frontier', '待探索'], [explored, 'visited', '已探索']
    ]) {
      if (active) { classes.push(cls); states.push(label); }
    }
    const className = classes.join(' ');
    const label = [`第 ${Math.floor(index / grid.cols) + 1} 列第 ${index % grid.cols + 1} 欄`, terrainNames[terrain], ...states].join('，');
    const marker = start && goal ? '◎' : start ? 'S' : goal ? 'G' : current ? '◆' : onPath ? '·' : '';
    if (cell.className !== className) cell.className = className;
    if (cell.getAttribute('aria-label') !== label) cell.setAttribute('aria-label', label);
    if (cell.textContent !== marker) cell.textContent = marker;
  }
}
