import { configured, db } from './supabase.js';
import { signIn, signOut, requireAdmin } from './auth.js';
import { $, esc, show, all, state, toast } from './util.js';
import { wibDate, wibTime } from './logic.js';
import { clientsPage } from './clients.js';
import { calendarPage } from './calendar.js';
import { galleriesPage } from './galleries.js';
import { clientGallery } from './client-gallery.js';
const root = document.documentElement, tabs = ['beranda', 'klien', 'jadwal', 'galeri'];

$('#theme').onclick = e => {
  const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
  const apply = () => { root.dataset.theme = next; try { localStorage.theme = next; } catch {} };
  const r = e.currentTarget.getBoundingClientRect();
  root.style.setProperty('--x', r.x + r.width / 2 + 'px'); root.style.setProperty('--y', r.y + r.height / 2 + 'px');
  document.startViewTransition ? document.startViewTransition(apply) : apply();
};
addEventListener('pointermove', e => { root.style.setProperty('--px', e.clientX + 'px'); root.style.setProperty('--py', e.clientY + 'px'); });

function login() {
  show(`<h1 class="giant">Ruang<br>gelap<br>digital</h1><form id="f" class="glass panel">
    <label>Email<input name="email" type="email" autocomplete="username" required></label>
    <label>Password<input name="password" type="password" autocomplete="current-password" required></label><button class="wide">Masuk</button></form>
    ${configured ? '' : '<p class="note">Supabase belum diisi. <button id="demo" class="ghost">Lihat tampilan demo</button></p>'}`);
  $('#f').onsubmit = async e => {
    e.preventDefault(); if (!configured) return toast('Isi js/config.js terlebih dahulu.');
    try { await signIn(e.target.email.value, e.target.password.value); state.admin = true; render(); } catch (err) { toast(err.message); }
  };
  if ($('#demo')) $('#demo').onclick = () => { state.demo = true; render(); };
}
async function home() {
  const [c, s, g] = await Promise.all([all('clients'), all('sessions'), all('galleries')]);
  const next = s.filter(x => new Date(x.ends_at) > Date.now()).sort((a, b) => new Date(a.starts_at) - new Date(b.starts_at)).slice(0, 3);
  show(`<h1 class="giant">${new Date().getDate()}<small>${new Date().toLocaleDateString('id', { weekday: 'long', month: 'long' })}</small></h1>
    <div class="glass panel tally"><a href="#klien"><b>${c.filter(x => x.status !== 'selesai').length}</b>proyek berjalan</a><a href="#galeri"><b>${g.filter(x => !x.locked_at).length}</b>menunggu pilihan</a></div>
    <div class="strip">${next.map(x => `<article class="frame"><h2>${wibDate(x.starts_at)}, ${wibTime(x.starts_at)}</h2><p>${esc(c.find(y => y.id === x.client_id)?.name || 'Tanpa klien')}, ${esc(x.location)}</p></article>`).join('') || '<p>Belum ada sesi mendatang.</p>'}</div>`);
}
async function render() {
  const [route, id] = location.hash.slice(1).split('/');
  const inside = state.admin || state.demo, guest = route === 'g';
  $('#nav').hidden = !inside || guest; $('#logout').hidden = !inside || guest;
  if (guest) return clientGallery(id);
  if (!inside) return login();
  const tab = tabs.includes(route) ? route : 'beranda';
  $('#pill').style.transform = `translateX(${tabs.indexOf(tab) * 100}%)`;
  document.querySelectorAll('nav a').forEach(a => a.hash === '#' + tab ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  try { await [home, clientsPage, calendarPage, galleriesPage][tabs.indexOf(tab)](id); }
  catch (err) { show(`<h1>Tidak bisa memuat</h1><p class="glass panel">Periksa internet, atau proyek Supabase mungkin dijeda. (${esc(err.message)})</p>`); }
}
addEventListener('hashchange', render);
addEventListener('unhandledrejection', e => toast('Gagal: ' + e.reason.message));
$('#logout').onclick = async () => { if (!state.demo) await signOut(); state.admin = state.demo = false; location.hash = ''; render(); };
if (configured) {
  try { state.admin = await requireAdmin(); } catch {}
  db.auth.onAuthStateChange(ev => { if (ev === 'SIGNED_OUT' && state.admin) { state.admin = false; render(); } });
}
render();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
