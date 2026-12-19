/* CCare Klinik · Notif Poli di service worker (dari "Notif Poli C-Care" v2.3.0): pantau pasien Menunggu Pemeriksaan
 * di ruangan yang dipilih. Perawat: nada + maskot menyebut pasien. Dokter: maskot menyebut pasien tanpa nada (nada Dokter
 * tetap dari "Siap dipanggil"). Bidan/Nutrisionis: nada + sebut di KIA / Poli Gizi + Prolanis. Berjalan bila sakelar profesi itu Aktif.
 * v3.21.0: kalimat lengkap (Bapak/Ibu, nama, jenis pasien, ruangan) dengan suara hewan maskot; ccpSebut dipakai Farmasi/ATLM.
 * v3.25.0 (blok MASKOT): suara beremosi, gerak mulut, sela (ccpSela), dan AI maskot 3 jenjang. Teks ke AI luar selalu lewat sanitasiPII.
 * Dokumen offscreen dipakai bersama modul Farmasi/Dokter (farmasi/offscreen.html, satu dokumen per ekstensi). */
(() => {
const { ROOMS, CFG_KEY, normCfg, getCfg, updateCfg, cleanId, matchRoom, aktifUntuk, KUNCI_AKTIF, statusUntuk, RUANG_PERAN, tokohUntuk, kalimat, getSuara, ALAMI } = NOTIF_POLI;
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
const idRuang = (cfg, key) => key === 'kia' ? (cleanId(cfg.ids.kia) || 'kia') : cleanId(cfg.ids[key]);   // KIA punya halaman sendiri: /Kia
async function getRows(id) {
  const url = id === 'kia' ? `${BASE}/Kia` : `${BASE}/Poli/Index/${id}`;
  const r = await fetch(url, { credentials: 'include', cache: 'no-store' });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  if (!/^\/(poli|kia)/.test(new URL(r.url).pathname.toLowerCase())) throw new Error('LOGIN');
  let p = await off({ op: 'parseRows', html: await r.text() });
  if (p && p.rows && p.rows.length === 0 && p.form) {
    // cadangan: kirim form filter (tanggal hari ini) secara senyap, tanpa memuat ulang halaman
    try {
      const f = p.form, qs = new URLSearchParams();
      const d = new Date(), pad = n => String(n).padStart(2, '0');
      const iso = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
      for (const [n, v, t] of f.fields) qs.append(n, t === 'date' ? iso : v);
      const target = new URL(f.action || url, url).href;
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
  const tetap = RUANG_PERAN[peran];
  const active = ROOMS.filter(r => (tetap ? tetap.includes(r.key) : cfg.enabled[r.key]) && idRuang(cfg, r.key));
  if (!active.length) { await setStatus({ ts: Date.now(), waiting: 0, none: true }); return; }

  const st = await chrome.storage.local.get(['notifSeen', 'notifBase']);
  const seen = st.notifSeen || {}, base = st.notifBase || {};
  const today = localDate();
  const announce = [];
  let waiting = 0, error = null;

  for (const room of active) {
    let rows;
    try { rows = await getRows(idRuang(cfg, room.key)); }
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
    for (const r of want) if (!set[r.key]) { set[r.key] = 1; announce.push({ room, name: r.name, detail: r.detail }); }
  }

  await chrome.storage.local.set({ notifSeen: seen, notifBase: base });
  const b = announce[announce.length - 1];   // pasien baru terakhir untuk maskot di halaman
  await setStatus({ ts: Date.now(), waiting, error, baru: b ? { nama: titleCase(b.name), ruang: b.room.key, n: announce.length } : null });
  if (announce.length) enqueueSpeech(() => doAnnounce(cfg, announce, peran));
}

function triggerPoll() {
  if (pollQueued) return;
  pollQueued = true;
  enqueue(async () => { pollQueued = false; await runPoll(); });
}

/* ---------- Suara ---------- */
const titleCase = s => String(s || '').toLowerCase().replace(/(^|[\s.'-])(\p{L})/gu, (m, a, b) => a + b.toUpperCase()).trim();

/** v3.37.0: urutan mutu suara sama dengan panduan pemanggilan C-CARE (pilih-suara.ts): suara alami (Natural/Neural) lalu Google,
 *  lalu suara mutu tinggi; suara lama yang terdengar mengeja diturunkan. Hanya suara bahasa Indonesia. */
const mutuSuara = (v) => { const n = String(v.voiceName || '').toLowerCase();
  return (/natural|neural/.test(n) ? 40 : 0) + (n.includes('google') ? 35 : 0) + (/premium|enhanced|ditingkatkan/.test(n) ? 30 : 0) + (n.includes('damayanti') ? 20 : 0)
    - (n.includes('multilingual') ? 20 : 0) - (/compact|eloquence|espeak/.test(n) ? 15 : 0) + (/^id[-_]id$/i.test(v.lang || '') ? 5 : 0); };
/** v3.40.0: Otomatis = Gadis (sama dengan Aplikasi Klinik). Browser punya suaranya (Edge) → dipakai langsung; tidak punya (Chrome) → agen, dengan suara
 *  terbaik di browser sebagai cadangan. Suara lain yang dipilih sendiri di Pengaturan tetap dipakai. → { voiceName, agen } */
async function pickVoice(pilih) {
  if (pilih && !ALAMI.includes(pilih)) return { voiceName: pilih };
  const nama = pilih || ALAMI[0], vs = await new Promise(r => chrome.tts.getVoices(r));
  const idv = vs.filter(v => /^(id|in)([-_]|$)/i.test(v.lang || '')).sort((a, b) => mutuSuara(b) - mutuSuara(a));
  const ada = idv.find(v => /natural/i.test(v.voiceName || '') && v.voiceName.includes(nama));
  return ada ? { voiceName: ada.voiceName } : { voiceName: idv[0] ? idv[0].voiceName : undefined, agen: nama };
}

// MASKOT: mulai · suara beremosi, gerak mulut, sela, AI 3 jenjang
const { prosodi, seruan, pecahKlausa, sanitasiPII, kembalikanNama, namaDikenal, uraiAIPlusMemori, promptSistem, otakLokal, MEMORI_KEY, gabungMemori, belajarLokal, barisMemori, memoriDariBaris, KUNCI_AI, ASAL_AI, EMOSI, SUARA_KEY } = NOTIF_POLI;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ttsRunId = 0;   // naik tiap hentikan(): ucapan yang sedang berjalan berhenti di langkah berikutnya
let tiketSela = 0, sedangPasien = false;

/** kabari halaman (tab aktif dan halaman ekstensi) supaya mulut maskot bergerak mengikuti suara */
function siar(pesan) {
  chrome.runtime.sendMessage(pesan).catch(() => {});
  chrome.tabs.query({ active: true }).then((tabs) => { for (const t of tabs) chrome.tabs.sendMessage(t.id, pesan).catch(() => {}); }).catch(() => {});
}
function hentikan() {
  ttsRunId++;
  chrome.tts.stop();
  globalThis.ccpAlami?.batal();
  off({ op: 'henti' }).catch(() => {});
  siar({ maskot: 'mulut', fase: 'selesai' });
}
/** satu potong ucapan; selesai saat suara habis, gagal, dihentikan, atau batas waktu (sebanding panjang teks) */
async function ucapkan(teks, opt, agen) {
  const run = ttsRunId;
  if (agen && globalThis.ccpAlami && await ccpAlami.ucap(teks, Object.assign({ suara: agen }, opt), (ev) => siar({ maskot: 'mulut', fase: ev === 'start' ? 'mulai' : 'kata' }))) return;
  if (run !== ttsRunId) return;
  return new Promise((res) => {
    const timer = setTimeout(res, Math.min(30000, 4000 + teks.length * 120));
    chrome.tts.speak(teks, Object.assign({}, opt, { enqueue: false, onEvent: (e) => {
      if (e.type === 'start') siar({ maskot: 'mulut', fase: 'mulai' });
      else if (e.type === 'word') siar({ maskot: 'mulut', fase: 'kata' });
      else if (['end', 'error', 'interrupted', 'cancelled'].includes(e.type)) { clearTimeout(timer); res(); }
    } }));
  });
}
/** tokoh: kunci maskot → seruan + nada + kecepatan hewan itu dari Pengaturan Suara maskot; tanpa tokoh = suara biasa.
 *  emosi (opsional): mengubah seruan, efek suara, nada/kecepatan/volume, dan jeda. Tanpa emosi = perilaku 3.23.0. */
async function speak(text, cfg, tokoh, emosi) {
  const run = ttsRunId;
  const sm = await getSuara(), hewan = sm.mode !== 'panggilan' && !!sm.hewan[tokoh];   // mode Suara panggilan: tanpa sapaan/efek/nada hewan
  if (!EMOSI.includes(emosi)) emosi = undefined;
  const { voiceName, agen } = await pickVoice(sm.voiceName || cfg.voiceName);
  if (hewan && sm.efek) await off({ op: 'efek', tokoh, emosi: emosi || 'sapa', volume: sm.volume }).catch(() => {});
  if (run !== ttsRunId) return;
  const opt = Object.assign({ lang: 'id-ID' }, prosodi(sm, tokoh, emosi));
  if (voiceName) opt.voiceName = voiceName;
  const seru = seruan(sm, tokoh, emosi);
  // menangis / sedih / tertawa: kalimat dipotong per klausa, diselingi isak, jeda, atau gelak
  const sela = { menangis: [220, 'menangis'], sedih: [260, ''], tertawa: [60, 'tertawa'] }[emosi];
  const potong = sela ? (seru ? [seru] : []).concat(pecahKlausa(text)) : [(seru ? seru + ' ' : '') + text];
  for (let i = 0; i < potong.length; i++) {
    if (i && sela) {
      if (hewan && sm.efek && sela[1]) await off({ op: 'efek', tokoh, emosi: sela[1], volume: sm.volume * 0.7, ringkas: true }).catch(() => {});
      await sleep(sela[0]);
    }
    if (run !== ttsRunId) return;
    await ucapkan(potong[i], opt, agen);
  }
  if (run === ttsRunId) siar({ maskot: 'mulut', fase: 'selesai' });
}

/** jenis kelamin, umur, jenis pasien dari halaman Detail/Ubah C-CARE (hanya baca); gagal = nama saja */
async function identitas(path) {
  try {
    const u = new URL(path, BASE);
    if (u.origin !== BASE) return {};   // hanya halaman C-CARE
    const r = await fetch(u.href, { credentials: 'include', cache: 'no-store' });
    return r.ok ? await off({ op: 'parseIdentitas', html: await r.text() }) : {};
  } catch (e) { return {}; }
}

async function doAnnounce(cfg, list, peran) {
  sedangPasien = true;   // kabar pasien tidak dipotong klik maskot / jawaban AI (ccpSela)
  try {
    if (peran !== 'dokter') await off({ op: 'chime', sound: cfg.sound, volume: cfg.volume });   // nada Dokter = Siap dipanggil
    const sm = await getSuara();
    if (!sm.sebut) return;
    for (const a of list.slice(0, 3)) {
      const id = a.detail && sm.jenis ? await identitas('/RekapRekamMedis/Detail/' + a.detail) : {};
      await speak(kalimat(Object.assign({ nama: a.name }, id), a.room.name, sm), cfg, tokohUntuk(peran, a.room.key));
    }
    if (list.length > 3) await speak(`Dan ${list.length - 3} pasien lainnya.`, cfg, '');
  } finally { sedangPasien = false; }
}
globalThis.ccpIdentitas = identitas;
/* dipakai Farmasi/ATLM (pasien = true: ikut sakelar "Sebut pasien baru") dan klik maskot */
/** antre (kabar pasien tidak boleh hilang). pasien: true = ikuti sakelar "Sebut pasien baru" */
globalThis.ccpSebut = (teks, tokoh, pasien, emosi) => enqueueSpeech(async () => {
  if (pasien && !(await getSuara()).sebut) return;
  sedangPasien = !!pasien;
  try { await speak(teks, await getCfg(), tokoh, emosi); } finally { sedangPasien = false; }
});
/** sela: ucapan terbaru menang (klik beruntun, jawaban AI). Kabar pasien yang sedang dibacakan tidak dipotong. */
globalThis.ccpSela = (teks, tokoh, emosi) => {
  const tiket = ++tiketSela;
  if (!sedangPasien) hentikan();
  return enqueueSpeech(async () => { if (tiket === tiketSela) await speak(teks, await getCfg(), tokoh, emosi); });
};

/* ----- AI 3 jenjang: (1) AI di Chrome, teks tetap di komputer; (2) API luar dengan kunci sendiri, teks DISARING dulu;
 *       (3) otak lokal yang selalu menjawab. Jenjang 2 hanya jalan bila ada kunci DAN izin situs sudah diberikan di Pengaturan. ----- */
async function tanyaGemini(kunci, model, sistem, teks) {
  const badan = (lengkap) => JSON.stringify(Object.assign({ system_instruction: { parts: [{ text: sistem }] }, contents: [{ role: 'user', parts: [{ text: teks }] }] },
    lengkap ? { generationConfig: { responseMimeType: 'application/json' } } : {}));
  const kirim = async (lengkap) => {
    const batal = new AbortController(), timer = setTimeout(() => batal.abort(), 20000);   // gemini-4-hydrogen berpikir dulu, ±11 detik
    try {
      return await fetch(ASAL_AI.replace('*', '') + 'v1beta/models/' + encodeURIComponent(model) + ':generateContent',
        { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': kunci }, body: badan(lengkap), signal: batal.signal, credentials: 'omit', cache: 'no-store' });
    } finally { clearTimeout(timer); }
  };
  let r = await kirim(true);
  if (r.status === 400) r = await kirim(false);   // model yang menolak generationConfig: ulang sekali tanpa itu
  if (!r.ok) throw new Error('API menjawab ' + r.status);
  const d = await r.json();
  return (((d.candidates || [])[0] || {}).content || {}).parts ? d.candidates[0].content.parts.map((p) => p.text || '').join('') : '';
}
async function statusAI() {
  const s = await chrome.storage.local.get([KUNCI_AI, 'notifStatus']);
  return { chrome: await off({ op: 'aiStatus' }).then((r) => (r && r.status) || 'tidak-ada', () => 'tidak-ada'),
    kunci: !!(s[KUNCI_AI] || kunciServer), bersama: !s[KUNCI_AI] && !!kunciServer, izin: await chrome.permissions.contains({ origins: [ASAL_AI] }).catch(() => false) };
}
/* ----- memori bersama semua PC (3.33.0): server cetak = sumber kebenaran, storage.local = salinan.
 *       Tarik tiap 60 detik saat ngobrol / Pengaturan dibuka; tiap perubahan lokal (obrolan, Hapus, Kosongkan) dikirim sebagai selisih.
 *       shortcut: dua PC menulis bersamaan = yang terakhir menang (obrolan bisa kurang hitung); cukup untuk memori ringan. ----- */
let tarikan = 0, dariServer = '', kunciServer = '';   // kunciServer: kunci Gemini bersama (baris k:gemini), dipakai bila PC ini tidak punya kunci sendiri
async function kirimMemori(lama, baru) {
  try {
    const c = globalThis.ccpCetak, s = await c.siap();
    const kirim = (tanya, jawab) => c.api(s.server, '/api/ajar', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ grup: s.grup, tanya, jawab }) });
    for (const [k, v] of Object.entries(baru)) if (lama[k] !== v) await kirim(k, v);
    for (const k of Object.keys(lama)) if (!(k in baru)) await kirim(k, null);
  } catch (e) { console.warn('[maskot] memori bersama (kirim):', String(e && e.message || e)); }   // tanpa kunci cetak / server mati: memori tetap di PC ini
}
async function tarikMemori(paksa) {
  if (!paksa && Date.now() - tarikan < 60000) return;
  tarikan = Date.now();
  try {
    const c = globalThis.ccpCetak, s = await c.siap(), d = await c.api(s.server, '/api/ajar?grup=' + s.grup) || {};
    kunciServer = d['k:gemini'] || '';
    const lokal = (await chrome.storage.local.get(MEMORI_KEY))[MEMORI_KEY];
    if (!Object.keys(d).some((k) => k.startsWith('m:'))) { if (lokal) await kirimMemori({}, barisMemori(lokal)); return; }   // server masih kosong: memori PC ini jadi awal
    const m = memoriDariBaris(d);
    dariServer = JSON.stringify(m);
    await chrome.storage.local.set({ [MEMORI_KEY]: m });
  } catch (e) { console.warn('[maskot] memori bersama (tarik):', String(e && e.message || e)); }
}
chrome.storage.onChanged.addListener((u, area) => {
  const c = area === 'local' && u[MEMORI_KEY];
  if (!c || JSON.stringify(c.newValue || null) === dariServer) return;   // salinan dari server tidak dikirim balik
  kirimMemori(barisMemori(c.oldValue), barisMemori(c.newValue));
});
async function tanyaAI(msg) {
  await tarikMemori();
  const sm = await getSuara(), ai = sm.ai, teks = String(msg.teks || '').replace(/\s+/g, ' ').trim().slice(0, 500);
  const ctx = { tokoh: String(msg.tokoh || ''), peran: String(msg.peran || ''), ruang: String(msg.ruang || ''), bajuKini: String(msg.bajuKini || sm.baju) };
  const s = await chrome.storage.local.get([KUNCI_AI, 'notifStatus', MEMORI_KEY]);
  const baru = (s.notifStatus || {}).baru;   // nama pasien terakhir yang diumumkan ekstensi induk
  const nama = namaDikenal().concat(baru && baru.nama ? [baru.nama] : []);
  const memori = s[MEMORI_KEY] || null;
  let hasil = null, ingat = null, sumber = 'bawaan', redaksi = 0;
  if (teks && ai.aktif && (ai.provider === 'otomatis' || ai.provider === 'lokal')) {
    try { const r = await off({ op: 'aiLokal', sistem: promptSistem(ctx, memori), teks }); ({ hasil, memori: ingat } = uraiAIPlusMemori(r && r.teks)); if (hasil) sumber = 'chrome'; }
    catch (e) { console.warn('[maskot] AI di Chrome gagal:', String(e && e.message || e)); }
  }
  if (!hasil && teks && ai.aktif && (ai.provider === 'otomatis' || ai.provider === 'api')) {
    const kunci = s[KUNCI_AI] || kunciServer;
    if (kunci && await chrome.permissions.contains({ origins: [ASAL_AI] }).catch(() => false)) {
      const bersih = sanitasiPII(teks, nama);
      redaksi = bersih.jumlah;
      try {
        ({ hasil, memori: ingat } = uraiAIPlusMemori(await tanyaGemini(kunci, ai.model || 'gemini-4-hydrogen', promptSistem(ctx, memori), bersih.teks)));
        if (hasil) { sumber = 'api'; hasil.jawaban = kembalikanNama(hasil.jawaban, bersih.nama); }   // nama pasien boleh disebut, tapi tidak pernah keluar dari komputer ini
      } catch (e) { console.warn('[maskot] AI luar gagal:', String(e && e.message || e)); }   // pesan galat tidak memuat kunci (kunci hanya ada di header)
    }
  }
  if (!hasil) { hasil = otakLokal(teks, ctx); ingat = belajarLokal(teks); }
  let belajar = [];
  if (teks) {   // memori tumbuh: data pasien dibuang sebelum disimpan (gabungMemori)
    const g = gabungMemori(memori, Object.assign({ mood_sebelumnya: hasil.emosi }, ingat || {}), nama);
    g.memori.obrolan++;
    belajar = g.baru;
    await chrome.storage.local.set({ [MEMORI_KEY]: g.memori });
  }
  if (ai.bacakan !== false && msg.bacakan !== false) globalThis.ccpSela(hasil.jawaban, ctx.tokoh, hasil.emosi);
  return Object.assign({ ok: true, sumber, redaksi, belajar }, hasil);
}
/* baju diganti (dari Pengaturan, chat, atau tab lain): bunyi kibas kain satu kali dari sini, bukan dari tiap tab */
chrome.storage.onChanged.addListener((ubah, area) => {
  const u = area === 'local' && ubah[SUARA_KEY];
  if (!u || ((u.oldValue || {}).baju || 'default') === ((u.newValue || {}).baju || 'default')) return;
  getSuara().then((sm) => { if (sm.efek) return off({ op: 'foley', jenis: 'ganti_baju', volume: sm.volume }); }).catch(() => {});
});
// MASKOT: selesai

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
      case 'testVoice': { const cfg = await getCfg(), tokoh = msg.tokoh || tokohUntuk((await chrome.storage.local.get('peran')).peran, 'umum');   // Uji di Suara maskot
        hentikan(); await speak(kalimat({ nama: 'Siti Aminah', jk: 'Perempuan', jp: 'Mahasiswa' }, 'Poli Umum', await getSuara()), cfg, tokoh, msg.emosi); return { ok: true }; }
      // MASKOT: mulai · pesan maskot
      case 'ucap': { const teks = String(msg.teks || '').slice(0, 280), tokoh = String(msg.tokoh || '');
        if (msg.sela) globalThis.ccpSela(teks, tokoh, msg.emosi); else globalThis.ccpSebut(teks, tokoh, false, msg.emosi);
        return { ok: true }; }
      case 'tanyaAI': return await tanyaAI(msg);
      case 'aiStatus': await tarikMemori(); return await statusAI();
      case 'tarikMemori': await tarikMemori(true); return { ok: true };
      case 'foley': { const sm = await getSuara(); if (sm.efek && ['lempar', 'ganti_baju'].includes(msg.jenis)) off({ op: 'foley', jenis: msg.jenis, volume: sm.volume }).catch(() => {}); return { ok: true }; }
      case 'henti': hentikan(); return { ok: true };
      case 'suaraAlami': { const { agen } = await pickVoice(''); return { status: !agen ? 'bawaan' : await ccpAlami.mulai() ? 'terpasang' : 'belum' }; }   // Pengaturan → Suara maskot
      // MASKOT: selesai
    }
    return {};
  })().then(send).catch(e => send({ error: String(e) }));
  return true;
});

/* v3.40.0: Edge disiapkan sejak awal supaya kabar pasien pertama tidak menunggu pemanasan (4–10 detik) */
(async () => { const sm = await getSuara(); if (globalThis.ccpAlami && sm.sebut && await aktif() && (await pickVoice(sm.voiceName || (await getCfg()).voiceName)).agen) ccpAlami.mulai(); })().catch(() => {});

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
