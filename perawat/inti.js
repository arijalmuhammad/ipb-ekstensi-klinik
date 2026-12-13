/* CCare Perawat — inti: dipakai bersama oleh background.js (service worker), popup.js, dan pengaturan.js.
 * Isi: nilai bawaan pengaturan, log, sinkron pengaturan ke akun Chrome, migrasi, dan "File ZIP update"
 * (baca ZIP, validasi ketat, pratinjau, cadangan & pulihkan). Content script memakai umum.js, bukan berkas ini. */

/** nilai bawaan semua pengaturan (kunci lama dipertahankan agar data pengguna tidak hilang) */
const BAWAAN = {
  perawatAktif: true,
  nama: '',
  // C-CARE
  fiturPengkajian: true,
  fiturDaftarPoli: true,
  ccareUser: '', ccarePass: '',
  ccareAutoLogin: true,
  ccareAutoSubmit: true,          // hanya bila halaman login TANPA captcha
  ccareCegahLogout: true,
  // PCare
  pcareUser: '', pcarePass: '',
  pcareAutoLogin: true,
  pcareAutoSubmit: false,         // PCare memakai captcha → praktis tidak pernah terkirim otomatis
  pcareCegahLogout: true,
  sesiInterval: 4,                // menit, 2–10
  // Peringatan
  peringatanAktif: true,
  peringatanPola: 'PERBARUI data SIP\nSIP tenaga medis\nmasa berlaku SIP',
  // Pengkajian (P2)
  ttvPenanda: true,
  ttvAmbang: { suhuTinggi: 38, suhuRendah: 36, nadiTinggi: 100, nadiRendah: 60, rrTinggi: 24, rrRendah: 12, spo2Rendah: 95, sisTinggi: 140, diaTinggi: 90, sisRendah: 90, diaRendah: 60 },
  cekKelengkapan: true,
  sdkiFavorit: true,
  // Rekap UGD → Google Sheet (Web App Apps Script milik klinik)
  // shortcut: URL Web App klinik ditanam sebagai bawaan atas permintaan pemilik; ganti di Pengaturan bila Web App dipasang ulang
  rekapUrl: 'https://script.google.com/macros/s/AKfycby6JF1mEJNcMM68wqthEwAzDeqnz0zS03dQYOy0Q3WNTponVj_pz2tO1B71w0iaHJ4o/exec', rekapKunci: '',
};
/** kunci rahasia: tidak pernah ikut sinkron akun, ekspor, atau log */
const KUNCI_RAHASIA = ['ccarePass', 'pcarePass', 'rekapKunci'];
/** kunci yang ikut ekspor/impor pengaturan (tanpa password) */
const KUNCI_EKSPOR = Object.keys(BAWAAN).filter((k) => !KUNCI_RAHASIA.includes(k));
/** kunci yang disinkron ke akun Chrome (tanpa kredensial & tanpa sakelar utama per komputer) */
const KUNCI_SETELAN = KUNCI_EKSPOR.filter((k) => !['ccareUser', 'pcareUser', 'perawatAktif'].includes(k));

const tglHariIni = () => new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10);   // WIB

/** log aktivitas & galat, tersimpan 300 terbaru — tanpa data pasien, tanpa password */
async function tulisLog(level, sumber, teks, detail) {
  try {
    const waktu = new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 19).replace('T', ' ');
    const versi = chrome.runtime.getManifest().version;
    const { log = [] } = await chrome.storage.local.get('log');
    log.push({ waktu, level, sumber, teks: String(teks).slice(0, 500), detail: detail ? String(detail).slice(0, 1500) : '', versi });
    await chrome.storage.local.set({ log: log.slice(-300) });
  } catch (e) { /* log tidak boleh menggagalkan apa pun */ }
}

/** baca pengaturan + isi bawaan */
async function ambilSetelan(kunci) {
  const k = kunci || Object.keys(BAWAAN);
  const s = await chrome.storage.local.get(k);
  const o = {};
  k.forEach((x) => { o[x] = s[x] === undefined ? BAWAAN[x] : s[x]; });
  return o;
}

