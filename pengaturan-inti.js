/* Satu halaman Pengaturan, tujuh tab tetap untuk semua profesi:
   Profesi · Perangkat · C-CARE · PCare · Bunyi · Log · Pembaruan.
   Isi profesi diambil dari <dir>/bagian.html, lalu kartunya dipindah ke tab tetap sesuai PETA.
   Kerangka bagian asli (section#tab-*) tetap ada tapi kosong, supaya skrip profesi lama tidak pecah. */
(() => {
  const PERAN = {
    dokter:  { nama: 'Dokter',       dir: 'dokter',  ket: 'Semua poli: isi cepat, CPPT, surat, resep; MCU + interpretasi lab.',
               skrip: ['dokter/scan-core.js','mcu/isi-cepat-bawaan.js','dokter/pengaturan.js','dokter/pcare-pengaturan.js','dokter/lib-qr.js','dokter/pengaturan-tablet.js','dokter/pengaturan-qr.js','dokter/perbarui.js','dokter/update-server.js','dokter/pengaturan-cari.js','notif/bersama.js','notif/pengaturan.js','ui/maskot.js','notif/suara-pengaturan.js','sbar/pengaturan.js'] },
    perawat: { nama: 'Perawat',      dir: 'perawat', ket: 'Pengkajian Ulang, login otomatis C-CARE & PCare, rekap poli.',
               skrip: ['dokter/perbarui.js','perawat/inti.js','perawat/umum.js','perawat/data-sdki.js','perawat/pengaturan.js','dokter/update-server.js','notif/bersama.js','notif/pengaturan.js','ui/maskot.js','notif/suara-pengaturan.js','sbar/pengaturan.js'] },
    farmasi: { nama: 'Farmasi',      dir: 'farmasi', ket: 'Menunggu Obat, bunyi pasien baru, ceklis PIO, paraf pasien.',
               skrip: ['farmasi/perbarui.js','farmasi/pengaturan.js','dokter/update-server.js','ui/maskot.js','notif/bersama.js','notif/suara-pengaturan.js'] },
    fo:      { nama: 'Front Office', dir: 'cetak',   ket: 'Pendaftaran, Pos Cetak surat, TTD General Consent di tablet.',
               skrip: ['cetak/pengaturan.js','farmasi/perbarui.js','dokter/update-server.js'],
               peta: { pantau: 'cetak', server: 'cetak', ccare: 'cetak', printer: 'cetak' } },   // bagian FO = halaman printer itu sendiri
    atlm:    { nama: 'ATLM',         dir: 'cetak',   ket: 'Orderan lab: bunyi + notifikasi data lab baru, cetak label tabung.',
               skrip: ['cetak/pengaturan.js','farmasi/perbarui.js','dokter/update-server.js','ui/maskot.js','notif/bersama.js','notif/suara-pengaturan.js'],
               peta: { pantau: 'cetak', server: 'cetak', ccare: 'cetak', printer: 'cetak' } },   // sama dengan FO: halaman printer
    bidan:   { nama: 'Bidan',        dir: 'cetak',   ket: 'Fitur menyusul; TTD tablet dan printer sudah bisa dipakai.',
               skrip: ['cetak/pengaturan.js','farmasi/perbarui.js','dokter/update-server.js','ui/maskot.js','notif/bersama.js','notif/suara-pengaturan.js'],
               peta: { pantau: 'cetak', server: 'cetak', ccare: 'cetak', printer: 'cetak' } },   // v3.17.0: fitur menyusul, sementara halaman printer
    gizi:    { nama: 'Nutrisionis',  dir: 'cetak',   ket: 'Fitur menyusul; TTD tablet dan printer sudah bisa dipakai.',
               skrip: ['cetak/pengaturan.js','farmasi/perbarui.js','dokter/update-server.js','ui/maskot.js','notif/bersama.js','notif/suara-pengaturan.js'],
               peta: { pantau: 'cetak', server: 'cetak', ccare: 'cetak', printer: 'cetak' } },   // v3.17.0: fitur menyusul, sementara halaman printer
  };
  /* bagian milik profesi → tab tetap */
  const PETA = {
    pantau: 'perangkat', umum: 'perangkat', printer: 'cetak', server: 'perangkat',
    ccare: 'ccare', tampilan: 'ccare', isi: 'ccare', auto: 'ccare', peringatan: 'ccare',
    pcare: 'pcare', scan: 'ccare', bunyi: 'bunyi', log: 'log', pembaruan: 'pembaruan', tentang: 'pembaruan',
  };
  const TETAP = ['profesi', 'perangkat', 'cetak', 'ccare', 'pcare', 'bunyi', 'log', 'pembaruan'];
  const $ = (id) => document.getElementById(id);
  const pilih = $('peranPilih');
  let petaPeran = {};
  const tujuanBagian = (s) => { const k = s.id.replace('tab-', ''); return petaPeran[k] || PETA[k] || 'perangkat'; };
  let stub = [];   // section#tab-* asli, dikosongkan

  const skrip = (src) => new Promise((ok, gagal) => {
    const e = document.createElement('script');
    e.src = chrome.runtime.getURL(src);
    e.onload = () => ok();
    e.onerror = () => gagal(new Error('gagal memuat ' + src));
    document.body.appendChild(e);
  });

  function bukaTab(nama) {
    document.querySelectorAll('.tabs [data-tab]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === nama)));
    TETAP.forEach((t) => { const s = $('tab-' + t); if (s) s.hidden = t !== nama; });
    // kerangka asli ikut status tabnya, supaya pemeriksaan .hidden di skrip profesi tetap benar
    stub.forEach((s) => { s.hidden = tujuanBagian(s) !== nama; });
    try { localStorage.setItem('ccp-tab', nama); } catch (e) {}
  }

  function susun() {
    const sumber = [...document.querySelectorAll('#simpanan section[id^="tab-"]')];
    sumber.forEach((s) => {
      const tujuan = $('tab-' + tujuanBagian(s));
      if (!tujuan) return;
      while (s.firstChild) tujuan.appendChild(s.firstChild);   // kartu dipindah, id-nya utuh
    });
    stub = sumber;
    /* Printer & Pos Cetak dipakai semua profesi, tapi kartunya hanya ada di cetak/bagian.html (FO).
       Profesi lain menumpang halaman printer lewat bingkai di tab Printer (Perawat sudah membawa bingkainya sendiri). */
    if (!$('tab-cetak').children.length) $('tab-cetak').insertAdjacentHTML('beforeend',
      '<iframe id="bingkaiPrinter" title="Pengaturan printer dan Pos Cetak" src="cetak/pengaturan.html?tertanam=1"></iframe>');
    const f = $('bingkaiPrinter');
    if (f) {   // bingkai setinggi isinya: tanpa gulir di dalam gulir
      f.style.cssText = 'display:block;width:100%;min-height:240px;border:0;background:transparent';
      const ukur = () => { try { f.style.height = f.contentDocument.documentElement.scrollHeight + 'px'; } catch (e) {} };
      f.addEventListener('load', () => { ukur(); try { new ResizeObserver(ukur).observe(f.contentDocument.body); } catch (e) {} });
    }
    TETAP.forEach((t) => {
      const s = $('tab-' + t);
      if (s && !s.children.length) s.innerHTML = '<p class="kosong-tab">Tidak dipakai di profesi ini.</p>';
    });
  }

  async function muat(peran) {
    const p = PERAN[peran] || PERAN.dokter;
    petaPeran = p.peta || {};
    const r = await fetch(chrome.runtime.getURL(p.dir + '/bagian.html'));
    if (!r.ok) throw new Error('bagian ' + p.dir + ' tidak terbaca');
    const teks = await r.text();
    const [kepala, sisa] = teks.split('<!--NAV-->');
    const [nav, isi] = sisa.split('<!--ISI-->');
    document.head.insertAdjacentHTML('beforeend', kepala);                 // gaya khusus profesi
    $('simpanan').innerHTML = nav + isi;                                   // nav lama disimpan tersembunyi: skrip lama masih memakainya
    susun();
    $('memuat').remove();
    for (const s of p.skrip) await skrip(s);                               // berurutan: sebagian saling bergantung
    let awal = 'perangkat';
    try { const t = localStorage.getItem('ccp-tab'); if (t && TETAP.includes(t)) awal = t; } catch (e) {}
    const h = location.hash.slice(1); if (TETAP.includes(h)) awal = h;     // pintasan dari balon, mis. pengaturan.html#pembaruan
    bukaTab(awal);
  }

  document.querySelectorAll('.tabs [data-tab]').forEach((b) => b.addEventListener('click', () => bukaTab(b.dataset.tab)));

  (async () => {
    try {
      $('versiInti').textContent = 'v' + chrome.runtime.getManifest().version;
      const { peran, dokterBuka } = await chrome.storage.local.get(['peran', 'dokterBuka']);
      if (!dokterBuka && peran !== 'dokter') pilih.querySelector('[value="dokter"]').remove();   // Dokter tersembunyi, lihat peran.js
      const kini = PERAN[peran] ? peran : 'perawat';
      pilih.value = kini;
      $('chipPeran').textContent = PERAN[kini].nama;
      $('peranKet').textContent = PERAN[kini].ket;
      await muat(kini);
    } catch (e) {
      const m = $('memuat'); if (m) { m.textContent = 'Gagal memuat: ' + (e.message || e); m.style.color = 'var(--merah)'; }
    }
  })();

  pilih.addEventListener('change', async () => {
    pilih.disabled = true;
    await chrome.storage.local.set({ peran: pilih.value });
    try { await chrome.runtime.sendMessage({ hub: 'peran' }); } catch (e) {}
    try { localStorage.setItem('ccp-tab', 'profesi'); } catch (e) {}
    location.reload();   // muat ulang supaya skrip profesi lama tidak bertumpuk
  });
})();
