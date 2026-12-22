import { db } from './supabase.js';
import { show, all, must, writable, esc, options, toast, $ } from './util.js';
import { fitSize, fileList, waNumber } from './logic.js';
let fresh;

export async function removeGallery(id) {
  const paths = (await all('photos', ['gallery_id', id])).flatMap(p => [p.path, p.thumb_path]);
  for (let i = 0; i < paths.length; i += 100) must(await db.storage.from('foto').remove(paths.slice(i, i + 100)));
  must(await db.from('galleries').delete().eq('id', id));
}
async function shrink(bitmap, max, path) {
  const [w, h] = fitSize(bitmap.width, bitmap.height, max), c = Object.assign(document.createElement('canvas'), { width: w, height: h });
  c.getContext('2d').drawImage(bitmap, 0, 0, w, h);
  const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .8));
  if (!blob) throw new Error('gagal mengecilkan');
  must(await db.storage.from('foto').upload(path, blob, { contentType: 'image/jpeg' }));
}
async function upload(gid, files, i = 0, failed = []) {
  for (const file of files) {
    $('#prog').textContent = `Mengunggah ${++i} dari ${files.length}: ${file.name}`;
    const key = `${gid}/${crypto.randomUUID()}`;
    try {
      const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
      await shrink(bmp, 1600, key + '.jpg'); await shrink(bmp, 400, key + '_t.jpg'); bmp.close();
      must(await db.from('photos').insert({ gallery_id: gid, original_name: file.name, path: key + '.jpg', thumb_path: key + '_t.jpg' }));
    } catch { failed.push(file); await db.storage.from('foto').remove([key + '.jpg', key + '_t.jpg']); }
  }
  return failed;
}
export async function galleriesPage(id) {
  const [list, clients] = await Promise.all([all('galleries'), all('clients')]);
  const client = g => clients.find(c => c.id === g.client_id) || {};
  const g = list.find(x => x.id === id);
  if (!g) {
    show(`<h1>Galeri</h1><form id="f" class="glass panel"><label>Klien<select name="c" required>${options(clients.map(c => [c.id, c.name]))}</select></label>
      <label>PIN 6 angka<input name="pin" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" required></label><button class="wide">Buat galeri</button></form>
      <div class="strip">${list.map(x => `<article class="frame"><a href="#galeri/${x.id}"><h2>${esc(client(x).name)}</h2><p>${x.locked_at ? 'Pilihan terkunci' : 'Menunggu pilihan'}</p></a></article>`).join('')}</div>`);
    $('#f').onsubmit = async e => {
      e.preventDefault(); if (!writable()) return;
      const f = e.target, code = must(await db.rpc('buat_galeri', { cid: f.c.value, pin: f.pin.value }));
      fresh = { code, pin: f.pin.value };
      const row = (await all('galleries', ['code', code]))[0]; location.hash = 'galeri/' + row.id;
    };
    return;
  }
  const c = client(g), [photos, picks] = await Promise.all([all('photos', ['gallery_id', id]), all('selections', ['gallery_id', id])]);
  const chosen = fileList(photos.filter(p => picks.some(s => s.photo_id === p.id)).map(p => p.original_name));
  const link = `${location.origin}${location.pathname}#g/${g.code}`;
  const msg = `Halo ${c.name}, silakan pilih foto Anda: ${link}` + (fresh?.code === g.code ? ` (PIN: ${fresh.pin})` : '');
  show(`<h1>${esc(c.name)}</h1><div class="glass panel"><p>${photos.length} foto, ${picks.length} dari ${c.photo_limit} dipilih${g.locked_at ? ', terkunci' : ''}</p>
    ${fresh?.code === g.code ? `<p>PIN: <b>${fresh.pin}</b> (hanya tampil sekarang)</p>` : ''}
    <p class="note"><a class="chip" target="_blank" rel="noopener" href="https://wa.me/${waNumber(c.whatsapp)}?text=${encodeURIComponent(msg)}">Kirim lewat WhatsApp</a> <a class="chip" href="#g/${g.code}">Lihat halaman klien</a></p></div>
    <div class="glass panel"><label>Unggah foto (pilih lewat File Manager agar nama asli tetap)<input id="files" type="file" multiple></label><p id="prog" class="note"></p><button id="retry" class="ghost" hidden>Ulangi yang gagal</button></div>
    <div class="glass panel"><h2>Nama file terpilih</h2><pre>${esc(chosen) || 'Belum ada.'}</pre><button id="copy" class="ghost">Salin daftar</button> ${g.locked_at ? '<button id="unlock" class="ghost">Buka kunci</button>' : ''} <button id="del" class="ghost">Hapus galeri</button></div>`);
  const run = async files => {
    if (!files.length || !writable()) return;
    $('#files').disabled = true;
    const bad = await upload(id, files);
    if (!bad.length) { toast('Semua foto terunggah.'); return galleriesPage(id); }
    $('#files').disabled = false; $('#prog').textContent = 'Gagal: ' + bad.map(f => f.name).join(', ');
    $('#retry').hidden = false; $('#retry').onclick = () => run(bad);
  };
  $('#files').onchange = e => run([...e.target.files].filter(f => /\.(jpe?g|png|webp)$/i.test(f.name)));
  $('#copy').onclick = () => navigator.clipboard.writeText(chosen).then(() => toast('Daftar disalin.'));
  if ($('#unlock')) $('#unlock').onclick = async () => { if (writable()) { must(await db.from('galleries').update({ locked_at: null }).eq('id', id)); galleriesPage(id); } };
  $('#del').onclick = async () => { if (writable() && confirm('Hapus galeri dan semua fotonya?')) { await removeGallery(id); location.hash = 'galeri'; } };
}
