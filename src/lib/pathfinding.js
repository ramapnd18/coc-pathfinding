// src/lib/pathfinding.js
import PriorityQueue from './PriorityQueue';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const getNeighbors = (grid, x, y) => {
  const neighbors = [];
  const rows = grid.length;
  const cols = grid[0].length;
  const directions = [
    {dx: 0, dy: -1, cost: 1}, {dx: 0, dy: 1, cost: 1}, 
    {dx: -1, dy: 0, cost: 1}, {dx: 1, dy: 0, cost: 1},
    {dx: -1, dy: -1, cost: 1.414}, {dx: 1, dy: -1, cost: 1.414},
    {dx: -1, dy: 1, cost: 1.414}, {dx: 1, dy: 1, cost: 1.414}
  ];
  for (let dir of directions) {
    const nx = x + dir.dx;
    const ny = y + dir.dy;
    if (ny >= 0 && ny < rows && nx >= 0 && nx < cols) {
      neighbors.push({ x: nx, y: ny, cost: dir.cost });
    }
  }
  return neighbors;
};

const heuristic = (a, b) => {
  return Math.sqrt(Math.pow(a.x - b.x, 2) + Math.pow(a.y - b.y, 2));
};

const reconstructPath = (prev, currentKey) => {
  const path = [];
  let curr = currentKey;
  while (curr !== null) {
    const [x, y] = curr.split(',').map(Number);
    path.unshift({ x, y });
    curr = prev[curr];
  }
  return path;
};

export const findNearestTarget = (grid, currentPos, troopType) => {
  let targets = [];
  const rows = grid.length;
  const cols = grid[0].length;

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const tile = grid[y][x];
      if (troopType === 'Giant' && tile === 3) targets.push({ x, y });
      else if (troopType === 'Goblin' && tile === 4) targets.push({ x, y });
      else if (troopType === 'Barbarian' && [2, 3, 4].includes(tile)) targets.push({ x, y });
    }
  }

  // Fallback: Jika target favorit habis
  if (targets.length === 0) {
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        if ([2, 3, 4].includes(grid[y][x])) targets.push({ x, y });
      }
    }
  }

  if (targets.length === 0) return null;

  let closestTarget = targets[0];
  let minDistance = heuristic(currentPos, closestTarget);

  for (let i = 1; i < targets.length; i++) {
    let dist = heuristic(currentPos, targets[i]);
    if (dist < minDistance) {
      minDistance = dist;
      closestTarget = targets[i];
    }
  }
  return closestTarget;
};

export const aStarAnimated = async (grid, start, target, onIteration, delay) => {
  const pq = new PriorityQueue();
  const prev = {}, gScore = {}, explored = [];
  const startKey = `${start.x},${start.y}`, targetKey = `${target.x},${target.y}`;

  gScore[startKey] = 0;
  pq.enqueue(start, heuristic(start, target));
  prev[startKey] = null;

  while (!pq.isEmpty()) {
    const u = pq.dequeue();
    const uKey = `${u.x},${u.y}`;
    
    if (!explored.some(e => e.x === u.x && e.y === u.y)) explored.push(u);

    // Optimasi render animasi agar tidak terlalu berat
    if (onIteration && explored.length % 2 === 0) onIteration([...explored]);
    if (delay > 0 && explored.length % 2 === 0) await sleep(delay);

    if (uKey === targetKey) {
      if (onIteration) onIteration([...explored]);
      return { path: reconstructPath(prev, uKey), exploredCount: explored.length, exploredNodes: explored };
    }

    for (let v of getNeighbors(grid, u.x, u.y)) {
      const vKey = `${v.x},${v.y}`;
      const tile = grid[v.y][v.x];

      // Mencegah tembus bangunan lain yang bukan target saat ini
      if ([2, 3, 4].includes(tile) && (v.x !== target.x || v.y !== target.y)) continue;

      let penalty = (tile === 1) ? 50 : 0;
      let tentativeG = gScore[uKey] + v.cost + penalty;

      if (gScore[vKey] === undefined || tentativeG < gScore[vKey]) {
        prev[vKey] = uKey;
        gScore[vKey] = tentativeG;
        pq.enqueue(v, tentativeG + heuristic(v, target));
      }
    }
  }
  return { path: null, exploredCount: explored.length, exploredNodes: explored };
};

export const dijkstraAnimated = async (grid, start, target, onIteration, delay) => {
  const pq = new PriorityQueue();
  const prev = {}, dist = {}, explored = [];
  const startKey = `${start.x},${start.y}`, targetKey = `${target.x},${target.y}`;

  dist[startKey] = 0;
  pq.enqueue(start, 0);
  prev[startKey] = null;

  while (!pq.isEmpty()) {
    const u = pq.dequeue();
    const uKey = `${u.x},${u.y}`;

    if (!explored.some(e => e.x === u.x && e.y === u.y)) explored.push(u);

    if (onIteration && explored.length % 2 === 0) onIteration([...explored]);
    if (delay > 0 && explored.length % 2 === 0) await sleep(delay);

    if (uKey === targetKey) {
      if (onIteration) onIteration([...explored]);
      return { path: reconstructPath(prev, uKey), exploredCount: explored.length, exploredNodes: explored };
    }

    for (let v of getNeighbors(grid, u.x, u.y)) {
      const vKey = `${v.x},${v.y}`;
      const tile = grid[v.y][v.x];

      if ([2, 3, 4].includes(tile) && (v.x !== target.x || v.y !== target.y)) continue;

      let penalty = (tile === 1) ? 50 : 0;
      let newDist = dist[uKey] + v.cost + penalty;

      if (dist[vKey] === undefined || newDist < dist[vKey]) {
        dist[vKey] = newDist;
        prev[vKey] = uKey;
        pq.enqueue(v, dist[vKey]);
      }
    }
  }
  return { path: null, exploredCount: explored.length, exploredNodes: explored };
};