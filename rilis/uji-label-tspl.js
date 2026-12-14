// Uji label lab TSPL (lab/label-tspl.js). Jalankan: node rilis/uji-label-tspl.js
const assert = require('assert');
const { tglId, jkSingkat, keTspl } = require('../lab/label-tspl.js');
assert.strictEqual(tglId('1958-12-28T00:00:00'), '28/12/1958');
assert.strictEqual(tglId('2026-12-14'), '14/12/2026');
assert.strictEqual(tglId(null), '');
assert.strictEqual(jkSingkat('Laki-laki'), 'L');
assert.strictEqual(jkSingkat('Perempuan'), 'P');
const rgba = new Uint8Array(400 * 200 * 4).fill(255);
rgba.fill(0, 0, 4);   // titik (0,0) hitam
const t = keTspl(rgba, 1), s = Buffer.from(t).toString('latin1');
const awal = s.indexOf('BITMAP 0,0,50,200,0,') + 'BITMAP 0,0,50,200,0,'.length;
assert.strictEqual(t[awal], 0x7f);   // bit 0 = hitam: titik kiri atas mati-bit
assert.strictEqual(t[awal + 1], 0xff);
assert.strictEqual(t.length - awal - '\r\nPRINT 1,1\r\n'.length, 50 * 200);
assert.ok(s.endsWith('PRINT 1,1\r\n'));
console.log('uji-label-tspl: lulus');
