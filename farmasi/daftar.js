/* CCare Farmasi — halaman Daftar Resep (/PemberianObat)
 * Menunggu Obat di atas · refresh latar (fetch, tidak terlihat) · pasien baru disisipkan ke tabel yang terbuka · bunyi + notifikasi.
 * Hanya MEMBACA daftar (GET /PemberianObat). Tidak mengubah filter tanggal, tidak menekan Simpan. */
(async () => {
  'use strict';
  if (window.__cfDaftar) return; window.__cfDaftar = true;
  const SEL = '#datatable-pemberian-obat';
  if (!document.querySelector(SEL)) return;
  const { el, teks, ikon } = CF;
  let S = await CF.setelan();

  // ---------- RPC ke dunia halaman (DataTables) ----------
  let nomor = 0; const tunggu = new Map();
  window.addEventListener('message', (e) => {
    if (e.source !== window || !e.data || e.data.cfKe !== 'ekstensi') return;
    const f = tunggu.get(e.data.id); if (f) { tunggu.delete(e.data.id); f(e.data.hasil); }
  });
  function halaman(perintah, data = {}) {
    return new Promise((ok) => {
      const id = ++nomor; tunggu.set(id, ok);
      window.postMessage(Object.assign({ cfKe: 'halaman', perintah, id }, data), '*');
      setTimeout(() => { if (tunggu.has(id)) { tunggu.delete(id); ok({ ok: false, galat: 'tidak ada jawaban' }); } }, 4000);
    });
  }
  for (let i = 0; i < 40; i++) { const r = await halaman('siap'); if (r && r.ok) break; await new Promise((s) => setTimeout(s, 250)); }

  // ---------- pekerja latar: pewaktu + pembaca HTML (di luar thread utama halaman) ----------
  const KODE_PEKERJA = String.raw`
    const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
    const bersih = (h) => h.replace(/<[^>]*>/g, ' ').replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, e) => e[0] === '#' ? String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : +e.slice(1)) : (ENT[e.toLowerCase()] ?? m)).replace(/\s+/g, ' ').trim();
    function baca(html) {
      if (/type=["']?password/i.test(html) && !/datatable-pemberian-obat/.test(html)) return { login: true };
      const tgl = (html.match(/name=["']Tanggal["'][^>]*value=["']([0-9-]{10})/i) || html.match(/value=["']([0-9-]{10})["'][^>]*name=["']Tanggal/i) || [])[1] || '';
      const i = html.indexOf('datatable-pemberian-obat'); if (i < 0) return { galat: 'tabel tidak ada' };
      const tabel = html.slice(i, html.indexOf('</table>', i));
      const th = ((tabel.match(/<thead[\s\S]*?<\/thead>/i) || [''])[0].match(/<th\b[^>]*>[\s\S]*?<\/th>/gi) || []).map((x) => bersih(x).toLowerCase());
      const k = (n) => th.indexOf(n);
      const K = { st: k('status'), nama: k('nama pasien'), rm: k('nomor rekam medis'), poli: k('jenis polii') >= 0 ? k('jenis polii') : k('jenis poli'), tgl: k('tanggal kunjungan'), tp: k('tanggal pemeriksaan'), resep: k('status resep') };
      const tbody = (tabel.match(/<tbody[\s\S]*?<\/tbody>/i) || [''])[0];
      const baris = [];
      for (const m of tbody.matchAll(/<tr\b[\s\S]*?<\/tr>/gi)) {
        const tr = m[0]; const id = (tr.match(/\/PemberianObat\/Ubah\/([^"'?\/]+)/i) || [])[1]; if (!id) continue;
        const sel = [...tr.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map((x) => x[1]);
        const c = (j) => (j >= 0 && sel[j] != null ? bersih(sel[j]) : '');
        baris.push({ id, href: '/PemberianObat/Ubah/' + id, status: c(K.st), nama: c(K.nama), rm: c(K.rm), poli: c(K.poli), tgl: c(K.tp) || c(K.tgl), resep: c(K.resep), html: tr });
      }
      return { tgl, baris };
    }
    let h;
    onmessage = (e) => {
      const d = e.data;
      if (d.tunggu != null) { clearTimeout(h); h = setTimeout(() => postMessage({ tik: true }), d.tunggu); }
      if (d.baca != null) postMessage({ hasil: baca(d.baca), id: d.id });
    };`;
  let pekerja = null; const janjiBaca = new Map(); let nomorBaca = 0;
  function bacaDiLatar(html) {
    if (!pekerja) return Promise.resolve(null);
    return new Promise((ok) => {
      const id = ++nomorBaca; janjiBaca.set(id, ok); pekerja.postMessage({ baca: html, id });
      setTimeout(() => { if (janjiBaca.has(id)) { janjiBaca.delete(id); ok(null); } }, 8000);
    });
  }
  const menunggu = (s) => /menunggu obat/i.test(s || '');
  const hariIni = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const tglTampil = () => ((document.querySelector('input[name="Tanggal"]') || {}).value || '').slice(0, 10) || hariIni();

  // ---------- balon kecil ----------
  let ui = null, daftarMenunggu = [], daftarSelesai = [], statusTeks = '';
  function buatPanel() {
    if (ui) return;
    const p = CF.pil('Menunggu Obat');
    const n = el('span', { class: 'n' }, '–');
    const titik = el('span', { class: 'titik' });
    const seg = el('button', { type: 'button', class: 'seg', title: 'Daftar pasien Menunggu Obat', onclick: () => { gambarLembar(); p.bukaLembar(); } }, n, el('span', {}, 'Menunggu'), titik);
    p.isi.append(seg);
    p.tombol('segar', 'Cek sekarang', (b) => { b.classList.remove('putar'); void b.offsetWidth; b.classList.add('putar'); cek(true); });
    ui = Object.assign(p, { n, titik, seg });
  }
  function gambarLembar() {
    if (!ui) return;
    ui.lembarKet.textContent = statusTeks;
    const jamDari = (t) => (String(t).match(/(\d{2})[.:](\d{2})[.:]\d{2}$/) || []).slice(1, 3).join('.');
    const jamMs = (t) => new Date(t).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    const tombol = (b, jam, selesai) => el('button', { type: 'button', class: 'pasien' + (selesai ? ' selesai' : ''), title: 'Buka di tab baru', onclick: () => window.open(b.href, '_blank') },
      el('span', { class: 'nm' }, b.nama), el('span', { class: 'jam' }, jam), ikon(selesai ? 'cek' : 'tabbaru'));
    const isi = daftarMenunggu.length
      ? daftarMenunggu.map((b) => tombol(b, jamDari(b.tgl)))
      : [el('div', { class: 'ket' }, 'Tidak ada pasien Menunggu Obat.')];
    if (daftarSelesai.length) isi.push(el('div', { class: 'subjudul' }, 'Baru selesai'), ...daftarSelesai.map((b) => tombol(b, jamMs(riwayat.selesai[b.id]), true)));
    ui.lembarBd.replaceChildren(...isi);
  }
  function setStatus(t, jenis = '') {
    statusTeks = t;
    if (!ui) return;
    ui.titik.className = 'titik ' + jenis; ui.seg.title = t;
    if (!ui.lembar.hidden) ui.lembarKet.textContent = t;
  }
  const BULAN = { januari: 0, februari: 1, maret: 2, april: 3, mei: 4, juni: 5, juli: 6, agustus: 7, september: 8, oktober: 9, november: 10, desember: 11 };
  const waktu = (t) => { const m = String(t).match(/(\d{1,2}) ([A-Za-z]+) (\d{4}) (\d{1,2})[.:](\d{2})/); return m ? new Date(+m[3], BULAN[m[2].toLowerCase()] || 0, +m[1], +m[4], +m[5]).getTime() : 0; };
  function perbaruiAngka(barisTerakhir) {
    if (barisTerakhir) {
      const ada = barisTerakhir.filter((b) => b.id);                       // tanpa tombol Ubah = batal
      daftarMenunggu = ada.filter((b) => menunggu(b.status)).sort((a, b) => (S.urutMenunggu === 'baru' ? waktu(b.tgl) - waktu(a.tgl) : waktu(a.tgl) - waktu(b.tgl)));
      const kini = Date.now();
      daftarSelesai = ada.filter((b) => !menunggu(b.status) && riwayat.selesai[b.id] && kini - riwayat.selesai[b.id] < jendelaMs()).sort((a, b) => riwayat.selesai[b.id] - riwayat.selesai[a.id]);
    }
    const n = daftarMenunggu.length;
    if (ui) { ui.n.textContent = n; ui.n.classList.toggle('nol', n === 0); if (!ui.lembar.hidden) gambarLembar(); }
    if (tglTampil() === hariIni() && n !== perbaruiAngka.lalu) { perbaruiAngka.lalu = n; chrome.runtime.sendMessage({ jenis: 'lencana', n }).catch(() => {}); }
    // maskot (ui/dok.js): pasien yang belum ada di putaran sebelumnya = baru
    const id = new Set(daftarMenunggu.map((b) => b.id)), lalu = perbaruiAngka.id;
    const baru = lalu ? daftarMenunggu.filter((b) => !lalu.has(b.id)) : [];
    perbaruiAngka.id = id;
    const klik = () => { buatPanel(); gambarLembar(); ui.bukaLembar(); };   // daftar Menunggu Obat (dulu dari balon kanan bawah)
    if (baru.length) ccpDok.tampil({ ruang: 'farmasi', keadaan: 'baru', jumlah: n, judul: baru.length > 1 ? baru.length + ' pasien baru!' : 'Pasien ' + baru[0].nama + ',', isi: baru.length > 1 ? 'Menunggu obat di Farmasi' : 'menunggu obat di Farmasi', klik });
    else ccpDok.tampil({ ruang: 'farmasi', keadaan: n ? 'siaga' : 'tidur', jumlah: n, judul: n ? n + ' menunggu obat' : 'Belum ada pasien', isi: 'Farmasi', klik });
  }

  // ---------- riwayat hari ini: siapa pernah Menunggu Obat & kapan selesai (diamati ekstensi) ----------
  let riwayat = { tanggal: hariIni(), menunggu: {}, selesai: {} };
  const jendelaMs = () => (S.jendelaSelesai > 0 ? S.jendelaSelesai : 24 * 60) * 60000;
  async function muatRiwayat() {
    const r = (await chrome.storage.local.get('riwayatObat')).riwayatObat;
    riwayat = r && r.tanggal === hariIni() ? Object.assign({ menunggu: {}, selesai: {} }, r) : { tanggal: hariIni(), menunggu: {}, selesai: {} };
  }
  /** catat dari daftar (DOM atau latar). Kembalikan true bila ada pasien yang baru selesai. */
  async function catatStatus(baris) {
    if (riwayat.tanggal !== hariIni()) riwayat = { tanggal: hariIni(), menunggu: {}, selesai: {} };
    let ubah = false, selesaiBaru = 0; const barisSelesai = [];
    for (const b of baris) {
      if (!b.id) continue;
      if (menunggu(b.status)) {
        if (!riwayat.menunggu[b.id]) { riwayat.menunggu[b.id] = 1; ubah = true; }
        if (riwayat.selesai[b.id]) { delete riwayat.selesai[b.id]; ubah = true; }        // kembali menunggu (mis. resep tambahan)
      } else if (/selesai/i.test(b.status) && riwayat.menunggu[b.id] && !riwayat.selesai[b.id]) {
        riwayat.selesai[b.id] = Date.now(); ubah = true; selesaiBaru++; barisSelesai.push(b);
      }
    }
    if (ubah) {
      // gabung dengan tab lain lalu simpan
      const lain = (await chrome.storage.local.get('riwayatObat')).riwayatObat;
      if (lain && lain.tanggal === riwayat.tanggal) { riwayat.menunggu = Object.assign({}, lain.menunggu, riwayat.menunggu); riwayat.selesai = Object.assign({}, lain.selesai, riwayat.selesai); }
      await chrome.storage.local.set({ riwayatObat: riwayat });
    }
    if (selesaiBaru) CF.log('info', 'selesai', selesaiBaru + ' pasien selesai di farmasi → tetap di bagian atas ' + (S.jendelaSelesai > 0 ? S.jendelaSelesai + ' menit' : 'sampai akhir hari'));
    CF_WT.kirim(barisSelesai, riwayat.selesai);   // waktu tunggu resep → Sheet penelitian (tiap putaran: baris tertunda menunggu TTD PIO)
    return selesaiBaru > 0;
  }
  const urut = () => halaman('urut', { mode: S.urutMenunggu, selesai: riwayat.selesai, jendela: jendelaMs() });
  // yang "baru selesai" keluar dari bagian atas setelah jendelanya lewat → susun ulang (dicek tiap menit, ringan)
  setInterval(() => {
    if (!S.aktif) return;
    const kini = Date.now(), j = jendelaMs();
    const kedaluwarsa = Object.values(riwayat.selesai).some((t) => kini - t >= j && kini - t < j + 60000);
    if (kedaluwarsa && !document.hidden) { urut(); perbaruiAngka(null); halaman('daftar').then((r) => { if (r && r.ok) perbaruiAngka(r.baris); }); }
  }, 60000);

  // ---------- refresh latar ----------
  // Prinsip: tab utama tidak boleh terganggu.
  //  - satu permintaan pada satu waktu; jeda dihitung SETELAH jawaban selesai (bukan setInterval)
  //  - bila server lambat, jeda ikut memanjang (≥ 2× waktu tunggu server)
  //  - berhenti sejenak saat Anda sedang memakai halaman (klik/ketik/gulir) dan langsung dibatalkan saat Anda pindah halaman
  //  - fetch berprioritas rendah; HTML dibaca di Web Worker, bukan di thread utama
  //  - DataTables hanya disentuh bila memang ada perubahan
  let sedang = false, terakhir = 0, gagal = 0, sesiHabisDiberitahu = false, belumDilihat = 0, aktifTerakhir = 0, waktuServer = 0;
  let pengendali = null; let dikenal = null; // Map id → status yang ada di tabel
  const judulAsli = document.title;
  const tandaiAktif = () => { aktifTerakhir = Date.now(); };
  ['pointerdown', 'keydown', 'wheel', 'input'].forEach((ev) => document.addEventListener(ev, tandaiAktif, { capture: true, passive: true }));
  const batalkan = () => { if (pengendali) { pengendali.abort(); pengendali = null; } };
  window.addEventListener('beforeunload', batalkan); window.addEventListener('pagehide', batalkan);
  document.addEventListener('submit', batalkan, true);
  document.addEventListener('click', (e) => { const a = e.target.closest && e.target.closest('a[href]'); if (a && !a.target && !/^#|^javascript:/i.test(a.getAttribute('href') || '')) batalkan(); }, true);

  async function isiDikenal() {
    const r = await halaman('daftar');
    if (r && r.ok && r.baris) dikenal = new Map(r.baris.map((b) => [b.id, b.status]));
  }

  async function cek(manual = false) {
    if (sedang || !S.aktif) return;
    if (!manual && !document.hidden && Date.now() - aktifTerakhir < 5000) return 'sibuk';       // Anda sedang memakai halaman
    sedang = true; terakhir = Date.now();
    pengendali = new AbortController();
    try {
      const t0 = performance.now();
      const r = await fetch('/PemberianObat', { credentials: 'include', cache: 'no-store', priority: 'low', signal: pengendali.signal });
      waktuServer = performance.now() - t0;
      if (waktuServer > 4000 && Date.now() - (cek.lambatLog || 0) > 600000) { cek.lambatLog = Date.now(); CF.log('awas', 'pantau', 'Server C-CARE lambat: ' + (waktuServer / 1000).toFixed(1) + ' dtk → jeda cek ' + Math.round(jeda() / 1000) + ' dtk'); }
      const html = await r.text();
      pengendali = null;
      const h = await bacaDiLatar(html);
      if (!h) { setStatus('Pembaca latar tidak tersedia', 'galat'); gagal++; return; }
      if (h.login || /\/Account\/Login/i.test(r.url)) {
        setStatus('Sesi C-CARE habis — silakan masuk lagi', 'galat'); gagal = 5;
        if (!sesiHabisDiberitahu) CF.log('awas', 'pantau', 'Sesi C-CARE habis (HTTP ' + r.status + ')');
        if (!sesiHabisDiberitahu) { sesiHabisDiberitahu = true; chrome.runtime.sendMessage({ jenis: 'sesiHabis' }).catch(() => {}); }
        return;
      }
      sesiHabisDiberitahu = false;
      if (h.galat) { gagal++; setStatus('Daftar tidak terbaca (HTTP ' + r.status + ')', 'galat'); CF.log('galat', 'pantau', 'Daftar tidak terbaca: ' + h.galat + ' (HTTP ' + r.status + ', ' + Math.round(html.length / 1024) + ' KB)'); return; }
      gagal = 0;
      if ((h.tgl || hariIni()) !== hariIni()) { setStatus('Filter tanggal C-CARE bukan hari ini — pantauan dijeda', 'awas'); if (cek.tglLog !== h.tgl) { cek.tglLog = h.tgl; CF.log('awas', 'pantau', 'Filter tanggal di sesi C-CARE = ' + h.tgl + ' → pantauan dijeda'); } return; }
      const tampilHariIni = tglTampil() === hariIni();
      if (!dikenal) await isiDikenal();
      if (!dikenal) { setStatus('Tabel belum siap', 'awas'); return; }
      const baru = h.baris.filter((b) => !dikenal.has(b.id));
      const ganti = h.baris.filter((b) => dikenal.has(b.id) && dikenal.get(b.id) !== b.status);
      if (tampilHariIni && (baru.length || ganti.length)) {
        await halaman('terapkan', { baru: baru.map(({ id, html: x }) => ({ id, html: x })), ganti: ganti.map(({ id, html: x }) => ({ id, html: x })) });
        [...baru, ...ganti].forEach((b) => dikenal.set(b.id, b.status));
      }
      const perluTahu = [...baru, ...ganti].filter((b) => menunggu(b.status));
      if (baru.length || ganti.length) CF.log('info', 'pantau', 'Tabel diperbarui: +' + baru.length + ' baru, ' + ganti.length + ' berubah status' + (tampilHariIni ? '' : ' (tidak disisipkan: tanggal lain)'));
      if (perluTahu.length) {
        CF.log('info', 'notif', 'Pasien baru Menunggu Obat: ' + perluTahu.map((b) => CF.inisial(b.nama) + ' #' + b.id).join(', '));
        chrome.runtime.sendMessage({ jenis: 'pasienBaru', pasien: perluTahu.map(({ id, href, nama, poli }) => ({ id, href: new URL(href, location.origin).href, nama, poli })) }).catch(() => {});
        tampilToast(perluTahu);
        if (document.hidden) { belumDilihat += perluTahu.length; document.title = '(' + belumDilihat + ') Pasien baru — ' + judulAsli; }
      }
      if (await catatStatus(h.baris)) await urut();
      perbaruiAngka(h.baris);
      const jam = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      setStatus((tampilHariIni ? 'Dicek ' : 'Anda melihat tanggal lain · dicek ') + jam + ' · server ' + (waktuServer / 1000).toFixed(1) + ' dtk', 'ok');
    } catch (e) {
      if (e && e.name === 'AbortError') return;
      gagal++; setStatus('Gagal cek: ' + (e && e.message || e), 'galat');
      if (gagal === 1 || gagal === 4) CF.log('galat', 'pantau', 'Cek gagal (' + gagal + '×): ' + (e && e.message || e));
    } finally { sedang = false; pengendali = null; }
  }

  const sudahToast = new Set();
  function tampilToast(daftar) {
    const belum = daftar.filter((p) => !sudahToast.has(p.id)); belum.forEach((p) => sudahToast.add(p.id));
    belum.slice(0, 3).forEach((p) => CF.toast('Pasien baru · ' + p.nama, [p.poli, p.rm ? 'RM ' + p.rm : ''].filter(Boolean).join(' · '),
      { label: 'Buka tab baru', fn: () => window.open(p.href, '_blank') }));
    if (belum.length > 3) CF.toast('+' + (belum.length - 3) + ' pasien lain', 'Klik angka di balon kanan bawah', null, 30000);
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { belumDilihat = 0; document.title = judulAsli; } });

  chrome.runtime.onMessage.addListener((m) => {
    if (!m) return;
    if (m.jenis === 'tik' && berjalan && Date.now() - terakhir > Math.max(30000, jeda() * 3)) putaran();  // cadangan bila pewaktu berhenti
    if (m.jenis === 'cekSekarang') cek(true);
  });

  // Penjadwal: jeda dihitung setelah cek selesai; pewaktu di Worker agar tetap jalan saat tab di belakang
  let berjalan = false;
  function jeda() {
    const dasar = Math.max(2, S.interval) * 1000;
    if (gagal > 3) return 30000;                                   // galat / sesi habis
    return Math.max(dasar, Math.round(waktuServer * 2));           // server lambat → ikut melambat
  }
  function tungguLalu(ms) { if (pekerja) pekerja.postMessage({ tunggu: ms }); else setTimeout(putaran, ms); }
  async function putaran() {
    if (!berjalan || !S.aktif) return;
    const boleh = await chrome.runtime.sendMessage({ jenis: 'bolehCek', terlihat: !document.hidden }).catch(() => true);
    const hasil = boleh === false ? 'lewati' : await cek();
    tungguLalu(hasil === 'sibuk' ? 2000 : jeda());
  }
  function jadwal() {
    berjalan = S.aktif;
    if (!pekerja) {
      try {
        pekerja = new Worker(URL.createObjectURL(new Blob([KODE_PEKERJA], { type: 'text/javascript' })));
        pekerja.onerror = (ev) => { CF.log('galat', 'pantau', 'Pekerja latar gagal: ' + (ev && ev.message || '?')); setStatus('Pekerja latar gagal — memakai pewaktu biasa', 'awas'); pekerja = null; janjiBaca.forEach((f) => f(null)); janjiBaca.clear(); tungguLalu(jeda()); };
        pekerja.onmessage = (e) => {
          if (e.data.tik) putaran();
          if (e.data.hasil) { const f = janjiBaca.get(e.data.id); janjiBaca.delete(e.data.id); if (f) f(e.data.hasil); }
        };
      } catch (err) { pekerja = null; }
    }
    if (berjalan) tungguLalu(jeda());
  }

  async function hidupkan() {
    document.documentElement.classList.add('cf-aktif');
    buatPanel();
    chrome.storage.local.set({ akun: CF.namaAkun() });
    await muatRiwayat();
    CF_WT.kirim([], {});   // kirim ulang antrean waktu tunggu yang tertunda
    const r0 = await halaman('daftar'); if (r0 && r0.ok) await catatStatus(r0.baris);
    await urut();
    await isiDikenal();
    const r = await halaman('daftar'); if (r && r.ok) perbaruiAngka(r.baris);
    chrome.runtime.sendMessage({ jenis: 'jagaTab' }).catch(() => {});
    setStatus('Memantau tiap ' + S.interval + ' detik', 'ok');
    CF.log('info', 'pantau', 'Mulai memantau (interval ' + S.interval + ' dtk, ' + (dikenal ? dikenal.size : '?') + ' baris, akun ' + CF.inisial(CF.namaAkun()) + ', ' + navigator.userAgent.match(/Chrome\/[\d.]+/) + ')');
    jadwal();
  }
  function matikan() {
    berjalan = false; batalkan();
    document.documentElement.classList.remove('cf-aktif');
    if (ui) { ui.hapus(); ui = null; }
  }

  chrome.storage.onChanged.addListener(async (c) => {
    if (!c.fSetelan) return;
    const lama = S; S = await CF.setelan();
    if (S.aktif !== lama.aktif) { S.aktif ? hidupkan() : matikan(); return; }
    if (S.urutMenunggu !== lama.urutMenunggu || S.jendelaSelesai !== lama.jendelaSelesai) { await urut(); const r = await halaman('daftar'); if (r && r.ok) perbaruiAngka(r.baris); }
    if (S.interval !== lama.interval) { tungguLalu(jeda()); setStatus('Memantau tiap ' + S.interval + ' detik', 'ok'); }
  });

  chrome.runtime.sendMessage({ jenis: 'daftarTerbuka' }).catch(() => {});
  if (S.aktif) hidupkan();
})();
