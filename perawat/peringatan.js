/* CCare Perawat — hilangkan peringatan/warning otomatis (C-CARE & PCare).
 * Menangani modal Bootstrap, SweetAlert, toastr/notifikasi, ui-dialog, jconfirm/bootbox, dan alert() bawaan
 * (lewat alert-utama.js di dunia MAIN). Hanya teks yang cocok pola di Pengaturan; pesan galat/validasi tidak pernah
 * disembunyikan; tombol OK/Ya tidak pernah ditekan. */
(async function () {
  if (window.__ccpPeringatan) return;
  window.__ccpPeringatan = true;
  const C = window.CCP;
  if (!C) return;

  const SEL = '.modal, [role="dialog"], [role="alertdialog"], .swal2-popup, .swal-modal, .ui-dialog, .toast, #toast-container > div, .noty_bar, .jconfirm-box, .bootbox, .alert, .notification';
  const KOTAK = '.modal, .swal2-container, .swal-overlay, .ui-dialog, [role="dialog"], [role="alertdialog"], .jconfirm, .bootbox';
  const TUTUP = '[data-dismiss="modal"], [data-bs-dismiss="modal"], .close, .btn-close, .swal2-close, button[aria-label="Close"], button[aria-label="Tutup"], .ui-dialog-titlebar-close, .toast-close-button, .jconfirm-closeIcon';
  let aktif = false, pola = [], res = [], mo = null, tPindai = null;
  let antre = 0, polaTerakhir = '', tHitung = null;

  function cocok(teks) {
    if (!teks || teks.length > 4000 || C.LINDUNG.test(teks)) return null;
    const i = res.findIndex((r) => r.test(teks));
    return i < 0 ? null : pola[i];
  }
  function hitung(p) {
    antre++; polaTerakhir = p || polaTerakhir;
    clearTimeout(tHitung);
    tHitung = setTimeout(() => { const n = antre; antre = 0; C.kirim({ aksi: 'hitungPeringatan', n, pola: polaTerakhir, situs: location.hostname }); }, 400);
  }
  function rapikanLatar() {
    const masihAda = [...document.querySelectorAll('.modal.show, .modal.in, .swal2-popup, .ui-dialog')].some((m) => C.tampak(m));
    if (masihAda) return;
    document.querySelectorAll('.modal-backdrop, .ui-widget-overlay, .swal-overlay--show-modal').forEach((b) => { try { b.remove(); } catch (e) {} });
    if (document.body) {
      document.body.classList.remove('modal-open', 'swal2-shown', 'swal2-height-auto', 'stop-scrolling');
      document.body.style.overflow = ''; document.body.style.paddingRight = '';
    }
    document.documentElement.classList.remove('swal2-shown', 'swal2-height-auto');
  }
  function sembunyikan(el, p) {
    const box = el.closest(KOTAK) || el;
    const kini = Date.now();
    if (box.dataset.ccpSembunyi && kini - +box.dataset.ccpSembunyi < 1500) return false;
    box.dataset.ccpSembunyi = String(kini);
    const tutup = box.querySelector(TUTUP);
    if (tutup && !/^(ok|ya|yes|simpan|hapus|lanjut|setuju|kirim)\b/i.test((tutup.innerText || tutup.value || '').trim())) { try { tutup.click(); } catch (e) {} }
    box.style.setProperty('display', 'none', 'important');
    if (box.classList.contains('swal2-container')) box.style.setProperty('visibility', 'hidden', 'important');
    setTimeout(rapikanLatar, 60);
    hitung(p);
    return true;
  }
  function pindai() {
    if (!aktif || !document.body || !res.length) return;
    let n = 0;
    document.querySelectorAll(SEL).forEach((el) => {
      if (!C.tampak(el)) return;
      const p = cocok(el.innerText || '');
      if (p && sembunyikan(el, p)) n++;
    });
    if (n) return;
    // cadangan (cara lama warning SIP): elemen terkecil yang memuat teks pola
    const teksHalaman = document.body.innerText || '';
    if (!res.some((r) => r.test(teksHalaman))) return;
    const kand = [...document.querySelectorAll('div,section,dialog,aside')].filter((el) => {
      const t = el.innerText || '';
      return t.length < 4000 && C.tampak(el) && cocok(t);
    }).sort((a, b) => (a.innerText || '').length - (b.innerText || '').length);
    if (kand[0]) sembunyikan(kand[0], cocok(kand[0].innerText));
  }
  const jadwal = () => { clearTimeout(tPindai); tPindai = setTimeout(pindai, 150); };

  function mulai() {
    if (mo) return;
    mo = new MutationObserver(jadwal);
    mo.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style'] });
    jadwal();
  }
  function berhenti() { if (mo) { mo.disconnect(); mo = null; } clearTimeout(tPindai); }
  function terap(s) {
    aktif = !!(s.perawatAktif && s.peringatanAktif);
    pola = C.polaRegex(s.peringatanPola);
    res = pola.map((p) => new RegExp(p, 'i'));
    const h = document.documentElement;
    h.setAttribute('data-ccp-peringatan', aktif ? '1' : '0');
    h.setAttribute('data-ccp-pola', JSON.stringify(pola));
    if (aktif) mulai(); else berhenti();
  }

  document.addEventListener('ccp-alert-ditelan', (e) => hitung(e.detail));
  terap(await C.setelan(['perawatAktif', 'peringatanAktif', 'peringatanPola']));
  C.pantau(['perawatAktif', 'peringatanAktif', 'peringatanPola'], terap);
})();