/* ---------- sinkron pengaturan ke akun Chrome ---------- */
async function simpanSetelanAkun() {
  try {
    const l = await chrome.storage.local.get(KUNCI_SETELAN);
    await chrome.storage.sync.set({ setelan: Object.assign({}, l, { disimpan: Date.now() }) });
    return true;
  } catch (e) { tulisLog('awas', 'setelan', 'Pengaturan belum tersimpan ke akun Chrome: ' + (e.message || e)); return false; }
}
/** isi pengaturan lokal yang kosong dari salinan akun. true bila ada yang dipulihkan */
async function pulihkanSetelan() {
  let setelan;
  try { ({ setelan } = await chrome.storage.sync.get('setelan')); } catch (e) { return false; }
  if (!setelan) return false;
  const l = await chrome.storage.local.get(KUNCI_SETELAN), o = {};
  KUNCI_SETELAN.forEach((k) => { if (setelan[k] !== undefined && setelan[k] !== '' && (l[k] === undefined || l[k] === '')) o[k] = setelan[k]; });
  if (!Object.keys(o).length) return false;
  await chrome.storage.local.set(o);
  tulisLog('info', 'setelan', 'Pengaturan dipulihkan dari akun Chrome: ' + Object.keys(o).join(', '));
  return true;
}

/** migrasi data dari versi lama (aman dipanggil berulang) */
async function migrasi() {
  const s = await chrome.storage.local.get(['pcareHideWarning', 'peringatanAktif', 'ccareHitung', 'ccareInfo']);
  const o = {};
  if (s.peringatanAktif === undefined && s.pcareHideWarning === false) o.peringatanAktif = false;
  if (s.ccareHitung && typeof s.ccareHitung === 'object') {
    const hari = tglHariIni(); let ubah = false; const h = {};
    Object.entries(s.ccareHitung).forEach(([id, v]) => { if (v === true) { h[id] = hari; ubah = true; } else h[id] = v; });
    if (ubah) o.ccareHitung = h;
  }
  if (Object.keys(o).length) await chrome.storage.local.set(o);
  if (s.ccareInfo) await chrome.storage.local.remove('ccareInfo');     // info pasien tidak lagi disimpan permanen
  if (s.pcareHideWarning !== undefined) await chrome.storage.local.remove('pcareHideWarning');
}

/* ================= File ZIP update: master data templat (isi, bukan kode) ================= */
async function ambilMasterData() {
  try { const { masterData } = await chrome.storage.local.get('masterData'); return masterData || null; } catch (e) { return null; }
}

/** bandingkan versi data/ekstensi. -1 bila a<b, 0 sama/tidak bisa dibandingkan, 1 bila a>b */
function bandingVersi(a, b) {
  a = String(a || '').replace(/^(bawaan|update)\s*v?/i, '').trim();
  b = String(b || '').replace(/^(bawaan|update)\s*v?/i, '').trim();
  const tgl = /^\d{4}-\d{2}-\d{2}(?:[ T]\d{2}:\d{2}(?::\d{2})?)?$/;
  if (tgl.test(a) && tgl.test(b)) return a.replace('T', ' ') < b.replace('T', ' ') ? -1 : a.replace('T', ' ') > b.replace('T', ' ') ? 1 : 0;
  const sem = /^\d+(\.\d+){0,3}$/;
  if (sem.test(a) && sem.test(b)) {
    const x = a.split('.').map(Number), y = b.split('.').map(Number);
    for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d < 0 ? -1 : 1; }
    return 0;
  }
  return 0;
}

