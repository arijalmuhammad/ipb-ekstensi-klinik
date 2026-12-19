/* CCare Klinik · tab Pengaturan → Maskot (v3.32.0), semua profesi yang punya maskot.
 * Kartu: Suara maskot (suaraMaskot, dibacakan notif/latar.js speak), Penampilan dan baju (suaraMaskot.baju),
 * Otak maskot (suaraMaskot.ai; kunci API di maskotKunciAI, tidak pernah ditampilkan), Memori tumbuh (maskotMemori, dibagi ke semua PC lewat server cetak). */
(() => {
  const tab = document.getElementById('tab-maskot');
  if (!tab || document.getElementById('kartuSuara')) return;
  const { SUARA, SUARA_KEY, getSuara, GAYA, BAJU, NAMA_BAJU, KUNCI_AI, ASAL_AI, tokohUntuk, WATAK, NAMA_EMOSI, MEMORI_KEY, DAFTAR_MEMORI, butirMemori, ALAMI } = NOTIF_POLI, T = globalThis.CCP_TOKOH || {}, M = globalThis.CCP_MASKOT;
  const sk = (id) => `<label class="sk"><input type="checkbox" role="switch" id="${id}"></label>`;
  tab.querySelector(':scope > .kosong-tab')?.remove();
  tab.insertAdjacentHTML('beforeend', `
    <style>
      #kartuSuara select{width:280px;max-width:100%}
      #kartuSuara input[type=range]{width:100%;padding:0;background:none;border:0;accent-color:var(--c,var(--utama))}
      #kartuSuara .hw{display:grid;grid-template-columns:48px minmax(0,1fr) minmax(0,1fr) minmax(0,1fr) auto;gap:12px;align-items:center;padding:8px 16px;border-top:1px solid var(--pemisah)}
      #kartuSuara .hw svg{display:block;width:48px;height:48px;overflow:visible}
      #kartuSuara .hw label{display:grid;gap:4px;font-size:13px;color:var(--teks-2)}
      #kartuSuara .hw input[type=text]{width:100%}
      #kartuSuara[data-mode=hewan] .p,#kartuSuara[data-mode=panggilan] .h{display:none}
      #kartuSuara .baris .t output{grid-column:2;font-size:13px;color:var(--teks-2)}
      #tab-maskot .mt-tutup,#tab-maskot .mu-buka{opacity:0}
      #kartuSuara,#kartuBaju,#kartuAI,#kartuMemori{margin-top:16px}
      #kartuMaskot .mk{display:grid;grid-template-columns:64px minmax(0,1fr) auto;gap:16px;align-items:center;border-bottom:0}
      #kartuMaskot svg{display:block;width:64px;height:64px;overflow:visible}
      #kartuBaju .bj-isi{display:grid;grid-template-columns:96px minmax(0,1fr);gap:16px;align-items:center;padding:12px 16px}
      #kartuBaju .bj-besar svg{display:block;width:96px;height:96px;overflow:visible}
      #kartuBaju .bj-pilih{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:8px}
      #kartuBaju .bj-pilih button{display:grid;justify-items:center;gap:4px;min-width:0;padding:8px 4px;border:1px solid var(--garis-kendali);border-radius:12px;background:var(--putih);color:var(--teks);font-size:13px;font-weight:600}
      #kartuBaju .bj-pilih button[aria-checked=true]{border-color:var(--utama);background:var(--utama-tipis);color:var(--utama-tua)}
      #kartuBaju .bj-pilih svg{display:block;width:48px;height:48px;overflow:visible}
      #kartuAI select,#kartuAI input[type=text],#kartuAI input[type=password]{width:280px;max-width:100%}
      #kartuAI .baris .t output{grid-column:2;font-size:13px;color:var(--teks-2);overflow-wrap:anywhere}
      #kartuMemori .kk h2{display:flex;gap:8px;align-items:center}
      #kartuMemori .lencana{font-size:12px;line-height:16px;font-weight:600;padding:2px 8px;border-radius:999px;background:var(--utama-tipis);color:var(--utama-tua)}
      #kartuMemori .mm{display:grid;grid-template-columns:96px minmax(0,1fr) 64px auto;gap:12px;align-items:center;padding:8px 16px;border-top:1px solid var(--pemisah);font-size:13px}
      #kartuMemori .mm span:first-child{color:var(--teks-2)}
      #kartuMemori .mm span:nth-child(2){overflow-wrap:anywhere}
      #kartuMemori .mm i{display:block;height:4px;border-radius:999px;background:var(--pemisah);overflow:hidden}
      #kartuMemori .mm i b{display:block;height:100%;background:var(--utama)}
      @media (max-width:640px){#kartuMemori .mm{grid-template-columns:minmax(0,1fr) auto}#kartuMemori .mm span:first-child,#kartuMemori .mm i{display:none}}
      @media (max-width:720px){#kartuBaju .bj-isi{grid-template-columns:72px minmax(0,1fr);gap:12px}#kartuBaju .bj-besar svg{width:72px;height:72px}#kartuBaju .bj-pilih{grid-template-columns:repeat(3,minmax(0,1fr))}
        #kartuAI select,#kartuAI input[type=text],#kartuAI input[type=password]{width:160px}}
      @media (max-width:640px){#kartuAI .baris .t output,#kartuSuara .baris .t output{grid-column:1}
        #kartuAI .baris>.baris-aksi{grid-column:1/-1;grid-row:auto;justify-self:stretch;flex-wrap:nowrap}#kartuAI .baris-aksi input{flex:1 1 0;width:auto;min-width:0}}
      @media (max-width:420px){#kartuBaju .bj-isi{grid-template-columns:minmax(0,1fr);justify-items:center}#kartuBaju .bj-pilih{width:100%}}
      @media (max-width:720px){#kartuSuara select,#kartuSuara #smVolume{width:160px!important}#kartuSuara .hw{grid-template-columns:48px minmax(0,1fr) auto}#kartuSuara .hw .gs{grid-column:1/-1}#kartuSuara .hw button{grid-row:1;grid-column:3}}
    </style>
    <div class="kartu" id="kartuMaskot">
      <div class="kk mk"><div id="mkGambar" aria-hidden="true"></div><div><h2>Maskot</h2><p id="mkInfo"></p></div><label class="sk">Otak AI<input type="checkbox" role="switch" id="aiAktif"></label></div>
    </div>
    <div class="kartu" id="kartuSuara">
      <div class="kk"><h2>Suara maskot</h2><p>Maskot menyebut pasien baru dengan suara seperti petugas panggil. Suara Gadis dan Ardi online lewat Microsoft, suara Google lewat Google: teksnya (termasuk nama pasien) dikirim ke sana. Suara lain dibacakan di komputer ini.</p></div>
      <div class="baris"><div class="t"><b>Suara</b><span>Otomatis = Gadis, sama dengan Aplikasi Klinik. Tidak tersedia: Google, lalu suara di komputer.</span></div><select id="smSuara" aria-label="Suara"></select></div>
      <div class="baris" id="smAlami" hidden><div class="t"><b>Suara Gadis dan Ardi di Chrome</b><output id="smAlamiO" aria-live="polite">Memeriksa</output></div>
        <button type="button" class="kedua" id="smAlamiUnduh" hidden>Unduh pemasang</button></div>
      <div class="baris"><div class="t"><b>Jenis suara</b><span>Pilih salah satu: suara hewan (lucu, dengan sapaan) atau suara panggilan biasa yang jernih.</span></div>
        <select id="smMode" aria-label="Jenis suara"><option value="hewan">Suara hewan</option><option value="panggilan">Suara panggilan</option></select></div>
      <div class="baris p"><div class="t"><b>Nada panggilan</b><output id="smNadaO"></output></div><input type="range" id="smNada" min="0.5" max="2" step="0.05" aria-label="Nada panggilan" style="width:280px"></div>
      <div class="baris p"><div class="t"><b>Kecepatan panggilan</b><output id="smCepatO"></output></div><input type="range" id="smCepat" min="0.6" max="1.6" step="0.05" aria-label="Kecepatan panggilan" style="width:280px"></div>
      <div class="baris p"><div class="t"><b>Uji suara panggilan</b><span>"Pasien baru. Ibu Siti Aminah, mahasiswa, di Poli Umum."</span></div><button type="button" class="kedua" id="smUji">Uji</button></div>
      <div class="baris h"><div class="t"><b>Gaya suara</b><span>Kartun = nada tinggi dan cepat untuk semua hewan.</span></div>
        <select id="smGaya" aria-label="Gaya suara"><option value="biasa">Biasa</option><option value="kartun">Kartun</option><option value="super">Kartun super</option></select></div>
      <div class="baris"><div class="t"><b>Volume</b></div><input type="range" id="smVolume" min="0" max="1" step="0.05" aria-label="Volume suara maskot" style="width:280px"></div>
      <div class="baris"><div class="t"><b>Sebut pasien baru</b><span>Nama, jenis pasien, dan poli.</span></div>${sk('smSebut')}</div>
      <div class="baris"><div class="t"><b>Sebut jenis pasien</b><span>Mis. "mahasiswa", "keluarga pegawai".</span></div>${sk('smJenis')}</div>
      <div class="baris h"><div class="t"><b>Sapaan hewan</b><span>"Meong!", "Mbeee!" sebelum kalimat.</span></div>${sk('smSapa')}</div>
      <div class="baris h"><div class="t"><b>Efek suara hewan</b><span>Bunyi pendek khas hewan sebelum kalimat, tanpa internet.</span></div>${sk('smEfek')}</div>
      <div class="baris"><div class="t"><b>Kalimat bergantian</b><span>4 pola kalimat bergiliran. Mati = selalu pola pertama.</span></div>${sk('smGilir')}</div>
      <div class="baris h"><div class="t"><b>Per hewan</b><span>Sapaan, nada, dan kecepatan masing-masing.</span></div><button type="button" class="kedua" id="smBawaan">Kembalikan bawaan</button></div>
      <div id="smHewan" class="h"></div>
    </div>
    <div class="kartu" id="kartuBaju">
      <div class="kk"><h2>Penampilan dan baju</h2><p>Baju dipakai maskot di semua halaman dan langsung berganti tanpa memuat ulang.</p></div>
      <div class="bj-isi"><div class="bj-besar" id="bjBesar" aria-hidden="true"></div><div class="bj-pilih" id="bjPilih" role="radiogroup" aria-label="Baju maskot"></div></div>
    </div>
    <div class="kartu" id="kartuAI">
      <div class="kk"><h2>Otak maskot</h2><p>Ajak maskot mengobrol lewat ikon chat di pojok kiri atasnya, klik kanan, atau Alt+klik. Watak per hewan, emosi yang berpindah pelan, menolak urusan klinis, darurat diarahkan ke dokter jaga. Urutan jawaban: AI di Chrome (teks tetap di komputer), AI luar dengan kunci Anda, lalu jawaban bawaan tanpa AI.</p></div>
      <div class="baris"><div class="t"><b>Sumber jawaban</b><span>Otomatis mencoba berurutan dari yang paling aman.</span></div>
        <select id="aiProvider" aria-label="Sumber jawaban"><option value="otomatis">Otomatis</option><option value="lokal">AI di Chrome saja</option><option value="api">AI luar saja</option><option value="offline">Tanpa AI</option></select></div>
      <div class="baris"><div class="t"><b>AI di Chrome</b><output id="aiChrome">Memeriksa</output></div></div>
      <div class="baris"><div class="t"><b>Kunci API Gemini</b><output id="aiKunciO"></output></div>
        <div class="baris-aksi"><input type="password" id="aiKunci" aria-label="Kunci API Gemini" autocomplete="off" spellcheck="false" placeholder="Tempel kunci baru"><button type="button" class="kedua" id="aiKunciSimpan">Simpan</button><button type="button" class="kedua" id="aiKunciHapus">Hapus</button></div></div>
      <div class="baris"><div class="t"><b>Model AI luar</b><span>Nama model Gemini. Bawaan: gemini-4-hydrogen.</span></div><input type="text" id="aiModel" aria-label="Model AI luar" maxlength="60" spellcheck="false"></div>
      <div class="baris"><div class="t"><b>Bacakan jawaban</b><span>Jawaban chat dibacakan dengan suara maskot.</span></div>${sk('aiBacakan')}</div>
      <div class="baris"><div class="t"><b>Uji otak</b><output id="aiUjiO">Kirim "haha gapapa, belum duduk dari pagi" dan lihat emosinya.</output></div><button type="button" class="kedua" id="aiUji">Uji</button></div>
    </div>
    <div class="kartu" id="kartuMemori">
      <div class="kk"><h2>Memori tumbuh <span class="lencana" id="mmJumlah"></span></h2><p>Belajar sendiri, tanpa perlu diajari. Setiap obrolan menambah: panggilan akrab, kesukaan, candaan, kebiasaan kerja, dan suasana hati terakhir. Dibagi ke semua PC klinik lewat server cetak Unit Kesehatan. Data pasien (nama, NIK, RM, tanggal, telepon) tidak disimpan ke memori, tapi maskot tetap bisa menyebut nama pasien saat mengobrol. Ke AI luar, nama diganti [nama] lalu dikembalikan di komputer ini.</p></div>
      <div id="mmDaftar"></div>
      <div class="baris"><div class="t"><b>Kosongkan memori</b><span>Maskot kembali seperti baru di semua PC.</span></div><button type="button" class="kedua" id="mmKosong">Kosongkan</button></div>
    </div>`);
  const $ = (id) => document.getElementById(id);
  let sm = null;
  const simpan = async () => {
    await chrome.storage.local.set({ [SUARA_KEY]: sm });
    const e = $('statusSimpan'); if (e) { e.textContent = 'Tersimpan'; clearTimeout(simpan.j); simpan.j = setTimeout(() => { e.textContent = ''; }, 1600); }
  };
  function hewan() {
    $('smHewan').replaceChildren(...Object.keys(SUARA).map((k) => {
      const h = sm.hewan[k], t = T[k] || {}, b = document.createElement('div');
      b.className = 'hw'; b.style.setProperty('--c', t.aksen || '');
      b.innerHTML = (t.svg || '<span></span>') + `<input type="text" maxlength="24" aria-label="Sapaan"><label class="gs">Nada <output></output><input type="range" min="0.5" max="2" step="0.05"></label><label class="gs">Kecepatan <output></output><input type="range" min="0.6" max="1.6" step="0.05"></label><button type="button" class="kedua">Uji</button>`;
      const [sapa, nada, cepat] = b.querySelectorAll('input'), [on, oc] = b.querySelectorAll('output');
      sapa.setAttribute('aria-label', 'Sapaan ' + (t.nama || k));
      sapa.value = h.sapa; nada.value = on.textContent = h.nada; cepat.value = oc.textContent = h.cepat;
      sapa.addEventListener('change', () => { h.sapa = sapa.value.trim(); simpan(); });
      nada.addEventListener('input', () => { on.textContent = nada.value; });
      cepat.addEventListener('input', () => { oc.textContent = cepat.value; });
      nada.addEventListener('change', () => { h.nada = Number(nada.value); simpan(); });
      cepat.addEventListener('change', () => { h.cepat = Number(cepat.value); simpan(); });
      b.querySelector('button').addEventListener('click', () => chrome.runtime.sendMessage({ notif: 'testVoice', tokoh: k }).catch(() => {}));
      return b;
    }));
  }
  /* ----- Penampilan dan baju: pratinjau besar + 6 pilihan (tokoh mengikuti profesi) ----- */
  async function pasangBaju() {
    if (!M) { $('kartuBaju').hidden = true; return; }
    const tokoh = tokohUntuk((await chrome.storage.local.get('peran')).peran || '', 'umum');
    const lukis = () => {
      $('bjBesar').innerHTML = $('mkGambar').innerHTML = M.rakit(tokoh, sm.baju);   // svg dari ui/maskot.js; kartu atas ikut berganti baju
      $('bjPilih').querySelectorAll('button').forEach((b) => { const pilih = b.dataset.b === sm.baju; b.setAttribute('aria-checked', String(pilih)); b.tabIndex = pilih ? 0 : -1; });
    };
    $('bjPilih').replaceChildren(...BAJU.map((b) => {
      const t = document.createElement('button');
      t.type = 'button'; t.setAttribute('role', 'radio'); t.dataset.b = b;
      t.innerHTML = M.rakit(tokoh, b) + '<span></span>';
      t.lastChild.textContent = NAMA_BAJU[b];
      t.addEventListener('click', () => { sm.baju = b; lukis(); simpan(); });
      return t;
    }));
    $('bjPilih').addEventListener('keydown', (e) => {   // panah = pindah pilihan, seperti kelompok radio
      const arah = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!arah) return;
      e.preventDefault();
      const t = $('bjPilih').children[(BAJU.indexOf(sm.baju) + arah + BAJU.length) % BAJU.length];
      t.click(); t.focus();
    });
    chrome.storage.onChanged.addListener((u, area) => {   // baju diganti dari chat maskot di tab lain
      const b = area === 'local' && u[SUARA_KEY] && (u[SUARA_KEY].newValue || {}).baju;
      if (b && b !== sm.baju && BAJU.includes(b)) { sm.baju = b; lukis(); }
    });
    lukis();
  }
  /* ----- AI maskot ----- */
  function pasangAI() {
    const ai = sm.ai;
    $('aiAktif').checked = ai.aktif !== false; $('aiBacakan').checked = ai.bacakan !== false; $('aiProvider').value = ai.provider; $('aiModel').value = ai.model;
    $('aiAktif').addEventListener('change', (e) => { ai.aktif = e.target.checked; simpan(); });
    $('aiBacakan').addEventListener('change', (e) => { ai.bacakan = e.target.checked; simpan(); });
    $('aiProvider').addEventListener('change', (e) => { ai.provider = e.target.value; simpan(); });
    $('aiModel').addEventListener('change', (e) => { ai.model = e.target.value.trim() || NOTIF_POLI.AI_BAWAAN.model; e.target.value = ai.model; simpan(); });
    const STATUS_CHROME = { available: 'Siap dipakai. Teks tidak keluar dari komputer.', downloadable: 'Model belum diunduh di Chrome ini.', downloading: 'Chrome sedang mengunduh modelnya.' };
    const status = async () => {
      const s = await chrome.runtime.sendMessage({ notif: 'aiStatus' }).catch(() => null) || {};
      $('aiChrome').textContent = STATUS_CHROME[s.chrome] || 'Tidak tersedia di Chrome ini.';
      $('aiKunciO').textContent = !s.kunci ? 'Belum ada kunci. AI luar tidak dipakai.'
        : s.bersama ? (s.izin ? 'Memakai kunci bersama dari server cetak (tidak ditampilkan).' : 'Kunci bersama dari server cetak siap. Tekan Izinkan sekali untuk menyalakan AI luar.')
        : s.izin ? 'Kunci tersimpan di komputer ini (tidak ditampilkan).' : 'Kunci tersimpan, tetapi izin situs Gemini belum diberikan.';
      $('aiKunciSimpan').textContent = s.kunci && !s.izin ? 'Izinkan' : 'Simpan';
      $('aiKunciHapus').disabled = !s.kunci || s.bersama;   // kunci bersama hanya bisa diganti di server
    };
    $('aiKunciSimpan').addEventListener('click', async () => {
      const k = $('aiKunci').value.trim();
      if (!k && $('aiKunciSimpan').textContent === 'Izinkan') { await chrome.permissions.request({ origins: [ASAL_AI] }).catch(() => false); return status(); }   // kunci sudah ada (bersama/lokal), tinggal izin situs
      if (!k) { $('aiKunciO').textContent = 'Tempel kuncinya dulu.'; $('aiKunci').focus(); return; }
      const izin = await chrome.permissions.request({ origins: [ASAL_AI] }).catch(() => false);   // harus dari klik pengguna
      await chrome.storage.local.set({ [KUNCI_AI]: k });
      $('aiKunci').value = '';
      await status();
      if (!izin) $('aiKunciO').textContent = 'Kunci tersimpan, tetapi izin situs Gemini ditolak. AI luar tidak dipakai.';
    });
    $('aiKunciHapus').addEventListener('click', async () => { await chrome.storage.local.remove(KUNCI_AI); await chrome.permissions.remove({ origins: [ASAL_AI] }).catch(() => {}); status(); });
    const SUMBER = { chrome: 'AI di Chrome', api: 'AI luar', bawaan: 'jawaban bawaan (tanpa AI)' };
    $('aiUji').addEventListener('click', async () => {
      $('aiUji').disabled = true; $('aiUjiO').textContent = 'Menunggu jawaban';
      const peran = (await chrome.storage.local.get('peran')).peran || '';
      const h = await chrome.runtime.sendMessage({ notif: 'tanyaAI', teks: 'haha gapapa, belum duduk dari pagi', tokoh: tokohUntuk(peran, 'umum'), peran, ruang: 'umum', bajuKini: sm.baju }).catch(() => null);
      $('aiUjiO').textContent = h && h.jawaban ? `"${h.jawaban}" Emosi: ${(NAMA_EMOSI[h.emosi] || h.emosi).toLowerCase()}. Sumber: ${SUMBER[h.sumber] || h.sumber}.` : 'Tidak ada jawaban dari latar ekstensi.';
      $('aiUji').disabled = false;
    });
    status();
  }
  /* ----- Memori tumbuh: daftar butir (bar = urutan terbaru per kategori), hapus satu, kosongkan ----- */
  const KATEGORI = { sapaan_akrab: 'Panggilan', preferensi: 'Kesukaan', candaan: 'Candaan', kebiasaan: 'Kebiasaan', jejak_emosi: 'Suasana' };
  async function pasangMemori() {
    const m = (await chrome.storage.local.get(MEMORI_KEY))[MEMORI_KEY] || {};
    $('mmJumlah').textContent = `${butirMemori(m)} butir · ${m.obrolan || 0} obrolan`;
    const peran = (await chrome.storage.local.get('peran')).peran || '', k = tokohUntuk(peran, 'umum');   // kartu atas: hewan profesi ini, watak, memori
    $('mkInfo').textContent = `${NOTIF_POLI.NAMA_TOKOH[k] || 'Maskot'} · teman kerja ${peran ? peran[0].toUpperCase() + peran.slice(1) : 'petugas'}. Watak: ${WATAK[k] || 'hangat dan peka'}. Memori: ${$('mmJumlah').textContent}.`;
    const baris = [];
    const tambah = (k, isi, i, n) => {
      const b = document.createElement('div'); b.className = 'mm';
      const kat = document.createElement('span'), teks = document.createElement('span'), bar = document.createElement('i'), isiBar = document.createElement('b'), hapus = document.createElement('button');
      kat.textContent = KATEGORI[k]; teks.textContent = k === 'jejak_emosi' ? (NAMA_EMOSI[isi] || isi) : isi;   // textContent: isi dari AI tidak dibaca sebagai HTML
      isiBar.style.width = Math.round(((i + 1) / n) * 100) + '%'; bar.appendChild(isiBar);
      hapus.type = 'button'; hapus.className = 'kedua'; hapus.textContent = 'Hapus'; hapus.ariaLabel = 'Hapus ' + teks.textContent;
      hapus.addEventListener('click', async () => {
        const kini = (await chrome.storage.local.get(MEMORI_KEY))[MEMORI_KEY] || {};
        if (k === 'sapaan_akrab') kini.sapaan_akrab = ''; else kini[k] = (kini[k] || []).filter((x) => x !== isi);
        await chrome.storage.local.set({ [MEMORI_KEY]: kini }); pasangMemori();
      });
      b.append(kat, teks, bar, hapus); baris.push(b);
    };
    if (m.sapaan_akrab) tambah('sapaan_akrab', m.sapaan_akrab, 0, 1);
    for (const k of DAFTAR_MEMORI) { const d = m[k] || []; d.forEach((x, i) => tambah(k, x, i, d.length)); }
    $('mmDaftar').replaceChildren(...baris);
    $('mmKosong').disabled = !butirMemori(m) && !m.obrolan;
  }
  (async () => {
    sm = await getSuara();
    const ikat = (id, kunci) => { $(id).checked = !!sm[kunci]; $(id).addEventListener('change', (e) => { sm[kunci] = e.target.checked; simpan(); }); };
    ikat('smSebut', 'sebut'); ikat('smJenis', 'jenis'); ikat('smSapa', 'sapa'); ikat('smEfek', 'efek'); ikat('smGilir', 'gilir');
    const mode = () => { $('kartuSuara').dataset.mode = sm.mode === 'panggilan' ? 'panggilan' : 'hewan'; };
    $('smMode').value = sm.mode === 'panggilan' ? 'panggilan' : 'hewan'; mode();
    $('smMode').addEventListener('change', (e) => { sm.mode = e.target.value; mode(); simpan(); });
    for (const [id, k] of [['smNada', 'nada'], ['smCepat', 'cepat']]) {
      $(id).value = $(id + 'O').textContent = sm.panggil[k];
      $(id).addEventListener('input', (e) => { $(id + 'O').textContent = e.target.value; });
      $(id).addEventListener('change', (e) => { sm.panggil[k] = Number(e.target.value); simpan(); });
    }
    $('smUji').addEventListener('click', () => chrome.runtime.sendMessage({ notif: 'testVoice', tokoh: '' }).catch(() => {}));
    $('smGaya').value = GAYA[sm.gaya] ? sm.gaya : 'biasa';
    $('smGaya').addEventListener('change', (e) => { sm.gaya = e.target.value; simpan(); });
    $('smVolume').value = sm.volume;
    $('smVolume').addEventListener('change', (e) => { sm.volume = Number(e.target.value); simpan(); });
    $('smBawaan').addEventListener('click', async () => { sm.hewan = {}; sm.gaya = 'biasa'; await simpan(); sm = await getSuara(); $('smGaya').value = 'biasa'; hewan(); });
    hewan();
    pasangBaju(); pasangAI(); pasangMemori();
    chrome.runtime.sendMessage({ notif: 'tarikMemori' }).catch(() => {});   // memori bersama terbaru dari server; daftar ikut berganti lewat onChanged
    $('mmKosong').addEventListener('click', async () => { await chrome.storage.local.remove(MEMORI_KEY); pasangMemori(); });
    chrome.storage.onChanged.addListener((u, area) => { if (area === 'local' && u[MEMORI_KEY]) pasangMemori(); });
    $('smAlamiUnduh').addEventListener('click', () => { const a = document.createElement('a'); a.href = chrome.runtime.getURL('notif/PASANG-SUARA.bat'); a.download = 'PASANG-SUARA.bat'; a.click();
      $('smAlamiO').textContent = 'Terunduh. Klik 2× PASANG-SUARA.bat di folder Unduhan (bila Chrome bertanya, pilih Simpan), lalu buka lagi halaman ini.'; });
    chrome.runtime.sendMessage({ notif: 'suaraAlami' }).then((r) => {
      $('smAlami').hidden = !r || r.status === 'bawaan';
      $('smAlamiUnduh').hidden = !r || r.status !== 'belum';
      $('smAlamiO').textContent = r && r.status === 'terpasang' ? 'Terpasang dan siap.' : 'Belum aktif di komputer ini: jalankan pemasangnya sekali. Sudah pernah? Periksa internet. Sementara dipakai suara Google.';
    }).catch(() => {});
    chrome.tts.getVoices((vs) => {
      const id = (vs || []).filter((v) => /^id/i.test(v.lang || '') && v.voiceName);
      const opsi = [new Option('Otomatis (Gadis)', ''), new Option('Gadis · perempuan, alami', ALAMI[0]), new Option('Ardi · laki-laki, alami', ALAMI[1])]
        .concat(id.map((v) => new Option(v.voiceName + (v.remote ? ' · online' : ' · di komputer'), v.voiceName)));
      $('smSuara').replaceChildren(...opsi);
      $('smSuara').value = sm.voiceName || '';
      $('smSuara').addEventListener('change', (e) => { sm.voiceName = e.target.value; simpan(); });
    });
  })();
})();
