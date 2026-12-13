/* Dokumen tersembunyi khusus memutar bunyi (service worker tidak bisa memutar audio).
 * Catatan: dokumen offscreen hanya punya chrome.runtime — data "Suara sendiri" dikirim oleh latar.js di dalam pesan. */
let sedang = null, giliran = 0;
const BOLEH = /^[a-z0-9-]+$/;
function sumber(m) {
  if (m.nama === 'sendiri' && m.data) return m.data;
  const nama = BOLEH.test(m.nama || '') && m.nama !== 'sendiri' ? m.nama : 'kapsul';
  return 'bunyi/' + nama + '.wav';
}
async function putar(m, src) {
  const saya = ++giliran;
  if (sedang) { sedang.pause(); sedang = null; }
  for (let i = 0; i < (m.ulang || 1) && saya === giliran; i++) {
    const a = new Audio(src); a.volume = m.volume == null ? 0.8 : m.volume; sedang = a;
    try { await a.play(); await new Promise((ok) => { a.onended = ok; a.onerror = ok; setTimeout(ok, 10000); }); } catch (e) { break; }
  }
}
chrome.runtime.onMessage.addListener((m, _p, balas) => {
  if (!m || m.target !== 'bunyi') return;
  const src = sumber(m);
  balas({ ok: true, src: src.startsWith('data:') ? 'data:sendiri' : src });
  putar(m, src);
});
