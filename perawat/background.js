/* CCare Perawat — latar (service worker): sinkron pengaturan, migrasi, status sesi + badge, izin login otomatis,
 * hitungan peringatan, pintasan keyboard, dan info pembaruan. */
/* inti.js dimuat oleh latar.js (hub) */

const HOST = { ccare: 'https://c-care.ipb.ac.id/*', pcare: 'https://pcarejkn.bpjs-kesehatan.go.id/*' };
const RE_LOGIN_URL = /login|signin|logon|masuk/i;

// info pasien (cache daftar poli) hanya di storage.session — content script perlu akses
try { chrome.storage.session.setAccessLevel({ accessLevel: 'TRUSTED_AND_UNTRUSTED_CONTEXTS' }); } catch (e) {}

chrome.runtime.onInstalled.addListener(async (d) => {
  await pulihkanSetelan();
  await migrasi();
  const v = chrome.runtime.getManifest().version;
  if (d.reason === 'install') tulisLog('info', 'pasang', 'CCare Perawat v' + v + ' dipasang.');
  if (d.reason === 'update' && d.previousVersion !== v) {
    await chrome.storage.local.set({ infoUpdate: { dari: d.previousVersion, ke: v, waktu: Date.now(), dilihat: false } });
    tulisLog('info', 'pasang', 'Diperbarui ke v' + v + ' dari v' + d.previousVersion + '.');
  }
  hitungBadge();
});
chrome.runtime.onStartup.addListener(async () => {
  if (!(await pulihkanSetelan())) simpanSetelanAkun();
  hitungBadge();
});

/* ---------- badge "!" bila sesi berakhir di tab yang masih terbuka ---------- */
async function tabSitus() {
  const o = {};
  for (const [s, pola] of Object.entries(HOST)) { try { o[s] = (await chrome.tabs.query({ url: pola })).length > 0; } catch (e) { o[s] = false; } }
  return o;
}
async function hitungBadge() {
  if ((await chrome.storage.local.get('peran')).peran !== 'perawat') return;   // lencana milik peran aktif
  try {
    const { perawatAktif, sesiStatus = {} } = await chrome.storage.local.get(['perawatAktif', 'sesiStatus']);
    const buka = await tabSitus();
    const masalah = perawatAktif !== false && Object.keys(HOST).some((s) => buka[s] && sesiStatus[s] && sesiStatus[s].status !== 'aktif');
    await chrome.action.setBadgeText({ text: masalah ? '!' : '' });
    if (masalah) await chrome.action.setBadgeBackgroundColor({ color: '#B45309' });
    await chrome.action.setTitle({ title: perawatAktif === false ? 'CCare Perawat — Mati' : masalah ? 'CCare Perawat — sesi berakhir, perlu login' : 'CCare Perawat' });
  } catch (e) {}
}
chrome.tabs.onRemoved.addListener(() => setTimeout(hitungBadge, 300));
chrome.storage.onChanged.addListener((ch, area) => { if (area === 'local' && (ch.sesiStatus || ch.perawatAktif)) hitungBadge(); });

/* ---------- pintasan keyboard ---------- */
chrome.commands.onCommand.addListener(async (cmd) => {
  if (cmd === 'alih-aktif') {
    const { perawatAktif } = await chrome.storage.local.get('perawatAktif');
    const baru = perawatAktif === false;
    await chrome.storage.local.set({ perawatAktif: baru });
    tulisLog('info', 'pintasan', 'CCare Perawat ' + (baru ? 'dinyalakan' : 'dimatikan') + ' lewat pintasan.');
  } else if (cmd === 'buka-pengaturan') chrome.tabs.create({ url: chrome.runtime.getURL('pengaturan.html') });
});

/* ---------- antrean tulis agar pesan dari banyak tab tidak saling menimpa ---------- */
let antre = Promise.resolve();
const serial = (fn) => (antre = antre.then(fn, fn));

async function statusSesi(msg) {
  const { sesiStatus = {}, urlTerakhir = {}, kembaliKe = {} } = await chrome.storage.local.get(['sesiStatus', 'urlTerakhir', 'kembaliKe']);
  const lama = sesiStatus[msg.situs] || {};
  sesiStatus[msg.situs] = { status: msg.status, waktu: Date.now() };
  const o = { sesiStatus };
  let kembali = null;
  if (msg.status === 'login' && lama.status !== 'login') {
    // sampai di halaman login: catat halaman terakhir untuk kembali (kecuali logout sengaja)
    const { logoutSengaja = {} } = await chrome.storage.local.get('logoutSengaja');
    const sengaja = logoutSengaja[msg.situs] && Date.now() - logoutSengaja[msg.situs] < 120000;
    if (!sengaja && !msg.adaReturn && urlTerakhir[msg.situs] && !kembaliKe[msg.situs]) { kembaliKe[msg.situs] = { url: urlTerakhir[msg.situs], waktu: Date.now() }; o.kembaliKe = kembaliKe; }
  }
  if (msg.status === 'aktif' && msg.url) {
    // PCare: halaman dalam terikat sesi/state; kembali ke URL lama memicu galat & login berulang
    if (msg.situs !== 'pcare' && lama.status === 'login' && kembaliKe[msg.situs] && Date.now() - kembaliKe[msg.situs].waktu < 15 * 60000) kembali = kembaliKe[msg.situs].url;
    if (kembaliKe[msg.situs] && lama.status === 'login') { delete kembaliKe[msg.situs]; o.kembaliKe = kembaliKe; }
    try { if (!RE_LOGIN_URL.test(new URL(msg.url).pathname)) { urlTerakhir[msg.situs] = msg.url; o.urlTerakhir = urlTerakhir; } } catch (e) {}
  }
  if (lama.status !== msg.status && msg.status === 'aktif' && lama.status === 'login') tulisLog('info', 'sesi', 'Login ' + (msg.situs === 'pcare' ? 'PCare' : 'C-CARE') + ' berhasil.');
  await chrome.storage.local.set(o);
  return { ok: true, kembali };
}