/** cari posisi galat JSON (pemindai kecil; dipakai hanya bila JSON.parse gagal tanpa posisi) */
function posisiGalatJson(t) {
  let i = 0;
  const ws = () => { while (i < t.length && ' \t\r\n'.includes(t[i])) i++; };
  const gagal = () => { throw i; };
  function str() { i++; while (i < t.length && t[i] !== '"') { if (t[i] === '\\') i++; else if (t[i] < ' ') gagal(); i++; } if (t[i] !== '"') gagal(); i++; }
  function nilai() {
    ws();
    const c = t[i];
    if (c === '{') { i++; ws(); if (t[i] === '}') { i++; return; } for (;;) { ws(); if (t[i] !== '"') gagal(); str(); ws(); if (t[i] !== ':') gagal(); i++; nilai(); ws(); if (t[i] === ',') { i++; continue; } if (t[i] === '}') { i++; return; } gagal(); } }
    if (c === '[') { i++; ws(); if (t[i] === ']') { i++; return; } for (;;) { nilai(); ws(); if (t[i] === ',') { i++; continue; } if (t[i] === ']') { i++; return; } gagal(); } }
    if (c === '"') return str();
    const m = /^(-?(0|[1-9]\d*)(\.\d+)?([eE][+-]?\d+)?|true|false|null)/.exec(t.slice(i, i + 40));
    if (!m) gagal();
    i += m[0].length;
  }
  try { nilai(); ws(); if (i < t.length) gagal(); return -1; } catch (p) { return typeof p === 'number' ? p : -1; }
}
/** stringify dengan kunci terurut (chrome.storage mengurutkan kunci objek) */
function jsonStabil(v) {
  if (Array.isArray(v)) return '[' + v.map(jsonStabil).join(',') + ']';
  if (v && typeof v === 'object') return '{' + Object.keys(v).filter((k) => v[k] !== undefined).sort().map((k) => JSON.stringify(k) + ':' + jsonStabil(v[k])).join(',') + '}';
  return JSON.stringify(v);
}

/** JSON.parse dengan pesan galat yang menunjuk baris & kolom */
function parseJsonBerbaris(teks, nama) {
  teks = String(teks).replace(/^﻿/, '');
  try { return JSON.parse(teks); } catch (e) {
    const m = /position (\d+)/i.exec(e.message), m2 = /line (\d+) column (\d+)/i.exec(e.message);
    let baris, kol, pos = m ? +m[1] : -1;
    if (!m2 && pos < 0) pos = posisiGalatJson(teks);
    if (m2) { baris = +m2[1]; kol = +m2[2]; } else if (pos >= 0) {
      const sebelum = teks.slice(0, pos).split('\n'); baris = sebelum.length; kol = sebelum[sebelum.length - 1].length + 1;
    }
    const cuplik = baris ? (teks.split('\n')[baris - 1] || '').trim().slice(0, 80) : '';
    throw new Error((nama ? nama + ': ' : '') + 'JSON rusak' + (baris ? ' di baris ' + baris + ', kolom ' + kol : '') + (cuplik ? ' → "' + cuplik + '"' : '') + '.');
  }
}

