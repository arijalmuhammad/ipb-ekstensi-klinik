/* CCare Klinik · Notif Poli di service worker (dari "Notif Poli C-Care" v2.3.0): pantau pasien Menunggu Pemeriksaan
 * di ruangan yang dipilih. Perawat: nada + sebut nama pasien. Dokter: hanya jumlah di maskot Sapa (tanpa bunyi, supaya tidak
 * dobel dengan "Siap dipanggil"). Berjalan bila sakelar profesi itu Aktif.
 * Dokumen offscreen dipakai bersama modul Farmasi/Dokter (farmasi/offscreen.html, satu dokumen per ekstensi). */
(() => {
const { ROOMS, CFG_KEY, normCfg, getCfg, updateCfg, cleanId, matchRoom, aktifUntuk, KUNCI_AKTIF, statusUntuk } = NOTIF_POLI;
const BASE = 'https://c-care.ipb.ac.id';
let chain = Promise.resolve();        // antrean kerja data (polling, reset catatan)
let speechChain = Promise.resolve();  // antrean suara
let pollQueued = false;
let lastRun = 0;

const enqueue = (fn) => (chain = chain.then(fn).catch(e => console.warn('[notif]', e)));
const enqueueSpeech = (fn) => (speechChain = speechChain.then(fn).catch(e => console.warn('[notif]', e)));
const localDate = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
const peranAktif = async () => { const s = await chrome.storage.local.get(KUNCI_AKTIF); return aktifUntuk(s) ? s.peran : null; };
const aktif = async () => !!(await peranAktif());

/* ---------- Offscreen (nada + pembaca HTML) ---------- */
async function off(msg) {
  if (!(await chrome.offscreen.hasDocument())) {
    try {
      await chrome.offscreen.createDocument({ url: 'farmasi/offscreen.html', reasons: ['AUDIO_PLAYBACK', 'DOM_PARSER'], justification: 'Nada pasien menunggu dan membaca tabel pasien C-CARE' });
    } catch (e) { if (!/single offscreen|only a single/i.test(String(e))) throw e; }
  }
  return chrome.runtime.sendMessage(Object.assign({ target: 'notif' }, msg));
}

/* ---------- Deteksi ID ruangan ---------- */
async function mergeDetected(links) {
  const found = {};
  for (const l of links || []) {
    const id = cleanId(l.id), room = matchRoom(l.text);
    if (room && id && !found[room.key]) found[room.key] = id;
  }
  if (Object.keys(found).length) await updateCfg(c => { for (const k in found) c.ids[k] = found[k]; });
  return found;
}

async function detect() {
  let links = [];
  for (const t of await chrome.tabs.query({ url: BASE + '/*' })) {
    try {
      const r = await chrome.tabs.sendMessage(t.id, { notif: 'scan' });
      if (r && r.links && r.links.length) { links = r.links; break; }
    } catch (e) { /* tab belum punya skrip halaman */ }
  }
  if (!links.length) {
    for (const p of ['/', '/Poli/Index/1']) {
      try {
        const r = await fetch(BASE + p, { credentials: 'include', cache: 'no-store' });
        if (!r.ok) continue;
        const res = await off({ op: 'parseSidebar', html: await r.text() });
        if (res && res.links && res.links.length) { links = res.links; break; }
      } catch (e) { /* coba berikutnya */ }
    }
  }
  return mergeDetected(links);
}

/* ---------- Ambil & baca data pasien ---------- */
async function getRows(id) {
  const url = `${BASE}/Poli/Index/${id}`;
  const r = await fetch(url, { credentials: 'include', cache: 'no-store' });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  if (!new URL(r.url).pathname.toLowerCase().startsWith('/poli')) throw new Error('LOGIN');
  let p = await off({ op: 'parseRows', html: await r.text() });
  if (p && p.rows && p.rows.length === 0 && p.form) {
    // cadangan: kirim form filter (tanggal hari ini) secara senyap, tanpa memuat ulang halaman
    try {
      const f = p.form, qs = new URLSearchParams();
      const d = new Date(), pad = n => String(n).padStart(2, '0');
      const iso = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
      for (const [n, v, t] of f.fields) qs.append(n, t === 'date' ? iso : v);
      const target = new URL(f.action || ('/Poli/Index/' + id), url).href;
      const r2 = (f.method || 'get').toLowerCase() === 'post'
        ? await fetch(target, { method: 'POST', credentials: 'include', cache: 'no-store',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: qs.toString() })
        : await fetch(target + (target.includes('?') ? '&' : '?') + qs.toString(), { credentials: 'include', cache: 'no-store' });
      if (r2.ok) p = await off({ op: 'parseRows', html: await r2.text() });
    } catch (e) { /* pakai hasil awal */ }
  }
  return (p && p.rows) || [];
}

const wantRow = (row, st) => (row.tag === 'perawat' && st.perawat) || (row.tag === 'dokter' && st.dokter);
const setStatus = (s) => chrome.storage.local.set({ notifStatus: s });

async function runPoll() {
  lastRun = Date.now();
  const peran = await peranAktif();
  if (!peran) return;
  const cfg = await getCfg();
  const statuses = statusUntuk(cfg, peran);
  if (!cfg.master) { await setStatus({ ts: Date.now(), paused: true, waiting: 0 }); return; }
  const active = ROOMS.filter(r => cfg.enabled[r.key] && cleanId(cfg.ids[r.key]));
  if (!active.length) { await setStatus({ ts: Date.now(), waiting: 0, none: true }); return; }

  const st = await chrome.storage.local.get(['notifSeen', 'notifBase']);
  const seen = st.notifSeen || {}, base = st.notifBase || {};
  const today = localDate();
  const announce = [];
  let waiting = 0, error = null;

  for (const room of active) {
    let rows;
    try { rows = await getRows(cleanId(cfg.ids[room.key])); }
    catch (e) { error = String(e.message || e); if (error === 'LOGIN') break; continue; }
    const want = rows.filter(r => wantRow(r, statuses));
    waiting += want.length;
    if (base[room.key] !== today) {            // pertama kali / hari baru: catat saja, jangan bunyi
      seen[room.key] = {};
      want.forEach(r => (seen[room.key][r.key] = 1));
      base[room.key] = today;
      continue;
    }
    const set = seen[room.key] || (seen[room.key] = {});
    for (const r of want) if (!set[r.key]) { set[r.key] = 1; announce.push({ room, name: r.name }); }
  }

  await chrome.storage.local.set({ notifSeen: seen, notifBase: base });
  const b = announce[announce.length - 1];   // pasien baru terakhir untuk maskot Sapa di halaman
  await setStatus({ ts: Date.now(), waiting, error, baru: b ? { nama: titleCase(b.name), ruang: b.room.key, n: announce.length } : null });
  if (announce.length && peran === 'perawat') enqueueSpeech(() => doAnnounce(cfg, announce));
}

function triggerPoll() {
  if (pollQueued) return;
  pollQueued = true;
  enqueue(async () => { pollQueued = false; await runPoll(); });
}

/* ---------- Suara ---------- */
const titleCase = s => String(s || '').toLowerCase().replace(/(^|[\s.'-])(\p{L})/gu, (m, a, b) => a + b.toUpperCase()).trim();

async function pickVoice(cfg) {
  if (cfg.voiceName) return cfg.voiceName;
  const vs = await new Promise(r => chrome.tts.getVoices(r));
  const idv = vs.filter(v => /^id/i.test(v.lang || ''));
  for (const re of [/google.*(indones|bahasa)/i, /gadis|female|perempuan|wanita|damayanti|ayu|siti|indah/i]) {
    const v = idv.find(v => re.test(v.voiceName || ''));
    if (v) return v.voiceName;
  }
  return idv[0] ? idv[0].voiceName : undefined;
}

async function speak(text, cfg) {
  const voiceName = await pickVoice(cfg);
  return new Promise(res => {
    const timer = setTimeout(res, 20000);
    const opt = { lang: 'id-ID', rate: cfg.rate || 0.95, pitch: cfg.voiceName ? 1 : 1.1, volume: cfg.volume,
      onEvent: e => { if (['end', 'error', 'interrupted', 'cancelled'].includes(e.type)) { clearTimeout(timer); res(); } } };
    if (voiceName) opt.voiceName = voiceName;
    chrome.tts.speak(text, opt);
  });
}

async function doAnnounce(cfg, list) {
  await off({ op: 'chime', sound: cfg.sound, volume: cfg.volume });
  if (!cfg.speakName) return;
  for (const a of list) await speak(`Pasien baru, ${titleCase(a.name)}. ${a.room.name}.`, cfg);
}

/* ---------- Pesan dari halaman C-CARE / Pengaturan ---------- */
chrome.runtime.onMessage.addListener((msg, _sender, send) => {
  if (!msg || !msg.notif || msg.target) return;
  (async () => {
    switch (msg.notif) {
      case 'tick': {
        const cfg = await getCfg();
        if (Date.now() - lastRun >= (cfg.pollSec || 8) * 1000 - 1000) triggerPoll();
        return { ok: true };
      }
      case 'sidebar': return { found: await mergeDetected(msg.links) };
      case 'detect': return { found: await detect() };
      case 'pollNow': triggerPoll(); return { ok: true };
      case 'testSound': { const cfg = await getCfg(); await off({ op: 'chime', sound: msg.sound || cfg.sound, volume: msg.volume ?? cfg.volume }); return { ok: true }; }
      case 'testVoice': { const cfg = await getCfg(); Object.assign(cfg, msg.override || {}); await speak('Pasien baru, Siti Aminah. Poli Umum.', cfg); return { ok: true }; }
    }
    return {};
  })().then(send).catch(e => send({ error: String(e) }));
  return true;
});

/* ---------- Pengaturan berubah: reset catatan agar tidak bunyi massal ---------- */
chrome.storage.onChanged.addListener((ch, area) => {
  if (area !== 'local' || !(ch[CFG_KEY] || ch.peran)) return;   // ganti profesi = status yang dipantau berubah
  const o = normCfg(ch[CFG_KEY] ? ch[CFG_KEY].oldValue : null), n = normCfg(ch[CFG_KEY] ? ch[CFG_KEY].newValue : null);
  const all = !!ch.peran || o.master !== n.master || o.statuses.perawat !== n.statuses.perawat || o.statuses.dokter !== n.statuses.dokter;
  const reset = ROOMS.filter(r => all || o.enabled[r.key] !== n.enabled[r.key] || o.ids[r.key] !== n.ids[r.key]).map(r => r.key);
  if (!reset.length) return;
  enqueue(async () => {
    const { notifBase = {} } = await chrome.storage.local.get('notifBase');
    reset.forEach(k => delete notifBase[k]);
    await chrome.storage.local.set({ notifBase });
  });
  triggerPoll();
});

/* ---------- Jadwal cadangan & awal ---------- */
function ensureAlarm() { chrome.alarms.get('notif-poli', a => { if (!a) chrome.alarms.create('notif-poli', { periodInMinutes: 0.5 }); }); }
chrome.alarms.onAlarm.addListener(a => { if (a.name === 'notif-poli') triggerPoll(); });
const awal = async () => { ensureAlarm(); if (await aktif()) { detect().catch(() => {}); triggerPoll(); } };
chrome.runtime.onInstalled.addListener(awal);
chrome.runtime.onStartup.addListener(awal);
ensureAlarm();
})();
