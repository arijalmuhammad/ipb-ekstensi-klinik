// Uji penyusunan SBAR dari Detail Rekam Medis (sbar/detail.js). Jalankan: node rilis/uji-sbar-detail.js
const assert = require('assert');
const sbarDetail = require('../sbar/detail.js');
const d = sbarDetail({ dokter: 'dr. Contoh -', baris: [
  ['Riwayat Alergi Obat', '-'], ['Riwayat Penyakit', 'Asma'], ['Riwayat Pengobatan', '-'], ['Riwayat Psikososial', '-'], ['', '-'],
  ['Data Subyektif', 'Batuk'], ['', 'sejak 3 hari, demam'], ['Data Obyektif', 'KU baik, TD 120/80'],
  ['Tinggi Badan', '160', 'cm'], ['Sistole', '120', 'mmHg'], ['Diastole', '80', 'mmHg'], ['Respirasi', '20', 'kali / menit'],
  ['Nadi', '88', 'kali / menit'], ['Suhu', '36.8', 'ºC'], ['Saturasi O2', '98', '%'],
  ['Rencana Keperawatan', 'Observasi'], ['Tindakan Keperawatan', 'Ukur TTV'],
  ['Anamnesa Dokter', 'Batuk berdahak'], ['EKG', 'Tidak dilakukan pemeriksaan'], ['Radiologi', '-'],
  ['Diagnosa', 'J029'], ['J029 / Acute pharyngitis, unspecified'], ['-'],
  ['Tata Laksana', 'Nebulisasi di Ruang Tindakan'], ['Pengobatan', 'Terlampir'], ['Tindak Lanjut Pengobatan', 'Pulang']] });
assert.strictEqual(d.keluhan, 'Batuk\nsejak 3 hari, demam\nAnamnesa dokter: Batuk berdahak');
assert.strictEqual(d.dx, 'J029 / Acute pharyngitis, unspecified');
assert.strictEqual(d.rpd, 'Asma');
assert.strictEqual(d.alergi, '-');
assert.strictEqual(d.penunjang, '-');   // "Tidak dilakukan pemeriksaan" bukan hasil penunjang
assert.strictEqual(d.terapi, 'Terlampir');
assert.deepStrictEqual([d.td, d.nadi, d.suhu, d.rr, d.spo2], ['120/80', '88', '36.8', '20', '98']);   // dari baris TTV, bukan dari teks Data Obyektif
assert.strictEqual(d.instruksi, 'Nebulisasi di Ruang Tindakan');
assert.strictEqual(d.pemberi_nama, 'dr. Contoh');
const p = sbarDetail({ baris: [['Data Subyektif', 'Pusing'], ['Diagnosa', '-'], ['Rencana Keperawatan', 'Observasi'], ['Tindakan Keperawatan', 'Ukur TTV'], ['EKG', 'Sinus ritme']] });
assert.strictEqual(p.instruksi, 'Observasi\nUkur TTV');   // dokter belum mengisi: pakai rencana + tindakan keperawatan
assert.strictEqual(p.dx, '');
assert.strictEqual(p.penunjang, 'EKG: Sinus ritme');
assert.strictEqual(sbarDetail({ baris: [] }).alergi, '');   // halaman tanpa data: tidak mengarang "-"
console.log('uji-sbar-detail: lulus');
