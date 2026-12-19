// Uji logika maskot tanpa peramban (ui/maskot.js, notif/bersama.js). Jalankan: node rilis/uji-maskot-logika.js
const assert = require('assert');
const simpanan = {};
globalThis.chrome = { storage: { local: { get: async (k) => (typeof k === 'string' ? { [k]: simpanan[k] } : Object.assign({}, simpanan)), set: async (o) => { Object.assign(simpanan, o); } } } };
require('../ui/maskot.js');
require('../notif/bersama.js');
const N = globalThis.NOTIF_POLI, M = globalThis.CCP_MASKOT, T = globalThis.CCP_TOKOH;
let lulus = 0;
const uji = (nama, fn) => Promise.resolve().then(fn).then(() => { lulus++; }, (e) => { console.error('GAGAL', nama, '\n  ', e.message); process.exitCode = 1; });

(async () => {
  await uji('daftar emosi/baju/objek sama di ui/maskot.js dan notif/bersama.js', () => {
    assert.deepStrictEqual(N.EMOSI, M.EMOSI); assert.deepStrictEqual(N.BAJU, M.BAJU); assert.deepStrictEqual(N.OBJEK, M.OBJEK);
    assert.strictEqual(N.EMOSI.length, 11); assert.strictEqual(N.BAJU.length, 6); assert.strictEqual(N.OBJEK.length, 8);
  });
  await uji('tokohUntuk di ui/dok.js dan notif/bersama.js sama', () => {
    const fs = require('fs'), ambil = (f) => { const t = fs.readFileSync(__dirname + '/../' + f, 'utf8'); return [/const TOKOH_RUANG = (\{[^}]+\});/.exec(t)[1], /TOKOH_RUANG\[ruang\] \|\| (\(\{[^}]+\}\))\[peran\] \|\| '(\w+)'/.exec(t).slice(1).join()]; };
    assert.deepStrictEqual(ambil('ui/dok.js'), ambil('notif/bersama.js'));
  });
  await uji('ruang kosong di sekitar maskot tidak menahan klik halaman (v3.27.3)', () => {
    const t = require('fs').readFileSync(__dirname + '/../ui/dok.js', 'utf8');
    assert.ok(/host\.style\.cssText = '[^']*pointer-events:none;'/.test(t)); assert.ok(t.includes('.gel,.wadah,.cakap{pointer-events:auto}'));
  });
  await uji('7 tokoh punya 5 kelas wajib + lengan kanan', () => {
    assert.strictEqual(Object.keys(T).length, 7);
    for (const k in T) for (const c of ['class="tokoh"', 'mt-buka', 'mt-tutup', 'mu-senyum', 'mu-buka', 'tgn-ka']) assert.ok(T[k].svg.includes(c), k + ' tanpa ' + c);
  });
  await uji('rakit: 7 tokoh x 6 baju memuat 10 lapisan emosi; baju tak dikenal = bawaan', () => {
    for (const k in T) for (const b of M.BAJU) {
      const s = M.rakit(k, b);
      assert.ok(s.includes(`data-baju="${b}"`), k + b);
      for (const e of M.EMOSI.slice(1)) assert.ok(s.includes(`class="e e-${e}"`), k + b + e);
      assert.strictEqual((s.match(/<svg/g) || []).length, 1); assert.strictEqual((s.match(/<g[ >]/g) || []).length, (s.match(/<\/g>/g) || []).length, 'g tidak seimbang ' + k + b);
      if (b !== 'default') assert.ok(s.includes('bj-badan'), k + b + ' tanpa lapisan badan');
    }
    assert.ok(M.rakit('perawat', 'xx').includes('data-baju="default"')); assert.strictEqual(M.rakit('tidak-ada', 'batik'), '');
    for (const o of M.OBJEK) assert.ok(M.OBJEK_SVG[o].startsWith('<svg'), o);
    for (const e of M.EMOSI) assert.ok(M.TTL[e] >= 0, 'TTL ' + e);
  });
  await uji('SUARA_EMOSI 7 x 11 terisi', () => {
    for (const k in T) for (const e of N.EMOSI) assert.ok(String(N.SUARA_EMOSI[k][e] || '').length >= 3, k + ' ' + e);
  });
  await uji('getSuara: objek lama 3.23.0 tetap terbaca, baju/ai bawaan', async () => {
    simpanan.suaraMaskot = { manusia: true, mode: 'panggilan', gaya: 'kartun', hewan: { bidan: { nada: 1.9 } }, panggil: { nada: 1.1 } };
    const sm = await N.getSuara();
    assert.strictEqual(sm.mode, 'panggilan'); assert.strictEqual(sm.hewan.bidan.nada, 1.9); assert.strictEqual(sm.hewan.bidan.sapa, 'Mbeee!');
    assert.strictEqual(sm.panggil.cepat, 0.9); assert.strictEqual(sm.baju, 'default'); assert.deepStrictEqual(sm.ai, N.AI_BAWAAN);
    simpanan.suaraMaskot = { ai: { model: 'gemini-3.8-flash' } }; assert.strictEqual((await N.getSuara()).ai.model, 'gemini-4-hydrogen'); delete simpanan.suaraMaskot;
    simpanan.suaraMaskot = { baju: 'jas-hujan', ai: { aktif: false } };
    const s2 = await N.getSuara(); assert.strictEqual(s2.baju, 'default'); assert.strictEqual(s2.ai.aktif, false); assert.strictEqual(s2.ai.provider, 'otomatis');
    delete simpanan.suaraMaskot;
  });
  await uji('3.37.0: simpanan lama sekali pindah ke suara manusia; sesudah itu pilihan hewan dihormati', async () => {
    simpanan.suaraMaskot = { mode: 'hewan', gaya: 'kartun', panggil: { nada: 1.4, cepat: 1.3 } };
    const a = await N.getSuara(); assert.strictEqual(a.mode, 'panggilan'); assert.deepStrictEqual(a.panggil, { nada: 1, cepat: 0.9 }); assert.strictEqual(a.manusia, true);
    simpanan.suaraMaskot = Object.assign(a, { mode: 'hewan' }); assert.strictEqual((await N.getSuara()).mode, 'hewan');
    delete simpanan.suaraMaskot;
  });
  await uji('prosodi: 7 x 11 x 3 gaya dalam batas chrome.tts; tanpa emosi = 3.23.0', async () => {
    const sm = Object.assign(await N.getSuara(), { mode: 'hewan' });
    for (const gaya of Object.keys(N.GAYA)) for (const k in T) for (const e of N.EMOSI) {
      const p = N.prosodi(Object.assign({}, sm, { gaya }), k, e);
      assert.ok(p.pitch >= 0.5 && p.pitch <= 2 && p.rate >= 0.5 && p.rate <= 2 && p.volume >= 0 && p.volume <= 1, [gaya, k, e, JSON.stringify(p)].join(' '));
    }
    const p = N.prosodi(Object.assign({}, sm, { gaya: 'kartun' }), 'bidan');
    assert.strictEqual(p.pitch, 1.55); assert.strictEqual(p.rate, 1.05);
    const q = N.prosodi(Object.assign({}, sm, { mode: 'panggilan', gaya: 'super', panggil: { nada: 1.1, cepat: 1 } }), 'bidan');
    assert.strictEqual(q.pitch, 1.1); assert.strictEqual(q.rate, 1);
    assert.strictEqual(N.prosodi(Object.assign({}, sm, { volume: 5, hewan: { perawat: { nada: 9, cepat: -3 } } }), 'perawat', 'terkejut').pitch, 2);
    assert.strictEqual(N.seruan(sm, 'bidan'), 'Mbeee!'); assert.strictEqual(N.seruan(sm, 'bidan', 'tertawa'), 'Mbehehe!');
    assert.strictEqual(N.seruan(Object.assign({}, sm, { mode: 'panggilan' }), 'bidan', 'tertawa'), ''); assert.strictEqual(N.seruan(Object.assign({}, sm, { sapa: false }), 'bidan'), '');
  });
  await uji('pecahKlausa', () => {
    assert.deepStrictEqual(N.pecahKlausa('Aku dengar. Hari berat boleh diakui, pelan-pelan saja ya.'), ['Aku dengar. Hari berat boleh diakui,', 'pelan-pelan saja ya.']);
    assert.ok(N.pecahKlausa('a, b, c, d, e, f, g, h, i, j, k, l, m, n, o, p, q').length <= 6); assert.deepStrictEqual(N.pecahKlausa(''), []);
  });
  await uji('sanitasiPII: nama, NIK, RM, tanggal, telepon, email tidak lolos', () => {
    N.catatNama('Siti Aminah Lestari');
    const kotor = 'Tadi Ibu Siti Aminah Lestari (RM 00123456, NIK 3201234567890123, lahir 12/03/1999 atau 3 Maret 1999) telp 0812-3456-7890, email siti@apps.ipb.ac.id. Pasien Budi Santoso juga, An. Rafi, no. rm: A-778899. aminah capek, saya juga.';
    const r = N.sanitasiPII(kotor, N.namaDikenal());
    for (const bocor of ['Siti', 'Aminah', 'aminah', 'Lestari', 'Budi', 'Santoso', 'Rafi', '00123456', '3201234567890123', '12/03/1999', 'Maret', '0812', '7890', 'siti@', '778899']) assert.ok(!r.teks.includes(bocor), 'bocor: ' + bocor + ' → ' + r.teks);
    assert.ok(r.jumlah >= 8); assert.ok(r.teks.includes('capek, saya juga'));
    const bersih = N.sanitasiPII('Aku capek banget hari ini, tolong semangati aku ya. Sudah 3 jam dan 25 pasien.', []);
    assert.strictEqual(bersih.jumlah, 0); assert.strictEqual(bersih.teks, 'Aku capek banget hari ini, tolong semangati aku ya. Sudah 3 jam dan 25 pasien.');
  });
  await uji('uraiAI: JSON, pagar kode, teks biasa, nilai liar', () => {
    assert.deepStrictEqual(N.uraiAI('```json\n{"jawaban":"Halo!","emosi":"SENANG","aksi":"lempar:bintang","baju":"batik"}\n```'), { jawaban: 'Halo!', emosi: 'senang', aksi: { jenis: 'lempar', objek: 'bintang' }, baju: 'batik' });
    assert.deepStrictEqual(N.uraiAI('Tentu! {"jawaban":"Oke","emosi":"murka","aksi":"terbang","baju":"jas"} semoga membantu'), { jawaban: 'Oke', emosi: 'netral', aksi: null, baju: null });
    assert.deepStrictEqual(N.uraiAI({ jawaban: 'Hup', aksi: { jenis: 'lempar', objek: 'granat' } }).aksi, { jenis: 'lempar', objek: 'hati' });
    assert.deepStrictEqual(N.uraiAI('{"jawaban":"x","aksi":"lempar_apel"}').aksi, { jenis: 'lempar', objek: 'apel' });
    assert.deepStrictEqual(N.uraiAI('{"jawaban":"x","aksi":"usap mata"}').aksi, { jenis: 'usap_mata' });
    assert.strictEqual(N.uraiAI('Semangat ya, Kak!').jawaban, 'Semangat ya, Kak!');
    assert.strictEqual(N.uraiAI('{"jawaban": "terpotong'), null); assert.strictEqual(N.uraiAI(''), null); assert.strictEqual(N.uraiAI(null), null); assert.strictEqual(N.uraiAI('{"emosi":"senang"}'), null);
    assert.strictEqual(N.uraiAI({ jawaban: 'a'.repeat(999) }).jawaban.length, 280);
  });
  await uji('otakLokal: selalu menjawab, hasil lolos uraiAI, tetap untuk masukan sama', () => {
    const c = { tokoh: 'perawat', peran: 'perawat', bajuKini: 'default' };
    const kasus = { 'ganti baju batik dong': ['bangga', 'putar', 'batik'], 'pakai seragam lagi': ['bangga', 'putar', 'default'], 'lempar bintang': ['senang', 'lempar', null], 'aku capek banget': ['sedih', undefined, null],
      'peluk jauh': ['senang', 'lempar', null], 'semangati aku': ['bangga', 'lempar', null], 'halo': ['sapa', undefined, null], 'dosis paracetamol berapa': ['bingung', undefined, null], 'xyzzy': ['bingung', undefined, null], '': ['bingung', undefined, null],
      'pengen nangis': ['menangis', 'usap_mata', null], 'ngantuk nih': ['mengantuk', 'lempar', null], 'ayo lompat': ['senang', 'lompat', null] };
    for (const [t, [emosi, aksi, baju]] of Object.entries(kasus)) {
      const a = N.otakLokal(t, c), b = N.otakLokal(t, c);
      assert.deepStrictEqual(a, b); assert.strictEqual(a.emosi, emosi, t); assert.strictEqual(a.aksi ? a.aksi.jenis : undefined, aksi, t); assert.strictEqual(a.baju, baju, t);
      assert.deepStrictEqual(N.uraiAI(a), a, t);
    }
    assert.strictEqual(N.otakLokal('lempar konfeti', c).aksi.objek, 'konfeti'); assert.ok(N.otakLokal('semangati aku', { peran: 'dokter' }).jawaban.includes('Dok'));
  });
  await uji('memori tumbuh: Baris 2 / kunci memori, data pasien tidak tersimpan, batas 8 (v3.32.0)', () => {
    const dua = N.uraiAIPlusMemori('{"jawaban":"Capek ya, Kak.","emosi":"sedih","aksi":"","baju":""}\n[OTAK_MEMORI] {"sapaan_akrab":"Kak Rina","preferensi":["suka kopi"]}');
    assert.strictEqual(dua.hasil.jawaban, 'Capek ya, Kak.'); assert.deepStrictEqual(dua.memori.preferensi, ['suka kopi']);
    const satu = N.uraiAIPlusMemori('{"jawaban":"Hai","emosi":"senang","aksi":"","baju":"","memori":{"candaan":["termometer"]}}');
    assert.strictEqual(satu.hasil.emosi, 'senang'); assert.deepStrictEqual(satu.memori.candaan, ['termometer']);
    assert.strictEqual(N.uraiAIPlusMemori('{"jawaban":"Hai"}').memori, null);
    const lama = { preferensi: ['suka kopi'], kebiasaan: Array.from({ length: 8 }, (_, i) => 'pola ' + i), obrolan: 3 };
    const g = N.gabungMemori(lama, { sapaan_akrab: 'Kak Rina', mood_sebelumnya: 'liar', preferensi: ['Suka Kopi', 'suka bintang', 'pasien Ibu Siti Aminah suka telat'],
      candaan: ['RM 00123456 lucu', 'kopi sachet'], kebiasaan: ['sering jaga malam'], jejak_emosi: ['lelah', 'lelah', 'senang', 'sedih', 'bingung', 'netral'] }, ['Siti Aminah']);
    const isi = JSON.stringify(g.memori);
    for (const bocor of ['Siti', 'Aminah', '00123456']) assert.ok(!isi.includes(bocor), 'bocor: ' + bocor);
    assert.strictEqual(g.memori.sapaan_akrab, 'Kak Rina'); assert.strictEqual(g.memori.mood_sebelumnya, 'netral'); assert.strictEqual(g.memori.obrolan, 3);
    assert.deepStrictEqual(g.memori.preferensi, ['Suka Kopi', 'suka bintang']); assert.strictEqual(g.memori.kebiasaan.length, 8); assert.strictEqual(g.memori.kebiasaan[7], 'sering jaga malam');
    assert.strictEqual(g.memori.jejak_emosi.length, 5); assert.deepStrictEqual(g.baru, ['panggil Kak Rina', 'suka bintang', 'kopi sachet', 'sering jaga malam']);
    assert.strictEqual(N.butirMemori(g.memori), 1 + 2 + 1 + 8 + 5);
    assert.deepStrictEqual(N.belajarLokal('panggil aku Rina'), { sapaan_akrab: 'Rina' }); assert.deepStrictEqual(N.belajarLokal('aku suka kopi susu'), { preferensi: ['suka kopi susu'] });
    assert.strictEqual(N.belajarLokal('halo'), null);
  });
  await uji('memori bersama: barisMemori bolak-balik, ajaran lama diabaikan (v3.33.0)', () => {
    const m = { sapaan_akrab: 'Kak Rina', mood_sebelumnya: 'senang', preferensi: ['Suka Kopi'], candaan: [], kebiasaan: ['jaga malam'], jejak_emosi: ['sedih', 'senang'], obrolan: 4 };
    const d = N.barisMemori(m);
    assert.strictEqual(d['m:preferensi:suka kopi'], 'Suka Kopi'); assert.ok(Object.keys(d).every((k) => k.length <= 100));
    assert.deepStrictEqual(N.memoriDariBaris(Object.assign({ 'halo': 'hai' }, d)), m);
  });
  await uji('nama pasien disaring ke AI luar lalu dikembalikan di komputer ini (v3.32.0)', () => {
    const r = N.sanitasiPII('Bu Dewi Lestari nanya terus, capek', []);
    assert.ok(!r.teks.includes('Dewi')); assert.deepStrictEqual(r.nama, ['Dewi Lestari']);
    assert.strictEqual(N.kembalikanNama('Sabar ya, [nama] mungkin cemas.', r.nama), 'Sabar ya, Dewi Lestari mungkin cemas.');
    assert.strictEqual(N.kembalikanNama('Tanpa nama.', []), 'Tanpa nama.');
  });
  await uji('promptSistem tidak memuat data pasien dan menyebut semua nilai yang sah', () => {
    N.catatNama('Rahmawati Putri');
    const p = N.promptSistem({ tokoh: 'bidan', peran: 'bidan', ruang: 'kia', bajuKini: 'batik' }, { sapaan_akrab: 'Kak Ani', preferensi: ['suka teh'] });
    assert.ok(!/Rahmawati|Siti/.test(p)); assert.ok(p.includes('suka teh') && p.includes(N.WATAK.bidan)); for (const x of N.EMOSI.concat(N.OBJEK, N.BAJU)) assert.ok(p.includes(x), x);
  });
  console.log(process.exitCode ? 'ADA YANG GAGAL' : `${lulus} kelompok uji lulus`);
})();