const RE_SDKI = /^D\.\d{4}$/;
/** Validasi ketat & rapikan; boleh SEBAGIAN (hanya ds / sdkiList / label). Mengembalikan { data, peringatan[] }. */
function rapikanMasterData(obj) {
  const peringatan = [];
  if (obj == null || typeof obj !== 'object') throw new Error('Isi berkas bukan JSON objek/array.');
  if (Array.isArray(obj)) {
    if (obj.length && obj.every((it) => it && it.kode && it.nama)) obj = { sdkiList: obj };
    else if (obj.length && obj.every((it) => it && it.kat && it.kode && it.teks)) obj = { ds: obj };
    else throw new Error('Array tidak dikenal. Bungkus: {"sdkiList":[...]} atau {"ds":[...]}.');
  }
  const kunciAsli = Object.keys(obj);
  const alias = { diagnosa: 'sdkiList', diagnosaList: 'sdkiList', daftarSdki: 'sdkiList', sdki: 'sdkiList', list: 'sdkiList', subjektif: 'ds', dataSubjektif: 'ds', labelSdki: 'label', labels: 'label' };
  Object.keys(alias).forEach((a) => { if (a in obj && !(alias[a] in obj)) obj[alias[a]] = obj[a]; });
  const dikenal = new Set(['versi', 'ds', 'sdkiList', 'label', ...Object.keys(alias)]);
  const asing = kunciAsli.filter((k) => !dikenal.has(k));
  if (asing.length) peringatan.push('Kunci diabaikan: ' + asing.join(', '));

  const teksOk = (v, maks) => typeof v === 'string' && v.trim() !== '' && v.length <= maks;
  const out = {};
  if ('ds' in obj) {
    if (!Array.isArray(obj.ds)) throw new Error('"ds" harus array.');
    const lihat = new Set();
    out.ds = obj.ds.map((it, i) => {
      const di = 'ds item ke-' + (i + 1) + (it && it.kode ? ' (kode ' + it.kode + ')' : '');
      if (!it || typeof it !== 'object') throw new Error(di + ': bukan objek.');
      if (!teksOk(String(it.kat == null ? '' : it.kat), 200)) throw new Error(di + ': "kat" kosong/terlalu panjang.');
      if (!teksOk(String(it.kode == null ? '' : it.kode), 40)) throw new Error(di + ': "kode" kosong/terlalu panjang.');
      if (!teksOk(String(it.teks == null ? '' : it.teks), 2000)) throw new Error(di + ': "teks" kosong/terlalu panjang (maks 2000).');
      const kode = String(it.kode).trim();
      if (lihat.has(kode)) throw new Error(di + ': kode ganda.');
      lihat.add(kode);
      const sdki = it.sdki == null ? [] : Array.isArray(it.sdki) ? it.sdki.map((x) => String(x).trim()) : null;
      if (!sdki) throw new Error(di + ': "sdki" harus array kode, mis. ["D.0077"].');
      const salah = sdki.filter((k) => !RE_SDKI.test(k));
      if (salah.length) throw new Error(di + ': kode SDKI tidak valid: ' + salah.join(', ') + ' (format D.0000).');
      return { kat: String(it.kat).trim(), kode, teks: String(it.teks), sdki };
    });
  }
  if ('label' in obj) {
    if (!obj.label || typeof obj.label !== 'object' || Array.isArray(obj.label)) throw new Error('"label" harus objek {"D.0077":"Nyeri Akut"}.');
    const l = {};
    Object.entries(obj.label).forEach(([k, v]) => {
      if (!RE_SDKI.test(k)) throw new Error('label: kunci "' + k + '" bukan kode SDKI (format D.0000).');
      if (typeof v !== 'string' || v.length > 300) throw new Error('label ' + k + ': nilai harus teks (maks 300).');
      l[k] = v;
    });
    out.label = l;
  }
  if ('sdkiList' in obj) {
    if (!Array.isArray(obj.sdkiList)) throw new Error('"sdkiList" harus array.');
    const lihat = new Set();
    const baris = (v, di, nama) => {
      if (v == null) return undefined;
      if (Array.isArray(v)) { if (v.some((x) => typeof x !== 'string' && typeof x !== 'number')) throw new Error(di + ': "' + nama + '" berisi nilai bukan teks.'); return v.map(String); }
      if (typeof v === 'string') return v;
      throw new Error(di + ': "' + nama + '" harus teks atau array teks.');
    };
    out.sdkiList = obj.sdkiList.map((it, i) => {
      const di = 'sdkiList item ke-' + (i + 1) + (it && it.kode ? ' (' + it.kode + ')' : '');
      if (!it || typeof it !== 'object') throw new Error(di + ': bukan objek.');
      const kode = String(it.kode == null ? '' : it.kode).trim();
      if (!RE_SDKI.test(kode)) throw new Error(di + ': "kode" harus format D.0000.');
      if (lihat.has(kode)) throw new Error(di + ': kode ganda.');
      lihat.add(kode);
      if (!teksOk(String(it.nama == null ? '' : it.nama), 300)) throw new Error(di + ': "nama" kosong/terlalu panjang.');
      const o = { kode, nama: String(it.nama).trim() };
      const r = baris(it.rencana, di, 'rencana'), t = baris(it.tindakan, di, 'tindakan');
      if (r !== undefined) o.rencana = r;
      if (t !== undefined) o.tindakan = t;
      return o;
    });
  }
  if (!out.ds && !out.sdkiList && !out.label) throw new Error('Berkas tidak berisi data yang dikenal. Kunci yang ada: [' + kunciAsli.join(', ') + ']. Harus ada: ds, sdkiList, atau label.');
  out.versi = obj.versi ? String(obj.versi).slice(0, 40) : new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 16).replace('T', ' ');
  return { data: out, peringatan };
}

