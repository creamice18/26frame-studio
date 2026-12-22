export const hasOverlap = (list, c) => list.some(s => s.id !== c.id && new Date(c.starts_at) < new Date(s.ends_at) && new Date(c.ends_at) > new Date(s.starts_at));
export const validRange = (a, b) => new Date(b) > new Date(a);
export function fitSize(w, h, max) { const k = Math.min(1, max / Math.max(w, h)); return [Math.round(w * k), Math.round(h * k)]; }
export const natural = new Intl.Collator('id', { numeric: true }).compare;
export const fileList = names => [...names].sort(natural).join('\n');
export const wibDate = t => new Date(new Date(t).getTime() + 7 * 36e5).toISOString().slice(0, 10);
export const wibTime = t => new Date(new Date(t).getTime() + 7 * 36e5).toISOString().slice(11, 16);
export const waNumber = n => (n || '').replace(/\D/g, '').replace(/^0/, '62');
