/* CCare Klinik · Operan SBAR (dari ekstensi "C-Care Poli: Notif + SBAR" v3.1.1, kini bagian CCare Klinik).
 * Tombol SBAR di tepi kanan halaman C-CARE (Perawat & Dokter). Data dibaca dari halaman (label → nilai) dan dari
 * tabel daftar pasien (v3.14.2: bila id kunjungan diketahui, isian diambil tepat dari Detail Rekam Medis lewat sbar/detail.js), disusun per bagian S-B-A-R untuk dicek/diedit, lalu dikirim ke Apps Script lewat sbar/latar.js.
 * Kunci data yang dikirim (nama_px, no_rm, dx, …) sama dengan versi lama: Code.gs tidak perlu diubah. */

(() => {
  if (window.__sbarExtLoaded) return;
  window.__sbarExtLoaded = true;

  /* ---------------- Definisi field per bagian SBAR ---------------- */

  // [id, label, lebar dari 6 kolom, 'area' = kotak banyak baris]. Kolom DPJP, KU, GCS, Kesadaran sengaja tidak ada (v3.x).
  const BAGIAN = [
    { k: 'S', judul: 'Situation', ket: 'Siapa pasiennya dan apa masalahnya sekarang', f: [
      ['nama_px', 'Nama PX', 6], ['no_rm', 'No RM', 3], ['jenis_kelamin', 'Jenis kelamin', 3],
      ['umur', 'Umur', 6], ['tgl_lahir', 'Tanggal lahir', 6],
      ['keluhan', 'Keluhan saat ini', 6, 'area'], ['dx', 'Diagnosis (satu per baris)', 6, 'area']] },
    { k: 'B', judul: 'Background', ket: 'Riwayat yang memengaruhi keputusan', f: [
      ['rpd', 'Riwayat penyakit dahulu', 3, 'area'], ['alergi', 'Alergi', 3, 'area'],
      ['terapi', 'Terapi diberikan', 6, 'area'], ['penunjang', 'Pemeriksaan fisik & penunjang', 6, 'area']] },
    { k: 'A', judul: 'Assessment', ket: 'Tanda vital saat ini; nilai di luar ambang ditandai', f: [
      ['td', 'TD', 1], ['nadi', 'Nadi', 1], ['suhu', 'Suhu', 1], ['rr', 'RR', 1], ['spo2', 'SpO2', 1]] },
    { k: 'R', judul: 'Recommendation', ket: 'Instruksi atau rencana yang diminta', f: [
      ['instruksi', 'Instruksi / rencana tindakan (wajib)', 6, 'area'], ['pemberi_nama', 'Pemberi instruksi', 6], ['pemberi_waktu', 'Waktu', 6]] }
  ];
  // v3.16.0 (desain "Ringkas", pilihan Arijal): identitas jadi satu kartu (isian muncul lewat Ubah), tanda vital lima ubin
  // sejajar, kotak teks setinggi isinya, tiap bagian bisa disembunyikan. Bagian tersembunyi tetap ikut terkirim.
  const IDENTITAS = ['nama_px', 'no_rm', 'jenis_kelamin', 'umur', 'tgl_lahir'];
  const SATUAN = { td: 'mmHg', nadi: 'x/mnt', suhu: '°C', rr: 'x/mnt', spo2: '%' };
  const PASANGAN = { rpd: 'alergi', alergi: 'rpd' };   // kotak sebaris dibuat sama tinggi
  const FIELD_UI = BAGIAN.flatMap(b => b.f.map(([id, label, lebar, jenis]) => ({ id, label, lebar, area: jenis === 'area', bagian: b.k })));

  // Nama label / judul kolom di C-Care yang dianggap sama dengan field (urut prioritas, sudah dinormalisasi).
  // Sesuaikan di sini jika nama label di C-Care berbeda.
  const ALIAS = {
    nama_px: ['nama pasien', 'nama px', 'nama pengunjung', 'nama', 'pasien'],
    no_rm: ['no rm', 'nomor rm', 'no rekam medis', 'nomor rekam medis', 'no medrec', 'medrec', 'rm'],
    umur: ['umur', 'usia'],
    tgl_lahir: ['tanggal lahir', 'tgl lahir'],
    jenis_kelamin: ['jenis kelamin', 'jk'],
    dx: ['diagnosa', 'diagnosis', 'dx', 'diagnosa utama', 'icd 10'],
    keluhan: ['keluhan utama', 'keluhan', 'data subyektif', 'data subjektif', 'anamnesa', 'anamnesis'],
    rpd: ['riwayat penyakit dahulu', 'rpd', 'riwayat penyakit'],
    alergi: ['riwayat alergi', 'alergi'],
    penunjang: ['pemeriksaan penunjang', 'hasil pemeriksaan penunjang', 'penunjang', 'hasil lab'],
    terapi: ['terapi', 'pengobatan', 'resep', 'obat'],
    td: ['tekanan darah', 'td', 'tensi'],
    nadi: ['nadi', 'pulse', 'heart rate', 'hr'],
    suhu: ['suhu', 'temperatur', 'temp'],
    rr: ['respirasi', 'respiratory rate', 'frekuensi napas', 'frekuensi nafas', 'pernapasan', 'rr'],
    spo2: ['spo2', 'sp o2', 'saturasi oksigen', 'saturasi'],
    pemberi_nama: ['dokter pemeriksa', 'nama dokter']
  };

  /* ---------------- Util pembacaan ---------------- */

  function norm(s) {
    return (s || '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
  }

  function rapikan(s) {
    return (s || '').replace(/\s+/g, ' ').trim();
  }

  function nilaiElemen(el) {
    if (!el) return '';
    const tag = el.tagName;
    if (tag === 'INPUT') {
      if (el.type === 'checkbox' || el.type === 'radio') return el.checked ? rapikan(el.value) : '';
      return rapikan(el.value);
    }
    if (tag === 'TEXTAREA') return rapikan(el.value);
    if (tag === 'SELECT') {
      const opt = el.selectedOptions && el.selectedOptions[0];
      const t = opt ? rapikan(opt.text) : '';
      return /^(pilih|-+|select)/i.test(t) ? '' : t;
    }
    const inp = el.querySelector && el.querySelector('input:not([type=hidden]), textarea, select');
    if (inp) return nilaiElemen(inp);
    return rapikan(el.textContent).slice(0, 500);
  }

  function cocokkanOpsi(teks, opsi) {
    const t = norm(teks);
    if (!t) return '';
    const singkatan = { cm: 'compos mentis' };
    const target = singkatan[t] || t;
    return opsi.find(o => norm(o) === target) || opsi.find(o => target.includes(norm(o)) || norm(o).includes(target)) || '';
  }

  function cari(pasangan, daftarAlias) {
    for (const a of daftarAlias) {
      const p = pasangan.find(x => x.key === a);
      if (p) return p.value;
    }
    for (const a of daftarAlias) {
      if (a.length < 5) continue;
      const p = pasangan.find(x => x.key.includes(a) && x.key.length <= a.length + 25);
      if (p) return p.value;
    }
    return '';
  }

  function waktuSekarang() {
    const n = new Date();
    const p = x => String(x).padStart(2, '0');
    return p(n.getDate()) + '/' + p(n.getMonth() + 1) + '/' + n.getFullYear() + ' ' + p(n.getHours()) + ':' + p(n.getMinutes()) + ' WIB';
  }

  /* ---------------- Dokumen: halaman + iframe satu domain ---------------- */

  let dokLuar = null;   // halaman Detail pasien hasil fetch (ambilDetail); bila ada, hanya dokumen itu yang dibaca
  function semuaDokumen() {
    if (dokLuar) return [dokLuar];
    const docs = [];
    const kumpulkan = (doc, kedalaman) => {
      docs.push(doc);
      if (kedalaman >= 4) return;
      doc.querySelectorAll('iframe').forEach(f => {
        try {
          if (f.contentDocument) kumpulkan(f.contentDocument, kedalaman + 1);
        } catch (e) { /* iframe lintas domain: tidak bisa dibaca */ }
      });
    };
    kumpulkan(document, 0);
    return docs;
  }

  function nilaiLangsung(selector) {
    for (const doc of semuaDokumen()) {
      const el = doc.querySelector(selector);
      if (el) {
        const v = nilaiElemen(el);
        if (v) return v;
      }
    }
    return '';
  }

  function htmlKeBaris(html) {
    // <br> asli maupun <br /> yang tertulis sebagai teks (&lt;br /&gt;) menjadi baris baru
    const bersih = html
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/&lt;br\s*\/?&gt;/gi, '\n');
    const teks = new DOMParser().parseFromString(bersih, 'text/html').body.textContent || '';
    return teks
      .replace(/<br\s*\/?>/gi, '\n') // jaga-jaga: <br /> literal hasil decode ganda
      .split('\n').map(b => b.replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n');
  }

  /* ---------------- Diagnosa (bisa lebih dari satu) ---------------- */

  // Pemisah antar diagnosa: baris baru, titik koma, garis tegak. Koma sengaja TIDAK dipakai (nama diagnosa sering berkoma).
  const SEP_DX = /[\n\r;|]+/;

  // Teks -> daftar diagnosa unik (urutan tetap). Awalan nomor "1. " / "2)" dibuang.
  function pecahDx(teks) {
    const lihat = new Set();
    const hasil = [];
    String(teks || '').split(SEP_DX).forEach(b => {
      const s = rapikan(b).replace(/^\(?\d{1,2}[.)]\s+/, '').trim();
      if (!s || s === '-') return;
      const k = norm(s) || s.toLowerCase();
      if (lihat.has(k)) return;
      lihat.add(k);
      hasil.push(s);
    });
    return hasil;
  }

  // Isi sebuah elemen sebagai baris-baris terpisah (mendukung <br>, <li>, <p>, <div>)
  function teksBaris(el) {
    if (!el) return '';
    return htmlKeBaris(el.innerHTML.replace(/<\/(li|p|div|tr)>/gi, '\n'));
  }

  // Tampilan Dx satu per baris; tanda "-" (tidak ada diagnosa) dipertahankan
  function dxBaris(v) {
    const l = pecahDx(v);
    return l.length ? l.join('\n') : (rapikan(v) === '-' ? '-' : '');
  }

  /* ---------------- Riwayat Kunjungan: ambil Diagnosa & Resep dari kunjungan TERBARU ---------------- */

  const BULAN = { jan: 0, feb: 1, mar: 2, apr: 3, mei: 4, may: 4, jun: 5, jul: 6, agu: 7, agt: 7, ags: 7, aug: 7,
    sep: 8, okt: 9, oct: 9, nov: 10, des: 11, dec: 11 };

  // "11 Des 2026 09.08" / "11/12/2026 09:08" -> milidetik (0 jika tidak terbaca)
  function waktuKunjungan(teks) {
    const t = rapikan(teks).toLowerCase();
    let m = t.match(/(\d{1,2})\s+([a-z]{3,})\.?\s+(\d{4})(?:\s+(\d{1,2})[.:](\d{2}))?/);
    if (m && BULAN[m[2].slice(0, 3)] !== undefined) {
      return new Date(+m[3], BULAN[m[2].slice(0, 3)], +m[1], +(m[4] || 0), +(m[5] || 0)).getTime();
    }
    m = t.match(/(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})(?:\s+(\d{1,2})[.:](\d{2}))?/);
    if (m) return new Date(+m[3], +m[2] - 1, +m[1], +(m[4] || 0), +(m[5] || 0)).getTime();
    return 0;
  }

  // Tabel "Riwayat Kunjungan" (kolom Tanggal + Diagnosa + Resep). Kembalikan data baris dengan tanggal paling baru
  // (bukan sekadar baris pertama, jadi urutan tabel tidak masalah). Kosong -> "-". null jika tabel tidak ada.
  function ambilKunjunganTerbaru() {
    let terbaik = null;
    semuaDokumen().forEach(doc => doc.querySelectorAll('table').forEach(tbl => {
      const hdr = (tbl.tHead && tbl.tHead.rows[0]) || Array.from(tbl.rows).find(x => x.querySelector('th'));
      if (!hdr) return;
      const judul = Array.from(hdr.cells).map(c => norm(c.textContent));
      const iTgl = judul.findIndex(h => h.startsWith('tanggal'));
      const iDx = judul.findIndex(h => /diagnos/.test(h));
      const iResep = judul.findIndex(h => h === 'resep');
      if (iTgl < 0 || iDx < 0) return;
      Array.from(tbl.rows).forEach((tr, urutan) => {
        if (tr === hdr || tr.querySelector('th') || tr.cells.length <= Math.max(iTgl, iDx)) return;
        const ts = waktuKunjungan(tr.cells[iTgl].textContent);
        if (!ts && !rapikan(tr.cells[iTgl].textContent)) return;
        // tanggal lebih baru menang; jika sama / tak terbaca, baris yang lebih atas (urutan kecil) menang
        if (!terbaik || ts > terbaik.ts) {
          terbaik = {
            ts,
            dx: pecahDx(teksBaris(tr.cells[iDx])).join('\n'),
            terapi: iResep >= 0 && tr.cells[iResep] ? teksBaris(tr.cells[iResep]) : ''
          };
        }
      });
    }));
    if (!terbaik) return null;
    return { dx: terbaik.dx || '-', terapi: terbaik.terapi || '-' };
  }

  const POLA_KUNCI_DX = /^(diagnosa|diagnosis|dx)( (utama|primer|sekunder|tambahan|kerja|banding|akhir|masuk|keluar|\d{1,2}))?$/;

  // Kumpulkan SEMUA diagnosa di halaman: field/select multiple, chip pilihan (select2 dsb.), tabel diagnosa, label-nilai
  function ambilSemuaDiagnosa() {
    const potongan = [];
    const tambah = t => { if (t) potongan.push(t); };

    semuaDokumen().forEach(doc => {
      // 1) Field yang id/name-nya diawali "Diagnosa"; <select multiple> mengambil semua pilihan
      doc.querySelectorAll('[id^="Diagnosa" i], [name^="Diagnosa" i]').forEach(el => {
        if (el.type === 'hidden') return;
        if (el.tagName === 'SELECT') {
          Array.from(el.selectedOptions || []).forEach(o => {
            const t = rapikan(o.text);
            if (t && !/^(pilih|-+|select)/i.test(t)) tambah(t);
          });
        } else if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {
          tambah(el.value);
        } else if (rapikan(el.textContent).length <= 300) { // wadah besar (bukan nilai diagnosa) dilewati
          tambah(teksBaris(el));
        }
      });

      // 2) Chip pilihan (select2 / chosen / tagsinput) di wadah yang sama dengan label "Diagnosa"
      doc.querySelectorAll('label').forEach(l => {
        if (!/^diagnos/.test(norm(l.textContent))) return;
        const wadah = l.closest('.form-group, .row, tr') || l.parentElement;
        if (!wadah) return;
        wadah.querySelectorAll('.select2-selection__choice, .chosen-choices li.search-choice span, .bootstrap-tagsinput .tag').forEach(c => {
          const klon = c.cloneNode(true);
          klon.querySelectorAll('.select2-selection__choice__remove, a, button, [data-role="remove"]').forEach(x => x.remove());
          tambah(rapikan(klon.textContent).replace(/^×\s*/, ''));
        });
      });

      // 3) Tabel diagnosa (judul kolom memuat "diagnosa"/"icd"), selain tabel daftar pasien
      doc.querySelectorAll('table').forEach(tbl => {
        const hdr = (tbl.tHead && tbl.tHead.rows[0]) || Array.from(tbl.rows).find(x => x.querySelector('th'));
        if (!hdr) return;
        const judul = Array.from(hdr.cells).map(c => norm(c.textContent));
        if (judul.some(h => ['nama pasien', 'nama px', 'nama', 'no rm', 'nomor rm'].includes(h))) return;
        let idx = judul.findIndex(h => /diagnos/.test(h) && !/kode|icd|status|tanggal|tgl/.test(h));
        if (idx < 0) idx = judul.findIndex(h => /icd/.test(h));
        if (idx < 0) return;
        Array.from(tbl.rows).slice(0, 25).forEach(tr => {
          if (tr === hdr || tr.querySelector('th') || !tr.cells[idx]) return;
          tambah(teksBaris(tr.cells[idx]));
        });
      });
    });

    // 4) Pasangan label-nilai ("Diagnosa", "Diagnosa Utama", "Diagnosa Sekunder", "Diagnosa 2", ...)
    //    Jika cara 1-3 sudah menemukan diagnosa, hanya label bersufiks yang ditambahkan (hindari dobel).
    const sudahAda = pecahDx(potongan.join('\n')).length > 0;
    kumpulkanPasangan().forEach(p => {
      if (POLA_KUNCI_DX.test(p.key) && (!sudahAda || / \S/.test(p.key))) tambah(p.value);
    });

    return pecahDx(potongan.join('\n'));
  }

  // Pola baris obat: "Relaxon (6 Tablet) x 2", "Mefinal 500 mg (6 Tablet) x 2", "... (5 kapsul) x 2"
  const POLA_OBAT = /\(\s*\d+\s*(tablet|tab|kapsul|kaps|caps?|botol|sachet|ampul|tube|strip|pcs|buah|ml)[^)]*\)|\bx\s*\d+/i;

  // Terapi/resep: sel <td> yang isinya daftar obat. Sel sesudah label "Resep" dipakai hanya jika isinya memang obat.
  function ambilTerapi() {
    for (const doc of semuaDokumen()) {
      const semuaTd = Array.from(doc.querySelectorAll('td')).filter(td => !td.querySelector('td, table'));
      const label = semuaTd.find(td => td.textContent.trim().toLowerCase() === 'resep');
      let target = label && label.nextElementSibling;
      if (!(target && POLA_OBAT.test(target.textContent))) {
        target = semuaTd.find(td => POLA_OBAT.test(td.textContent) && td.textContent.length < 800);
      }
      if (target) {
        const h = htmlKeBaris(target.innerHTML);
        if (h) return h;
      }
    }
    return '';
  }

  // Nama dokter harus pendek dan memuat "dr"/"drg"; teks panjang (mis. anamnesa dokter) ditolak
  function namaDokterValid(v) {
    return !!v && v.length <= 60 && /\b(dr|drg)\b\.?/i.test(v);
  }

  // Cadangan: sel tabel berisi nama dokter, mis. "dr. M. Arijal -" (kolom PIC Pemeriksaan Dokter)
  function ambilNamaDokter() {
    for (const doc of semuaDokumen()) {
      for (const td of doc.querySelectorAll('td')) {
        if (td.querySelector('td, table')) continue;
        const t = rapikan(td.textContent).replace(/\s*-\s*$/, '');
        if (t.length <= 60 && /^(dr|drg)\.?\s+\S/i.test(t) && !/\d{3,}/.test(t)) return t;
      }
    }
    return '';
  }

  const KOLOM_KLINIS = [['dx', 'Dx'], ['alergi', 'Alergi'], ['keluhan', 'Keluhan'], ['rpd', 'RPD'], ['terapi', 'Terapi'],
    ['td', 'TD'], ['nadi', 'Nadi'], ['suhu', 'Suhu'], ['rr', 'RR'], ['spo2', 'SpO2']];

  function ringkasan(d) {
    const kosong = KOLOM_KLINIS.filter(k => !d[k[0]]).map(k => k[1]);
    return 'Terbaca ' + Object.keys(d).filter(k => d[k]).length + ' kolom.' +
      (kosong.length ? ' Belum terbaca: ' + kosong.join(', ') + '.' : '') + ' Periksa sebelum mengirim.';
  }

  // Identitas dari halaman rekam medis: nilai ada di <div class="col-md-8">, label di kolom sebelumnya
  function ambilIdentitasCol() {
    const hasil = {};
    const LABEL = {
      nama_px: ['nama pasien', 'nama px', 'nama'],
      no_rm: ['nomor rm', 'no rm', 'no rekam medis', 'nomor rekam medis'],
      umur: ['umur', 'usia'],
      tgl_lahir: ['tanggal lahir', 'tgl lahir'],
      jenis_kelamin: ['jenis kelamin']
    };
    const bulan = /\b(januari|februari|maret|april|mei|juni|juli|agustus|september|oktober|november|desember)\b/i;
    semuaDokumen().forEach(doc => {
      doc.querySelectorAll('div.col-md-8').forEach(el => {
        if (el.children.length) return;
        const teks = rapikan(el.textContent);
        if (!teks) return;
        const baris = el.parentElement;
        const awal = baris && baris.firstElementChild;
        const labelTeks = awal && awal !== el ? norm(awal.textContent) : '';
        Object.keys(LABEL).forEach(id => {
          if (!hasil[id] && labelTeks && LABEL[id].includes(labelTeks)) hasil[id] = teks;
        });
        // Cadangan berdasarkan pola isi (nama hanya dibaca lewat label agar tidak salah ambil)
        if (!hasil.no_rm && /^\d{6,15}$/.test(teks)) hasil.no_rm = teks;
        else if (!hasil.umur && /\d+\s*tahun/i.test(teks)) hasil.umur = teks;
        else if (!hasil.tgl_lahir && bulan.test(teks) && /\d{1,2}\s+\S+\s+\d{4}/.test(teks)) hasil.tgl_lahir = teks;
        else if (!hasil.jenis_kelamin && /^(perempuan|laki[ -]?laki)$/i.test(teks)) hasil.jenis_kelamin = teks;
      });
    });
    return hasil;
  }

  /* ---------------- Tabel daftar pasien ---------------- */

  // Baris judul kolom sebuah tabel (jika tabel berupa daftar dengan >= 3 kolom)
  function barisJudul(tbl) {
    const r = (tbl.tHead && tbl.tHead.rows[0]) || Array.from(tbl.rows).find(x => x.querySelector('th'));
    return r && r.cells.length >= 3 ? r : null;
  }

  function cariTabelPasien() {
    const hasil = [];
    const semuaTabel = [];
    semuaDokumen().forEach(doc => doc.querySelectorAll('table').forEach(t => semuaTabel.push(t)));
    semuaTabel.forEach(tbl => {
      const hdr = barisJudul(tbl);
      if (!hdr) return;
      const judul = Array.from(hdr.cells).map(c => norm(c.textContent));

      // Petakan field → indeks kolom
      const kolom = {};
      Object.keys(ALIAS).forEach(id => {
        let idx = -1;
        for (const a of ALIAS[id]) { idx = judul.findIndex(h => h === a); if (idx >= 0) break; }
        if (idx < 0) {
          for (const a of ALIAS[id]) {
            if (a.length < 5) continue;
            idx = judul.findIndex(h => h && h.includes(a) && h.length <= a.length + 15);
            if (idx >= 0) break;
          }
        }
        if (idx >= 0) kolom[id] = idx;
      });
      if (kolom.nama_px === undefined && kolom.no_rm === undefined) return;

      Array.from(tbl.rows).forEach(tr => {
        if (tr === hdr || tr.querySelector('th') || tr.cells.length < 2) return;
        const data = {};
        Object.keys(kolom).forEach(id => {
          data[id] = id === 'dx' ? pecahDx(teksBaris(tr.cells[kolom[id]])).join('\n') : nilaiElemen(tr.cells[kolom[id]]);
        });
        if (!data.nama_px && !data.no_rm) return;

        const dipilih = /selected|active|highlight|checked/i.test(tr.className) ||
          tr.getAttribute('aria-selected') === 'true' || !!tr.querySelector('input:checked');
        const tautan = Array.from(tr.querySelectorAll('a[href]')).map(a => a.getAttribute('href') || '');
        const idm = tautan.map(h => h.match(/\/(?:RekapRekamMedis\/Detail|Ubah)\/(\d+)/i)).find(Boolean);
        hasil.push({ label: (data.nama_px || '-') + ' — ' + (data.no_rm || '-'), data, dipilih, id: idm ? idm[1] : '', tr });
      });
    });
    return hasil.slice(0, 300);
  }

  /* ---------------- Pasangan label → nilai (halaman detail / form) ---------------- */

  function kumpulkanPasangan() {
    const pasangan = [];
    const tambah = (label, nilai) => {
      const key = norm(label);
      const val = rapikan(nilai);
      if (key && key.length <= 60 && val) pasangan.push({ key, value: val });
    };

    semuaDokumen().forEach(doc => {
      doc.querySelectorAll('label').forEach(l => {
        let target = l.control;
        if (!target && l.htmlFor) target = doc.getElementById(l.htmlFor);
        if (!target) target = l.nextElementSibling;
        tambah(l.textContent, nilaiElemen(target));
      });

      doc.querySelectorAll('input:not([type=hidden]), textarea, select').forEach(el => {
        const v = nilaiElemen(el);
        [el.getAttribute('aria-label'), el.placeholder, el.name, el.id].forEach(k => { if (k) tambah(k.replace(/[_\[\]]/g, ' '), v); });
      });

      // Baris tabel berpasangan (label, nilai). Baris judul dan tabel daftar dilewati
      // supaya judul kolom tidak terbaca sebagai pasangan label-nilai.
      // Judul yang hanya nama bagian ("Perawat" | nama petugas | kosong) bukan tabel daftar.
      doc.querySelectorAll('tr').forEach(tr => {
        if (tr.querySelector('th')) return;
        const tbl = tr.closest('table');
        const hdr = tbl && barisJudul(tbl);
        if (hdr && Array.from(hdr.cells).filter(c => rapikan(c.textContent)).length >= 3) return;
        const sel = Array.from(tr.children);
        // Kode ICD tampil di baris sendiri tepat di bawah "Diagnosa" (Detail Rekam Medis)
        const sebelum = tr.previousElementSibling;
        if (sel.length === 1 && sebelum && sebelum.cells[0] && norm(sebelum.cells[0].textContent) === 'diagnosa') tambah('diagnosa', sel[0].textContent);
        for (let i = 0; i + 1 < sel.length; i += 2) {
          if (rapikan(sel[i].textContent).length <= 50) tambah(sel[i].textContent, nilaiElemen(sel[i + 1]));
        }
      });

      doc.querySelectorAll('dt').forEach(dt => {
        const dd = dt.nextElementSibling;
        if (dd && dd.tagName === 'DD') tambah(dt.textContent, nilaiElemen(dd));
      });

      ((doc.body && doc.body.innerText) || '').split('\n').forEach(baris => {
        const m = baris.match(/^\s*([^:\n]{2,40}?)\s*:\s*(.+)$/);
        if (m) tambah(m[1], m[2]);
      });
    });

    return pasangan;
  }

  function bacaHalaman() {
    const pasangan = kumpulkanPasangan();
    const d = {};
    Object.keys(ALIAS).forEach(id => { d[id] = cari(pasangan, ALIAS[id]); });

    if (!d.td) {
      const sis = cari(pasangan, ['sistole', 'sistolik', 'sistol']);
      const dia = cari(pasangan, ['diastole', 'diastolik', 'diastol']);
      if (sis && dia) d.td = sis + '/' + dia;
    }
    const idc = ambilIdentitasCol();
    Object.keys(idc).forEach(k => { if (idc[k]) d[k] = idc[k]; });

    // Pembacaan langsung lewat id/name field SIMRS (lebih akurat daripada pencarian label)
    const langsung = {
      alergi: nilaiLangsung('#RiwayatAlergi, [name="RiwayatAlergi"]'),
      keluhan: nilaiLangsung('#Keluhan, [name="Keluhan"]'),
      rpd: nilaiLangsung('#RiwayatPenyakit, [name="RiwayatPenyakit"]'),
      nadi: nilaiLangsung('#Nadi, [name="Nadi"]'),
      suhu: nilaiLangsung('#Suhu, [name="Suhu"]'),
      rr: nilaiLangsung('#Respirasi, [name="Respirasi"]'),
      spo2: nilaiLangsung('#SaturasiO2, [name="SaturasiO2"]')
    };
    Object.keys(langsung).forEach(k => { if (langsung[k]) d[k] = langsung[k]; });
    const sisL = nilaiLangsung('#Sistole, [name="Sistole"]');
    const diaL = nilaiLangsung('#Diastole, [name="Diastole"]');
    if (sisL && diaL) d.td = sisL + '/' + diaL;
    const kunj = ambilKunjunganTerbaru(); // Diagnosa & Resep = kunjungan terbaru; kosong -> "-"
    if (kunj) {
      d.dx = kunj.dx;
      d.terapi = kunj.terapi;
    } else {
      const dxSemua = ambilSemuaDiagnosa();
      d.dx = dxSemua.length ? dxSemua.join('\n') : pecahDx(d.dx).join('\n');
      d.terapi = ambilTerapi();
    } // hanya dari sel daftar obat; pencarian label umum sering salah (mis. "Lokasi")

    if (!namaDokterValid(d.pemberi_nama)) d.pemberi_nama = ambilNamaDokter();
    d.pemberi_waktu = waktuSekarang();
    // R otomatis: Tata Laksana dokter, atau rencana/tindakan keperawatan; tetap bisa diedit sebelum kirim
    const teksAsli = sel => { for (const doc of semuaDokumen()) { const el = doc.querySelector(sel); const v = el && (el.value || '').trim(); if (v) return v; } return ''; };
    d.instruksi = teksAsli('#TataLaksana, [name="TataLaksana"]') ||
      [teksAsli('#RencanaKeperawatan, [name="RencanaKeperawatan"]'), teksAsli('#TindakanKeperawatan, [name="TindakanKeperawatan"]')].filter(Boolean).join('\n') ||
      cari(kumpulkanPasangan(), ['tata laksana', 'tatalaksana', 'planning', 'rencana tindakan', 'instruksi dokter']) ||
      [cari(kumpulkanPasangan(), ['rencana keperawatan']), cari(kumpulkanPasangan(), ['tindakan keperawatan'])].filter(Boolean).join('\n');
    if (!d.terapi || d.terapi === '-') d.terapi = cari(kumpulkanPasangan(), ['pengobatan']) || d.terapi;
    if (!d.keluhan) d.keluhan = teksAsli('#AmnesaDokter, [name="AmnesaDokter"]');
    return d;
  }

  /* ---------------- UI (Shadow DOM agar CSS C-Care tidak bentrok) ---------------- */
  /* Penempatan: tab "SBAR" biru di tepi kanan tengah (pilihan Arijal), laci dari kanan. Supaya tab tidak menimpa
     kolom Aksi tabel (masalah v3.9.0), halaman diberi ruang kanan 40 px (tab 32 px, melebar 36 px saat disorot). */

  const host = document.createElement('div');
  host.id = 'sbar-ext-host';
  host.style.cssText = 'all:initial;position:fixed;top:0;right:0;z-index:2147483645;';
  const root = host.attachShadow({ mode: 'open' });

  root.innerHTML = `
    <style>
      * { box-sizing:border-box; font-family:Inter, system-ui, 'Segoe UI', Arial, sans-serif; }
      :host { --aksen:#2F5597; --aksen-tua:#1E3A6B; --aksen-muda:#E8F0FE; --garis:#E2E8F0; --teks:#0F172A; --teks-2:#586579; --isian:#F1F5F9; --merah:#B91C1C; --hijau:#2E7D32; }
      button { font-size:inherit; cursor:pointer; }
      :focus-visible { outline:2px solid var(--aksen); outline-offset:2px; }
      .tab { position:fixed; right:0; top:50%; transform:translateY(-50%); writing-mode:vertical-rl; display:grid; place-items:center;
             width:32px; min-height:88px; padding:12px 0; border:0; border-radius:8px 0 0 8px; background:var(--aksen); color:#fff;
             font-size:13px; font-weight:700; letter-spacing:.08em; box-shadow:0 4px 12px rgba(15,23,42,.18);
             transition:width 220ms cubic-bezier(.32,.72,0,1), background-color 160ms; }
      .tab:hover { width:36px; background:var(--aksen-tua); }
      .tab:active { transform:translateY(-50%) scale(.96); }
      .tab[aria-expanded=true] { visibility:hidden; }
      .panel { position:fixed; top:0; right:0; bottom:0; width:min(400px,100vw); display:flex; flex-direction:column; background:#fff;
               color:var(--teks); font-size:13px; line-height:20px; border-left:1px solid var(--garis); box-shadow:-8px 0 28px rgba(15,23,42,.18);
               transform:translateX(100%); visibility:hidden; transition:transform 220ms cubic-bezier(.32,.72,0,1), visibility 0s 220ms; }
      .panel.show { transform:none; visibility:visible; transition:transform 220ms cubic-bezier(.32,.72,0,1); }
      .head { display:flex; justify-content:space-between; align-items:center; gap:12px; min-height:52px; padding:8px 8px 8px 16px; background:var(--aksen); color:#fff; }
      .head b { font-size:15px; margin-right:auto; }
      .lompat { display:flex; gap:4px; }
      .head .lompat button { display:grid; place-items:center; width:28px; height:28px; border:1px solid rgba(255,255,255,.4); border-radius:8px; background:transparent;
               color:#fff; font-size:13px; font-weight:700; transition:background-color 160ms, color 160ms; }
      .head .lompat button:hover { background:rgba(255,255,255,.16); }
      .head .lompat button.lengkap { background:#fff; border-color:#fff; color:var(--aksen); }
      .head button { display:grid; place-items:center; width:36px; height:36px; border:0; border-radius:8px; background:transparent; color:#fff; font-size:20px; }
      .head button:hover { background:rgba(255,255,255,.16); }
      .isi { flex:1; overflow:auto; padding:12px 16px 16px; display:grid; gap:12px; align-content:start; }
      .pilih label, .f label { display:block; font-size:12px; line-height:16px; font-weight:600; color:var(--teks-2); margin-bottom:4px; }
      input, textarea, select { width:100%; min-height:40px; padding:8px; border:1px solid var(--garis); border-radius:8px; background:var(--isian);
               color:var(--teks); font:inherit; resize:vertical; }
      input:focus, textarea:focus, select:focus { outline:2px solid var(--aksen); outline-offset:-1px; background:#fff; }
      .sugest { display:none; }
      .sugest.show { display:grid; gap:4px; }
      .sugest .jdl { font-size:12px; font-weight:600; color:#92400E; }
      .sugest button { text-align:left; padding:8px; border:1px solid #FCD34D; background:#FEF3C7; border-radius:8px; color:var(--teks); }
      .sugest button:hover { background:#FDE68A; }
      .bag { border:1px solid var(--garis); border-radius:12px; overflow:hidden; }
      .bag-k { display:grid; grid-template-columns:28px minmax(0,1fr) 32px; align-items:center; gap:4px 12px; padding:8px 12px; background:#EEF3FA; }
      .bag-k i { grid-row:span 2; display:grid; place-items:center; width:28px; height:28px; border-radius:8px; background:var(--aksen); color:#fff; font-style:normal; font-weight:700; }
      .bag-k b { font-size:13px; line-height:16px; color:var(--aksen-tua); }
      .bag-k span { font-size:12px; line-height:16px; color:var(--teks-2); }
      .lipat { grid-column:3; grid-row:1 / span 2; display:grid; place-items:center; width:32px; height:32px; padding:0; border:1px solid #CBD5E1;
               border-radius:8px; background:#fff; color:var(--aksen); }
      .lipat svg { transition:transform 160ms; }
      .lipat[aria-expanded=false] svg { transform:rotate(-90deg); }
      .bag.tutup .bag-isi { display:none; }
      .bag-isi { display:grid; grid-template-columns:repeat(6,minmax(0,1fr)); gap:12px 8px; padding:12px; }
      .bag-isi.lima { grid-template-columns:repeat(5,minmax(0,1fr)); gap:8px; }
      .f textarea { resize:none; overflow:hidden; line-height:22px; }
      .kartu-id { grid-column:1/-1; display:grid; grid-template-columns:minmax(0,1fr) 64px; gap:0 8px; align-items:center; padding:8px 12px;
               border:1px solid var(--garis); border-radius:8px; background:#F8FAFC; }
      .kartu-id b { font-size:14px; line-height:20px; overflow-wrap:anywhere; }
      .kartu-id span { grid-column:1; font-size:12px; line-height:16px; color:var(--teks-2); overflow-wrap:anywhere; }
      .kartu-id button { grid-column:2; grid-row:1 / span 2; min-height:32px; border:1px solid var(--garis); border-radius:16px; background:#fff;
               color:var(--aksen); font-size:12px; font-weight:600; }
      .bag:not(.ubah-id) .idf { display:none; }
      .ubin { display:grid; justify-items:center; padding:8px 4px; border:1px solid var(--garis); border-radius:8px; background:var(--isian); }
      .ubin label { margin:0; }
      .ubin input { min-height:20px; padding:0; border:0; border-radius:4px; background:transparent; text-align:center; font-size:14px; line-height:20px;
               font-weight:700; font-variant-numeric:tabular-nums; }
      .ubin small { font-size:11px; line-height:16px; color:var(--teks-2); }
      .ubin.luar { border-color:var(--merah); background:#FEF2F2; }
      .f.ubin.luar input { border:0; background:transparent; color:var(--merah); }
      .f { min-width:0; }
      .w1 { grid-column:span 1; } .w2 { grid-column:span 2; } .w3 { grid-column:span 3; } .w6 { grid-column:1/-1; }
      .f textarea.manual { border-color:var(--aksen); background:var(--aksen-muda); }
      .f.luar input { border-color:var(--merah); background:#FEF2F2; }
      .awas { grid-column:1/-1; display:none; padding:8px; border-radius:8px; background:#FEF2F2; color:var(--merah); font-size:12px; line-height:16px; font-weight:600; }
      .awas.show { display:block; }
      .foot { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1fr); gap:8px; padding:12px 16px; border-top:1px solid var(--garis); background:#F8FAFC; }
      .msg { grid-column:1/-1; min-height:16px; font-size:12px; line-height:16px; color:var(--teks-2); }
      .msg.ok { color:var(--hijau); } .msg.err { color:var(--merah); }
      .btn { min-height:40px; padding:0 12px; border-radius:20px; font-weight:600; transition:transform 160ms cubic-bezier(.32,.72,0,1), background-color 160ms; }
      .btn:active { transform:scale(.96); }
      .btn:disabled { opacity:.6; cursor:wait; }
      .kirim { border:1px solid var(--aksen); background:var(--aksen); color:#fff; }
      .kirim:hover { background:var(--aksen-tua); }
      .ulang { border:1px solid var(--garis); background:#fff; color:var(--aksen); }
      .ulang:hover { border-color:var(--aksen); }
      @media (prefers-reduced-motion:reduce) { * { transition:none !important; } }
    </style>
    <button class="tab" id="fab" type="button" aria-expanded="false" aria-controls="panel" title="Operan SBAR">SBAR</button>
    <div class="panel" id="panel" role="dialog" aria-label="Operan SBAR">
      <div class="head"><b>Operan SBAR</b><nav class="lompat" id="lompat" aria-label="Lompat ke bagian"></nav><button id="tutup" type="button" title="Tutup (Esc)" aria-label="Tutup">×</button></div>
      <div class="isi">
        <div class="pilih" id="pilihWrap" style="display:none">
          <label for="pilihRow">Pilih pasien dari tabel C-CARE</label>
          <select id="pilihRow"></select>
        </div>
        <div class="sugest" id="sugest"></div>
        <div id="body" style="display:grid;gap:12px"></div>
      </div>
      <div class="foot">
        <div class="msg" id="msg" role="status" aria-live="polite"></div>
        <button class="btn ulang" id="ulang" type="button">Ambil ulang</button>
        <button class="btn kirim" id="kirim" type="button">Kirim SBAR</button>
      </div>
    </div>
  `;
  document.documentElement.appendChild(host);
  if (document.body && parseFloat(getComputedStyle(document.body).paddingRight) < 40) document.body.style.paddingRight = '40px';

  const $ = id => root.getElementById(id);
  let barisTabel = [];

  function bangunForm() {
    const body = $('body');
    body.textContent = '';
    BAGIAN.forEach(b => {
      const bag = document.createElement('section');
      bag.className = 'bag';
      bag.id = 'bag_' + b.k;
      const lo = document.createElement('button');
      lo.type = 'button';
      lo.id = 'lo_' + b.k;
      lo.textContent = b.k;
      lo.title = b.judul + ' (belum lengkap)';
      lo.addEventListener('click', () => bag.scrollIntoView({ behavior: 'smooth', block: 'start' }));
      $('lompat').appendChild(lo);
      bag.innerHTML = '<div class="bag-k"><i aria-hidden="true"></i><b></b><span></span><button class="lipat" type="button" aria-expanded="true">' +
        '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div><div class="bag-isi"></div>';
      const lipat = bag.querySelector('.lipat');
      lipat.setAttribute('aria-label', 'Sembunyikan ' + b.judul);
      lipat.addEventListener('click', () => {
        const tutup = bag.classList.toggle('tutup');
        lipat.setAttribute('aria-expanded', String(!tutup));
        lipat.setAttribute('aria-label', (tutup ? 'Tampilkan ' : 'Sembunyikan ') + b.judul);
        if (!tutup) tinggiKotak();
      });
      bag.querySelector('i').textContent = b.k;
      bag.querySelector('b').textContent = b.k + ' · ' + b.judul;
      bag.querySelector('span').textContent = b.ket;
      const isi = bag.querySelector('.bag-isi');
      if (b.k === 'A') isi.classList.add('lima');
      if (b.k === 'S') {
        const kartu = document.createElement('div');
        kartu.className = 'kartu-id';
        kartu.innerHTML = '<b id="idNama"></b><span id="idRinci"></span><button type="button" id="idUbah" aria-expanded="false">Ubah</button>';
        isi.appendChild(kartu);
        kartu.querySelector('button').addEventListener('click', () => bukaIdentitas(!bag.classList.contains('ubah-id')));
      }
      FIELD_UI.filter(f => f.bagian === b.k).forEach(f => {
        const wrap = document.createElement('div');
        wrap.className = 'f w' + f.lebar + (IDENTITAS.includes(f.id) ? ' idf' : '') + (SATUAN[f.id] ? ' ubin' : '');
        wrap.id = 'w_' + f.id;
        const lab = document.createElement('label');
        lab.textContent = f.label;
        lab.htmlFor = 'f_' + f.id;
        let input;
        if (f.area) {
          input = document.createElement('textarea');
          input.rows = 1;   // tinggi mengikuti isi (tinggiKotak)
          if (f.id === 'instruksi') input.className = 'manual';
        } else {
          input = document.createElement('input');
          input.type = 'text';
        }
        input.id = 'f_' + f.id;
        wrap.append(lab, input);
        if (SATUAN[f.id]) { const s = document.createElement('small'); s.textContent = SATUAN[f.id]; wrap.appendChild(s); }
        isi.appendChild(wrap);
      });
      if (b.k === 'A') {
        const aw = document.createElement('div');
        aw.className = 'awas';
        aw.id = 'awas';
        isi.appendChild(aw);
      }
      body.appendChild(bag);
    });
  }

  // Assessment: tandai tanda vital di luar ambang (sbar/ttv.js), dengan teks, bukan hanya warna.
  // Ambang = Pengaturan Perawat → C-CARE → Penanda TTV di luar ambang (bawaan bila belum diatur).
  let ambangTtv = {};
  chrome.storage.local.get('ttvAmbang').then(v => { ambangTtv = v.ttvAmbang || {}; }).catch(() => {});
  // Identitas: kartu ringkas; isian Nama, RM, dst. tampil lewat tombol Ubah, atau otomatis bila Nama/RM belum terbaca
  function bukaIdentitas(buka) {
    $('bag_S').classList.toggle('ubah-id', buka);
    $('idUbah').setAttribute('aria-expanded', String(buka));
    $('idUbah').textContent = buka ? 'Tutup' : 'Ubah';
  }
  function segarKartu() {
    const v = id => ($('f_' + id).value || '').trim();
    $('idNama').textContent = v('nama_px') || 'Pasien belum dipilih';
    $('idRinci').textContent = [v('no_rm') && 'RM ' + v('no_rm'), v('jenis_kelamin'), v('umur'), v('tgl_lahir') && 'lahir ' + v('tgl_lahir')].filter(Boolean).join(' · ') || 'Nama PX dan No RM wajib diisi';
  }
  // Kotak teks setinggi isinya (tanpa gulir di dalam kotak); pasangan sebaris disamakan ke yang lebih tinggi
  function tinggiKotak() {
    const t = {};
    root.querySelectorAll('.f textarea').forEach(el => { el.style.height = 'auto'; t[el.id.slice(2)] = el.scrollHeight ? el.scrollHeight + 2 : 0; });
    Object.keys(t).forEach(id => { const h = Math.max(t[id], t[PASANGAN[id]] || 0); if (h) $('f_' + id).style.height = h + 'px'; });
  }

  function nilaiTtv() {
    segarKartu();
    tinggiKotak();
    const d = {};
    ['umur', 'td', 'nadi', 'suhu', 'rr', 'spo2'].forEach(k => { d[k] = $('f_' + k).value; });
    const luar = ttvAwas(d, ambangTtv);
    ['td', 'nadi', 'suhu', 'rr', 'spo2'].forEach(k => $('w_' + k).classList.toggle('luar', luar.some(x => x.id === k)));
    $('awas').textContent = luar.length ? 'Perlu perhatian: ' + luar.map(x => x.teks).join(' · ') : '';
    $('awas').classList.toggle('show', luar.length > 0);
    // tanda bagian lengkap di kepala laci: putih = semua kolom bagian itu terisi
    BAGIAN.forEach(b => {
      const ok = b.f.every(([id]) => ($('f_' + id).value || '').trim());
      $('lo_' + b.k).classList.toggle('lengkap', ok);
      $('lo_' + b.k).title = b.judul + (ok ? ' (lengkap)' : ' (belum lengkap)');
    });
  }

  function isiPanel(d) {
    FIELD_UI.forEach(f => {
      const el = $('f_' + f.id);
      if (!el) return;
      el.value = d[f.id] ? (f.id === 'dx' ? dxBaris(d.dx) : d[f.id]) : '';
    });
    nilaiTtv();
    bukaIdentitas(!d.nama_px || !d.no_rm);
  }

  function ambilNilaiPanel() {
    const data = {};
    FIELD_UI.forEach(f => { data[f.id] = ($('f_' + f.id).value || '').trim(); });
    const ld = pecahDx(data.dx);
    data.dx = ld.length ? ld.join('; ') : '-'; // beberapa diagnosa dipisah titik koma; kosong -> "-"
    data.terapi = data.terapi || '-';
    return data;
  }

  // laci dibuka dari atas (S · Situation), bukan langsung melompat ke Instruksi
  function keAtas() {
    root.querySelector('.isi').scrollTop = 0;
    $('f_nama_px').focus({ preventScroll: true });
  }

  function pesan(teks, jenis) {
    const m = $('msg');
    m.textContent = teks || '';
    m.className = 'msg' + (jenis ? ' ' + jenis : '');
  }

  // tepat = id kunjungan diketahui: isian diambil dari Detail Rekam Medis (lengkapiDariDetail), halaman ini tidak ditebak
  async function dataDefault(tepat) {
    const d = tepat ? { pemberi_waktu: waktuSekarang() } : bacaHalaman();
    const { sbarDokter: pemberiNama } = await chrome.storage.sync.get({ sbarDokter: '' });   // Pengaturan → C-CARE → Operan SBAR
    if (!d.pemberi_nama && pemberiNama) d.pemberi_nama = pemberiNama;
    return { d, pemberiNama };
  }

  async function terapkanBaris(i) {
    const row = barisTabel[i];
    const { d, pemberiNama } = await dataDefault(!!(row && row.id));
    if (row) {
      Object.keys(row.data).forEach(k => {
        if (!row.data[k]) return;
        if ((k === 'dx' || k === 'terapi') && d[k]) return; // dari Riwayat Kunjungan terbaru; jangan ditimpa
        d[k] = row.data[k];
      });
      if (!d.pemberi_nama && pemberiNama) d.pemberi_nama = pemberiNama;
    }
    isiPanel(d);
    keAtas();
    await lengkapiDariDetail(d, row && row.id);
  }

  async function muatPanel() {
    barisTabel = cariTabelPasien();
    const wrap = $('pilihWrap');
    const sel = $('pilihRow');
    sel.textContent = '';

    if (barisTabel.length) {
      wrap.style.display = '';
      const kosong = document.createElement('option');
      kosong.value = '';
      kosong.textContent = '— pilih pasien (' + barisTabel.length + ' di tabel) —';
      sel.appendChild(kosong);
      barisTabel.forEach((r, i) => {
        const o = document.createElement('option');
        o.value = String(i);
        o.textContent = r.label;
        sel.appendChild(o);
      });
      // Pilih otomatis jika hanya ada satu baris, atau satu baris yang tampak terpilih
      const terpilih = barisTabel.map((r, i) => r.dipilih ? i : -1).filter(i => i >= 0);
      const otomatis = barisTabel.length === 1 ? 0 : (terpilih.length === 1 ? terpilih[0] : -1);
      if (otomatis >= 0) {
        sel.value = String(otomatis);
        await terapkanBaris(otomatis);
        return;
      }
    } else {
      wrap.style.display = 'none';
    }

    const idHalaman = barisTabel.length ? '' : idKunjunganHalaman();
    const { d } = await dataDefault(!!idHalaman);
    isiPanel(d);
    keAtas();
    if (barisTabel.length) { pesan('Pilih pasien dari daftar di atas, atau klik barisnya di tabel C-CARE.'); return; }
    await lengkapiDariDetail(d, idHalaman);
  }

  /* ---------------- SBAR otomatis: lengkapi dari halaman Detail pasien (hanya baca) ---------------- */
  // /RekapRekamMedis/Detail/{id} = ringkasan kunjungan yang juga dibaca modul Dokter; tidak membuka Ubah, tidak menyimpan apa pun
  const idKunjunganHalaman = () => (location.pathname.match(/\/(?:Ubah|Mcu)\/(\d+)/i) || [])[1] || '';
  // Isian form CPPT yang sedang dibuka (belum tentu tersimpan) menang atas Detail; id field = id form C-CARE
  const HIDUP = [['Anamnesa Dokter', 'AmnesaDokter'], ['Tata Laksana', 'TataLaksana'], ['Sistole', 'Sistole'], ['Diastole', 'Diastole'],
    ['Nadi', 'Nadi'], ['Suhu', 'Suhu'], ['Respirasi', 'Respirasi'], ['Saturasi O2', 'SaturasiO2']];
  // Detail Rekam Medis -> baris [label, nilai, …] untuk sbarDetail (sbar/detail.js). Kosong bila bukan halaman Detail.
  function petaDetail(doc, id) {
    const baris = [];
    let dokter = '';
    doc.querySelectorAll('table tr').forEach(tr => {
      const sel = Array.from(tr.cells);
      if (!sel.length) return;
      if (sel[0].tagName === 'TH') { if (norm(sel[0].textContent) === 'dokter' && sel[1]) dokter = rapikan(sel[1].textContent); return; }
      baris.push(sel.map((c, i) => i === 0 && sel.length > 1 ? rapikan(c.textContent) : teksBaris(c)));
    });
    if (!baris.some(b => /^(data subyektif|anamnesa dokter)$/.test(norm(b[0])))) return { baris: [] };
    if (id && id === idKunjunganHalaman()) HIDUP.forEach(([label, idField]) => {
      const el = document.getElementById(idField);
      const v = el && (el.value || '').trim();
      if (v) baris.push([label, v]);
    });
    const resep = id && id === idKunjunganHalaman() ? ambilTerapi() : '';   // daftar obat di form; di Detail hanya tertulis "Terlampir"
    if (resep) baris.push(['Pengobatan', resep]);
    return { baris, dokter };
  }

  let giliranDetail = 0;
  async function lengkapiDariDetail(d, id) {
    const saya = ++giliranDetail;
    if (!id) { pesan(ringkasan(d)); return; }
    pesan('Mengambil data lengkap pasien…');
    let x = null;
    let tepat = false;
    try {
      const r = await fetch('/RekapRekamMedis/Detail/' + id, { credentials: 'include', cache: 'no-store' });
      if (r.ok && /RekapRekamMedis/i.test(r.url)) {
        dokLuar = new DOMParser().parseFromString(await r.text(), 'text/html');
        try {
          const peta = petaDetail(dokLuar, id);
          tepat = peta.baris.length > 0;
          x = tepat ? Object.assign(sbarDetail(peta), ambilIdentitasCol()) : bacaHalaman();
        } finally { dokLuar = null; }
      }
    } catch (e) { /* jaringan/login: tetap pakai data yang sudah terbaca */ }
    if (x && tepat) {   // v3.22.0: diagnosis + nama ICD, resep, dan pemeriksaan fisik langsung dari form CPPT (bukan "Terlampir"/kode saja)
      let doc = id === idKunjunganHalaman() ? document : null;
      if (!doc) try { const r = await fetch('/Poli/Ubah/' + id, { credentials: 'include', cache: 'no-store' }); if (r.ok) doc = new DOMParser().parseFromString(await r.text(), 'text/html'); } catch (e) { /* tetap pakai Detail */ }
      const c = doc ? bacaCppt(doc) : {};
      if (c.dx) x.dx = c.dx;
      if (c.terapi) x.terapi = c.terapi;
      if (c.fisik) x.penunjang = [c.fisik, x.penunjang !== '-' && x.penunjang].filter(Boolean).join('\n');
    }
    if (saya !== giliranDetail) return;   // pengguna sudah memilih pasien lain
    if (x) {
      const kini = ambilNilaiMentah();
      // Detail yang terbaca tepat menang atas isian sementara; bacaan tebakan (halaman lain) hanya mengisi yang kosong
      FIELD_UI.forEach(f => {
        if (f.id === 'pemberi_waktu' || !x[f.id]) return;
        if (!kini[f.id] || kini[f.id] === '-' || (tepat && x[f.id] !== '-')) kini[f.id] = x[f.id];
      });
      isiPanel(kini);
      simpanCache([kini]);
      pesan(ringkasan(kini));
    } else {
      // Detail tidak terambil: baru membaca halaman ini (tebakan label), tanpa menimpa yang sudah terisi
      const kini = ambilNilaiMentah();
      const h = bacaHalaman();
      FIELD_UI.forEach(f => { if (!kini[f.id] && h[f.id]) kini[f.id] = h[f.id]; });
      isiPanel(kini);
      pesan(ringkasan(kini) + ' Data lengkap tidak terambil (login C-CARE?).');
    }
  }
  // Form CPPT (/Poli/Ubah/{id}, halaman ini atau hasil fetch): baris resep yang dihapus disembunyikan C-CARE, jadi dilewati
  function bacaCppt(doc) {
    const v = (id) => { const el = doc.getElementById(id); return el ? rapikan(el.tagName === 'SELECT' ? ((el.selectedOptions[0] || {}).text || '') : el.value) : ''; };
    const kp = doc.getElementById('KodePenyakit');
    const dx = (kp ? Array.from(kp.selectedOptions).map(o => rapikan(o.text).replace(/\s*\/\s*/, ' - ')) : []).concat(/^-*$/.test(v('Diagnosa')) ? [] : [v('Diagnosa')]);
    const terapi = Array.from(doc.querySelectorAll('#GrupResep > tr[id^="Resep_"]')).filter(tr => tr.style.display !== 'none').map(tr => {
      const i = tr.id.split('_')[1], racik = (doc.getElementById('isRacikan_' + i) || {}).checked;
      const s = doc.getElementById('obat_' + i), o = s && s.value ? s.selectedOptions[0] : null;
      const nama = racik ? v('ListResep_' + i + '__NamaRacikan') || 'Racikan' : o ? rapikan(o.text.replace(/\((Stok|Harga)[^)]*\)|\[\s*\]/gi, '')) : '';
      if (!nama) return '';
      const mk = doc.querySelector('input[name="ListResep[' + i + '].IsSebelumMakan"]:checked');
      const sat = (doc.querySelector('[name="ListResep[' + i + '].SatuanPembagiDosisId"]') || {}).selectedOptions;
      const n = (f) => rapikan((doc.querySelector('[name="ListResep[' + i + '].' + f + '"]') || {}).value);
      const jml = n('JumlahObat'), a = n('IntensitasDosis'), b = n('JumlahDosis');
      return [nama, jml && jml + ' ' + rapikan(sat && sat[0] ? sat[0].text : ''), a && a + '×' + (b || 1) + (mk ? (mk.value === 'true' ? ' a.c' : ' p.c') : '')].filter(Boolean).join(' · ');
    }).filter(Boolean).join('\n');
    const fisik = [['Kepala/muka', 'KepalaMuka'], ['Thorax', 'Thorax'], ['Abdomen', 'Abdomen'], ['Extremitas', 'Extremitas']]
      .map(([t, id]) => v(id) && !/^-*$/.test(v(id)) ? t + ': ' + v(id) : '').filter(Boolean).join('\n');
    return { dx: dx.join('\n'), terapi, fisik };
  }
  function ambilNilaiMentah() { const o = {}; FIELD_UI.forEach(f => { o[f.id] = ($('f_' + f.id).value || '').trim(); }); return o; }

  // klik baris pasien di tabel C-CARE saat laci terbuka = pilih pasien itu (tanpa memakai dropdown)
  document.addEventListener('click', e => {
    if (!$('panel').classList.contains('show') || !barisTabel.length || host.contains(e.target)) return;
    const tr = e.target.closest && e.target.closest('tr');
    const i = tr ? barisTabel.findIndex(b => b.tr === tr) : -1;
    if (i < 0 || e.target.closest('a, button, input, select, textarea')) return;
    $('pilihRow').value = String(i);
    terapkanBaris(i);
  }, true);

  bangunForm();

  /* ---------------- Cache pasien + isi otomatis (cocokkan Nama PX / No RM) ---------------- */

  const CACHE_KEY = 'sbarPasien';
  const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // data pasien di cache dibuang setelah 24 jam
  const CACHE_MAX = 300;
  const FIELD_CACHE = ['nama_px', 'no_rm', 'umur', 'tgl_lahir', 'jenis_kelamin', 'dx', 'alergi', 'keluhan', 'rpd',
    'penunjang', 'terapi', 'td', 'nadi', 'suhu', 'rr', 'spo2', 'pemberi_nama'];
  // Kolom yang diganti saat pasien cocok (kolom tanpa data di cache dikosongkan agar data pasien lama tidak terbawa)
  const FIELD_ISI = ['umur', 'tgl_lahir', 'jenis_kelamin', 'dx', 'alergi', 'keluhan', 'rpd', 'penunjang', 'terapi',
    'td', 'nadi', 'suhu', 'rr', 'spo2'];

  const kunciRm = v => String(v || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const kunciPasien = d => {
    const rm = kunciRm(d.no_rm);
    if (rm) return 'rm:' + rm;
    const nm = norm(d.nama_px);
    return nm ? 'nm:' + nm : '';
  };

  async function bacaCache() {
    try {
      const v = await chrome.storage.local.get({ [CACHE_KEY]: {} });
      return v[CACHE_KEY] || {};
    } catch (e) { return {}; }
  }

  async function simpanCache(daftar) {
    try {
      const cache = await bacaCache();
      const sekarang = Date.now();
      Object.keys(cache).forEach(k => { if (!cache[k] || sekarang - cache[k].ts > CACHE_TTL_MS) delete cache[k]; });
      daftar.forEach(d => {
        const key = kunciPasien(d);
        if (!key) return;
        const gabung = Object.assign({}, cache[key] && cache[key].data);
        // Entri lama yang hanya berkunci nama digabung ke entri berkunci No RM
        if (key.startsWith('rm:') && d.nama_px) {
          const kn = 'nm:' + norm(d.nama_px);
          if (cache[kn]) { Object.assign(gabung, cache[kn].data); delete cache[kn]; }
        }
        FIELD_CACHE.forEach(k => { if (d[k]) gabung[k] = d[k]; });
        cache[key] = { data: gabung, ts: sekarang };
      });
      const urut = Object.keys(cache).sort((a, b) => cache[b].ts - cache[a].ts).slice(0, CACHE_MAX);
      const baru = {};
      urut.forEach(k => { baru[k] = cache[k]; });
      await chrome.storage.local.set({ [CACHE_KEY]: baru });
    } catch (e) { /* ekstensi dimuat ulang / storage tidak tersedia */ }
  }

  let tandaCacheTerakhir = '';
  function simpanHalamanKeCache() {
    if (document.visibilityState !== 'visible') return;
    try {
      const daftar = cariTabelPasien().map(r => r.data);
      const d = bacaHalaman();
      if (d.nama_px || d.no_rm) daftar.push(d);
      const tanda = JSON.stringify(daftar);
      if (!daftar.length || tanda === tandaCacheTerakhir) return;
      tandaCacheTerakhir = tanda;
      simpanCache(daftar);
    } catch (e) { /* halaman belum siap */ }
  }
  setTimeout(simpanHalamanKeCache, 2000);
  setInterval(simpanHalamanKeCache, 5000); // tabel berganti halaman / hasil pencarian -> data ikut tersimpan

  // Kandidat = cache + baris tabel yang tampil sekarang (tabel menimpa cache)
  async function semuaKandidat() {
    const cache = await bacaCache();
    const peta = {};
    Object.keys(cache).forEach(k => { peta[k] = Object.assign({}, cache[k].data); });
    cariTabelPasien().forEach(r => {
      const key = kunciPasien(r.data);
      if (!key) return;
      const isi = Object.fromEntries(Object.entries(r.data).filter(e => e[1]));
      const lama = peta[key] || {};
      ['dx', 'terapi'].forEach(k => { if (lama[k]) delete isi[k]; }); // Dx & Resep di cache berasal dari kunjungan terbaru
      peta[key] = Object.assign(lama, isi);
    });
    // Satu pasien bisa muncul dua kali (kunci nama & kunci RM): buang yang berkunci nama jika namanya sudah ada di entri RM
    const namaDenganRm = new Set(Object.values(peta).filter(d => kunciRm(d.no_rm)).map(d => norm(d.nama_px)));
    return Object.keys(peta).filter(k => !(k.startsWith('nm:') && namaDenganRm.has(k.slice(3)))).map(k => peta[k]);
  }

  function cocokkan(daftar) {
    const rm = kunciRm($('f_no_rm').value);
    const nm = norm($('f_nama_px').value);
    if (rm.length >= 4) {
      const r = daftar.filter(d => kunciRm(d.no_rm) === rm);
      if (r.length) return { hasil: r, tepat: true };
    }
    if (nm.length >= 3) {
      const sama = daftar.filter(d => norm(d.nama_px) === nm);
      if (sama.length) return { hasil: sama, tepat: true };
      const token = nm.split(' ');
      const sebagian = daftar.filter(d => {
        const kata = norm(d.nama_px).split(' ');
        return token.every(t => kata.some(w => w.startsWith(t)));
      });
      return { hasil: sebagian, tepat: false };
    }
    return { hasil: [], tepat: false };
  }

  function angkaSaja(v) {
    const m = String(v || '').replace(',', '.').match(/-?\d+(\.\d+)?/);
    return m ? m[0] : '';
  }

  let terisiKey = '';
  function isiDariPasien(d) {
    const sebelumnya = $('f_pemberi_nama').value;
    const baru = Object.assign({}, d);
    FIELD_ISI.forEach(k => { if (!d[k]) baru[k] = ''; });
    baru.pemberi_nama = d.pemberi_nama || sebelumnya;
    isiPanel(Object.assign({}, baru, { pemberi_waktu: waktuSekarang(), instruksi: $('f_instruksi').value }));
    terisiKey = kunciPasien(d);
    $('sugest').classList.remove('show');
    const belum = KOLOM_KLINIS.filter(k => !baru[k[0]]).map(k => k[1]);
    pesan('Terisi otomatis: ' + (d.nama_px || '-') + ' (' + (d.no_rm || '-') + ').' +
      (belum.length ? ' Belum ada data: ' + belum.join(', ') + ' (buka halaman pasiennya di C-Care atau isi manual).' : '') +
      ' Periksa sebelum mengirim.', 'ok');
    $('f_instruksi').focus();
  }

  function tampilkanSaran(hasil) {
    const box = $('sugest');
    box.textContent = '';
    if (!hasil.length) { box.classList.remove('show'); return; }
    const j = document.createElement('div');
    j.className = 'jdl';
    j.textContent = 'Pilih pasien yang cocok:';
    box.appendChild(j);
    hasil.slice(0, 6).forEach(d => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = (d.nama_px || '-') + ' — ' + (d.no_rm || '-') + (d.jenis_kelamin ? ' (' + d.jenis_kelamin + ')' : '');
      b.addEventListener('click', () => isiDariPasien(d));
      box.appendChild(b);
    });
    box.classList.add('show');
  }

  // sumber: 'ketik' (sedang mengetik) atau 'selesai' (keluar dari kolom)
  async function isiOtomatis(sumber) {
    const { hasil, tepat } = cocokkan(await semuaKandidat());
    if (!hasil.length) {
      $('sugest').classList.remove('show');
      if (sumber === 'selesai' && ($('f_nama_px').value || $('f_no_rm').value)) {
        pesan('Pasien tidak ditemukan di tabel / cache. Tampilkan pasiennya di tabel C-Care (atau cari di kolom Search) lalu coba lagi.', 'err');
      }
      return;
    }
    if (hasil.length === 1 && (tepat || sumber === 'selesai')) {
      if (kunciPasien(hasil[0]) !== terisiKey) isiDariPasien(hasil[0]);
      return;
    }
    tampilkanSaran(hasil);
  }

  let timerCocok = null;
  ['f_nama_px', 'f_no_rm'].forEach(id => {
    const el = $(id);
    el.addEventListener('input', e => {
      if (!e.isTrusted) return;
      terisiKey = '';
      clearTimeout(timerCocok);
      timerCocok = setTimeout(() => isiOtomatis('ketik'), 450);
    });
    el.addEventListener('change', e => {
      if (!e.isTrusted) return;
      clearTimeout(timerCocok);
      isiOtomatis('selesai');
    });
  });


  $('pilihRow').addEventListener('change', e => {
    if (e.target.value !== '') terapkanBaris(parseInt(e.target.value, 10));
  });

  function bukaTutup(buka) {
    $('panel').classList.toggle('show', buka);
    fab.setAttribute('aria-expanded', String(buka));
    if (!buka) fab.focus();
  }
  const fab = $('fab');
  fab.addEventListener('click', async () => {
    if ($('panel').classList.contains('show')) { bukaTutup(false); return; }
    bukaTutup(true); await muatPanel();
  });
  $('tutup').addEventListener('click', () => bukaTutup(false));
  $('panel').addEventListener('keydown', e => { if (e.key === 'Escape') bukaTutup(false); });
  $('body').addEventListener('input', nilaiTtv);
  $('ulang').addEventListener('click', muatPanel);

  $('kirim').addEventListener('click', () => {
    const data = ambilNilaiPanel();
    if (!data.nama_px || !data.no_rm) {
      pesan('Nama PX dan No RM wajib terisi.', 'err');
      bukaIdentitas(true);
      return;
    }
    if (!data.instruksi) {   // R = inti operan SBAR: tanpa instruksi/rencana operan tidak lengkap
      pesan('Instruksi / rencana tindakan (R) wajib diisi.', 'err');
      if ($('bag_R').classList.contains('tutup')) $('bag_R').querySelector('.lipat').click();
      $('f_instruksi').focus();
      return;
    }
    const btn = $('kirim');
    btn.disabled = true;
    pesan('Mengirim...');
    chrome.runtime.sendMessage({ type: 'KIRIM_SBAR', data }, res => {
      btn.disabled = false;
      if (chrome.runtime.lastError) {
        pesan('Gagal: ' + chrome.runtime.lastError.message, 'err');
      } else if (res && res.ok && res.duplicate) {
        pesan('Tidak dikirim. ' + (res.message || 'Data yang sama sudah pernah dikirim.'), 'err');
      } else if (res && res.ok) {
        simpanCache([data]);
        pesan('Terkirim ✔ (baris sheet ke-' + res.row + (res.versi ? ', server ' + res.versi : ', server LAMA: deploy versi baru') + ')', 'ok');
      } else {
        pesan('Gagal: ' + ((res && res.error) || 'tidak ada respons'), 'err');
      }
    });
  });
})();