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

/* v3.23.0: efek suara hewan sebelum kalimat maskot, dibuat di sini (tanpa berkas, tanpa internet): [frek awal, frek akhir, detik, getar] */
const EFEK = { perawat: [[700, 1100, .18], [1100, 600, .25]], dokter: [[420, 380, .22], [380, 330, .3]], gigi: [[600, 900, .1], [600, 900, .1]],
  gizi: [[900, 1400, .08], [900, 1400, .08]], bidan: [[480, 470, .5, 1]], atlm: [[500, 350, .09], [500, 350, .09]], apoteker: [[1500, 2200, .06], [1500, 2200, .06], [1500, 2200, .06]] };
async function efek(tokoh, vol) {
  const nada = EFEK[tokoh]; if (!nada) return;
  const ctx = new AudioContext(); await ctx.resume();
  let t = ctx.currentTime + 0.02;
  for (const [a, b, d, getar] of nada) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'triangle'; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + d);
    if (getar) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = 28; lg.gain.value = 40; l.connect(lg).connect(o.frequency); l.start(t); l.stop(t + d); }
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25 * (Number(vol) || 0.9), t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + d + 0.02); t += d + 0.04;
  }
  await sleep((t - ctx.currentTime) * 1000 + 80);
  ctx.close();
}

chrome.runtime.onMessage.addListener((msg, sender, send) => {
  if (!msg || msg.target !== 'notif') return;
  (async () => {
    if (msg.op === 'parseRows') return parseRows(msg.html);
    if (msg.op === 'parseSidebar') return parseSidebar(msg.html);
    if (msg.op === 'parseIdentitas') return parseIdentitas(msg.html);
    if (msg.op === 'efek') { await efek(msg.tokoh, msg.volume); return { ok: true }; }
    if (msg.op === 'chime') { await chime(msg.sound, msg.volume); return { ok: true }; }
    return {};
  })().then(send).catch(e => send({ error: String(e) }));
  return true;
});
