/* Uji suara dan AI maskot di notif/latar.js dengan chrome tiruan: node rilis/uji-maskot-latar.js. Memeriksa suara beremosi, sela, kabar pasien,
 * AI 3 jenjang, dan yang terpenting: teks yang dikirim ke AI luar sudah disaring dan kunci tidak ikut tercatat. */
const assert = require('assert');
const tidur = (ms) => new Promise((r) => setTimeout(r, ms));
const simpanan = {}, terucap = [], terputus = [], pesanOff = [], siaran = [], permintaan = [], catatan = [];
let izin = false, aiLokalJawab = '', jawabAPI = '', statusAPI = 200, pendengar = null, kini = null, barisPoli = [], lamaTts = 25;
const pendengarSimpanSemua = [], pendengarSimpan = (...a) => pendengarSimpanSemua.forEach((fn) => fn(...a));
const KUNCI_UJI = 'kunci-uji-JANGAN-BOCOR-123';
console.warn = (...a) => catatan.push(a.join(' '));
globalThis.chrome = {
  storage: { local: { get: async (k) => (typeof k === 'string' ? { [k]: simpanan[k] } : Array.isArray(k) ? Object.fromEntries(k.map((x) => [x, simpanan[x]])) : Object.assign({}, simpanan)),
    set: async (o) => { Object.assign(simpanan, o); }, remove: async (k) => { delete simpanan[k]; } }, onChanged: { addListener: (fn) => { pendengarSimpanSemua.push(fn); } } },
  offscreen: { hasDocument: async () => true, createDocument: async () => {} },
  runtime: { sendMessage: async (m) => { if (m.target !== 'notif') { siaran.push(m); return; } pesanOff.push(m); return m.op === 'parseRows' ? { rows: barisPoli } : m.op === 'aiLokal' ? { teks: aiLokalJawab } : m.op === 'aiStatus' ? { status: 'available' } : { ok: true }; },
    onMessage: { addListener: (fn) => { pendengar = fn; } }, onInstalled: { addListener: () => {} }, onStartup: { addListener: () => {} } },
  alarms: { get: (n, cb) => cb({}), create: () => {}, onAlarm: { addListener: () => {} } },
  tabs: { query: async () => [{ id: 1 }], sendMessage: async (id, m) => {}, create: () => {} },
  tts: { getVoices: (cb) => cb([{ voiceName: 'Google Bahasa Indonesia', lang: 'id-ID', remote: true }, { voiceName: 'Microsoft Andika', lang: 'id-ID', remote: false }]),
    stop: () => { if (kini) { clearTimeout(kini.t); const k = kini; kini = null; terputus.push(k.teks); k.opt.onEvent({ type: 'interrupted' }); } },
    speak: (teks, opt) => { chrome.tts.stop(); terucap.push({ teks, pitch: opt.pitch, rate: opt.rate, volume: opt.volume, suara: opt.voiceName });
      const k = kini = { teks, opt, t: setTimeout(() => { if (kini === k) kini = null; opt.onEvent({ type: 'start' }); opt.onEvent({ type: 'word' }); opt.onEvent({ type: 'end' }); }, lamaTts) }; } },
  permissions: { contains: async () => izin }
};
globalThis.fetch = async (url, o) => { if (String(url).startsWith('https://c-care.ipb.ac.id/')) return { ok: true, status: 200, url: String(url), text: async () => '' };   // halaman Poli tiruan
  permintaan.push({ url: String(url), o }); if (statusAPI !== 200) return { ok: false, status: statusAPI, json: async () => ({}) };
  return { ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text: jawabAPI }] } }] }) }; };
require('../notif/bersama.js');
require('../notif/suara-alami.js');
require('../notif/latar.js');
/* agen suara tiruan: 'tidak-ada' (belum dipasang) | 'jalan' */
let agen = 'tidak-ada', sambung = 0; const kirimAgen = [];
const port = () => { const m = [], d = port.putus = [], jenis = agen; sambung++; let putus = false; const ke = (o) => !putus && m.forEach((f) => f(o));
  setTimeout(() => (jenis === 'tidak-ada' ? d.forEach((f) => f()) : ke({ siap: true })), 1);
  return { onMessage: { addListener: (f) => m.push(f) }, onDisconnect: { addListener: (f) => d.push(f) }, disconnect: () => { putus = true; },
    postMessage: (o) => { kirimAgen.push(o); if (jenis === 'jalan' && o.teks) setTimeout(() => { ke({ id: o.id, ev: 'start' }); ke({ id: o.id, ev: 'end' }); }, lamaTts); } }; };
