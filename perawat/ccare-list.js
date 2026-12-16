/* CCare Perawat — bantu halaman daftar poli (C-CARE /Poli/Index/*)
 * - Tabel ditata ulang (Perawat dan Dokter): No · Nama (tetap di kiri) | Rekam Medis · Jenis Kelamin · Jenis Pasien · ICD-10 · Dokter · Jam Kunjungan | Aksi (tetap di kanan).
 *   Status dan Tanggal Pemeriksaan disembunyikan; tahap terlihat dari warna baris (dan judul sel No). Nama diagnosa muncul saat kursor di sel ICD-10.
 *   Jenis Kelamin, Jenis Pasien, ICD-10 dari /Poli/Ubah, Dokter dari /RekapRekamMedis/Detail; dibaca ulang bila status berubah.
 *   Hanya di chrome.storage.session (hilang saat browser ditutup), kedaluwarsa 24 jam.
 * - Tombol ✓ di kolom Aksi (Perawat saja) = tandai / hapus tanda "sudah dihitung" untuk rekap morbiditas. v3.18.0: disimpan di server cetak
 *   (/api/tanda, KV Unit Kesehatan) agar terlihat di semua PC Perawat; salinan lokal dipakai bila server tak terjangkau. Dipangkas >7 hari.
 * - Tombol cetak di kolom Aksi: popup Lama istirahat → Surat Keterangan Sakit C-CARE (PDF) langsung ke printer server (cetak/latar.js).
 * Hanya membaca C-CARE; tidak mengubah data pasien. Bisa dinyalakan/dimatikan tanpa muat ulang.
 */