/** ringkas perbedaan dua daftar berdasarkan kunci → {tambah, ubah, hapus} */
function bedaDaftar(lama, baru, kunci) {
  const L = new Map((lama || []).map((x) => [x[kunci], JSON.stringify(x)]));
  const B = new Map((baru || []).map((x) => [x[kunci], JSON.stringify(x)]));
  let tambah = 0, ubah = 0, hapus = 0;
  B.forEach((v, k) => { if (!L.has(k)) tambah++; else if (L.get(k) !== v) ubah++; });
  L.forEach((v, k) => { if (!B.has(k)) hapus++; });
  return { tambah, ubah, hapus };
}

/** pasang data baru: cadangan 3 versi + tulis sekali + baca balik. aktifLama = data yang sedang dipakai (gabungan). */
async function pasangMasterData(baru) {
  const { masterData = null, masterCadangan = [] } = await chrome.storage.local.get(['masterData', 'masterCadangan']);
  const cad = masterCadangan.slice(-2);
  cad.push({ waktu: Date.now(), data: masterData });          // data null = bawaan
  await chrome.storage.local.set({ masterData: baru, masterCadangan: cad });
  const cek = await chrome.storage.local.get('masterData');
  if (jsonStabil(cek.masterData) !== jsonStabil(baru)) {
    if (masterData) await chrome.storage.local.set({ masterData, masterCadangan }); else { await chrome.storage.local.remove('masterData'); await chrome.storage.local.set({ masterCadangan }); }
    throw new Error('Verifikasi setelah simpan gagal; data lama dipulihkan.');
  }
  tulisLog('info', 'master', 'Data templat diperbarui ke versi ' + (baru.versi || '-') + '.');
}
/** pulihkan cadangan terakhir. Mengembalikan versi yang kini aktif. */
async function pulihkanMasterData() {
  const { masterCadangan = [] } = await chrome.storage.local.get('masterCadangan');
  if (!masterCadangan.length) throw new Error('Tidak ada cadangan.');
  const c = masterCadangan[masterCadangan.length - 1];
  const sisa = masterCadangan.slice(0, -1);
  if (c.data) await chrome.storage.local.set({ masterData: c.data, masterCadangan: sisa });
  else { await chrome.storage.local.remove('masterData'); await chrome.storage.local.set({ masterCadangan: sisa }); }
  const v = c.data ? c.data.versi : 'bawaan';
  tulisLog('info', 'master', 'Data templat dipulihkan ke versi ' + v + '.');
  return v;
}
async function hapusMasterData() {
  const { masterData = null, masterCadangan = [] } = await chrome.storage.local.get(['masterData', 'masterCadangan']);
  if (masterData) { const cad = masterCadangan.slice(-2); cad.push({ waktu: Date.now(), data: masterData }); await chrome.storage.local.set({ masterCadangan: cad }); }
  await chrome.storage.local.remove('masterData');
  tulisLog('info', 'master', 'Data templat dikembalikan ke bawaan.');
}

