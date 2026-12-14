/* CCare Klinik · Notif Poli (dari ekstensi "Notif Poli C-Care" v2.3.0): konfigurasi bersama latar, halaman, dan Pengaturan.
 * Untuk profesi Perawat (nada + sebut nama) dan Dokter (hanya jumlah di maskot Sapa; bunyi Dokter tetap dari "Siap dipanggil"). Dibungkus satu objek NOTIF_POLI supaya tidak bentrok dengan nama global modul lain. */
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
  /** Notif berjalan bila profesi Perawat/Dokter dan sakelar profesi itu Aktif (sama dengan balon ekstensi) */
  const aktifUntuk = (s) => (s.peran === 'perawat' && s.perawatAktif !== false) || (s.peran === 'dokter' && !(s.isiCepat && s.isiCepat.mati));
  const KUNCI_AKTIF = ['peran', 'perawatAktif', 'isiCepat'];
  // Dokter memantau pasien Menunggu Pemeriksaan Dokter saja
  const statusUntuk = (cfg, peran) => (peran === 'dokter' ? { perawat: false, dokter: true } : cfg.statuses);
  function matchRoom(text) { const t = String(text || '').toLowerCase(); return ROOMS.find(r => r.re.test(t)) || null; }

  return { ROOMS, SOUNDS, DEFAULT_CFG, CFG_KEY, normCfg, getCfg, updateCfg, cleanId, matchRoom, aktifUntuk, KUNCI_AKTIF, statusUntuk };
})();
