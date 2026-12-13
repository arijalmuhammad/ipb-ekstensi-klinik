/* CCare Farmasi — bantuan di dunia halaman untuk /PemberianObat/Ubah (membuka modal paraf pasien, pindah tab) */
(() => {
  'use strict';
  if (window.__cfUbah) return; window.__cfUbah = true;
  const $0 = window.jQuery;
  if ($0) $0(document).on('change', 'select[name$=".ObatID"], select[name*="ObatRacikan"], input[type=radio][name$=".IsRacikan"]', function () {
    window.postMessage({ cfKe: 'ekstensi-ubah-obat', nama: this.name }, '*');
  });
  window.addEventListener('message', (e) => {
    if (e.source !== window || !e.data || e.data.cfKe !== 'halaman-ubah') return;
    const $ = window.jQuery; let ok = false;
    try {
      if (e.data.perintah === 'parafPasien' && $ && document.getElementById('parafPasienModal')) { $('#parafPasienModal').modal('show'); ok = true; }
      if (e.data.perintah === 'tab' && $) { $('a[href="#' + e.data.tab + '"]').tab('show'); ok = true; }
    } catch (err) { ok = false; }
    window.postMessage({ cfKe: 'ekstensi-ubah', id: e.data.id, ok }, '*');
  });
})();
