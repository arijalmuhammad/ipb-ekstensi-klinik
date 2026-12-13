/* Baris tautan di balon setiap profesi: Tablet TTD · Ganti profesi. Dimuat dari perawat/ & farmasi/ (path relatif ke ../). */
(() => {
  const nav = document.createElement('nav');
  nav.className = 'ccp-tautan-peran';
  nav.setAttribute('aria-label', 'CCare Klinik');
  nav.style.cssText = 'display:flex;justify-content:center;gap:16px;padding:6px 14px 0;font:600 13px system-ui,"Segoe UI",sans-serif';
  [['Tablet TTD', '../ttd/popup.html'], ['Ganti profesi', '../peran.html']].forEach(([t, u]) => {
    const a = document.createElement('a'); a.href = u; a.textContent = t;
    a.style.cssText = 'color:#2F5597;padding:8px 4px;text-underline-offset:3px';
    nav.appendChild(a);
  });
  const akhir = document.querySelector('.merek, footer');
  if (akhir) akhir.before(nav); else document.body.appendChild(nav);
})();
