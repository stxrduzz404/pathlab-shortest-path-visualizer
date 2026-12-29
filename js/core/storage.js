export function save(key, value) { try { localStorage.setItem(`pathlab:${key}`, JSON.stringify(value)); return true; } catch { return false; } }
export function load(key, fallback) { try { const value = localStorage.getItem(`pathlab:${key}`); return value ? JSON.parse(value) : fallback; } catch { return fallback; } }
export function clearAll() { for (const key of Object.keys(localStorage)) if (key.startsWith('pathlab:')) localStorage.removeItem(key); }
export function download(name, content, type = 'application/json') { const blob = new Blob([content], { type: `${type};charset=utf-8` }), url = URL.createObjectURL(blob), link = document.createElement('a'); link.href = url; link.download = name; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); }
export function csv(rows) { return '\uFEFF' + rows.map(row => row.map(v => `"${String(v ?? '').replaceAll('"', '""')}"`).join(',')).join('\r\n'); }
