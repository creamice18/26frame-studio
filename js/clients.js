import { db } from './supabase.js';
import { show, all, must, writable, esc, options, $ } from './util.js';
import { waNumber } from './logic.js';
import { removeGallery } from './galleries.js';
const steps = ['booking', 'foto', 'pilih', 'edit', 'kirim', 'selesai'];

export async function clientsPage(id) {
  const list = await all('clients'), c = list.find(x => x.id === id) || {};
  show(`<h1>Klien</h1>
  <details class="glass panel"${c.id ? ' open' : ''}><summary>${c.id ? 'Ubah klien' : 'Tambah klien'}</summary><form id="f">
    <label>Nama<input name="name" required value="${esc(c.name)}"></label>
    <label>Nomor WhatsApp<input name="whatsapp" inputmode="tel" value="${esc(c.whatsapp)}"></label>
    <label>Paket<select name="package">${options([['basic', 'Basic'], ['premium', 'Premium']], c.package)}</select></label>
    <label>Batas foto<input name="photo_limit" type="number" min="1" required value="${c.photo_limit || 20}"></label>
    <label>Status<select name="status">${options(steps.map(s => [s, s]), c.status)}</select></label>
    <button class="wide">Simpan klien</button>${c.id ? '<p class="note"><button type="button" class="ghost" id="del">Hapus klien</button></p>' : ''}
  </form></details>
  <div class="strip">${list.map(x => `<article class="frame"><a href="#klien/${x.id}"><h2>${esc(x.name)}</h2><p>${esc(x.package)}, ${x.photo_limit} foto</p>
    <meter max="6" value="${steps.indexOf(x.status) + 1}"></meter><p>${esc(x.status)}</p></a>
    ${x.whatsapp ? `<a class="chip" href="https://wa.me/${waNumber(x.whatsapp)}" target="_blank" rel="noopener">WhatsApp</a>` : ''}</article>`).join('') || '<p>Belum ada klien. Tambahkan yang pertama.</p>'}</div>`);
  const f = $('#f');
  f.package.onchange = () => f.photo_limit.value = f.package.value === 'premium' ? 30 : 20;
  f.onsubmit = async e => {
    e.preventDefault(); if (!writable()) return;
    const row = Object.fromEntries(new FormData(f)); if (c.id) row.id = c.id;
    must(await db.from('clients').upsert(row));
    c.id ? location.hash = 'klien' : clientsPage();
  };
  if ($('#del')) $('#del').onclick = async () => {
    if (!writable() || !confirm('Hapus klien beserta galerinya?')) return;
    for (const g of await all('galleries', ['client_id', c.id])) await removeGallery(g.id);
    must(await db.from('clients').delete().eq('id', c.id)); location.hash = 'klien';
  };
}
