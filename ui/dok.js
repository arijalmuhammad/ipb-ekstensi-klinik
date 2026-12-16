/* CCare Klinik · maskot profesi di kanan bawah C-CARE (v3.13.0; v3.14.0: hewan medis, 48 px diam dan 64 px saat bicara).
 * Gambar tokoh di ui/maskot.js (CCP_TOKOH). Tokoh dipilih dari ruangan: Perawat (Meja Perawat, Ruang Tindakan),
 * Dokter Umum (Poli Umum, Kunjungan Sehat), Dokter Gigi, Nutrisionis (Gizi, Prolanis), Bidan (KIA), Analis (Lab),
 * Apoteker (Farmasi). Profesi Perawat di Poli Umum/Kunjungan Sehat melihat tokoh Perawat.
 * Keadaan: tidur/diam (napas + kedip), siaga (lencana angka), baru/bicara (mulut buka-tutup + badan memantul, gelembung
 * 2 baris), putus (abu-abu). Ganti tokoh = muncul memantul 0,8 → 1. Dipakai notif/halaman.js, farmasi/daftar.js,
 * lab/orderan.js lewat ccpDok.tampil(), dan pesan singkat lewat ccpDok.ucap(). Tab SBAR tetap di tepi kanan.
 * v3.15.0 interaktif: mata mengikuti kursor, badan condong saat kursor dekat, mulut terbuka saat disorot, klik = menekuk
 * lalu melompat + bunyi pendek + satu kalimat penyemangat yang dibacakan (v3.21.0: suara hewan dari latar), tertidur setelah 8 detik tanpa gerak kursor (hanya saat tidak ada antrean).
 * Pengembangan maskot (asisten interaktif). Empat keadaan yang berdiri sendiri-sendiri:
 *   statusKlinik = kelas .dok (diam/siaga/bicara/putus, + pikir saat menunggu jawaban AI)   → tampil(), ucap()
 *   emosi        = data-emosi (11 emosi, kembali netral setelah TTL kecuali permanen)        → ccpDok.emosi(e, { ttlMs, permanen })
 *   baju         = 6 baju, tersimpan di storage.local suaraMaskot.baju, sinkron antartab     → ccpDok.baju(b)
 *   aksiFisik    = lempar/lompat/putar/usap_mata, antre paling banyak 3                      → ccpDok.aksi(jenis, { objek }), ccpDok.lempar(objek)
 * Chat mini: ikon di pojok kiri atas maskot saat disorot, klik kanan, atau Alt+klik → ccpDok.tanya(teks) → latar { notif: 'tanyaAI' }.
 * Mulut mengikuti suara lewat pesan latar { maskot: 'mulut', fase }. Klik kiri tetap seperti semula. */
