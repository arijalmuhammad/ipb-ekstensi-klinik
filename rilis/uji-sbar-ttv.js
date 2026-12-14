// Uji ambang tanda vital SBAR (sbar/ttv.js). Jalankan: node rilis/uji-sbar-ttv.js
const assert = require('assert');
const ttvAwas = require('../sbar/ttv.js');
const id = (d, a) => ttvAwas(d, a).map((x) => x.id).join(',');
assert.strictEqual(id({ td: '120/80', nadi: '80', suhu: '36,6', rr: '18', spo2: '98' }), '');
assert.strictEqual(id({ td: '150/95', nadi: '110', suhu: '38,2', rr: '26', spo2: '92' }), 'td,nadi,rr,suhu,spo2');
assert.strictEqual(id({ suhu: '37,8', rr: '24', nadi: '100' }), '');   // bawaan Perawat: suhu ≥ 38, RR > 24, nadi > 100
assert.strictEqual(ttvAwas({ td: '85/55' })[0].teks, 'TD 85/55 rendah');
assert.strictEqual(ttvAwas({ suhu: '38,2' })[0].teks, 'Suhu 38,2 tinggi');
assert.strictEqual(id({ suhu: '37,6' }, { suhuTinggi: 37.5 }), 'suhu');   // ambang dari Pengaturan Perawat dipakai
assert.strictEqual(id({ umur: '5 tahun 2 bulan', nadi: '120', rr: '30', suhu: '38' }), 'suhu');   // anak: nadi & RR tidak dinilai
assert.strictEqual(id({ td: '', nadi: '', suhu: '', rr: '', spo2: '' }), '');
console.log('uji-sbar-ttv: lulus');
require('./uji-sbar-detail.js');
