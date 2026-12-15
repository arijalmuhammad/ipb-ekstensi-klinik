/* CCare Farmasi — service worker: alarm pemantau, notifikasi Windows, bunyi, lencana ikon */
(() => {   // dibungkus: berbagi service worker dengan modul lain (hindari bentrok nama)
'use strict';
const BAWAAN = { aktif: true, interval: 3, bunyi: true, notifSistem: true, bunyiPilih: 'kapsul', volume: 80, ulang: 1 };
const setelan = async () => Object.assign({}, BAWAAN, (await chrome.storage.local.get('fSetelan')).fSetelan || {});
const URL_DAFTAR = 'https://c-care.ipb.ac.id/PemberianObat';
const ASAL = 'https://c-care.ipb.ac.id';

async function pasangAlarm() {
  await chrome.alarms.clear('tik');
  chrome.alarms.create('tik', { periodInMinutes: 0.5 });
}
chrome.runtime.onInstalled.addListener(async (d) => {
  await pasangAlarm(); await perbaruiLencanaAktif();
  if (false) chrome.notifications.create('pasang', { type: 'basic', iconUrl: 'ikon/128.png', title: 'CCare Farmasi terpasang', message: 'Buka C-CARE → Pemberian Obat. Sakelar On/Off ada di ikon ekstensi.' });
});
chrome.runtime.onStartup.addListener(async () => { await pasangAlarm(); await perbaruiLencanaAktif(); });

async function perbaruiLencanaAktif() {
  if ((await chrome.storage.local.get('peran')).peran !== 'farmasi') return;   // lencana milik peran aktif
  const s = await setelan();
  if (!s.aktif) { await chrome.action.setBadgeText({ text: 'OFF' }); await chrome.action.setBadgeBackgroundColor({ color: '#6B7C8A' }); }
  else { const n = (await chrome.storage.session.get('jumlahMenunggu')).jumlahMenunggu; await chrome.action.setBadgeText({ text: n ? String(n) : '' }); await chrome.action.setBadgeBackgroundColor({ color: '#B91C1C' }); }
}
chrome.storage.onChanged.addListener((c, area) => { if (area === 'local' && c.fSetelan) perbaruiLencanaAktif(); });

async function tabDaftar() {
  const semua = await chrome.tabs.query({ url: [ASAL + '/PemberianObat*', ASAL + '/pemberianobat*'] });
  return semua.filter((t) => !/\/Ubah\//i.test(t.url || ''));
}

chrome.alarms.onAlarm.addListener(async (a) => {
  if (a.name !== 'tik') return;
  const s = await setelan(); if (!s.aktif || (await chrome.storage.local.get('peran')).peran !== 'farmasi') return;
  for (const t of await tabDaftar()) chrome.tabs.sendMessage(t.id, { jenis: 'tik' }).catch(() => {});
});

// Log: satu penulis (antrean berurutan) supaya catatan dari beberapa tab tidak saling timpa
let rantaiLog = Promise.resolve(), antreLog = [];
function tulisLog(entri) {
  antreLog.push(entri);
  rantaiLog = rantaiLog.then(async () => {
    if (!antreLog.length) return;
    const baru = antreLog; antreLog = [];
    try { const lama = (await chrome.storage.local.get('fLog')).fLog || []; await chrome.storage.local.set({ fLog: lama.concat(baru).slice(-600) }); } catch (e) {}
  });
}
const log = (j, sumber, p) => tulisLog({ t: Date.now(), j, s: sumber, p: String(p).slice(0, 400), v: chrome.runtime.getManifest().version });
chrome.runtime.onInstalled.addListener((d) => log('info', 'pasang', d.reason === 'update' ? 'Diperbarui dari v' + d.previousVersion : 'Dipasang (' + d.reason + ')'));

// ---------- bunyi (offscreen) ----------
let tutupBunyi;
async function bunyi(paksa = false, pilihan = null) {
  const s = await setelan();
  if ((!s.bunyi && !paksa) || !chrome.offscreen) return null;
  const nama = pilihan || s.bunyiPilih || 'kapsul';
  const pesan = { target: 'bunyi', nama, volume: Math.max(0, Math.min(100, +s.volume || 80)) / 100, ulang: paksa ? 1 : Math.max(1, Math.min(3, +s.ulang || 1)) };
  if (nama === 'sendiri') {                       // dokumen offscreen tidak bisa membaca storage → kirim datanya
    const d = (await chrome.storage.local.get('bunyiSendiri')).bunyiSendiri;
    if (d && d.data) pesan.data = d.data; else pesan.nama = 'kapsul';
  }
  let hasil = null;
  try {
    clearTimeout(tutupBunyi);
    if (!(await chrome.offscreen.hasDocument())) {
      await chrome.offscreen.createDocument({ url: 'farmasi/offscreen.html', reasons: ['AUDIO_PLAYBACK'], justification: 'Bunyi saat ada pasien baru Menunggu Obat' }).catch(() => {});
    }
    for (let i = 0; i < 20 && !hasil; i++) {      // tunggu dokumen offscreen siap menerima
      hasil = await chrome.runtime.sendMessage(pesan).catch(() => null);
      if (!hasil) await new Promise((r) => setTimeout(r, 100));
    }
    tutupBunyi = setTimeout(() => chrome.offscreen.closeDocument().catch(() => {}), 30000);
  } catch (e) { log('galat', 'bunyi', 'Bunyi gagal: ' + (e && e.message || e)); }
  if (!hasil) log('awas', 'bunyi', 'Pemutar bunyi tidak menjawab (' + nama + ')');
  return hasil;
}

// ---------- satu tab yang mengecek (hemat beban server C-CARE) ----------
const terlihat = new Map(); // tabId → waktu terakhir terlihat
async function bolehCek(tabId, kelihatan) {
  if (tabId == null) return true;
  if (kelihatan) { terlihat.set(tabId, Date.now()); return true; }
  terlihat.delete(tabId);
  const kini = Date.now();
  for (const [id, t] of terlihat) if (id !== tabId && kini - t < 10000) return false;   // tab lain sedang dilihat & mengecek
  const tabs = (await tabDaftar()).map((t) => t.id).sort((a, b) => a - b);
  return !tabs.length || tabs[0] === tabId;                                              // tab latar: hanya satu (terkecil)
}

// ---------- notifikasi pasien baru (dedup lintas tab) ----------
const hariIni = () => new Date().toLocaleDateString('sv-SE');
async function belumDiberitahu(pasien) {
  const s = (await chrome.storage.session.get('sudahNotif')).sudahNotif || {};
  const daftar = s.tanggal === hariIni() ? new Set(s.id) : new Set();
  const baru = pasien.filter((p) => p.id && !daftar.has(p.id));
  baru.forEach((p) => daftar.add(p.id));
  await chrome.storage.session.set({ sudahNotif: { tanggal: hariIni(), id: [...daftar].slice(-2000) } });
  return baru;
}

async function beriTahu(pasien, tabId) {
  const baru = await belumDiberitahu(pasien);
  if (!baru.length) return;
  bunyi();
  (async () => {   // v3.21.0: maskot tupai menyebut pasien (ccpSebut/ccpIdentitas di notif/latar.js)
    for (const p of baru.slice(0, 3)) {
      const sm = await NOTIF_POLI.getSuara(), id = p.href && sm.jenis ? await ccpIdentitas(p.href) : {};
      ccpSebut(`Resep baru masuk: ${NOTIF_POLI.sebutan(Object.assign({ nama: p.nama }, id))}. Obatnya ditunggu di Farmasi.`, 'apoteker', true);
    }
  })().catch(() => {});
  const s = await setelan(); if (!s.notifSistem) return;
  const peta = (await chrome.storage.session.get('petaNotif')).petaNotif || {};
  const tampil = baru.slice(0, 3);
  for (const p of tampil) {
    const id = 'p-' + p.id + '-' + Date.now();
    peta[id] = { href: p.href, tabId };
    chrome.notifications.create(id, {
      type: 'basic', iconUrl: 'ikon/128.png', priority: 2, requireInteraction: true, silent: true,
      title: 'Pasien baru · Menunggu Obat', message: p.nama || 'Pasien baru', contextMessage: p.poli || 'C-CARE Farmasi',
      buttons: [{ title: 'Buka di tab baru' }]
    });
  }
  if (baru.length > 3) {
    const id = 'ringkas-' + Date.now(); peta[id] = { tabId };
    chrome.notifications.create(id, { type: 'basic', iconUrl: 'ikon/128.png', silent: true, title: '+' + (baru.length - 3) + ' pasien lain Menunggu Obat', message: 'Lihat bagian atas Daftar Resep.' });
  }
  const kunci = Object.keys(peta); if (kunci.length > 100) kunci.slice(0, kunci.length - 100).forEach((k) => delete peta[k]);
  await chrome.storage.session.set({ petaNotif: peta });
}

async function bukaPasien(info, tabBaru) {
  const url = info.href ? new URL(info.href, ASAL).href : URL_DAFTAR;
  let tab = null;
  if (info.tabId != null) tab = await chrome.tabs.get(info.tabId).catch(() => null);
  if (!tab) tab = (await tabDaftar())[0] || null;
  if (tabBaru || !tab) {
    const t = await chrome.tabs.create({ url, active: true, index: tab ? tab.index + 1 : undefined, windowId: tab ? tab.windowId : undefined });
    await chrome.windows.update(t.windowId, { focused: true });
  } else {
    await chrome.tabs.update(tab.id, { url, active: true });
    await chrome.windows.update(tab.windowId, { focused: true });
  }
}
async function fokusDaftar(info) {
  let tab = info && info.tabId != null ? await chrome.tabs.get(info.tabId).catch(() => null) : null;
  if (!tab) tab = (await tabDaftar())[0];
  if (tab) { await chrome.tabs.update(tab.id, { active: true }); await chrome.windows.update(tab.windowId, { focused: true }); }
  else await chrome.tabs.create({ url: URL_DAFTAR });
}
chrome.notifications.onButtonClicked.addListener(async (id, i) => {
  const peta = (await chrome.storage.session.get('petaNotif')).petaNotif || {};
  const info = peta[id]; chrome.notifications.clear(id);
  if (info) bukaPasien(info, true);
});
chrome.notifications.onClicked.addListener(async (id) => {
  const peta = (await chrome.storage.session.get('petaNotif')).petaNotif || {};
  chrome.notifications.clear(id);
  if (id.startsWith('p-') && peta[id]) bukaPasien(peta[id], true); else fokusDaftar(peta[id]);
});

// ---------- pesan dari halaman & balon ----------
chrome.runtime.onMessage.addListener((m, pengirim, balas) => {
  if (!m || m.target === 'bunyi' || !m.jenis) return;   // hanya pesan Farmasi
  (async () => {
    if (m.jenis === 'log') { if (m.entri) tulisLog(m.entri); }
    else if (m.jenis === 'jagaTab') { if (pengirim.tab) await chrome.tabs.update(pengirim.tab.id, { autoDiscardable: false }).catch(() => {}); }   // jangan ditidurkan Hemat Memori
    else if (m.jenis === 'pasienBaru') await beriTahu(m.pasien || [], pengirim.tab && pengirim.tab.id);
    else if (m.jenis === 'lencana') { await chrome.storage.session.set({ jumlahMenunggu: m.n }); await perbaruiLencanaAktif(); }
    else if (m.jenis === 'ujiBunyi') { balas(await bunyi(true, m.nama || null)); return; }
    else if (m.jenis === 'bolehCek') { balas(await bolehCek(pengirim.tab && pengirim.tab.id, !!m.terlihat)); return; }
    else if (m.jenis === 'sesiHabis') {
      const s = await setelan();
      if (s.notifSistem) chrome.notifications.create('sesi', { type: 'basic', iconUrl: 'ikon/128.png', title: 'Sesi C-CARE habis', message: 'Pemantauan pasien baru berhenti. Silakan masuk lagi ke C-CARE.' });
    } else if (m.jenis === 'daftarTerbuka') await pasangAlarm();
    else if (m.jenis === 'status') {
      const t = await tabDaftar();
      balas({ tabDaftar: t.length, jumlah: (await chrome.storage.session.get('jumlahMenunggu')).jumlahMenunggu });
      return;
    }
    balas({ ok: true });
  })();
  return true;
});

chrome.tabs.onRemoved.addListener((id) => terlihat.delete(id));

})();
