/* CCare Klinik · dok kanan bawah bersama (Perawat & Dokter): status Notif Poli (notif/halaman.js) + tombol SBAR (sbar/panel.js)
 * dalam satu kapsul, supaya tidak ada dua benda mengambang yang saling tumpuk. Kapsul menyusut sendiri 6 detik setelah
 * berubah (hanya titik, jumlah, ikon SBAR) dan melebar lagi saat kursor mendekat. Halaman diberi ruang bawah agar baris
 * tabel terakhir bisa digulir keluar dari bawah kapsul. Dokter: kapsul di atas balon "Siap dipanggil" (right 28, bottom 20). */
globalThis.ccpDok = globalThis.ccpDok || (() => {
  const host = document.createElement('div');
  host.id = 'ccp-dok-host';
  host.style.cssText = 'all:initial;position:fixed;right:28px;bottom:20px;z-index:2147482999;';
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>
    *{box-sizing:border-box}
    [hidden]{display:none!important}
    .dok{display:flex;align-items:center;gap:4px;height:40px;padding:4px;background:#fff;border:1px solid rgba(15,23,42,.08);border-radius:999px;
      box-shadow:0 4px 12px rgba(15,23,42,.12);color:#0F172A;font:600 13px/16px Inter,"Segoe UI",system-ui,sans-serif;font-variant-numeric:tabular-nums}
    .st{display:flex;align-items:center;gap:8px;height:32px;padding:0 4px 0 12px;white-space:nowrap}
    .titik{width:8px;height:8px;border-radius:50%;background:#94A3B8;flex:none}
    .titik.ok{background:#2E7D32;animation:denyut 2s infinite}.titik.awas{background:#B45309}.titik.galat{background:#B91C1C}
    .tx{max-width:240px;overflow:hidden;text-overflow:ellipsis;transition:max-width 220ms cubic-bezier(.32,.72,0,1),opacity 160ms}
    .n{min-width:20px;height:20px;padding:0 6px;border-radius:999px;background:#E8F0FE;color:#2F5597;font-size:12px;line-height:20px;text-align:center}
    .n.ada{background:#B91C1C;color:#fff}.n:empty{display:none}
    .sbar{display:flex;align-items:center;gap:8px;height:32px;padding:0 12px;border:0;border-radius:999px;background:#2F5597;color:#fff;font:inherit;cursor:pointer;
      transition:background-color 160ms,transform 160ms cubic-bezier(.32,.72,0,1)}
    .sbar:hover,.sbar[aria-expanded=true]{background:#1E3A6B}.sbar:active{transform:scale(.96)}
    .sbar:focus-visible{outline:2px solid #2F5597;outline-offset:2px}
    .sbar svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;flex:none}
    .ringkas .tx{max-width:0;opacity:0}.ringkas .st{gap:4px;padding-left:8px}.ringkas .lbl{display:none}.ringkas .sbar{padding:0 8px}
    .dok:hover .tx,.dok:focus-within .tx{max-width:240px;opacity:1}.dok:hover .st,.dok:focus-within .st{gap:8px;padding-left:12px}
    .dok:hover .lbl,.dok:focus-within .lbl{display:inline}.dok:hover .sbar,.dok:focus-within .sbar{padding:0 12px}
    .bump{animation:bump 600ms cubic-bezier(.32,.72,0,1)}
    @keyframes bump{30%{transform:scale(1.06)}100%{transform:scale(1)}}
    @keyframes denyut{0%{box-shadow:0 0 0 0 rgba(46,125,50,.5)}70%{box-shadow:0 0 0 6px rgba(46,125,50,0)}100%{box-shadow:0 0 0 0 rgba(46,125,50,0)}}
    @media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
  </style>
  <div class="dok">
    <div class="st" role="status" aria-live="polite" hidden><i class="titik" aria-hidden="true"></i><span class="tx"></span><b class="n"></b></div>
    <button class="sbar" type="button" aria-expanded="false" aria-controls="panel" title="Operan SBAR" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M9 12h6M9 16h4"/></svg><span class="lbl">SBAR</span></button>
  </div>`;
  document.documentElement.appendChild(host);
  const dok = root.querySelector('.dok');
  let tunda = null;
  /** lebarkan kapsul (bump = denyut kecil saat ada pasien baru), lalu susutkan lagi 6 detik kemudian */
  function segar(bump) {
    dok.classList.remove('ringkas');
    if (bump) { dok.classList.remove('bump'); void dok.offsetWidth; dok.classList.add('bump'); }
    clearTimeout(tunda);
    tunda = setTimeout(() => dok.classList.add('ringkas'), 6000);
  }
  segar();
  chrome.storage.local.get('peran').then(({ peran }) => {
    if (peran === 'dokter') host.style.bottom = '62px';   // di atas balon "Siap dipanggil" (bottom 20 + tinggi 34 + jarak 8)
    const ruang = peran === 'dokter' ? 120 : 80, b = document.body;
    if (b && parseFloat(getComputedStyle(b).paddingBottom) < ruang) b.style.paddingBottom = ruang + 'px';
  }).catch(() => {});
  return { root, dok, st: root.querySelector('.st'), sbar: root.querySelector('.sbar'), segar };
})();
