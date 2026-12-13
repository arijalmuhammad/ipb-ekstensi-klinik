/* CCare Klinik — kotak tanda tangan C-CARE dikirim ke tablet: otomatis saat form dibuka, atau lewat tombol "Kirim ke tablet".
 * Tablet membuka form yang sama dari server, jadi isian di PC harus sudah DISIMPAN dulu; bila belum, pengiriman ditolak.
 * Setelah tablet menyimpan, halaman ini dimuat ulang agar TTD tampil. General Consent hanya untuk peran Front Office.
 */
(async () => {
  if (window.__ccpTtd) return; window.__ccpTtd = true;
  const { peran, ttdMode } = await chrome.storage.local.get(['peran', 'ttdMode']);
  const KLIK = ttdMode !== 'otomatis';   // bawaan Tunggu klik (v3.8.11): salah buka pasien tidak langsung tampil di tablet; Otomatis dipilih per PC di popup Tablet TTD
  const RE_GC = /general\s*consent|persetujuan\s*umum/i;
  const RE_BUKAN = /badan|tubuh|gigi|odonto|gambar|lokasi/i;   // kanvas penanda lokasi tubuh/gigi (Surgical Safety Checklist umum & gigi), bukan TTD
  const NAMA = { canvasPasienKeluarga: 'Pasien/Keluarga', canvasSaksi1: 'Saksi 1', canvasSaksi2: 'Saksi 2', canvasWali: 'Wali', canvasPetugas: 'Petugas', canvasParaf: 'Paraf pasien' };
  const IKON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Zm0 2v14h10V4H7Zm5 15.2a1 1 0 1 0 0 2 1 1 0 0 0 0-2Z"/></svg>';

  const halamanGC = () => /GeneralConsent/i.test(location.pathname) || RE_GC.test(document.title) || [...document.querySelectorAll('h1,h2,h3,h4,.card-title,.box-title,.modal-title')].some((h) => RE_GC.test(h.textContent));
  const kanvasTtd = () => [...document.querySelectorAll('canvas[id]')].filter((c) => !RE_BUKAN.test(c.id));

  // isian berubah sejak halaman dibuka → harus disimpan dulu
  let kotor = false;
  const abaikan = (el) => !el || el.closest('.ccp-ttd') || el.tagName === 'CANVAS' || el.type === 'hidden';
  document.addEventListener('input', (e) => { if (e.isTrusted && !abaikan(e.target)) kotor = true; }, true);
  document.addEventListener('change', (e) => { if (e.isTrusted && !abaikan(e.target)) kotor = true; }, true);

  const kirim = (pesan) => new Promise((ok) => { try { chrome.runtime.sendMessage(pesan, (r) => ok(r || { ok: false, pesan: chrome.runtime.lastError ? chrome.runtime.lastError.message : 'tanpa jawaban' })); } catch (e) { ok({ ok: false, pesan: 'Ekstensi dimuat ulang — segarkan halaman.' }); } });

  /* ---------- kartu status ---------- */
  let kartu = null, tPantau = null, jobAktif = null;
  function tampilKartu(jenis, judul, isi, tombol) {
    const tanda = jenis + '|' + judul + '|' + isi + '|' + (tombol || []).map((t) => t[0]).join(',');
    if (kartu && kartu.dataset.tanda === tanda) return;   // isi sama → jangan gambar ulang (tombol tetap bisa diklik)
    if (!kartu) { kartu = document.createElement('div'); kartu.className = 'ccp-ttd ccp-ttd-kartu'; kartu.setAttribute('role', 'status'); kartu.setAttribute('aria-live', 'polite'); document.body.appendChild(kartu); }
    kartu.dataset.jenis = jenis; kartu.dataset.tanda = tanda;
    kartu.innerHTML = '<div class="ik">' + IKON + '</div><div class="tx"><b></b><span></span></div><div class="ak"></div>';
    kartu.querySelector('b').textContent = judul; kartu.querySelector('.tx span').textContent = isi || '';
    const ak = kartu.querySelector('.ak');
    (tombol || []).forEach(([t, fn]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.onclick = fn; ak.appendChild(b); });
  }
  const tutupKartu = () => { if (kartu) { kartu.remove(); kartu = null; } };
  function berhenti() { clearInterval(tPantau); tPantau = null; jobAktif = null; document.querySelectorAll('.ccp-ttd-btn').forEach((b) => { b.disabled = false; }); }

  /* nama pasien di halaman ini (identitas CPPT / tabel form) supaya kartu menyebut siapa yang sedang dikirim; tidak ketemu = kosong */
  const namaPasien = () => {
    const l = [...document.querySelectorAll('#IdentitasPasien_tab p.media-body, #IdentitasPasien_tab .text-bold, td, th, label')].find((e) => /^nama( pasien)?\s*:?$/i.test(e.textContent.trim()));
    const v = l && (l.closest('[class*="col-md-"]') || l).nextElementSibling;
    return v ? v.textContent.replace(/\s+/g, ' ').replace(/^[\s:]+/, '').trim().slice(0, 40) : '';
  };
  const idKunjungan = (u) => ((String(u || '').split(/[?#]/)[0].match(/\/(\d+)\/?$/)) || [])[1] || '';
  /* TTD tersimpan → muat ulang agar tanda tangan tampil; isian yang belum disimpan tidak dibuang */
  function segarkan(label) {
    if (kotor) return tampilKartu('ok', 'Tanda tangan tersimpan', label + ' · simpan isian di halaman ini, lalu muat ulang.', [['Muat ulang', () => location.reload()], ['Tutup', tutupKartu]]);
    tampilKartu('ok', 'Tanda tangan tersimpan', 'Memuat ulang halaman…'); setTimeout(() => location.reload(), 600);
  }
  chrome.runtime.onMessage.addListener((m) => { if (m && m.ttdSegarkan && !tPantau) segarkan('Dari tablet'); });
  async function pantau(id, label, u) {
    const mulai = Date.now();
    clearInterval(tPantau);
    tPantau = setInterval(async () => {
      if (Date.now() - mulai > 10 * 60000) { berhenti(); return tampilKartu('awas', 'Tablet tidak menjawab', 'Sudah 10 menit. Kirim ulang bila perlu.', [['Tutup', tutupKartu]]); }
      const r = await kirim({ ttd: 'status' });
      if (!tPantau || jobAktif !== id) return;
      if (!r.ok) return tampilKartu('awas', 'Relay bermasalah', r.pesan || r.galat || '', [['Tutup', () => { berhenti(); tutupKartu(); }]]);
      const j = r.job;
      if (!j || j.id !== id) { berhenti(); return tampilKartu('awas', 'Permintaan digantikan', 'Ada pengiriman lain dari PC ini.', [['Tutup', tutupKartu]]); }
      const batal = ['Batalkan', async () => { await kirim({ ttd: 'batal', id }); berhenti(); tutupKartu(); }];
      if (j.s === 'baru') tampilKartu('tunggu', 'Menunggu tablet', label + ' · ' + (r.tablet && r.tablet.aktif ? 'tablet terhubung, sebentar lagi terbuka.' : 'tablet belum terhubung — nyalakan aplikasi CCare TTD.'), [batal]);
      else if (j.s === 'dibuka') tampilKartu('tunggu', 'Pasien sedang tanda tangan', label + ' · jangan tutup halaman ini.', [batal]);
      else if (j.s === 'tersimpan') { berhenti(); kirim({ ttd: 'segarkan', id: idKunjungan(u) }); segarkan(label); }
      else if (j.s === 'gagal') { berhenti(); tampilKartu('awas', 'Tablet gagal membuka form', SEBAB_GAGAL[j.k] || 'Coba kirim ulang.', [['Tutup', tutupKartu]]); }
      else if (j.s === 'batal') { berhenti(); tampilKartu('awas', 'Dibatalkan', j.k === 'pc' ? 'Dibatalkan dari PC.' : 'Dibatalkan di tablet.', [['Tutup', tutupKartu]]); }
    }, 1000);
  }

  async function kirimKeTablet(kv, btn, u, muatUlang = true) {
    if (muatUlang && kotor) return tampilKartu('awas', 'Simpan isian dulu', 'Ada isian yang belum disimpan. Tablet membuka form dari server, jadi tekan Simpan di halaman ini lalu kirim ulang.', [['Mengerti', tutupKartu]]);
    const nama = kv.nama || namaPasien();
    const label = (nama ? nama + ' · ' : '') + (kv.label || NAMA[kv.id] || kv.id.replace(/^canvas/, ''));
    document.querySelectorAll('.ccp-ttd-btn').forEach((b) => { b.disabled = true; });
    tampilKartu('tunggu', 'Mengirim ke tablet…', label);
    u = u || location.href.split('#')[0];
    const r = await kirim({ ttd: 'kirim', u, c: kv.id });
    if (!r.ok) { berhenti(); return tampilKartu('awas', 'Gagal mengirim', r.pesan || ('Relay: ' + (r.galat || 'galat')), [['Tutup', tutupKartu]]); }
    jobAktif = r.id; pantau(r.id, label, u);
  }

  /* ---------- tombol per kotak TTD ---------- */
  function pasangTombol() {
    if (halamanGC() && peran !== 'fo') return;   // General Consent hanya dari Front Office
    kanvasTtd().forEach((kv) => {
      if (kv.dataset.ccpTtd) return;
      kv.dataset.ccpTtd = '1';
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'ccp-ttd ccp-ttd-btn';
      b.innerHTML = IKON + '<span>Kirim ke tablet</span>';
      b.title = 'Tampilkan kotak ' + (NAMA[kv.id] || kv.id) + ' di tablet pasien';
      b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); kirimKeTablet(kv, b); });
      kv.insertAdjacentElement('afterend', b);
    });
  }
  const linkGC = () => peran === 'fo' ? [...document.querySelectorAll('a[href*="/Poli/FormGeneralConsent/"]')].filter((a) => !a.closest('.ccp-ttd')) : [];
  function pasangTombolDaftar() {
    linkGC().forEach((a) => {
      if (a.dataset.ccpTtd) return;
      a.dataset.ccpTtd = '1';
      const nama = (a.closest('tr') && a.closest('tr').innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 4).join(' · ')) || '';
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'ccp-ttd ccp-ttd-btn ccp-ttd-aksi';
      b.innerHTML = IKON + '<span class="ccp-sr">Kirim General Consent ke tablet</span>';
      b.title = 'Kirim General Consent ke tablet' + (nama ? ' — ' + nama : '');
      b.setAttribute('aria-label', 'Kirim General Consent ke tablet');
      b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); kirimKeTablet({ id: 'canvasPasienKeluarga', label: 'General Consent', nama }, b, new URL(a.getAttribute('href'), location.origin).href, false); });
      (a.closest('td') || a.parentElement).appendChild(b);   // paling kanan di kolom Aksi, setelah tombol cetak
    });
  }

  /* ---------- kirim otomatis saat form dibuka ---------- */
  /* Begitu halaman berisi kotak TTD kosong dibuka dan tablet sedang terhubung,
     form langsung muncul di tablet tanpa menekan tombol. Satu kali per halaman. */
  let otoJalan = false;
  /* Sebab gagal yang dilaporkan tablet (CCare Klinik TTD 3.0) → kalimat untuk petugas */
  const SEBAB_GAGAL = {
    login: 'Tablet belum login C-CARE: di tablet tekan Login C-CARE (PIN petugas). Form terbuka sendiri setelah login.',
    sudah: 'Form ini sudah ditandatangani.',
    simpan: 'C-CARE belum menyimpan tanda tangan setelah 3 kali dicoba. Kirim ulang, atau tanda tangan di PC.',
    jaringan: 'Tablet tidak bisa membuka C-CARE. Periksa Wi-Fi tablet, lalu kirim ulang.',
    alamat: 'Tablet menolak alamat form (bukan halaman C-CARE).',
    form: 'Form tidak terbuka di tablet. Kirim ulang.', halaman: 'Form tidak terbuka di tablet. Kirim ulang.',
    galat: 'Aplikasi tablet terhenti lalu menyala lagi. Kirim ulang.'
  };
  /* Form asuhan yang sudah ditandatangani tidak dikirim lagi tiap CPPT dibuka: baca formnya sekali (hanya GET),
     kotak TTD pasien sudah tidak ada = sudah bertanda tangan. Tidak terbaca → anggap belum (perilaku lama). */
  const sudahAsuhan = {};
  async function asuhanSudahTtd(u) {
    if (u in sudahAsuhan) return sudahAsuhan[u];
    try {
      const r = await fetch(u, { credentials: 'include', cache: 'no-store' });
      if (!r.ok || /\/Account\/Log/i.test(r.url)) return false;
      const d = new DOMParser().parseFromString(await r.text(), 'text/html');
      /* aturan yang sama dengan lencana "Sudah TTD" (dokter/ttd-depan.js): tanpa kanvas DAN ada gambar tanda tangan */
      return (sudahAsuhan[u] = !d.querySelector('canvas') && [...d.images].some((im) => !im.closest('.main-header,.main-sidebar,.navbar,.logo,header,footer')
        && (/^data:image\//.test(im.getAttribute('src') || '') || +(im.getAttribute('width') || 0) >= 120 || /ttd|tanda|sign|paraf/i.test(im.getAttribute('src') || ''))));
    } catch (e) { return false; }
  }
  const kosongKanvas = (c) => {
    try {
      const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
      for (let i = 3; i < d.length; i += 4) if (d[i] > 8) return false;   // ada goresan
      return true;
    } catch (e) { return true; }   // tidak terbaca → anggap kosong
  };
  /* Halaman CPPT tidak punya kotak TTD sendiri: tanda tangannya ada di form
     Informasi Rencana Asuhan kunjungan itu, yang ditautkan dari halaman ini. */
  const tautanAsuhan = () => [...document.querySelectorAll('a[href*="FormInformasiRencanaAsuhan/"]')]
    .filter((a) => !a.closest('.ccp-ttd'))[0] || null;

  function pasangTombolAsuhan() {
    const a = tautanAsuhan(); if (!a || a.dataset.ccpTtd) return;
    a.dataset.ccpTtd = '1';
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'ccp-ttd ccp-ttd-btn';
    b.innerHTML = IKON + '<span>Kirim ke tablet</span>';
    b.title = 'Tampilkan Informasi Rencana Asuhan di tablet pasien';
    b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); kirimKeTablet({ id: 'canvasPasienKeluarga', label: 'Informasi Rencana Asuhan' }, b, new URL(a.getAttribute('href'), location.origin).href, false); });
    a.insertAdjacentElement('afterend', b);
  }
  async function otomatis() {
    if (KLIK) return pasangTombolAsuhan();
    if (otoJalan || kotor) return;
    if (halamanGC() && peran !== 'fo') return;
    const kvs = kanvasTtd();
    let kv = null, u = null;
    if (kvs.length) {
      kv = kvs.find((c) => c.id === 'canvasPasienKeluarga' && kosongKanvas(c)) || kvs.find(kosongKanvas);
    } else {
      const a = tautanAsuhan();
      if (a) { kv = { id: 'canvasPasienKeluarga', label: 'Informasi Rencana Asuhan' }; u = new URL(a.getAttribute('href'), location.origin).href; }
    }
    if (!kv) return;                       // tidak ada kotak kosong & tidak ada form asuhan di halaman ini
    const st = await kirim({ ttd: 'status' });
    if (!st.ok || !st.tablet || !st.tablet.aktif) return;   // tablet tidak siap → diam saja
    if (st.job && (st.job.s === 'baru' || st.job.s === 'dibuka')) return;   // tablet sedang dipakai
    if (u && await asuhanSudahTtd(u)) { otoJalan = true; return; }   // sudah bertanda tangan: jangan muncul lagi di tablet
    if (otoJalan || kotor) return;
    otoJalan = true;
    kirimKeTablet(kv, null, u, !u);   // form asuhan dibuka dari tautan: halaman ini tidak perlu dimuat ulang
  }

  pasangTombol(); pasangTombolDaftar();
  setTimeout(otomatis, 300);
  /* Tablet sering baru tersambung beberapa detik setelah CPPT dibuka — dulu harus memuat ulang halaman.
     Dicoba lagi tiap 5 detik selama 2 menit; berhenti begitu terkirim. */
  const tOto = setInterval(() => { if (otoJalan || kotor) return clearInterval(tOto); otomatis(); }, 5000);
  setTimeout(() => clearInterval(tOto), 125000);
  new MutationObserver(() => {
    if (kanvasTtd().some((k) => !k.dataset.ccpTtd)) { pasangTombol(); setTimeout(otomatis, 400); }
    else if (!otoJalan && tautanAsuhan()) setTimeout(otomatis, 400);
    if (linkGC().some((a) => !a.dataset.ccpTtd)) pasangTombolDaftar();
  }).observe(document.body, { childList: true, subtree: true });
})();
