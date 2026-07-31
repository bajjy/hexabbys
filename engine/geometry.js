export const DIRECTIONS = Object.freeze([
  [1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1],
]);

export const keyOf = (q, r) => `${q},${r}`;

export function axialDistance(a, b) {
  const dq = a.q - b.q;
  const dr = a.r - b.r;
  return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2;
}

export function neighbors(cell) {
  return DIRECTIONS.map(([dq, dr]) => ({ q: cell.q + dq, r: cell.r + dr }));
}

export function cellsInRadius(origin, radius) {
  const result = [];
  for (let dq = -radius; dq <= radius; dq += 1) {
    for (let dr = Math.max(-radius, -dq - radius); dr <= Math.min(radius, -dq + radius); dr += 1) {
      result.push({ q: origin.q + dq, r: origin.r + dr });
    }
  }
  return result;
}

export function cubeRound(q, r) {
  const x = q;
  const z = r;
  const y = -x - z;
  let rx = Math.round(x);
  let ry = Math.round(y);
  let rz = Math.round(z);
  const dx = Math.abs(rx - x);
  const dy = Math.abs(ry - y);
  const dz = Math.abs(rz - z);
  if (dx > dy && dx > dz) rx = -ry - rz;
  else if (dy > dz) ry = -rx - rz;
  else rz = -rx - ry;
  return { q: rx, r: rz };
}

export function hexLine(a, b) {
  const distance = axialDistance(a, b);
  if (distance === 0) return [{ q: a.q, r: a.r }];
  const result = [];
  for (let step = 0; step <= distance; step += 1) {
    const t = step / distance;
    result.push(cubeRound(a.q + (b.q - a.q) * t, a.r + (b.r - a.r) * t));
  }
  return result;
}

export function shortestPath({ start, goal, cellAt, canEnter, movementCost = () => 1, maximum = Infinity }) {
  const startKey = keyOf(start.q, start.r);
  const goalKey = keyOf(goal.q, goal.r);
  const frontier = [{ key: startKey, cost: 0 }];
  const cameFrom = new Map([[startKey, null]]);
  const costSoFar = new Map([[startKey, 0]]);

  while (frontier.length) {
    frontier.sort((a, b) => a.cost - b.cost);
    const current = frontier.shift();
    if (current.key === goalKey) break;
    const cell = cellAt(current.key);
    if (!cell) continue;
    for (const coordinate of neighbors(cell)) {
      const nextKey = keyOf(coordinate.q, coordinate.r);
      const next = cellAt(nextKey);
      if (!next || !canEnter(next, nextKey === goalKey)) continue;
      const nextCost = current.cost + movementCost(next);
      if (nextCost > maximum) continue;
      if (!costSoFar.has(nextKey) || nextCost < costSoFar.get(nextKey)) {
        costSoFar.set(nextKey, nextCost);
        frontier.push({ key: nextKey, cost: nextCost });
        cameFrom.set(nextKey, current.key);
      }
    }
  }

  if (!cameFrom.has(goalKey)) return null;
  const path = [];
  let cursor = goalKey;
  while (cursor) {
    path.push(cursor);
    cursor = cameFrom.get(cursor);
  }
  path.reverse();
  return { path, cost: costSoFar.get(goalKey) };
}

export function validateRoute(route, cellAt) {
  if (!Array.isArray(route) || route.length < 2) return false;
  return route.every((key, index) => {
    if (!cellAt(key)) return false;
    if (index === 0) return true;
    const previous = cellAt(route[index - 1]);
    const current = cellAt(key);
    return axialDistance(previous, current) === 1;
  });
}

