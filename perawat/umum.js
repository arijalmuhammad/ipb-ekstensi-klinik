/* CCare Perawat — bantuan bersama untuk content script (dunia terisolasi).
 * Aman dimuat lebih dari sekali pada halaman yang sama. */
(function () {
  if (window.CCP) return;
  const BAWAAN = {
    perawatAktif: true, fiturPengkajian: true, fiturDaftarPoli: true,
    ccareAutoLogin: true, ccareAutoSubmit: true, ccareCegahLogout: true,
    pcareAutoLogin: true, pcareAutoSubmit: false, pcareCegahLogout: true, sesiInterval: 4,
    peringatanAktif: true, peringatanPola: 'PERBARUI data SIP\nSIP tenaga medis\nmasa berlaku SIP',
    ttvPenanda: true, cekKelengkapan: true, sdkiFavorit: true, rekapUrl: 'https://script.google.com/macros/s/AKfycby6JF1mEJNcMM68wqthEwAzDeqnz0zS03dQYOy0Q3WNTponVj_pz2tO1B71w0iaHJ4o/exec', rekapKunci: '',
    ttvAmbang: { suhuTinggi: 38, suhuRendah: 36, nadiTinggi: 100, nadiRendah: 60, rrTinggi: 24, rrRendah: 12, spo2Rendah: 95, sisTinggi: 140, diaTinggi: 90, sisRendah: 90, diaRendah: 60 },
  };
  /** pesan galat/validasi yang TIDAK boleh disembunyikan */
  const LINDUNG = /gagal|error|galat|tidak valid|invalid|duplikat|sudah terdaftar|tidak berhasil|wajib diisi|harus diisi|ditolak/i;

  async function setelan(kunci) {
    const k = kunci || Object.keys(BAWAAN);
    let s = {};
    try { s = await chrome.storage.local.get(k); } catch (e) { /* konteks ekstensi hilang (ekstensi dimuat ulang) */ }
    const o = {};
    k.forEach((x) => { o[x] = s[x] === undefined ? BAWAAN[x] : s[x]; });
    return o;
  }
  /** pantau perubahan kunci tertentu; fn(setelanBaru) */
  function pantau(kunci, fn) {
    try {
      chrome.storage.onChanged.addListener((ch, area) => {
        if (area !== 'local') return;
        if (kunci.some((k) => k in ch)) setelan().then(fn);
      });
    } catch (e) {}
  }
  function log(level, sumber, teks) {
    try { chrome.runtime.sendMessage({ aksi: 'log', level, sumber, teks: String(teks).slice(0, 300) }, () => void chrome.runtime.lastError); } catch (e) {}
  }
  function kirim(msg) {
    return new Promise((res) => { try { chrome.runtime.sendMessage(msg, (r) => { void chrome.runtime.lastError; res(r); }); } catch (e) { res(null); } });
  }
  /** ubah daftar pola (satu per baris) jadi sumber regex yang aman */
  function polaRegex(teks) {
    return String(teks || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean).slice(0, 50).map((l) => {
      if (l.length > 200) l = l.slice(0, 200);
      try { new RegExp(l, 'i'); if (/\([^)]*[+*]\)[+*{]/.test(l)) throw 0; return l; }   // tolak pola rawan (quantifier bersarang)
      catch (e) { return l.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
    });
  }
  const tampak = (el) => !!el && el.isConnected && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
  const tglHariIni = () => new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10);

  window.CCP = { BAWAAN, LINDUNG, setelan, pantau, log, kirim, polaRegex, tampak, tglHariIni };
})();
