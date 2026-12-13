/* Alvisya Dokter — cetak surat C-CARE dipakai bersama CPPT (cppt-tambahan.js) dan daftar pasien (daftar-tahap.js).
 * PDF diminta lewat bingkai tersembunyi: di Alvisya Browser langsung ke printer terakhir, di Chrome menjadi unduhan.
 * ganti = true → ?sjcPilih=1 sekali: Alvisya Browser memunculkan pilihan printer lagi. */
window.__sjcSurat = window.__sjcSurat || (() => {
  const S = { ganti: false };
  const URL_SAKIT = id => '/RekapRekamMedis/SuratKeteranganSakit/' + id;
  S.urlLain = (jenis, id) => `/Report/SuratKeterangan${jenis === 'berobat' ? 'Berobat' : 'Sehat'}/${id}`;
  S.bingkai = (url, isian) => {
    let fr = document.getElementById('sjcCetakFr');
    if (!fr) { fr = document.createElement('iframe'); fr.id = fr.name = 'sjcCetakFr'; fr.hidden = true; fr.title = 'cetak'; document.body.appendChild(fr); }
    const q = S.ganti ? (url.includes('?') ? '&' : '?') + 'sjcPilih=1' : ''; S.ganti = false;
    if (!isian) { fr.src = url + q; return; }
    const f = document.createElement('form'); f.method = 'post'; f.action = url + q; f.target = 'sjcCetakFr'; f.hidden = true;
    for (const [k, v] of isian) { const i = document.createElement('input'); i.type = 'hidden'; i.name = k; i.value = v; f.appendChild(i); }
    document.body.appendChild(f); f.submit(); f.remove();
  };
  // Formulir Surat Keterangan Sakit C-CARE: token, isian tersembunyi, dan nilai yang sudah tersimpan
  S.bacaSakit = async id => {
    const d = new DOMParser().parseFromString(await (await fetch(URL_SAKIT(id), { credentials: 'include', cache: 'no-store' })).text(), 'text/html');
    const f = d.querySelector('form'); if (!f) throw new Error('formulir surat sakit tidak ditemukan');
    const v = n => (f.querySelector(`[name=${n}]`) || {}).value || '';
    return { token: v('__RequestVerificationToken'), tersembunyi: [...f.querySelectorAll('input[type=hidden]')].filter(i => i.name && i.name !== '__RequestVerificationToken').map(i => [i.name, i.value]),
      dg: v('Diagnosa').replace(/\s+/g, ' ').trim(), mulai: v('Tmt'), selesai: v('Tst') };
  };
  S.kirimSakit = (id, f) => S.bingkai(URL_SAKIT(id), (f.tersembunyi.length ? f.tersembunyi : [['Id', id]]).concat([['Diagnosa', f.dg], ['Tmt', f.mulai], ['Tst', f.selesai], ['__RequestVerificationToken', f.token]]));
  return S;
})();
