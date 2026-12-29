import { MinHeap } from './min-heap.js';
export class PriorityQueue {
  constructor() { this.sequence = 0; this.heap = new MinHeap((a, b) => a.priority - b.priority || a.order - b.order); }
  enqueue(value, priority) { this.heap.push({ value, priority, order: this.sequence++ }); }
  dequeue() { return this.heap.pop(); }
  get size() { return this.heap.size; }
  isEmpty() { return this.size === 0; }
  values() { return this.heap.values(); }
}
