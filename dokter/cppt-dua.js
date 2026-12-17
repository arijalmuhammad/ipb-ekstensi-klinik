/* CPPT dokter "Dua kolom kerja" (desain 3.19.0, resep kartu & tab riwayat 3.35.0) — hanya susunan di layar Anda; data, nama isian, dan tombol C-CARE tidak berubah.
 *  - Banner pasien: nama, ALERGI (merah), jenis pasien, chip RM/umur/JK/jam; 8 ubin TTV (abnormal = kuning/merah + teks).
 *  - Kiri: kartu S·O (anamnesa, pemeriksaan fisik), A (diagnosa), P (tata laksana, pengobatan).
 *  - Kanan: resep obat + alat kesehatan + total harga, surat istirahat & lab, kartu Tindak lanjut.  Bilah Simpan selalu terlihat.
 *  - Pengobatan terisi otomatis dari resep (versi singkat) selama belum diketik sendiri.
 *  - Elemen C-CARE DIPINDAHKAN (bukan disalin) di dalam formulir yang sama → semua isian tetap terkirim saat Simpan.
 * Bisa dimatikan: tombol "Tampilan asli" di kepala pasien, atau Pengaturan → Tampilan → CPPT dua kolom. */
(() => {
  if (!/\/Ubah\/\d+/i.test(location.pathname) || window.__sjcDua) return; window.__sjcDua = true;
  const pane = document.getElementById('Pemeriksaan_tab'); if (!pane) return;
  const fh = pane.querySelector('.form-horizontal'), tabelDokter = pane.querySelector('table.table-bordered');
  if (!fh || !tabelDokter || !document.getElementById('AmnesaDokter')) return;
  const bersih = s => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const IK = {
    alergi: '<svg viewBox="0 0 24 24"><path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z"/></svg>',
    bawah: '<svg viewBox="0 0 24 24"><path d="M7.4 8.6L12 13.2l4.6-4.6L18 10l-6 6-6-6z"/></svg>',
    atas: '<svg viewBox="0 0 24 24"><path d="M7.4 15.4L12 10.8l4.6 4.6L18 14l-6-6-6 6z"/></svg>',
    tukar: '<svg viewBox="0 0 24 24"><path d="M6.99 11L3 15l3.99 4v-3H14v-2H6.99v-3zM21 9l-3.99-4v3H10v2h7.01v3L21 9z"/></svg>',
    tambah: '<svg viewBox="0 0 24 24"><path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/></svg>'
  };
  /* ---------- baca dari halaman (hanya untuk ditampilkan di layar ini) ---------- */
  const nilaiIdentitas = label => {
    const p = [...document.querySelectorAll('#IdentitasPasien_tab p.media-body, #IdentitasPasien_tab .text-bold')].find(e => bersih(e.textContent).replace(/\s*:$/, '') === label);
    const kol = p && (p.closest('[class*="col-md-"]') || p.parentElement), v = kol && kol.nextElementSibling;
    return v ? bersih(v.textContent).replace(/^:\s*/, '') : '';
  };
  const nilaiTtv = label => {
    const td = [...document.querySelectorAll('#PengkajianAwal_tab td, #PengkajianUlang_tab td')].find(e => bersih(e.textContent) === label);
    const tr = td && td.closest('tr'); if (!tr) return '';
    const inp = tr.querySelector('input:not([type=hidden]), textarea'); if (inp) return bersih(inp.value);
    return bersih(tr.cells[tr.cells.length - 1].textContent).replace(/^:\s*/, '');
  };
  /* isian TTV dokter sendiri (Sistole, Nadi, dst) — lebih bisa diandalkan daripada tab Pengkajian di atas,
     yang kadang belum terisi walau TTV dokter sudah ada; dipakai duluan, tab Pengkajian jadi cadangan. */
  const nilaiAsli = id => { const el = document.getElementById(id); return el && bersih(el.value) ? bersih(el.value) : ''; };
  const vital = (id, label) => nilaiAsli(id) || nilaiTtv(label);
  const angka = s => { const m = String(s || '').replace(',', '.').match(/\d+(\.\d+)?/); return m ? +m[0] : NaN; };
  const riwayatWaktu = () => {                                                   // tabel Riwayat Status Kunjungan: baris Waktu
    const tr = [...document.querySelectorAll('section.content table tr')].find(r => /^waktu$/i.test(bersih((r.cells[0] || {}).textContent)));
    if (!tr) return [];
    return [...tr.cells].slice(1).map(c => (bersih(c.textContent).match(/(\d{1,2})[.:](\d{2})/) || []).slice(1, 3).join('.'));
  };
  /* ---------- gaya (palet & komponen dari desain Arijal, jarak kelipatan 4 px) ---------- */
  const gaya = document.createElement('style'); gaya.id = 'sjc-dua-gaya';
  gaya.textContent = `
  @font-face{font-family:Inter;src:url(${chrome.runtime.getURL('ui/inter.woff2')}) format("woff2");font-weight:400 700}
  html[data-sjc-dua]{--d-bg:#eef3fb;--d-sub:#f6f9fe;--d-aks:#e6f0ff;--d-ok:#e7f7ef;--d-wrn:#fff6e5;--d-bhy:#fdecec;--d-p:#1d6fe8;--d-ph:#1559bf;--d-t:#142033;--d-tm:#5a6b85;--d-g:#dce5f2;--d-gk:#c3d2e8;--d-f:Inter,-apple-system,"Segoe UI",Roboto,sans-serif}
  html[data-sjc-dua] .content-wrapper{background:linear-gradient(180deg,#e7effc 0%,var(--d-bg) 260px,#f4f7fc 100%)}
  html[data-sjc-dua] .sjc-dua-sembunyi{display:none!important}
  html[data-sjc-dua] form:has(#Pemeriksaan_tab){font-family:var(--d-f);color:var(--d-t)}
  html[data-sjc-dua] .box:has(#Pemeriksaan_tab),html[data-sjc-dua] .card:has(#Pemeriksaan_tab){background:transparent;border:0;box-shadow:none}
  .sjc-kepala{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);gap:16px;align-items:center;margin:0 0 16px;padding:16px 20px;background:linear-gradient(135deg,#fff 0%,#f3f8ff 100%);border:1px solid var(--d-g);border-left:4px solid var(--d-p);border-radius:16px;box-shadow:0 6px 20px rgba(20,32,51,.05);font:14px/1.5 var(--d-f);color:var(--d-t)}
  .sjc-kepala .baris{display:flex;flex-wrap:wrap;align-items:center;gap:8px}.sjc-kepala .baris + .baris{margin-top:8px}
  .sjc-kepala .nm{margin:0;font-size:20px;font-weight:700;line-height:1.3}
  .sjc-lencana{display:inline-flex;align-items:center;gap:4px;height:24px;padding:0 12px;border-radius:999px;font-size:12px;font-weight:600;white-space:nowrap;background:var(--d-aks);color:var(--d-p)}
  .sjc-lencana.bahaya{background:var(--d-bhy);color:#b91c1c}.sjc-lencana.netral{background:var(--d-sub);color:var(--d-tm)}.sjc-lencana.awas{background:var(--d-wrn);color:#b45309}
  .sjc-chip{display:inline-flex;align-items:center;gap:4px;height:24px;padding:0 12px;border:1px solid var(--d-g);border-radius:999px;background:var(--d-sub);font-size:12.5px;color:var(--d-tm);white-space:nowrap;font-variant-numeric:tabular-nums}.sjc-chip b{color:var(--d-t);font-weight:600}
  .sjc-kepala svg,.sjc-blok svg,.sjc-bilah svg{width:16px;height:16px;fill:currentColor;flex:none}
  .sjc-kepala .tautan{display:inline-flex;align-items:center;gap:4px;height:32px;padding:0;border:0;background:none;color:var(--d-p);font:600 13px var(--d-f);cursor:pointer}
  .sjc-kepala .tautan + .tautan{margin-left:16px}
  .sjc-kepala button:focus-visible,.sjc-blok button:focus-visible,.sjc-bilah button:focus-visible,.sjc-bilah a:focus-visible{outline:2px solid var(--d-p);outline-offset:2px}
  .sjc-ttv{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
  .sjc-ttv div{min-width:0;padding:8px 12px;background:#fff;border:1px solid var(--d-g);border-radius:12px}
  .sjc-ttv small{display:block;font-size:11px;text-transform:uppercase;letter-spacing:.04em;color:var(--d-tm);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .sjc-ttv b{font-size:15px;font-weight:700;font-variant-numeric:tabular-nums;white-space:nowrap}
  .sjc-ttv em{font-style:normal;font-weight:700;text-transform:none}
  .sjc-ttv .kuning{background:var(--d-wrn);border-color:#f6d594}.sjc-ttv .kuning b,.sjc-ttv .kuning em{color:#b45309}
  .sjc-ttv .merah{background:var(--d-bhy);border-color:#f3b4b4}.sjc-ttv .merah b,.sjc-ttv .merah em{color:#b91c1c}
  /* tab tahap C-CARE → tombol pil */
  html[data-sjc-dua] .card-header:has(> .nav-tabs a[href="#Pemeriksaan_tab"]){background:none;border:0;padding:0 0 16px!important}
  html[data-sjc-dua] .nav-tabs:has(a[href="#Pemeriksaan_tab"]){display:flex;flex-wrap:wrap;gap:8px;border:0}
  html[data-sjc-dua] .nav-tabs:has(a[href="#Pemeriksaan_tab"]) > li{float:none;margin:0}
  html[data-sjc-dua] .nav-tabs:has(a[href="#Pemeriksaan_tab"]) > li > a{display:flex;align-items:center;height:40px;margin:0;padding:0 16px;border:1px solid var(--d-g)!important;border-radius:12px;background:var(--d-sub);color:var(--d-tm);font:600 13px var(--d-f);text-transform:none}
  html[data-sjc-dua] .nav-tabs:has(a[href="#Pemeriksaan_tab"]) > li > a strong{display:inline-block;font-weight:600;text-transform:lowercase}
  html[data-sjc-dua] .nav-tabs:has(a[href="#Pemeriksaan_tab"]) > li > a strong::first-letter{text-transform:uppercase}
  html[data-sjc-dua] .nav-tabs:has(a[href="#Pemeriksaan_tab"]) > li > a:hover{border-color:var(--d-p)!important;color:var(--d-p)}
  html[data-sjc-dua] .nav-tabs:has(a[href="#Pemeriksaan_tab"]) > li > a.active,html[data-sjc-dua] .nav-tabs:has(a[href="#Pemeriksaan_tab"]) > li.active > a{background:var(--d-p);border-color:var(--d-p)!important;color:#fff}
  html[data-sjc-dua] .sjc-draf-info{gap:12px;margin:0 0 16px;padding:12px 16px;background:var(--d-wrn);border-color:#f6d594;border-radius:12px;font:13px/1.5 var(--d-f);color:var(--d-t)}
  html[data-sjc-dua] .sjc-draf-info button{height:32px;padding:0 12px;border-color:var(--d-gk);font:600 13px var(--d-f)}
  html[data-sjc-dua] #Pemeriksaan_tab > .box-body{padding:0}
  .sjc-dua{display:grid;grid-template-columns:minmax(0,2fr) minmax(320px,1fr);gap:20px;align-items:start;font:14px/1.5 var(--d-f);color:var(--d-t)}
  .sjc-dua > *{min-width:0;display:flex;flex-direction:column;gap:16px}
  .sjc-dua .form-group{margin-left:0!important;margin-right:0!important}
  .sjc-dua [class*="col-md-"]{width:100%!important;max-width:100%!important;flex:0 0 100%!important;float:none!important;padding-left:0!important;padding-right:0!important}
  .sjc-blok{min-width:0;background:#fff;border:1px solid var(--d-g);border-radius:16px;box-shadow:0 6px 20px rgba(20,32,51,.05);padding:20px}
  .sjc-blok > h3{display:flex;align-items:center;gap:8px;margin:0 0 16px;padding-bottom:12px;border-bottom:1px solid var(--d-g);font:700 16px/1.3 var(--d-f);color:var(--d-t);letter-spacing:0;text-transform:none}
  .sjc-blok > h3 .sjc-lencana{height:24px;padding:0 8px}
  .sjc-dua .form-control{height:40px;border:1px solid var(--d-gk);border-radius:8px;background:#fff;color:var(--d-t);font:13.5px var(--d-f);padding:8px 12px;box-shadow:none}
  .sjc-dua textarea.form-control{height:auto;min-height:88px;line-height:1.5}
  .sjc-dua .form-control:focus{border-color:var(--d-p);box-shadow:0 0 0 3px rgba(29,111,232,.14);outline:0}
  .sjc-dua .select2-container .select2-selection{min-height:40px;border:1px solid var(--d-gk)!important;border-radius:8px!important}
  .sjc-dua .select2-container{max-width:100%!important;min-width:0!important}.sjc-dua .select2-selection__rendered{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  /* kiri: tabel isian dokter → kisi label-di-atas (6 kolom: penuh / setengah / sepertiga) */
  .sjc-dua-kiri table.table-bordered{display:block;border:0;margin:0}
  .sjc-dua-kiri table.table-bordered > tbody{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:16px}
  .sjc-dua-kiri table.table-bordered > tbody > tr{display:flex;flex-direction:column;gap:4px;grid-column:1/-1;min-width:0}
  .sjc-dua-kiri table.table-bordered > tbody > tr.sjc-setengah{grid-column:span 3}.sjc-dua-kiri table.table-bordered > tbody > tr.sjc-sepertiga{grid-column:span 2}
  .sjc-dua-kiri table.table-bordered > tbody > tr > td,.sjc-dua-kiri table.table-bordered > tbody > tr > th{display:block;width:auto!important;border:0!important;padding:0!important;background:none!important}
  .sjc-dua-kiri table.table-bordered > tbody > tr > td.text-bold{font-size:13px;font-weight:600;color:var(--d-t)}
  .sjc-dua-kiri table.table-bordered > tbody > tr:has(#IsCito){flex-direction:row;align-items:center;gap:8px}
  .sjc-dua .media-right{display:none}
  /* kartu A: Kode ICD-10 | Diagnosa berdampingan, diagnosa cepat di bawahnya; Cito di judul kartu S·O (desain artefak) */
  .sjc-blok[data-b=a] tr:has(#KodePenyakit) > td:first-child{font-size:0!important}.sjc-blok[data-b=a] tr:has(#KodePenyakit) > td:first-child::before{content:"Kode ICD-10 ";font-size:13px}
  .sjc-blok[data-b=a] tr:has(#KodePenyakit) > td:first-child .text-red{font-size:13px}
  .sjc-blok[data-b=a] > .sjc-fav{margin-top:16px}
  .sjc-blok > h3 .sjc-cito{margin:0 0 0 auto;border:0}.sjc-cito tr{display:flex;flex-direction:row-reverse;align-items:center;gap:8px}
  .sjc-cito td{display:block;padding:0!important;border:0!important;font:600 13px var(--d-f)}.sjc-cito input{width:16px;height:16px;margin:0}
  .sjc-blok[data-b=lain]{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;align-items:start}.sjc-blok[data-b=lain] > h3{grid-column:1/-1;margin:0}
  .sjc-blok[data-b=lain] > .form-group{margin:0!important}
  .sjc-blok[data-b=lain] .btn-warning{width:100%;justify-content:center;background:#fff;border:1px solid var(--d-gk);color:var(--d-t)}.sjc-blok[data-b=lain] .btn-warning:hover{background:var(--d-sub)}
  .sjc-riwayat{margin:0 0 16px;font:14px/1.5 var(--d-f);color:var(--d-t);overflow-x:auto}.sjc-riwayat > .tab-pane{display:block!important;opacity:1!important}
  .sjc-blok[data-b=lain] .btn{display:inline-flex;align-items:center;height:40px;padding:0 16px;border-radius:8px;font:600 13px var(--d-f)}
  .sjc-dua-kiri table.table-bordered > thead,.sjc-dua-kiri table.table-bordered > tbody > tr:has(> th){display:none}   /* judul "ISIAN DOKTER" saja; baris isian tidak pernah disembunyikan */
  /* kanan: resep obat & alkes jadi kartu per item — kisi 12 kolom, label di atas (desain artefak, 3.35.0) */
  .sjc-dua-kanan table.table-bordered:has(#GrupResep),.sjc-dua-kanan table.table-bordered:has(#GrupResepAlkes){display:block;border:0;margin:0}
  .sjc-dua-kanan table:has(#GrupResep) > thead,.sjc-dua-kanan table:has(#GrupResepAlkes) > thead{display:none}   /* judul & +/− diganti judul kartu + tombol "Tambah obat/alkes" */
  .sjc-blok > h3 small,.sjc-subjudul small{font-size:12px;font-weight:600;color:var(--d-tm)}
  .sjc-blok[data-b=resep] > h3 .sjc-slot{margin:0 0 0 auto}.sjc-blok[data-b=resep] > h3 .sjc-slot .l{display:none}
  .sjc-subjudul{display:flex;align-items:center;gap:8px;margin:20px 0 12px;padding-top:16px;border-top:1px solid var(--d-g);font:700 14px var(--d-f);color:var(--d-t)}
  .sjc-tambah{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;height:40px;margin:12px 0 0;border:1px solid var(--d-gk);border-radius:8px;background:#fff;color:var(--d-t);font:600 13px var(--d-f);cursor:pointer}
  .sjc-tambah:hover{background:var(--d-sub)}.sjc-tambah:focus-visible{outline:2px solid var(--d-p);outline-offset:2px}.sjc-tambah svg{width:16px;height:16px;fill:currentColor}
  .sjc-dua-kanan #GrupResep,.sjc-dua-kanan #GrupResepAlkes{display:flex;flex-direction:column;gap:12px;counter-reset:rx}
  .sjc-dua-kanan #GrupResep > tr.sjc-rx-tutup{display:none!important}
  .sjc-dua-kanan :is(#GrupResep,#GrupResepAlkes) > tr:has(> td > table.no-border){position:relative;display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:12px;align-items:end;padding:16px;background:var(--d-sub);border:1px solid var(--d-g);border-radius:12px;counter-increment:rx}
  .sjc-dua-kanan :is(#ResepKosong,#ResepAlkesKosong){display:block;padding:12px 16px;color:var(--d-tm);background:#fff;border:1px dashed var(--d-g);border-radius:12px}
  .sjc-dua-kanan :is(#GrupResep,#GrupResepAlkes) > tr > td{padding:0!important;border:0!important;background:none!important;width:auto!important}
  .sjc-dua-kanan :is(#GrupResep,#GrupResepAlkes) > tr:has(> td > table.no-border) > td:first-child{grid-column:1/-1;grid-row:1;display:flex;align-items:center;gap:8px;min-height:32px;font-size:0!important;text-align:left!important}
  .sjc-dua-kanan #GrupResep > tr:has(> td > table.no-border) > td:first-child::before{content:"Obat " counter(rx);font:700 14px var(--d-f);color:var(--d-p)}
  .sjc-dua-kanan #GrupResepAlkes > tr:has(> td > table.no-border) > td:first-child::before{content:"Alkes " counter(rx);font:700 14px var(--d-f);color:var(--d-p)}
  .sjc-dua-kanan :is(#GrupResep,#GrupResepAlkes) > tr > td:first-child > button{position:absolute;top:16px;right:16px;margin:0;font-size:13px}
  .sjc-dua-kanan :is(#GrupResep,#GrupResepAlkes) > tr > td:nth-child(2),.sjc-dua-kanan :is(#GrupResep,#GrupResepAlkes) > tr > td > table.no-border,.sjc-dua-kanan :is(#GrupResep,#GrupResepAlkes) > tr > td > table.no-border > tbody{display:contents}
  .sjc-dua-kanan :is(#GrupResep,#GrupResepAlkes) > tr > td > table.no-border > tbody > tr{display:flex!important;flex-direction:column;gap:4px;grid-column:1/-1;min-width:0}
  .sjc-dua-kanan :is(#GrupResep,#GrupResepAlkes) > tr > td > table.no-border > tbody > tr > td{display:block;padding:0!important;border:0!important;width:auto!important;background:none!important}
  .sjc-dua-kanan :is(#GrupResep,#GrupResepAlkes) > tr > td > table.no-border > tbody > tr > td:first-child{font:600 13px var(--d-f);color:var(--d-t)}.sjc-dua-kanan :is(#GrupResep,#GrupResepAlkes) > tr > td > table.no-border > tbody > tr > td:first-child p{margin:0}
  .sjc-dua-kanan :is(#GrupResep,#GrupResepAlkes) .media-right{display:none}
  .sjc-dua-kanan #GrupResep > tr > td > table.no-border > tbody > tr:has([id^="isRacikan_"]){grid-row:1;grid-column:5/-1;justify-self:end;align-self:center;margin-right:44px;flex-direction:row}
  .sjc-dua-kanan #GrupResep > tr > td > table.no-border > tbody > tr:has([id^="isRacikan_"]) > td:first-child{display:none}
  .sjc-dua-kanan #GrupResep > tr > td > table.no-border > tbody > tr:has([id^="isRacikan_"]) > td:last-child{display:inline-flex;align-items:center;gap:4px 12px;height:32px;padding:0 12px!important;border-radius:8px;background:var(--d-bg)!important;font:600 12px var(--d-f);white-space:nowrap}
  .sjc-dua-kanan #GrupResep > tr > td > table.no-border > tbody > tr:has([id^="isRacikan_"]) label{display:inline-flex;align-items:center;gap:4px;margin:0}
  .sjc-dua-kanan #GrupResep > tr > td > table.no-border > tbody > tr:has([id^="obat_"]){grid-column:span 8}
  .sjc-dua-kanan #GrupResep > tr:has([id^="isRacikan_"]:checked) > td > table.no-border > tbody > tr:has([id^="obat_"]){grid-column:1/-1}
  .sjc-dua-kanan [id^="divRacikan_"] table tr > td:nth-child(4){display:none}
  .sjc-dua-kanan #GrupResep > tr > td > table.no-border > tbody > tr:has([id^="jumlah_obat_"]),.sjc-dua-kanan #GrupResepAlkes > tr > td > table.no-border > tbody > tr:has([id$="__JumlahAlatKesehatan"]){grid-column:span 4}
  .sjc-dua-kanan #GrupResepAlkes > tr > td > table.no-border > tbody > tr:has([id^="alkes_"]){grid-column:span 8}
  .sjc-dua-kanan #GrupResep > tr > td > table.no-border > tbody > tr:has([id^="total_harga_obat_"]),.sjc-dua-kanan #GrupResep > tr > td > table.no-border > tbody > tr:has([id^="harga_satuan_obat_"]){display:none!important}
  .sjc-dua-kanan #GrupResep > tr > td > table.no-border > tbody > tr:has([id*="__IntensitasDosis"]){display:grid!important;grid-template-columns:64px 16px 64px minmax(0,1fr);gap:4px;align-items:center}
  .sjc-dua-kanan #GrupResep > tr > td > table.no-border > tbody > tr:has([id*="__IntensitasDosis"]) > td:first-child{grid-column:1/-1}.sjc-dua-kanan #GrupResep > tr > td > table.no-border > tbody > tr:has([id*="__IntensitasDosis"]) > td:nth-child(3){text-align:center;color:var(--d-tm)}
  .sjc-dua-kanan #GrupResep > tr > td > table.no-border > tbody > tr:has([name$="IsSebelumMakan"]),.sjc-dua-kanan #GrupResep > tr > td > table.no-border > tbody > tr:has([id*="__Keterangan"]){grid-column:span 6}
  .sjc-dua-kanan #GrupResep > tr > td > table.no-border > tbody > tr:has([name$="IsSebelumMakan"]) > td:first-child::before{content:"Waktu"}
  .sjc-dua-kanan #GrupResep > tr > td > table.no-border > tbody > tr:has([name$="IsSebelumMakan"]) > td:last-child{display:flex!important;flex-wrap:wrap;align-items:center;gap:4px 12px;min-height:40px;padding:0 12px!important;border:1px solid var(--d-gk)!important;border-radius:8px;background:#fff!important;font-size:13px;line-height:1.3}
  .sjc-dua-kanan #GrupResep > tr > td > table.no-border > tbody > tr:has([name$="IsSebelumMakan"]) > td:last-child label,.sjc-dua-kanan #GrupResep > tr > td > table.no-border > tbody > tr:has([name$="IsSebelumMakan"]) > td:last-child .sjc-waktu-opsi{display:inline-flex;align-items:center;gap:4px;white-space:nowrap;margin:0}
  .sjc-dua-kanan #GrupResep .sjc-waktu-teks{display:none}
  .sjc-dua-kanan #GrupResep .sjc-memori-ket{flex-basis:100%;margin-top:4px}
  .sjc-dua-kanan #GrupResep table.no-border table{width:100%;margin:0}.sjc-dua-kanan #GrupResep table.no-border table td{padding:4px!important;border:0!important;vertical-align:middle}
  .sjc-dua-kanan :is(#GrupResep,#GrupResepAlkes) span.select2-container{max-width:100%!important;width:100%!important}   /* cppt-resep.js memaku Satuan 170px: di kartu sempit keluar garis */
  .sjc-dua-kanan tfoot{display:block;margin-top:12px}.sjc-dua-kanan tfoot > tr{display:flex}.sjc-dua-kanan tfoot > tr:last-child{display:none}   /* baris judul ganda di bawah */
  .sjc-dua-kanan tfoot > tr > td{flex:1;padding:0!important;border:0!important;background:none!important}
  .sjc-dua-kanan tfoot td.h4{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:0;padding:12px 16px!important;background:var(--d-aks)!important;border:1px solid #bfd7ff!important;border-radius:12px;font:700 14px var(--d-f);text-align:left!important}
  .sjc-dua-kanan #total-harga-semua-obat{font-size:16px;color:var(--d-p);font-variant-numeric:tabular-nums}
  /* kartu Tindak lanjut */
  .sjc-tl{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
  .sjc-tl button,.sjc-tl .sjc-pop-wadah > button{display:flex;align-items:center;width:100%;height:44px;padding:0 12px;border:1px solid var(--d-g);border-radius:8px;background:var(--d-sub);color:var(--d-t);font:600 13px var(--d-f);text-align:left;cursor:pointer}
  .sjc-tl button:hover{border-color:var(--d-p);color:var(--d-p)}
  .sjc-tl button[aria-pressed=true]{background:var(--d-aks);border-color:var(--d-p);color:var(--d-p)}
  .sjc-st{margin-top:12px}.sjc-st > span{display:block;margin-bottom:4px;font-size:13px;font-weight:600}
  .sjc-seg{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px;height:40px;padding:4px;border-radius:8px;background:var(--d-bg)}
  .sjc-seg button{border:0;border-radius:4px;background:transparent;color:var(--d-tm);font:600 13px var(--d-f);cursor:pointer}
  .sjc-seg button[aria-pressed=true]{background:#fff;color:var(--d-p);box-shadow:0 1px 4px rgba(20,32,51,.1)}
  .sjc-seg button.kurang[aria-pressed=true]{color:#b45309}
  .sjc-pop-wadah{position:relative;display:block}
  .sjc-pop{position:absolute;right:0;top:calc(100% + 8px);z-index:1030;width:min(560px,90vw);max-height:70vh;overflow:auto;padding:16px;background:#fff;border:1px solid var(--d-g);border-radius:16px;box-shadow:0 12px 28px rgba(20,32,51,.1);text-align:left}
  .sjc-pop h4{margin:0 0 8px;font:700 15px var(--d-f)}
  .sjc-pop .sp{display:grid;grid-template-columns:repeat(auto-fill,minmax(128px,1fr));gap:8px;margin:0 0 12px}
  .sjc-pop .sp button{height:32px;padding:0 12px;border:1px solid var(--d-g);border-radius:8px;background:#fff;color:var(--d-t);font:600 13px var(--d-f);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer}
  .sjc-pop .sp button[aria-pressed=true]{border-color:var(--d-p);background:var(--d-aks);color:var(--d-p)}
  .sjc-pop .isi{border-top:1px solid var(--d-g);padding-top:8px}
  .sjc-pop .isi .form-group{margin:0 0 8px!important;display:block}.sjc-pop .isi [class*="col-md-"]{width:100%!important;padding:0!important;float:none!important}
  .sjc-pop .kaki{display:flex;justify-content:flex-end}.sjc-pop .kaki button{height:32px;padding:0 12px;border:1px solid var(--d-gk);border-radius:8px;background:#fff;font:600 13px var(--d-f);cursor:pointer}
  /* bilah bawah (ikut bergulir) */
  html[data-sjc-dua] form .box-footer:has(#btn-simpan){display:none}
  .sjc-bilah{position:sticky;bottom:0;z-index:1010;display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:16px;padding:12px 16px;background:rgba(255,255,255,.94);backdrop-filter:blur(10px);border:1px solid var(--d-g);border-radius:16px;box-shadow:0 12px 28px rgba(20,32,51,.1);font:14px var(--d-f);color:var(--d-t)}
  .sjc-bilah button,.sjc-bilah a.kembali{display:inline-flex;align-items:center;justify-content:center;gap:8px;height:40px;padding:0 16px;border:1px solid var(--d-gk);border-radius:8px;background:#fff;color:var(--d-t);font:600 13px var(--d-f);cursor:pointer;white-space:nowrap;text-decoration:none}
  .sjc-bilah button:hover,.sjc-bilah a.kembali:hover{background:var(--d-sub);color:var(--d-t)}
  .sjc-bilah .wajib{background:var(--d-wrn);border-color:#f6d594;color:#b45309}.sjc-bilah .wajib.lengkap{background:var(--d-ok);border-color:#b7e4c9;color:#15803d;cursor:default}
  .sjc-bilah .spasi{flex:1}.sjc-bilah .petunjuk{font-size:12px;color:var(--d-tm)}
  .sjc-bilah button.utama{height:44px;padding:0 24px;border-color:var(--d-p);background:var(--d-p);color:#fff}.sjc-bilah button.utama:hover{background:var(--d-ph);color:#fff}
  .sjc-sorot{outline:3px solid #f6d594!important;outline-offset:2px;transition:outline-color .2s}
  /* 3.35.0: penyamaan dengan artefak desain — kepala halaman, label, segmen, lencana */
  html[data-sjc-dua] section.content > h2,html[data-sjc-dua] section.content > ul.breadcrumb{display:none}
  .sjc-atas{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:0 0 16px;font:14px var(--d-f);color:var(--d-tm)}
  .sjc-atas nav{display:flex;align-items:center;gap:8px;min-width:0}.sjc-atas nav b{color:var(--d-t);font-weight:600}.sjc-atas .spasi{flex:1}
  .sjc-atas li.sjc-fm{margin:0;padding:0}.sjc-atas .asli svg{width:16px;height:16px;fill:currentColor}
  .sjc-atas li.sjc-fm > button,.sjc-atas .asli{display:inline-flex;align-items:center;gap:8px;height:40px;white-space:nowrap;min-height:40px;padding:0 16px;border:1px solid var(--d-gk);border-radius:8px;background:#fff;color:var(--d-t);font:600 14px var(--d-f);cursor:pointer}
  .sjc-atas li.sjc-fm > button:hover,.sjc-atas .asli:hover{background:var(--d-sub)}.sjc-atas .asli:focus-visible{outline:2px solid var(--d-p);outline-offset:2px}
  html[data-sjc-dua] .nav-tabs a[href="#PengkajianUlang_tab"] strong{font-size:0}html[data-sjc-dua] .nav-tabs a[href="#PengkajianUlang_tab"] strong::after{content:"Pengkajian ulang";font-size:13px;text-transform:none}
  .sjc-dua-kiri table.table-bordered > tbody > tr > td.text-bold,.sjc-dua-kanan :is(#GrupResep,#GrupResepAlkes) > tr > td > table.no-border > tbody > tr > td:first-child{font-size:14px!important}
  .sjc-dua .form-control{font-size:14px}
  .sjc-dua-kiri tr:has(#AmnesaDokter){display:grid!important;grid-template-columns:minmax(0,1fr) auto;align-items:end;gap:4px 8px}
  .sjc-dua-kiri tr:has(#AmnesaDokter) > td:has(#AmnesaDokter){display:contents!important}.sjc-dua-kiri tr:has(#AmnesaDokter) > td:has(#AmnesaDokter) > :not(.isi-cepat-alat){grid-column:1/-1}
  .sjc-dua-kiri tr:has(#AmnesaDokter) > td.text-bold{grid-column:1;grid-row:1}.sjc-dua-kiri tr:has(#AmnesaDokter) .isi-cepat-alat{grid-column:2;grid-row:1}
  .sjc-blok > h3 .kanan{margin-left:auto}.sjc-lencana[hidden]{display:none!important}
  .sjc-dua-kiri tr:has(#Pengobatan) > td.text-bold{display:flex!important;align-items:center;justify-content:space-between;gap:8px}.sjc-oto{height:24px}
  .sjc-blok[data-b=resep] > .sjc-slot{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:0 0 16px;padding:0 0 16px;border-bottom:1px solid var(--d-g)}
  .sjc-blok[data-b=resep] > .sjc-slot .l{display:none}.sjc-blok[data-b=resep] > .sjc-slot [data-m=simpan]{order:2}.sjc-blok[data-b=resep] > .sjc-slot > *:not(button){order:3}
  .sjc-blok[data-b=resep] > .sjc-slot > button{height:32px;padding:0 12px;border:1px solid var(--d-gk);border-radius:8px;background:#fff;color:var(--d-t);font:600 13px var(--d-f)}
  .sjc-dua-kanan #GrupResep > tr > td > table.no-border > tbody > tr:has([id^="isRacikan_"]) > td:last-child{gap:4px!important;padding:4px!important;font-size:0!important}
  .sjc-dua-kanan #GrupResep [id^="isRacikan_"],.sjc-dua-kanan #GrupResep tr:has([id^="isRacikan_"]) input[type=radio]{appearance:none;-webkit-appearance:none;display:inline-flex;align-items:center;width:auto;height:24px;margin:0;padding:0 12px;border-radius:4px;background:transparent;cursor:pointer}
  .sjc-dua-kanan #GrupResep tr:has([id^="isRacikan_"]) input[type=radio]::after{content:"Non racikan";font:600 12px var(--d-f);color:var(--d-tm)}
  .sjc-dua-kanan #GrupResep tr:has([id^="isRacikan_"]) input[type=radio][id^="isRacikan_"]::after{content:"Racikan"}
  .sjc-dua-kanan #GrupResep tr:has([id^="isRacikan_"]) input[type=radio]:checked{background:#fff;box-shadow:0 1px 4px rgba(20,32,51,.1)}.sjc-dua-kanan #GrupResep tr:has([id^="isRacikan_"]) input[type=radio]:checked::after{color:var(--d-p)}
  .sjc-dua-kanan #GrupResep tr:has([id^="isRacikan_"]) input[type=radio]:focus-visible{outline:2px solid var(--d-p)}
  .sjc-dua-kanan #GrupResep > tr > td > table.no-border > tbody > tr:has([id^="jumlah_obat_"]) > td:first-child > *{display:none}.sjc-dua-kanan #GrupResep > tr > td > table.no-border > tbody > tr:has([id^="jumlah_obat_"]) > td:first-child::before{content:"Jumlah"}
  .sjc-dua-kanan :is([id^="jumlah_obat_"],[id$="__JumlahAlatKesehatan"]){text-align:right}
  .sjc-dua-kanan #GrupResep > tr > td > table.no-border > tbody > tr:has([name$="IsSebelumMakan"]) > td:last-child{display:grid!important;grid-template-columns:1fr 1fr;gap:4px!important;height:40px;padding:4px!important;border:0!important;background:var(--d-bg)!important}
  .sjc-dua-kanan #GrupResep > tr > td > table.no-border > tbody > tr:has([name$="IsSebelumMakan"]) .sjc-waktu-opsi{position:relative;justify-content:center;border-radius:4px;font:600 13px var(--d-f);color:var(--d-tm)}
  .sjc-dua-kanan #GrupResep > tr > td > table.no-border > tbody > tr:has([name$="IsSebelumMakan"]) .sjc-waktu-opsi input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer}
  .sjc-dua-kanan #GrupResep > tr > td > table.no-border > tbody > tr:has([name$="IsSebelumMakan"]) .sjc-waktu-opsi:has(input:checked){background:#fff;color:var(--d-p);box-shadow:0 1px 4px rgba(20,32,51,.1)}
  .sjc-dua-kanan #GrupResep > tr > td > table.no-border > tbody > tr:has([name$="IsSebelumMakan"]) .sjc-waktu-opsi:has(input:focus-visible){outline:2px solid var(--d-p)}
  .sjc-dua-kanan tfoot td.h4{font-size:0!important}.sjc-dua-kanan tfoot td.h4::before{content:"Total harga obat";font:700 14px var(--d-f)}.sjc-dua-kanan #total-harga-semua-obat::before{content:"Rp "}
  .sjc-dua-kanan :is(#ResepKosong,#ResepAlkesKosong){display:none!important}
  .sjc-blok[data-b=lain] a.btn-warning{display:flex;align-items:center;justify-content:center;width:100%;height:40px;padding:0 16px;background:#fff!important;border:1px solid var(--d-gk)!important;border-radius:8px;color:var(--d-t)!important;font:600 14px var(--d-f);text-transform:none}
  .sjc-blok[data-b=lain] a.btn-warning:hover{background:var(--d-sub)!important}
  .sjc-blok[data-b=tlk] .sjc-st{display:block;flex-basis:auto;color:var(--d-t)}.sjc-blok[data-b=tlk] .sjc-st > span{display:block;margin-bottom:4px;font-size:14px}
  @media (max-width:680px){.sjc-atas nav{flex:1 1 100%}}
  @media (max-width:1024px){.sjc-kepala,.sjc-dua{grid-template-columns:1fr}}
  @media (max-width:680px){.sjc-blok[data-b=lain]{grid-template-columns:1fr}.sjc-dua-kiri table.table-bordered > tbody > tr.sjc-setengah,.sjc-dua-kiri table.table-bordered > tbody > tr.sjc-sepertiga{grid-column:1/-1}.sjc-ttv{grid-template-columns:repeat(2,minmax(0,1fr))}.sjc-blok{padding:16px}.sjc-bilah .petunjuk,.sjc-bilah a.kembali{display:none}.sjc-bilah .utama{flex:1 1 100%}}`;
  /* ---------- susun ---------- */
  let atas = null, kepala = null, kotak = null, asal = [], terbuka = false, aktif = false, klip = [], ekstra = [];   // ekstra: elemen buatan di dalam elemen C-CARE, dibuang saat lepas
  const pindah = (el, ke) => { if (!el) return; asal.push([el, el.parentNode, el.nextSibling]); ke.appendChild(el); };
  const barisDengan = sel => { const e = pane.querySelector(sel); return e && e.closest('tr'); };
  function bangunKepala() {
    const nama = nilaiIdentitas('Nama Pasien'), rm = nilaiIdentitas('Nomor RM'), umur = nilaiIdentitas('Umur').replace(/(\d+)\s*Tahun\s*(\d+)\s*Bulan.*/i, '$1 th $2 bln'),
      jk = nilaiIdentitas('Jenis Kelamin'), jp = nilaiIdentitas('Jenis Pasien'), al = nilaiIdentitas('Riwayat Alergi Obat') || nilaiTtv('Riwayat Alergi Obat'),
      /* "11 Juli 2007" → "11 Jul 2007", seirama dengan pemendekan umur di atas */
      tgl = nilaiIdentitas('Tanggal Lahir').replace(/\b(Jan|Feb|Mar|Apr|Mei|Jun|Jul|Agu|Sep|Okt|Nov|Des)\w*/i, '$1');
    const adaAlergi = al && !/^(-|tidak( ada)?|tdk|disangkal|negatif|nihil|\(-\))$/i.test(al);
    const w = riwayatWaktu();
    kepala = document.createElement('section'); kepala.className = 'sjc-kepala'; kepala.setAttribute('aria-label', 'Pasien');
    const chip = (l, v) => v ? `<span class="sjc-chip">${l ? esc(l) + ' ' : ''}<b>${esc(v)}</b></span>` : '';
    kepala.innerHTML = `<div><div class="baris"><h2 class="nm"></h2><span class="sjc-lencana${adaAlergi ? ' bahaya' : ' netral'}">${adaAlergi ? IK.alergi : ''}<span class="al"></span></span>${jp ? `<span class="sjc-lencana">${esc(jp)}</span>` : ''}</div>
      <div class="baris">${chip('RM', rm)}${umur ? `<span class="sjc-chip">${esc(umur)}</span>` : ''}${tgl ? `<span class="sjc-chip">${esc(tgl)}</span>` : ''}${jk ? `<span class="sjc-chip">${esc(jk)}</span>` : ''}${chip('Daftar', w[0] || '—')}${chip('Perawat', w[1] || '—')}</div>
      <div class="baris" style="gap:0"><button type="button" class="tautan" data-a="identitas" aria-expanded="false" title="Identitas lengkap &amp; riwayat status kunjungan (waktu &amp; PIC tiap tahap)">Detail pasien &amp; riwayat kunjungan ${IK.bawah}</button></div></div>`;
    kepala.querySelector('.nm').textContent = nama || 'Pasien';
    if (nama) document.title = nama;          // nama pasien di judul tab — mudah dibedakan saat banyak tab CPPT terbuka
    kepala.querySelector('.al').textContent = adaAlergi ? 'Alergi: ' + al : 'Tidak ada alergi tercatat';
    kepala.addEventListener('click', e => {
      const b = e.target.closest('button[data-a]'); if (!b) return;
      tutupRiw(); terbuka = !terbuka; kartuAtas().forEach(k => k.classList.toggle('sjc-dua-sembunyi', !terbuka));
      b.setAttribute('aria-expanded', String(terbuka)); b.innerHTML = 'Detail pasien &amp; riwayat kunjungan ' + (terbuka ? IK.atas : IK.bawah);
    });
    const ttvData = [
      ['TD', (() => { const s = angka(vital('Sistole', 'Sistole')), d = angka(vital('Diastole', 'Diastole')); return isNaN(s) ? null : { v: `${s}/${isNaN(d) ? '–' : d}`, k: s >= 180 || d >= 110 ? 'merah' : s >= 140 || d >= 90 ? 'kuning' : '', t: s >= 180 || d >= 110 ? 'krisis' : 'tinggi' }; })()],
      ['Nadi', (() => { const n = angka(vital('Nadi', 'Nadi')); return isNaN(n) ? null : { v: n, k: n > 130 || n < 50 ? 'merah' : n > 100 || n < 60 ? 'kuning' : '', t: n > 100 ? 'cepat' : 'lambat' }; })()],
      ['RR', (() => { const n = angka(vital('Respirasi', 'Respirasi')); return isNaN(n) ? null : { v: n, k: n > 30 || n < 10 ? 'merah' : n > 24 || n < 12 ? 'kuning' : '', t: n > 24 ? 'cepat' : 'lambat' }; })()],
      ['Suhu', (() => { const n = angka(vital('Suhu', 'Suhu')); return isNaN(n) ? null : { v: String(n).replace('.', ',') + ' °C', k: n >= 39.5 || n < 35 ? 'merah' : n >= 37.5 ? 'kuning' : '', t: n < 35 ? 'rendah' : 'demam' }; })()],
      ['SpO₂', (() => { const n = angka(vital('SaturasiO2', 'Saturasi O2')); return isNaN(n) ? null : { v: n + '%', k: n < 90 ? 'merah' : n < 95 ? 'kuning' : '', t: 'rendah' }; })()],
      ['BB / TB', (() => { const b = angka(vital('BeratBadan', 'Berat Badan')), t = angka(vital('TinggiBadan', 'Tinggi Badan')); return isNaN(b) && isNaN(t) ? null : { v: `${isNaN(b) ? '–' : b} / ${isNaN(t) ? '–' : t}`, k: '' }; })()],
      ['IMT', (() => { const n = angka(vital('Imt', 'IMT')); return isNaN(n) ? null : { v: String(n).replace('.', ','), k: n >= 30 || n < 17 ? 'kuning' : '', t: n < 17 ? 'kurang' : 'obesitas' }; })()],
      ['Nyeri', (() => { const n = angka(vital('SkalaNyeri', 'Skala Nyeri')); return isNaN(n) ? null : { v: n + '/10', k: n >= 7 ? 'merah' : n >= 4 ? 'kuning' : '', t: n >= 7 ? 'berat' : 'sedang' }; })()]
    ];
    if (ttvData.some(x => x[1])) {               // ubin tetap 8 (kosong = "—") agar kisi 4×2 selalu rata
      const ttv = document.createElement('div'); ttv.className = 'sjc-ttv'; ttv.setAttribute('aria-label', 'Tanda vital dari perawat');
      ttv.innerHTML = ttvData.map(([l, x]) => x ? `<div class="${x.k}"><small>${l}${x.k ? ' · <em>' + x.t + '</em>' : ''}</small><b>${esc(x.v)}</b></div>` : `<div><small>${l}</small><b>—</b></div>`).join('');
      kepala.appendChild(ttv);
    }
  }
  /* kartu Identitas Pasien & Riwayat Status Kunjungan dilipat (jam & data penting sudah ada di banner); awalnya terlipat */
  const kartuAtas = () => { const f = pane.closest('form'), s = document.querySelector('section.content'); return s ? [...s.querySelectorAll(':scope > .box')].filter(b => !b.contains(f) && !b.classList.contains('modal')) : []; };
  function pasang() {
    if (aktif) return; aktif = true; asal = [];
    if (!gaya.isConnected) document.head.appendChild(gaya);
    document.documentElement.setAttribute('data-sjc-dua', '');
    /* AdminLTE: .wrapper{overflow:hidden} membuat posisi lengket (bilah) tidak jalan → ganti 'clip' (tetap memotong, tanpa wadah gulir) */
    for (let x = pane.closest('form'); x && x !== document.body; x = x.parentElement) { const c = getComputedStyle(x); if (c.overflowX !== 'visible' || c.overflowY !== 'visible') { klip.push([x, x.style.overflow]); x.style.overflow = 'clip'; } }
    bangunKepala();
    const kartuForm = pane.closest('form') && pane.closest('form').closest('.box') || pane.closest('.card');
    kartuForm.before(kepala);
    const ruang = bersih(((document.querySelector('section.content > ul.breadcrumb') || {}).children || [])[1]?.textContent || '') || 'Poli';
    atas = document.createElement('div'); atas.className = 'sjc-atas';
    atas.innerHTML = `<nav aria-label="Lokasi">${esc(ruang)}<span aria-hidden="true">/</span>Rekam medis<span aria-hidden="true">/</span><b>CPPT dokter</b></nav><span class="spasi"></span><button type="button" class="asli" title="Kembali ke tampilan C-CARE asli">${IK.tukar}Tampilan asli</button>`;
    atas.querySelector('.asli').addEventListener('click', () => chrome.storage.local.get('isiCepat', s => { const ic = s.isiCepat || {}; ic.duaMati = true; chrome.storage.local.set({ isiCepat: ic }); }));
    kepala.before(atas);
    kartuAtas().forEach(k => k.classList.add('sjc-dua-sembunyi'));
    kotak = document.createElement('div'); kotak.className = 'sjc-dua';
    const tabelBaru = () => '<table class="table table-bordered"><tbody></tbody></table>';
    kotak.innerHTML = `<div class="sjc-dua-kiri"><div class="sjc-blok" data-b="soa"><h3><span class="sjc-lencana">S · O</span>Anamnesa &amp; pemeriksaan fisik</h3></div>
      <div class="sjc-blok" data-b="a"><h3><span class="sjc-lencana">A</span>Diagnosa<span class="sjc-lencana awas kanan st-a">Belum diisi</span></h3>${tabelBaru()}</div>
      <div class="sjc-blok" data-b="p"><h3><span class="sjc-lencana">P</span>Rencana</h3>${tabelBaru()}</div></div>
      <div class="sjc-dua-kanan"><div class="sjc-blok" data-b="resep"><h3>Resep obat <small class="n-rx"></small></h3></div>
      <div class="sjc-blok" data-b="lain"><h3>Surat istirahat &amp; lab</h3></div>
      <div class="sjc-blok" data-b="tlk"><h3>Tindak lanjut <span style="color:#dc2626">*</span><span class="sjc-lencana awas kanan st-tl" hidden>Belum disimpan</span></h3></div>
      <div class="sjc-blok sjc-dua-sembunyi" data-b="tl"><h3>Tindak lanjut lengkap</h3><table class="table sjc-tl-tabel"><tbody></tbody></table></div></div>`;
    fh.prepend(kotak);
    const kiri = kotak.querySelector('[data-b=soa]'), resep = kotak.querySelector('[data-b=resep]'), tl = kotak.querySelector('[data-b=tl]'), lain = kotak.querySelector('[data-b=lain]');
    /* kiri: tabel isian dokter; baris Diagnosa → kartu A, Tata Laksana dst. → kartu P (baris tetap di dalam formulir yang sama) */
    const fgDokter = tabelDokter.closest('.form-group') || tabelDokter;
    pindah(fgDokter, kiri);
    let tahap = null;
    [...tabelDokter.querySelectorAll(':scope > tbody > tr')].forEach(tr => {
      if (tr.querySelector('#KodePenyakit')) tahap = 'a'; else if (tr.querySelector('#TataLaksana')) tahap = 'p';
      if (tahap) pindah(tr, kotak.querySelector(`[data-b=${tahap}] tbody`));
    });
    [['#KodePenyakit', '#Diagnosa', '#KepalaMuka', '#Thorax', '#Abdomen', '#Extremitas', '#TataLaksana', '#Pengobatan'], ['#Ekg', '#FileEkg', '#FileDokumenPenunjang']].forEach((ss, i) =>
      ss.forEach(s => { const r = barisDengan(s); if (r) r.classList.add(i ? 'sjc-sepertiga' : 'sjc-setengah'); }));
    /* kartu A: label "Diagnosa *" untuk kotak teks diagnosa (C-CARE tanpa label); Cito ke judul kartu S·O */
    const rDx = barisDengan('#Diagnosa');
    if (rDx && rDx.cells[0] && rDx.cells[0].querySelector('#Diagnosa')) { const lb = document.createElement('td'); lb.className = 'text-bold'; lb.innerHTML = 'Diagnosa <span class="text-red">*</span>'; rDx.prepend(lb); ekstra.push(lb); }
    const rPg = barisDengan('#Pengobatan');
    if (rPg && rPg.cells[0] && !rPg.cells[0].querySelector('#Pengobatan')) { const o = document.createElement('span'); o.className = 'sjc-lencana sjc-oto'; o.textContent = 'Otomatis dari resep'; rPg.cells[0].appendChild(o); ekstra.push(o); }
    const rCito = barisDengan('#IsCito');
    if (rCito) { const t = document.createElement('table'); t.className = 'sjc-cito'; t.appendChild(document.createElement('tbody')); kiri.querySelector('h3').appendChild(t); pindah(rCito, t.tBodies[0]); }
    /* kanan: resep obat, alkes, lab, lalu tindak lanjut + kotak status kunjungan (dari luar tab) */
    const resepObat = document.getElementById('GrupResep'), alkes = document.getElementById('GrupResepAlkes') || (document.getElementById('TambahResepAlkes') || {}).closest?.call(document.getElementById('TambahResepAlkes'), 'table');
    const bungkus = el => el && (el.closest('span') && el.closest('span').parentElement === fh ? el.closest('span') : el.closest('.form-group'));
    const wResep = bungkus(resepObat); if (wResep) pindah(wResep, resep);
    const wAlkes = alkes && bungkus(alkes); if (wAlkes && wAlkes !== wResep) pindah(wAlkes, resep);
    const lab = [...fh.children].find(c => c !== kotak && /Pemeriksaan Lab/i.test(bersih(c.textContent).slice(0, 40)));
    const trTl = barisDengan('#TindakLanjutPengobatanId'); if (trTl) pindah(trTl, tl.querySelector('tbody'));
    const st = document.getElementById('boxFormStatusKunjungan'); if (st) pindah(st, tl);
    /* Tindak lanjut diganti kartu tombol (kotak aslinya disembunyikan, isiannya tetap di formulir); surat istirahat & lab tetap terlihat */
    const pindahSurat = () => {
      const sf = document.querySelector('.sjc-surat-fg') || (document.getElementById('sjcSurat') || {}).parentElement; if (sf && !lain.contains(sf)) pindah(sf, lain);
      const fav = pane.querySelector('.sjc-fav'), kA = kotak && kotak.querySelector('[data-b=a]'); if (fav && kA && fav.parentElement !== kA) pindah(fav, kA);          // diagnosa cepat di bawah ICD-10 & Diagnosa
      const slot = document.querySelector('.sjc-slot'), h = resep.querySelector('h3'); if (slot && slot.parentElement !== resep) { pindah(slot, resep); h.after(slot); }   // memori resep di bawah judul kartu
      const fm = document.querySelector('li.sjc-fm'); if (fm && atas && !atas.contains(fm)) { pindah(fm, atas); atas.querySelector('.asli').before(fm); }               // Formulir di kanan atas
    };
    pindahSurat(); setTimeout(pindahSurat, 900);   // ulang sekali untuk tombol surat yang datang belakangan
    if (lab) pindah(lab, lain);
    pasangResepKartu(); pasangRiwayat();
    pasangBilah();
    setTimeout(() => window.dispatchEvent(new Event('resize')), 50);              // select2 & kotak teks menyesuaikan lebar baru
  }
  /* ---------- resep: tombol "Tambah obat/alkes", baris obat kosong disembunyikan sampai dibutuhkan ---------- */
  const obatKosong = tr => { const i = tr.id.split('_')[1], s = document.getElementById('obat_' + i); return !(s && s.value && s.selectedIndex > 0) && !(document.getElementById('isRacikan_' + i) || {}).checked; };
  const barisResep = () => [...document.querySelectorAll('#GrupResep > tr[id^="Resep_"]')];
  function tombolTambah(tabel, teks, fn) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'sjc-tambah'; b.innerHTML = IK.tambah + teks; b.addEventListener('click', fn);
    tabel.insertBefore(b, tabel.tFoot || null); ekstra.push(b);
  }
  function pasangResepKartu() {
    const gr = document.getElementById('GrupResep'), ga = document.getElementById('GrupResepAlkes');
    if (gr) {
      const isi = barisResep().filter(r => !obatKosong(r));                                  // tampil: obat terisi; bila belum ada, satu baris kosong
      barisResep().filter(obatKosong).slice(isi.length ? 0 : 1).forEach(r => r.classList.add('sjc-rx-tutup'));
      tombolTambah(gr.closest('table'), 'Tambah obat', () => {
        const t = barisResep().find(r => r.classList.contains('sjc-rx-tutup'));
        if (t) { t.classList.remove('sjc-rx-tutup'); const sel = t.querySelector('.select2-selection'); if (sel) sel.focus(); } else { const a = document.getElementById('TambahResep'); if (a) a.click(); }
      });
    }
    if (ga) {
      const h = document.createElement('h4'); h.className = 'sjc-subjudul'; h.innerHTML = 'Resep alat kesehatan <small class="n-ak"></small>'; ga.closest('table').before(h); ekstra.push(h);
      tombolTambah(ga.closest('table'), 'Tambah alkes', () => { const a = document.getElementById('TambahResepAlkes'); if (a) a.click(); });
    }
  }
  function segarResepKartu() {
    if (!kotak) return;
    barisResep().forEach(r => { if (r.classList.contains('sjc-rx-tutup') && !obatKosong(r)) r.classList.remove('sjc-rx-tutup'); });   // diisi draf/memori → tampil
    const n = kotak.querySelector('.n-rx'); if (n) n.textContent = barisResep().filter(r => !obatKosong(r)).length + ' item';
    const ak = [...document.querySelectorAll('#GrupResepAlkes > tr[id^="ResepAlkes_"]')], na = kotak.querySelector('.n-ak'); if (na) na.textContent = ak.length + ' item';
    /* C-CARE hanya punya "hapus alkes terakhir" → tombol × di kartu alkes terakhir */
    ak.forEach((r, i) => { const x = r.cells[0] && r.cells[0].querySelector('.sjc-hapus-ak'); if (i === ak.length - 1 && !x && r.cells[0]) { const b = document.createElement('button'); b.type = 'button'; b.className = 'sjc-hapus-resep sjc-hapus-ak'; b.setAttribute('aria-label', 'Hapus alkes ' + (i + 1)); b.textContent = '×'; b.addEventListener('click', () => { const h = document.getElementById('HapusResepAlkes'); if (h) h.click(); }); r.cells[0].appendChild(b); } else if (i !== ak.length - 1 && x) x.remove(); });
  }
  /* ---------- tab Riwayat kunjungan & Riwayat lab di samping tab Pemeriksaan (panel asli dipinjam sementara) ---------- */
  let riw = null, riwPinjam = null;
  function tutupRiw() {
    if (riwPinjam) { const [el, induk, berikut] = riwPinjam; induk.insertBefore(el, berikut && berikut.parentNode === induk ? berikut : null); riwPinjam = null; }
    if (riw) riw.hidden = true; if (!riw || !pane.parentElement) return;
    pane.parentElement.classList.remove('sjc-dua-sembunyi');
    document.querySelectorAll('[data-riw]').forEach(a => { a.classList.remove('active'); a.parentElement.classList.remove('active'); });
    const on = pane.parentElement.querySelector(':scope > .tab-pane.active'), a = on && document.querySelector(`.nav-tabs a[href="#${on.id}"]`);   // tanda pil kembali ke panel yang tampil
    if (a) { a.classList.add('active'); a.parentElement.classList.add('active'); }
  }
  function pasangRiwayat() {
    const nav = document.querySelector('.nav-tabs:has(a[href="#Pemeriksaan_tab"])'), isiTab = pane.parentElement; if (!nav || !isiTab) return;
    riw = document.createElement('div'); riw.className = 'sjc-blok sjc-riwayat'; riw.hidden = true; isiTab.before(riw); ekstra.push(riw);
    [['RiwayatPoli_tab', 'Riwayat kunjungan'], ['RiwayatLab_tab', 'Riwayat lab']].forEach(([id, t]) => {
      if (!document.getElementById(id)) return;
      const li = document.createElement('li'); li.className = 'nav-item'; li.innerHTML = `<a href="#" class="nav-link" data-riw="${id}"><strong>${t}</strong></a>`; nav.appendChild(li); ekstra.push(li);
    });
    nav.addEventListener('click', e => {
      const a = e.target.closest('a'); if (!a || !aktif) return;
      if (!a.dataset.riw) { tutupRiw(); return; }
      e.preventDefault(); e.stopPropagation(); tutupRiw();
      const el = document.getElementById(a.dataset.riw); riwPinjam = [el, el.parentNode, el.nextSibling]; riw.appendChild(el);
      nav.querySelectorAll('a').forEach(x => { x.classList.remove('active'); x.parentElement.classList.remove('active'); });
      a.classList.add('active'); a.parentElement.classList.add('active'); riw.hidden = false; isiTab.classList.add('sjc-dua-sembunyi');
    }, true);
  }
  /* ---------- bilah bawah (ikut bergulir) & kartu Tindak lanjut ---------- */
  let bilah = null, kartuTl = null, jamWajib = 0, tlAwal = '';   // jamWajib: satu jam untuk tanda tombol, isian wajib & Pengobatan
  const IKB = {
    simpan: '<svg viewBox="0 0 24 24"><path d="M17 3H5a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2V7l-4-4zm-5 16a3 3 0 110-6 3 3 0 010 6zm3-10H5V5h10v4z"/></svg>',
    info: '<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 100 20 10 10 0 000-20zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/></svg>'
  };
  /* isian bertanda * yang masih kosong (label C-CARE), plus Tindak lanjut & Status Kunjungan */
  function isianWajibKosong() {
    const hasil = [];
    pane.querySelectorAll('table.table-bordered tr').forEach(tr => {
      const lbl = tr.cells[0]; if (!lbl || !/\*/.test(lbl.textContent)) return;
      const el = tr.querySelector('textarea, select, input:not([type=hidden])'); if (!el || el.disabled) return;
      const kosong = el.tagName === 'SELECT' ? (el.multiple ? !el.selectedOptions.length : !el.value) : !bersih(el.value);
      if (kosong) hasil.push(el);
    });
    const tl = document.getElementById('TindakLanjutPengobatanId'); if (tl && !tl.value && !hasil.includes(tl)) hasil.push(tl);
    const st = document.getElementById('StatusKunjunganID'); if (st && !st.value) hasil.push(st);
    return hasil;
  }
  function perbaruiWajib() {
    if (!bilah) return;
    const k = isianWajibKosong(), b = bilah.querySelector('.wajib');
    b.classList.toggle('lengkap', !k.length);
    b.innerHTML = IKB.info + (k.length ? `${k.length} isian wajib kosong` : 'Isian wajib lengkap'); b.title = k.length ? 'Ke isian wajib yang kosong' : 'Isian wajib lengkap';
    b.disabled = !k.length;
  }
  function tuju(el) {
    const t = el.nextElementSibling && /select2/.test(el.nextElementSibling.className) ? el.nextElementSibling : el;
    t.scrollIntoView({ block: 'center', behavior: 'smooth' });
    t.classList.add('sjc-sorot'); setTimeout(() => t.classList.remove('sjc-sorot'), 1600);
    setTimeout(() => { try { if (t === el) el.focus({ preventScroll: true }); else (t.querySelector('.select2-selection') || t).focus(); } catch (e) {} }, 350);
  }
  const ubahSelect = (el, v) => { if (!el || el.value === v) return; el.value = v; el.dispatchEvent(new Event('change', { bubbles: true })); document.dispatchEvent(new CustomEvent('sjc-satuan', { detail: JSON.stringify({ id: el.id, val: v }) })); };
  const adaObat = () => [...document.querySelectorAll('#GrupResep select[name$=".ObatID"]')].some(s => s.value && s.selectedIndex > 0 && !/^--|^pilih/i.test(s.value));
  /* Pulang + status: C-CARE (dan Auto Fill) bisa mengubah Status sesudah Tindak Lanjut berganti → ulangi sampai status menetap (maks 4 dtk) */
  let jamTl = 0, stIkut = false;   // true sejak tombol Pulang diklik di halaman ini, false bila status dipilih sendiri
  /* v3.22.0: Pulang diklik sebelum resep diisi → status Selesai lalu tidak naik lagi ke Menunggu Obat, pasien tidak sampai
     ke farmasi (kadang berhasil, kadang gagal). Sesudah Pulang diklik dan selama status tidak dipilih sendiri, status mengikuti
     resep sampai Simpan. Rekam yang dibuka ulang (mis. sudah Selesai oleh farmasi) tidak disentuh. */
  function stIkutResep() {
    const tl = document.getElementById('TindakLanjutPengobatanId'), st = document.getElementById('StatusKunjunganID');
    if (!stIkut || !tl || !st || tl.value !== '1') return;
    const mau = adaObat() ? '4' : '5';
    if (st.value !== mau && (st.value === '4' || st.value === '5')) { ubahSelect(st, mau); tandaiTombol(); }
  }
  function pilihTl(mau) {
    const tl = document.getElementById('TindakLanjutPengobatanId'), st = document.getElementById('StatusKunjunganID'); if (!tl || !st) return;
    clearInterval(jamTl); ubahSelect(tl, '1');
    let n = 0, tetap = 0;
    jamTl = setInterval(() => {
      if (tl.value !== '1') { clearInterval(jamTl); return; }           // dokter mengganti sendiri → berhenti
      if (st.value === mau) tetap++; else { tetap = 0; if ([...st.options].some(o => o.value === mau)) ubahSelect(st, mau); }
      if (tetap >= 3 || ++n >= 20) { clearInterval(jamTl); perbaruiWajib(); tandaiTombol(); }
    }, 200);
  }
  function simpan() { const k = isianWajibKosong(); if (k.length) { tuju(k[0]); return; } const b = document.getElementById('btn-simpan'); if (b) b.click(); }
  const SPESIALIS = ['Penyakit Dalam', 'Bedah', 'Mata', 'Kulit dan Kelamin', 'Jiwa', 'Anak', 'Saraf', 'THT', 'Obstetri dan Ginekologi', 'Paru', 'Jantung', 'Orthopedi'];
  function tandaiTombol() {
    if (!kartuTl) return;
    const tl = (document.getElementById('TindakLanjutPengobatanId') || {}).value || '', st = (document.getElementById('StatusKunjunganID') || {}).value || '';
    kartuTl.querySelectorAll('[data-pilih]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.pilih === tl)));
    kartuTl.querySelector('.sjc-st').hidden = tl !== '1';
    const sTl = kartuTl.querySelector('.st-tl'); if (sTl) sTl.hidden = tl === tlAwal;
    const cari = kotak && kotak.querySelector('[data-b=a] .select2-search__field'); if (cari && cari.placeholder === '-- Pilih --') cari.placeholder = 'Ketik kode atau nama penyakit';
    const sA = kotak && kotak.querySelector('.st-a'), kp = document.getElementById('KodePenyakit'); if (sA && kp) { const ada = kp.multiple ? kp.selectedOptions.length > 0 : !!kp.value; sA.hidden = ada; }
    kartuTl.querySelectorAll('[data-st]').forEach(b => b.setAttribute('aria-pressed', String(tl === '1' && b.dataset.st === st)));
    const ob = kartuTl.querySelector('[data-st="4"]'), kurang = !adaObat(); ob.classList.toggle('kurang', kurang); ob.title = kurang ? 'Resep masih kosong' : 'Status Menunggu Obat (belum disimpan)';
  }
  /* Pengobatan = ringkasan resep ("Paracetamol 500 3×1 p.c, Ambroxol 30 3×1 p.c") selama belum diketik sendiri */
  let pengobatanOto = '';
  function ringkasResep() {
    return [...document.querySelectorAll('#GrupResep > tr[id^="Resep_"]')].filter(tr => tr.style.display !== 'none').map(tr => {
      const i = tr.id.split('_')[1], racik = (document.getElementById('isRacikan_' + i) || {}).checked;
      let nama = '';
      if (racik) nama = bersih((document.getElementById(`ListResep_${i}__NamaRacikan`) || {}).value) || 'Racikan';
      else { const s = document.getElementById('obat_' + i), o = s && s.selectedIndex > 0 && s.value ? s.options[s.selectedIndex] : null; if (o) nama = bersih(o.text.split('[')[0].replace(/\(.*$/, '').replace(/\s+mg\b/i, '')); }
      if (!nama) return '';
      const a = bersih((document.getElementById(`ListResep_${i}__IntensitasDosis`) || {}).value), b = bersih((document.getElementById(`ListResep_${i}__JumlahDosis`) || {}).value);
      const mk = document.querySelector(`input[name="ListResep[${i}].IsSebelumMakan"]:checked`), w = mk ? (mk.value === 'true' ? ' a.c' : ' p.c') : '';
      return a ? `${nama} ${a}×${b || 1}${w}` : nama + w;
    }).filter(Boolean).join(', ');
  }
  function sinkronPengobatan() {
    const el = document.getElementById('Pengobatan'); if (!el) return;
    const v = bersih(el.value), baru = ringkasResep();
    if (!(v === '' || /^terlampir$/i.test(v) || v === pengobatanOto) || !baru || v === baru) return;
    el.value = pengobatanOto = baru; el.dispatchEvent(new Event('input', { bubbles: true }));
  }
  function aksi(e) {
    const sp = e.target.closest('[data-sp]');
    if (sp) {                                                        // poli spesialis → tombol Auto Fill di bawah Tata Laksana (atau langsung)
      const asli = document.querySelector(`.isi-sp button[data-sp="${sp.dataset.sp}"]`);
      if (asli) asli.click(); else { const t = document.getElementById('TataLaksana'); if (t) { t.value = 'Rencana merujuk ke FKRTL ke Poli Spesialis ' + sp.dataset.sp; t.dispatchEvent(new Event('input', { bubbles: true })); } }
      kartuTl.querySelectorAll('[data-sp]').forEach(x => x.setAttribute('aria-pressed', String(x === sp))); return;
    }
    const b = e.target.closest('button[data-a]'); if (!b) return;
    const tl = document.getElementById('TindakLanjutPengobatanId'), pop = kartuTl.querySelector('.sjc-pop');
    const a = b.dataset.a;
    if (a === 'wajib') { const k = isianWajibKosong(); if (k.length) tuju(k[0]); }
    else if (a === 'simpan') simpan();
    else if (a === 'autofill') document.dispatchEvent(new CustomEvent('sjc-buka-autofill'));
    else if (a === 'tutup') pop.hidden = true;
    else if (a === 'pulang') { stIkut = true; pilihTl(adaObat() ? '4' : '5'); }   // memilih tindak lanjut (TIDAK menyimpan)
    else if (a === 'st') { stIkut = false; pilihTl(b.dataset.st); }
    else if (a === 'tl') { clearInterval(jamTl); ubahSelect(tl, b.dataset.v); const k = kotak && kotak.querySelector('[data-b=tl]'); if (k) k.classList.remove('sjc-dua-sembunyi'); setTimeout(() => { tandaiTombol(); perbaruiWajib(); }, 300); }   // isian lanjutan (poli internal, dll.) tampil di kotak kanan
    else if (a === 'rujuk') {
      if (tl && tl.value !== '4') ubahSelect(tl, '4');
      pop.hidden = !pop.hidden; setTimeout(() => { ['rujukanEksternal', 'keteranganRujukan'].forEach(id => { const el = document.getElementById(id); if (el) el.style.display = ''; }); tandaiTombol(); perbaruiWajib(); }, 300);
    }
  }
  function pasangBilah() {
    const form = pane.closest('form'); if (!form || bilah) return;
    bilah = document.createElement('div'); bilah.className = 'sjc-bilah'; bilah.setAttribute('role', 'toolbar'); bilah.setAttribute('aria-label', 'Simpan CPPT');
    const kembali = [...(form.querySelector('.box-footer') || form).querySelectorAll('a[href]')].find(a => /kembali/i.test(a.textContent));
    bilah.innerHTML = `<button type="button" class="wajib" data-a="wajib"></button>
      <button type="button" data-a="autofill" title="Buka ringkasan Auto Fill">Auto Fill</button>
      ${kembali ? `<a class="kembali" href="${esc(kembali.getAttribute('href'))}">Kembali</a>` : ''}<span class="spasi"></span>
      <span class="petunjuk">${/Mac/i.test(navigator.platform) ? '⌘S' : 'Ctrl+S'}</span>
      <button type="button" class="utama" data-a="simpan" title="Simpan">${IKB.simpan}Simpan</button>`;
    form.appendChild(bilah);
    /* kartu Tindak lanjut: pilihan dari select C-CARE; Pulang → status Menunggu obat / Selesai */
    kartuTl = kotak.querySelector('[data-b=tlk]');
    const urut = ['pulang', 'rujuk', 'rawat', 'paksa', 'meninggal', 'd.o.a'], ke = o => { const i = urut.findIndex(u => o.text.toLowerCase().includes(u) && !(u === 'pulang' && /paksa/i.test(o.text))); return i < 0 ? 99 : i; };
    const opsi = [...((document.getElementById('TindakLanjutPengobatanId') || {}).options || [])].filter(o => o.value).sort((a, b) => ke(a) - ke(b));
    tlAwal = (document.getElementById('TindakLanjutPengobatanId') || {}).value || '';
    const isiTl = document.createElement('div'); isiTl.className = 'sjc-tl'; isiTl.setAttribute('role', 'group'); isiTl.setAttribute('aria-label', 'Tindak lanjut');
    isiTl.innerHTML = opsi.map(o => o.value === '1' ? `<button type="button" data-a="pulang" data-pilih="1">${esc(bersih(o.text))}</button>`
      : o.value === '4' ? `<span class="sjc-pop-wadah"><button type="button" data-a="rujuk" data-pilih="4" aria-haspopup="dialog">${esc(bersih(o.text))}</button>
        <div class="sjc-pop" role="dialog" aria-label="Rujuk eksternal" hidden><h4>Rujuk eksternal</h4><div class="sp">${SPESIALIS.map(n => `<button type="button" data-sp="${n}">${n}</button>`).join('')}</div><div class="isi"></div><div class="kaki"><button type="button" data-a="tutup">Tutup</button></div></div></span>`
      : `<button type="button" data-a="tl" data-v="${esc(o.value)}" data-pilih="${esc(o.value)}">${esc(bersih(o.text).replace(' Paksa', ' paksa'))}</button>`).join('');
    kartuTl.appendChild(isiTl);
    const stBox = document.createElement('div'); stBox.className = 'sjc-st'; stBox.hidden = true;
    stBox.innerHTML = '<span>Status kunjungan</span><div class="sjc-seg" role="group" aria-label="Status kunjungan"><button type="button" data-a="st" data-st="4">Menunggu obat</button><button type="button" data-a="st" data-st="5">Selesai</button></div>';
    kartuTl.appendChild(stBox);
    /* isian rujukan eksternal C-CARE (BPJS/Umum, formulir, keterangan) dipindah ke panel — tetap di dalam formulir */
    const pop = kartuTl.querySelector('.sjc-pop'), isiPop = pop.querySelector('.isi');
    ['rujukanEksternal', 'keteranganRujukan'].forEach(id => { const el = document.getElementById(id); if (el) pindah(el, isiPop); });
    document.addEventListener('mousedown', e => { if (!pop.hidden && !e.target.closest('.sjc-pop-wadah')) pop.hidden = true; });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') pop.hidden = true; });
    bilah.addEventListener('click', aksi); kartuTl.addEventListener('click', aksi);
    const segar = () => { stIkutResep(); tandaiTombol(); perbaruiWajib(); sinkronPengobatan(); segarResepKartu(); };
    form.addEventListener('submit', stIkutResep, true);
    const stAsli = document.getElementById('StatusKunjunganID'); if (stAsli) stAsli.addEventListener('change', e => { if (e.isTrusted) stIkut = false; });
    segar();
    document.addEventListener('input', perbaruiWajib, true); document.addEventListener('change', perbaruiWajib, true);
    document.addEventListener('isicepat-ubah', perbaruiWajib);
    clearInterval(jamWajib); jamWajib = setInterval(() => { if (!document.hidden) segar(); }, 1000);   // select2 tidak selalu memicu 'change' di dunia ekstensi
  }
  function lepas() {
    if (!aktif) return; tutupRiw(); aktif = false;
    for (let i = asal.length - 1; i >= 0; i--) { const [el, induk, berikut] = asal[i]; if (induk) induk.insertBefore(el, berikut && berikut.parentNode === induk ? berikut : null); }
    asal = [];
    document.querySelectorAll('.sjc-setengah, .sjc-sepertiga').forEach(r => r.classList.remove('sjc-setengah', 'sjc-sepertiga'));
    document.querySelectorAll('.sjc-rx-tutup, .sjc-hapus-ak').forEach(r => r.classList.contains('sjc-hapus-ak') ? r.remove() : r.classList.remove('sjc-rx-tutup'));
    ekstra.forEach(e => e.remove()); ekstra = []; riw = null;
    kartuAtas().forEach(k => k.classList.remove('sjc-dua-sembunyi'));
    [kotak, kepala, bilah, atas].forEach(e => e && e.remove()); kotak = kepala = bilah = kartuTl = atas = null; clearInterval(jamWajib);
    klip.forEach(([x, o]) => { x.style.overflow = o; }); klip = [];
    document.documentElement.removeAttribute('data-sjc-dua'); gaya.remove();
    setTimeout(() => window.dispatchEvent(new Event('resize')), 50);
  }
  const aktifDari = ic => !(ic || {}).mati && !(ic || {}).duaMati;
  /* setelah "Tampilan asli": tombol kecil mengambang untuk kembali ke dua kolom (tanpa membuka Pengaturan) */
  let tbBalik = null;
  function tombolBalik(ic) {
    const perlu = !(ic || {}).mati && !!(ic || {}).duaMati;
    if (!perlu) { if (tbBalik) { tbBalik.remove(); tbBalik = null; } return; }
    if (tbBalik) return;
    tbBalik = document.createElement('button'); tbBalik.type = 'button'; tbBalik.className = 'sjc-balik-dua';
    tbBalik.innerHTML = IK.tukar + 'Tampilan dua kolom';
    tbBalik.title = 'Kembali ke tampilan CPPT dua kolom';
    tbBalik.style.cssText = 'position:fixed;right:16px;top:64px;z-index:2147482000;display:inline-flex;align-items:center;gap:6px;min-height:40px;padding:0 14px;border:1px solid #2F5597;border-radius:10px;background:#fff;color:#2F5597;font:700 15px/1 "Source Sans 3","Source Sans Pro",system-ui,sans-serif;cursor:pointer;box-shadow:0 4px 12px rgba(15,23,42,.16)';
    const svg = tbBalik.querySelector('svg'); if (svg) svg.style.cssText = 'width:18px;height:18px;fill:currentColor';
    tbBalik.addEventListener('click', () => chrome.storage.local.get('isiCepat', s => { const c = s.isiCepat || {}; c.duaMati = false; chrome.storage.local.set({ isiCepat: c }); }));
    document.body.appendChild(tbBalik);
  }
  /* tunggu skrip lain (Auto Fill, surat istirahat, resep) selesai memasang elemennya */
  chrome.storage.local.get('isiCepat', s => { if (aktifDari(s.isiCepat)) (window.requestIdleCallback || (f => setTimeout(f, 600)))(pasang, { timeout: 600 }); tombolBalik(s.isiCepat); });   // secepat browser senggang, paling lama 600 ms
  chrome.storage.onChanged.addListener((u, a) => { if (a === 'local' && u.isiCepat) { (aktifDari(u.isiCepat.newValue) ? pasang : lepas)(); tombolBalik(u.isiCepat.newValue); } });
})();
