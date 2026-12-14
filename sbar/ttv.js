/* SBAR · Assessment: tanda vital di luar ambang. Dipakai panel SBAR (sbar/panel.js) dan uji rilis/uji-sbar-ttv.js.
 * Ambang sama dengan "Penanda TTV di luar ambang" Perawat (Pengaturan → C-CARE, kunci 'ttvAmbang'); bawaannya sama dengan perawat/inti.js.
 * Aturan sama dengan perawat/pengkajian.js: suhu, sistole, diastole tinggi = ≥; nadi, RR tinggi = >; rendah selalu <.
 * Umur < 18 tahun: hanya suhu dan SpO2 yang dinilai (ambang TD, nadi, RR anak berbeda per usia). */
const TTV_AMBANG_BAWAAN = { suhuTinggi: 38, suhuRendah: 36, nadiTinggi: 100, nadiRendah: 60, rrTinggi: 24, rrRendah: 12, spo2Rendah: 95, sisTinggi: 140, diaTinggi: 90, sisRendah: 90, diaRendah: 60 };
function ttvAwas(d, ambang) {
  const A = Object.assign({}, TTV_AMBANG_BAWAAN, ambang || {});
  const angka = (v) => { const m = String(v || '').replace(',', '.').match(/\d+(\.\d+)?/); return m ? +m[0] : NaN; };
  const anak = angka((String(d.umur || '').match(/(\d+)\s*tahun/i) || [])[1]) < 18;
  const hasil = [];
  const tanda = (id, label, teks, tinggi) => hasil.push({ id, teks: label + ' ' + teks + ' ' + (tinggi ? 'tinggi' : 'rendah') });
  if (!anak) {
    const td = String(d.td || '').match(/(\d{2,3})\s*\/\s*(\d{2,3})/);
    if (td) {
      const s = +td[1], di = +td[2], tinggi = s >= A.sisTinggi || di >= A.diaTinggi;
      if (tinggi || s < A.sisRendah || di < A.diaRendah) tanda('td', 'TD', s + '/' + di, tinggi);
    }
    const n = angka(d.nadi); if (n > A.nadiTinggi || n < A.nadiRendah) tanda('nadi', 'Nadi', n, n > A.nadiTinggi);
    const r = angka(d.rr); if (r > A.rrTinggi || r < A.rrRendah) tanda('rr', 'RR', r, r > A.rrTinggi);
  }
  const s = angka(d.suhu); if (s >= A.suhuTinggi || s < A.suhuRendah) tanda('suhu', 'Suhu', String(s).replace('.', ','), s >= A.suhuTinggi);
  const o = angka(d.spo2); if (o < A.spo2Rendah) tanda('spo2', 'SpO2', o + '%', false);
  return hasil;
}
if (typeof module !== 'undefined') module.exports = ttvAwas;
