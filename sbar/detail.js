/* SBAR · susun isian S-B-A-R dari halaman Detail Rekam Medis (/RekapRekamMedis/Detail/{id}). Dipakai sbar/panel.js dan uji rilis/uji-sbar-detail.js.
 * Sumber tiap isian dicocokkan dengan nama baris yang persis (bukan tebakan label), supaya data tidak tertukar.
 * Masukan: { baris: [[label, nilai, …]], dokter }. Label kosong = lanjutan baris di atasnya; baris satu sel di bawah "Diagnosa" = kode ICD + nama. */
function sbarDetail(p) {
  const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
  const isi = (v) => { v = String(v || '').trim(); return /^-*$/.test(v) ? '' : v; };
  const peta = {}; const icd = []; let akhir = '';
  (p.baris || []).forEach((b) => {
    if (b.length === 1) { if (akhir === 'diagnosa' && isi(b[0])) icd.push(isi(b[0])); return; }
    const l = norm(b[0]);
    if (!l) { if (akhir) peta[akhir] = [peta[akhir], isi(b[1])].filter(Boolean).join('\n'); return; }
    akhir = l; peta[l] = isi(b[1]);
  });
  const g = (l) => peta[l] || '';
  const angka = (l) => (g(l).replace(',', '.').match(/\d+(\.\d+)?/) || [''])[0];
  const berlabel = (daftar) => daftar.filter(([, l]) => g(l) && !/^tidak dilakukan/i.test(g(l))).map(([t, l]) => t + ': ' + g(l)).join('\n');
  const d = {};
  d.keluhan = [g('data subyektif'), g('anamnesa dokter') && 'Anamnesa dokter: ' + g('anamnesa dokter')].filter(Boolean).join('\n');
  d.dx = icd.join('\n') || g('diagnosa');
  d.rpd = [g('riwayat penyakit'), g('riwayat pengobatan') && 'Riwayat pengobatan: ' + g('riwayat pengobatan')].filter(Boolean).join('\n');
  d.alergi = g('riwayat alergi obat');
  d.terapi = g('pengobatan');
  d.penunjang = berlabel([['EKG', 'ekg'], ['Radiologi', 'radiologi'], ['Laboratorium', 'laboratorium']]);
  d.td = angka('sistole') && angka('diastole') ? angka('sistole') + '/' + angka('diastole') : '';
  d.nadi = angka('nadi'); d.suhu = angka('suhu'); d.rr = angka('respirasi'); d.spo2 = angka('saturasi o2');
  d.instruksi = g('tata laksana') || [g('rencana keperawatan'), g('tindakan keperawatan')].filter(Boolean).join('\n');
  d.pemberi_nama = String(p.dokter || '').replace(/[\s-]+$/, '');
  // riwayat yang tertulis "-" di rekam medis tetap "-" (sudah dibaca, memang tidak ada), bukan kosong
  if (Object.keys(peta).length) ['rpd', 'alergi', 'penunjang', 'terapi'].forEach((k) => { if (!d[k]) d[k] = '-'; });
  return d;
}
if (typeof module !== 'undefined') module.exports = sbarDetail;
