/* CCare Farmasi — fungsi bersama (dunia ekstensi). Tampilan di shadow DOM agar tidak bentrok dengan CSS C-CARE. */
'use strict';
const CF = (() => {
  const BAWAAN = {
    aktif: true,            // sakelar utama (balon): Mati = semua fitur berhenti
    interval: 3,            // detik, refresh latar
    notifSistem: true,      // notifikasi Windows
    bunyi: true,
    bunyiPilih: 'kapsul',   // nama berkas di bunyi/ atau 'sendiri'
    volume: 80,             // 0–100
    ulang: 1,               // diputar berapa kali
    urutMenunggu: 'lama',   // 'lama' = terlama dulu (antrean), 'baru' = terbaru dulu
    isiOtomatis: true,      // ceklis otomatis saat membuka pasien
    petugasAkun: true,      // TTD petugas: semua kolom petugas = akun yang sedang masuk (paraf ikut akun)
    ttdPasienBuka: true,    // TTD pasien: buka kotak paraf otomatis saat tab PIO dibuka (pasien tetap menggambar sendiri)
    satuanOtomatis: true,   // satuan pembagi dosis dari bentuk sediaan
    jendelaSelesai: 30,     // menit "baru selesai" tetap di bagian atas (0 = sampai akhir hari)
    ctrlS: true,            // Ctrl+S = Simpan di tab yang sedang terbuka (halaman pasien)
    statusSelesai: true,    // Status Kunjungan → Selesai setelah PIO tersimpan dengan TTD pasien obat
    wtUrl: 'https://script.google.com/macros/s/AKfycbypKicgxKq-KVGtjf5jqjLon5en_IIwPb0JaxpcHH6L-6Q9cvxG9f2TLts8M_ToCyer/exec',   // Web App Sheet "Waktu Tunggu Resep"; kosong = tidak dikirim
    aspekTidak: ['Alergi Obat', 'Duplikasi Obat', 'Interaksi Obat']
  };

  async function setelan() {
    const s = await chrome.storage.local.get('fSetelan');
    return Object.assign({}, BAWAAN, s.fSetelan || {});
  }
  async function simpanSetelan(ubah) {
    const s = await setelan();
    await chrome.storage.local.set({ fSetelan: Object.assign(s, ubah) });
  }

  const norm = (t) => String(t || '').toLowerCase()
    .replace(/\b(apt|dr|drg|ns|bd)\b\.?/g, ' ')
    .replace(/\b(s|a|amd|md|sk|skm|s\.tr)\b\.?\s*(farm|kep|keb|kes|k\.?m|gz|k\.?g|ak)?\b\.?/g, ' ')
    .replace(/[^a-z\s]/g, ' ').replace(/\b(farm|kep|keb|kes|ners|tr|gz)\b/g, ' ').replace(/\s+/g, ' ').trim();
  const teks = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');

  /** Nama akun yang sedang masuk (panel kiri AdminLTE). */
  function namaAkun(doc = document) {
    const p = doc.querySelector('.user-panel .info p');
    if (p && teks(p)) return teks(p);
    return teks(doc.querySelector('.navbar-custom-menu li.hidden-xs .dropdown-toggle'));
  }

  /** Option yang namanya cocok dengan akun, atau null. */
  function cariOpsiAkun(select, nama) {
    const n = norm(nama);
    if (!select || !n) return null;
    const opsi = [...select.options].filter((o) => o.value);
    const kata = n.split(' ');
    return opsi.find((o) => norm(o.text) === n)
      || opsi.find((o) => norm(o.text).startsWith(n) || n.startsWith(norm(o.text)))
      || opsi.find((o) => { const a = norm(o.text).split(' '); return kata.length > 1 && a[0] === kata[0] && a[1] === kata[1]; })
      || null;
  }

  function el(tag, attr = {}, ...anak) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attr)) {
      if (k === 'class') e.className = v;
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else if (v !== false && v != null) e.setAttribute(k, v === true ? '' : v);
    }
    for (const a of anak.flat()) if (a != null) e.append(a.nodeType ? a : document.createTextNode(String(a)));
    return e;
  }

  const IKON = {
    cek: '<svg viewBox="0 0 24 24"><path d="M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z"/></svg>',
    awas: '<svg viewBox="0 0 24 24"><path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z"/></svg>',
    info: '<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/></svg>',
    tutup: '<svg viewBox="0 0 24 24"><path d="M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>',
    ciut: '<svg viewBox="0 0 24 24"><path d="M19 13H5v-2h14v2z"/></svg>',
    lonceng: '<svg viewBox="0 0 24 24"><path d="M12 22a2 2 0 0 0 2-2h-4a2 2 0 0 0 2 2zm6-6V11c0-3.07-1.64-5.64-4.5-6.32V4a1.5 1.5 0 0 0-3 0v.68C7.63 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z"/></svg>',
    segar: '<svg viewBox="0 0 24 24"><path d="M17.65 6.35A7.96 7.96 0 0 0 12 4a8 8 0 1 0 7.73 10h-2.08A6 6 0 1 1 12 6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z"/></svg>',
    tabbaru: '<svg viewBox="0 0 24 24"><path d="M19 19H5V5h7V3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7h-2v7zM14 3v2h3.59l-9.83 9.83 1.41 1.41L19 6.41V10h2V3h-7z"/></svg>',
    rinci: '<svg viewBox="0 0 24 24"><path d="M3 13h2v-2H3v2zm0 4h2v-2H3v2zm0-8h2V7H3v2zm4 4h14v-2H7v2zm0 4h14v-2H7v2zM7 7v2h14V7H7z"/></svg>',
    obat: '<svg viewBox="0 0 24 24"><path d="M4.22 11.29 11.29 4.22a6 6 0 0 1 8.49 8.49l-7.07 7.07a6 6 0 0 1-8.49-8.49zm1.42 1.42a4 4 0 0 0 5.65 5.65l3.18-3.18-5.65-5.65z"/></svg>'
  };
  const ikon = (n) => { const s = document.createElement('span'); s.className = 'ik'; s.innerHTML = IKON[n] || ''; return s; };

  const GAYA = `
  :host{all:initial}
  [hidden]{display:none!important}
  *{box-sizing:border-box;font-family:"Source Sans 3","Source Sans Pro",system-ui,"Segoe UI",sans-serif}
  .ik{display:inline-flex}.ik svg{width:16px;height:16px;fill:currentColor}
  button{font:inherit;cursor:pointer;white-space:nowrap}
  button:focus-visible{outline:2px solid #2F5597;outline-offset:2px}
  .pil{position:fixed;right:28px;bottom:20px;z-index:2147483000;display:flex;align-items:center;gap:6px;height:34px;padding:0 4px 0 5px;background:#fff;border:1px solid #E2E8F0;border-radius:999px;box-shadow:0 4px 16px rgba(15,23,42,.16);color:#0F172A;font-size:13px;line-height:1}
  .pil .logo{width:24px;height:24px;border-radius:7px;border:0;padding:0;background:none;display:grid;place-items:center}
  .pil .logo img{width:24px;height:24px;border-radius:7px;display:block}
  .pil.mini{padding:0 5px}
  .pil.mini .seg,.pil.mini .ib{display:none}
  .seg{display:flex;align-items:center;gap:5px;border:0;background:none;padding:0 4px;height:26px;border-radius:999px;color:#0F172A;font-size:13px}
  button.seg:hover{background:#F1F5F9}
  .seg b{font-variant-numeric:tabular-nums}
  .seg .n{min-width:20px;height:20px;border-radius:999px;background:#B91C1C;color:#fff;font-weight:700;font-size:12px;display:grid;place-items:center;padding:0 6px}
  .seg .n.nol{background:#E8F0FE;color:#2F5597}
  .titik{width:8px;height:8px;border-radius:50%;background:#94A3B8;flex:none}
  .titik.ok{background:#2E7D32;box-shadow:0 0 0 0 rgba(59,122,30,.5);animation:denyut 2s infinite}
  .titik.galat{background:#B91C1C}.titik.awas{background:#B45309}
  @keyframes denyut{70%{box-shadow:0 0 0 5px rgba(59,122,30,0)}100%{box-shadow:0 0 0 0 rgba(59,122,30,0)}}
  .ib{border:0;padding:0;width:26px;height:26px;color:#586579;background:none;border-radius:999px;display:grid;place-items:center}.ib:hover{background:#F1F5F9;color:#2F5597}
  .ib.putar .ik{animation:putar .8s linear}
  @keyframes putar{to{transform:rotate(360deg)}}
  .ok-t{color:#2E7D32}.awas-t{color:#B45309}.galat-t{color:#B91C1C}
  .pil{display:none!important}   /* v3.13.0: balon kanan bawah diganti maskot Apoteker (ui/dok.js); klik maskot membuka lembar */
  .lembar{position:fixed;right:28px;bottom:96px;z-index:2147483000;width:300px;max-height:min(60vh,420px);overflow:auto;background:#fff;border:1px solid #E2E8F0;border-radius:12px;box-shadow:0 6px 24px rgba(15,23,42,.18);color:#0F172A;font-size:13px;line-height:1.4}
  .lembar .kp{display:flex;align-items:center;gap:6px;padding:8px 10px;border-bottom:1px solid #EEF2F6;font-weight:700;position:sticky;top:0;background:#fff}
  .lembar .kp .ket{font-weight:400}
  .lembar .kp .ib{margin-left:auto}
  .lembar .bd{padding:8px 10px;display:grid;gap:6px}
  .ket{color:#586579;font-size:12px}
  .daftar{list-style:none;margin:0;padding:0;display:grid;gap:4px}
  .daftar li{display:flex;gap:6px;align-items:flex-start;font-size:12.5px}
  .daftar li .ik{margin-top:1px}
  .daftar li.ok{color:#2E7D32}.daftar li.awas{color:#B45309}.daftar li.galat{color:#B91C1C}.daftar li.info{color:#586579}
  .daftar li span.t{flex:1;min-width:0}
  .pasien{display:flex;align-items:center;gap:8px;width:100%;border:0;background:none;padding:6px;border-radius:8px;text-align:left;color:#0F172A}
  .pasien:hover{background:#F1F5F9}
  .pasien .nm{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600}
  .pasien .jam{color:#586579;font-size:12px;font-variant-numeric:tabular-nums}
  .pasien .ik{color:#2F5597}
  .pasien.selesai{opacity:.75}.pasien.selesai .nm{font-weight:400}.pasien.selesai .ik{color:#2E7D32}
  .subjudul{margin:6px 6px 0;padding-top:6px;border-top:1px solid #EEF2F6;font-size:11.5px;font-weight:700;color:#2E7D32;text-transform:uppercase;letter-spacing:.03em}
  .baris{display:flex;gap:6px;align-items:center;flex-wrap:wrap}
  .b{display:inline-flex;align-items:center;justify-content:center;gap:6px;font-weight:600;border-radius:8px;padding:4px 10px;border:1px solid #2F5597;background:#fff;color:#2F5597;font-size:12.5px}
  .b.utama{background:#2F5597;color:#fff}
  .wadah-toast{position:fixed;top:64px;right:28px;z-index:2147483001;display:grid;grid-template-columns:minmax(0,1fr);gap:6px;width:min(330px,calc(100vw - 56px))}
  .toast{min-width:0;overflow:hidden;display:flex;align-items:center;gap:8px;background:#fff;border:1px solid #E2E8F0;border-left:4px solid #B91C1C;border-radius:10px;box-shadow:0 6px 20px rgba(15,23,42,.18);padding:8px 6px 8px 10px;color:#0F172A;font-size:13px;line-height:1.3;animation:masuk .2s ease-out}
  .toast .tx{flex:1;min-width:0}
  .toast .judul{font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .toast .badan{color:#586579;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  @keyframes masuk{from{transform:translateX(16px);opacity:0}to{transform:none;opacity:1}}
  
  `;

  let akar;
  function bayangan() {
    if (akar) return akar;
    const host = el('div', { id: 'ccare-farmasi-host' });
    document.documentElement.append(host);
    akar = host.attachShadow({ mode: 'open' });
    akar.append(el('style', {}, GAYA));
    return akar;
  }

  /** Balon kecil kanan bawah (pil) + lembar rincian yang dibuka bila perlu. Klik logo = ciutkan jadi ikon saja. */
  function pil(judulLembar) {
    const sr = bayangan();
    const isi = el('div', { style: 'display:flex;align-items:center;gap:2px' });
    const tombol = el('div', { style: 'display:flex;align-items:center' });
    const logo = el('button', { class: 'logo', type: 'button', title: 'CCare Farmasi — klik untuk ciutkan/buka', 'aria-label': 'Ciutkan atau buka balon CCare Farmasi' },
      el('img', { src: chrome.runtime.getURL('ikon/48.png'), alt: '' }));
    const p = el('div', { class: 'pil', role: 'region', 'aria-label': 'CCare Farmasi' }, logo, isi, tombol);
    const lembarBd = el('div', { class: 'bd' });
    const lembarJudul = el('span', {}, judulLembar || 'CCare Farmasi');
    const lembarKet = el('span', { class: 'ket' });
    const lembar = el('div', { class: 'lembar', hidden: true, role: 'dialog', 'aria-label': judulLembar || 'CCare Farmasi' },
      el('div', { class: 'kp' }, lembarJudul, lembarKet, el('button', { class: 'ib', type: 'button', title: 'Tutup', 'aria-label': 'Tutup', onclick: () => { lembar.hidden = true; } }, ikon('tutup'))),
      lembarBd);
    sr.append(lembar, p);
    const setMini = async (m) => { p.classList.toggle('mini', m); if (m) lembar.hidden = true; await chrome.storage.local.set({ pilMini: m }); };
    logo.addEventListener('click', () => setMini(!p.classList.contains('mini')));
    chrome.storage.local.get('pilMini').then((s) => { if (s.pilMini) p.classList.add('mini'); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') lembar.hidden = true; });
    return {
      pil: p, isi, lembar, lembarBd, lembarKet,
      tombol: (nama, judul, fn) => { const b = el('button', { class: 'ib', type: 'button', title: judul, 'aria-label': judul, onclick: () => fn(b) }, ikon(nama)); tombol.append(b); return b; },
      bukaLembar: (buka = lembar.hidden) => { lembar.hidden = !buka; },
      hapus: () => { p.remove(); lembar.remove(); }
    };
  }

  let wadahToast;
  /** Kotak kecil kanan atas: satu tombol aksi + tutup. */
  function toast(judul, badan, aksi, lama = 120000) {
    const sr = bayangan();
    if (!wadahToast) { wadahToast = el('div', { class: 'wadah-toast', role: 'status', 'aria-live': 'polite' }); sr.append(wadahToast); }
    const t = el('div', { class: 'toast' },
      el('div', { class: 'tx' }, el('div', { class: 'judul' }, judul), badan ? el('div', { class: 'badan' }, badan) : null),
      aksi ? el('button', { type: 'button', class: 'b utama', onclick: () => { t.remove(); aksi.fn(); } }, aksi.label) : null,
      el('button', { type: 'button', class: 'ib', title: 'Tutup', 'aria-label': 'Tutup', onclick: () => t.remove() }, ikon('tutup')));
    wadahToast.prepend(t);
    while (wadahToast.children.length > 4) wadahToast.lastChild.remove();
    if (lama) setTimeout(() => t.remove(), lama);
    return t;
  }

  /** Ingat No. HP per No. RM (hanya di komputer ini) untuk mengisi PIO yang kosong. */
  const bersihHp = (hp) => String(hp || '').replace(/[\s.-]/g, '');
  async function ingatHp(rm, hp) {
    hp = bersihHp(hp);
    if (!rm || !/^\+?\d{9,15}$/.test(hp)) return;
    const s = await chrome.storage.local.get('hpRm');
    const m = s.hpRm || {};
    m[rm] = { hp, t: Date.now() };
    const k = Object.keys(m);
    if (k.length > 5000) k.sort((a, b) => m[a].t - m[b].t).slice(0, k.length - 5000).forEach((x) => delete m[x]);
    await chrome.storage.local.set({ hpRm: m });
  }
  async function ambilHp(rm) {
    const s = await chrome.storage.local.get('hpRm');
    return (s.hpRm && s.hpRm[rm] && s.hpRm[rm].hp) || '';
  }

  // ---------- log (untuk lapor galat; tanpa nama pasien) ----------
  // dikirim ke latar.js (satu penulis) agar tidak hilang saat pindah halaman dan tidak saling timpa antar-tab
  function log(jenis, sumber, pesan) {
    try { chrome.runtime.sendMessage({ jenis: 'log', entri: { t: Date.now(), j: jenis, s: sumber, p: String(pesan).slice(0, 400), v: chrome.runtime.getManifest().version } }).catch(() => {}); } catch (e) { /* ekstensi dimuat ulang */ }
  }
  const inisial = (nama) => String(nama || '').split(/\s+/).filter(Boolean).map((k) => k[0].toUpperCase()).join('').slice(0, 4) || '?';
  window.addEventListener('error', (e) => { if (e.filename && e.filename.startsWith('chrome-extension://')) log('galat', 'skrip', e.message + ' @' + e.filename.split('/').pop() + ':' + e.lineno); });
  window.addEventListener('unhandledrejection', (e) => { const r = e.reason; if (r && String(r.stack || '').includes('chrome-extension://')) log('galat', 'skrip', String(r.message || r)); });

  return { log, inisial, BAWAAN, setelan, simpanSetelan, norm, teks, namaAkun, cariOpsiAkun, el, ikon, pil, toast, ingatHp, ambilHp, bersihHp };
})();
