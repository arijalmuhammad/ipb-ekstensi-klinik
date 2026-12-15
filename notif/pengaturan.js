/* CCare Klinik · kartu "Notif Poli" di Pengaturan → Bunyi (Perawat & Dokter; Dokter tanpa baris bunyi/suara). Isi sama dengan popup "Notif Poli C-Care" v2.3.0,
 * tanpa tombol 📍 (halaman Pengaturan bukan tab C-CARE): ID diisi manual, ditempel dari alamat, atau Deteksi. */
(() => {
  const tab = document.getElementById('tab-bunyi');
  if (!tab || document.getElementById('kartuNotif')) return;
  const { ROOMS, SOUNDS, getCfg, updateCfg, cleanId } = NOTIF_POLI;
  const sk = (id, teks = '') => `<label class="sk"><input type="checkbox" role="switch" id="${id}"><span class="st">${teks}</span></label>`;
  tab.querySelector(':scope > .kosong-tab')?.remove();
  tab.insertAdjacentHTML('beforeend', `
    <style>
      #kartuNotif .aksi{justify-content:flex-end;flex-wrap:nowrap;gap:8px;width:280px;max-width:100%}
      #kartuNotif .aksi select{flex:1;min-width:0}
      #kartuNotif input.id{width:96px;flex:none}
      #kartuNotif input[type=range]{width:280px;max-width:100%;padding:0;background:none;border:0;accent-color:var(--utama)}
      #kartuNotif input[aria-invalid=true]{border-color:var(--merah)}
    </style>
    <div class="kartu" id="kartuNotif">
      <div class="kk"><h2>Notif Poli</h2><p>Nada dan nama pasien disebut saat ada pasien baru <b>Menunggu Pemeriksaan</b> di ruangan yang dipilih. Status dan jumlah menunggu tampil pada maskot di kanan bawah C-CARE.</p></div>
      <div class="baris utama"><div class="t"><b>Notif Poli aktif</b><span id="notifStatus">Memeriksa…</span></div>${sk('notifMaster')}</div>
      <div id="notifRuang"></div>
      <div class="baris"><div class="t"><b>ID ruangan</b><span>Angka dari alamat /Poli/Index/ID (boleh tempel alamat lengkap). Deteksi mengisi otomatis dari menu C-CARE yang sudah login.</span></div>
        <button type="button" class="kedua" id="notifDeteksi">Deteksi ID</button></div>
      <div class="baris"><div class="t"><b>Status dipantau</b><span>Menunggu Pemeriksaan Perawat dan/atau Dokter.</span></div>
        <div class="aksi">${sk('notifStPerawat', 'Perawat')}${sk('notifStDokter', 'Dokter')}</div></div>
      <div class="baris"><div class="t"><b>Nada</b><span>Diputar sebelum nama pasien disebut.</span></div>
        <div class="aksi"><select id="notifNada" aria-label="Nada"></select><button type="button" class="kedua" id="notifCobaNada">Coba</button></div></div>
      <div class="baris"><div class="t"><b>Volume</b></div><input type="range" id="notifVolume" min="0" max="1" step="0.05" aria-label="Volume"></div>
      <div class="baris"><div class="t"><b>Sebut nama pasien</b><span>"Ada pasien baru, Ibu Nama, mahasiswa, mau ke Poli Umum." dengan suara hewan maskot.</span></div>${sk('notifSebut')}</div>
      <div class="baris"><div class="t"><b>Suara</b></div>
        <div class="aksi"><select id="notifSuara" aria-label="Suara"></select><button type="button" class="kedua" id="notifCobaSuara">Coba</button></div></div>
      <div class="baris"><div class="t"><b>Kecepatan bicara</b></div><input type="range" id="notifKecepatan" min="0.6" max="1.4" step="0.05" aria-label="Kecepatan bicara"></div>
    </div>`);
  const $ = (id) => document.getElementById(id);
  let cfg = null;
  const simpan = async (fn) => { cfg = await updateCfg(fn); const e = $('statusSimpan'); if (e) { e.textContent = 'Tersimpan'; clearTimeout(simpan.j); simpan.j = setTimeout(() => { e.textContent = ''; }, 1600); } };

  function ruang() {
    $('notifRuang').replaceChildren(...ROOMS.map((r) => {
      const b = document.createElement('div');
      b.className = 'baris';
      b.innerHTML = `<div class="t"><b></b></div><div class="aksi"><input type="text" class="id" inputmode="numeric" placeholder="ID" aria-label="ID ruangan">${sk('notifR-' + r.key)}</div>`;
      b.querySelector('b').textContent = r.name;
      const inp = b.querySelector('input.id'), cb = b.querySelector('input[type=checkbox]');
      cb.setAttribute('aria-label', 'Pantau ' + r.name);
      inp.value = cleanId(cfg.ids[r.key]);
      cb.checked = !!cfg.enabled[r.key];
      cb.addEventListener('change', async () => {
        await simpan((c) => { c.enabled[r.key] = cb.checked; });
        if (cb.checked && !cleanId(cfg.ids[r.key])) deteksi(true);
      });
      inp.addEventListener('change', async () => {
        const v = cleanId(inp.value);
        if (inp.value.trim() && !v) { inp.setAttribute('aria-invalid', 'true'); return; }
        inp.removeAttribute('aria-invalid');
        await simpan((c) => { c.ids[r.key] = v; });
        inp.value = cleanId(cfg.ids[r.key]);
      });
      return b;
    }));
  }

  async function deteksi(senyap) {
    const tombol = $('notifDeteksi');
    tombol.disabled = true;
    try {
      const res = await chrome.runtime.sendMessage({ notif: 'detect' });
      cfg = await getCfg();
      ruang();
      const n = res && res.found ? Object.keys(res.found).length : 0;
      if (!senyap) $('notifStatus').textContent = n ? n + ' ruangan terdeteksi, ID terisi.' : 'Belum terdeteksi. Buka C-CARE (sudah login) lalu coba lagi, atau isi manual.';
    } catch (e) { if (!senyap) $('notifStatus').textContent = 'Gagal mendeteksi: ' + (e.message || e); }
    tombol.disabled = false;
  }

  async function status() {
    const st = (await chrome.storage.local.get('notifStatus')).notifStatus || {};
    let t = 'Belum ada pemeriksaan.';
    if (!cfg.master) t = 'Dijeda.';
    else if (st.error === 'LOGIN') t = 'Login C-CARE dulu.';
    else if (st.ts) { const d = new Date(st.ts), p = (n) => String(n).padStart(2, '0'); t = 'Cek terakhir ' + p(d.getHours()) + ':' + p(d.getMinutes()) + ' · ' + (st.waiting || 0) + ' menunggu.'; }
    $('notifStatus').textContent = t;
  }

  (async () => {
    cfg = await getCfg();
    $('notifNada').replaceChildren(...SOUNDS.map((o) => new Option(o.name, o.key)));
    $('notifMaster').checked = !!cfg.master;
    $('notifStPerawat').checked = !!cfg.statuses.perawat;
    $('notifStDokter').checked = !!cfg.statuses.dokter;
    $('notifNada').value = cfg.sound;
    $('notifVolume').value = cfg.volume;
    $('notifSebut').checked = !!cfg.speakName;
    $('notifKecepatan').value = cfg.rate;
    $('notifMaster').addEventListener('change', (e) => simpan((c) => { c.master = e.target.checked; }).then(status));
    $('notifStPerawat').addEventListener('change', (e) => simpan((c) => { c.statuses.perawat = e.target.checked; }));
    $('notifStDokter').addEventListener('change', (e) => simpan((c) => { c.statuses.dokter = e.target.checked; }));
    $('notifNada').addEventListener('change', (e) => simpan((c) => { c.sound = e.target.value; }));
    $('notifVolume').addEventListener('change', (e) => simpan((c) => { c.volume = Number(e.target.value); }));
    $('notifSebut').addEventListener('change', (e) => simpan((c) => { c.speakName = e.target.checked; }));
    $('notifSuara').addEventListener('change', (e) => simpan((c) => { c.voiceName = e.target.value; }));
    $('notifKecepatan').addEventListener('change', (e) => simpan((c) => { c.rate = Number(e.target.value); }));
    $('notifCobaNada').addEventListener('click', () => chrome.runtime.sendMessage({ notif: 'testSound', sound: $('notifNada').value, volume: Number($('notifVolume').value) }));
    $('notifCobaSuara').addEventListener('click', () => chrome.runtime.sendMessage({ notif: 'testVoice', override: { voiceName: $('notifSuara').value, rate: Number($('notifKecepatan').value), volume: Number($('notifVolume').value) } }));
    $('notifDeteksi').addEventListener('click', () => deteksi(false));
    chrome.tts.getVoices((vs) => {
      const urut = (vs || []).slice().sort((a, b) => (/^id/i.test(b.lang || '') ? 1 : 0) - (/^id/i.test(a.lang || '') ? 1 : 0));
      const lihat = new Set();
      const opsi = [new Option('Otomatis (suara perempuan Indonesia)', '')];
      for (const x of urut) { if (!x.voiceName || lihat.has(x.voiceName)) continue; lihat.add(x.voiceName); opsi.push(new Option(x.voiceName + (x.lang ? ' (' + x.lang + ')' : ''), x.voiceName)); }
      $('notifSuara').replaceChildren(...opsi);
      $('notifSuara').value = cfg.voiceName || '';
    });
    ruang();
    status();
    chrome.storage.onChanged.addListener((ch, area) => { if (area === 'local' && ch.notifStatus) status(); });
    const { peran } = await chrome.storage.local.get('peran');
    if (peran === 'dokter') {   // Dokter: hanya jumlah Menunggu Pemeriksaan Dokter di maskot; bunyi tetap dari "Siap dipanggil"
      ['notifStPerawat', 'notifNada', 'notifVolume', 'notifSebut', 'notifSuara', 'notifKecepatan'].forEach((id) => { $(id).closest('.baris').hidden = true; });
      $('kartuNotif').querySelector('.kk p').textContent = 'Jumlah pasien Menunggu Pemeriksaan Dokter di ruangan yang dipilih tampil pada maskot di kanan bawah C-CARE; klik maskot untuk daftar Siap dipanggil. Tanpa bunyi: bunyi Dokter tetap dari Siap dipanggil.';
    }
    if (ROOMS.some((r) => !cleanId(cfg.ids[r.key]))) deteksi(true);   // ID kosong dicari otomatis
    chrome.runtime.sendMessage({ notif: 'pollNow' }).catch(() => {});
  })();
})();
