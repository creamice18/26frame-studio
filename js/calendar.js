import { db } from './supabase.js';
import { show, all, must, writable, esc, options, toast, $ } from './util.js';
import { hasOverlap, validRange, wibDate, wibTime } from './logic.js';
let month, day;

export async function calendarPage() {
  day ||= wibDate(Date.now()); month ||= day.slice(0, 7);
  const [list, clients] = await Promise.all([all('sessions'), all('clients')]);
  const [y, m] = month.split('-').map(Number), lead = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7, count = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const today = list.filter(s => wibDate(s.starts_at) === day).sort((a, b) => new Date(a.starts_at) - new Date(b.starts_at));
  const name = id => clients.find(c => c.id === id)?.name || 'Tanpa klien';
  show(`<h1>Jadwal</h1><div class="glass panel">
    <div class="between"><button class="ghost" data-m="-1" aria-label="Bulan sebelumnya">‹</button><h2>${new Date(Date.UTC(y, m - 1, 15)).toLocaleDateString('id', { month: 'long', year: 'numeric' })}</h2><button class="ghost" data-m="1" aria-label="Bulan berikutnya">›</button></div>
    <div class="cal">${['Sn', 'Sl', 'Rb', 'Km', 'Jm', 'Sb', 'Mg'].map(d => `<small>${d}</small>`).join('')}${'<span></span>'.repeat(lead)}
    ${Array.from({ length: count }, (_, i) => { const d = `${month}-${String(i + 1).padStart(2, '0')}`; return `<button data-d="${d}" class="${d === day ? 'sel' : ''}${list.some(s => wibDate(s.starts_at) === d) ? ' has' : ''}">${i + 1}</button>`; }).join('')}</div></div>
    <div class="strip">${today.map(s => `<article class="frame"><h2>${wibTime(s.starts_at)}–${wibTime(s.ends_at)} WIB</h2><p>${esc(name(s.client_id))}${s.location ? ', ' + esc(s.location) : ''}</p><button class="chip" data-e="${s.id}">Ubah</button></article>`).join('') || '<p>Tidak ada sesi pada tanggal ini.</p>'}</div>
    <form id="f" class="glass panel"><input type="hidden" name="id"><h2>Sesi ${day}</h2>
    <label>Klien<select name="client_id"><option value="">Tanpa klien</option>${options(clients.map(c => [c.id, c.name]))}</select></label>
    <label>Mulai<input type="time" name="a" required></label><label>Selesai<input type="time" name="b" required></label>
    <label>Lokasi<input name="location"></label><button class="wide">Simpan sesi</button>
    <p class="note"><button type="button" class="ghost" id="del" hidden>Hapus sesi</button></p></form>`);
  const f = $('#f');
  document.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { day = b.dataset.d; calendarPage(); });
  document.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { month = new Date(Date.UTC(y, m - 1 + +b.dataset.m, 1)).toISOString().slice(0, 7); day = month + '-01'; calendarPage(); });
  document.querySelectorAll('[data-e]').forEach(b => b.onclick = () => {
    const s = list.find(x => x.id === b.dataset.e);
    f.elements.id.value = s.id; f.client_id.value = s.client_id || ''; f.a.value = wibTime(s.starts_at); f.b.value = wibTime(s.ends_at); f.elements.location.value = s.location || '';
    $('#del').hidden = false; f.scrollIntoView({ behavior: 'smooth' });
  });
  f.onsubmit = async e => {
    e.preventDefault();
    const row = { client_id: f.client_id.value || null, location: f.elements.location.value, starts_at: `${day}T${f.a.value}:00+07:00`, ends_at: `${day}T${f.b.value}:00+07:00` };
    if (f.elements.id.value) row.id = f.elements.id.value;
    if (!validRange(row.starts_at, row.ends_at)) return toast('Jam selesai harus setelah jam mulai.');
    if (hasOverlap(list, row) && !confirm('Jam ini bentrok dengan sesi lain. Tetap simpan?')) return;
    if (!writable()) return;
    must(await db.from('sessions').upsert(row)); calendarPage();
  };
  $('#del').onclick = async () => { if (writable() && confirm('Hapus sesi ini?')) { must(await db.from('sessions').delete().eq('id', f.elements.id.value)); calendarPage(); } };
}