/* ---------- pembaca ZIP (store/deflate) tanpa pustaka luar ---------- */
async function bukaZip(arrayBuffer) {
  const dv = new DataView(arrayBuffer), u8 = new Uint8Array(arrayBuffer);
  let eocd = -1;
  for (let i = u8.length - 22; i >= Math.max(0, u8.length - 65557); i--) { if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; } }
  if (eocd < 0) throw new Error('Bukan berkas ZIP yang valid (atau ZIP rusak/terpotong).');
  const cdOffset = dv.getUint32(eocd + 16, true), cdCount = dv.getUint16(eocd + 10, true);
  let p = cdOffset; const entri = [];
  for (let n = 0; n < cdCount; n++) {
    if (p + 46 > u8.length || dv.getUint32(p, true) !== 0x02014b50) throw new Error('Daftar isi ZIP rusak.');
    const flag = dv.getUint16(p + 8, true), method = dv.getUint16(p + 10, true), compSize = dv.getUint32(p + 20, true);
    const nameLen = dv.getUint16(p + 28, true), extraLen = dv.getUint16(p + 30, true), commentLen = dv.getUint16(p + 32, true);
    const lhOffset = dv.getUint32(p + 42, true);
    const nama = new TextDecoder().decode(u8.subarray(p + 46, p + 46 + nameLen)).replace(/\\/g, '/');
    if (!/\/$/.test(nama) && !/^__MACOSX\//.test(nama) && !/(^|\/)\.DS_Store$/.test(nama)) entri.push({ nama, flag, method, compSize, lhOffset });
    p += 46 + nameLen + extraLen + commentLen;
  }
  async function baca(nama) {
    const t = entri.find((e) => e.nama === nama);
    if (!t) throw new Error('Berkas ' + nama + ' tidak ada di ZIP.');
    if (t.flag & 1) throw new Error('ZIP terenkripsi tidak didukung.');
    const lhNameLen = dv.getUint16(t.lhOffset + 26, true), lhExtraLen = dv.getUint16(t.lhOffset + 28, true);
    const mulai = t.lhOffset + 30 + lhNameLen + lhExtraLen;
    const comp = u8.subarray(mulai, mulai + t.compSize);
    let bytes;
    if (t.method === 0) bytes = comp;
    else if (t.method === 8) { const st = new Blob([comp]).stream().pipeThrough(new DecompressionStream('deflate-raw')); bytes = new Uint8Array(await new Response(st).arrayBuffer()); }
    else throw new Error('Kompresi ZIP tidak didukung (metode ' + t.method + '). Buat ulang ZIP dengan kompresi standar.');
    return new TextDecoder().decode(bytes);
  }
  return { entri, baca };
}

/** analisis ZIP: paket ekstensi (berisi manifest.json) atau paket data. */
async function analisisZip(arrayBuffer) {
  const z = await bukaZip(arrayBuffer);
  const nama = z.entri.map((e) => e.nama);
  // manifest di akar, atau di satu folder bersarang
  const man = nama.find((n) => /^manifest\.json$/i.test(n)) || nama.find((n) => /^[^/]+\/manifest\.json$/i.test(n));
  const awalan = man ? man.slice(0, man.length - 'manifest.json'.length) : '';
  const json = nama.filter((n) => /\.(csv|json)$/i.test(n));
  const abai = /(^|\/)(manifest|tsconfig|package|package-lock|jsconfig|composer)\.json$/i;
  const dataNama = json.find((n) => /(^|\/)master-?data[^/]*\.csv$/i.test(n)) || json.find((n) => /(^|\/)master-?data[^/]*\.json$/i.test(n)) || json.find((n) => /update[^/]*\.(csv|json)$/i.test(n)) || json.find((n) => /\.csv$/i.test(n)) || json.find((n) => !abai.test(n));
  const hasil = { jenis: man ? 'ekstensi' : 'data', dataNama: dataNama || null, baca: z.baca };
  if (man) {
    let m;
    try { m = parseJsonBerbaris(await z.baca(man), 'manifest.json'); } catch (e) { throw new Error('Paket ekstensi: ' + e.message); }
    const kini = chrome.runtime.getManifest();
    hasil.manifest = { versi: String(m.version || '?'), nama: m.name || '', keySama: !!m.key && m.key === kini.key, bersarang: !!awalan };
    hasil.versiTerpasang = kini.version;
    hasil.lebihBaru = bandingVersi(m.version, kini.version) > 0;
    hasil.sama = bandingVersi(m.version, kini.version) === 0;
  } else if (!dataNama) throw new Error('Tidak ada berkas data (.csv) di dalam ZIP.');
  return hasil;
}

/* ---------- CSV (pengganti JSON untuk data templat & cadangan pengaturan) ----------
 * Pemisah ";" + BOM UTF-8 agar langsung rapi di Excel berbahasa Indonesia; saat membaca, "," juga dikenali. */
