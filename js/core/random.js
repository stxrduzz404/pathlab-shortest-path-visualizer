export function randomGenerator(seed) { let state = (Number(seed) >>> 0) || 1; return () => { state = (1664525 * state + 1013904223) >>> 0; return state / 4294967296; }; }
