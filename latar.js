/* CCare Klinik — service worker gabungan.
 * Modul Perawat & Farmasi tetap memakai kode aslinya; skrip halaman didaftarkan sesuai PERAN yang dipilih pegawai,
 * jadi modul peran lain tidak berjalan sama sekali. Modul TTD (kirim tanda tangan ke tablet) aktif untuk semua peran.
 */
importScripts('dokter/scan-core.js', 'perawat/inti.js', 'perawat/background.js', 'farmasi/latar.js', 'ttd/latar.js', 'cetak/latar.js', 'dokter/latar.js', 'dokter/scan-latar.js', 'notif/bersama.js', 'notif/latar.js', 'sbar/latar.js', 'lab/latar.js');   // scan-core dulu: tulisLog & setelan akun milik perawat/inti.js yang dipakai

(() => {
  const CC = 'https://c-care.ipb.ac.id', PC = 'https://pcarejkn.bpjs-kesehatan.go.id';
  const PO = [CC + '/PemberianObat', CC + '/PemberianObat/', CC + '/PemberianObat?*', CC + '/PemberianObat/Index*', CC + '/pemberianobat', CC + '/pemberianobat?*'];
  const POU = [CC + '/PemberianObat/Ubah/*', CC + '/pemberianobat/ubah/*'];

  const SKRIP = {
    perawat: [
      { id: 'p-alert', matches: [CC + '/*', PC + '/*'], js: ['perawat/alert-utama.js'], runAt: 'document_start', world: 'MAIN' },
      { id: 'p-peringatan', matches: [CC + '/*', PC + '/*'], js: ['perawat/umum.js', 'perawat/peringatan.js'], runAt: 'document_start' },
      { id: 'p-sesi', matches: [CC + '/*', PC + '/*'], js: ['perawat/umum.js', 'perawat/sesi.js'], runAt: 'document_idle' },
      { id: 'p-kaji', matches: [CC + '/Poli/Ubah/*'], css: ['perawat/pengkajian.css'], js: ['perawat/umum.js', 'perawat/data-sdki.js', 'perawat/pengkajian.js'], runAt: 'document_idle' },
      { id: 'p-daftar', matches: [CC + '/Poli/Index/*'], js: ['perawat/umum.js', 'perawat/ccare-list.js', 'perawat/rekap-ugd.js'], runAt: 'document_idle' },
      { id: 'p-notif', matches: [CC + '/*'], js: ['ui/maskot.js', 'ui/dok.js', 'notif/bersama.js', 'notif/halaman.js'], runAt: 'document_idle' },   // v3.9.0: Notif Poli (dari ekstensi Notif + SBAR); v3.10.3: di kapsul ui/dok.js; v3.11.1: SBAR kembali tab kanan; v3.12.0: maskot
      { id: 'p-sbar', matches: [CC + '/*'], js: ['sbar/ttv.js', 'sbar/detail.js', 'sbar/panel.js'], runAt: 'document_idle' }   // v3.9.0: Operan SBAR
    ],
    farmasi: [
      { id: 'f-dt', matches: PO, js: ['farmasi/halaman-dt.js'], world: 'MAIN', runAt: 'document_idle' },
      { id: 'f-daftar', matches: PO, js: ['ui/maskot.js', 'ui/dok.js', 'farmasi/umum.js', 'farmasi/waktu-tunggu.js', 'farmasi/daftar.js'], css: ['farmasi/panel.css'], runAt: 'document_idle' },
      { id: 'f-ubah-main', matches: POU, js: ['farmasi/ubah-main.js'], world: 'MAIN', runAt: 'document_idle' },
      { id: 'f-ubah', matches: POU, js: ['ui/maskot.js', 'ui/dok.js', 'farmasi/umum.js', 'farmasi/ubah.js'], css: ['farmasi/panel.css'], runAt: 'document_idle' },
      { id: 'f-daftar-poli', matches: [CC + '/Poli/Index/*'], js: ['perawat/umum.js', 'perawat/ccare-list.js'], runAt: 'document_idle' }   // v3.7.6: Data Pasien sama dengan Perawat
    ],
    dokter: [
      { id: 'd-aktivitas', matches: [CC + '/*'], js: ['dokter/aktivitas.js'], runAt: 'document_start' },
      { id: 'd-mcu', matches: [CC + '/Poli/Mcu/*'], js: ['mcu/isi-cepat-bawaan.js', 'mcu/mcu-saran.js', 'mcu/mcu.js'], runAt: 'document_idle' },
      /* daftar pasien versi Alvisya Dokter (ringkas, per tahap, balon anamnesa) menggantikan tabel versi Perawat untuk Dokter */
      { id: 'd-daftar', matches: [CC + '/*/Index*', CC + '/Kia*'], js: ['dokter/daftar-ringkas.js'], runAt: 'document_idle' },
      { id: 'd-daftar-main', matches: [CC + '/Poli/Index*', CC + '/poli/index*', CC + '/Kia*'], js: ['dokter/daftar-main.js'], world: 'MAIN', runAt: 'document_idle' },
      { id: 'd-daftar-tahap', matches: [CC + '/Poli/Index*'], js: ['dokter/cetak-surat.js', 'dokter/daftar-tahap.js'], runAt: 'document_idle' },
      { id: 'd-daftar-perawat', matches: [CC + '/Poli/Index/*'], js: ['perawat/umum.js', 'perawat/ccare-list.js', 'perawat/rekap-ugd.js'], runAt: 'document_idle' },   // v3.4.0: tampilan Data Pasien sama dengan Perawat; v3.18.0: kolom Aksi juga (Rekap Tindakan), tanpa centang
      { id: 'd-daftar-balon', matches: [CC + '/Poli/Index*', CC + '/poli/index*'], js: ['dokter/daftar-balon.js'], runAt: 'document_idle' },
      { id: 'd-filter', matches: [CC + '/Poli/Index*', CC + '/poli/index*'], js: ['dokter/filter-daftar.js'], runAt: 'document_end' },
      { id: 'd-cppt-tenang', matches: [CC + '/*/Ubah/*'], js: ['dokter/cppt-tenang.js'], runAt: 'document_start' },
      { id: 'd-cppt-main', matches: [CC + '/*/Ubah/*'], js: ['dokter/isi-cepat-main.js'], world: 'MAIN', runAt: 'document_idle' },
      { id: 'd-cppt', matches: [CC + '/*/Ubah/*'], js: ['mcu/isi-cepat-bawaan.js', 'dokter/isi-cepat.js', 'dokter/formulir-menu.js', 'dokter/cppt-ringkas.js', 'dokter/cetak-surat.js', 'dokter/cppt-tambahan.js', 'dokter/cppt-resep.js', 'dokter/cppt-memori-slot.js', 'dokter/cppt-draf.js', 'dokter/cppt-riwayat.js', 'dokter/cppt-dua.js'], runAt: 'document_idle' },
      { id: 'd-icd', matches: [CC + '/*/Ubah/*'], js: ['dokter/cppt-icd-cek.js'], runAt: 'document_idle' },
      { id: 'd-formulir', matches: [CC + '/Formulir/*'], js: ['mcu/isi-cepat-bawaan.js', 'dokter/formulir-isi.js'], runAt: 'document_idle' },
      { id: 'd-menu', matches: [CC + '/*'], js: ['dokter/menu-gabung.js'], runAt: 'document_idle' },
      { id: 'd-ttd-layar', matches: [CC + '/*'], js: ['dokter/ttd-layar.js'], runAt: 'document_idle' },
      { id: 'd-ttd-depan', matches: [CC + '/Poli/Ubah/*', CC + '/Kia/Ubah/*'], js: ['dokter/lib-qr.js', 'dokter/ttd-depan.js'], runAt: 'document_idle' },
      { id: 'd-pcare-main', matches: [PC + '/eclaim/*'], js: ['dokter/pcare-utama.js'], world: 'MAIN', runAt: 'document_start' },
      { id: 'd-pcare', matches: [PC + '/eclaim/*'], js: ['dokter/pcare-halaman.js'], runAt: 'document_idle' },
      { id: 'd-notif', matches: [CC + '/*'], js: ['ui/maskot.js', 'ui/dok.js', 'notif/bersama.js', 'notif/halaman.js'], runAt: 'document_idle' },   // v3.10.3: jumlah menunggu (tanpa bunyi; bunyi Dokter = Siap dipanggil)
      { id: 'd-sbar', matches: [CC + '/*'], js: ['sbar/ttv.js', 'sbar/detail.js', 'sbar/panel.js'], runAt: 'document_idle' }   // v3.9.0: Operan SBAR
    ],
    atlm: [{ id: 'a-orderan', matches: [CC + '/Laboratorium', CC + '/Laboratorium/', CC + '/Laboratorium?*', CC + '/Laboratorium/Index*'], js: ['ui/maskot.js', 'ui/dok.js', 'lab/orderan.js'], runAt: 'document_idle' },
      { id: 'a-daftar-poli', matches: [CC + '/Poli/Index/*'], js: ['perawat/umum.js', 'perawat/ccare-list.js'], runAt: 'document_idle' }],   // v3.27.0: halaman muka sama untuk semua profesi; v3.11.0: ATLM pantau orderan lab; v3.12.0: maskot
    bidan: [{ id: 'b-notif', matches: [CC + '/*'], js: ['ui/maskot.js', 'ui/dok.js', 'notif/bersama.js', 'notif/halaman.js'], runAt: 'document_idle' },
      { id: 'b-daftar-poli', matches: [CC + '/Poli/Index/*'], js: ['perawat/umum.js', 'perawat/ccare-list.js'], runAt: 'document_idle' }],   // v3.27.0: halaman muka sama untuk semua profesi; v3.17.0: profesi baru; v3.21.0: maskot domba memantau KIA
    gizi: [{ id: 'g-notif', matches: [CC + '/*'], js: ['ui/maskot.js', 'ui/dok.js', 'notif/bersama.js', 'notif/halaman.js'], runAt: 'document_idle' },
      { id: 'g-daftar-poli', matches: [CC + '/Poli/Index/*'], js: ['perawat/umum.js', 'perawat/ccare-list.js'], runAt: 'document_idle' }],   // v3.27.0: halaman muka sama untuk semua profesi; v3.21.0: maskot kelinci memantau Poli Gizi + Prolanis
    fo: [{ id: 'o-daftar-poli', matches: [CC + '/Poli/Index/*'], js: ['perawat/umum.js', 'perawat/ccare-list.js'], runAt: 'document_idle' }]   // v3.7.6: Data Pasien sama dengan Perawat
  };   // v3.3.0: profesi Prolanis dilepas; PC yang dulu memilih Prolanis diminta memilih profesi lagi
  const SEMUA = [{ id: 'ttd', matches: [CC + '/*'], css: ['ttd/kirim.css'], js: ['ttd/kirim.js'], runAt: 'document_idle' },
    { id: 'lab-etiket', matches: [CC + '/Laboratorium', CC + '/Laboratorium/*', CC + '/Laboratorium?*'], js: ['lab/label-tspl.js', 'lab/etiket.js'], runAt: 'document_idle' }];   // v3.10.0: Cetak Etiket lab langsung ke printer label
  const POPUP = { perawat: 'balon.html', farmasi: 'balon.html', fo: 'balon.html', dokter: 'balon.html', atlm: 'balon.html', bidan: 'balon.html', gizi: 'balon.html' };   // satu balon untuk semua: profesi | Aktif/Mati | Pengaturan
  const MATI = { fo: 'foAktif', atlm: 'atlmAktif', bidan: 'bidanAktif', gizi: 'giziAktif' };   // Front Office belum punya sakelar di modulnya; profesi lain memakai sakelar modul masing-masing
  const NAMA = { perawat: 'Perawat', farmasi: 'Farmasi', fo: 'Front Office', dokter: 'Dokter', atlm: 'ATLM', bidan: 'Bidan', gizi: 'Nutrisionis' };

  let rantai = Promise.resolve();
  function pasangPeran() {
    rantai = rantai.then(async () => {
      const st = await chrome.storage.local.get(['peran', 'foAktif', 'atlmAktif', 'bidanAktif', 'giziAktif']);
      const peran = st.peran, mati = MATI[peran] && st[MATI[peran]] === false;
      const lama = await chrome.scripting.getRegisteredContentScripts();
      if (lama.length) await chrome.scripting.unregisterContentScripts({ ids: lama.map((s) => s.id) });
      const daftar = SKRIP[peran] && !mati ? SKRIP[peran].concat(SEMUA) : [];   // Mati = tidak ada skrip halaman; semua peran memakai relay TTD klinik (ttd/kirim.js + APK CCare Klinik TTD)
      if (daftar.length) await chrome.scripting.registerContentScripts(daftar.map((s) => Object.assign({ persistAcrossSessions: true }, s)));
      await chrome.action.setPopup({ popup: POPUP[peran] || 'peran.html' });
      await chrome.action.setTitle({ title: 'CCare Klinik' + (NAMA[peran] ? ' · ' + NAMA[peran] : ' · pilih profesi') });
      if (peran !== 'farmasi') await chrome.action.setBadgeText({ text: '' });
      if (!SKRIP[peran]) await chrome.action.setBadgeText({ text: '?' });
    }).catch((e) => console.error('pasangPeran', e));
    return rantai;
  }
  chrome.runtime.onInstalled.addListener(pasangPeran);
  chrome.runtime.onStartup.addListener(pasangPeran);

  /* Satu ekstensi untuk semua (v3.0.0): ekstensi lama yang fiturnya sudah tergabung di sini dimatikan supaya tidak
     berjalan dobel (dua balon, dua Auto Fill, dua kiriman ke tablet). Hanya dimatikan, tidak dihapus: bisa dinyalakan
     lagi di chrome://extensions. Pengaturan & data ekstensi lama tetap di ekstensi itu sendiri. */
  const LAMA = ['Alvisya Dokter', 'CCare - Dokter', 'CCare Dokter', 'TTD Dokter Umum', 'TTD Front Office'];
  async function matikanLama() {
    if (!chrome.management) return;
    for (const e of await chrome.management.getAll()) {
      if (e.id === chrome.runtime.id || !e.enabled || e.type !== 'extension' || !LAMA.includes(e.name)) continue;
      try { await chrome.management.setEnabled(e.id, false); tulisLog('info', 'pembaruan', 'Ekstensi lama dimatikan karena sudah tergabung di CCare Klinik: ' + e.name); }
      catch (x) { tulisLog('awas', 'pembaruan', 'Ekstensi lama tidak bisa dimatikan otomatis (' + e.name + '): ' + (x.message || x)); }
    }
  }
  chrome.runtime.onInstalled.addListener(matikanLama);
  chrome.runtime.onStartup.addListener(matikanLama);
  chrome.storage.onChanged.addListener((c, area) => { if (area === 'local' && (c.peran || c.foAktif || c.atlmAktif || c.bidanAktif || c.giziAktif)) pasangPeran(); });

  // jawaban untuk halaman pemilih peran (popup/opsi)
  chrome.runtime.onMessage.addListener((m, _s, balas) => {
    if (!m || m.hub !== 'peran') return;
    pasangPeran().then(() => balas({ ok: true }));
    return true;
  });
})();
