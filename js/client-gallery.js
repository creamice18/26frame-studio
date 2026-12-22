import { SUPABASE_URL, SUPABASE_KEY } from './config.js';
import { show, state, esc, toast, $ } from './util.js';
import { natural, waNumber } from './logic.js';
import { ADMIN_WA } from './kontak.js';

async function api(body) {
  if (state.demo) return { name: 'Contoh', limit: 5, locked: body.action === 'kunci', selected: body.photoIds || [], photos: Array.from({ length: 12 }, (_, i) => {
    const u = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="375"><rect width="300" height="375" fill="hsl(0 0% ${20 + i * 5}%)"/><circle cx="${90 + i * 11}" cy="150" r="60" fill="#888"/></svg>`);
    return { id: String(i), name: `IMG_${i + 1}.jpg`, url: u, thumb: u }; }) };
  const r = await fetch(`${SUPABASE_URL}/functions/v1/galeri`, { method: 'POST', headers: { 'content-type': 'application/json', apikey: SUPABASE_KEY, authorization: `Bearer ${SUPABASE_KEY}` }, body: JSON.stringify(body) });
  const d = await r.json(); if (!r.ok) throw new Error(d.error || 'Gagal terhubung.'); return d;
}
export function clientGallery(code) {
  let pin, data, picked, refreshed = 0;
  show(`<h1>Pilih foto Anda</h1><form id="f" class="glass panel"><label>PIN galeri<input name="pin" inputmode="numeric" maxlength="6" required></label><button class="wide">Buka galeri</button></form>`);
  $('#f').onsubmit = async e => {
    e.preventDefault(); pin = e.target.pin.value;
    try { data = await api({ action: 'buka', code, pin }); picked = new Set(data.selected); draw(); } catch (err) { toast(err.message); }
  };
  function draw() {
    data.photos.sort((a, b) => natural(a.name, b.name));
    show(`<h1>${esc(data.name)}</h1><div class="counter glass"><b id="n"></b><span>dari ${data.limit} foto</span></div>
      <div class="sheet">${data.photos.map(p => `<figure data-id="${p.id}"><button class="pick" aria-label="Pilih ${esc(p.name)}"><img loading="lazy" src="${esc(p.thumb)}" alt="${esc(p.name)}">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M52 7C20 5 5 24 7 52s18 43 46 41 41-20 40-46S75 6 40 11"/></svg></button>
      <figcaption><span>${esc(p.name)}</span><button class="zoom">Perbesar</button></figcaption></figure>`).join('')}</div>
      ${data.locked ? `<div class="glass panel"><p>Pilihan sudah dikunci. Beri tahu admin agar foto mulai diedit.</p><p class="note"><a class="chip" target="_blank" rel="noopener" href="https://wa.me/${waNumber(ADMIN_WA)}?text=${encodeURIComponent(`Halo 26_frame, saya ${data.name}. Saya sudah memilih ${picked.size} foto yang akan diedit. Mohon diproses, terima kasih.`)}">Hubungi admin via WhatsApp</a></p></div>` : '<div class="actions"><button id="save" class="ghost">Simpan</button><button id="lock">Kunci pilihan</button></div>'}
      <dialog id="big"><img alt=""><button>Tutup</button></dialog>`);
    const mark = () => { $('#n').textContent = picked.size; document.querySelectorAll('figure').forEach(f => { f.classList.toggle('on', picked.has(f.dataset.id)); f.querySelector('.pick').setAttribute('aria-pressed', picked.has(f.dataset.id)); }); };
    mark();
    document.querySelectorAll('figure').forEach(f => {
      const p = data.photos.find(x => x.id === f.dataset.id);
      f.querySelector('.pick').onclick = () => {
        if (data.locked) return;
        if (picked.has(p.id)) picked.delete(p.id); else if (picked.size < data.limit) picked.add(p.id); else return toast(`Batas ${data.limit} foto sudah tercapai.`);
        mark();
      };
      f.querySelector('.zoom').onclick = () => { $('#big img').src = p.url; $('#big').showModal(); };
      f.querySelector('img').onerror = async () => {
        if (Date.now() - refreshed < 60000) return; refreshed = Date.now();
        try { data = await api({ action: 'buka', code, pin }); draw(); } catch (err) { toast(err.message); }
      };
    });
    $('#big button').onclick = () => $('#big').close();
    const send = async action => {
      try { const d = await api({ action, code, pin, photoIds: [...picked] }); toast(action === 'kunci' ? 'Pilihan dikunci. Terima kasih!' : 'Pilihan disimpan.'); if (action === 'kunci') { data = d; picked = new Set(d.selected); draw(); $('.sheet + .panel').scrollIntoView({ behavior: 'smooth' }); } }
      catch (err) { toast(err.message + ' Pilihan Anda masih ada, coba lagi.'); }
    };
    if ($('#save')) { $('#save').onclick = () => send('simpan'); $('#lock').onclick = () => confirm(`Kunci ${picked.size} foto? Tidak bisa diubah lagi.`) && send('kunci'); }
  }
}
