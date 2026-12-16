/* CCare Klinik · Notif Poli di dokumen offscreen bersama (farmasi/offscreen.html): nada notifikasi & pembaca tabel pasien.
 * Pesan bertanda target "notif"; bunyi Farmasi/Dokter (target "bunyi") tetap dijawab farmasi/offscreen.js. */
const sleep = ms => new Promise(r => setTimeout(r, ms));
const clean = s => String(s || '').replace(/\s+/g, ' ').trim();

function parseRows(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const rows = [];
  doc.querySelectorAll('table tr').forEach(tr => {
    const tds = [...tr.children].filter(e => e.tagName === 'TD');
    if (tds.length < 4) return;
    const cells = tds.map(td => clean(td.textContent));
    const txt = clean(tr.textContent);
    let tag = '';
    if (/menunggu\s+pemeriksaan\s+perawat/i.test(txt)) tag = 'perawat';
    else if (/menunggu\s+pemeriksaan\s+dokter/i.test(txt)) tag = 'dokter';
    const a = tr.querySelector('a[href*="/Poli/Ubah/"]');
    const idm = a && (a.getAttribute('href') || '').match(/\/Poli\/Ubah\/([^/?#]+)/);
    const mi = cells.findIndex(c => /^\d{6,}$/.test(c));
    const name = (mi >= 0 ? cells[mi + 1] : cells[3]) || '';
    const mrn = mi >= 0 ? cells[mi] : '';
    const date = cells[1] || '';
    const key = (idm ? idm[1] : (mrn || name) + '@' + date) + '|' + tag;
    const det = tr.querySelector('a[href*="/RekapRekamMedis/Detail/"]');
    rows.push({ key, name, tag, status: tag || '', detail: det ? ((det.getAttribute('href') || '').match(/Detail\/(\d+)/) || [])[1] || '' : '' });
  });
  let form = null;
  const df = doc.querySelector('input[type=date]');
  const fe = df && df.closest('form');
  if (fe) {
    const fields = [];
    [...fe.elements].forEach(el => {
      if (!el.name || el.disabled) return;
      const t = (el.type || '').toLowerCase();
      if (['submit', 'button', 'file', 'reset', 'image'].includes(t)) return;
      if ((t === 'checkbox' || t === 'radio') && !el.checked) return;
      fields.push([el.name, el.value || '', t]);
    });
    form = { method: fe.getAttribute('method') || 'get', action: fe.getAttribute('action') || '', fields };
  }
  return { rows, form };
}

/* v3.21.0: identitas pasien (Detail rekam medis / Ubah Pemberian Obat): <div class="col-md-4"><p class="media-body">Label</p></div><div class="col-md-8">Nilai</div> */
function parseIdentitas(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const nilai = (label) => {
    const p = [...doc.querySelectorAll('.media-body')].find(x => clean(x.textContent).replace(/\s*:$/, '').toLowerCase() === label);
    const v = p && (p.closest('[class*="col-md-"]') || p.parentElement).nextElementSibling;
    return v ? clean(v.textContent).replace(/^:\s*/, '') : '';
  };
  return { jk: nilai('jenis kelamin'), umur: (nilai('umur').match(/\d+/) || [''])[0], jp: nilai('jenis pasien').replace(/^-$/, '') };
}

function parseSidebar(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const links = [];
  doc.querySelectorAll('a[href*="Poli/Index/" i]').forEach(a => {
    const m = (a.getAttribute('href') || '').match(/Poli\/Index\/(\d+)/i);
    if (m) links.push({ id: m[1], text: clean(a.textContent) });
  });
  return { links };
}

async function chime(name, vol) {
  const ctx = new AudioContext();
  await ctx.resume();
  const master = ctx.createGain();
  master.gain.value = Math.max(0, Math.min(1, Number(vol) || 0.8));
  master.connect(ctx.destination);
  const t0 = ctx.currentTime + 0.05;
  let end = 0;
  const note = (f, t, d, type = 'sine', g = 0.5) => {
    const o = ctx.createOscillator(), e = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t0 + t);
    e.gain.setValueAtTime(0.0001, t0 + t);
    e.gain.exponentialRampToValueAtTime(g, t0 + t + 0.015);
    e.gain.exponentialRampToValueAtTime(0.0001, t0 + t + d);
    o.connect(e); e.connect(master); o.start(t0 + t); o.stop(t0 + t + d + 0.05);
    end = Math.max(end, t + d);
  };
  const bell = (f, t, d, g = 0.5) => { note(f, t, d, 'sine', g); note(f * 2.01, t, d * 0.6, 'sine', g * 0.3); note(f * 3.02, t, d * 0.35, 'sine', g * 0.15); };
  const sweep = (t, d) => {
    const o = ctx.createOscillator(), e = ctx.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(600, t0 + t);
    o.frequency.linearRampToValueAtTime(900, t0 + t + d / 2);
    o.frequency.linearRampToValueAtTime(600, t0 + t + d);
    e.gain.setValueAtTime(0.0001, t0 + t);
    e.gain.exponentialRampToValueAtTime(0.35, t0 + t + 0.1);
    e.gain.setValueAtTime(0.35, t0 + t + d - 0.2);
    e.gain.exponentialRampToValueAtTime(0.0001, t0 + t + d);
    o.connect(e); e.connect(master); o.start(t0 + t); o.stop(t0 + t + d + 0.05);
    end = Math.max(end, t + d);
  };
  switch (name) {
    case 'ding':    bell(1319, 0, 1.4, 0.6); break;
    case 'monitor': [0, 0.22, 0.44].forEach(t => note(1000, t, 0.14, 'sine', 0.5)); break;
    case 'lonceng': [523, 659, 784, 1046].forEach((f, i) => bell(f, i * 0.18, 1.0, 0.4)); break;
    case 'sirine':  sweep(0, 1.3); break;
    case 'harmoni': [392, 494, 587, 784].forEach((f, i) => note(f, i * 0.25, 1.0, 'sine', 0.4)); break;
    case 'bel':
    default:        bell(784, 0, 1.0, 0.6); bell(622, 0.5, 1.4, 0.6);
  }
  await sleep((end + 0.35) * 1000);
  ctx.close();
}

// MASKOT: mulai · suara karakter (7 hewan x 11 emosi), bunyi gerak, AI lokal
/* Satu AudioContext dipakai ulang: bangun saat ada bunyi, tidur lagi 4 detik setelah bunyi terakhir.
 * Semua bunyi lewat pembatas (DynamicsCompressor) supaya bunyi bertumpuk tidak pecah. */
let konteks = null, masuk = null, tidur = null;
async function mesin() {
  if (!konteks || konteks.state === 'closed') { konteks = new AudioContext(); masuk = pembatas(konteks); }
  if (konteks.state !== 'running') await konteks.resume();
  clearTimeout(tidur);
  tidur = setTimeout(() => { if (konteks && konteks.state === 'running') konteks.suspend().catch(() => {}); }, 4000);
  return konteks;
}
function pembatas(ctx) {
  const g = ctx.createGain(), k = ctx.createDynamicsCompressor();
  k.threshold.value = -8; k.knee.value = 0; k.ratio.value = 20; k.attack.value = 0.003; k.release.value = 0.12;
  g.gain.value = 0.9; g.connect(k).connect(ctx.destination);
  return g;
}
/* Watak suara hewan: gelombang, nada dasar (Hz), saringan (jenis, Hz, Q) yang meniru rongga suara, getar (Hz, kedalaman relatif),
 * tempo (pengali lama not), desis (campuran derau 0..1). Disusun dari ciri suara hewannya: kucing mengeong naik-turun,
 * burung hantu rendah dan bulat, berang-berang bergeretak, kelinci mencicit pendek, domba bergetar, penguin sengau, tupai melengking cepat. */
const WATAK = {
  perawat:  { gel: 'sawtooth', dasar: 620,  sar: ['bandpass', 1150, 3.5], getar: [6, 0.015],  tempo: 1.15, desis: 0 },
  dokter:   { gel: 'sine',     dasar: 340,  sar: ['lowpass', 900, 0.7],   getar: [4, 0.01],   tempo: 1.5,  desis: 0 },
  gigi:     { gel: 'square',   dasar: 290,  sar: ['lowpass', 1000, 1.2],  getar: [0, 0],      tempo: 0.7,  desis: 0.35 },
  gizi:     { gel: 'triangle', dasar: 1250, sar: ['highpass', 500, 0.7],  getar: [0, 0],      tempo: 0.6,  desis: 0 },
  bidan:    { gel: 'sawtooth', dasar: 430,  sar: ['bandpass', 800, 2],    getar: [26, 0.06],  tempo: 1.6,  desis: 0 },
  atlm:     { gel: 'square',   dasar: 470,  sar: ['bandpass', 720, 5],    getar: [0, 0],      tempo: 0.8,  desis: 0.1 },
  apoteker: { gel: 'triangle', dasar: 1750, sar: ['highpass', 800, 0.7],  getar: [0, 0],      tempo: 0.45, desis: 0 }
};
/* Lagu emosi: deret not [pengali nada awal, pengali nada akhir, lama (detik), jeda setelahnya]; kuat = pengali volume;
 * gemetar = getar volume (Hz) untuk isak; kasar = tambahan derau untuk marah. */
const LAGU = {
  netral:    { not: [[1, 1.05, 0.16, 0]], kuat: 0.8 },
  senang:    { not: [[1, 1.3, 0.12, 0.04], [1.15, 1.5, 0.14, 0]], kuat: 1 },
  tertawa:   { not: [[1.5, 1.3, 0.07, 0.05], [1.4, 1.22, 0.07, 0.05], [1.3, 1.14, 0.07, 0.05], [1.2, 1.06, 0.07, 0.05], [1.1, 0.95, 0.1, 0]], kuat: 1 },
  sedih:     { not: [[1, 0.7, 0.42, 0]], kuat: 0.7 },
  menangis:  { not: [[1.1, 0.8, 0.22, 0.09], [1, 0.72, 0.26, 0.09], [0.9, 0.62, 0.32, 0]], kuat: 0.8, gemetar: 9 },
  terkejut:  { not: [[0.9, 1.9, 0.1, 0]], kuat: 1.1 },
  marah:     { not: [[0.75, 0.6, 0.2, 0.05], [0.7, 0.52, 0.26, 0]], kuat: 1.1, kasar: 0.5 },
  bingung:   { not: [[1, 0.95, 0.12, 0.06], [1, 1.45, 0.2, 0]], kuat: 0.85 },
  bangga:    { not: [[1, 1, 0.09, 0.03], [1.25, 1.25, 0.09, 0.03], [1.5, 1.6, 0.24, 0]], kuat: 1 },
  mengantuk: { not: [[0.9, 0.55, 0.62, 0]], kuat: 0.55 },
  sapa:      { not: [[1, 1.35, 0.14, 0.03], [1.35, 1.02, 0.2, 0]], kuat: 1 }
};
let derau = null;
function sumberDerau(ctx) {
  if (!derau || derau.sampleRate !== ctx.sampleRate) {
    derau = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = derau.getChannelData(0);
    let x = 22222;   // derau semu tetap (bukan Math.random) supaya hasil uji sama tiap kali
    for (let i = 0; i < d.length; i++) { x = (x * 16807) % 2147483647; d[i] = x / 1073741823.5 - 1; }
  }
  const s = ctx.createBufferSource(); s.buffer = derau; s.loop = true;
  return s;
}
/** Menjadwalkan suara hewan pada ctx (AudioContext atau OfflineAudioContext) mulai t0; mengembalikan waktu selesai (detik).
 *  ringkas = hanya not pertama (isak / gelak di sela kalimat). Nama tokoh/emosi tak dikenal = diam. */
function suaraHewan(ctx, tujuan, t0, tokoh, emosi, vol, ringkas) {
  const w = WATAK[tokoh], l = LAGU[emosi] || LAGU.sapa;
  if (!w) return t0;
  const keras = 0.3 * l.kuat * Math.min(1, Math.max(0, Number.isFinite(Number(vol)) ? Number(vol) : 0.9));
  let t = t0;
  for (const [a, b, lama, jeda] of ringkas ? l.not.slice(0, 1) : l.not) {
    const d = lama * w.tempo, o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    o.type = w.gel; o.frequency.setValueAtTime(w.dasar * a, t); o.frequency.exponentialRampToValueAtTime(w.dasar * b, t + d);
    f.type = w.sar[0]; f.frequency.value = w.sar[1]; f.Q.value = w.sar[2];
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(keras, t + Math.min(0.02, d / 3)); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(f).connect(g).connect(tujuan);
    if (w.getar[0]) { const v = ctx.createOscillator(), vg = ctx.createGain(); v.frequency.value = w.getar[0]; vg.gain.value = w.dasar * w.getar[1]; v.connect(vg).connect(o.frequency); v.start(t); v.stop(t + d); }
    if (l.gemetar) { const v = ctx.createOscillator(), vg = ctx.createGain(); v.frequency.value = l.gemetar; vg.gain.value = keras * 0.45; v.connect(vg).connect(g.gain); v.start(t); v.stop(t + d); }
    const campur = Math.min(1, w.desis + (l.kasar || 0));
    if (campur) {
      const s = sumberDerau(ctx), sf = ctx.createBiquadFilter(), sg = ctx.createGain();
      sf.type = 'bandpass'; sf.frequency.value = w.dasar * 2.5; sf.Q.value = 1.2;
      sg.gain.setValueAtTime(0.0001, t); sg.gain.exponentialRampToValueAtTime(keras * campur, t + 0.015); sg.gain.exponentialRampToValueAtTime(0.0001, t + d);
      s.connect(sf).connect(sg).connect(tujuan); s.start(t); s.stop(t + d + 0.02);
    }
    o.start(t); o.stop(t + d + 0.02);
    t += d + jeda * w.tempo;
  }
  return t;
}
/** bunyi gerak: 'lempar' (desing naik) dan 'ganti_baju' (kibas kain dua kali + denting) */
function bunyiGerak(ctx, tujuan, t0, jenis, vol) {
  const keras = 0.3 * Math.min(1, Math.max(0, Number.isFinite(Number(vol)) ? Number(vol) : 0.9));
  const desing = (t, d, f0, f1, k) => {
    const s = sumberDerau(ctx), f = ctx.createBiquadFilter(), g = ctx.createGain();
    f.type = 'bandpass'; f.Q.value = 1.4; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(keras * k, t + d * 0.4); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(f).connect(g).connect(tujuan); s.start(t); s.stop(t + d + 0.02);
    return t + d;
  };
  const denting = (t, hz, d) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.value = hz;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(keras * 0.6, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(tujuan); o.start(t); o.stop(t + d + 0.02);
    return t + d;
  };
  if (jenis === 'lempar') return desing(t0, 0.24, 380, 2000, 1.6);
  if (jenis === 'ganti_baju') { desing(t0, 0.13, 1400, 500, 1.3); desing(t0 + 0.15, 0.13, 600, 1600, 1.3); denting(t0 + 0.3, 1320, 0.12); return denting(t0 + 0.38, 1760, 0.2); }
  return t0;
}
let putaran = 0;   // op:'henti' menaikkan angka ini; bunyi yang sedang ditunggu langsung dianggap selesai
async function mainkan(jadwal) {
  const ctx = await mesin(), sesi = putaran, tangkai = ctx.createGain();
  tangkai.connect(masuk);
  const selesai = jadwal(ctx, tangkai, ctx.currentTime + 0.02);
  while (ctx.currentTime < selesai + 0.05 && sesi === putaran) await sleep(30);
  if (sesi !== putaran) tangkai.gain.setTargetAtTime(0, ctx.currentTime, 0.01);   // dihentikan: redam cepat tanpa bunyi "klik"
  setTimeout(() => tangkai.disconnect(), 200);
}
/* AI di komputer (Chrome built-in, Prompt API). Hanya dipakai bila modelnya sudah terpasang ('available');
 * tidak pernah memicu unduhan model dari sini. Teks tidak keluar dari komputer. */
async function aiStatus() {
  try { return typeof LanguageModel === 'undefined' ? 'tidak-ada' : String(await LanguageModel.availability()); } catch (e) { return 'tidak-ada'; }
}
async function aiLokal(sistem, teks) {
  if (await aiStatus() !== 'available') return { teks: '' };
  const sesi = await LanguageModel.create({ initialPrompts: [{ role: 'system', content: String(sistem || '') }] });
  try { return { teks: String(await Promise.race([sesi.prompt(String(teks || '')), sleep(15000).then(() => '')]) || '') }; }
  finally { try { sesi.destroy(); } catch (e) { /* sesi sudah ditutup */ } }
}
// MASKOT: selesai

chrome.runtime.onMessage.addListener((msg, sender, send) => {
  if (!msg || msg.target !== 'notif') return;
  (async () => {
    if (msg.op === 'parseRows') return parseRows(msg.html);
    if (msg.op === 'parseSidebar') return parseSidebar(msg.html);
    if (msg.op === 'parseIdentitas') return parseIdentitas(msg.html);
    // MASKOT: mulai · pesan suara maskot
    if (msg.op === 'efek') { await mainkan((ctx, tujuan, t) => suaraHewan(ctx, tujuan, t, msg.tokoh, msg.emosi || 'sapa', msg.volume, msg.ringkas)); return { ok: true }; }
    if (msg.op === 'foley') { await mainkan((ctx, tujuan, t) => bunyiGerak(ctx, tujuan, t, msg.jenis, msg.volume)); return { ok: true }; }
    if (msg.op === 'henti') { putaran++; return { ok: true }; }
    if (msg.op === 'aiStatus') return { status: await aiStatus() };
    if (msg.op === 'aiLokal') return await aiLokal(msg.sistem, msg.teks);
    // MASKOT: selesai
    if (msg.op === 'chime') { await chime(msg.sound, msg.volume); return { ok: true }; }
    return {};
  })().then(send).catch(e => send({ error: String(e) }));
  return true;
});
