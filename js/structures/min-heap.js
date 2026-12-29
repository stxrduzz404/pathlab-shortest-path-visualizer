export class MinHeap {
  constructor(compare = (a, b) => a - b) { this.items = []; this.compare = compare; }
  push(value) { const a = this.items; a.push(value); let i = a.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (this.compare(a[p], a[i]) <= 0) break; [a[p], a[i]] = [a[i], a[p]]; i = p; } }
  pop() { const a = this.items; if (!a.length) return undefined; const min = a[0]; const last = a.pop(); if (a.length) { a[0] = last; let i = 0; for (;;) { let child = i * 2 + 1; if (child >= a.length) break; if (child + 1 < a.length && this.compare(a[child + 1], a[child]) < 0) child++; if (this.compare(a[i], a[child]) <= 0) break; [a[i], a[child]] = [a[child], a[i]]; i = child; } } return min; }
  get size() { return this.items.length; }
  values() { return [...this.items]; }
}
