/* CCare Klinik · Ting, maskot lonceng pemberi kabar pasien masuk (kanan bawah C-CARE). Dipakai Notif Poli (Perawat &
 * Dokter, notif/halaman.js), Farmasi (farmasi/daftar.js), dan ATLM (lab/orderan.js) lewat ccpDok.tampil(). Keadaan:
 * tidur (0 menunggu), siaga (ada menunggu), baru (pasien baru: berayun sekali), putus (abu-abu). Gelembung menyusut
 * 6 detik setelah berubah dan muncul lagi saat kursor mendekat. Halaman diberi ruang bawah agar baris tabel terakhir
 * tidak tertutup. Dokter/Farmasi: Ting di atas balon "Siap dipanggil" / "Menunggu Obat". Tab SBAR tetap di tepi kanan (sbar/panel.js). v3.12.0 */
globalThis.ccpDok = globalThis.ccpDok || (() => {
  // warna dan ikon kecil per ruangan (ikon: garis dalam kotak 12 x 12)
  const RUANG = {
    umum: ['#2F5597', 'M3 1v4a3 3 0 0 0 6 0V1M6 8v1.5a2 2 0 0 0 4 0V8'],
    kia: ['#D9467A', 'M6 10.5 1.8 6.3a2.5 2.5 0 0 1 4.2-3 2.5 2.5 0 0 1 4.2 3z'],
    tindakan: ['#E8731A', 'M2 8 8 2a2 2 0 0 1 2 2l-6 6a2 2 0 0 1-2-2zM5 5l2 2'],
    gigi: ['#0F9D9A', 'M3 2c-2 0-2 3-1 5l1 4 1.5-3h1L7 11l1-4c1-2 1-5-1-5-1.5 0-1.5 1-2 1s-.5-1-2-1z'],
    farmasi: ['#3E9C35', 'M3 9a2.8 2.8 0 0 1 0-4l2-2a2.8 2.8 0 0 1 4 4l-2 2a2.8 2.8 0 0 1-4 0zM4 4l4 4'],
    lab: ['#7B4FC9', 'M4 1h4M5 1v8a1 1 0 0 0 2 0V1M5 5h2'],
    gizi: ['#B7950B', 'M6 3.5C5 2.5 2 2.5 2 6.5s2 5 3 5 1-.5 1-.5 0 .5 1 .5 3-1 3-5-3-4-4-3zM6 3.5c0-1 1-2 2-2.5']
  };
  const host = document.createElement('div');
  host.id = 'ccp-dok-host';
  host.style.cssText = 'all:initial;position:fixed;right:28px;bottom:20px;z-index:2147482999;';
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>
    *{box-sizing:border-box}
    [hidden]{display:none!important}
    .dok{display:flex;align-items:flex-end;gap:8px;font:600 12px/16px Nunito,Inter,"Segoe UI",system-ui,sans-serif;color:#1F2937}
    .gel{max-width:240px;padding:8px 12px;background:#fff;border:2px solid #E5E7EB;border-radius:16px;box-shadow:0 4px 0 #E5E7EB;
      margin-bottom:12px;transition:opacity 160ms,transform 220ms cubic-bezier(.32,.72,0,1);transform-origin:right center}
    .gel b{display:block;font-size:14px;line-height:20px;font-weight:800;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .gel span{display:block;color:#4B5563;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .ringkas .gel{opacity:0;transform:scale(.9);pointer-events:none}
    .dok:hover .gel,.dok:focus-within .gel{opacity:1;transform:none}
    .baru .gel{background:#FFF7ED;border-color:#FDBA74;box-shadow:0 4px 0 #FDBA74}.baru .gel b{color:#B45309}
    .putus .gel b{color:#475569}
    .ting{position:relative;width:72px;height:72px;padding:0;border:0;background:none;cursor:pointer;flex:none;--w:#2F5597}
    .ting:focus-visible{outline:2px solid #2F5597;outline-offset:2px;border-radius:12px}
    .ting svg.badan{display:block;transform-origin:50% 8%}
    .w{fill:var(--w)}.putus .w{fill:#CBD5E1}
    .n{position:absolute;top:-4px;right:-6px;min-width:24px;height:24px;padding:0 6px;border-radius:999px;background:#C62828;color:#fff;
      border:2px solid #fff;font:800 13px/20px Nunito,Inter,sans-serif;text-align:center;font-variant-numeric:tabular-nums}
    .n:empty,.tidur .n,.putus .n{display:none}
    .ik{position:absolute;top:-2px;left:-6px;width:28px;height:28px;border-radius:999px;background:#fff;border:2px solid var(--w);
      display:flex;align-items:center;justify-content:center}
    .ik path{stroke:var(--w)}.putus .ik{display:none}
    .gel-o{display:none}.baru .gel-o{display:block}
    .m-buka,.m-o,.m-tutup,.m-datar{display:none}
    .siaga .m-buka,.baru .m-o,.tidur .m-tutup,.putus .m-datar{display:inline}
    .z{position:absolute;left:-16px;top:8px;color:#94A3B8;font-weight:800;display:none}.tidur .z{display:block}
    .tidur svg.badan{animation:napas 3s ease-in-out infinite}
    .siaga .mata{animation:kedip 6s infinite;transform-origin:50% 29px}
    .baru svg.badan{animation:ayun 600ms cubic-bezier(.32,.72,0,1)}
    @keyframes napas{50%{transform:translateY(2px)}}
    @keyframes kedip{0%,96%,100%{transform:none}98%{transform:scaleY(.1)}}
    @keyframes ayun{20%{transform:rotate(14deg)}45%{transform:rotate(-10deg)}70%{transform:rotate(5deg)}100%{transform:none}}
    @media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
  </style>
  <div class="dok ringkas tidur" hidden>
    <div class="gel" role="status" aria-live="polite"><b></b><span></span></div>
    <button class="ting" type="button">
      <span class="z" aria-hidden="true">z z</span>
      <svg class="gel-o" width="96" height="96" viewBox="0 0 96 96" aria-hidden="true" style="position:absolute;left:-12px;top:-14px"><path d="M14 30q-6 12 0 24M6 26q-9 16 0 32M82 30q6 12 0 24M90 26q9 16 0 32" stroke="#E8731A" stroke-width="3" fill="none" stroke-linecap="round"/></svg>
      <svg class="badan" width="72" height="72" viewBox="0 0 64 64" aria-hidden="true">
        <circle class="w" cx="32" cy="6" r="3.5"/><path class="w" d="M32 8C19 8 13 19 13 30v9l-6 8h50l-6-8v-9C51 19 45 8 32 8z"/>
        <path d="M7 47h50l-2 4H9z" opacity=".12"/><circle class="w" cx="32" cy="55" r="5"/>
        <g class="m-buka"><g class="mata"><ellipse cx="25" cy="29" rx="4" ry="5" fill="#fff"/><ellipse cx="39" cy="29" rx="4" ry="5" fill="#fff"/><circle cx="26" cy="30" r="2.2" fill="#1F2937"/><circle cx="40" cy="30" r="2.2" fill="#1F2937"/></g>
          <circle cx="20" cy="37" r="2.5" fill="#fff" opacity=".35"/><circle cx="44" cy="37" r="2.5" fill="#fff" opacity=".35"/><path d="M27 37q5 4 10 0" stroke="#1F2937" stroke-width="2.2" fill="none" stroke-linecap="round"/></g>
        <g class="m-o"><ellipse cx="25" cy="28" rx="4.5" ry="5.5" fill="#fff"/><ellipse cx="39" cy="28" rx="4.5" ry="5.5" fill="#fff"/><circle cx="25.5" cy="28" r="2.6" fill="#1F2937"/><circle cx="39.5" cy="28" r="2.6" fill="#1F2937"/><ellipse cx="32" cy="38" rx="4" ry="3.5" fill="#1F2937"/></g>
        <g class="m-tutup"><path d="M21 30q4 3 8 0M35 30q4 3 8 0M29 38h6" stroke="#1F2937" stroke-width="2.2" fill="none" stroke-linecap="round"/></g>
        <g class="m-datar"><path d="M21 29h8M35 29h8M28 39q4-3 8 0" stroke="#475569" stroke-width="2.2" fill="none" stroke-linecap="round"/></g>
      </svg>
      <span class="ik" aria-hidden="true"><svg width="14" height="14" viewBox="0 0 12 12"><path d="" stroke-width="1.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
      <b class="n"></b>
    </button>
  </div>`;
  document.documentElement.appendChild(host);
  const dok = root.querySelector('.dok'), ting = root.querySelector('.ting');
  const judul = root.querySelector('.gel b'), isi = root.querySelector('.gel span'), n = root.querySelector('.n');
  let tunda = null, klik = null;
  ting.addEventListener('click', () => { if (klik) klik(); else segar(); });

  /** tampilkan gelembung, lalu susutkan lagi 6 detik kemudian */
  function segar() {
    dok.classList.remove('ringkas');
    clearTimeout(tunda);
    tunda = setTimeout(() => dok.classList.add('ringkas'), 6000);
  }
  /** o: { ruang, keadaan: 'tidur'|'siaga'|'baru'|'putus', jumlah, judul, isi, klik } ; null = sembunyikan */
  function tampil(o) {
    dok.hidden = !o;
    if (!o) return;
    const [warna, ikon] = RUANG[o.ruang] || RUANG.umum;
    ting.style.setProperty('--w', warna);
    root.querySelector('.ik path').setAttribute('d', ikon);
    const lalu = ['tidur', 'siaga', 'baru', 'putus'].find(k => dok.classList.contains(k));
    dok.classList.remove('tidur', 'siaga', 'baru', 'putus');
    void dok.offsetWidth;   // ulang animasi ayun bila pasien baru datang lagi
    dok.classList.add(o.keadaan);
    n.textContent = o.jumlah ? String(o.jumlah) : '';
    judul.textContent = o.judul || '';
    isi.textContent = o.isi || '';
    isi.hidden = !o.isi;
    ting.setAttribute('aria-label', [o.judul, o.isi].filter(Boolean).join(', '));
    klik = o.klik || null;
    if (o.keadaan !== lalu || o.keadaan === 'baru') segar();
    clearTimeout(tampil.reda);
    if (o.keadaan === 'baru') tampil.reda = setTimeout(() => { dok.classList.replace('baru', 'siaga'); }, 8000);   // gelembung oranye 8 detik, lalu siaga
  }
  chrome.storage.local.get('peran').then(({ peran }) => {
    const atas = peran === 'dokter' || peran === 'farmasi';   // di atas balon "Siap dipanggil" / "Menunggu Obat" (bottom 20 + tinggi 34 + jarak 8)
    if (atas) host.style.bottom = '62px';
    const ruang = atas ? 168 : 112, b = document.body;   // Ting 72 px + jarak
    if (b && parseFloat(getComputedStyle(b).paddingBottom) < ruang) b.style.paddingBottom = ruang + 'px';
  }).catch(() => {});
  return { root, tampil, segar };
})();
