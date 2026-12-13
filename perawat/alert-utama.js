/* CCare Perawat — dunia MAIN halaman. Hanya membungkus window.alert:
 * teks yang cocok pola "peringatan" (dan bukan pesan galat) ditelan; lainnya diteruskan normal.
 * confirm() dan prompt() TIDAK disentuh. Pola & status dikirim dari peringatan.js lewat atribut <html>. */
(function () {
  if (window.__ccpAlert) return;
  window.__ccpAlert = true;
  const asli = window.alert;
  const LINDUNG = /gagal|error|galat|tidak valid|invalid|duplikat|sudah terdaftar|tidak berhasil|wajib diisi|harus diisi|ditolak/i;
  function bungkus(pesan) {
    try {
      const h = document.documentElement;
      if (h && h.getAttribute('data-ccp-peringatan') === '1') {
        const t = String(pesan == null ? '' : pesan);
        const pola = JSON.parse(h.getAttribute('data-ccp-pola') || '[]');
        if (!LINDUNG.test(t)) {
          for (const p of pola) {
            if (new RegExp(p, 'i').test(t)) {
              document.dispatchEvent(new CustomEvent('ccp-alert-ditelan', { detail: p }));
              return undefined;
            }
          }
        }
      }
    } catch (e) { /* jatuh ke alert asli */ }
    return asli.apply(this, arguments);
  }
  try { Object.defineProperty(bungkus, 'name', { value: 'alert' }); } catch (e) {}
  window.alert = bungkus;
})();
