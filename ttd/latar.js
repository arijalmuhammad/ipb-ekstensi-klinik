/* CCare Klinik — TTD tablet (bagian service worker).
 * Satu PC (satu pemasangan ekstensi) = satu token = satu tablet. Relay = Apps Script akun klinik.
 * Yang lewat relay hanya URL form C-CARE + id kotak TTD + status; tanpa nama/data pasien.
 */
(() => {
  const RELAY_BAWAAN = 'https://cetak.unitkesehatan.workers.dev/ttd';   // relay TTD di server klinik sendiri (APK CCare Klinik TTD memakai alamat ini)
  const RE_RELAY = /^https:\/\/([\w-]+\.workers\.dev\/ttd|script\.google\.com\/macros\/s\/[\w-]+\/exec)$/;   // Apps Script lama tetap diterima

  const acak = (n) => { const a = new Uint8Array(n); crypto.getRandomValues(a); return [...a].map((b) => 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789'[b % 57]).join(''); };
  async function konfigurasi() {
    let { ttdToken, ttdRelay } = await chrome.storage.local.get(['ttdToken', 'ttdRelay']);
    if (!ttdToken) { ttdToken = acak(32); await chrome.storage.local.set({ ttdToken }); }
    const relay = RE_RELAY.test(ttdRelay || '') ? ttdRelay : RELAY_BAWAAN;
    return { token: ttdToken, relay };
  }
  self.ttdKonfigurasi = konfigurasi;   // dipakai uji

  async function relay(a, data = {}) {
    const { token, relay: url } = await konfigurasi();
    if (!url) return { ok: false, galat: 'relay', pesan: 'Alamat relay Apps Script belum diatur (Tablet TTD → Pengaturan relay).' };
    /* Token lewat header di relay klinik (tidak tercatat di alamat/log); Apps Script lama tidak bisa membaca header, jadi tetap ?t= */
    const diHeader = !/^https:\/\/script\.google\.com\//.test(url);
    const q = new URLSearchParams(Object.assign(diHeader ? { a } : { a, t: token }, data));
    const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 15000);
    try {
      const r = await fetch(url + '?' + q, { cache: 'no-store', redirect: 'follow', signal: ctl.signal, headers: diHeader ? { 'x-ttd-token': token } : {} });
      const teks = await r.text();
      try { return JSON.parse(teks); } catch (e) { return { ok: false, galat: 'jawaban', pesan: 'Relay menjawab bukan JSON (HTTP ' + r.status + '). Cek deploy Apps Script: akses "Siapa saja".' }; }
    } catch (e) { return { ok: false, galat: 'jaringan', pesan: e.name === 'AbortError' ? 'Relay tidak menjawab (15 dtk).' : 'Relay tidak terjangkau: ' + e.message }; }
    finally { clearTimeout(tm); }
  }

  chrome.runtime.onInstalled.addListener(() => { konfigurasi(); });

  chrome.runtime.onMessage.addListener((m, pengirim, balas) => {
    if (!m || !m.ttd) return;
    (async () => {
      const { token, relay: url } = await konfigurasi();
      switch (m.ttd) {
        case 'info': return balas({ ok: true, token, relay: url, tautan: url ? url + '?t=' + token : '' });
        case 'kirim': {
          const r = await relay('kirim', { u: String(m.u || ''), kv: String(m.c || '') });
          if (r.ok && pengirim.tab) await chrome.storage.session.set({ ttdTab: { id: r.id, tab: pengirim.tab.id } });
          return balas(r);
        }
        case 'status': return balas(await relay('status'));
        case 'batal': return balas(await relay('batal', { id: String(m.id || '') }));
        case 'lepas': return balas(await relay('lepas'));
        case 'tokenBaru': { await chrome.storage.local.set({ ttdToken: acak(32) }); const k = await konfigurasi(); return balas({ ok: true, tautan: k.relay ? k.relay + '?t=' + k.token : '' }); }
        case 'aturRelay': {
          const u = String(m.relay || '').trim().replace(/\?.*$/, '');
          if (u && !RE_RELAY.test(u)) return balas({ ok: false, pesan: 'Alamat harus berakhiran /ttd di server klinik, atau /exec Apps Script.' });
          await chrome.storage.local.set({ ttdRelay: u });
          return balas(u ? await relay('ping') : { ok: true });
        }
        case 'ping': return balas(await relay('ping'));
        case 'segarkan': {                                   // TTD tersimpan → tab lain yang membuka pasien (ID kunjungan) yang sama ikut disegarkan
          const id = String(m.id || ''); if (!/^\d+$/.test(id)) return balas({ ok: false });
          const tabs = await chrome.tabs.query({ url: 'https://c-care.ipb.ac.id/*' });
          const cocok = tabs.filter((t) => t.id !== (pengirim.tab && pengirim.tab.id) && new RegExp('/' + id + '(?:[/?#]|$)').test(t.url || ''));
          cocok.forEach((t) => chrome.tabs.sendMessage(t.id, { ttdSegarkan: id }).catch(() => {}));
          return balas({ ok: true, n: cocok.length });
        }
        default: return balas({ ok: false, galat: 'aksi' });
      }
    })().catch((e) => balas({ ok: false, pesan: String(e && e.message || e) }));
    return true;
  });
})();
