/* CCare Klinik · kartu "Suara maskot" di Pengaturan → Bunyi, semua profesi yang punya maskot (v3.23.0).
 * Simpan ke storage.local suaraMaskot (lihat NOTIF_POLI.getSuara); dibacakan latar notif/latar.js (speak).
 * Pengembangan maskot: kartu "Penampilan dan baju" (suaraMaskot.baju) dan "AI maskot" (suaraMaskot.ai; kunci API di maskotKunciAI, tidak pernah ditampilkan). */
(() => {
  const tab = document.getElementById('tab-bunyi');
  if (!tab || document.getElementById('kartuSuara')) return;
  const { SUARA, SUARA_KEY, getSuara, GAYA, BAJU, NAMA_BAJU, KUNCI_AI, ASAL_AI, tokohUntuk } = NOTIF_POLI, T = globalThis.CCP_TOKOH || {}, M = globalThis.CCP_MASKOT;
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
      #tab-bunyi .mt-tutup,#tab-bunyi .mu-buka{opacity:0}
      #kartuBaju,#kartuAI{margin-top:16px}
      #kartuBaju .bj-isi{display:grid;grid-template-columns:96px minmax(0,1fr);gap:16px;align-items:center;padding:12px 16px}
      #kartuBaju .bj-besar svg{display:block;width:96px;height:96px;overflow:visible}
      #kartuBaju .bj-pilih{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:8px}
      #kartuBaju .bj-pilih button{display:grid;justify-items:center;gap:4px;min-width:0;padding:8px 4px;border:1px solid var(--garis-kendali);border-radius:12px;background:var(--putih);color:var(--teks);font-size:13px;font-weight:600}
      #kartuBaju .bj-pilih button[aria-checked=true]{border-color:var(--utama);background:var(--utama-tipis);color:var(--utama-tua)}
      #kartuBaju .bj-pilih svg{display:block;width:48px;height:48px;overflow:visible}
      #kartuAI select,#kartuAI input[type=text],#kartuAI input[type=password]{width:280px;max-width:100%}
      #kartuAI .baris .t output{grid-column:2;font-size:13px;color:var(--teks-2);overflow-wrap:anywhere}
      @media (max-width:720px){#kartuBaju .bj-isi{grid-template-columns:72px minmax(0,1fr);gap:12px}#kartuBaju .bj-besar svg{width:72px;height:72px}#kartuBaju .bj-pilih{grid-template-columns:repeat(3,minmax(0,1fr))}
        #kartuAI select,#kartuAI input[type=text],#kartuAI input[type=password]{width:160px}}
      @media (max-width:640px){#kartuAI .baris .t output,#kartuSuara .baris .t output{grid-column:1}
        #kartuAI .baris>.baris-aksi{grid-column:1/-1;grid-row:auto;justify-self:stretch;flex-wrap:nowrap}#kartuAI .baris-aksi input{flex:1 1 0;width:auto;min-width:0}}
      @media (max-width:420px){#kartuBaju .bj-isi{grid-template-columns:minmax(0,1fr);justify-items:center}#kartuBaju .bj-pilih{width:100%}}
      @media (max-width:720px){#kartuSuara select,#kartuSuara #smVolume{width:160px!important}#kartuSuara .hw{grid-template-columns:48px minmax(0,1fr) auto}#kartuSuara .hw .gs{grid-column:1/-1}#kartuSuara .hw button{grid-row:1;grid-column:3}}
    </style>
    <div class="kartu" id="kartuSuara">
      <div class="kk"><h2>Suara maskot</h2><p>Maskot menyebut pasien baru dengan suara hewannya. Suara Microsoft dibacakan di komputer ini; suara Google online, jadi teksnya (termasuk nama pasien) dikirim ke Google.</p></div>
      <div class="baris"><div class="t"><b>Suara</b><span>Otomatis = suara di komputer dulu, bila tidak ada baru Google.</span></div><select id="smSuara" aria-label="Suara"></select></div>
      <div class="baris"><div class="t"><b>Jenis suara</b><span>Pilih salah satu: suara hewan (lucu, dengan sapaan) atau suara panggilan biasa yang jernih.</span></div>
        <select id="smMode" aria-label="Jenis suara"><option value="hewan">Suara hewan</option><option value="panggilan">Suara panggilan</option></select></div>
      <div class="baris p"><div class="t"><b>Nada panggilan</b><output id="smNadaO"></output></div><input type="range" id="smNada" min="0.5" max="2" step="0.05" aria-label="Nada panggilan" style="width:280px"></div>
      <div class="baris p"><div class="t"><b>Kecepatan panggilan</b><output id="smCepatO"></output></div><input type="range" id="smCepat" min="0.6" max="1.6" step="0.05" aria-label="Kecepatan panggilan" style="width:280px"></div>
      <div class="baris p"><div class="t"><b>Uji suara panggilan</b><span>"Ada pasien baru, Ibu Siti Aminah, mahasiswa, mau ke Poli Umum."</span></div><button type="button" class="kedua" id="smUji">Uji</button></div>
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
      <div class="kk"><h2>AI maskot</h2><p>Ajak maskot mengobrol lewat ikon chat di pojok kiri atasnya, klik kanan, atau Alt+klik. Urutan jawaban: AI di Chrome (teks tetap di komputer), AI luar dengan kunci Anda, lalu jawaban bawaan tanpa AI. Sebelum dikirim ke AI luar, nama pasien, NIK, nomor rekam medis, tanggal, telepon, dan email disaring.</p></div>
      <div class="baris"><div class="t"><b>Pakai AI</b><span>Mati = maskot tetap menjawab dengan jawaban bawaan.</span></div>${sk('aiAktif')}</div>
      <div class="baris"><div class="t"><b>Sumber jawaban</b><span>Otomatis mencoba berurutan dari yang paling aman.</span></div>
        <select id="aiProvider" aria-label="Sumber jawaban"><option value="otomatis">Otomatis</option><option value="lokal">AI di Chrome saja</option><option value="api">AI luar saja</option><option value="offline">Tanpa AI</option></select></div>
      <div class="baris"><div class="t"><b>AI di Chrome</b><output id="aiChrome">Memeriksa</output></div></div>
      <div class="baris"><div class="t"><b>Kunci API Gemini</b><output id="aiKunciO"></output></div>
        <div class="baris-aksi"><input type="password" id="aiKunci" aria-label="Kunci API Gemini" autocomplete="off" spellcheck="false" placeholder="Tempel kunci baru"><button type="button" class="kedua" id="aiKunciSimpan">Simpan</button><button type="button" class="kedua" id="aiKunciHapus">Hapus</button></div></div>
      <div class="baris"><div class="t"><b>Model AI luar</b><span>Nama model Gemini yang dipakai kunci Anda.</span></div><input type="text" id="aiModel" aria-label="Model AI luar" maxlength="60" spellcheck="false"></div>
      <div class="baris"><div class="t"><b>Bacakan jawaban</b><span>Jawaban chat dibacakan dengan suara maskot.</span></div>${sk('aiBacakan')}</div>
      <div class="baris"><div class="t"><b>Uji AI</b><output id="aiUjiO">Mengirim "Halo, semangati aku" lalu menampilkan jawaban dan sumbernya.</output></div><button type="button" class="kedua" id="aiUji">Uji</button></div>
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
      $('bjBesar').innerHTML = M.rakit(tokoh, sm.baju);   // svg dari ui/maskot.js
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
      $('aiKunciO').textContent = !s.kunci ? 'Belum ada kunci. AI luar tidak dipakai.' : s.izin ? 'Kunci tersimpan di komputer ini (tidak ditampilkan).' : 'Kunci tersimpan, tetapi izin situs Gemini belum diberikan.';
      $('aiKunciHapus').disabled = !s.kunci;
    };
    $('aiKunciSimpan').addEventListener('click', async () => {
      const k = $('aiKunci').value.trim();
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
      const h = await chrome.runtime.sendMessage({ notif: 'tanyaAI', teks: 'Halo, semangati aku', tokoh: tokohUntuk(peran, 'umum'), peran, ruang: 'umum', bajuKini: sm.baju }).catch(() => null);
      $('aiUjiO').textContent = h && h.jawaban ? `"${h.jawaban}" Sumber: ${SUMBER[h.sumber] || h.sumber}.` : 'Tidak ada jawaban dari latar ekstensi.';
      $('aiUji').disabled = false;
    });
    status();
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
    pasangBaju(); pasangAI();
    chrome.tts.getVoices((vs) => {
      const id = (vs || []).filter((v) => /^id/i.test(v.lang || '') && v.voiceName);
      const opsi = [new Option('Otomatis', '')]
        .concat(id.map((v) => new Option(v.voiceName + (v.remote ? ' · online' : ' · di komputer'), v.voiceName)));
      $('smSuara').replaceChildren(...opsi);
      $('smSuara').value = sm.voiceName || '';
      $('smSuara').addEventListener('change', (e) => { sm.voiceName = e.target.value; simpan(); });
    });
  })();
})();
