import { db } from './supabase.js';
export const $ = s => document.querySelector(s);
export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const state = { admin: false, demo: false };
export function show(html) { const v = $('#view'); v.innerHTML = html; v.classList.remove('enter'); void v.offsetWidth; v.classList.add('enter'); }
export function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(t.timer); t.timer = setTimeout(() => t.classList.remove('on'), 3500); }
const soon = d => new Date(Date.now() + d * 864e5).toISOString();
const sample = {
  clients: [{ id: 'a', name: 'Contoh: Sinta', whatsapp: '', package: 'basic', photo_limit: 20, status: 'pilih' }, { id: 'b', name: 'Contoh: Dimas', whatsapp: '', package: 'premium', photo_limit: 30, status: 'booking' }],
  sessions: [{ id: 's', client_id: 'b', starts_at: soon(1), ends_at: soon(1.05), location: 'Waduk Cipancuh' }],
  galleries: [{ id: 'g', client_id: 'a', code: 'demo', locked_at: null }], photos: [], selections: []
};
export async function all(table, filter) {
  if (state.demo) return sample[table].filter(r => !filter || r[filter[0]] === filter[1]);
  let q = db.from(table).select('*'); if (filter) q = q.eq(...filter);
  return must(await q);
}
export function must({ data, error }) { if (error) throw new Error(error.message); return data; }
export function writable() { if (state.demo) toast('Mode demo: data tidak disimpan.'); return !state.demo; }
export const options = (list, sel) => list.map(([v, t]) => `<option value="${esc(v)}"${v === sel ? ' selected' : ''}>${esc(t)}</option>`).join('');
