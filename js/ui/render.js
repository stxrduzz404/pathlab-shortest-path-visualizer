export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
export function escapeHtml(value) { return String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]); }
export function message(text, bad = false) { const box = $('#toast'); if (!box) return; box.textContent = text; box.className = `toast show ${bad ? 'bad' : ''}`; clearTimeout(message.timer); message.timer = setTimeout(() => box.classList.remove('show'), 4000); }
export function button(text, id, extra = '') { return `<button id="${id}" ${extra}>${text}</button>`; }
