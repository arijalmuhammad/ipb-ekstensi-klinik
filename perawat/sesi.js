/* CCare Perawat — sesi C-CARE & PCare: login otomatis saat logout, jaga sesi, deteksi sesi berakhir.
 * - Halaman login dikenali dari form (1 kolom password + kolom user), bukan menebak URL.
 * - Captcha/Turnstile/reCAPTCHA TIDAK pernah dilewati: hanya isi user/password lalu fokus ke captcha.
 * - Kirim otomatis hanya bila tanpa captcha, diizinkan di Pengaturan, dan lolos batas 2 percobaan / 10 menit.
 * - Setelah login berhasil kembali ke halaman terakhir. */
(async function () {
  if (window.__ccpSesi || window.top !== window) return;
  window.__ccpSesi = true;
  const C = window.CCP;
  if (!C) return;

  const situs = /(^|\.)pcarejkn\.bpjs-kesehatan\.go\.id$/.test(location.hostname) ? 'pcare' : 'ccare';
  const NAMA = situs === 'pcare' ? 'PCare' : 'C-CARE';
  const K = (x) => situs + x;
  const RE_LOGOUT = /log-?out|logoff|sign-?out|keluar/i;
  const RE_GAGAL = /salah|tidak valid|tidak sesuai|tidak ditemukan|gagal|invalid|incorrect|wrong|failed|terkunci|locked/i;
  const RE_HABIS = /sesi\s+(anda\s+)?(telah\s+|sudah\s+)?(berakhir|habis|kadaluarsa|kedaluwarsa)|session\s+(has\s+)?(expired|timed?\s*out)|silakan\s+login\s+(kembali|ulang)/i;
  let S = await C.setelan(['perawatAktif', K('AutoLogin'), K('AutoSubmit'), K('CegahLogout'), 'sesiInterval']);
  let kred = {};
  try { kred = await chrome.storage.local.get([K('User'), K('Pass')]); } catch (e) { return; }

  /* ---------- UI kecil (shadow DOM agar tidak terpengaruh CSS situs) ---------- */
  let host = null, akar = null;
  function ui() {
    if (host && host.isConnected) return akar;
    host = document.createElement('ccp-sesi'); host.style.cssText = 'all:initial;position:fixed;z-index:2147483646;top:12px;left:50%;transform:translateX(-50%)';
    akar = host.attachShadow({ mode: 'open' });
    akar.innerHTML = '<style>.b{display:flex;align-items:center;gap:10px;max-width:min(640px,92vw);background:#fff;color:#0F172A;border:1px solid #F0D58A;border-left:4px solid #B45309;border-radius:10px;box-shadow:0 8px 24px rgba(15,23,42,.18);padding:10px 12px;font:14px/1.4 "Source Sans 3",system-ui,"Segoe UI",sans-serif}.b.ok{border-color:#BFE3BF;border-left-color:#2E7D32}.b.info{border-color:#E2E8F0;border-left-color:#2F5597}.t{flex:1;min-width:0}.t b{display:block}.t small{color:#586579}button{font:inherit;font-size:13px;font-weight:600;border-radius:7px;padding:6px 10px;cursor:pointer;border:1px solid #2F5597;background:#fff;color:#2F5597;white-space:nowrap}button.u{background:#2F5597;color:#fff}button.x{border:0;color:#586579;padding:4px 6px}</style><div class="b" role="status" aria-live="polite"></div>';
    (document.body || document.documentElement).appendChild(host);
    return akar;
  }
  function tampilPesan(jenis, judul, ket, tombol) {
    const b = ui().querySelector('.b');
    b.className = 'b ' + (jenis || '');
    b.innerHTML = '';
    const t = document.createElement('div'); t.className = 't';
    const j = document.createElement('b'); j.textContent = judul; t.appendChild(j);
    if (ket) { const s = document.createElement('small'); s.textContent = ket; t.appendChild(s); }
    b.appendChild(t);
    (tombol || []).forEach(([teks, fn, utama]) => { const x = document.createElement('button'); x.textContent = teks; if (utama) x.className = 'u'; x.onclick = fn; b.appendChild(x); });
    const x = document.createElement('button'); x.className = 'x'; x.textContent = '×'; x.title = 'Tutup'; x.onclick = tutupPesan; b.appendChild(x);
  }
  function tutupPesan() { if (host) { host.remove(); host = null; } }

  /* ---------- deteksi form login ---------- */
  const semuaInput = () => [...document.querySelectorAll('input')].filter((i) => C.tampak(i) && !/^(hidden|checkbox|radio|submit|button|file)$/i.test(i.type));
  const capNama = (i) => /captcha|cf-|turnstile|recaptcha/i.test((i.name || '') + ' ' + (i.id || '')) || /captcha|kode keamanan|kode verifikasi|security code|kode di atas|ketik kode/i.test(i.placeholder || '');
  function cariPassSemua() {
    return semuaInput().filter((i) => !capNama(i) && (i.type === 'password' || /pass/i.test(i.name || '') || /pass/i.test(i.id || '') || /password|kata sandi/i.test(i.placeholder || '') || /real-input/.test(i.className)));
  }
  function cariUser(pass) {
    const lingkup = pass.form ? [...pass.form.querySelectorAll('input')].filter((i) => C.tampak(i)) : semuaInput();
    const ok = (i) => i !== pass && !capNama(i) && /^(text|email|tel|)$/i.test(i.type);
    return lingkup.find((i) => ok(i) && /user|kdppk|login|email|nip|ppk/i.test((i.name || '') + ' ' + (i.id || '') + ' ' + (i.placeholder || '')))
      || lingkup.find(ok) || null;
  }
  function halamanLogin() {
    const p = cariPassSemua();
    if (p.length !== 1) return null;                 // 0 = bukan login; ≥2 = form ganti password → jangan sentuh
    const user = cariUser(p[0]);
    if (!user) return null;
    const petunjuk = /login|masuk|sign\s?in|logon|account|auth/i;
    const tombol = [...(p[0].form || document).querySelectorAll('button, input[type=submit]')].some((b) => /masuk|login|log in|sign in/i.test(b.innerText || b.value || ''));
    if (!petunjuk.test(location.pathname) && !petunjuk.test(document.title) && !tombol) return null;
    return { pass: p[0], user };
  }
  function cariCaptcha() {
    const input = semuaInput().find(capNama) || null;
    const lain = document.querySelector('img[src*="captcha" i], img[id*="captcha" i], canvas[id*="captcha" i], .cf-turnstile, [name="cf-turnstile-response"], iframe[src*="turnstile" i], .g-recaptcha, iframe[src*="recaptcha" i], .h-captcha, iframe[src*="hcaptcha" i], [data-sitekey]');
    return input || lain ? { input } : null;
  }
  function adaPesanGagal() {
    return [...document.querySelectorAll('.alert, .alert-danger, .validation-summary-errors, .text-danger, .field-validation-error, .error, .invalid-feedback, .swal2-popup, .toast, .help-block')]
      .some((el) => C.tampak(el) && RE_GAGAL.test(el.innerText || ''));
  }
  const isi = (el, v) => {
    const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    set.call(el, v);
    ['input', 'change', 'keyup', 'blur'].forEach((ev) => el.dispatchEvent(new Event(ev, { bubbles: true })));
  };
  function klikMasuk(L) {
    const form = L.pass.form;
    const daftar = [...(form || document).querySelectorAll('button, input[type=submit]')].filter((b) => C.tampak(b));
    const btn = daftar.find((b) => b.type === 'submit' && /masuk|login|log in|sign in/i.test(b.innerText || b.value || ''))
      || daftar.find((b) => /masuk|login|log in|sign in/i.test(b.innerText || b.value || ''))
      || (form && daftar.find((b) => b.type === 'submit'));
    if (btn) { try { btn.click(); return true; } catch (e) {} }
    if (form) { try { form.requestSubmit(); return true; } catch (e) {} }
    return false;
  }

  /* ---------- login otomatis ---------- */
  let sudahLogin = false;
  async function tanganiLogin(L) {
    C.kirim({ aksi: 'statusSesi', situs, status: 'login', adaReturn: /[?&](returnurl|redirect|redirect_uri|next|continue)=/i.test(location.search) });
    if (!S.perawatAktif || !S[K('AutoLogin')] || sudahLogin) return;
    const user = kred[K('User')], pass = kred[K('Pass')];
    if (!user && !pass) return;
    sudahLogin = true;
    if (user && !L.user.value) isi(L.user, user);
    if (pass && !L.pass.value) isi(L.pass, pass);
    const cap = cariCaptcha();
    if (cap) {
      tampilPesan('info', 'Isi captcha lalu Enter', 'Username & password ' + NAMA + ' sudah diisi CCare Perawat.');
      if (cap.input) {
        cap.input.focus();
        if (!cap.input.form) cap.input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); klikMasuk(L); } });
      }
      return;
    }
    if (!S[K('AutoSubmit')] || !user || !pass) { L.pass.focus(); return; }
    if (adaPesanGagal()) {
      C.kirim({ aksi: 'loginGagal', situs });
      tampilPesan('', 'Login otomatis ' + NAMA + ' dihentikan', 'Ada pesan gagal di halaman. Periksa username/password di Pengaturan CCare Perawat.');
      return;
    }
    const izin = await C.kirim({ aksi: 'izinLogin', situs });
    if (!izin || !izin.ok) { if (izin && izin.alasan) tampilPesan('', 'Login otomatis ' + NAMA + ' ditunda', izin.alasan, [['Masuk sekarang', () => { tutupPesan(); klikMasuk(L); }, true]]); return; }
    setTimeout(() => { if (!klikMasuk(L)) C.log('awas', 'sesi', 'Tombol masuk ' + NAMA + ' tidak ditemukan.'); }, 400);
  }

  /* ---------- sesi berakhir ---------- */
  let berakhir = false;
  const adaIsianBelumTersimpan = () => [...document.querySelectorAll('textarea, input[type=text], input:not([type]), select')]
    .some((el) => C.tampak(el) && (el.tagName === 'SELECT' ? [...el.options].some((o) => o.selected !== o.defaultSelected) : el.value !== el.defaultValue));
  async function sesiBerakhir(sumber) {
    if (berakhir || !S.perawatAktif) return;
    berakhir = true;
    clearInterval(tJaga);
    C.kirim({ aksi: 'statusSesi', situs, status: 'berakhir' });
    C.log('info', 'sesi', 'Sesi ' + NAMA + ' berakhir (' + sumber + ').');
    if (adaIsianBelumTersimpan()) {
      tampilPesan('', 'Sesi ' + NAMA + ' berakhir', 'Isian di halaman ini belum tersimpan. Login ulang di tab baru, lalu kembali ke sini dan simpan.', [
        ['Login ulang di tab baru', () => C.kirim({ aksi: 'bukaTab', url: location.origin + (situs === 'pcare' ? '/eclaim/' : '/') }), true],
        ['Muat ulang', () => { C.kirim({ aksi: 'tandaiKembali', situs, url: location.href }).then(() => location.reload()); }],
      ]);
    } else if (S[K('AutoLogin')]) {
      await C.kirim({ aksi: 'tandaiKembali', situs, url: location.href });
      location.reload();
    } else {
      tampilPesan('', 'Sesi ' + NAMA + ' berakhir', 'Silakan login kembali.', [['Muat ulang', () => location.reload(), true]]);
    }
  }

  /* ---------- jaga sesi: permintaan ringan same-origin ---------- */
  let tJaga = null;
  async function jaga() {
    if (!S.perawatAktif || berakhir) return;
    const url = situs === 'pcare' ? '/eclaim/' : '/'; // akar PCare tidak bisa dihubungi
    try {
      const r = await fetch(url, { credentials: 'include', cache: 'no-store', redirect: 'follow' });
      const akhir = new URL(r.url || location.origin + url);
      const habis = r.status === 401 || r.status === 419 || (r.redirected && /login|signin|logon|masuk/i.test(akhir.pathname));
      if (habis) sesiBerakhir('jaga sesi'); else if (r.ok) C.kirim({ aksi: 'statusSesi', situs, status: 'aktif' });
    } catch (e) { /* jaringan putus sesaat — coba lagi di putaran berikut */ }
  }
  function aturJaga() {
    clearInterval(tJaga);
    if (!S.perawatAktif || !S[K('CegahLogout')] || berakhir || halamanLogin()) return;
    const m = Math.min(10, Math.max(2, +S.sesiInterval || 4));
    tJaga = setInterval(jaga, m * 60000);
  }

  /* ---------- modal "sesi berakhir" dari situs ---------- */
  let moHabis = null, tHabis = null;
  function pantauModalHabis() {
    if (moHabis || !document.body) return;
    moHabis = new MutationObserver(() => {
      clearTimeout(tHabis);
      tHabis = setTimeout(() => {
        const ada = [...document.querySelectorAll('.modal, [role="dialog"], [role="alertdialog"], .swal2-popup, .ui-dialog, .alert, .toast')]
          .some((el) => C.tampak(el) && (el.innerText || '').length < 2000 && RE_HABIS.test(el.innerText || ''));
        if (ada) sesiBerakhir('pesan situs');
      }, 300);
    });
    moHabis.observe(document.body, { childList: true, subtree: true });
  }

  /* ---------- logout sengaja: jangan langsung login lagi ---------- */
  document.addEventListener('click', (e) => {
    const a = e.target && e.target.closest && e.target.closest('a,button');
    if (a && RE_LOGOUT.test((a.getAttribute('href') || '') + ' ' + (a.innerText || '').slice(0, 40))) C.kirim({ aksi: 'logoutSengaja', situs });
  }, true);

  /* ---------- mulai ---------- */
  async function jalankan() {
    if (!S.perawatAktif) { clearInterval(tJaga); tutupPesan(); return; }
    const L = halamanLogin();
    if (L) { tanganiLogin(L); return; }
    // bukan halaman login → sesi aktif
    if (!RE_LOGOUT.test(location.pathname)) {
      const r = await C.kirim({ aksi: 'statusSesi', situs, status: 'aktif', url: location.href });
      if (r && r.kembali && r.kembali !== location.href) {
        try {
          const u = new URL(r.kembali);
          if (u.origin === location.origin && !RE_LOGOUT.test(u.pathname)) { C.log('info', 'sesi', 'Login ' + NAMA + ' berhasil; kembali ke halaman terakhir.'); location.replace(u.href); return; }
        } catch (e) {}
      }
    }
    aturJaga();
    pantauModalHabis();
  }
  const awalLogin = !!halamanLogin();
  await jalankan();
  // form login yang dirender belakangan (SPA): periksa beberapa kali
  if (!awalLogin) {
    let coba = 0;
    const tunggu = setInterval(() => {
      const L = halamanLogin();
      if (L) { clearInterval(tunggu); clearInterval(tJaga); if (S.perawatAktif) tanganiLogin(L); }
      else if (++coba > 10) clearInterval(tunggu);
    }, 500);
  }

  C.pantau(['perawatAktif', K('AutoLogin'), K('AutoSubmit'), K('CegahLogout'), 'sesiInterval', K('User'), K('Pass')], async (baru) => {
    S = baru;
    try { kred = await chrome.storage.local.get([K('User'), K('Pass')]); } catch (e) {}
    if (!S.perawatAktif) { clearInterval(tJaga); tutupPesan(); return; }
    const L = halamanLogin();
    if (L) tanganiLogin(L); else aturJaga();
  });
  // sesi pulih dari tab lain → beri tahu di tab ini
  try {
    chrome.storage.onChanged.addListener((ch, area) => {
      if (area !== 'local' || !ch.sesiStatus || !berakhir) return;
      const s = (ch.sesiStatus.newValue || {})[situs];
      if (s && s.status === 'aktif') { berakhir = false; tampilPesan('ok', 'Sesi ' + NAMA + ' aktif lagi', 'Silakan lanjutkan dan simpan.'); aturJaga(); setTimeout(tutupPesan, 8000); }
    });
  } catch (e) {}
})();
