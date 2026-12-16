/* Balon ekstensi: profesi aktif | sakelar Aktif/Mati, pintasan utama per profesi, lalu bilah Log · Perbarui · Profesi · Atur.
   Sakelar memakai kunci yang sudah ada per profesi; hanya Front Office memakai kunci baru foAktif (dibaca latar.js). */
const $ = (id) => document.getElementById(id);
const NAMA = { perawat: 'Perawat', farmasi: 'Farmasi', fo: 'Front Office', dokter: 'Dokter', atlm: 'ATLM', bidan: 'Bidan', gizi: 'Nutrisionis' };
const IKON = {
  dokter: '<path d="M11 2v2M5 2v2M5 3H4a2 2 0 0 0-2 2v4a6 6 0 0 0 12 0V5a2 2 0 0 0-2-2h-1"/><path d="M8 15a6 6 0 0 0 12 0v-3"/><circle cx="20" cy="10" r="2"/>',
  perawat: '<path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7Z"/>',
  farmasi: '<path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z"/><path d="m8.5 8.5 7 7"/>',
  atlm: '<path d="M9 2v6L4 18a2 2 0 0 0 2 3h12a2 2 0 0 0 2-3L15 8V2"/><path d="M8 2h8M7 14h10"/>',
  bidan: '<circle cx="12" cy="5" r="3"/><path d="M7 22v-6a5 5 0 0 1 10 0v6M10 14a2 2 0 1 0 4 0"/>',
  gizi: '<path d="M12 7c-1-3-4-4-6-3-3 2-3 7-1 11 2 4 4 6 7 4 3 2 5 0 7-4 2-4 2-9-1-11-2-1-5 0-6 3Z"/><path d="M12 7c0-2 1-4 3-5"/>',
  fo: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>'
};
/* baca dan tulis status aktif sesuai profesi */
const KUNCI = {
  perawat: { baca: (d) => d.perawatAktif !== false, tulis: (on) => ({ perawatAktif: on }) },
  dokter: { baca: (d) => !(d.isiCepat && d.isiCepat.mati), tulis: (on, d) => ({ isiCepat: Object.assign({}, d.isiCepat, { mati: !on }) }) },   // sama dengan sakelar "Alvisya Dokter aktif" di Pengaturan
  fo: { baca: (d) => d.foAktif !== false, tulis: (on) => ({ foAktif: on }) },
  atlm: { baca: (d) => d.atlmAktif !== false, tulis: (on) => ({ atlmAktif: on }) },
  bidan: { baca: (d) => d.bidanAktif !== false, tulis: (on) => ({ bidanAktif: on }) },
  gizi: { baca: (d) => d.giziAktif !== false, tulis: (on) => ({ giziAktif: on }) },
  farmasi: { baca: (d) => !d.fSetelan || d.fSetelan.aktif !== false, tulis: (on, d) => ({ fSetelan: Object.assign({}, d.fSetelan, { aktif: on }) }) }
};
let peran;

/* pintasan per profesi: [label, ikon, alamat]; alamat tanpa https = halaman ekstensi */
const CC = 'https://c-care.ipb.ac.id', PC = 'https://pcarejkn.bpjs-kesehatan.go.id/eclaim';
const G = {
  rekap: '<path d="M3 3v18h18"/><path d="M7 16V11M12 16V7M17 16v-3"/>',
  daftar: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  pcare: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/>',
  obat: '<path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z"/><path d="m8.5 8.5 7 7"/>',
  ttd: '<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M9 15c1-2 2-2 3 0s2 2 3 0"/>',
  cetak: '<path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
  web: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15 15 0 0 1 0 20 15 15 0 0 1 0-20"/>',
  log: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6M8 13h8M8 17h8"/>',
  baru: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
  atur: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.9 4.9 7 7M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1 7 17M17 7l2.1-2.1"/>',
  ganti: '<path d="M16 3h5v5"/><path d="M4 20 21 3"/><path d="M21 16v5h-5"/><path d="m15 15 6 6"/><path d="M4 4l5 5"/>'
};
const PERBARUI = ['Perbarui', 'baru', 'pengaturan.html#pembaruan'];
const GANTI = ['Profesi', 'ganti', 'peran.html'];   // dibuka di balon ini juga, bukan tab baru
const LOG = ['Log', 'log', 'pengaturan.html#log'], ATUR = ['Atur', 'atur', 'pengaturan.html'], TTD = ['Tablet TTD', 'ttd', 'ttd/popup.html'], CCARE = ['C-CARE', 'daftar', CC], PCARE = ['PCare', 'pcare', PC];
const PINTAS = {
  perawat: [['Rekap UGD', 'rekap', CC + '/Poli/Index/5#rekap-ugd'], ['Daftar Poli', 'daftar', CC + '/Poli/Index/1'], PCARE, TTD],
  dokter: [['Daftar Poli', 'daftar', CC + '/Poli/Index/1'], PCARE, TTD],
  farmasi: [['Pemberian Obat', 'obat', CC + '/PemberianObat'], CCARE, TTD],
  fo: [['Pos Cetak', 'cetak', 'pengaturan.html#cetak'], CCARE, TTD],
  atlm: [['Laboratorium', 'daftar', CC + '/Laboratorium'], CCARE, TTD],
  gizi: [CCARE, TTD]   // fitur menyusul
};
PINTAS.bidan = PINTAS.perawat;   // v3.28.0 sementara: Bidan = Perawat
const BAWAH = [LOG, PERBARUI, GANTI, ATUR];   // bilah bawah, sama untuk semua profesi
const tombol = ([t, g, u]) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + G[g] + '</svg><span></span>';
  b.lastChild.textContent = t;
  b.addEventListener('click', () => {
    if (u === 'peran.html') { location.href = u; return; }
    chrome.tabs.create({ url: /^https:/.test(u) ? u : chrome.runtime.getURL(u) }); window.close();
  });
  return b;
};
function pintasan() {
  $('pintas').replaceChildren(...(PINTAS[peran] || []).map(tombol));
  $('bawah').replaceChildren(...BAWAH.map(tombol));
}

async function tampil() {
  const d = await chrome.storage.local.get(['peran', 'perawatAktif', 'isiCepat', 'foAktif', 'fSetelan', 'atlmAktif', 'bidanAktif', 'giziAktif']);
  peran = d.peran;
  if (!KUNCI[peran]) { location.href = 'peran.html'; return; }
  const on = KUNCI[peran].baca(d);
  $('nama').textContent = NAMA[peran];
  $('ikon').innerHTML = '<svg viewBox="0 0 24 24">' + IKON[peran] + '</svg>';
  $('sakelar').setAttribute('aria-checked', String(on));
  $('sakelar').setAttribute('aria-label', NAMA[peran] + (on ? ' aktif' : ' mati'));
  $('sakelar').title = on ? 'Aktif. Klik untuk mematikan.' : 'Mati. Klik untuk menyalakan.';
  $('balon').classList.toggle('mati', !on);
  const v = chrome.runtime.getManifest ? ' · v' + chrome.runtime.getManifest().version : '';
  $('status').textContent = (on ? 'Aktif' : 'Mati') + v;
  if (!$('pintas').childElementCount) pintasan();
}
$('sakelar').addEventListener('click', async () => {
  const d = await chrome.storage.local.get(['fSetelan', 'isiCepat']);
  const on = $('sakelar').getAttribute('aria-checked') !== 'true';
  await chrome.storage.local.set(KUNCI[peran].tulis(on, d));
  tampil();
});
tampil();
