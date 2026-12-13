/* CPPT: jangan tampilkan tata letak C-CARE yang lama lalu diubah di depan mata.
 * Isi halaman disembunyikan sejak awal (kepala & menu C-CARE tetap terlihat), dan muncul sekali saja
 * begitu cppt-dua.js selesai menyusun (html[data-sjc-dua]) — atau setelah batas waktu, apa pun yang terjadi. */
(() => {
  if (window.__sjcTenang) return; window.__sjcTenang = true;
  const BATAS = 2500;                                   // apa pun yang gagal, halaman tetap muncul
  const html = document.documentElement;
  const gaya = document.createElement('style');
  gaya.textContent = '.sjc-siapkan section.content{visibility:hidden}';
  let hidup = false, pengamat = null, jam = 0;

  const buka = () => {
    if (!hidup) return; hidup = false;
    clearTimeout(jam); if (pengamat) pengamat.disconnect();
    requestAnimationFrame(() => html.classList.remove('sjc-siapkan'));
  };
  const tutup = () => {
    hidup = true;
    (document.head || html).appendChild(gaya);
    html.classList.add('sjc-siapkan');
    jam = setTimeout(buka, BATAS);
    pengamat = new MutationObserver(() => { if (html.hasAttribute('data-sjc-dua')) buka(); });
    pengamat.observe(html, { attributes: true, attributeFilter: ['data-sjc-dua'] });
  };

  // tampilan dua kolom mati → tidak ada yang disusun ulang, tidak perlu disembunyikan
  chrome.storage.local.get('isiCepat', s => { const c = s.isiCepat || {}; if (!c.mati && !c.duaMati) tutup(); });
})();
