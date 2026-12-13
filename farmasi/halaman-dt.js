/* CCare Farmasi — jembatan DataTables (berjalan di dunia halaman, MAIN)
 * Urutan:  A. Menunggu Obat (terlama dulu, menurut Tanggal Pemeriksaan = resep masuk)
 *          B. Baru selesai di farmasi (yang terakhir diselesaikan di atas) — satu bagian dengan A
 *          C. sisanya (terbaru dulu, seperti C-CARE)
 * Baris tanpa tombol Ubah (kunjungan batal) tidak dihitung. */
(() => {
  'use strict';
  if (window.__cfDt) return; window.__cfDt = true;
  const SEL = '#datatable-pemberian-obat';
  const BULAN = { januari: 0, februari: 1, maret: 2, april: 3, mei: 4, juni: 5, juli: 6, agustus: 7, september: 8, oktober: 9, november: 10, desember: 11 };
  let mode = 'lama';
  let selesai = {};          // id → waktu diselesaikan (diamati ekstensi)
  let jendela = 30 * 60000;  // berapa lama "baru selesai" tetap di bagian atas
  let versi = 0;             // naik bila aturan berubah → cache kunci tidak dipakai

  const $ = window.jQuery;
  function api() {
    if (!$ || !$.fn || !$.fn.dataTable) return null;
    const t = document.querySelector(SEL);
    if (!t || !$.fn.dataTable.isDataTable(t)) return null;
    return $(t).DataTable();
  }
  const cacheKolom = new Map();
  function kolom(nama) {
    if (cacheKolom.has(nama)) return cacheKolom.get(nama);
    const th = [...document.querySelectorAll(SEL + ' thead th')];
    const i = th.findIndex((x) => x.textContent.replace(/\s+/g, ' ').trim().toLowerCase() === nama);
    if (th.length) cacheKolom.set(nama, i);
    return i;
  }
  function waktu(s) {
    const m = String(s || '').replace(/\s+/g, ' ').trim().match(/(\d{1,2}) ([A-Za-z]+) (\d{4})(?: (\d{1,2})[.:](\d{2})(?:[.:](\d{2}))?)?/);
    if (!m) return 0;
    const b = BULAN[m[2].toLowerCase()];
    if (b == null) return 0;
    return new Date(+m[3], b, +m[1], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0)).getTime();
  }
  const sel = (tr, nama) => { const i = kolom(nama); return i >= 0 && tr.cells[i] ? tr.cells[i].textContent : ''; };
  /** waktu resep masuk farmasi ≈ Tanggal Pemeriksaan (dokter menyimpan); cadangan Tanggal Kunjungan */
  const waktuResep = (tr) => waktu(sel(tr, 'tanggal pemeriksaan')) || waktu(sel(tr, 'tanggal kunjungan'));
  function idBaris(tr) {
    const a = tr.querySelector('a[href*="/PemberianObat/Ubah/"]');
    return a ? a.getAttribute('href').split('/').pop().split('?')[0] : '';
  }
  const menunggu = (tr) => /menunggu obat/i.test(sel(tr, 'status'));
  const baruSelesai = (tr) => { const id = idBaris(tr); const t = id && selesai[id]; return !!t && Date.now() - t < jendela && /selesai/i.test(sel(tr, 'status')); };

  const cacheKunci = new WeakMap();
  function kunci(tr) {
    const c = cacheKunci.get(tr); if (c && c.v === versi) return c.k;
    const k = hitungKunci(tr); cacheKunci.set(tr, { k, v: versi }); return k;
  }
  const pad = (n) => String(Math.max(0, n)).padStart(14, '0');
  const MAKS = 99999999999999;
  function hitungKunci(tr) {
    const ada = !!idBaris(tr);
    if (ada && menunggu(tr)) { const t = waktuResep(tr); return 'A' + pad(mode === 'baru' ? MAKS - t : t); }
    if (ada && baruSelesai(tr)) return 'B' + pad(MAKS - selesai[idBaris(tr)]);
    return 'C' + pad(MAKS - (waktu(sel(tr, 'tanggal kunjungan')) || 0));
  }

  function tandai() {
    let pertamaB = true;
    for (const tr of document.querySelectorAll(SEL + ' tbody tr')) {
      const ada = !!idBaris(tr);
      const a = ada && menunggu(tr), b = ada && !a && baruSelesai(tr);
      tr.classList.toggle('cf-tunggu', a);
      tr.classList.toggle('cf-selesai-baru', b);
      tr.classList.toggle('cf-awal-selesai', b && pertamaB);
      if (b) pertamaB = false;
    }
  }

  function pasangUrut(d) {
    const dt = api(); if (!dt) return false;
    if (d && d.mode) mode = d.mode;
    if (d && d.selesai) selesai = d.selesai;
    if (d && d.jendela != null) jendela = d.jendela;
    versi++;
    const ks = kolom('status'); if (ks < 0) return false;
    $.fn.dataTable.ext.order['cf-status'] = function (settings, col) {
      return this.api().column(col, { order: 'index' }).nodes().map((td) => kunci(td.parentNode));
    };
    const s = dt.settings()[0];
    s.aoColumns[ks].sSortDataType = 'cf-status';
    if (!pasangUrut.draw) { pasangUrut.draw = true; dt.on('draw.cf', tandai); }
    // urutkan ulang hanya bila pengguna tidak sedang memakai urutan kolom lain (klik judul kolom = urut manual)
    const o = dt.order();
    if (!pasangUrut.manual || (o.length && o[0][0] === ks)) dt.order([ks, 'asc']).draw(false); else tandai();
    if (!pasangUrut.dengar) {
      pasangUrut.dengar = true;
      $(SEL + ' thead').on('click.cf', 'th', function () { pasangUrut.manual = this.cellIndex !== ks; });
    }
    return true;
  }

  function daftarId() {
    const dt = api(); if (!dt) return null;
    const tx = (tr, nama) => sel(tr, nama).replace(/\s+/g, ' ').trim();
    return dt.rows().nodes().toArray().map((tr) => {
      const a = tr.querySelector('a[href*="/PemberianObat/Ubah/"]');
      return { id: idBaris(tr), status: tx(tr, 'status'), nama: tx(tr, 'nama pasien'), tgl: tx(tr, 'tanggal pemeriksaan') || tx(tr, 'tanggal kunjungan'), rm: tx(tr, 'nomor rekam medis'), poli: tx(tr, 'jenis poli'), resep: tx(tr, 'status resep'), href: a ? a.href : '', t: waktuResep(tr) };
    }).filter((b) => b.id)                                                     // tanpa tombol Ubah = batal → tidak dihitung
      .sort((a, b) => (mode === 'baru' ? b.t - a.t : a.t - b.t));
  }

  function terapkan(baru, ganti) {
    const dt = api(); if (!dt) return { ok: false };
    const peta = new Map(dt.rows().nodes().toArray().map((tr) => [idBaris(tr), tr]));
    let n = 0;
    for (const r of ganti || []) {
      const lama = peta.get(r.id); if (!lama) continue;
      dt.row(lama).remove();
      const tr = $(r.html.trim())[0]; tr.classList.add('cf-berubah');
      dt.row.add(tr); n++;
    }
    for (const r of baru || []) {
      if (peta.has(r.id)) continue;
      const tr = $(r.html.trim())[0]; tr.classList.add('cf-baru');
      dt.row.add(tr); n++;
    }
    if (n) {
      const hal = dt.page();
      dt.draw(false);
      if (dt.page() !== hal) dt.page(hal).draw('page');
    }
    return { ok: true, n };
  }

  window.addEventListener('message', (e) => {
    if (e.source !== window || !e.data || e.data.cfKe !== 'halaman') return;
    const d = e.data; let hasil = null;
    try {
      if (d.perintah === 'urut') hasil = { ok: pasangUrut(d) };
      else if (d.perintah === 'daftar') hasil = { ok: true, baris: daftarId() };
      else if (d.perintah === 'terapkan') hasil = terapkan(d.baru, d.ganti);
      else if (d.perintah === 'siap') hasil = { ok: !!api() };
    } catch (err) { hasil = { ok: false, galat: String(err && err.message || err) }; }
    window.postMessage({ cfKe: 'ekstensi', id: d.id, hasil }, '*');
  });
})();