function parseCsv(teks) {
  teks = String(teks).replace(/^﻿/, '');
  const baris1 = teks.split(/\r?\n/, 1)[0];
  const pis = (baris1.match(/;/g) || []).length >= (baris1.match(/,/g) || []).length ? ';' : ',';
  const rows = []; let row = [], sel = '', kutip = false;
  for (let i = 0; i < teks.length; i++) {
    const ch = teks[i];
    if (kutip) {
      if (ch === '"') { if (teks[i + 1] === '"') { sel += '"'; i++; } else kutip = false; }
      else sel += ch;
    } else if (ch === '"' && sel === '') kutip = true;
    else if (ch === pis) { row.push(sel); sel = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && teks[i + 1] === '\n') i++; row.push(sel); rows.push(row); row = []; sel = ''; }
    else sel += ch;
  }
  if (kutip) throw new Error('CSV rusak: tanda kutip (") tidak ditutup.');
  if (sel !== '' || row.length) { row.push(sel); rows.push(row); }
  return rows.filter((r) => r.some((c) => c.trim() !== ''));
}
function tulisCsv(rows) {
  const sel = (v) => { const s = v == null ? '' : String(v); return /[;",\r\n]/.test(s) || /^\s|\s$/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  return '﻿' + rows.map((r) => r.map(sel).join(';')).join('\r\n') + '\r\n';
}
const KOLOM_MASTER = ['jenis', 'kode', 'kategori', 'nama', 'teks', 'sdki', 'rencana', 'tindakan'];
const PISAH = ' | ';
function masterKeCsv(md) {
  const r = [KOLOM_MASTER];
  r.push(['VERSI', '', '', '', md.versi || '', '', '', '']);
  Object.entries(md.label || {}).forEach(([k, v]) => r.push(['LABEL', k, '', v, '', '', '', '']));
  (md.sdkiList || []).forEach((d) => r.push(['DIAGNOSA', d.kode, '', d.nama, '', '', (d.rencana || []).join(PISAH), (d.tindakan || []).join(PISAH)]));
  (md.ds || []).forEach((d) => r.push(['DS', d.kode, d.kat, '', d.teks, (d.sdki || []).join(PISAH), '', '']));
  return tulisCsv(r);
}
function csvKeMaster(teks, namaBerkas) {
  const rows = parseCsv(teks);
  if (!rows.length) throw new Error((namaBerkas || 'CSV') + ': kosong.');
  const kepala = rows[0].map((h) => h.trim().toLowerCase());
  const ix = {}; KOLOM_MASTER.forEach((k) => { ix[k] = kepala.indexOf(k); });
  if (ix.jenis < 0 || ix.kode < 0) throw new Error((namaBerkas || 'CSV') + ': baris pertama harus judul kolom: ' + KOLOM_MASTER.join(';'));
  const ambil = (r, k) => (ix[k] >= 0 && r[ix[k]] != null ? String(r[ix[k]]) : '');
  const daftar = (s) => s.split('|').map((x) => x.trim()).filter(Boolean);
  const out = {};
  rows.slice(1).forEach((r, i) => {
    const jenis = ambil(r, 'jenis').trim().toUpperCase(), baris = 'baris ' + (i + 2);
    if (jenis === 'VERSI') out.versi = ambil(r, 'teks').trim();
    else if (jenis === 'LABEL') (out.label = out.label || {})[ambil(r, 'kode').trim()] = ambil(r, 'nama').trim();
    else if (jenis === 'DIAGNOSA') (out.sdkiList = out.sdkiList || []).push({ kode: ambil(r, 'kode').trim(), nama: ambil(r, 'nama').trim(), rencana: daftar(ambil(r, 'rencana')), tindakan: daftar(ambil(r, 'tindakan')) });
    else if (jenis === 'DS') (out.ds = out.ds || []).push({ kat: ambil(r, 'kategori').trim(), kode: ambil(r, 'kode').trim(), teks: ambil(r, 'teks'), sdki: daftar(ambil(r, 'sdki')) });
    else throw new Error((namaBerkas || 'CSV') + ' ' + baris + ': jenis "' + jenis + '" tidak dikenal (VERSI/LABEL/DIAGNOSA/DS).');
  });
  return out;
}
/** baca berkas data templat: .csv (utama) atau .json lama (tetap diterima untuk peralihan) */
function bacaDataTeks(teks, namaBerkas) {
  return /\.csv$/i.test(namaBerkas || '') || /^﻿?\s*jenis\s*[;,]/i.test(teks) ? csvKeMaster(teks, namaBerkas) : parseJsonBerbaris(teks, namaBerkas);
}
