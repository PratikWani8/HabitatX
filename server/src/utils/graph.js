import { getZoneAABB } from './geometry.js';

export function zoneCenter(z) {
  return {
    x: Number((z.x + z.width / 2).toFixed(2)),
    y: Number((z.y + z.height / 2).toFixed(2)),
  };
}

export function buildZoneIndex(zones = []) {
  const zoneById = new Map();
  const centers = new Map();
  const aabbs = new Array(zones.length);

  for (let i = 0; i < zones.length; i++) {
    const z = zones[i];
    zoneById.set(z.zoneId, z);
    centers.set(z.zoneId, zoneCenter(z));
    aabbs[i] = getZoneAABB(z);
  }

  return { zoneById, centers, aabbs };
}

class MinHeap {
  constructor() {
    this.items = [];
  }

  push(node, dist) {
    this.items.push({ node, dist });
    this._bubbleUp(this.items.length - 1);
  }

  pop() {
    const top = this.items[0];
    const last = this.items.pop();
    if (this.items.length > 0) {
      this.items[0] = last;
      this._sinkDown(0);
    }
    return top;
  }

  get size() {
    return this.items.length;
  }

  _bubbleUp(idx) {
    const item = this.items[idx];
    while (idx > 0) {
      const parentIdx = (idx - 1) >> 1;
      const parent = this.items[parentIdx];
      if (item.dist >= parent.dist) break;
      this.items[idx] = parent;
      idx = parentIdx;
    }
    this.items[idx] = item;
  }

  _sinkDown(idx) {
    const length = this.items.length;
    const item = this.items[idx];
    while (true) {
      const left = (idx << 1) + 1;
      const right = left + 1;
      let smallest = idx;

      if (left < length && this.items[left].dist < this.items[smallest].dist) {
        smallest = left;
      }
      if (right < length && this.items[right].dist < this.items[smallest].dist) {
        smallest = right;
      }
      if (smallest === idx) break;
      this.items[idx] = this.items[smallest];
      idx = smallest;
    }
    this.items[idx] = item;
  }
}

/**
 * Single-source or multi-source Dijkstra over an adjacency Map using a binary min-heap.
 * O((V + E) log V) time complexity.
 */
export function runDijkstra(
  zones,
  adj,
  startIds,
  { zoneById = null, skipRelayTypes = null, targetId = null } = {}
) {
  const dist = new Map();
  const prev = new Map();
  const visited = new Set();
  const heap = new MinHeap();
  const sources = Array.isArray(startIds) ? startIds : [startIds];
  const sourceSet = new Set(sources);

  for (let i = 0; i < zones.length; i++) {
    dist.set(zones[i].zoneId, Infinity);
  }
  for (const sid of sources) {
    if (dist.has(sid)) {
      dist.set(sid, 0);
      heap.push(sid, 0);
    }
  }

  while (heap.size > 0) {
    const { node: u, dist: best } = heap.pop();
    if (visited.has(u)) continue;
    visited.add(u);

    if (targetId && u === targetId) break;

    if (skipRelayTypes && !sourceSet.has(u)) {
      const uZone = zoneById?.get(u);
      if (uZone && skipRelayTypes.has(uZone.type)) {
        continue;
      }
    }

    const edges = adj.get(u);
    if (!edges) continue;
    for (let i = 0; i < edges.length; i++) {
      const edge = edges[i];
      if (visited.has(edge.to)) continue;
      const alt = best + edge.weight;
      if (alt < dist.get(edge.to)) {
        dist.set(edge.to, alt);
        prev.set(edge.to, u);
        heap.push(edge.to, alt);
      }
    }
  }

  return { dist, prev };
}
