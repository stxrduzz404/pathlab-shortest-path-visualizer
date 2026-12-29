export class Graph {
  constructor(directed = false) { this.directed = directed; this.nodes = new Map(); this.adjacency = new Map(); }
  addNode(id, data = {}) { id = String(id); if (this.nodes.has(id)) throw new Error('節點已存在'); this.nodes.set(id, { ...data }); this.adjacency.set(id, []); return id; }
  addEdge(from, to, weight = 1) { from = String(from); to = String(to); if (!this.nodes.has(from) || !this.nodes.has(to)) throw new Error('連線節點不存在'); if (!Number.isFinite(weight)) throw new Error('權重必須為有限數值'); this.adjacency.get(from).push({ to, weight }); if (!this.directed && from !== to) this.adjacency.get(to).push({ to: from, weight }); }
  removeNode(id) { id = String(id); this.nodes.delete(id); this.adjacency.delete(id); for (const edges of this.adjacency.values()) { for (let i = edges.length - 1; i >= 0; i--) if (edges[i].to === id) edges.splice(i, 1); } }
  removeEdge(from, to) { from = String(from); to = String(to); this.adjacency.set(from, (this.adjacency.get(from) || []).filter(e => e.to !== to)); if (!this.directed) this.adjacency.set(to, (this.adjacency.get(to) || []).filter(e => e.to !== from)); }
  neighbors(id) { return this.adjacency.get(String(id)) || []; }
  edges() { return [...this.adjacency].flatMap(([from, edges]) => edges.map(e => ({ from, ...e }))); }
}
