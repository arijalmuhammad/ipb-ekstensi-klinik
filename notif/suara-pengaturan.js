/* CCare Klinik · kartu "Suara maskot" di Pengaturan → Bunyi, semua profesi yang punya maskot (v3.23.0).
 * Simpan ke storage.local suaraMaskot (lihat NOTIF_POLI.getSuara); dibacakan latar notif/latar.js (speak).
 * v3.31.0: kartu "Penampilan dan baju" dan "AI maskot" dihapus; pengembangannya di paket maskot-ccare-0.3.0 (MASKOT.md). Nilai tersimpan (baju, ai, kunci) tidak dihapus. */
(() => {
  const tab = document.getElementById('tab-bunyi');
  if (!tab || document.getElementById('kartuSuara')) return;
  const { SUARA, SUARA_KEY, getSuara, GAYA } = NOTIF_POLI, T = globalThis.CCP_TOKOH || {};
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
      @media (max-width:640px){#kartuSuara .baris .t output{grid-column:1}}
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
