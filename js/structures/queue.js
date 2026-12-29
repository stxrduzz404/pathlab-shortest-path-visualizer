export class Queue {
  constructor() { this.items = []; this.head = 0; }
  enqueue(value) { this.items.push(value); }
  dequeue() { if (this.isEmpty()) return undefined; const value = this.items[this.head++]; if (this.head > 1024 && this.head * 2 > this.items.length) { this.items = this.items.slice(this.head); this.head = 0; } return value; }
  isEmpty() { return this.head >= this.items.length; }
  get size() { return this.items.length - this.head; }
  values() { return this.items.slice(this.head); }
}