async function izinLogin(situs) {
  const s = await chrome.storage.local.get(['loginCoba', 'loginGagal', 'logoutSengaja']);
  const now = Date.now(), nama = situs === 'pcare' ? 'PCare' : 'C-CARE';
  if (s.logoutSengaja && s.logoutSengaja[situs] && now - s.logoutSengaja[situs] < 120000) return { ok: false, alasan: 'Anda baru saja logout; tidak masuk otomatis.' };
  if (s.loginGagal && s.loginGagal[situs] && now - s.loginGagal[situs] < 10 * 60000) return { ok: false, alasan: 'Login otomatis sebelumnya gagal; dijeda 10 menit.' };
  const coba = ((s.loginCoba || {})[situs] || []).filter((t) => now - t < 10 * 60000);
  if (coba.length >= 2) {
    tulisLog('awas', 'sesi', 'Login otomatis ' + nama + ' mencapai batas 2 kali / 10 menit.');
    return { ok: false, alasan: 'Sudah 2 kali mencoba dalam 10 menit.' };
  }
  coba.push(now);
  await chrome.storage.local.set({ loginCoba: Object.assign({}, s.loginCoba, { [situs]: coba }) });
  tulisLog('info', 'sesi', 'Login otomatis ' + nama + ' (percobaan ' + coba.length + ').');
  return { ok: true };
}

async function hitungPeringatan(msg) {
  const { peringatanHitung = {} } = await chrome.storage.local.get('peringatanHitung');
  const hari = tglHariIni();
  const h = peringatanHitung.tanggal === hari ? peringatanHitung : { tanggal: hari, jumlah: 0 };
  h.jumlah += Math.max(1, +msg.n || 1);
  await chrome.storage.local.set({ peringatanHitung: h });
  if (h.jumlah <= 20) tulisLog('info', 'peringatan', 'Peringatan disembunyikan di ' + (/pcare/.test(msg.situs || '') ? 'PCare' : 'C-CARE') + ' (pola: ' + String(msg.pola || '-').slice(0, 60) + ').');
}

chrome.runtime.onMessage.addListener((msg, sender, balas) => {
  if (!msg || !msg.aksi) return;   // pesan modul lain (Farmasi/TTD) tidak dijawab di sini
  (async () => {
    try {
      switch (msg && msg.aksi) {
        case 'pulihkanSetelan': return balas({ ok: true, dipulihkan: await pulihkanSetelan() });
        case 'simpanSetelanAkun': return balas({ ok: await simpanSetelanAkun() });
        case 'log': await serial(() => tulisLog(msg.level || 'info', msg.sumber || 'halaman', msg.teks || '')); return balas({ ok: true });
        case 'statusSesi': return balas(await serial(() => statusSesi(msg)));
        case 'izinLogin': return balas(await serial(() => izinLogin(msg.situs)));
        case 'loginGagal': await serial(async () => {
          const { loginGagal = {} } = await chrome.storage.local.get('loginGagal'); loginGagal[msg.situs] = Date.now();
          await chrome.storage.local.set({ loginGagal });
          await tulisLog('galat', 'sesi', 'Login otomatis ' + (msg.situs === 'pcare' ? 'PCare' : 'C-CARE') + ' gagal (pesan salah di halaman). Dijeda 10 menit.');
        }); return balas({ ok: true });
        case 'logoutSengaja': await serial(async () => {
          const { logoutSengaja = {}, kembaliKe = {} } = await chrome.storage.local.get(['logoutSengaja', 'kembaliKe']);
          logoutSengaja[msg.situs] = Date.now(); delete kembaliKe[msg.situs];
          await chrome.storage.local.set({ logoutSengaja, kembaliKe });
        }); return balas({ ok: true });
        case 'tandaiKembali': await serial(async () => {
          const { kembaliKe = {} } = await chrome.storage.local.get('kembaliKe');
          kembaliKe[msg.situs] = { url: msg.url, waktu: Date.now() };
          await chrome.storage.local.set({ kembaliKe });
        }); return balas({ ok: true });
        case 'hitungPeringatan': await serial(() => hitungPeringatan(msg)); return balas({ ok: true });
        case 'bukaTab': if (/^https:\/\/(c-care\.ipb\.ac\.id|pcarejkn\.bpjs-kesehatan\.go\.id)\//.test(msg.url || '')) await chrome.tabs.create({ url: msg.url, index: sender.tab ? sender.tab.index + 1 : undefined }); return balas({ ok: true });
        case 'muatUlang': balas({ ok: true }); return setTimeout(() => chrome.runtime.reload(), 150);
        case 'periksaDaftar': case 'bukaCppt': case 'cpptDisimpan': case 'sembunyikanSiap': case 'ujiBunyi': case 'cekSekarang':
        case 'mulai': case 'tunda': case 'lanjut': case 'stop': case 'kirim': case 'kirimTanggal': case 'sinkronStatus': case 'tutupHasil': case 'aturAlarm': return;   // dijawab dokter/latar.js & dokter/scan-latar.js   // dijawab pendengar di dokter/latar.js
        default: return balas({ ok: false, galat: 'aksi tidak dikenal' });
      }
    } catch (e) { tulisLog('galat', 'latar', 'Galat pesan ' + (msg && msg.aksi) + ': ' + (e.message || e)); balas({ ok: false, galat: String(e.message || e) }); }
  })();
  return true;
});