globalThis.ccpDok = globalThis.ccpDok || (() => {
  let peran = '';
  const M = globalThis.CCP_MASKOT || null;   // lapisan emosi/baju/objek (ui/maskot.js); tanpa itu maskot berjalan seperti 3.23.0
  const TOKOH_RUANG = { umum: 'dokter', sehat: 'dokter', tindakan: 'perawat', gigi: 'gigi', kia: 'bidan', gizi: 'gizi', prolanis: 'gizi', farmasi: 'apoteker', lab: 'atlm' };
  const tokohUntuk = (ruang) => (peran === 'perawat' && (ruang === 'umum' || ruang === 'sehat')) ? 'perawat'
    : TOKOH_RUANG[ruang] || ({ perawat: 'perawat', farmasi: 'apoteker', atlm: 'atlm', bidan: 'bidan', gizi: 'gizi' })[peran] || 'dokter';
  const host = document.createElement('div');
  host.id = 'ccp-dok-host';
  host.style.cssText = 'all:initial;position:fixed;right:28px;bottom:20px;z-index:2147482999;pointer-events:none;';   // v3.27.3: ruang kosong di sekitar maskot tidak menahan klik halaman
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>
    *{box-sizing:border-box}
    [hidden]{display:none!important}
    .dok{position:relative;display:flex;align-items:flex-end;gap:8px;font:600 12px/16px Nunito,Inter,"Segoe UI",system-ui,sans-serif;color:#1F2937;--a:#2F5597}
    .gel{max-width:240px;padding:8px 12px;background:#fff;border:2px solid var(--a);border-radius:16px;box-shadow:0 4px 0 rgba(15,23,42,.08);
      margin-bottom:8px;transition:opacity 160ms,transform 220ms cubic-bezier(.32,.72,0,1);transform-origin:right center}
    .gel b{display:block;font-size:13px;line-height:18px;font-weight:800;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .gel span{display:block;color:#4B5563;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .gel,.wadah,.cakap{pointer-events:auto}
    .ringkas .gel{opacity:0;transform:scale(.9);pointer-events:none}
    .dok:hover .gel,.dok:focus-within .gel{opacity:1;transform:none}
    .putus .gel{border-color:#CBD5E1}
    .gel.tembus{opacity:.35;pointer-events:none}
    /* v3.27.3: gelembung pindah ke atas maskot bila tempatnya di kiri menutupi tombol halaman (mis. Simpan CPPT) */
    .atas .gel{position:absolute;right:0;bottom:calc(100% + 16px);width:max-content;margin:0;transform-origin:right bottom}
    .bicara.atas .gel{bottom:calc(100% + 32px);margin-right:0}
    .ting{position:relative;width:48px;height:48px;padding:0;border:0;background:none;cursor:pointer;flex:none;border-radius:12px;
      filter:drop-shadow(0 2px 4px rgba(15,23,42,.25));transform-origin:100% 100%;transition:transform 200ms cubic-bezier(.32,.72,0,1)}
    .bicara .ting{transform:scale(1.333)}.bicara .gel{margin-right:16px}   /* 48 px diam, 64 px saat bicara */
    .ting:focus-visible{outline:2px solid var(--a);outline-offset:2px}
    .ting svg{display:block;width:48px;height:48px;overflow:visible}
    .n{position:absolute;top:-4px;right:-6px;min-width:22px;height:22px;padding:0 6px;border-radius:999px;background:#C62828;color:#fff;
      border:2px solid #fff;font:800 12px/18px Nunito,Inter,sans-serif;text-align:center;font-variant-numeric:tabular-nums}
    .n:empty,.putus .n{display:none}
    .mt-tutup,.mu-buka{opacity:0}
    .gbr{display:block;transform-origin:50% 95%}
    .ting:hover .mu-buka{opacity:1}.ting:hover .mu-senyum{opacity:0}
    .diam.lelap .mt-buka{animation:none;opacity:0}.diam.lelap .mt-tutup{animation:none;opacity:1}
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
    /* ----- pengembangan maskot: aksi tubuh, lemparan, berpikir, chat mini ----- */
    .gel.lipat b{white-space:normal;display:-webkit-box;-webkit-line-clamp:5;-webkit-box-orient:vertical}
    .wadah{position:relative;flex:none}
    .aksi{display:block;transform-origin:50% 70%}
    .ngobrol .gel{display:none}
    .obrol{position:absolute;left:-8px;top:-12px;z-index:1;width:24px;height:24px;padding:0;border:2px solid var(--a);border-radius:999px;background:#fff;cursor:pointer;
      display:grid;place-items:center;opacity:0;transform:scale(.8);transition:opacity 140ms,transform 180ms cubic-bezier(.32,.72,0,1)}
    .bicara .obrol{left:-24px;top:-28px}
    .wadah:hover .obrol,.obrol:focus-visible{opacity:1;transform:none}
    .ngobrol .obrol{visibility:hidden}   /* kotak chat punya tombol Tutup sendiri */
    .obrol:focus-visible,.cakap button:focus-visible,.cakap input:focus-visible{outline:2px solid var(--a);outline-offset:2px}
    .obrol svg{display:block;width:12px;height:12px}
    .titik{position:absolute;left:50%;top:-16px;display:none;gap:4px;padding:4px 8px;margin-left:-28px;background:#fff;border:2px solid var(--a);border-radius:999px}
    .pikir .titik{display:flex}
    .titik i{width:4px;height:4px;border-radius:50%;background:var(--a);animation:titik 900ms ease-in-out infinite}
    .titik i:nth-child(2){animation-delay:150ms}.titik i:nth-child(3){animation-delay:300ms}
    .pikir .tokoh{animation:ccp-e-miring 1.8s ease-in-out infinite}
    @keyframes titik{0%,100%{opacity:.3;transform:translateY(0)}40%{opacity:1;transform:translateY(-2px)}}
    .proy{position:fixed;inset:0;overflow:hidden;pointer-events:none;contain:strict}
    .pb{position:absolute;left:0;top:0;display:block;will-change:transform;pointer-events:none}
    .pb svg{display:block}
    .cakap{position:absolute;right:0;bottom:calc(100% + 24px);width:min(280px,calc(100vw - 56px));display:grid;gap:8px;padding:12px;background:#fff;
      border:2px solid var(--a);border-radius:16px;box-shadow:0 8px 24px rgba(15,23,42,.18);font-weight:500;animation:pop 220ms ease-out;transform-origin:100% 100%}
    .ck-atas{display:grid;grid-template-columns:minmax(0,1fr) auto 24px;gap:8px;align-items:center}
    .ck-nama{font-size:13px;line-height:20px;font-weight:800;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .ck-sumber{font-size:11px;line-height:16px;padding:2px 8px;border-radius:999px;background:#F1F5F9;color:#475569;white-space:nowrap}
    .ck-sumber:empty{display:none}
    .ck-tutup{width:24px;height:24px;padding:0;border:0;border-radius:8px;background:none;cursor:pointer;display:grid;place-items:center}
    .ck-tutup:hover{background:#F1F5F9}
    .ck-log{display:grid;gap:4px;align-content:start;max-height:160px;overflow-y:auto;overscroll-behavior:contain}
    .ck-log:empty{display:none}
    .ck-log p{margin:0;padding:4px 8px;border-radius:12px;max-width:88%;overflow-wrap:anywhere;font-size:12px;line-height:16px}
    .ck-log .aku{justify-self:end;background:color-mix(in srgb,var(--a) 20%,#fff)}
    .ck-log .dia{justify-self:start;background:#F1F5F9}
    .ck-jempol{margin-left:4px;padding:0 4px;border:0;border-radius:8px;background:none;cursor:pointer;font:inherit}
    .ck-jempol:hover{background:#E2E8F0}
    .ck-cepat{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}
    .ck-cepat button{height:28px;padding:0 4px;border:1px solid #CBD5E1;border-radius:999px;background:#fff;color:#1F2937;cursor:pointer;
      font-family:inherit;font-size:11px;line-height:16px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .ck-cepat button:hover{border-color:var(--a)}
    .ck-form{display:grid;grid-template-columns:minmax(0,1fr) 32px;gap:8px}
    .ck-form input{min-width:0;height:32px;padding:0 12px;border:1px solid #CBD5E1;border-radius:999px;background:#fff;color:#1F2937;font-family:inherit;font-size:12px;line-height:16px;font-weight:500}
    .ck-form button{width:32px;height:32px;padding:0;border:0;border-radius:999px;background:var(--a);cursor:pointer;display:grid;place-items:center}
    ${M ? M.CSS : ''}
    @media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
  </style>
  <div class="proy" aria-hidden="true"></div>
  <div class="dok ringkas diam" hidden>
    <div class="gel" role="status" aria-live="polite"><b></b><span></span></div>
    <div class="wadah">
      <button class="obrol" type="button" aria-label="Ngobrol dengan maskot" aria-expanded="false"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 1.5h8a1.5 1.5 0 0 1 1.5 1.5v4A1.5 1.5 0 0 1 10 8.5H6L3.2 11V8.5H2A1.5 1.5 0 0 1 .5 7V3A1.5 1.5 0 0 1 2 1.5Z" fill="#1F2937"/></svg></button>
      <button class="ting" type="button"><span class="aksi"><span class="gbr"></span></span><b class="n"></b><i class="titik" aria-hidden="true"><i></i><i></i><i></i></i></button>
    </div>
    <div class="cakap" role="dialog" aria-label="Ngobrol dengan maskot" hidden>
      <div class="ck-atas"><b class="ck-nama"></b><span class="ck-sumber"></span>
        <button class="ck-tutup" type="button" aria-label="Tutup obrolan"><svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M2 2l8 8M10 2l-8 8" stroke="#475569" stroke-width="1.8" stroke-linecap="round"/></svg></button></div>
      <div class="ck-log" role="log" aria-live="polite"></div>
      <div class="ck-cepat"><button type="button" data-t="semangati aku">Semangati</button><button type="button" data-t="ingatkan aku minum air">Minum air</button><button type="button" data-t="peluk jauh">Peluk jauh</button></div>
      <form class="ck-form"><input type="text" maxlength="300" placeholder="Tulis pesan" aria-label="Pesan untuk maskot" autocomplete="off">
        <button type="submit" aria-label="Kirim"><svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M2.5 8h10M8.5 4l4 4-4 4" stroke="#0F172A" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg></button></form>
    </div>
  </div>`;
  document.documentElement.appendChild(host);
  const dok = root.querySelector('.dok'), ting = root.querySelector('.ting'), gbr = root.querySelector('.gbr');
  const judul = root.querySelector('.gel b'), isi = root.querySelector('.gel span'), n = root.querySelector('.n');
  let tunda = null, klik = null, tokohKini = '', terakhir = null;
  const wAksi = root.querySelector('.aksi'), proy = root.querySelector('.proy'), gel = root.querySelector('.gel');
  const cakap = root.querySelector('.cakap'), ckLog = root.querySelector('.ck-log'), ckIsi = root.querySelector('.ck-form input'), tblObrol = root.querySelector('.obrol');
  const S = { emosi: 'netral', baju: 'default', aksiFisik: null };   // statusKlinik dibaca dari kelas .dok
  /** gambar ulang tokoh dengan baju sekarang (CCP_RAKIT menambah lapisan baju + emosi di atas gambar dasar) */
  function gambar() {
    const t = (globalThis.CCP_TOKOH || {})[tokohKini];
    if (!t) return;
    gbr.innerHTML = M ? M.rakit(tokohKini, S.baju) : t.svg;   // svg tetap dari ui/maskot.js (bukan data halaman)
    wajah();
  }
  /** mata/mulut dasar disembunyikan bila lapisan emosi menggantinya (bergantung anatomi tokoh: paruh, gigi, mulut biasa) */
  function wajah() {
    const g = M ? M.ganti(tokohKini, S.emosi) : {};
    dok.toggleAttribute('data-xmata', !!g.mata); dok.toggleAttribute('data-xmulut', !!g.mulut);
  }
  /* Gerak interaktif: pegas (nilai mengejar target, hampir tanpa pantulan). Putaran gambar hanya jalan selama ada gerak. */
  const tenang = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const pegas = (k, c) => ({ x: 0, v: 0, t: 0, k, c });
  const P = { mx: pegas(260, 26), my: pegas(260, 26), miring: pegas(170, 20), tegak: pegas(170, 20), lompat: pegas(300, 16), tekuk: pegas(420, 24) };
  let jalan = false, lalu = 0, lelap = null, sapa = 0;
  function langkah(now) {
    const dt = Math.min(0.032, (now - lalu) / 1000); lalu = now;
    let gerak = false;
    Object.values(P).forEach((p) => {
      p.v += (-p.k * (p.x - p.t) - p.c * p.v) * dt; p.x += p.v * dt;
      if (Math.abs(p.x - p.t) > 0.005 || Math.abs(p.v) > 0.005) gerak = true;
    });
    gbr.style.transform = `translateY(${Math.min(0, P.lompat.x) * 4}%) rotate(${P.miring.x}deg) scale(${1 + P.tekuk.x * 0.1},${1 + P.tegak.x - P.tekuk.x * 0.12})`;
    const mata = gbr.querySelector('.mt-buka');
    if (mata) mata.style.transform = `translate(${P.mx.x}px,${P.my.x}px)`;
    if (gerak) requestAnimationFrame(langkah); else jalan = false;
  }
  const gerakkan = () => { if (tenang || jalan) return; jalan = true; lalu = performance.now(); requestAnimationFrame(langkah); };
  function bangun() {
    dok.classList.remove('lelap');
    clearTimeout(lelap);
    lelap = setTimeout(() => {
      if (!dok.classList.contains('diam')) return;
      dok.classList.add('lelap');
      P.mx.t = P.my.t = 0; P.miring.t = -5; P.tegak.t = -0.03; gerakkan();
    }, 8000);
  }
  document.addEventListener('pointermove', (e) => {
    if (dok.hidden || tenang) return;
    const r = ting.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height * 0.4), j = Math.hypot(dx, dy) || 1;
    const dekat = Math.max(0, 1 - j / 220);
    P.mx.t = dx / j * Math.min(1, j / 60) * 1.5; P.my.t = dy / j * Math.min(1, j / 60) * 1.2;
    P.miring.t = dekat * Math.max(-1, Math.min(1, dx / 160)) * 5; P.tegak.t = dekat * 0.05;
    bangun(); gerakkan();
  }, { passive: true });
  /* Suara saat diklik (pilihan Arijal): "pop" pendek di halaman + kalimat dibacakan latar ekstensi dengan suara hewan tokoh (v3.21.0) */
  function suara(teks) {
    try {
      const ac = suara.ac || (suara.ac = new AudioContext()), o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
      o.frequency.setValueAtTime(520, t); o.frequency.exponentialRampToValueAtTime(880, t + 0.08);
      g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 0.15);
    } catch (e) { /* tanpa perangkat suara: maskot tetap bergerak */ }
    if (teks) chrome.runtime.sendMessage({ notif: 'ucap', teks, tokoh: tokohKini, emosi: 'senang', sela: true }).catch(() => {});   // sela: klik beruntun = hanya kalimat terakhir yang dibacakan
  }
  ting.addEventListener('contextmenu', (e) => { e.preventDefault(); obrol(true); });
  ting.addEventListener('click', (e) => {
    if (e.altKey) { obrol(true); return; }
    P.tekuk.x = 1; P.lompat.v = -9; bangun(); gerakkan();
    const sedangBicara = dok.classList.contains('bicara');   // kabar pasien jangan tertimpa kalimat penyemangat
    if (klik) klik(); else segar();
    if (!sedangBicara) {
      const s = peran === 'dokter' ? 'Dok' : 'Kak';
      const KALIMAT = [`Semangat, ${s}!`, 'Jangan lupa minum air.', 'Tarik napas dulu, 10 detik.', `Kerja bagus hari ini, ${s}.`, 'Regangkan bahu sebentar, yuk.'];
      const kalimat = KALIMAT[sapa++ % KALIMAT.length];
      ucap(kalimat, terakhir && terakhir.ruang, 2600);
      emosi('senang', { ttlMs: 2600 });
      suara(kalimat);
    } else suara('');
  });

  /** tampilkan gelembung, lalu susutkan lagi 6 detik kemudian */
  function segar() {
    dok.classList.remove('ringkas');
    clearTimeout(tunda);
    tunda = setTimeout(() => dok.classList.add('ringkas'), 6000);
  }
  const KEADAAN = { tidur: 'diam', diam: 'diam', siaga: 'siaga', baru: 'bicara', bicara: 'bicara', putus: 'putus' };
  /** o: { ruang, keadaan: 'tidur'|'siaga'|'baru'|'putus', jumlah, judul, isi, klik, emosi?, lipat? } ; null = sembunyikan */
  function tampil(o) {
    terakhir = o && o.emosi ? Object.assign({}, o, { emosi: '' }) : o;   // emosi dipasang sekali, tidak diulang saat gelembung kembali
    dok.hidden = !o;
    if (!o) { batalAksi(); mulut('selesai'); cakap.hidden = true; dok.classList.remove('ngobrol', 'pikir'); return; }
    const k = tokohUntuk(o.ruang), t = (globalThis.CCP_TOKOH || {})[k];
    if (t && k !== tokohKini) {
      const ganti = !!tokohKini;
      tokohKini = k;
      batalAksi();
      gambar();
      dok.style.setProperty('--a', t.aksen);
      if (ganti) { dok.classList.remove('pop'); void dok.offsetWidth; dok.classList.add('pop'); }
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
    gel.classList.toggle('lipat', !!o.lipat);   // jawaban panjang (AI) boleh turun baris
    if (o.emosi) emosi(o.emosi);
    ting.setAttribute('aria-label', [t && t.nama, o.judul, o.isi].filter(Boolean).join(', '));
    klik = o.klik || null;
    if (keadaan !== 'diam') { P.miring.t = 0; P.tegak.t = 0; bangun(); gerakkan(); }   // ada antrean atau kabar: bangun dan tegak
    if ((keadaan !== lalu && keadaan !== 'diam') || keadaan === 'bicara') segar();
    clearTimeout(tampil.reda);
    if (keadaan === 'bicara') tampil.reda = setTimeout(() => { dok.classList.replace('bicara', 'siaga'); }, 8000);
  }
  /** pesan singkat (pengganti toast kanan bawah lama): maskot bicara sebentar, lalu kembali ke keadaan sebelumnya */
  function ucap(teks, ruang, ms = 5000, lipat = false) {
    const asal = terakhir;
    const [a, ...b] = String(teks || '').split('\n');
    tampil(Object.assign({}, asal || {}, { ruang: ruang || (asal && asal.ruang) || '', keadaan: 'baru', judul: a, isi: b.join(' '), klik: asal && asal.klik, lipat, emosi: '' }));
    clearTimeout(ucap.balik);
    ucap.balik = setTimeout(() => tampil(asal), ms);
  }
  /* v3.22.0: bila maskot menutupi tombol/tautan/isian halaman, ia naik sendiri sampai tempat kosong (kembali turun saat bebas) */
  host.style.transition = 'bottom 220ms cubic-bezier(.32,.72,0,1)';
  const KLIK = 'a,button,input,select,textarea,label,[role=button],[onclick]';
  const tertutup = (r) => [[.5, .5], [.15, .15], [.85, .15], [.15, .85], [.85, .85]].some(([x, y]) =>
    document.elementsFromPoint(r.left + r.width * x, r.top + r.height * y).some((el) => el !== host && el !== document.documentElement && el !== document.body && el.closest(KLIK)));
  function hindar() {
    if (dok.hidden) return;
    if (!cakap.hidden) { batasCakap(); return; }   // sedang mengobrol: maskot diam di tempat supaya kotak chat tidak melompat
    const kini = parseFloat(host.style.bottom) || 20, r = ting.getBoundingClientRect();
    for (let naik = 0; naik <= 280; naik += 28) {
      const geser = 20 + naik - kini;   // + = naik ke atas
      if (!tertutup({ left: r.left, width: r.width, height: r.height, top: r.top - geser })) { host.style.bottom = (20 + naik) + 'px'; break; }
    }
    // gelembung menutupi tombol: pindah ke atas maskot; bila di atas pun tertutup (mis. kolom Aksi), jadikan tembus (pudar, klik lewat)
    gel.classList.remove('tembus'); dok.classList.remove('atas');
    if (tertutup(gel.getBoundingClientRect())) {
      dok.classList.add('atas');
      if (tertutup(gel.getBoundingClientRect())) { dok.classList.remove('atas'); gel.classList.toggle('tembus', !dok.classList.contains('ringkas')); }
    }
  }
  setInterval(hindar, 1000);
  addEventListener('scroll', hindar, { passive: true, capture: true });
  chrome.storage.local.get(['peran', 'suaraMaskot']).then((s) => {
    peran = s.peran || '';
    const b = (s.suaraMaskot || {}).baju;
    if (M && M.BAJU.includes(b)) S.baju = b;
    if (terakhir) { tokohKini = ''; tampil(terakhir); }   // tokoh bergantung pada profesi
    const bd = document.body;
    if (bd && parseFloat(getComputedStyle(bd).paddingBottom) < 96) bd.style.paddingBottom = '96px';   // maskot 64 px saat bicara + jarak
  }).catch(() => {});

  /* ================= pengembangan maskot ================= */
  /* ----- emosi ----- */
  /** e: salah satu CCP_MASKOT.EMOSI (lainnya = netral). o.ttlMs: lama bertahan; o.permanen: tidak kembali netral sendiri. */
  function emosi(e, o = {}) {
    if (!M || !M.EMOSI.includes(e)) e = 'netral';
    clearTimeout(emosi.reda);
    S.emosi = e;
    delete dok.dataset.emosi;
    if (e !== 'netral') {
      void dok.offsetWidth;   // emosi yang sama dipasang lagi: animasinya mulai dari awal
      dok.dataset.emosi = e;
      bangun();
      const ttl = o.permanen ? 0 : (o.ttlMs > 0 ? o.ttlMs : M.TTL[e]);
      if (ttl) emosi.reda = setTimeout(() => emosi('netral'), ttl);
    }
    wajah();
    return e;
  }
  /* ----- baju ----- */
  /** b: salah satu CCP_MASKOT.BAJU (lainnya = default). Tersimpan di suaraMaskot.baju kecuali o.simpan === false (dipakai saat menerima perubahan dari tab lain). */
  function baju(b, o = {}) {
    if (!M || !M.BAJU.includes(b)) b = 'default';
    if (b === S.baju) return b;
    S.baju = b;
    gambar();
    dok.classList.remove('pop'); void dok.offsetWidth; dok.classList.add('pop');
    if (o.simpan !== false) chrome.storage.local.get('suaraMaskot').then((s) => chrome.storage.local.set({ suaraMaskot: Object.assign({}, s.suaraMaskot, { baju: b }) })).catch(() => {});
    return b;
  }
  chrome.storage.onChanged.addListener((ubah, area) => {
    if (area === 'local' && ubah.suaraMaskot) baju((ubah.suaraMaskot.newValue || {}).baju || 'default', { simpan: false });   // bunyi ganti baju dimainkan latar, satu kali
  });
  /* ----- aksi tubuh: antre paling banyak 3; actionToken naik saat dibatalkan supaya langkah lama berhenti ----- */
  const antre = [];
  let actionToken = 0, sibuk = false;
  const gerak = (el, bingkai, ms) => (tenang || !el ? Promise.resolve() : el.animate(bingkai, { duration: ms, easing: 'cubic-bezier(.32,.72,0,1)' }).finished);
  const tunggu = (ms) => new Promise((r) => setTimeout(r, tenang ? 0 : ms));
  const AKSI = {
    lompat: () => gerak(wAksi, [{ transform: 'none' }, { transform: 'translateY(6%) scale(1.08,.9)', offset: 0.18 }, { transform: 'translateY(-46%) scale(.95,1.06)', offset: 0.55 },
      { transform: 'translateY(0) scale(1.06,.94)', offset: 0.86 }, { transform: 'none' }], 720),
    putar: () => gerak(wAksi, [{ transform: 'rotate(0)' }, { transform: 'translateY(-14%) rotate(180deg)', offset: 0.5 }, { transform: 'rotate(360deg)' }], 760),
    usap_mata: async () => {
      const lengan = gbr.querySelector('.tgn-ka'), svg = gbr.querySelector('svg');
      if (!lengan || !svg || tenang) return;
      const tempat = lengan.nextSibling;
      svg.appendChild(lengan);   // lengan naik ke depan wajah selama mengusap, lalu kembali ke belakang kepala
      try {
        await lengan.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-190deg) scale(1.2,2.1)', offset: 0.3 }, { transform: 'rotate(-202deg) scale(1.2,2.1)', offset: 0.45 },
          { transform: 'rotate(-190deg) scale(1.2,2.1)', offset: 0.6 }, { transform: 'rotate(-202deg) scale(1.2,2.1)', offset: 0.75 }, { transform: 'rotate(0)' }], { duration: 1200, easing: 'ease-in-out' }).finished;
      } finally { if (lengan.parentNode === svg) svg.insertBefore(lengan, tempat && tempat.parentNode === svg ? tempat : null); }
    },
    lempar: async (o, token) => {
      const ayun = gerak(wAksi, [{ transform: 'none' }, { transform: 'rotate(-12deg) translateY(2%)', offset: 0.35 }, { transform: 'rotate(10deg) translateY(-6%)', offset: 0.6 }, { transform: 'none' }], 460);
      await tunggu(200);
      if (token === actionToken) luncur(o && o.objek);
      await ayun;
    }
  };
  /** masukkan aksi ke antrean. false = jenis tak dikenal, maskot tersembunyi, atau antrean penuh (3). */
  function aksi(jenis, o) {
    if (!AKSI[jenis] || dok.hidden || antre.length >= 3) return false;
    antre.push([jenis, o || {}]);
    if (!sibuk) jalankan();
    return true;
  }
  async function jalankan() {
    sibuk = true;
    const token = actionToken;
    while (antre.length && token === actionToken) {
      const [jenis, o] = antre.shift();
      S.aksiFisik = jenis;
      try { await AKSI[jenis](o, token); } catch (e) { /* animasi dibatalkan */ }
    }
    S.aksiFisik = null; sibuk = false;
    if (antre.length) jalankan();   // aksi yang masuk tepat setelah pembatalan
  }
  function batalAksi() {
    actionToken++; antre.length = 0;
    wAksi.getAnimations().forEach((a) => a.cancel());
    gbr.querySelectorAll('.tgn-ka').forEach((l) => l.getAnimations().forEach((a) => a.cancel()));
  }
  /* ----- lemparan: lapisan tembus klik, paling banyak 12 benda, hilang sendiri setelah 2,6 detik atau keluar layar ----- */
  const benda = [];
  let proyJalan = false, proyLalu = 0;
  const WARNA_KONFETI = ['#FF4B8B', '#1CB0F6', '#FFC800', '#58CC02', '#A45EE5', '#FF9600'];
  function luncur(objek) {
    if (tenang || !M || document.hidden || dok.hidden) return;
    if (!M.OBJEK.includes(objek)) objek = 'hati';
    const r = ting.getBoundingClientRect(), x0 = r.left + r.width / 2 - 12, y0 = r.top + r.height * 0.2 - 12;
    const acak = (a, b) => a + Math.random() * (b - a);
    const tambah = (el, vx, vy, skala) => {
      while (benda.length >= 12) benda.shift().el.remove();
      el.className = 'pb';
      proy.appendChild(el);
      benda.push({ el, x: x0, y: y0, vx, vy, sudut: acak(0, 360), putar: acak(-420, 420), skala, umur: 0 });
    };
    if (objek === 'konfeti') {
      for (let i = 0; i < 8; i++) {
        const el = document.createElement('i');
        el.style.cssText = `width:8px;height:${i % 2 ? 8 : 4}px;border-radius:${i % 3 ? 1 : 4}px;background:${WARNA_KONFETI[i % WARNA_KONFETI.length]}`;
        tambah(el, acak(-420, 120), acak(-720, -380), 1);
      }
    } else {
      const el = document.createElement('i');
      el.innerHTML = M.OBJEK_SVG[objek];   // svg tetap dari ui/maskot.js
      tambah(el, acak(-360, -120), acak(-640, -460), 1.15);
    }
    chrome.runtime.sendMessage({ notif: 'foley', jenis: 'lempar' }).catch(() => {});
    if (!proyJalan) { proyJalan = true; proyLalu = performance.now(); requestAnimationFrame(langkahProy); }
  }
  function langkahProy(now) {
    if (document.hidden) { proyJalan = false; return; }   // tab disembunyikan: berhenti, dilanjutkan saat tampil lagi
    const dt = Math.min((now - proyLalu) / 1000, 0.05); proyLalu = now;   // dt dijepit supaya benda tidak melompat setelah tab tersendat
    for (let i = benda.length - 1; i >= 0; i--) {
      const b = benda[i];
      b.umur += dt * 1000; b.vy += 900 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.sudut += b.putar * dt;
      if (b.umur > 2600 || b.y > innerHeight + 40 || b.x < -40 || b.x > innerWidth + 40) { b.el.remove(); benda.splice(i, 1); continue; }
      b.el.style.transform = `translate3d(${b.x.toFixed(1)}px,${b.y.toFixed(1)}px,0) rotate(${b.sudut.toFixed(0)}deg) scale(${b.skala})`;
      b.el.style.opacity = b.umur > 2200 ? ((2600 - b.umur) / 400).toFixed(2) : '1';
    }
    if (benda.length) requestAnimationFrame(langkahProy); else proyJalan = false;
  }
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && benda.length && !proyJalan) { proyJalan = true; proyLalu = performance.now(); requestAnimationFrame(langkahProy); }
  });
  /* ----- mulut mengikuti suara (pesan dari latar). Suara online tidak mengirim penanda kata, jadi mulut juga berkedip sendiri tiap 140 ms ----- */
  let kepak = null;
  function mulut(fase) {
    if (fase === 'selesai' || tenang || dok.hidden) { clearInterval(kepak); kepak = null; clearTimeout(mulut.aman); delete dok.dataset.ngomong; return; }
    dok.dataset.ngomong = 'buka';
    if (fase === 'kata' && kepak) return;
    clearInterval(kepak); clearTimeout(mulut.aman);
    kepak = setInterval(() => { dok.dataset.ngomong = dok.dataset.ngomong === 'buka' ? 'tutup' : 'buka'; }, 140);
    mulut.aman = setTimeout(() => mulut('selesai'), 30000);   // pesan "selesai" hilang (latar tertidur): mulut tetap berhenti
  }
  chrome.runtime.onMessage.addListener((m) => { if (m && m.maskot === 'mulut') mulut(m.fase); if (m && m.maskot === 'kabar') ucap(m.teks, '', 12000, true); });   // kabar: Pos Cetak mati (cetak/latar.js)
  /* ----- chat mini ----- */
  const SUMBER = { chrome: 'AI di komputer', api: 'AI luar', bawaan: 'Tanpa AI', ajaran: 'Diajari teman' };
  const batasCakap = () => { ckLog.style.maxHeight = Math.max(32, Math.min(160, dok.getBoundingClientRect().top - 180)) + 'px'; };
  /** buka/tutup kotak chat. Tanpa argumen = balik keadaan. */
  function obrol(buka = cakap.hidden) {
    if (dok.hidden) return false;
    const fokusDiDalam = cakap.contains(root.activeElement);
    cakap.hidden = !buka;
    dok.classList.toggle('ngobrol', buka);
    tblObrol.setAttribute('aria-expanded', String(buka));
    if (buka) {
      const t = (globalThis.CCP_TOKOH || {})[tokohKini];
      root.querySelector('.ck-nama').textContent = ((t && t.nama) || 'Maskot').replace(/\s+(perawat|dokter.*|nutrisionis|bidan|analis.*|apoteker)$/i, '');   // nama hewannya saja supaya muat
      batasCakap(); bangun(); ckIsi.focus();
    } else if (fokusDiDalam) ting.focus();
    return buka;
  }
  function catat(siapa, teks) {
    const p = document.createElement('p');
    p.className = siapa; p.textContent = teks;   // textContent: jawaban AI tidak pernah dibaca sebagai HTML
    ckLog.appendChild(p);
    while (ckLog.children.length > 12) ckLog.firstChild.remove();
    ckLog.scrollTop = ckLog.scrollHeight;
  }
  let tanyaKe = 0;
  /** kirim pertanyaan ke latar (AI 3 jenjang), lalu terapkan jawaban: teks, emosi, baju, aksi. Mengembalikan jawaban latar. */
  async function tanya(teks) {
    teks = String(teks || '').replace(/\s+/g, ' ').trim().slice(0, 300);
    if (!teks || dok.hidden) return null;
    const ke = ++tanyaKe;
    catat('aku', teks);
    dok.classList.add('pikir'); bangun();
    let h = null;
    try {
      h = await Promise.race([chrome.runtime.sendMessage({ notif: 'tanyaAI', teks, tokoh: tokohKini, peran, ruang: (terakhir && terakhir.ruang) || '', bajuKini: S.baju }),
        new Promise((r) => setTimeout(r, 25000))]);
    } catch (e) { h = null; }
    if (ke !== tanyaKe) return h;   // sudah ada pertanyaan yang lebih baru
    dok.classList.remove('pikir');
    if (!h || !h.jawaban) h = { jawaban: 'Aku belum bisa menjawab sekarang. Coba lagi sebentar ya.', emosi: 'bingung', aksi: null, baju: null, sumber: '' };
    catat('dia', h.jawaban);
    if (h.sumber === 'ajaran' && h.tanya) {   // jempol bawah: ajaran yang tidak cocok dilupakan di semua PC
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'ck-jempol'; b.textContent = '👎'; b.title = b.ariaLabel = 'Tidak suka, lupakan jawaban ini';
      b.addEventListener('click', () => { b.disabled = true; chrome.runtime.sendMessage({ notif: 'lupakan', tanya: h.tanya }).then(() => { b.replaceWith(' (dilupakan)'); }, () => { b.disabled = false; }); });
      ckLog.lastChild.appendChild(b);
    }
    root.querySelector('.ck-sumber').textContent = SUMBER[h.sumber] || '';
    if (cakap.hidden) ucap(h.jawaban, terakhir && terakhir.ruang, 7000, true);
    emosi(h.emosi);
    if (h.baju) baju(h.baju);
    if (h.aksi) aksi(h.aksi.jenis, h.aksi);
    return h;
  }
  tblObrol.addEventListener('click', () => obrol());
  root.querySelector('.ck-tutup').addEventListener('click', () => obrol(false));
  root.querySelector('.ck-form').addEventListener('submit', (e) => { e.preventDefault(); const t = ckIsi.value; ckIsi.value = ''; tanya(t); });
  root.querySelector('.ck-cepat').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) tanya(b.dataset.t); });
  for (const jenis of ['keydown', 'keyup', 'keypress']) cakap.addEventListener(jenis, (e) => {
    e.stopPropagation();   // ketikan di chat tidak memicu pintasan halaman C-CARE
    if (jenis === 'keydown' && e.key === 'Escape') obrol(false);
  });
  document.addEventListener('pointerdown', (e) => { if (!cakap.hidden && !e.composedPath().includes(host)) obrol(false); }, { passive: true });
  /** potret keadaan (untuk uji dan Demo) */
  const keadaan = () => ({ statusKlinik: dok.classList.contains('pikir') ? 'berpikir' : (['diam', 'siaga', 'bicara', 'putus'].find((x) => dok.classList.contains(x)) || 'diam'),
    emosi: S.emosi, baju: S.baju, aksiFisik: S.aksiFisik, antre: antre.length, tokoh: tokohKini, benda: benda.length, obrol: !cakap.hidden });

  return { root, tampil, ucap, segar, emosi, baju, aksi, lempar: (objek) => aksi('lempar', { objek }), tanya, obrol, keadaan };
})();
