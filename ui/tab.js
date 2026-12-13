/* Bilah tab bersama: tombol .tabs[data-tab="x"] menampilkan main > section#tab-x.
   Pilihan terakhir diingat per halaman. Dipakai halaman yang skripnya sendiri tidak mengurus tab. */
(() => {
  const tombol = [...document.querySelectorAll('.tabs [data-tab]')];
  if (!tombol.length) return;
  const kunci = 'ccp-tab-' + location.pathname.replace(/[^\w]+/g, '-');
  const bagian = [...document.querySelectorAll('main section[id^="tab-"]')];
  const pilih = (id) => {
    tombol.forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === id)));
    bagian.forEach((s) => { s.hidden = s.id !== 'tab-' + id; });
    try { localStorage.setItem(kunci, id); } catch (e) {}
  };
  tombol.forEach((b) => b.addEventListener('click', () => pilih(b.dataset.tab)));
  let awal = tombol[0].dataset.tab;
  try { const t = localStorage.getItem(kunci); if (t && tombol.some((b) => b.dataset.tab === t)) awal = t; } catch (e) {}
  pilih(awal);
})();
