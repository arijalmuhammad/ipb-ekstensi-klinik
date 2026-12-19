/* CCare Klinik · suara alami Gadis / Ardi di Chrome (v3.40.0, pemilik 19 Des 2026: suara sama dengan Aplikasi Klinik).
 * Chrome tidak punya suara itu; agen kecil di PC (PASANG-SUARA.bat, native messaging) menjalankan Microsoft Edge tanpa jendela dan Edge yang membacakan.
 * ucap() = false bila agen belum dipasang, internet mati, atau Edge macet: pemanggil memakai chrome.tts seperti dulu. */
(() => {
const AGEN = 'unitkesehatan.suara';
let port = null, siap = null, tandaSiap = null, nomor = 0, libur = 0, ulang = 0, batalKe = 0;
const tunggu = new Map();   // id ucapan → penerima kejadian
const batas = (p, ms) => { let t; return Promise.race([p, new Promise((r) => { t = setTimeout(r, ms, false); })]).finally(() => clearTimeout(t)); };
function tutup() {
  const p = port, t = tandaSiap; port = siap = tandaSiap = null;
  if (p) p.disconnect();
  if (t) t(false);
  for (const f of [...tunggu.values()]) f('putus');
}
/** Edge yang macet tidak pulih sendiri: diganti baru, paling banyak 2 kali berturut-turut, lalu istirahat 1 menit (misalnya internet mati) */
function gantiBaru(sebab) {
  console.warn('[suara]', sebab); tutup();
  if (ulang++ < 2) mulai(); else { ulang = 0; libur = Date.now() + 60e3; }
}
/** sambungkan agen dan tunggu pemanasan; true = siap. Sambungan dipertahankan supaya panggilan berikutnya langsung berbunyi. */
function mulai() {
  if (siap) return siap;
  if (Date.now() < libur) return Promise.resolve(false);
  const p = port = chrome.runtime.connectNative(AGEN);
  const ini = siap = batas(new Promise((r) => { tandaSiap = r; }), 45000).then((ok) => {
    if (!ok && siap === ini) { libur = Date.now() + 5 * 60e3; tutup(); }
    return ok || (siap && siap !== ini ? siap : false);
  });
  p.onMessage.addListener((m) => {
    if (p !== port) return;
    if (m.siap) { ulang = 0; tandaSiap(true); } else if (m.macet) gantiBaru('pemanasan ' + m.macet);
    else if (tunggu.has(m.id)) tunggu.get(m.id)(m.ev);
  });
  p.onDisconnect.addListener(() => { void chrome.runtime.lastError; if (p === port) { port = null; tutup(); } });   // belum dipasang, atau Edge tertutup
  return ini;
}
/** o: { suara: 'Gadis'|'Ardi', rate, pitch, volume }; kejadian('start'|'word') untuk mulut maskot. true = selesai atau dihentikan batal(). */
async function ucap(teks, o, kejadian) {
  const b = batalKe;
  if (!await batas(mulai(), 10000)) return b !== batalKe;
  if (b !== batalKe) return true;
  const id = ++nomor;
  return new Promise((res) => {
    const akhir = (ok, sebab) => { clearTimeout(t); tunggu.delete(id); if (sebab) gantiBaru(sebab); res(ok); };
    let t = setTimeout(akhir, 5000, false, 'tidak mulai 5 detik');
    tunggu.set(id, (ev) => {
      if (ev === 'start') { clearTimeout(t); t = setTimeout(akhir, Math.min(30000, 4000 + teks.length * 120), true); }
      if (ev === 'start' || ev === 'word') return kejadian(ev);
      akhir(ev === 'end' || ev === 'batal', ev === 'gagal' && 'Edge gagal membacakan');
    });
    port.postMessage({ id, teks, suara: o.suara, rate: o.rate, pitch: o.pitch, volume: o.volume });
  });
}
function batal() {
  batalKe++;
  if (port && tunggu.size) port.postMessage({ batal: true });
  for (const f of [...tunggu.values()]) f('batal');
}
globalThis.ccpAlami = { mulai, ucap, batal };
})();
