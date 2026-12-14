/* CCare Klinik · maskot profesi di kanan bawah C-CARE (v3.13.0; v3.14.0: hewan medis, 48 px diam dan 64 px saat bicara).
 * Gambar tokoh di ui/maskot.js (CCP_TOKOH). Tokoh dipilih dari ruangan: Perawat (Meja Perawat, Ruang Tindakan),
 * Dokter Umum (Poli Umum, Kunjungan Sehat), Dokter Gigi, Nutrisionis (Gizi, Prolanis), Bidan (KIA), Analis (Lab),
 * Apoteker (Farmasi). Profesi Perawat di Poli Umum/Kunjungan Sehat melihat tokoh Perawat.
 * Keadaan: tidur/diam (napas + kedip), siaga (lencana angka), baru/bicara (mulut buka-tutup + badan memantul, gelembung
 * 2 baris), putus (abu-abu). Ganti tokoh = muncul memantul 0,8 → 1. Dipakai notif/halaman.js, farmasi/daftar.js,
 * lab/orderan.js lewat ccpDok.tampil(), dan pesan singkat lewat ccpDok.ucap(). Tab SBAR tetap di tepi kanan. */
globalThis.ccpDok = globalThis.ccpDok || (() => {
  let peran = '';
  const TOKOH_RUANG = { umum: 'dokter', sehat: 'dokter', tindakan: 'perawat', gigi: 'gigi', kia: 'bidan', gizi: 'gizi', prolanis: 'gizi', farmasi: 'apoteker', lab: 'atlm' };
  const tokohUntuk = (ruang) => (peran === 'perawat' && (ruang === 'umum' || ruang === 'sehat')) ? 'perawat'
    : TOKOH_RUANG[ruang] || ({ perawat: 'perawat', farmasi: 'apoteker', atlm: 'atlm' })[peran] || 'dokter';
  const host = document.createElement('div');
  host.id = 'ccp-dok-host';
  host.style.cssText = 'all:initial;position:fixed;right:28px;bottom:20px;z-index:2147482999;';
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>
    *{box-sizing:border-box}
    [hidden]{display:none!important}
    .dok{display:flex;align-items:flex-end;gap:8px;font:600 12px/16px Nunito,Inter,"Segoe UI",system-ui,sans-serif;color:#1F2937;--a:#2F5597}
    .gel{max-width:240px;padding:8px 12px;background:#fff;border:2px solid var(--a);border-radius:16px;box-shadow:0 4px 0 rgba(15,23,42,.08);
      margin-bottom:8px;transition:opacity 160ms,transform 220ms cubic-bezier(.32,.72,0,1);transform-origin:right center}
    .gel b{display:block;font-size:13px;line-height:18px;font-weight:800;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .gel span{display:block;color:#4B5563;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .ringkas .gel{opacity:0;transform:scale(.9);pointer-events:none}
    .dok:hover .gel,.dok:focus-within .gel{opacity:1;transform:none}
    .putus .gel{border-color:#CBD5E1}
    .ting{position:relative;width:48px;height:48px;padding:0;border:0;background:none;cursor:pointer;flex:none;border-radius:12px;
      filter:drop-shadow(0 2px 4px rgba(15,23,42,.25));transform-origin:100% 100%;transition:transform 200ms cubic-bezier(.32,.72,0,1)}
    .bicara .ting{transform:scale(1.333)}.bicara .gel{margin-right:16px}   /* 48 px diam, 64 px saat bicara */
    .ting:focus-visible{outline:2px solid var(--a);outline-offset:2px}
    .ting svg{display:block;width:48px;height:48px;overflow:visible}
    .n{position:absolute;top:-4px;right:-6px;min-width:22px;height:22px;padding:0 6px;border-radius:999px;background:#C62828;color:#fff;
      border:2px solid #fff;font:800 12px/18px Nunito,Inter,sans-serif;text-align:center;font-variant-numeric:tabular-nums}
    .n:empty,.putus .n{display:none}
    .mt-tutup,.mu-buka{opacity:0}
    .putus svg{filter:grayscale(1);opacity:.7}
    .diam .tokoh,.siaga .tokoh{animation:napas 3s ease-in-out infinite}
    .bicara .tokoh{animation:pantul 480ms ease-in-out 6;transform-origin:50% 100%}
    .mt-buka{animation:kedipA 4.5s infinite}.mt-tutup{animation:kedipB 4.5s infinite}
    .bicara .mu-buka{animation:mulutA 360ms steps(1) 8}.bicara .mu-senyum{animation:mulutB 360ms steps(1) 8}
    .pop .ting{animation:pop 300ms ease-out}
    @keyframes napas{50%{transform:translateY(-2px) scaleY(1.02)}}
    @keyframes pantul{50%{transform:scale(1.05,.95)}}
    @keyframes kedipA{0%,95%,100%{opacity:1}97%{opacity:0}}
    @keyframes kedipB{0%,95%,100%{opacity:0}97%{opacity:1}}
    @keyframes mulutA{0%{opacity:0}50%{opacity:1}}
    @keyframes mulutB{0%{opacity:1}50%{opacity:0}}
    @keyframes pop{0%{transform:scale(.6) rotate(-8deg);opacity:0}70%{transform:scale(1.08) rotate(3deg);opacity:1}100%{transform:none}}
    @media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
  </style>
  <div class="dok ringkas diam" hidden>
    <div class="gel" role="status" aria-live="polite"><b></b><span></span></div>
    <button class="ting" type="button"><span class="gbr"></span><b class="n"></b></button>
  </div>`;
  document.documentElement.appendChild(host);
  const dok = root.querySelector('.dok'), ting = root.querySelector('.ting'), gbr = root.querySelector('.gbr');
  const judul = root.querySelector('.gel b'), isi = root.querySelector('.gel span'), n = root.querySelector('.n');
  let tunda = null, klik = null, tokohKini = '', terakhir = null;
  ting.addEventListener('click', () => { if (klik) klik(); else segar(); });

  /** tampilkan gelembung, lalu susutkan lagi 6 detik kemudian */
  function segar() {
    dok.classList.remove('ringkas');
    clearTimeout(tunda);
    tunda = setTimeout(() => dok.classList.add('ringkas'), 6000);
  }
  const KEADAAN = { tidur: 'diam', diam: 'diam', siaga: 'siaga', baru: 'bicara', bicara: 'bicara', putus: 'putus' };
  /** o: { ruang, keadaan: 'tidur'|'siaga'|'baru'|'putus', jumlah, judul, isi, klik } ; null = sembunyikan */
  function tampil(o) {
    terakhir = o;
    dok.hidden = !o;
    if (!o) return;
    const k = tokohUntuk(o.ruang), t = (globalThis.CCP_TOKOH || {})[k];
    if (t && k !== tokohKini) {
      gbr.innerHTML = t.svg;   // svg tetap dari ui/maskot.js (bukan data halaman)
      dok.style.setProperty('--a', t.aksen);
      if (tokohKini) { dok.classList.remove('pop'); void dok.offsetWidth; dok.classList.add('pop'); }
      tokohKini = k;
    }
    const keadaan = KEADAAN[o.keadaan] || 'diam';
    const lalu = ['diam', 'siaga', 'bicara', 'putus'].find(x => dok.classList.contains(x));
    dok.classList.remove('diam', 'siaga', 'bicara', 'putus');
    void dok.offsetWidth;   // ulang animasi bicara bila ada kabar baru lagi
    dok.classList.add(keadaan);
    n.textContent = o.jumlah ? String(o.jumlah) : '';
    judul.textContent = o.judul || '';
    isi.textContent = o.isi || '';
    isi.hidden = !o.isi;
    ting.setAttribute('aria-label', [t && t.nama, o.judul, o.isi].filter(Boolean).join(', '));
    klik = o.klik || null;
    if ((keadaan !== lalu && keadaan !== 'diam') || keadaan === 'bicara') segar();
    clearTimeout(tampil.reda);
    if (keadaan === 'bicara') tampil.reda = setTimeout(() => { dok.classList.replace('bicara', 'siaga'); }, 8000);
  }
  /** pesan singkat (pengganti toast kanan bawah lama): maskot bicara sebentar, lalu kembali ke keadaan sebelumnya */
  function ucap(teks, ruang, ms = 5000) {
    const asal = terakhir;
    const [a, ...b] = String(teks || '').split('\n');
    tampil(Object.assign({}, asal || {}, { ruang: ruang || (asal && asal.ruang) || '', keadaan: 'baru', judul: a, isi: b.join(' '), klik: asal && asal.klik }));
    clearTimeout(ucap.balik);
    ucap.balik = setTimeout(() => tampil(asal), ms);
  }
  chrome.storage.local.get('peran').then((s) => {
    peran = s.peran || '';
    if (terakhir) { tokohKini = ''; tampil(terakhir); }   // tokoh bergantung pada profesi
    const b = document.body;
    if (b && parseFloat(getComputedStyle(b).paddingBottom) < 96) b.style.paddingBottom = '96px';   // maskot 64 px saat bicara + jarak
  }).catch(() => {});
  return { root, tampil, ucap, segar };
})();
