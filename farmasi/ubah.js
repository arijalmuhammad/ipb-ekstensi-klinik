/* CCare Farmasi — halaman pasien (/PemberianObat/Ubah/<id>)
 * Ceklis Pengkajian Resep & Pemberi Informasi Obat, petugas = akun yang masuk, nama & No. HP pendamping.
 * Hanya mengisi yang masih kosong; tidak pernah menekan Simpan. */
(async () => {
  'use strict';
  if (window.__cfUbahIsi) return; window.__cfUbahIsi = true;
  if (!document.getElementById('PengkajianResep_tab') && !document.getElementById('PemberiInformasiObat_tab')) return;
  const { el, teks, ikon } = CF;
  let S = await CF.setelan();

  // ---------- data pasien dari tab Identitas ----------
  function identitas() {
    const m = {};
    document.querySelectorAll('#IdentitasPasien_tab .form-group').forEach((g) => {
      const k = teks(g.querySelector('p.media-body')); const v = teks(g.querySelector('.col-md-8'));
      if (k) m[k.toLowerCase()] = v;
    });
    return { nama: m['nama pasien'] || '', rm: m['nomor rm'] || '', alergi: m['riwayat alergi obat'] || '' };
  }
  const tanpaAlergi = (s) => /^(|-+|tidak|tidak ada|tdk ada|tak ada|disangkal|negatif|belum ada|tidak diketahui|null|none|nihil)\.?$/i.test(String(s || '').trim());

  function pilihRadio(r) {
    if (!r || r.checked) return false;
    r.checked = true;
    r.dispatchEvent(new Event('input', { bubbles: true }));
    r.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  }
  function pilihOpsi(sel, opsi) {
    if (!sel || !opsi || sel.value === opsi.value) return false;
    sel.value = opsi.value;
    sel.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  }
  function isiTeks(inp, nilai) {
    if (!inp || !nilai || inp.value.trim()) return false;
    inp.value = nilai;
    inp.dispatchEvent(new Event('input', { bubbles: true }));
    inp.dispatchEvent(new Event('change', { bubbles: true }));
    inp.classList.add('cf-diisi');
    return true;
  }

  /** Baris aspek: {label, ya, tidak, tr} */
  function barisAspek(form) {
    const hasil = [];
    form.querySelectorAll('input[type=radio][name$=".IsYa"]').forEach((r) => {
      if (r.value !== 'true') return;
      const tidak = form.querySelector('input[type=radio][name="' + CSS.escape(r.name) + '"][value="false"]');
      const tr = r.closest('tr');
      hasil.push({ label: teks(tr && tr.cells[0]), ya: r, tidak, tr });
    });
    return hasil;
  }

  // ---------- paraf petugas (pratinjau) ----------
  async function ingatParaf(root) {
    const m = (await chrome.storage.local.get('parafUid')).parafUid || {};
    let ubah = false;
    root.querySelectorAll('img[src*="Paraf_"]').forEach((i) => { const x = i.src.match(/Paraf_(\d+)_/); if (x && m[x[1]] !== i.src) { m[x[1]] = i.src; ubah = true; } });
    if (ubah) await chrome.storage.local.set({ parafUid: m });
    return m;
  }
  async function perbaruiPratinjauParaf(sel) {
    const m = (await chrome.storage.local.get('parafUid')).parafUid || {};
    const src = m[sel.value]; if (!src) return false;
    const sel2 = sel.closest('td') || sel.parentElement;
    const tabel = sel.closest('table'); if (!tabel || !sel2) return false;
    // gambar paraf ada di baris atas pada kolom yang sama
    const idx = sel2.cellIndex; const trSel = sel2.parentElement;
    const trImg = trSel.previousElementSibling;
    const img = trImg && trImg.cells[idx] && trImg.cells[idx].querySelector('img');
    if (img && img.src !== src) { img.src = src; return true; }
    return false;
  }

  // ---------- satuan pembagi dosis dari bentuk sediaan ----------
  // Urutan penting: yang lebih spesifik dulu. Nilai = teks opsi di C-CARE (Referensi → Satuan Pembagi Dosis).
  const ATURAN_SATUAN = [
    [/\b(supp|suppos|suppositoria|ovula)\b/i, 'Suppos'],
    [/\b(insulin|pen ?fill|flexpen|penfil|solostar|kwikpen)\b/i, 'Pen'],
    [/\b(tetes|drop|drops|gtt|tts|guttae|eye ?drop|ear ?drop|minidose)\b/i, 'Tetes'],
    [/\b(salep|krim|cream|crm|gel|oint|ointment|lotion|losio|zalf|emulgel|balsem)\b/i, 'Oles'],
    [/\b(sirup|syrup|syr|suspensi|susp|elixir|eliksir|emulsi|larutan oral)\b/i, 'Sendok Obat'],
    [/\b(puyer|pulvis|pulv|serbuk|powder|sachet|sach|bungkus|granul|oralit)\b/i, 'Bungkus'],
    [/\b(kapsul|caps|capsule|kaps|softgel)\b/i, 'Kapsul'],
    [/\b(tablet|tab|tabs|kaplet|kapl|caplet|kaptab|fc|chewable|kunyah|dispersible|odt)\b/i, 'Tablet']
  ];
  function satuanUntuk(teksObat) {
    const nama = String(teksObat || '').split('|')[0];
    for (const [re, satuan] of ATURAN_SATUAN) if (re.test(nama)) return satuan;
    return null;
  }
  const hasilSatuan = { diisi: 0, belum: [] };
  function isiSatuan() {
    if (!S.satuanOtomatis) return;
    const pane = document.getElementById('PemberianObat_tab'); if (!pane) return;
    const belum = [];
    pane.querySelectorAll('select[name$=".SatuanPembagiDosisId"]').forEach((sel) => {
      const i = (sel.name.match(/ListResep\[(\d+)\]/) || [])[1]; if (i == null) return;
      const auto = sel.dataset.cfSatuan;                                    // diisi ekstensi sebelumnya → boleh diperbarui bila obat diganti
      if (sel.value && !(auto && sel.value === auto)) return;               // pilihan Anda / dokter tidak ditimpa
      const racik = pane.querySelector('input[type=radio][name="ListResep[' + i + '].IsRacikan"][value="true"]');
      const obat = pane.querySelector('select[name="ListResep[' + i + '].ObatID"]');
      const teksObat = obat && obat.value ? (obat.selectedOptions[0] || {}).text : '';
      let target = racik && racik.checked ? 'Bungkus' : satuanUntuk(teksObat);
      if (!target) { if (teksObat) belum.push(teksObat.split('|')[0].split('[')[0].trim()); return; }
      const opsi = [...sel.options].find((o) => o.value && o.text.trim().toLowerCase() === target.toLowerCase());
      if (!opsi) { belum.push(target + ' (opsi tidak ada)'); return; }
      if (sel.value !== opsi.value) {
        sel.value = opsi.value; sel.dataset.cfSatuan = opsi.value;
        sel.dispatchEvent(new Event('change', { bubbles: true }));
        sel.classList.add('cf-diisi'); hasilSatuan.diisi++;
        CF.log('info', 'satuan', 'Resep #' + (+i + 1) + ': ' + target + (racik && racik.checked ? ' (racikan)' : ''));
      }
    });
    hasilSatuan.belum = belum;
  }
  window.addEventListener('message', (e) => {
    if (e.source !== window || !e.data || e.data.cfKe !== 'ekstensi-ubah-obat' || !S.aktif) return;
    setTimeout(() => { isiSatuan(); gambar(); }, 50);
  });

  // ---------- TTD pasien: buka kotak paraf saat tab PIO dibuka ----------
  let parafDibuka = false;
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a[href="#PemberiInformasiObat_tab"]');
    if (!a || !S.aktif || !S.ttdPasienBuka || parafDibuka) return;
    setTimeout(() => { if (hasil.pio && !hasil.pio.ttdPasien) { parafDibuka = true; keHalaman('parafPasien'); CF.log('info', 'ttd', 'Kotak TTD pasien dibuka otomatis'); } }, 400);
  }, true);

  // ---------- Status Kunjungan → Selesai bila obat sudah diserahkan (PIO tersimpan dengan TTD pasien) ----------
  let statusDiisi = false;
  function aturStatus() {
    if (!S.statusSelesai || !hasil.pio) return;
    const st = document.querySelector('#PemberianObat_tab [name="StatusKunjunganId"], #StatusKunjunganId'); if (!st) return;
    const pioTersimpan = !!document.querySelector('#PemberiInformasiObat_tab img[src*="PengkajianResepPasien_"]');
    const sekarang = ((st.selectedOptions[0] || {}).text || '').trim().toLowerCase();
    if (!pioTersimpan || sekarang !== 'menunggu obat') return;
    const o = [...st.options].find((x) => x.text.trim().toLowerCase() === 'selesai'); if (!o) return;
    st.value = o.value; st.dispatchEvent(new Event('change', { bubbles: true })); st.classList.add('cf-diisi');
    if (!statusDiisi) { statusDiisi = true; CF.log('info', 'status', 'PIO sudah ber-TTD pasien → Status Kunjungan diisi Selesai (belum disimpan)'); }
  }

  // ---------- Ctrl+S = tombol Simpan di tab yang sedang terbuka ----------
  document.addEventListener('keydown', (e) => {
    if (!S.aktif || !S.ctrlS) return;
    if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey || (e.key || '').toLowerCase() !== 's') return;
    e.preventDefault();
    if (document.querySelector('.modal.in, .modal.show, .modal[style*="display: block"]')) { CF.toast('Ctrl+S tidak dipakai', 'Tutup dulu kotak paraf/jendela yang terbuka.', null, 4000); return; }
    const pane = document.querySelector('.tab-content > .tab-pane.active') || document.querySelector('.tab-pane.active');
    const form = pane && pane.querySelector('form');
    const btn = form && form.querySelector('button[type=submit], input[type=submit]');
    if (!btn) { CF.toast('Tidak ada yang disimpan di tab ini', 'Buka tab Penerimaan Resep, Pengkajian Resep, atau Pemberi Informasi Obat.', null, 4000); return; }
    CF.log('info', 'ctrl-s', 'Simpan via Ctrl+S: ' + (pane.id || '?'));
    btn.click();                                                                  // tombol asli → validasi & skrip C-CARE tetap jalan
  }, true);

  // ---------- isi ----------
  const akun = CF.namaAkun();
  const awal = new WeakMap(); // keadaan form saat pertama dilihat (sebelum diisi ekstensi)
  const diisiTotal = new WeakMap();
  const hasil = { pengkajian: null, pio: null };

  async function isiPengkajian(form) {
    const P = identitas();
    const aspek = barisAspek(form);
    if (!awal.has(form)) awal.set(form, !!aspek.length && aspek.every((a) => a.ya.checked || (a.tidak && a.tidak.checked)));
    const sudahLengkapAwal = awal.get(form);
    let diisi = diisiTotal.get(form) || 0; const catatan = [];
    for (const a of aspek) {
      if (a.ya.checked || (a.tidak && a.tidak.checked)) continue;
      const harusTidak = S.aspekTidak.some((x) => x.toLowerCase() === a.label.toLowerCase());
      if (/alergi/i.test(a.label) && !tanpaAlergi(P.alergi)) {
        a.tr.classList.add('cf-perlu-cek');
        catatan.push({ j: 'galat', t: 'Riwayat alergi pasien: "' + P.alergi + '" — pilih Alergi Obat secara manual' });
        if (!a.tr.dataset.cfLog) { a.tr.dataset.cfLog = 1; CF.log('awas', 'isi', 'Alergi tercatat → butir Alergi dibiarkan manual'); }
        continue;
      }
      if (pilihRadio(harusTidak ? a.tidak : a.ya)) diisi++;
    }
    // petugas = akun aktif (hanya bila pengkajian belum pernah disimpan, atau semua petugas masih kosong)
    const sels = ['PenggunaPengkajiResepId', 'PenggunaPengambilObatId', 'PenggunaPengemasObatId'].map((n) => form.querySelector('[name="' + n + '"]')).filter(Boolean);
    let petugas = '';
    if (S.petugasAkun && sels.length) {
      const opsi = CF.cariOpsiAkun(sels[0], akun);
      const semuaKosong = sels.every((s) => !s.value);
      if (!opsi) { catatan.push({ j: 'awas', t: 'Akun "' + akun + '" tidak ada di daftar petugas — pilih manual' }); if (!isiPengkajian.logAkun) { isiPengkajian.logAkun = 1; CF.log('awas', 'ttd', 'Akun "' + akun + '" tidak cocok dengan opsi petugas: ' + [...sels[0].options].map((o) => o.text.trim()).filter(Boolean).join(' / ')); } }
      else if (!sudahLengkapAwal || semuaKosong) {
        for (const s of sels) { const o = CF.cariOpsiAkun(s, akun); if (pilihOpsi(s, o)) { s.classList.add('cf-diisi'); await perbaruiPratinjauParaf(s); } }
        petugas = opsi.text.trim();
      } else petugas = (sels[0].selectedOptions[0] || {}).text || '';
    }
    diisiTotal.set(form, diisi);
    const total = aspek.length;
    const terisi = aspek.filter((a) => a.ya.checked || (a.tidak && a.tidak.checked)).length;
    const tidakList = aspek.filter((a) => a.tidak && a.tidak.checked).map((a) => a.label.replace(' Obat', ''));
    hasil.pengkajian = { total, terisi, diisi, sudahLengkapAwal, petugas, tidakList, catatan };
  }

  async function isiPio(form) {
    const P = identitas();
    const aspek = barisAspek(form);
    if (!awal.has(form)) awal.set(form, !!aspek.length && aspek.every((a) => a.ya.checked || (a.tidak && a.tidak.checked)));
    const sudahLengkapAwal = awal.get(form);
    let diisi = diisiTotal.get(form) || 0; const catatan = [];
    for (const a of aspek) if (!a.ya.checked && !(a.tidak && a.tidak.checked) && pilihRadio(a.ya)) diisi++;
    diisiTotal.set(form, diisi);
    const nama = form.querySelector('[name="NamaPasienPendamping"]');
    const hp = form.querySelector('[name="NomorTelepon"]');
    if (nama && !nama.value.trim() && P.nama) isiTeks(nama, P.nama);
    let sumberHp = '';
    if (hp) {
      if (hp.value.trim()) { sumberHp = 'C-CARE'; CF.ingatHp(P.rm, hp.value); }
      else { const lama = await CF.ambilHp(P.rm); if (lama && isiTeks(hp, lama)) sumberHp = 'kunjungan sebelumnya'; }
      if (!hp.dataset.cfDengar) { hp.dataset.cfDengar = '1'; hp.addEventListener('change', () => CF.ingatHp(P.rm, hp.value)); }
    }
    const sel = form.querySelector('[name="PenggunaPenyerahObatId"]');
    let penyerah = '';
    if (sel && S.petugasAkun) {
      const o = CF.cariOpsiAkun(sel, akun);
      if (o && (!sudahLengkapAwal || !sel.value)) { if (pilihOpsi(sel, o)) { sel.classList.add('cf-diisi'); await perbaruiPratinjauParaf(sel); } }
      penyerah = (sel.selectedOptions[0] || {}).text || '';
    }
    const ttdPasien = !!form.querySelector('img[src*="PengkajianResepPasien_"]')
      || !!(document.querySelector('#FilePasienPendamping') && document.querySelector('#FilePasienPendamping').files.length);
    hasil.pio = { total: aspek.length, terisi: aspek.filter((a) => a.ya.checked || (a.tidak && a.tidak.checked)).length, diisi, sudahLengkapAwal,
      nama: nama ? nama.value.trim() : '', hp: hp ? hp.value.trim() : null, sumberHp, penyerah: penyerah.trim(), ttdPasien, catatan };
  }

  // ---------- balon kecil + rincian ----------
  let ui = null;
  function buatPanel() {
    if (ui) return;
    const p = CF.pil('Farmasi · pasien ini');
    const ringkas = el('span', { style: 'display:flex;gap:8px;align-items:center' }, el('span', { class: 'ket' }, 'Memuat…'));
    const seg = el('button', { type: 'button', class: 'seg', title: 'Lihat rincian', onclick: () => p.bukaLembar() }, ringkas);
    p.isi.append(seg);
    p.tombol('segar', 'Isi ulang yang kosong', (b) => { b.classList.remove('putar'); void b.offsetWidth; b.classList.add('putar'); jalankan(true); });
    ui = Object.assign(p, { ringkas });
  }
  function baris(j, t, aksi) {
    return el('li', { class: j }, ikon(j === 'ok' ? 'cek' : j === 'info' ? 'info' : 'awas'), el('span', { class: 't' }, t),
      aksi ? el('button', { type: 'button', class: 'b', onclick: aksi.fn }, aksi.label) : null);
  }
  const chip = (ok, label) => el('span', { class: ok === true ? 'ok-t' : ok === null ? 'ket' : 'awas-t', style: 'display:inline-flex;gap:3px;align-items:center;font-weight:600' }, ikon(ok === true ? 'cek' : ok === null ? 'info' : 'awas'), label);
  function gambar() {
    if (!ui) return;
    const L = [];
    const a = hasil.pengkajian, b = hasil.pio;
    const perluCekA = a && a.catatan.length > 0;
    if (a) {
      L.push(baris(a.terisi === a.total ? 'ok' : 'awas', 'Pengkajian resep ' + a.terisi + '/' + a.total + (a.diisi ? ' (diisi ' + a.diisi + ')' : a.sudahLengkapAwal ? ' (sudah tersimpan)' : '')));
      if (a.tidakList.length) L.push(baris('info', 'Tidak: ' + a.tidakList.join(', ') + ' — pastikan sesuai telaah'));
      if (a.petugas) L.push(baris('ok', 'Pengkaji/pengambil/pengemas: ' + a.petugas));
      a.catatan.forEach((c) => L.push(baris(c.j, c.t)));
    } else L.push(baris('info', 'Menunggu form Pengkajian Resep…'));
    if (S.satuanOtomatis) {
      if (hasilSatuan.diisi) L.push(baris('ok', 'Satuan dari sediaan: ' + hasilSatuan.diisi + ' resep diisi'));
      if (hasilSatuan.belum.length) L.push(baris('awas', 'Satuan pilih manual: ' + hasilSatuan.belum.join(', ')));
    }
    if (b) {
      L.push(baris(b.terisi === b.total ? 'ok' : 'awas', 'Pemberi informasi obat ' + b.terisi + '/' + b.total + (b.diisi ? ' (diisi ' + b.diisi + ')' : b.sudahLengkapAwal ? ' (sudah tersimpan)' : '')));
      if (b.penyerah) L.push(baris('ok', 'Penyerah obat: ' + b.penyerah));
      L.push(baris(b.nama ? 'ok' : 'awas', b.nama ? 'Pasien/pendamping: ' + b.nama : 'Nama pasien/pendamping kosong'));
      if (b.hp !== null) L.push(baris(b.hp ? 'ok' : 'awas', b.hp ? 'No. HP terisi' + (b.sumberHp ? ' (dari ' + b.sumberHp + ')' : '') : 'No. HP kosong — tanyakan ke pasien'));
      L.push(b.ttdPasien ? baris('ok', 'TTD pasien/pendamping ada') : baris('awas', 'TTD pasien/pendamping belum', { label: 'Buka paraf', fn: () => keHalaman('parafPasien') }));
      b.catatan.forEach((c) => L.push(baris(c.j, c.t)));
      if (statusDiisi) L.push(baris('ok', 'Status Kunjungan: Selesai (tekan Simpan di Penerimaan Resep)'));
    } else L.push(baris('info', 'Menunggu form Pemberi Informasi Obat…'));
    ui.lembarBd.replaceChildren(el('ul', { class: 'daftar' }, L),
      el('div', { class: 'ket' }, 'Tidak menekan Simpan. Urutan: Simpan Pengkajian → Simpan PIO → Status & Simpan.'));
    ui.ringkas.replaceChildren(
      chip(a ? (a.terisi === a.total && !perluCekA) : null, 'Kaji'),
      chip(b ? b.terisi === b.total : null, 'PIO'),
      chip(b ? (b.ttdPasien && !!b.hp) : null, b && !b.ttdPasien ? 'TTD' : 'HP/TTD'));
    const beres = a && b && a.terisi === a.total && !perluCekA && b.terisi === b.total && b.ttdPasien && !!b.hp;   // maskot Apoteker (pengganti balon)
    ccpDok.tampil({ ruang: 'farmasi', keadaan: beres ? 'tidur' : 'siaga', judul: beres ? 'Kaji, PIO, HP/TTD lengkap' : 'Cek pasien ini', isi: 'Klik untuk rincian', klik: () => ui.bukaLembar() });
    // ada yang perlu perhatian (alergi) → buka rincian sekali
    if (perluCekA && !gambar.dibuka) { gambar.dibuka = true; ui.bukaLembar(true); }
  }

  let nomor = 0;
  function keHalaman(perintah, data = {}) {
    return new Promise((ok) => {
      const id = 'u' + (++nomor);
      const f = (e) => { if (e.source === window && e.data && e.data.cfKe === 'ekstensi-ubah' && e.data.id === id) { window.removeEventListener('message', f); ok(e.data.ok); } };
      window.addEventListener('message', f);
      window.postMessage(Object.assign({ cfKe: 'halaman-ubah', perintah, id }, data), '*');
      setTimeout(() => { window.removeEventListener('message', f); ok(false); }, 2000);
    });
  }

  async function jalankan(manual = false) {
    if (!S.aktif) return;
    if (!S.isiOtomatis && !manual) { gambar(); return; }
    await ingatParaf(document);
    const fa = document.querySelector('#PengkajianResep_tab form, #form-pengkajian-resep');
    const fb = document.querySelector('#PemberiInformasiObat_tab form, #form-pemberi-info');
    try {
      isiSatuan();
      if (fa) await isiPengkajian(fa);
      if (fb) await isiPio(fb);
      aturStatus();
    } catch (e) { CF.log('galat', 'isi', (e && e.stack || e).toString().slice(0, 300)); }
    gambar();
    const ringkas = [hasil.pengkajian && ('kaji ' + hasil.pengkajian.terisi + '/' + hasil.pengkajian.total), hasil.pio && ('pio ' + hasil.pio.terisi + '/' + hasil.pio.total), 'satuan ' + hasilSatuan.diisi + (hasilSatuan.belum.length ? ' (manual ' + hasilSatuan.belum.length + ')' : '')].filter(Boolean).join(' · ');
    if (ringkas !== jalankan.lalu) { jalankan.lalu = ringkas; CF.log('info', 'isi', 'Kunjungan ' + location.pathname.split('/').pop() + ': ' + ringkas); }
  }

  // form Pengkajian & PIO dimuat lewat ajax → tunggu
  let jeda;
  const pengamat = new MutationObserver(() => { clearTimeout(jeda); jeda = setTimeout(() => jalankan(), 150); });
  ['PengkajianResep_tab', 'PemberiInformasiObat_tab'].forEach((id) => { const n = document.getElementById(id); if (n) pengamat.observe(n, { childList: true, subtree: false }); });

  function hidupkan() { document.documentElement.classList.add('cf-aktif'); buatPanel(); jalankan(); }
  function matikan() { document.documentElement.classList.remove('cf-aktif'); if (ui) { ui.hapus(); ui = null; } }
  chrome.storage.onChanged.addListener(async (c) => {
    if (!c.fSetelan) return;
    const lama = S.aktif; S = await CF.setelan();
    if (S.aktif !== lama) (S.aktif ? hidupkan : matikan)();
  });
  if (S.aktif) hidupkan();
})();