chrome.runtime.connectNative = port;
const kirim = (m) => new Promise((res) => pendengar(m, {}, res));
const bersih = () => { terucap.length = terputus.length = pesanOff.length = siaran.length = permintaan.length = catatan.length = 0; };
let lulus = 0;
const uji = async (nama, fn) => { bersih(); try { await fn(); lulus++; } catch (e) { console.error('GAGAL', nama, '\n  ', e.message); process.exitCode = 1; } await tidur(120); };

(async () => {
  await uji('testVoice mode hewan: suara paling alami (Google) dipilih, sapaan + prosodi gaya kartun sama dengan 3.23.0', async () => {
    simpanan.suaraMaskot = { manusia: true, gaya: 'kartun' };
    await kirim({ notif: 'testVoice', tokoh: 'bidan' });
    assert.strictEqual(terucap.length, 1); assert.ok(terucap[0].teks.startsWith('Mbeee! '), terucap[0].teks);
    assert.strictEqual(terucap[0].pitch, 1.55); assert.strictEqual(terucap[0].rate, 1.05); assert.strictEqual(terucap[0].suara, 'Google Bahasa Indonesia');
    assert.deepStrictEqual(pesanOff.filter((m) => m.op === 'efek').map((m) => [m.tokoh, m.emosi]), [['bidan', 'sapa']]);
    assert.ok(siaran.some((m) => m.maskot === 'mulut' && m.fase === 'mulai') && siaran[siaran.length - 1].fase === 'selesai');
    delete simpanan.suaraMaskot;
  });
  await uji('3.37.0 suara manusia: tanpa seruan, nada asli, laju 0,9, kalimat irama panduan, gelar tidak dibaca', async () => {
    await kirim({ notif: 'testVoice', tokoh: 'bidan' });
    assert.ok(/^[^!]*Ibu Siti Aminah, mahasiswa[,.] [^!]*Poli Umum\.?$/.test(terucap[0].teks), terucap[0].teks);
    assert.strictEqual(terucap[0].pitch, 1); assert.strictEqual(terucap[0].rate, 0.9); assert.strictEqual(pesanOff.filter((m) => m.op === 'efek').length, 0);
    assert.strictEqual(NOTIF_POLI.sebutan({ nama: 'dr. AGUS SALIM, Sp.PD', jk: 'Laki-laki' }), 'Bapak Agus Salim');
  });
  await uji('3.40.0 suara Gadis: agen terpasang dipakai, Ardi bisa dipilih, agen macet = suara Google lalu agen diganti', async () => {
    agen = 'jalan'; kirimAgen.length = 0;
    assert.strictEqual((await kirim({ notif: 'suaraAlami' })).status, 'terpasang');
    await kirim({ notif: 'testVoice', tokoh: 'bidan' });
    assert.strictEqual(terucap.length, 0); assert.strictEqual(kirimAgen[0].suara, 'Gadis'); assert.strictEqual(kirimAgen[0].rate, 0.9); assert.ok(/Siti Aminah/.test(kirimAgen[0].teks));
    simpanan.suaraMaskot = { manusia: true, mode: 'panggilan', voiceName: 'Ardi' }; await kirim({ notif: 'testVoice', tokoh: '' }); assert.strictEqual(kirimAgen[1].suara, 'Ardi');
    simpanan.suaraMaskot.voiceName = 'Microsoft Andika'; await kirim({ notif: 'testVoice', tokoh: '' });
    assert.strictEqual(kirimAgen.length, 2); assert.strictEqual(terucap[0].suara, 'Microsoft Andika'); delete simpanan.suaraMaskot;
    const asli = setTimeout; globalThis.setTimeout = (f, ms, ...a) => asli(f, ms === 5000 ? 50 : ms, ...a);
    agen = 'jalan'; const lama = lamaTts; lamaTts = 400; const n = sambung; await kirim({ notif: 'testVoice', tokoh: '' }); lamaTts = lama; globalThis.setTimeout = asli;
    assert.strictEqual(terucap[1].suara, 'Google Bahasa Indonesia'); assert.strictEqual(sambung, n + 1);
    await kirim({ notif: 'testVoice', tokoh: '' }); assert.strictEqual(terucap.length, 2);
    const p = kirim({ notif: 'testVoice', tokoh: '' }); await tidur(5); await kirim({ notif: 'henti' }); await p; assert.ok(kirimAgen.some((o) => o.batal)); assert.strictEqual(terucap.length, 2);   // dihentikan: tidak diulang suara cadangan
    const ada = chrome.tts.getVoices; chrome.tts.getVoices = (cb) => cb([{ voiceName: 'Microsoft Ardi Online (Natural) - Indonesian (Indonesia)', lang: 'id-ID' }, { voiceName: 'Microsoft Gadis Online (Natural) - Indonesian (Indonesia)', lang: 'id-ID' }]);
    await kirim({ notif: 'testVoice', tokoh: '' }); assert.ok(/Gadis/.test(terucap[2].suara)); assert.strictEqual((await kirim({ notif: 'suaraAlami' })).status, 'bawaan'); chrome.tts.getVoices = ada;   // Edge: langsung, tanpa agen
    agen = 'tidak-ada'; port.putus.forEach((f) => f());
  });
  await uji('emosi menangis: seruan sendiri, kalimat dipotong, isak di sela, nada dan kecepatan turun', async () => {
    simpanan.suaraMaskot = { manusia: true };
    await kirim({ notif: 'ucap', teks: 'Aku tidak kuat, rasanya ingin pulang saja. Maaf ya.', tokoh: 'perawat', emosi: 'menangis', sela: true });
    await tidur(1200);
    assert.strictEqual(terucap[0].teks, 'Huuu, miaw.'); assert.ok(terucap.length >= 3, 'potongan: ' + terucap.length);
    assert.ok(terucap[0].pitch < 1.5 && terucap[0].rate < 1.08);
    assert.ok(pesanOff.some((m) => m.op === 'efek' && m.ringkas && m.emosi === 'menangis'));
    delete simpanan.suaraMaskot;
  });
  await uji('mode Suara panggilan: tanpa seruan dan tanpa efek hewan walau ada emosi', async () => {
    simpanan.suaraMaskot = { mode: 'panggilan', panggil: { nada: 1.1, cepat: 1 } };
    await kirim({ notif: 'ucap', teks: 'Halo.', tokoh: 'perawat', emosi: 'senang', sela: true }); await tidur(150);
    assert.strictEqual(terucap[0].teks, 'Halo.'); assert.strictEqual(pesanOff.filter((m) => m.op === 'efek').length, 0);
    delete simpanan.suaraMaskot;
  });
  await uji('10 klik beruntun (sela): kalimat terakhir yang dibacakan, tidak menumpuk', async () => {
    for (let i = 1; i <= 10; i++) kirim({ notif: 'ucap', teks: 'Kalimat ' + i, tokoh: 'gizi', sela: true });
    await tidur(600);
    assert.ok(terucap.length <= 2, 'terucap ' + terucap.length); assert.ok(terucap[terucap.length - 1].teks.endsWith('Kalimat 10'), terucap[terucap.length - 1].teks);
  });
  await uji('kabar pasien tidak dipotong oleh klik; klik menyusul sesudahnya', async () => {
    globalThis.ccpSebut(NOTIF_POLI.kalimat({ nama: 'BUDI SANTOSO', jk: 'Laki-laki', jp: 'Pegawai' }, 'Poli Umum', await NOTIF_POLI.getSuara()), 'perawat', true);   // jalur Farmasi/ATLM
    await tidur(10);
    kirim({ notif: 'ucap', teks: 'Semangat, Kak!', tokoh: 'perawat', sela: true });
    await tidur(500);
    assert.strictEqual(terputus.length, 0, 'terputus: ' + terputus.join('|')); assert.ok(/Budi Santoso/.test(terucap[0].teks)); assert.ok(terucap[1].teks.endsWith('Semangat, Kak!'));
  });
  await uji('henti: ucapan berhenti dan mulut ditutup', async () => {
    kirim({ notif: 'ucap', teks: 'Kalimat panjang sekali.', tokoh: 'atlm', sela: true }); await tidur(8);
    await kirim({ notif: 'henti' }); await tidur(100);
    assert.ok(pesanOff.some((m) => m.op === 'henti')); assert.strictEqual(siaran[siaran.length - 1].fase, 'selesai');
  });
  const tanya = (teks, lain) => kirim(Object.assign({ notif: 'tanyaAI', teks, tokoh: 'perawat', peran: 'perawat', ruang: 'umum', bajuKini: 'default' }, lain));
  await uji('AI jenjang 3: tanpa AI di Chrome dan tanpa kunci, tetap menjawab dan dibacakan', async () => {
    const h = await tanya('ganti baju batik'); await tidur(150);
    assert.strictEqual(h.sumber, 'bawaan'); assert.strictEqual(h.baju, 'batik'); assert.strictEqual(permintaan.length, 0);
    assert.ok(terucap.some((u) => u.teks.includes('batik')));
  });
  await uji('memori tumbuh: belajar sendiri dari AI di Chrome, nama pasien boleh disebut tapi tidak disimpan (v3.32.0)', async () => {
    delete simpanan.maskotMemori; simpanan.notifStatus = { baru: { nama: 'BUDI SANTOSO' } };
    aiLokalJawab = '{"jawaban":"Pak Budi Santoso sabar ya, kopinya habis lagi?","emosi":"senang","aksi":"","baju":""}\n[OTAK_MEMORI] {"preferensi":["suka kopi sore"],"candaan":["Pak Budi Santoso galak"]}';
    const h = await tanya('kopi habis lagi nih, tiap sore begini', { bacakan: false });
    assert.strictEqual(h.sumber, 'chrome'); assert.ok(h.jawaban.includes('Budi Santoso'), 'nama boleh disebut saat mengobrol'); assert.deepStrictEqual(h.belajar, ['suka kopi sore']);
    const m = simpanan.maskotMemori; assert.ok(!/budi|santoso/i.test(JSON.stringify(m)), JSON.stringify(m));
    assert.strictEqual(m.obrolan, 1); assert.strictEqual(m.mood_sebelumnya, 'senang');
    assert.ok(pesanOff.find((x) => x.op === 'aiLokal').sistem.includes('suka kopi') === false, 'memori lama masuk prompt, bukan yang baru');
    aiLokalJawab = ''; assert.deepStrictEqual((await tanya('panggil aku Rina', { bacakan: false })).belajar, ['panggil Rina']);
    assert.strictEqual(simpanan.maskotMemori.obrolan, 2); assert.ok(pesanOff.filter((x) => x.op === 'aiLokal').pop().sistem.includes('suka kopi sore'));
    delete simpanan.notifStatus; terucap.length = 0;
  });
  await uji('memori bersama semua PC: kirim selisih, Kosongkan, tarik dari server (v3.33.0)', async () => {
    const server = { 'jam istirahat': 'ajaran lama' };
    globalThis.ccpCetak = { siap: async () => ({ server: 'https://uji', grup: 'g' }),
      api: async (_s, jalur, o) => { if (!o) return Object.assign({}, server); const b = JSON.parse(o.body); if (b.jawab === null) delete server[b.tanya]; else server[b.tanya] = b.jawab; return { ok: 1 }; } };
    const lama = simpanan.maskotMemori;   // dari uji sebelumnya: server kosong → memori PC ini dikirim jadi awal
    await kirim({ notif: 'tarikMemori' });
    assert.strictEqual(server['m:preferensi:suka kopi sore'], 'suka kopi sore'); assert.strictEqual(server['m:sapaan_akrab'], 'Rina');
    const baru = Object.assign({}, lama, { preferensi: [] });
    pendengarSimpan({ maskotMemori: { oldValue: lama, newValue: baru } }, 'local'); await tidur(30);   // Hapus satu butir di Pengaturan
    assert.ok(!('m:preferensi:suka kopi sore' in server));
    server['m:candaan:pinguin kaku'] = 'pinguin kaku';   // PC lain belajar
    await kirim({ notif: 'tarikMemori' });
    assert.deepStrictEqual(simpanan.maskotMemori.candaan, ['pinguin kaku']); assert.strictEqual(simpanan.maskotMemori.sapaan_akrab, 'Rina');
    const jumlah = Object.keys(server).length;
    pendengarSimpan({ maskotMemori: { oldValue: simpanan.maskotMemori, newValue: simpanan.maskotMemori } }, 'local'); await tidur(30);   // salinan dari server tidak dikirim balik
    assert.strictEqual(Object.keys(server).length, jumlah);
    pendengarSimpan({ maskotMemori: { oldValue: simpanan.maskotMemori, newValue: undefined } }, 'local'); await tidur(30);   // Kosongkan
    assert.deepStrictEqual(server, { 'jam istirahat': 'ajaran lama' });
    delete globalThis.ccpCetak;
  });
  await uji('kunci Gemini bersama dari server cetak dipakai bila PC tanpa kunci (v3.34.0)', async () => {
    globalThis.ccpCetak = { siap: async () => ({ server: 'https://uji', grup: 'g' }), api: async (_s, _j, o) => (o ? { ok: 1 } : { 'k:gemini': KUNCI_UJI }) };
    delete simpanan.maskotKunciAI; izin = true; jawabAPI = '{"jawaban":"Halo dari Gemini.","emosi":"senang","aksi":"","baju":""}';
    await kirim({ notif: 'tarikMemori' }); bersih();
    const h = await tanya('halo', { bacakan: false });
    assert.strictEqual(h.sumber, 'api'); assert.strictEqual(permintaan[0].o.headers['x-goog-api-key'], KUNCI_UJI); assert.ok(permintaan[0].url.includes('gemini-4-hydrogen'));
    const st = await kirim({ notif: 'aiStatus' }); assert.ok(st.kunci && st.bersama);
    izin = false; delete globalThis.ccpCetak;
    await kirim({ notif: 'tarikMemori' });   // gagal tarik: kunci lama di ingatan tetap, tapi tanpa izin tidak dipakai
  });
  await uji('AI jenjang 1: jawaban AI di Chrome dipakai, tidak ada permintaan keluar', async () => {
    aiLokalJawab = '```json\n{"jawaban":"Hai, Kak!","emosi":"senang","aksi":"lempar:hati","baju":""}\n```';
    const h = await tanya('halo', { bacakan: false }); await tidur(60);
    assert.strictEqual(h.sumber, 'chrome'); assert.deepStrictEqual(h.aksi, { jenis: 'lempar', objek: 'hati' }); assert.strictEqual(permintaan.length, 0); assert.strictEqual(terucap.length, 0);
    aiLokalJawab = '';
  });
  await uji('AI jenjang 2: hanya dengan kunci DAN izin; teks disaring; kunci hanya di header', async () => {
    const kotor = 'Tadi Ibu Siti Aminah (RM 00123456, NIK 3201234567890123, lahir 12/03/1999, 0812-3456-7890) marah-marah, aku capek';
    jawabAPI = '{"jawaban":"Capek itu wajar.","emosi":"sedih","aksi":"","baju":""}';
    simpanan.maskotKunciAI = KUNCI_UJI; izin = false;
    assert.strictEqual((await tanya(kotor, { bacakan: false })).sumber, 'bawaan'); assert.strictEqual(permintaan.length, 0, 'tanpa izin tidak boleh ada permintaan');
    izin = true; simpanan.notifStatus = { baru: { nama: 'RAHMAT HIDAYAT' } };
    const h = await tanya(kotor + ' gara-gara rahmat hidayat', { bacakan: false });
    assert.strictEqual(h.sumber, 'api'); assert.ok(h.redaksi >= 5, 'redaksi ' + h.redaksi); assert.strictEqual(permintaan.length, 1);
    const { url, o } = permintaan[0], badan = o.body;
    for (const bocor of ['Siti', 'Aminah', '00123456', '3201234567890123', '12/03/1999', '0812', '7890', 'rahmat', 'hidayat', KUNCI_UJI]) assert.ok(!badan.toLowerCase().includes(bocor.toLowerCase()), 'bocor di badan: ' + bocor);
    assert.ok(!url.includes(KUNCI_UJI)); assert.strictEqual(o.headers['x-goog-api-key'], KUNCI_UJI); assert.ok(url.startsWith('https://generativelanguage.googleapis.com/v1beta/models/'));
    assert.ok(badan.includes('aku capek'));
    jawabAPI = '{"jawaban":"Sabar ya, [nama] mungkin cemas.","emosi":"sedih","aksi":"","baju":""}';
    const n = await tanya('Ibu Siti Aminah nanya terus', { bacakan: false });
    assert.strictEqual(n.jawaban, 'Sabar ya, Siti Aminah mungkin cemas.'); assert.ok(!permintaan[1].o.body.includes('Siti'));
  });
  await uji('AI luar gagal (500): jatuh ke jawaban bawaan, kunci tidak tercatat di log', async () => {
    statusAPI = 500;
    const h = await tanya('semangati aku', { bacakan: false });
    assert.strictEqual(h.sumber, 'bawaan'); assert.strictEqual(permintaan.length, 1); assert.ok(catatan.length >= 1); assert.ok(!catatan.join(' ').includes(KUNCI_UJI));
    statusAPI = 200;
  });
  await uji('Pakai AI mati / Tanpa AI: tidak menyentuh AI di Chrome maupun AI luar', async () => {
    for (const ai of [{ aktif: false }, { provider: 'offline' }]) {
      simpanan.suaraMaskot = { ai }; bersih();
      assert.strictEqual((await tanya('halo', { bacakan: false })).sumber, 'bawaan');
      assert.strictEqual(permintaan.length, 0); assert.strictEqual(pesanOff.filter((m) => m.op === 'aiLokal').length, 0);
    }
    simpanan.suaraMaskot = { ai: { provider: 'lokal' } }; bersih();
    await tanya('halo', { bacakan: false }); assert.strictEqual(permintaan.length, 0, 'AI di Chrome saja: tidak boleh keluar');
    delete simpanan.suaraMaskot; delete simpanan.maskotKunciAI; izin = false;
  });
  await uji('Notif Poli: pasien baru diumumkan dan tidak dipotong klik maskot', async () => {
    Object.assign(simpanan, { peran: 'perawat', [NOTIF_POLI.CFG_KEY]: { ids: { umum: '1' } } });
    barisPoli = [{ key: 'a', name: 'LAMA', detail: '', tag: 'perawat' }];
    await kirim({ notif: 'pollNow' }); await tidur(60);   // putaran pertama hanya mencatat
    assert.strictEqual(terucap.length, 0);
    barisPoli = barisPoli.concat([{ key: 'b', name: 'DEWI LESTARI', detail: '', tag: 'perawat' }]);
    lamaTts = 200; await kirim({ notif: 'pollNow' }); await tidur(80);   // klik datang saat kabar pasien masih dibacakan
    assert.strictEqual(terucap.length, 1);
    kirim({ notif: 'ucap', teks: 'Semangat, Kak!', tokoh: 'perawat', sela: true });
    await tidur(700); lamaTts = 25;
    assert.strictEqual(terputus.length, 0, 'terputus: ' + terputus.join('|'));
    assert.ok(/Dewi Lestari/.test(terucap[0].teks), terucap[0] && terucap[0].teks); assert.ok(terucap[1].teks.endsWith('Semangat, Kak!'));
    assert.ok(pesanOff.some((m) => m.op === 'chime'));
    assert.ok(NOTIF_POLI.namaDikenal().some((n) => /dewi lestari/i.test(n)), 'nama yang diumumkan harus ikut disaring');
    delete simpanan.peran; delete simpanan[NOTIF_POLI.CFG_KEY];
  });
  await uji('ganti baju: bunyi kibas kain sekali dari latar; perubahan lain tidak berbunyi', async () => {
    pendengarSimpan({ suaraMaskot: { oldValue: { baju: 'default' }, newValue: { baju: 'batik' } } }, 'local'); await tidur(30);
    assert.deepStrictEqual(pesanOff.filter((m) => m.op === 'foley').map((m) => m.jenis), ['ganti_baju']);
    bersih(); pendengarSimpan({ suaraMaskot: { oldValue: { baju: 'batik', volume: 0.5 }, newValue: { baju: 'batik', volume: 0.9 } } }, 'local'); await tidur(30);
    assert.strictEqual(pesanOff.length, 0);
  });
  console.log(process.exitCode ? 'ADA YANG GAGAL' : `${lulus} kelompok uji lulus`);
  process.exit(process.exitCode || 0);
})();
