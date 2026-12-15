/* CCare Klinik · Notif Poli (dari ekstensi "Notif Poli C-Care" v2.3.0): konfigurasi bersama latar, halaman, dan Pengaturan.
 * Untuk profesi Perawat, Dokter, Bidan, dan Nutrisionis: maskot menyebut pasien baru dengan suara hewannya (v3.21.0). Dibungkus satu objek NOTIF_POLI supaya tidak bentrok dengan nama global modul lain. */
globalThis.NOTIF_POLI = globalThis.NOTIF_POLI || (() => {
  const ROOMS = [
    { key: 'umum',     name: 'Poli Umum',       re: /umum/ },
    { key: 'gigi',     name: 'Poli Gigi',       re: /gigi/ },
    { key: 'kia',      name: 'KIA',             re: /\bkia\b/ },
    { key: 'sehat',    name: 'Kunjungan Sehat', re: /kunjungan\s*sehat/ },
    { key: 'tindakan', name: 'Ruang Tindakan',  re: /tindakan/ },
    { key: 'prolanis', name: 'Poli Prolanis',   re: /prolanis/ },
    { key: 'gizi',     name: 'Poli Gizi',       re: /gizi/ }
  ];
  const SOUNDS = [
    { key: 'bel',     name: 'Bel Klinik' },
    { key: 'ding',    name: 'Ding Cerah' },
    { key: 'monitor', name: 'Bip Monitor' },
    { key: 'lonceng', name: 'Lonceng Pagi' },
    { key: 'sirine',  name: 'Sirine Lembut' },
    { key: 'harmoni', name: 'Harmoni' }
  ];
  const DEFAULT_CFG = {
    master: true,
    enabled: { umum: true, gigi: false, kia: false, sehat: false, tindakan: false, prolanis: false, gizi: false },
    // ID dari alamat /Poli/Index/ID. Yang kosong dideteksi otomatis dari menu C-CARE.
    ids: { umum: '1', gigi: '', kia: '', sehat: '', tindakan: '5', prolanis: '8', gizi: '7' },
    statuses: { perawat: true, dokter: false },
    sound: 'bel',
    volume: 0.8,
    speakName: true,
    voiceName: '',
    rate: 0.95,
    pollSec: 8
  };
  const CFG_KEY = 'notifPoli';

  function normCfg(raw) {
    raw = raw || {};
    const c = Object.assign({}, DEFAULT_CFG, raw);
    c.enabled  = Object.assign({}, DEFAULT_CFG.enabled,  raw.enabled  || {});
    c.statuses = Object.assign({}, DEFAULT_CFG.statuses, raw.statuses || {});
    c.ids      = Object.assign({}, DEFAULT_CFG.ids,      raw.ids      || {});
    for (const r of ROOMS) if (!String(c.ids[r.key] || '').trim()) c.ids[r.key] = DEFAULT_CFG.ids[r.key] || '';
    return c;
  }
  async function getCfg() { return normCfg((await chrome.storage.local.get(CFG_KEY))[CFG_KEY]); }
  // baca ulang konfigurasi terbaru, terapkan perubahan, lalu simpan (aman dari tabrakan antarbagian)
  async function updateCfg(fn) { const c = await getCfg(); fn(c); await chrome.storage.local.set({ [CFG_KEY]: c }); return c; }
  function cleanId(v) {
    v = String(v || '').trim();
    const m = v.match(/Index\/(\d+)/i) || v.match(/(\d+)\s*\/?\s*$/);
    return m ? m[1] : '';
  }
  /** Notif berjalan bila profesi Perawat/Dokter/Bidan/Nutrisionis dan sakelar profesi itu Aktif (sama dengan balon ekstensi) */
  const aktifUntuk = (s) => (s.peran === 'perawat' && s.perawatAktif !== false) || (s.peran === 'dokter' && !(s.isiCepat && s.isiCepat.mati))
    || (s.peran === 'bidan' && s.bidanAktif !== false) || (s.peran === 'gizi' && s.giziAktif !== false);
  const KUNCI_AKTIF = ['peran', 'perawatAktif', 'isiCepat', 'bidanAktif', 'giziAktif'];
  // Dokter memantau pasien Menunggu Pemeriksaan Dokter saja; Bidan/Nutrisionis keduanya (v3.21.0)
  const statusUntuk = (cfg, peran) => (peran === 'dokter' ? { perawat: false, dokter: true } : (peran === 'bidan' || peran === 'gizi') ? { perawat: true, dokter: true } : cfg.statuses);
  // v3.21.0: ruangan bawaan Bidan = KIA, Nutrisionis = Poli Gizi + Prolanis (Pengaturan Bunyi hanya ada di Perawat)
  const RUANG_PERAN = { bidan: ['kia'], gizi: ['gizi', 'prolanis'] };

  /* v3.21.0: suara maskot. Tokoh sama dengan ui/dok.js (tokohUntuk); [sapaan pembuka, nada, kecepatan] */
  const TOKOH_RUANG = { umum: 'dokter', sehat: 'dokter', tindakan: 'perawat', gigi: 'gigi', kia: 'bidan', gizi: 'gizi', prolanis: 'gizi', farmasi: 'apoteker', lab: 'atlm' };
  const tokohUntuk = (peran, ruang) => (peran === 'perawat' && (ruang === 'umum' || ruang === 'sehat')) ? 'perawat'
    : TOKOH_RUANG[ruang] || ({ perawat: 'perawat', farmasi: 'apoteker', atlm: 'atlm', bidan: 'bidan', gizi: 'gizi' })[peran] || 'dokter';
  const SUARA = { perawat: ['Meong!', 1.5, 1.08], dokter: ['Uhuu.', 0.75, 0.92], gigi: ['Halo, halo!', 1.25, 1.15], gizi: ['Hop, hop!', 1.75, 1.12],
    bidan: ['Mbeee!', 1.2, 0.95], atlm: ['Kwek, kwek!', 1.05, 1.25], apoteker: ['Cit, cit!', 1.9, 1.3] };
  const judul = s => String(s || '').toLowerCase().replace(/(^|[\s.'-])(\p{L})/gu, (m, a, b) => a + b.toUpperCase()).trim();
  /** p: { nama, jk, umur, jp } → "Ibu Siti Aminah, mahasiswa" (sapaan dan jenis pasien hanya bila diketahui) */
  function sebutan(p) {
    const u = parseInt(p.umur, 10), jk = String(p.jk || '').toLowerCase();
    const sapa = u < 17 ? 'Adik ' : /^l/.test(jk) ? 'Bapak ' : /^p/.test(jk) ? 'Ibu ' : '';
    return sapa + judul(p.nama) + (p.jp ? ', ' + String(p.jp).toLowerCase() : '');
  }
  /* v3.23.0: Pengaturan → Bunyi → Suara maskot (semua profesi), tersimpan di storage.local suaraMaskot */
  const SUARA_KEY = 'suaraMaskot';
  const GAYA = { biasa: [0, 0], kartun: [0.35, 0.1], super: [0.6, 0.2] };   // tambahan [nada, kecepatan] untuk semua hewan
  async function getSuara() {
    const o = (await chrome.storage.local.get(SUARA_KEY))[SUARA_KEY] || {};
    const hewan = {};
    for (const k in SUARA) hewan[k] = Object.assign({ sapa: SUARA[k][0], nada: SUARA[k][1], cepat: SUARA[k][2] }, (o.hewan || {})[k]);
    return Object.assign({ voiceName: '', volume: 0.9, sebut: true, jenis: true, sapa: true, gilir: true, efek: true, gaya: 'biasa', mode: 'hewan' }, o, { hewan, panggil: Object.assign({ nada: 1, cepat: 1 }, o.panggil) });   // mode: 'hewan' (suara hewan) atau 'panggilan' (suara biasa), pilih salah satu
  }
  const POLA = [(o, r) => `Ada pasien baru, ${o}, mau ke ${r}.`, (o, r) => `${o} sudah datang. Tujuannya ${r}.`,
    (o, r) => `Pasien ${r} masuk lagi: ${o}.`, (o, r) => `Giliran ${o}, di ${r}. Siap-siap ya.`];
  let pola = 0;
  /** kalimat panggilan bergiliran supaya tidak itu-itu saja; r = nama ruangan; o = setelan getSuara (jenis, gilir) */
  const kalimat = (p, r, o = {}) => POLA[o.gilir === false ? 0 : pola++ % POLA.length](sebutan(o.jenis === false ? Object.assign({}, p, { jp: '' }) : p), r);
  function matchRoom(text) { const t = String(text || '').toLowerCase(); return ROOMS.find(r => r.re.test(t)) || null; }

  return { ROOMS, SOUNDS, DEFAULT_CFG, CFG_KEY, normCfg, getCfg, updateCfg, cleanId, matchRoom, aktifUntuk, KUNCI_AKTIF, statusUntuk, RUANG_PERAN, tokohUntuk, SUARA, sebutan, kalimat, judul, SUARA_KEY, getSuara, GAYA };
})();
