/* CCare Klinik · Operan SBAR di service worker: menerima KIRIM_SBAR dari sbar/panel.js dan meneruskannya ke Apps Script (doPost).
 * Alamat web app disimpan di chrome.storage.sync 'sbarUrl' (Pengaturan → C-CARE → Operan SBAR), tidak ditulis di kode. */
chrome.runtime.onMessage.addListener((msg, _sender, balas) => {
  if (!msg || msg.type !== 'KIRIM_SBAR') return;
  kirimSbar(msg.data)
    .then(balas)
    .catch(err => balas({ ok: false, error: String((err && err.message) || err) }));
  return true;   // dijawab asinkron
});

async function kirimSbar(data) {
  const { sbarUrl } = await chrome.storage.sync.get({ sbarUrl: '' });
  if (!sbarUrl) return { ok: false, error: 'Alamat Apps Script belum diatur. Buka Pengaturan → C-CARE → Operan SBAR.' };

  // Form-urlencoded = "simple request", tanpa preflight CORS. Code.gs membacanya lewat e.parameter.
  const body = new URLSearchParams();
  Object.keys(data || {}).forEach(k => body.append(k, data[k] == null ? '' : String(data[k])));

  const res = await fetch(sbarUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
    body: body.toString(),
    redirect: 'follow'
  });
  const teks = await res.text();
  try {
    return JSON.parse(teks);
  } catch (e) {
    return { ok: false, error: 'Respons bukan JSON (HTTP ' + res.status + '). Pastikan alamat berakhiran /exec dan akses web app = Anyone.' };
  }
}