(async function () {
  if (window.__ccpList) return;
  window.__ccpList = true;
  const C = window.CCP;
  if (!C) return;
  const TTL = 48 * 36e5;                // cache identitas/ICD/dokter per kunjungan: 2 hari (permintaan pemilik 8 Des)
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const PERAN = (await chrome.storage.local.get('peran').catch(() => ({}))).peran, DOKTER = PERAN === 'dokter', PERAWAT = PERAN === 'perawat' || PERAN === 'bidan', FO = PERAN === 'fo';   // Farmasi & FO (v3.7.6): tabel sama, tanpa tanda hitung   // Dokter: tabel sama dengan Perawat; balon anamnesa Dokter tetap, tanpa tanda hitung morbiditas   // v3.28.0 sementara: Bidan = Perawat

  let jalan = false, table = null, st = null, mo = null, ro = null;
  let HITUNG = {}, INFO = {};
  const pending = new Set(); const queue = []; let aktifMuat = 0, siapRender = false, tSimpanInfo = null;

  const simpanHitung = () => chrome.storage.local.set({ ccareHitung: HITUNG }).catch(() => {});
  const simpanInfo = () => { clearTimeout(tSimpanInfo); tSimpanInfo = setTimeout(() => { Object.keys(INFO).forEach((id) => { if (!infoSegar(id)) delete INFO[id]; }); chrome.storage.local.set({ ccareCache: INFO }).catch(() => {}); }, 500); };
  const infoSegar = (id) => INFO[id] && Date.now() - (INFO[id].t || 0) < TTL;

  /* satu antrean untuk Perawat dan Dokter; 3 sekaligus. Dibaca ulang bila status pasien berubah. */
  const ST = {};
  function enqueue(id, st) {
    if (pending.has(id) || (infoSegar(id) && INFO[id].st === st && 'um' in INFO[id])) return;
    ST[id] = st; pending.add(id); queue.push(id); muatAntrean();
  }
  const halaman = (u) => fetch(u, { credentials: 'include' }).then((r) => r.text()).then((h) => new DOMParser().parseFromString(h, 'text/html'));
  const ICD = /^\s*([A-Z]\d{2}(?:\.?\d{1,3})?)\s*[-–:./]*\s*/;
  async function muatAntrean() {
    if (aktifMuat >= 3 || !queue.length || !jalan) return; aktifMuat++;
    const id = queue.shift();
    muatAntrean();
    try {
      const [u, r] = await Promise.all([halaman('/Poli/Ubah/' + id), FO ? null : halaman('/RekapRekamMedis/Detail/' + id)]);   // FO: dokter tidak ditampilkan → tidak perlu dibaca
      /* identitas: label <p class="media-body"> lalu nilai di .col-md-8 pada baris yang sama */
      const nilai = (lbl) => {
        const p = [...u.querySelectorAll('.media-body')].find((x) => x.textContent.trim() === lbl);
        for (let e = p; e; e = e.parentElement) {   // naik sampai bertemu .col-md-8 pertama sesudah label
          const c = [...e.querySelectorAll('.col-md-8')].find((x) => !x.contains(p) && p.compareDocumentPosition(x) & 4);
          if (c) return c.textContent.replace(/\s+/g, ' ').trim();
        }
        return '';
      };
      const opsi = [...((u.querySelector('#KodePenyakit') || {}).selectedOptions || [])].map((o) => o.text.trim()).filter(Boolean);
      const icd = opsi.map((t) => (t.match(ICD) || [])[1]).filter(Boolean);
      const dx = opsi.map((t) => { const m = t.match(ICD); return m ? m[1] + ' - ' + t.slice(m[0].length).trim() : t; });
      const tr = r && [...r.querySelectorAll('tr')].find((x) => x.children[0] && x.children[0].textContent.trim() === 'Dokter');
      const dokter = tr ? [...tr.children].slice(1).map((c) => c.textContent.replace(/\s+/g, ' ').trim()).filter((x) => x && x !== '-').join(' ').replace(/\s*-\s*$/, '') : '';
      const umur = nilai('Umur');
      INFO[id] = { jk: nilai('Jenis Kelamin'), jp: nilai('Jenis Pasien'), um: umur.replace(/^(\d+)\s*Tahun.*/i, '$1 th'), umur, icd: icd.join(', '), dx: dx.join('; '), dokter, st: ST[id], t: Date.now() };
      simpanInfo();
    } catch (e) { INFO[id] = { jk: '', jp: '', um: '', icd: '', dx: '', dokter: '', st: ST[id], err: true, t: Date.now() }; }   // gagal → coba lagi bila status berubah / 24 jam
    pending.delete(id); aktifMuat--;
    render();
    setTimeout(muatAntrean, 120);
  }

  const idDari = (tr) => { const a = tr.querySelector('a[href*="/Poli/Ubah/"]'); const m = a && a.getAttribute('href').match(/Ubah\/(\d+)/); return m ? m[1] : null; };
  let menggambar = false;

  /* ---------- tata ulang tabel ---------- */
  const TAMBAH = [['jk', 'Jenis Kelamin'], ['jp', 'Jenis Pasien'], ['um', 'Umur'], ['icd', 'ICD-10'], ['dok', 'Dokter']].filter(([k]) => !FO || !['icd', 'dok'].includes(k));
  const TAHAP = (t) => /batal/i.test(t) ? 'batal' : /obat/i.test(t) ? 'obat' : /dokter/i.test(t) ? 'dokter' : /perawat/i.test(t) ? 'perawat' : '';
  const POLA = { no: /^\s*no\.?\s*$/i, nama: /nama/i, rm: /rekam medis|^\s*rm\s*$/i, tgl: /tanggal kunjungan/i, status: /status/i, aksi: /aksi/i, sem: /tanggal pemeriksaan/i };
  const BULAN = ['jan', 'feb', 'mar', 'apr', 'mei', 'jun', 'jul', 'agu', 'sep', 'okt', 'nov', 'des'];
  const LOKAL = '__lokal';                // nilai pilihan "Printer komputer ini"
  const IKON_CEK = '<svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><path d="M3 8.5l3 3 7-7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const IKON_GC = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H6a2 2 0 00-2 2v14a2 2 0 002 2h12a2 2 0 002-2V9z"/><path d="M14 3v6h6"/><path d="M8 17c1.5-2 2.5-2 3.5 0s2 2 4.5-1"/></svg>';
  const IKON_CETAK = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/><circle cx="18" cy="12" r=".6" fill="currentColor"/></svg>';
  let K = null, URUT = null, dibungkus = null, toast = null, dlg = null;

  function pendek(t) {
    let m = t.match(/(\d{1,2})\s+([A-Za-z]{3})[A-Za-z]*\s+(\d{4})\D+(\d{1,2})[.:](\d{2})/), tgl, bln, thn, jam;
    if (m) { bln = BULAN.indexOf(m[2].toLowerCase()); tgl = +m[1]; thn = m[3]; jam = m[4].padStart(2, '0') + '.' + m[5]; }
    else if ((m = t.match(/(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/))) { bln = +m[2] - 1; tgl = +m[3]; thn = m[1]; jam = m[4] + '.' + m[5]; }
    if (!m || bln < 0) return null;
    return jam;
  }
  function petaKolom() {
    const th = [...table.querySelector('thead tr').children];
    th.forEach((c, i) => { if (c.dataset.ccpK === undefined) c.dataset.ccpK = i; });
    const lbl = {}; th.forEach((c) => { lbl[c.dataset.ccpK] = c.textContent.trim(); });
    const cari = (re, kec) => Object.keys(lbl).find((k) => re.test(lbl[k]) && !(kec && kec.test(lbl[k])));
    const k = { no: cari(POLA.no), nama: cari(POLA.nama), rm: cari(POLA.rm), tgl: cari(POLA.tgl), status: cari(POLA.status), aksi: cari(POLA.aksi), sem: cari(POLA.sem) };
    if (k.no === undefined || k.nama === undefined || k.aksi === undefined) return false;
    const awal = [k.no, k.nama, k.rm, ...TAMBAH.map((x) => x[0]), k.tgl, k.status].filter((x) => x !== undefined);
    URUT = [...awal, ...Object.keys(lbl).filter((x) => !awal.includes(x) && x !== k.aksi), k.aksi];
    K = k; return true;
  }
  const tabelSemua = () => [...new Set([table, ...document.querySelectorAll('#datatable-poli_wrapper .dataTables_scrollHead table, #datatable-poli_wrapper .dataTables_scrollFoot table')])];
  function urutkan(tr) {
    const kurang = TAMBAH.filter(([k]) => !tr.querySelector(':scope > [data-ccp-k="' + k + '"]'));
    if (kurang.length && tr.children.length >= URUT.length - kurang.length) kurang.forEach(([k, judul]) => {   // kolom tambahan: Jenis Kelamin, ICD-10, Dokter
      const c = document.createElement(tr.parentElement && tr.parentElement.tagName === 'THEAD' ? 'th' : 'td');
      c.dataset.ccpK = k; if (c.tagName === 'TH') c.textContent = judul;
      tr.appendChild(c);
    });
    const sel = [...tr.children];
    if (sel.length < URUT.length) return null;              // baris "tidak ada data" (colspan)
    sel.forEach((c, i) => { if (c.dataset.ccpK === undefined) c.dataset.ccpK = i; });
    const p = {}; sel.forEach((c) => { p[c.dataset.ccpK] = c; });
    if (sel.map((c) => c.dataset.ccpK).join() !== URUT.join()) URUT.forEach((k) => p[k] && tr.appendChild(p[k]));
    sel.forEach((c) => {
      const k = c.dataset.ccpK;
      c.classList.toggle('ccp-k1', k === K.no); c.classList.toggle('ccp-k2', k === K.nama); c.classList.toggle('ccp-ka', k === K.aksi);
      c.classList.toggle('ccp-sem', k === K.sem || k === K.status); c.classList.toggle('ccp-kd', k === 'dok'); c.classList.toggle('ccp-gl', ![K.no, K.nama, K.aksi, 'dok'].includes(k));
      if (k === K.tgl && c.tagName === 'TH' && c.textContent !== 'Jam Kunjungan') { c.dataset.ccpAsli = c.textContent; c.textContent = 'Jam Kunjungan'; }
    });
    return p;
  }
  function pastikanGulir() {
    for (let el = table.parentElement; el && el !== document.body; el = el.parentElement) {
      const ox = getComputedStyle(el).overflowX;
      if (ox === 'auto' || ox === 'scroll') return;
    }
    dibungkus = document.createElement('div'); dibungkus.className = 'ccp-gulir';
    table.parentNode.insertBefore(dibungkus, table); dibungkus.appendChild(table);
  }
  function lebarKiri() {   // posisi lekat = posisi alami (termasuk jarak antarsel bila border-spacing) agar tidak bergeser saat digulir
    const c = table.querySelector('tbody tr td.ccp-k1') || table.querySelector('thead th.ccp-k1');
    if (!c) return;
    const sp = getComputedStyle(table).borderCollapse === 'separate' ? parseFloat(getComputedStyle(table).borderSpacing) || 0 : 0;
    const r = document.documentElement.style;
    r.setProperty('--ccp-sp', sp + 'px'); r.setProperty('--ccp-w1', (c.offsetWidth + 2 * sp) + 'px');
  }

  /* ---------- tanda "sudah dihitung" (tombol di kolom Aksi) ---------- */
  async function tandai(id) {
    if (HITUNG[id] && !confirm('Batalkan tanda "sudah dihitung" untuk pasien ini?')) return;   // cegah salah klik membatalkan hitungan morbiditas
    const tgl = HITUNG[id] ? null : C.tglHariIni();
    if (tgl) HITUNG[id] = tgl; else delete HITUNG[id];
    simpanHitung(); render();
    const r = await C.kirim({ cetak: 'tandai', id, tgl });
    if (r && r.ok) terimaTanda(r.data);
    else kabar('Centang belum tersimpan di server (tidak terjangkau). Bila tanda hilang, klik lagi.', true);
  }
  /* tanda bersama: server = sumber kebenaran; dibaca saat mulai, tiap 30 dtk, dan saat tab kembali terlihat */
  const batasTanda = () => new Date(Date.now() + 7 * 36e5 - 7 * 864e5).toISOString().slice(0, 10);
  function terimaTanda(data) {
    if (!data || typeof data !== 'object') return;
    const b = batasTanda(), baru = {};
    Object.entries(data).forEach(([id, t]) => { if (/^\d{4}-\d{2}-\d{2}$/.test(t) && t >= b) baru[id] = t; });
    if (JSON.stringify(baru) === JSON.stringify(HITUNG)) return;
    HITUNG = baru; simpanHitung(); render();
  }
  let tTanda = 0, pindahLokal = true;
  async function bacaTanda() {
    clearTimeout(tTanda);
    if (!jalan || !PERAWAT) return;
    if (document.visibilityState === 'visible') {
      const r = await C.kirim({ cetak: 'tanda' });
      if (r && r.ok && pindahLokal) {   // sekali per komputer (bukan per muat halaman): tanda lokal lama (sebelum 3.18.0) ikut dikirim agar tidak hilang
        pindahLokal = false; chrome.storage.local.set({ tandaPindah: true }).catch(() => {});
        for (const [id, tgl] of Object.entries(HITUNG)) if (!(r.data || {})[id]) { const k = await C.kirim({ cetak: 'tandai', id, tgl }); if (k && k.ok) r.data = k.data; }
      }
      if (r && r.ok) terimaTanda(r.data);
    }
    if (jalan) tTanda = setTimeout(bacaTanda, 30000);
  }
  const saatTerlihat = () => { if (document.visibilityState === 'visible') bacaTanda(); };

  /* ---------- surat C-CARE (sakit, berobat, sehat) → printer ---------- */
  function kabar(teks, galat) {
    if (globalThis.ccpDok) return ccpDok.ucap(teks, '', galat ? 9000 : 4000);   // v3.13.0: diucapkan maskot
    if (!toast) { toast = document.createElement('div'); toast.className = 'ccp-toast'; toast.setAttribute('role', 'status'); toast.setAttribute('aria-live', 'polite'); document.body.appendChild(toast); }
    toast.textContent = teks; toast.classList.add('tampil'); toast.classList.toggle('galat', !!galat);
    clearTimeout(toast._t); toast._t = setTimeout(() => toast.classList.remove('tampil'), galat ? 9000 : 4000);
  }
  const tambahHari = (tgl, n) => new Date(Date.parse(tgl + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
  /** Jenis surat yang disediakan C-CARE (menu "Cetak Surat ..." di Rekap Rekam Medis). form = perlu isian, selain itu langsung PDF. */
  const JENIS = {
    sakit: { judul: 'Surat Keterangan Sakit', pendek: 'Surat sakit', jalur: '/RekapRekamMedis/SuratKeteranganSakit/', form: true },
    sehat: { judul: 'Surat Keterangan Sehat', pendek: 'Surat sehat', jalur: '/Report/SuratKeteranganSehat/' },
    berobat: { judul: 'Surat Keterangan Berobat', pendek: 'Surat berobat', jalur: '/Report/SuratKeteranganBerobat/' },
  };
  const keB64 = async (blob) => {
    const url = await new Promise((ok, no) => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.onerror = no; fr.readAsDataURL(blob); });
    return url.slice(url.indexOf(',') + 1);
  };
  /** Ambil surat dari C-CARE sebagai PDF (base64) di memori, tidak diunduh. isian = nama kolom form C-CARE → nilai. */
  async function pdfSurat(jenis, id, isian) {
    const J = JENIS[jenis], jalur = J.jalur + id;
    let r;
    if (J.form) {
      const d = new DOMParser().parseFromString(await fetch(jalur, { credentials: 'include' }).then((x) => x.text()), 'text/html');
      const f = d.querySelector('form[action*="' + J.jalur.split('/')[2] + '"]');
      if (!f) throw new Error('Form ' + J.judul.toLowerCase() + ' tidak terbuka. Muat ulang halaman (sesi C-CARE mungkin habis).');
      const fd = new FormData(f);
      for (const [k, v] of Object.entries(isian)) fd.set(k, v);
      r = await fetch(f.getAttribute('action') || jalur, { method: 'POST', body: fd, credentials: 'include' });
    } else {
      r = await fetch(jalur, { credentials: 'include' });
    }
    if (!r.ok) throw new Error('C-CARE menolak (' + r.status + ').');
    if (!/pdf/i.test(r.headers.get('content-type') || '')) throw new Error('C-CARE tidak mengirim PDF ' + J.judul.toLowerCase() + '. Muat ulang halaman (sesi C-CARE mungkin habis).');
    return keB64(await r.blob());
  }
  /** Printer komputer ini: PDF dibuka di bingkai tersembunyi lalu jendela cetak Chrome muncul (seperti Ctrl+P), tanpa unduh. */
  function cetakLokal(b64) {
    return new Promise((ok, no) => {
      const url = URL.createObjectURL(new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))], { type: 'application/pdf' }));
      const f = document.createElement('iframe');
      f.style.cssText = 'position:fixed;left:-10000px;top:0;width:794px;height:1123px;border:0';
      const buang = () => { f.remove(); URL.revokeObjectURL(url); };
      const batas = setTimeout(() => { buang(); no(new Error('Surat tidak termuat (30 dtk). Coba lagi.')); }, 30000);
      f.onload = () => setTimeout(() => {      // beri waktu penampil PDF Chrome siap
        clearTimeout(batas);
        try { f.contentWindow.focus(); f.contentWindow.print(); setTimeout(buang, 60000); }
        catch (e) { window.open(url, '_blank'); setTimeout(buang, 60000); }   // cadangan: PDF di tab baru, tekan Ctrl+P
        ok();
      }, 800);
      f.src = url; document.body.appendChild(f);
    });
  }
  /* Menu cepat Cetak. v3.18.0 (permintaan Arijal): kembali ke "klik jenis surat = langsung dicetak"; printer tidak dipilih di sini
     melainkan Tujuan bawaan di Pengaturan → Printer (cetakPrinter). Surat sakit: lama istirahat − / + dan tanggal mulai di baris itu.
     Menu hanya tertutup oleh Esc, klik di luar, tombol cetak lain, atau setelah mencetak. */
  const IK_DOK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"/></svg>';
  const IK_PR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 8H5a3 3 0 0 0-3 3v6h4v4h12v-4h4v-6a3 3 0 0 0-3-3zm-3 11H8v-5h8v5zm3-7a1 1 0 1 1 0-2 1 1 0 0 1 0 2zM18 3H6v4h12V3z"/></svg>';
  const tglPendek = (tgl) => new Date(tgl + 'T00:00:00Z').toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
  let pemicu = null;
  function dialog() {
    if (dlg) return dlg;
    dlg = document.createElement('div'); dlg.className = 'ccp-menu'; dlg.setAttribute('role', 'dialog'); dlg.hidden = true;
    dlg.innerHTML =
      '<p class="ccp-kepala"></p>' +
      '<div class="ccp-mi"><button type="button" class="ccp-j" data-j="sakit">' + IK_DOK + 'Surat sakit</button>' +
        '<span class="ccp-step" role="group" aria-label="Lama istirahat (hari)"><button type="button" data-hari="-1" aria-label="Kurangi satu hari">−</button>' +
        '<output aria-live="polite"></output><button type="button" data-hari="1" aria-label="Tambah satu hari">+</button></span></div>' +
      '<div class="ccp-sub"><button type="button" class="ccp-tgl" aria-expanded="false"></button><span class="ccp-sd"></span>' +
        '<input type="date" class="ccp-mulai" aria-label="Tanggal mulai istirahat" hidden></div>' +
      '<div class="ccp-mi"><button type="button" class="ccp-j" data-j="berobat">' + IK_DOK + 'Surat berobat</button></div>' +
      '<div class="ccp-mi"><button type="button" class="ccp-j" data-j="sehat">' + IK_DOK + 'Surat sehat</button></div>' +
      '<div class="ccp-ke">' + IK_PR + '<span class="ccp-pr"></span><span class="ccp-st"></span><button type="button" class="ccp-atur" title="Pengaturan → Printer → Tujuan bawaan">Ubah</button></div>' +
      '<p class="ccp-galat" role="alert"></p>';
    const Q = (q) => dlg.querySelector(q), mulai = Q('.ccp-mulai');
    const tulisHari = () => {
      const h = dlg._hari, m = mulai.value;
      Q('output').textContent = h;
      Q('.ccp-tgl').textContent = m === C.tglHariIni() ? 'mulai hari ini' : 'mulai ' + tglPendek(m);
      Q('.ccp-sd').textContent = ' · s.d. ' + tglPendek(tambahHari(m, h - 1));
    };
    dlg._tulisHari = tulisHari;
    dlg.querySelectorAll('[data-hari]').forEach((b) => b.addEventListener('click', () => { dlg._hari = Math.min(30, Math.max(1, dlg._hari + Number(b.dataset.hari))); tulisHari(); }));
    Q('.ccp-tgl').addEventListener('click', () => { const t = mulai.hidden; mulai.hidden = !t; Q('.ccp-tgl').setAttribute('aria-expanded', String(t)); if (t) mulai.focus(); letakkan(); });
    mulai.addEventListener('change', () => { if (!/^\d{4}-\d{2}-\d{2}$/.test(mulai.value)) mulai.value = C.tglHariIni(); tulisHari(); });
    dlg.querySelectorAll('.ccp-j').forEach((b) => b.addEventListener('click', () => {
      const j = b.dataset.j;
      if (j === 'sakit') kirimSurat('sakit', { Tmt: mulai.value, Tst: tambahHari(mulai.value, dlg._hari - 1) }, ' · ' + dlg._hari + ' hari');
      else kirimSurat(j, {}, '');
    }));
    Q('.ccp-atur').addEventListener('click', () => { tutupMenu(false); C.kirim({ cetak: 'atur' }); });
    dlg.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { e.stopPropagation(); tutupMenu(true); }
    });
    document.addEventListener('pointerdown', (e) => { if (dlg && !dlg.hidden && !dlg.contains(e.target) && !(pemicu && pemicu.contains(e.target))) tutupMenu(false); }, true);
    addEventListener('scroll', () => { if (dlg && !dlg.hidden) letakkan(); }, true);
    addEventListener('resize', () => { if (dlg && !dlg.hidden) letakkan(); });
    document.body.appendChild(dlg);
    return dlg;
  }
  function letakkan() {
    if (!pemicu || !pemicu.isConnected) return tutupMenu(false);
    const r = pemicu.getBoundingClientRect(), w = dlg.offsetWidth, h = dlg.offsetHeight;
    const kiri = Math.max(8, Math.min(innerWidth - w - 8, r.right - w));
    const atas = r.bottom + 4 + h > innerHeight - 8 && r.top - 4 - h > 8 ? r.top - 4 - h : Math.min(r.bottom + 4, innerHeight - h - 8);
    dlg.style.left = Math.round(kiri) + 'px'; dlg.style.top = Math.round(Math.max(8, atas)) + 'px';
  }
  function tutupMenu(kembalikanFokus) {
    if (!dlg || dlg.hidden) return;
    dlg.hidden = true;
    if (pemicu) { pemicu.setAttribute('aria-expanded', 'false'); if (kembalikanFokus) pemicu.focus(); }
  }
  /** Tujuan = Tujuan bawaan di Pengaturan → Printer. Daftar Pos Cetak dibaca hanya untuk nama & status menyala. */
  async function isiPrinter() {
    const pr = dlg.querySelector('.ccp-pr'), st = dlg.querySelector('.ccp-st'), galat = dlg.querySelector('.ccp-galat');
    const { cetakPrinter = LOKAL } = await chrome.storage.local.get('cetakPrinter').catch(() => ({}));
    dlg._printer = cetakPrinter; galat.textContent = '';
    pr.textContent = cetakPrinter === LOKAL ? 'Printer komputer ini' : cetakPrinter; st.textContent = ''; st.className = 'ccp-st';
    if (cetakPrinter === LOKAL) return;
    const r = await C.kirim({ cetak: 'printer' });
    const x = r && r.ok ? r.data.find((p) => p.nama === cetakPrinter) : null;
    if (x) { pr.textContent = x.label || x.nama; st.className = 'ccp-st' + (x.online ? '' : ' mati'); st.textContent = x.online ? '✓ siap' : '⊖ mati'; st.title = x.online ? 'Pos Cetak menyala' : 'Pos Cetak mati: surat antre 10 menit'; }
    // v3.26.0: Pos tujuan mati → tawarkan Pos lain yang menyala, hanya untuk surat ini (Tujuan bawaan tidak berubah)
    const lain = x && !x.online && r.data.find((p) => p.online && p.nama !== cetakPrinter);
    if (lain) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'ccp-cadangan';
      b.textContent = 'Kirim ke ' + (lain.label || lain.nama) + ' (menyala)';
      b.onclick = () => { dlg._printer = lain.nama; pr.textContent = lain.label || lain.nama; st.className = 'ccp-st'; st.textContent = '✓ siap'; st.title = 'Pos Cetak menyala'; galat.textContent = ''; };
      galat.append('Pos tujuan mati. ', b);
    }
    else if (!r) galat.textContent = 'Ekstensi baru diperbarui. Muat ulang halaman ini.';
    else if (r.ok) galat.textContent = 'Tujuan bawaan tidak ditemukan. Klik Ubah untuk memilih lagi.';
  }
  async function kirimSurat(jenis, isian, ket) {
    const J = JENIS[jenis], printer = dlg._printer, id = dlg._id, nm = dlg._nama;   // diambil sekarang: menu bisa dibuka untuk pasien lain selagi ini berjalan
    if (!printer) return;
    tutupMenu(true);
    if (jenis === 'sakit') chrome.storage.local.set({ cetakHari: dlg._hari }).catch(() => {});
    kabar('Menyiapkan ' + J.pendek.toLowerCase() + ' ' + nm + '…');
    try {
      const pdf = await pdfSurat(jenis, id, isian);
      if (printer === LOKAL) {
        await cetakLokal(pdf);
        kabar(J.pendek + ' ' + nm + ': jendela cetak dibuka — pilih printer lalu tekan Cetak.'); C.log('info', 'cetak', J.pendek + ' dicetak lokal');
        return;
      }
      kabar('Mengirim ' + J.pendek.toLowerCase() + ' ' + nm + ' ke ' + printer + '…');
      const r = await C.kirim({ cetak: 'kirim', printer, judul: J.pendek + ' · ' + nm + ket, pdf });
      if (!r) throw new Error('Ekstensi baru diperbarui. Muat ulang halaman ini.');
      if (!r.ok) throw new Error(r.galat);
      if (r.data.status === 'gagal') throw new Error('PC printer gagal mencetak: ' + (r.data.pesan || 'tanpa keterangan'));
      kabar(r.data.status === 'selesai' ? J.pendek + ' ' + nm + ' dicetak di ' + printer + '.' : r.data.online === false ? 'Printer ' + printer + ' mati. ' + J.pendek + ' ' + nm + ' tercetak bila dinyalakan dalam 10 menit.' : J.pendek + ' ' + nm + ' terkirim ke ' + printer + '.');
      C.log('info', 'cetak', J.pendek + ' dikirim: ' + r.data.status);
    } catch (err) {
      kabar(J.pendek + ' ' + nm + ' gagal: ' + err.message + ' Buka lagi tombol printer untuk mencoba ulang.', true); C.log('galat', 'cetak', J.pendek + ' gagal: ' + err.message);
    }
  }
  async function bukaSurat(id, nama, tombol) {
    const d = dialog();
    if (!d.hidden && pemicu === tombol) { tutupMenu(true); return; }      // klik ikon yang sama lagi = tutup
    if (pemicu && pemicu !== tombol) pemicu.setAttribute('aria-expanded', 'false');
    pemicu = tombol || null;
    d._id = id; d._nama = nama;
    d.setAttribute('aria-label', 'Cetak surat: ' + nama);
    const { cetakHari } = await chrome.storage.local.get('cetakHari').catch(() => ({}));
    d._hari = Math.min(30, Math.max(1, parseInt(cetakHari, 10) || 1));
    const m = d.querySelector('.ccp-mulai'); m.value = C.tglHariIni(); m.hidden = true; d.querySelector('.ccp-tgl').setAttribute('aria-expanded', 'false');
    d.querySelector('.ccp-kepala').textContent = nama;
    d._tulisHari();
    d._printer = '';                                       // diisi isiPrinter (milidetik); klik sebelum itu diabaikan
    d.hidden = false; letakkan();
    if (pemicu) pemicu.setAttribute('aria-expanded', 'true');
    d.querySelector('.ccp-j').focus();
    isiPrinter().then(letakkan);
    // lama istirahat yang sudah diisi dokter (Tmt/Tst formulir C-CARE) mengalahkan nilai terakhir di PC ini
    fetch(JENIS.sakit.jalur + id, { credentials: 'include', cache: 'no-store' }).then((x) => x.text()).then((h) => {
      const f = new DOMParser().parseFromString(h, 'text/html'), v = (n) => ((f.querySelector('[name=' + n + ']') || {}).value || '').slice(0, 10);
      const tmt = v('Tmt'), k = Math.round((Date.parse(v('Tst')) - Date.parse(tmt)) / 864e5) + 1;
      if (d._id !== id || !/^\d{4}-\d{2}-\d{2}$/.test(tmt) || !(k >= 1 && k <= 30)) return;
      d._hari = k; m.value = tmt; d._tulisHari();
    }).catch(() => {});
  }

  function render() {
    if (!jalan || !siapRender || menggambar || !table) return;
    menggambar = true;
    tabelSemua().forEach((t) => t.querySelectorAll('thead tr').forEach(urutkan));
    [...table.querySelectorAll('tbody tr')].forEach((tr) => {
      const p = urutkan(tr); const id = p && idDari(tr); if (!id) return;
      const sc = K.status !== undefined && p[K.status], st = sc ? (sc.dataset.sjcAsli || sc.textContent).replace(/\s+/g, ' ').trim() : '';
      enqueue(id, st);
      if (!DOKTER && tr.dataset.sjcTahap !== TAHAP(st)) { if (TAHAP(st)) tr.dataset.sjcTahap = TAHAP(st); else delete tr.dataset.sjcTahap; }   // Dokter: diatur daftar-ringkas
      if (p[K.no].title !== st) p[K.no].title = st;           // status tetap terbaca (kursor di No) walau kolomnya disembunyikan
      const d = INFO[id] || {};
      const isi = (c, t, judul) => { if (c && c.textContent !== t) c.textContent = t; if (c && c.title !== (judul || t)) c.title = judul || t; };
      isi(p.jk, d.jk || ''); isi(p.jp, d.jp || ''); isi(p.um, d.um || '', d.umur || ''); isi(p.icd, d.icd || '', d.dx || ''); isi(p.dok, d.dokter || '');
      const sudah = !!HITUNG[id];
      tr.classList.toggle('ccp-tanda', sudah);
      const nama = p[K.nama].textContent.trim();
      let cek = p[K.aksi].querySelector('.ccp-cek');
      if (!cek && PERAWAT) {
        cek = document.createElement('button'); cek.type = 'button'; cek.className = 'ccp-cek'; cek.innerHTML = IKON_CEK;
        cek.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); tandai(id); });
        p[K.aksi].appendChild(cek);
      }
      if (cek) {
        cek.setAttribute('aria-pressed', sudah ? 'true' : 'false');
        cek.setAttribute('aria-label', 'Sudah dihitung: ' + nama);
        cek.title = sudah ? 'Sudah dihitung ' + HITUNG[id] + ' — klik untuk membatalkan' : 'Tandai sudah dihitung';
      }
      if (K.tgl !== undefined) {
        const c = p[K.tgl], t = c.textContent.trim();
        if (t !== c.dataset.ccpPendek) { const pd = pendek(t), lb = c.querySelector('.sjc-poli'); if (pd) { c.dataset.ccpAsli = t; c.title = t; c.textContent = pd; if (lb) c.prepend(lb, ' '); c.dataset.ccpPendek = c.textContent.trim(); } }   // label poli (Sehat/MCU) dari daftar-ringkas tetap   // jam saja: tanggal = tanggal filter
      }
      if (PERAN === 'fo' && !p[K.aksi].querySelector('a[href*="/Poli/FormGeneralConsent/"]')) {   // id General Consent = id kunjungan (dicek 9 Des)
        const g = document.createElement('a'); g.className = 'btn ccp-gc'; g.href = '/Poli/FormGeneralConsent/' + id;
        g.dataset.ccpTtd = '1';                                // kirim.js tidak menambah tombol tablet lagi: form GC terkirim otomatis saat dibuka
        g.title = 'General Consent'; g.setAttribute('aria-label', 'General Consent: ' + nama); g.innerHTML = IKON_GC;
        p[K.aksi].prepend(g);
      }
      if (!p[K.aksi].querySelector('.ccp-cetak')) {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'ccp-cetak';
        b.title = 'Cetak surat (sakit, berobat, sehat)'; b.setAttribute('aria-label', 'Cetak surat: ' + nama); b.innerHTML = IKON_CETAK;
        b.setAttribute('aria-haspopup', 'dialog'); b.setAttribute('aria-expanded', 'false');
        b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); bukaSurat(id, nama, b); });
        p[K.aksi].insertBefore(b, p[K.aksi].querySelector('.ccp-cek'));
      }
    });
    lebarKiri();
    menggambar = false;
    document.dispatchEvent(new Event('ccp-render'));   // daftar-tahap & daftar-balon Dokter menata ulang dari sini, tanpa pengamat sendiri
  }

  const CSS = '.ccp-gulir{overflow-x:auto;max-width:100%}' +
    '#datatable-poli [data-ccp-k=um]{text-align:right!important;white-space:nowrap}' +   // angka rata kanan
    /* semua ikon di kolom Aksi (milik C-CARE dan ekstensi) sama besar dan sejajar; tautan C-CARE tidak berkelas .btn (btn-warning btn-sm), jadi ikut lewat `a` */
    '#datatable-poli td.ccp-ka a,#datatable-poli td.ccp-ka .btn,#datatable-poli td.ccp-ka>button{box-sizing:border-box!important;display:inline-flex!important;align-items:center;justify-content:center;width:24px!important;height:24px!important;min-width:0!important;padding:0!important;margin:0 0 0 4px!important;vertical-align:middle;border-radius:6px!important;font-size:11px!important;line-height:1!important}' +
    /* baris rapat: lebih banyak pasien terlihat (tinggi baris ±28 px) */
    '#datatable-poli tbody td,#datatable-poli_wrapper tbody td{padding-top:2px!important;padding-bottom:2px!important;line-height:20px!important;vertical-align:middle!important}#datatable-poli thead th{padding-top:6px!important;padding-bottom:6px!important}' +
    '#datatable-poli tbody td.ccp-ka{font-size:0}#datatable-poli td.ccp-ka form{display:inline-flex;margin:0;vertical-align:middle}' +   // font-size 0: spasi antar-tombol tidak ikut melebarkan jarak
    '#datatable-poli td.ccp-ka svg,#datatable-poli td.ccp-ka .btn i{width:14px;height:14px;font-size:11px}' +
    '#datatable-poli .ccp-k1,#datatable-poli .ccp-k2,#datatable-poli .ccp-ka,#datatable-poli_wrapper .ccp-k1,#datatable-poli_wrapper .ccp-k2,#datatable-poli_wrapper .ccp-ka{position:sticky;z-index:2;background:#fff}' +
    /* warna baris lewat --baris-bg (tahap dari daftar-ringkas, tanda di sini) agar kolom lekat ikut warna dan hover menyala 1 baris penuh */
    ':where(#datatable-poli tbody tr){--baris-bg:#FFFFFF}#datatable-poli tbody tr>td{background-color:var(--baris-bg)!important;transition:background-color 180ms cubic-bezier(.32,.72,0,1)}' +
    'thead .ccp-k1,thead .ccp-k2,thead .ccp-ka{z-index:3}' +
    /* tahap (Perawat diatur di sini, Dokter oleh daftar-ringkas): warna lembut + garis kiri */
    '#datatable-poli tbody tr[data-sjc-tahap=dokter]{--baris-bg:#EBF2FC;--baris-aksen:#2F5597}#datatable-poli tbody tr[data-sjc-tahap=perawat]{--baris-bg:#FFF4E5;--baris-aksen:#D97706}#datatable-poli tbody tr[data-sjc-tahap=obat]{--baris-bg:#EAF6EC;--baris-aksen:#2E7D32}#datatable-poli tbody tr[data-sjc-tahap=batal]{--baris-bg:#F2F2F7;--baris-aksen:#94A3B8}#datatable-poli tbody tr[data-sjc-tahap=batal]>td{color:#586579}' +
    '.ccp-kd{text-align:left!important;white-space:nowrap;max-width:200px;overflow:hidden;text-overflow:ellipsis}td.ccp-kd{color:#1E3A6B}@media (max-width:640px){.ccp-kd{max-width:112px}.ccp-k2{max-width:128px}}' +
    '.ccp-k1{left:var(--ccp-sp,0px);text-align:left!important;white-space:nowrap}.ccp-k2{left:var(--ccp-w1,56px);text-align:left!important;white-space:nowrap;max-width:240px;overflow:hidden;text-overflow:ellipsis;box-shadow:inset -1px 0 0 #E2E8F0}' +
    '.ccp-ka{right:var(--ccp-sp,0px);text-align:right!important;white-space:nowrap;box-shadow:inset 1px 0 0 #E2E8F0}' +
    '.ccp-gl{white-space:nowrap}.ccp-sem{display:none!important}' +
    '#datatable-poli tbody tr.ccp-tanda{--baris-bg:#E4ECF9;--baris-aksen:#2F5597}' +
    '#datatable-poli tbody tr:hover,#datatable-poli tbody tr:focus-within{--baris-bg:#DCE8FA;--baris-aksen:#2F5597}' +
    '#datatable-poli tbody tr>td.ccp-k1{box-shadow:inset 4px 0 0 var(--baris-aksen,transparent)}' +
    '#datatable-poli tbody tr.ccp-tanda>td.ccp-k2,#datatable-poli tbody tr:hover>td.ccp-k2{font-weight:600;color:#1E3A6B}' +
    '.ccp-cek{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;margin-left:4px;vertical-align:middle;border-radius:6px;border:1.5px solid #94A3B8;background:#fff;color:#9FB3BC;cursor:pointer}' +
    '.ccp-cek:hover{border-color:#2F5597;color:#2F5597}.ccp-cek svg{width:14px;height:14px}' +
    '#datatable-poli td.ccp-ka>button.ccp-cek{margin-left:8px!important}' +   // jarak lebih lebar dari Cetak/GC: anti salah klik
    'tr.ccp-tanda .ccp-cek{background:#2F5597;border-color:#2F5597;color:#fff}' +
    '.ccp-cek:focus-visible,.ccp-cetak:focus-visible{outline:3px solid #94A3B8;outline-offset:2px}' +
    '.ccp-cetak:hover{background:#1E3A6B}.ccp-toast.tampil{opacity:1;transform:none}.ccp-toast.galat{background:#B42318}' +
    '.ccp-menu{position:fixed;z-index:2147483645;width:272px;padding:4px 0;margin:0;background:rgba(255,255,255,.92);-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);border:1px solid rgba(15,23,42,.08);border-radius:16px;box-shadow:0 12px 32px rgba(15,23,42,.14);font:14px/20px "Source Sans 3","Source Sans Pro",system-ui,sans-serif;color:#0F172A}' +
    '.ccp-menu[hidden]{display:none}.ccp-menu,.ccp-menu *{box-sizing:border-box}.ccp-menu [hidden]{display:none!important}' +
    '.ccp-menu svg{width:18px;height:18px;flex:none;fill:#2F5597}' +
    '.ccp-kepala{margin:0;padding:4px 12px;color:#586579;font-size:12px;font-weight:600;line-height:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.ccp-mi{display:flex;align-items:center;gap:8px;min-height:36px;padding-right:12px}.ccp-mi:hover,.ccp-mi:focus-within{background:#F1F5F9}' +
    '.ccp-j{flex:1;display:flex;align-items:center;gap:12px;height:36px;padding:0 0 0 12px;border:0;background:none;font:600 14px "Source Sans 3","Source Sans Pro",system-ui,sans-serif;color:#0F172A;text-align:left;cursor:pointer}' +
    '.ccp-step{display:inline-grid;grid-template-columns:28px 32px 28px;height:28px;border:1px solid #94A3B8;border-radius:10px;overflow:hidden;background:#fff}' +
    '.ccp-step button{border:0;background:none;font:700 14px/1 "Source Sans 3","Source Sans Pro",system-ui,sans-serif;color:#0F172A;cursor:pointer}.ccp-step button:hover{background:#E8F0FE}' +
    '.ccp-step output{display:grid;place-items:center;border-inline:1px solid #94A3B8;font-weight:700;font-variant-numeric:tabular-nums}' +
    '.ccp-tgl{border:0;background:none;padding:0;font:inherit;color:#2F5597;text-decoration:underline;cursor:pointer}' +
    '.ccp-mulai{flex-basis:100%;height:32px;margin-top:4px;padding:0 8px;border:1px solid #94A3B8;border-radius:10px;font:14px "Source Sans 3","Source Sans Pro",system-ui,sans-serif;color:#0F172A;background:#F1F5F9}' +
    '.ccp-galat{margin:0;padding:0 12px 8px;color:#B91C1C;font-size:12px;font-weight:600}.ccp-galat:empty{display:none}' +
    '.ccp-cadangan{margin:0;padding:0;border:0;background:none;color:#2F5597;font:inherit;text-decoration:underline;cursor:pointer}' +
    '.ccp-sub{display:flex;flex-wrap:wrap;align-items:center;gap:0 4px;padding:0 12px 8px 42px;color:#586579;font-size:12px;line-height:16px}' +
    '.ccp-ke{display:flex;align-items:center;gap:8px;min-height:40px;margin-top:4px;padding:0 12px;border-top:1px solid #EEF2F6;color:#586579;font-size:12px}' +
    '.ccp-ke svg{width:16px;height:16px;fill:#586579}.ccp-pr{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600;color:#0F172A}' +
    '.ccp-atur{border:0;background:none;padding:0;font:600 12px "Source Sans 3","Source Sans Pro",system-ui,sans-serif;color:#2F5597;text-decoration:underline;cursor:pointer}' +
    '.ccp-st{font-size:12px;font-weight:600;color:#2E7D32;white-space:nowrap}.ccp-st.mati{color:#586579}' +
    '.ccp-menu :focus-visible{outline:2px solid #2F5597;outline-offset:-2px;border-radius:6px}' +
    '#datatable-poli td.ccp-ka .ccp-gc{margin-left:0!important;background:#2F5597;color:#fff;border:0}#datatable-poli td.ccp-ka .ccp-gc:hover{background:#1E3A6B;color:#fff}' +   // 24 px seperti aksi lain; dibedakan lewat warna isi
    '.ccp-cetak{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;margin-left:4px;vertical-align:middle;border:0;border-radius:6px;background:#2F5597;color:#fff;cursor:pointer}' +
    '.ccp-toast{position:fixed;right:16px;bottom:16px;z-index:2147483646;max-width:380px;padding:10px 14px;border-radius:10px;background:#0F172A;color:#fff;font:13px/1.45 system-ui,sans-serif;box-shadow:0 10px 30px rgba(15,23,42,.25);opacity:0;transform:translateY(8px);transition:opacity .15s,transform .15s;pointer-events:none}' +
    '@media (prefers-reduced-motion:reduce){.ccp-toast{transition:none}}';

  async function mulai() {
    if (jalan) return;
    table = document.getElementById('datatable-poli');
    if (!table || !petaKolom()) return;
    jalan = true;
    st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    try {   // tanda (lokal, pangkas >7 hari); format lama "hapus|tgl" tidak dipakai lagi
      const { ccareHitung = {}, tandaPindah } = await chrome.storage.local.get(['ccareHitung', 'tandaPindah']);
      pindahLokal = !tandaPindah;   // 3.22.1: tanpa ini tanda yang dibatalkan PC lain terkirim ulang (tertulis lagi ke KV) saat halaman dimuat
      const batas = new Date(Date.now() + 7 * 36e5 - 7 * 864e5).toISOString().slice(0, 10);
      HITUNG = {}; let pangkas = false;
      Object.entries(ccareHitung).forEach(([id, v]) => { const tgl = v === true ? C.tglHariIni() : String(v); if (!tgl.startsWith('hapus|') && tgl >= batas) HITUNG[id] = tgl; else pangkas = true; });
      if (pangkas) simpanHitung();
    } catch (e) { HITUNG = {}; }
    try { INFO = (await chrome.storage.local.get('ccareCache')).ccareCache || {}; Object.keys(INFO).forEach((id) => { if (!infoSegar(id) || INFO[id].err) delete INFO[id]; }); } catch (e) { INFO = {}; }
    if (!jalan) return;
    pastikanGulir();
    addEventListener('resize', lebarKiri);
    mo = new MutationObserver(render);   // langsung (sebelum layar digambar): baris yang disegarkan tidak terlihat bergeser
    mo.observe(table, { childList: true, subtree: true, characterData: true });
    document.documentElement.dataset.ccpDaftar = '1';   // daftar-ringkas Dokter tidak menyembunyikan kolom lewat urutan kolom
    siapRender = true; render();
    if (PERAWAT) { bacaTanda(); document.addEventListener('visibilitychange', saatTerlihat); }
    ro = new ResizeObserver(lebarKiri);   // lebar No/Dokter berubah (nama dokter terisi, layar diubah) → posisi lekat Nama ikut
    table.querySelectorAll('thead th.ccp-k1').forEach((th) => ro.observe(th));
  }
  function berhenti() {
    if (!jalan) return;
    jalan = false; siapRender = false;
    if (mo) { mo.disconnect(); mo = null; }
    if (ro) { ro.disconnect(); ro = null; }
    clearTimeout(tTanda); document.removeEventListener('visibilitychange', saatTerlihat);
    removeEventListener('resize', lebarKiri);
    queue.length = 0; pending.clear();
    if (st) { st.remove(); st = null; }
    delete document.documentElement.dataset.ccpDaftar;
    [dlg, toast].forEach((x) => x && x.remove()); dlg = toast = null;
    if (table) {
      tabelSemua().forEach((t) => t.querySelectorAll('[data-ccp-k="dok"], [data-ccp-k="jk"], [data-ccp-k="jp"], [data-ccp-k="um"], [data-ccp-k="icd"]').forEach((x) => x.remove()));
      table.querySelectorAll('.ccp-cek, .ccp-cetak').forEach((x) => x.remove());
      tabelSemua().forEach((t) => t.querySelectorAll('[data-ccp-asli]').forEach((c) => { c.textContent = c.dataset.ccpAsli; c.removeAttribute('title'); delete c.dataset.ccpAsli; delete c.dataset.ccpPendek; }));
      table.querySelectorAll('tbody td').forEach((c) => c.removeAttribute('title'));
      tabelSemua().forEach((t) => t.querySelectorAll('tr').forEach((tr) => {
        [...tr.children].filter((c) => c.dataset.ccpK !== undefined).sort((a, b) => a.dataset.ccpK - b.dataset.ccpK).forEach((c) => tr.appendChild(c));
        tr.classList.remove('ccp-tanda'); if (!DOKTER) delete tr.dataset.sjcTahap;
        [...tr.children].forEach((c) => c.classList.remove('ccp-k1', 'ccp-k2', 'ccp-ka', 'ccp-sem', 'ccp-gl'));
      }));
      if (dibungkus) { dibungkus.replaceWith(table); dibungkus = null; }
    }
  }
  const SAKELAR = { dokter: 'isiCepat', farmasi: 'fSetelan', fo: 'foAktif', atlm: 'atlmAktif', gizi: 'giziAktif' }[PERAN] || 'perawatAktif';
  const KUNCI = [SAKELAR, 'fiturDaftarPoli'];
  const nyala = (v) => (DOKTER ? !(v || {}).mati : PERAN === 'farmasi' ? (v || {}).aktif !== false : PERAWAT ? v : v !== false);   // FO, ATLM, Nutrisionis: kunci boolean; Bidan sementara = Perawat (v3.28.0), bawaan nyala
  const terap = (s) => (nyala(s[SAKELAR]) && s.fiturDaftarPoli ? mulai() : berhenti());
  terap(await C.setelan(KUNCI));
  C.pantau(KUNCI, () => C.setelan(KUNCI).then(terap));   // pantau() bawaan membaca kunci BAWAAN saja
})();
