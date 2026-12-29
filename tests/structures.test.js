import test from 'node:test'; import assert from 'node:assert/strict';
import { Queue } from '../js/structures/queue.js'; import { Stack } from '../js/structures/stack.js'; import { MinHeap } from '../js/structures/min-heap.js'; import { PriorityQueue } from '../js/structures/priority-queue.js'; import { Graph } from '../js/structures/graph.js';
test('Queue FIFO 與大量項目', () => { const q = new Queue(); for (let i = 0; i < 3000; i++) q.enqueue(i); for (let i = 0; i < 3000; i++) assert.equal(q.dequeue(), i); assert.equal(q.size, 0); });
test('Stack LIFO', () => { const s = new Stack(); s.push(1); s.push(2); assert.equal(s.pop(), 2); assert.equal(s.pop(), 1); });
test('Min Heap 排序', () => { const h = new MinHeap(); [8,3,7,1,2].forEach(x => h.push(x)); assert.deepEqual([h.pop(),h.pop(),h.pop(),h.pop(),h.pop()],[1,2,3,7,8]); });
test('Priority Queue 穩定順序', () => { const q = new PriorityQueue(); q.enqueue('a',2); q.enqueue('b',1); q.enqueue('c',1); assert.deepEqual([q.dequeue().value,q.dequeue().value,q.dequeue().value],['b','c','a']); });
test('Graph 鄰接串列與節點刪除', () => { const g = new Graph(false); g.addNode('A'); g.addNode('B'); g.addEdge('A','B',3); assert.deepEqual(g.neighbors('B'),[{to:'A',weight:3}]); g.removeNode('A'); assert.equal(g.neighbors('B').length,0); });
