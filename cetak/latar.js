/* CCare Klinik — Cetak lewat server (service worker).
 * Dokumen disandi AES-GCM di sini dengan Kunci Cetak (hanya di PC klinik), lalu dikirim ke server
 * Cloudflare Unit Kesehatan; halaman PC printer membuka sandinya dan mencetak. Format sandi HARUS sama
 * dengan halaman printer di cetak-server/worker.js (diuji bersama di uji-cetak). */
(() => {
  const SERVER_BAWAAN = 'https://cetak.unitkesehatan.workers.dev';
  const KUNCI_BAWAAN = 'IPB123';          // kunci klinik, sama di semua PC
  const SAH_SERVER = /^(https:\/\/[a-z0-9.-]+|http:\/\/(127\.0\.0\.1|localhost)(:\d+)?)$/i;
  const MAKS_PDF_B64 = 1_700_000;        // batas server ±1,8 MB setelah sandi
  const TUNGGU_STATUS_MS = 30_000;
  const enc = new TextEncoder();
  let cache = { kunci: null, grup: null, aes: null };

  async function setelan() {
    // kunci & server sengaja tidak dibaca dari penyimpanan: nilai lama di PC membuat daftar lokasi berbeda-beda
    const s = await chrome.storage.local.get('cetakPrinter');
    return { server: SERVER_BAWAAN, kunci: KUNCI_BAWAAN, printer: s.cetakPrinter || '' };
  }
  async function siapkan(kunci) {
    if (cache.kunci === kunci) return cache;
    const g = await crypto.subtle.digest('SHA-256', enc.encode('unitkesehatan-ipb|grup|' + kunci));
    const grup = [...new Uint8Array(g)].map((x) => x.toString(16).padStart(2, '0')).join('');
    const bahan = await crypto.subtle.importKey('raw', enc.encode(kunci), 'PBKDF2', false, ['deriveKey']);
    const aes = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: enc.encode('unitkesehatan-ipb|kunci'), iterations: 150000, hash: 'SHA-256' },
      bahan, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
    cache = { kunci, grup, aes };
    return cache;
  }
  function keB64(u8) {
    let s = '';
    for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
    return btoa(s);
  }
  async function sandi(aes, obj) {
    const gz = new Uint8Array(await new Response(new Blob([JSON.stringify(obj)]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const data = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, aes, gz));
    return { iv: keB64(iv), data: keB64(data) };
  }
  async function api(server, jalur, opsi) {
    const r = await fetch(server + jalur, { cache: 'no-store', signal: AbortSignal.timeout(60000), ...opsi });   // tanpa batas waktu, jaringan macet membuat cetak menggantung
    const j = await r.json().catch(() => null);
    if (!j) throw new Error('Server cetak tidak menjawab dengan benar (' + r.status + ').');
    if (!j.ok) throw new Error((j.error && j.error.message) || 'Server cetak menolak.');
    return j.data;
  }
  async function siap() {
    const s = await setelan();
    if (!SAH_SERVER.test(s.server)) throw new Error('Alamat server cetak tidak sah.');
    if (!s.kunci) throw new Error('Kunci cetak belum diisi.');
    return { ...s, ...(await siapkan(s.kunci)) };
  }

  globalThis.ccpCetak = { siap, api };   // v3.33.0: memori maskot bersama (notif/latar.js) memakai server & grup yang sama

  async function daftarPrinter() {
    const s = await siap();
    return api(s.server, '/api/printer?grup=' + s.grup);
  }
  async function kirim(m) {
    const s = await siap();
    const printer = m.printer || s.printer;
    if (!printer) throw new Error('Pilih printer tujuan dulu.');
    if (typeof m.pdf !== 'string' || !/^[A-Za-z0-9+/=]+$/.test(m.pdf)) throw new Error('PDF kosong atau rusak.');
    if (m.pdf.length > MAKS_PDF_B64) throw new Error('PDF terlalu besar untuk dikirim.');
    const isi = await sandi(s.aes, { judul: String(m.judul || 'Surat').slice(0, 120), pdf: m.pdf, waktu: new Date().toISOString() });
    const k = await api(s.server, '/api/kirim', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ grup: s.grup, printer, ...isi }) });
    const akhir = Date.now() + TUNGGU_STATUS_MS;
    while (Date.now() < akhir) {
      await new Promise((r) => setTimeout(r, 1500));
      const st = await api(s.server, '/api/status?grup=' + s.grup + '&id=' + k.id).catch(() => null);
      if (st && (st.status === 'selesai' || st.status === 'gagal')) return { status: st.status, pesan: st.pesan || '', printer };
    }
    return { status: 'antre', online: k.printer_online, printer };
  }

  // Label lab (lab/etiket.js): TSPL mentah ke agen PASANG-LABEL.bat di PC printer label (native messaging), tanpa driver.
  const AGEN_LABEL = 'unitkesehatan.cetak_label', PRINTER_LABEL = 'Blueprint BP-TD110';
  async function cetakLabel(m) {
    if (typeof m.tspl !== 'string' || !/^[A-Za-z0-9+/=]+$/.test(m.tspl) || m.tspl.length > 200000) throw new Error('Data label rusak.');
    let r;
    try { r = await chrome.runtime.sendNativeMessage(AGEN_LABEL, { printer: PRINTER_LABEL, tspl: m.tspl }); }
    catch (e) { throw new Error(/not found/i.test(String(e.message)) ? 'Agen label belum dipasang di komputer ini (jalankan PASANG-LABEL.bat).' : 'Agen label tidak menjawab (' + (e.message || e) + ').'); }
    if (!r || !r.ok) throw new Error((r && r.galat) || 'Agen label tidak menjawab.');
  }

  // v3.26.0: Pos Cetak mati > 10 menit pada jam kerja (Senin–Sabtu 07–16 WIB) → maskot tab aktif memberi tahu.
  // Kabar diulang bila daftar Pos mati berubah, atau paling cepat 60 menit sekali.
  const MATI_MS = 10 * 60e3, ULANG_MS = 60 * 60e3;
  async function cekPosMati() {
    const wib = new Date(Date.now() + 7 * 3600e3), jam = wib.getUTCHours();
    if (wib.getUTCDay() === 0 || jam < 7 || jam >= 16) return;
    const daftar = await daftarPrinter().catch(() => null);
    if (!Array.isArray(daftar)) return;
    const mati = daftar.filter((x) => x.pos_utc && !x.online && (!x.terakhir_utc || Date.now() - Date.parse(x.terakhir_utc) > MATI_MS));
    const kunci = mati.map((x) => x.nama).sort().join('|');
    const { posMati } = await chrome.storage.session.get('posMati');
    if (!kunci) { if (posMati) await chrome.storage.session.remove('posMati'); return; }
    if (posMati && posMati.kunci === kunci && Date.now() - posMati.waktu < ULANG_MS) return;
    await chrome.storage.session.set({ posMati: { kunci, waktu: Date.now() } });
    const tgl = (u) => u ? new Date(Date.parse(u) + 7 * 3600e3).toISOString().replace(/^\d{4}-(\d\d)-(\d\d)T(\d\d):(\d\d).*/, '$2-$1 $3.$4') : 'belum pernah';
    const teks = 'Pos Cetak mati: ' + mati.map((x) => x.nama).join(', ') + '\n' + mati.map((x) => x.nama + ' sejak ' + tgl(x.terakhir_utc)).join(', ') + '. Surat ke sana tidak tercetak; nyalakan PC-nya.';
    for (const t of await chrome.tabs.query({ active: true, url: 'https://c-care.ipb.ac.id/*' })) chrome.tabs.sendMessage(t.id, { maskot: 'kabar', teks }).catch(() => {});
  }
  chrome.alarms.get('pos-mati', (a) => { if (!a) chrome.alarms.create('pos-mati', { periodInMinutes: 5 }); });
  chrome.alarms.onAlarm.addListener((a) => { if (a.name === 'pos-mati') cekPosMati(); });

  chrome.runtime.onMessage.addListener((m, _s, balas) => {
    if (!m || !m.cetak) return;
    (async () => {
      try {
        if (m.cetak === 'printer') return balas({ ok: true, data: await daftarPrinter() });
        if (m.cetak === 'kirim') return balas({ ok: true, data: await kirim(m) });
        if (m.cetak === 'label') { await cetakLabel(m); return balas({ ok: true }); }
        if (m.cetak === 'label-cek') {   // v3.24.0: status printer label untuk balon; agen lama menjawab tanpa "cek"
          let r;
          try { r = await chrome.runtime.sendNativeMessage(AGEN_LABEL, { printer: PRINTER_LABEL, cek: true }); }
          catch (e) { r = { cek: true, siap: false, ket: /not found/i.test(String(e.message)) ? 'agen belum dipasang (jalankan PASANG-LABEL.bat)' : 'agen tidak menjawab' }; }
          if (r && r.ok === false) r = { cek: true, siap: false, ket: String(r.galat || '') };
          return balas({ ok: true, data: r });
        }
        if (m.cetak === 'label-pdf') {   // cadangan: PDF etiket bawaan C-CARE di tab baru
          if (!/^\/Laboratorium\/Etiket\?id=[^&]+&tgl=[\d-]+$/.test(m.jalur || '')) throw new Error('Alamat PDF label tidak sah.');
          await chrome.tabs.create({ url: 'https://c-care.ipb.ac.id' + m.jalur }); return balas({ ok: true });
        }
        if (m.cetak === 'tanda') { const s = await siap(); return balas({ ok: true, data: await api(s.server, '/api/tanda?grup=' + s.grup) }); }   // v3.18.0: centang "sudah dihitung" bersama semua PC
        if (m.cetak === 'tandai') {
          const s = await siap();
          return balas({ ok: true, data: await api(s.server, '/api/tanda', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ grup: s.grup, id: String(m.id), tgl: m.tgl || null }) }) });
        }
        if (m.cetak === 'atur') { await chrome.tabs.create({ url: chrome.runtime.getURL('cetak/pengaturan.html') }); return balas({ ok: true }); }
        balas({ ok: false, galat: 'perintah cetak tidak dikenal' });
      } catch (e) { balas({ ok: false, galat: String(e.message || e) }); }
    })();
    return true;
  });
})();
