/* CCare Klinik — Scan jasa harian (Dokter), di service worker. Dipindahkan dari Alvisya Dokter 4.10.33 (background.js).
 * Membaca daftar & ringkasan kunjungan C-CARE untuk nama dokter yang diisi di Pengaturan → C-CARE → Scan jasa,
 * lalu mengirim jumlah + nama pasien ke Google Sheet milik dokter itu sendiri (Alamat Web App + Kunci).
 * Tidak berjalan sama sekali bila profesi bukan Dokter, Scan jasa dimatikan, atau Alamat/Kunci/Nama kosong.
 * Pembantu (ambil, prosesTanggal, kirimKeSheet, …) dari dokter/scan-core.js yang dimuat sebelum modul lain. */
(() => {
const peranDokter = async () => (await chrome.storage.local.get('peran')).peran === 'dokter';
let tutupBunyi = null;
/** bunyi selesai/perlu perhatian lewat dokumen offscreen Farmasi (berkas farmasi/bunyi/scan-*.wav) */
async function bunyi(jenis, paksa) {
  if (!jenis) return;
  try {
    const { bunyiAktif = true } = await chrome.storage.local.get('bunyiAktif');
    if ((!bunyiAktif && !paksa) || !chrome.offscreen) return;
    clearTimeout(tutupBunyi);
    if (!(await chrome.offscreen.hasDocument())) { await chrome.offscreen.createDocument({ url: 'farmasi/offscreen.html', reasons: ['AUDIO_PLAYBACK'], justification: 'Bunyi saat scan jasa selesai' }); await new Promise(r => setTimeout(r, 300)); }
    await chrome.runtime.sendMessage({ target: 'bunyi', nama: 'scan-' + jenis, volume: 0.8, ulang: 1 }).catch(() => {});
    tutupBunyi = setTimeout(() => chrome.offscreen.closeDocument().catch(() => {}), 6000);
  } catch (e) { if (!/single offscreen|only a single/i.test(e.message || '')) tulisLog('awas', 'bunyi', 'Bunyi gagal diputar: ' + (e.message || e)); }
}

const SUSUL_MAKS = 7;
const hariIni = () => new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10);          // WIB
const geser = (t, n) => { const d = new Date(t + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const jamWib = () => new Date(Date.now() + 7 * 36e5).getUTCHours();
const waktuWib = () => new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 16).replace('T', ' ');

/* ---------------- status pekerjaan ---------------- */
let job = null;                 // salinan di memori
const ctl = { tunda: false, stop: false, jalan: false };
let simpanTerakhir = 0, simpanTertunda = null;
async function muatJob() { if (!job) job = (await chrome.storage.local.get('job')).job || null; return job; }
function simpanJob(segera) {
  const tulis = () => { simpanTerakhir = Date.now(); clearTimeout(simpanTertunda); simpanTertunda = null; return chrome.storage.local.set({ job }); };
  if (segera || Date.now() - simpanTerakhir > 400) return tulis();
  if (!simpanTertunda) simpanTertunda = setTimeout(tulis, 400);
}
function ringkas(milik) { const s = susunPasien(milik || []); return { jumlah: jumlahPerTanggal(s.pasien), pasien: s.pasien, catatan: s.catatan, ganda: s.ganda }; }

async function mulaiJob(daftar, opsi = {}) {
  if (await scanMati()) return { ok: false, pesan: PESAN_SCAN_MATI };
  await muatJob();
  if (ctl.jalan || (job && job.status === 'jalan')) return { ok: false, pesan: 'Scan lain sedang berjalan.' };
  if (!daftar.length) return { ok: false, pesan: 'Pilih tanggal dulu.' };
  const { nama } = await chrome.storage.local.get('nama');
  if (!nama) return { ok: false, pesan: 'Isi Nama dokter di Pengaturan dulu.' };
  job = { id: Date.now(), status: 'jalan', otomatis: !!opsi.otomatis, dariHp: opsi.dariHp || null, nama, daftar, idx: 0, milik: [], tanpaDokter: 0, dibaca: 0,
    pesan: 'Menyiapkan…', hasil: null, kirim: null, sementara: [], mulai: waktuWib() };
  ctl.tunda = false; ctl.stop = false;
  await simpanJob(true);
  tulisLog('info', job.otomatis ? 'otomatis' : 'scan', `Mulai scan ${daftar.length} tanggal: ${daftar[0]} s.d. ${daftar[daftar.length - 1]}`);
  jalankanJob();
  return { ok: true };
}

async function jalankanJob() {
  if (ctl.jalan) return; ctl.jalan = true;
  try {
    await muatJob();
    if (!job || job.status !== 'jalan') return;
    const tab = await tabCcare(true, job.tabId);
    if (!tab) return await selesaiGalat('Tab C-CARE tidak bisa dibuka.');
    job.tabDibuat = job.tabDibuat || tab.dibuat; job.tabId = tab.id;
    const kc = kunciCache(job.nama);
    const cache = (await chrome.storage.local.get(kc))[kc] || {};
    while (job.idx < job.daftar.length) {
      if (ctl.stop) break;
      if (ctl.tunda) { job.status = 'tunda'; job.pesan = 'Ditunda. Tekan Lanjut untuk meneruskan.'; await simpanJob(true); return; }
      const tgl = job.daftar[job.idx];
      const label = `${tgl.split('-').reverse().join('/')} (${job.idx + 1}/${job.daftar.length})`;
      const r = await prosesTanggal(tab, tgl, job.nama, cache, (t, f) => { job.pesan = `${label}: ${t}`; if (f != null) job.sub = f; simpanJob(); }, () => ctl.tunda || ctl.stop);
      if (r.login) {                                           // sesi habis: jangan buang kemajuan — tunda, login ulang, Lanjut
        job.status = 'tunda'; job.pesan = 'Sesi C-CARE habis. Login ulang di tab C-CARE, lalu tekan Lanjut.'; await simpanJob(true);
        tulisLog('awas', job.otomatis ? 'otomatis' : 'scan', `Sesi C-CARE habis di tanggal ${tgl} (${job.idx + 1}/${job.daftar.length}) — scan ditunda, ${job.idx} tanggal selesai tetap tersimpan`);
        bunyi('perhatian');
        if (job.dariHp) laporHp(job.dariHp, 'gagal', 'C-CARE perlu login ulang di komputer, lalu tekan Lanjut di ekstensi.');
        chrome.notifications.create({ type: 'basic', iconUrl: 'ikon/48.png', title: 'Scan Jasa C-CARE ditunda', message: 'Sesi C-CARE habis. Login ulang, lalu buka balon dan tekan Lanjut.' });
        return;
      }
      if (r.batal) continue;                                   // tanggal ini diulang saat Lanjut
      job.milik.push(...r.milik); job.tanpaDokter += r.tanpaDokter; job.dibaca += r.dibaca; job.idx++; job.sub = 0;
      job.sementara = ringkas(job.milik).jumlah;
      await tandaiTanggal([tgl], 'scan', job.sementara);
      await chrome.storage.local.set({ [kc]: pangkas(cache) });
      await simpanJob(true);
    }
    const h = ringkas(job.milik);
    const berhenti = job.idx < job.daftar.length;
    job.hasil = { pasien: h.pasien, jumlah: h.jumlah, catatan: h.catatan, ganda: h.ganda, tanggal: job.daftar.slice(0, job.idx) };
    job.milik = [];                                             // nama pasien hanya disimpan di hasil sampai terkirim
    await simpanBelumKirim(job.hasil);                           // tetap bisa dikirim walau balon sudah "Scan baru"
    job.status = berhenti ? 'henti' : 'selesai';
    tulisLog(berhenti ? 'awas' : 'info', job.otomatis ? 'otomatis' : 'scan', `${berhenti ? 'Dihentikan' : 'Selesai'}: ${job.idx}/${job.daftar.length} tanggal, ${h.pasien.length} pasien, ${h.ganda} ganda, ${job.tanpaDokter} tanpa dokter, ${job.dibaca} kunjungan dibaca`);
    job.pesan = (berhenti ? `Dihentikan: ${job.idx} dari ${job.daftar.length} tanggal diperiksa. ` : `Selesai: ${job.idx} tanggal diperiksa. `) +
      `${h.pasien.length} pasien atas nama Anda` + (h.ganda ? `, ${h.ganda} ganda dihitung satu` : '') + '.' +
      (job.tanpaDokter ? ` ${job.tanpaDokter} kunjungan tanpa nama dokter dilewati.` : '') +
      (job.dibaca && !h.pasien.length ? ' Tidak ada yang cocok — periksa ejaan Nama dokter.' : '');
    // untuk balon: kalimat utama + catatan terpisah (catatan bukan kabar buruk)
    job.pesanUtama = (berhenti ? `Dihentikan: ${job.idx} dari ${job.daftar.length} tanggal diperiksa, ` : `Selesai: ${job.idx} tanggal diperiksa, `) +
      `${h.pasien.length} pasien atas nama Anda.` + (job.dibaca && !h.pasien.length ? ' Tidak ada yang cocok — periksa ejaan Nama dokter.' : '');
    job.catatanHasil = [
      ...(h.ganda ? [['info', `${h.ganda} pasien ganda dihitung satu`]] : []),
      ...(job.tanpaDokter ? [['info', `${job.tanpaDokter} kunjungan tanpa nama dokter tidak dihitung`]] : []),
      ...Object.entries(h.catatan || {}).map(([t, c]) => ['info', `${t.slice(8)}/${t.slice(5, 7)}: ${c}`]),
    ];
    await simpanJob(true);
    bunyi(berhenti ? null : (h.pasien.length ? 'selesai' : 'perhatian'));
    if (!job.otomatis && !berhenti) chrome.notifications.create({ type: 'basic', iconUrl: 'ikon/48.png', title: 'Scan Jasa C-CARE selesai', message: job.pesanUtama, silent: true });
    if (job.tabDibuat) chrome.tabs.remove(job.tabId || tab.id).catch(() => {});   // tutup tab scan latar
    const { kirimOtomatis = true, url, kunci } = await chrome.storage.local.get(['kirimOtomatis', 'url', 'kunci']);
    if (job.status === 'selesai' && url && kunci && (job.otomatis || kirimOtomatis || job.dariHp)) await kirimJob();   // langsung aman di Sheet
    if (job.dariHp) laporHp(job.dariHp, job.status === 'selesai' && job.kirim && job.kirim.ok ? 'selesai' : 'gagal',
      job.pesanUtama + (job.kirim ? ' ' + (job.kirim.utama || job.kirim.pesan || '') : ''));
  } catch (e) {
    await selesaiGalat('Gagal: ' + (e.message || e), false, e && e.stack);
  } finally { ctl.jalan = false; ctl.stop = false; }
}

async function selesaiGalat(teks, login, detail) {
  tulisLog('galat', job && job.otomatis ? 'otomatis' : 'scan', teks + (job ? ` (tanggal ${job.daftar[job.idx] || '-'}, ${job.idx}/${job.daftar.length})` : ''), detail);
  job.status = 'galat'; job.pesan = teks; await simpanJob(true);
  if (job.dariHp) laporHp(job.dariHp, 'gagal', teks);
  if (job.tabDibuat && job.tabId) chrome.tabs.remove(job.tabId).catch(() => {});
  bunyi('perhatian');
  if (job.otomatis) { await ulangiNanti(); catat(login ? 'C-CARE belum login — scan otomatis ditunda.' : teks, true); }
}

async function kirimJob() {
  if (await scanMati()) return { ok: false, pesan: PESAN_SCAN_MATI };
  await muatJob();
  if (!job || !job.hasil) return { ok: false, pesan: 'Belum ada hasil.' };
  const s = await chrome.storage.local.get(['url', 'kunci', 'nama']);
  if (!s.url || !s.kunci) { job.kirim = { ok: false, pesan: 'Isi Alamat Web App dan Kunci di Pengaturan.' }; await simpanJob(true); return job.kirim; }
  job.kirim = { proses: true }; await simpanJob(true);
  try {
    const j = await kirimKeSheet(s.url, s.kunci, s.nama, job.hasil.tanggal, job.hasil.pasien);
    job.kirim = { ok: true, waktu: waktuWib(), beda: j.beda, pesan: `Terkirim: ${j.pasienBaru} pasien baru, ${j.pasienUbah || 0} diperbarui, ${j.pasienAda} sudah ada (tidak ditimpa)` +
      (j.lewatPeriode ? `, ${j.lewatPeriode} di luar periode berjalan hanya dihitung jumlahnya` : '') +
      (j.beda ? `. ${j.beda} hari beda dengan Rekapan klinik — lihat Log Scan.` : '.'),
      utama: `Terkirim: ${j.pasienBaru} pasien baru` + (j.pasienUbah ? `, ${j.pasienUbah} diperbarui jenisnya (mis. jadi MCU)` : '') + (j.pasienAda ? `, ${j.pasienAda} sudah ada (tidak ditimpa)` : '') + '.',
      catatan: [
        ...(j.lewatPeriode ? [['info', `${j.lewatPeriode} pasien di luar periode berjalan hanya dihitung jumlahnya`]] : []),
        ...(j.jadwal && j.jadwal.length ? [['info', 'Jadwal Shift dikoreksi: ' + j.jadwal.map(x => `${x.tanggal.slice(8)}/${x.tanggal.slice(5, 7)} ${x.ke}`).join(', ')]] : []),
        ...(j.beda ? [['awas', `${j.beda} hari beda dengan Rekapan klinik (angka Rekapan yang dipakai) — cek Log Scan`]] : []),
      ] };
    job.hasil.pasien = [];                                      // nama pasien tidak disimpan lagi di komputer
    await hapusBelumKirim(job.hasil.tanggal);
    await tandaiTanggal(job.hasil.tanggal, 'kirim', job.hasil.jumlah);
    tulisLog(j.beda ? 'awas' : 'info', 'kirim', job.kirim.pesan);
    await chrome.storage.local.set({ terakhirKirim: { tanggal: job.hasil.tanggal[job.hasil.tanggal.length - 1], pasien: job.hasil.jumlah.reduce((a, x) => a + x.pagi + x.siang + x.ugd + x.mcu + x.tele, 0), waktu: waktuWib() } });
    if (job.otomatis) {
      await chrome.storage.local.set({ terakhir: job.hasil.tanggal[job.hasil.tanggal.length - 1], ulang: 0 });
      const per = job.hasil.jumlah.map(x => `${x.tanggal.slice(8)}/${x.tanggal.slice(5, 7)}: ${x.pagi + x.siang} poli, ${x.ugd} UGD`).join(' · ');
      catat(`Otomatis ${job.hasil.tanggal.length} hari — ${per || 'tidak ada pasien atas nama Anda'}. ${j.pasienBaru} pasien baru.` + (j.beda ? ` ${j.beda} hari beda.` : ''), !!j.beda);
    }
  } catch (e) {
    job.kirim = { ok: false, pesan: 'Gagal mengirim: ' + (e.message || e) };
    tulisLog('galat', 'kirim', job.kirim.pesan, e && e.stack);
    if (job.otomatis) { await ulangiNanti(); catat(job.kirim.pesan, true); }
  }
  await simpanJob(true);
  return job.kirim;
}

/* ---------------- hasil scan yang belum terkirim, per tanggal ----------------
 * Disimpan sampai terkirim (lalu dihapus), agar tanggal "Belum kirim" bisa dikirim dari kalender tanpa scan ulang. */
async function simpanBelumKirim(hasil) {
  if (!hasil || !hasil.tanggal || !hasil.tanggal.length) return;
  const { belumKirim = {} } = await chrome.storage.local.get('belumKirim');
  hasil.tanggal.forEach(t => { belumKirim[t] = { pasien: (hasil.pasien || []).filter(p => p.tanggal === t), catatan: (hasil.catatan || {})[t] || '', waktu: waktuWib() }; });
  const kunci = Object.keys(belumKirim).sort().slice(-62), o = {}; kunci.forEach(k => o[k] = belumKirim[k]);
  await chrome.storage.local.set({ belumKirim: o });
}
async function hapusBelumKirim(tanggal) {
  const { belumKirim = {} } = await chrome.storage.local.get('belumKirim');
  (tanggal || []).forEach(t => delete belumKirim[t]);
  await chrome.storage.local.set({ belumKirim });
}
async function kirimTersimpan(daftar) {
  if (await scanMati()) return { ok: false, pesan: PESAN_SCAN_MATI };
  const s = await chrome.storage.local.get(['url', 'kunci', 'nama', 'belumKirim']);
  if (!s.url || !s.kunci) return { ok: false, pesan: 'Isi Alamat Web App dan Kunci di Pengaturan.' };
  const bk = s.belumKirim || {}, tanggal = [...new Set(daftar || [])].filter(t => bk[t]).sort();
  if (!tanggal.length) return { ok: false, pesan: 'Tanggal ini belum punya hasil scan tersimpan — scan dulu.' };
  const pasien = tanggal.flatMap(t => bk[t].pasien), jumlah = jumlahPerTanggal(pasien);
  try {
    const j = await kirimKeSheet(s.url, s.kunci, s.nama, tanggal, pasien);
    await hapusBelumKirim(tanggal);
    await tandaiTanggal(tanggal, 'kirim', jumlah);
    await chrome.storage.local.set({ terakhirKirim: { tanggal: tanggal[tanggal.length - 1], pasien: pasien.length, waktu: waktuWib() } });
    const pesan = `Terkirim ${tanggal.length} tanggal: ${j.pasienBaru} pasien baru` + (j.pasienUbah ? `, ${j.pasienUbah} diperbarui jenisnya (mis. jadi MCU)` : '') + (j.pasienAda ? `, ${j.pasienAda} sudah ada (tidak ditimpa)` : '') + '.' +
      (j.beda ? ` ${j.beda} hari beda dengan Rekapan klinik — cek Log Scan.` : '');
    tulisLog(j.beda ? 'awas' : 'info', 'kirim', pesan + ' (dari kalender)');
    sinkronStatus(true);
    return { ok: true, pesan, beda: !!j.beda };
  } catch (e) {
    const pesan = 'Gagal mengirim: ' + (e.message || e); tulisLog('galat', 'kirim', pesan, e && e.stack); return { ok: false, pesan };
  }
}

/** status per tanggal untuk kalender balon: 'scan' (discan, belum kirim) / 'kirim' (terkirim). Hanya angka, tanpa nama. */
async function tandaiTanggal(daftar, st, jumlah) {
  const { statusTgl = {} } = await chrome.storage.local.get('statusTgl');
  const waktu = waktuWib();
  daftar.forEach(t => {
    const x = (jumlah || []).find(j => j.tanggal === t);
    const pasien = x ? x.pagi + x.siang + x.ugd + x.mcu + x.tele : 0;
    if (st === 'scan' && statusTgl[t] && statusTgl[t].st === 'kirim' && statusTgl[t].pasien === pasien) return;   // sudah terkirim & sama
    statusTgl[t] = { st, pasien, waktu };
  });
  const kunci = Object.keys(statusTgl).sort().slice(-400); const o = {}; kunci.forEach(k => o[k] = statusTgl[k]);
  await chrome.storage.local.set({ statusTgl: o });
}

/** Ambil tanggal yang sudah ada di Sheet (Data Klinik, semua sumber) → tandai hijau. Hasil scan lokal yang belum dikirim tetap kuning. */
let sinkronTerakhir = 0;
let galatSinkron = { pesan: '', waktu: 0 };
async function sinkronStatus(paksa) {
  if (await scanMati()) return { ok: false, mati: true, pesan: PESAN_SCAN_MATI };
  if (!paksa && Date.now() - sinkronTerakhir < 3 * 60e3) return { ok: true, lewati: true };
  const s = await chrome.storage.local.get(['url', 'kunci', 'statusTgl']);
  if (!s.url || !s.kunci) return { ok: false, pesan: 'Alamat/Kunci belum diisi' };
  try {
    const j = await ambilStatusSheet(s.url, s.kunci);
    const st = s.statusTgl || {};
    Object.keys(st).forEach(t => { if (st[t].dariSheet && !j.data[t]) delete st[t]; });          // dihapus dari Sheet
    Object.entries(j.data).forEach(([t, x]) => {
      if (st[t] && st[t].st === 'scan') return;                                                    // hasil scan baru belum dikirim
      st[t] = { st: 'kirim', pasien: x.pasien, sumber: x.sumber, dariSheet: true, waktu: st[t] && st[t].waktu || '' };
    });
    await chrome.storage.local.set({ statusTgl: st, statusSheetWaktu: waktuWib() });
    sinkronTerakhir = Date.now();
    return { ok: true, jumlah: Object.keys(j.data).length };
  } catch (e) {
    const pesan = /Aksi tidak dikenal/i.test(e.message) ? 'Apps Script belum diperbarui (perlu doGet status) — Terapkan versi baru.' : e.message;
    sinkronTerakhir = Date.now();                                                                    // jangan coba ulang tiap buka balon
    if (pesan !== galatSinkron.pesan || Date.now() - galatSinkron.waktu > 30 * 60e3) {               // log sekali per 30 menit
      galatSinkron = { pesan, waktu: Date.now() };
      tulisLog('awas', 'status', 'Gagal membaca status tanggal dari Sheet: ' + pesan);
    }
    return { ok: false, pesan };
  }
}
/** pindahkan hasil scan versi lama (sebelum ada kalender) ke status tanggal */
async function migrasiStatus() {
  const { job: j, statusTgl } = await chrome.storage.local.get(['job', 'statusTgl']);
  if (j && j.hasil && j.hasil.tanggal && j.hasil.tanggal.length) {
    const belum = j.hasil.tanggal.filter(t => !(statusTgl || {})[t]);
    if (belum.length) { await tandaiTanggal(belum, j.kirim && j.kirim.ok ? 'kirim' : 'scan', j.hasil.jumlah); tulisLog('info', 'status', `Status ${belum.length} tanggal dari scan sebelumnya dipulihkan`); }
    if (!(j.kirim && j.kirim.ok) && (j.hasil.pasien || []).length) await simpanBelumKirim(j.hasil);   // hasil lama yang belum terkirim
  }
}

/* ---------------- pesan dari balon / halaman pengaturan ---------------- */
async function aturAlarm() {
  const { otomatis, jamOtomatis = '21:00' } = await chrome.storage.local.get(['otomatis', 'jamOtomatis']);
  await chrome.alarms.clear('scan-harian');
  if (!otomatis) return;
  const [h, m] = jamOtomatis.split(':').map(Number);
  const now = Date.now(), wib = new Date(now + 7 * 36e5);
  let target = Date.UTC(wib.getUTCFullYear(), wib.getUTCMonth(), wib.getUTCDate(), h, m) - 7 * 36e5;
  if (target <= now) target += 864e5;
  chrome.alarms.create('scan-harian', { when: target, periodInMinutes: 1440 });
}
/* ---------------- scan diminta dari aplikasi HP (Jasa IPB): cek tiap 5 menit ---------------- */
async function laporHp(id, status, pesan) {
  try {
    const s = await chrome.storage.local.get(['url', 'kunci']);
    await ambil(s.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ aksi: 'scan.status', kunci: s.kunci, id, status, pesan: String(pesan || '').slice(0, 200) }) });
  } catch (e) { tulisLog('awas', 'hp', 'Status scan ke aplikasi HP belum terkirim: ' + (e.message || e)); }
}
async function cekMintaHp() {
  if (await scanMati()) return;
  const s = await chrome.storage.local.get(['url', 'kunci', 'nama', 'mintaHpTerakhir']);
  if (!s.url || !s.kunci || !s.nama) return;
  await muatJob();
  if (ctl.jalan || (job && (job.status === 'jalan' || job.status === 'tunda'))) return;
  let m;
  try { m = (await ambilStatusSheet(s.url, s.kunci)).mintaScan; } catch (e) { return; }
  if (!m || m.status !== 'menunggu' || m.id === s.mintaHpTerakhir) return;
  await chrome.storage.local.set({ mintaHpTerakhir: m.id });
  tulisLog('info', 'hp', `Scan diminta dari HP (${m.waktu}): ${m.tanggal.join(', ')}`);
  await laporHp(m.id, 'jalan', 'Mulai scan ' + m.tanggal.length + ' tanggal di komputer');
  const r = await mulaiJob(m.tanggal.slice().sort(), { dariHp: m.id });
  if (!r.ok) laporHp(m.id, 'gagal', r.pesan);
}
async function aturAlarmHp() { if (!(await chrome.alarms.get('cek-hp'))) chrome.alarms.create('cek-hp', { delayInMinutes: 1, periodInMinutes: 5 }); }

async function jalankanOtomatis() {
  if (await scanMati()) return;
  const s = await chrome.storage.local.get(['otomatis', 'url', 'kunci', 'nama', 'terakhir', 'jamOtomatis']);
  if (!s.otomatis || !s.url || !s.kunci || !s.nama) return;
  await muatJob();
  if (job && (job.status === 'jalan' || job.status === 'tunda')) return;   // jangan ganggu scan manual
  const [h] = (s.jamOtomatis || '21:00').split(':').map(Number);
  const akhir = jamWib() >= h ? hariIni() : geser(hariIni(), -1);
  const awal = s.terakhir ? geser(s.terakhir, 1) : akhir;
  if (awal > akhir) return;
  const { liburTambahan } = await chrome.storage.local.get('liburTambahan');
  const peta = petaLibur(liburTambahan);
  let daftar = rentangTanggal(awal, akhir).filter(t => !liburTutup(t, peta));   // Minggu & tanggal dikecualikan dilewati; libur nasional tetap discan
  if (!daftar.length) { await chrome.storage.local.set({ terakhir: akhir }); return; }
  if (daftar.length > SUSUL_MAKS) daftar = daftar.slice(-SUSUL_MAKS);
  await mulaiJob(daftar, { otomatis: true });
}
async function ulangiNanti() {
  const { ulang = 0 } = await chrome.storage.local.get('ulang');
  if (ulang + 1 > 2) { await chrome.storage.local.set({ ulang: 0 }); return; }
  await chrome.storage.local.set({ ulang: ulang + 1 });
  chrome.alarms.create('scan-ulang', { delayInMinutes: 5 });
}
async function catat(teks, perhatian) {
  const { riwayat = [] } = await chrome.storage.local.get('riwayat');
  riwayat.push({ waktu: waktuWib(), teks }); await chrome.storage.local.set({ riwayat: riwayat.slice(-30) });
  chrome.notifications.create({ type: 'basic', iconUrl: 'ikon/48.png', title: perhatian ? 'Scan Jasa C-CARE — perlu dicek' : 'Scan Jasa C-CARE', message: teks });
}

/* ---------------- pesan dari balon Scan jasa / Pengaturan ---------------- */
const AKSI = ['mulai', 'tunda', 'lanjut', 'stop', 'kirim', 'kirimTanggal', 'sinkronStatus', 'tutupHasil', 'aturAlarm'];
chrome.runtime.onMessage.addListener((m, _s, balas) => {
  if (!m || !AKSI.includes(m.aksi)) return;
  (async () => {
    if (!(await peranDokter())) return balas({ ok: false, pesan: 'Scan jasa hanya untuk profesi Dokter.' });
    await muatJob();
    switch (m.aksi) {
      case 'mulai': return balas(await mulaiJob(Array.isArray(m.tanggal) ? [...new Set(m.tanggal)].sort().slice(0, 62) : rentangTanggal(m.dari, m.sampai)));
      case 'tunda': ctl.tunda = true; if (job && job.status === 'jalan') { job.pesan = 'Menunda setelah langkah ini…'; simpanJob(true); } return balas({ ok: true });
      case 'lanjut':
        ctl.tunda = false;
        if (job && job.status === 'tunda') { job.status = 'jalan'; job.pesan = 'Melanjutkan…'; await simpanJob(true); jalankanJob(); }
        return balas({ ok: true });
      case 'stop':
        ctl.stop = true; ctl.tunda = false;
        if (job && job.status === 'tunda') { job.status = 'jalan'; await simpanJob(true); jalankanJob(); }   // susun hasil dari tanggal yang sudah selesai
        else if (job && job.status === 'jalan') { job.pesan = 'Menghentikan…'; simpanJob(true); }
        return balas({ ok: true });
      case 'kirim': { const k = await kirimJob(); sinkronStatus(true); return balas(k); }
      case 'kirimTanggal': return balas(await kirimTersimpan(m.tanggal));
      case 'sinkronStatus': return balas(await sinkronStatus(!!m.paksa));
      case 'tutupHasil': job = null; await chrome.storage.local.remove('job'); return balas({ ok: true });
      case 'aturAlarm': await aturAlarm(); return balas({ ok: true });
    }
  })().catch(e => balas({ ok: false, pesan: String(e.message || e) }));
  return true;
});

/* ---------------- jadwal: scan otomatis harian, permintaan dari HP (tiap 5 menit) ---------------- */
async function siapkan(alasan) {
  if (!(await peranDokter())) { await chrome.alarms.clear('scan-harian'); await chrome.alarms.clear('cek-hp'); return; }
  await aturAlarm(); aturAlarmHp();
  if (alasan === 'pasang') migrasiStatus().then(() => sinkronStatus(true));
  if (alasan === 'mulai') {
    await muatJob();
    if (job && job.status === 'jalan') { job.status = 'tunda'; job.pesan = 'Chrome sempat ditutup. Tekan Lanjut untuk meneruskan.'; await simpanJob(true); }
    setTimeout(cekMintaHp, 20000); jalankanOtomatis();
  }
}
chrome.runtime.onInstalled.addListener(() => siapkan('pasang'));
chrome.runtime.onStartup.addListener(() => siapkan('mulai'));
chrome.storage.onChanged.addListener((c, area) => { if (area === 'local' && c.peran) siapkan('peran'); });
chrome.alarms.onAlarm.addListener(async a => {
  if (!['scan-harian', 'scan-ulang', 'cek-hp'].includes(a.name) || !(await peranDokter())) return;
  if (a.name === 'cek-hp') cekMintaHp(); else jalankanOtomatis();
});
})();
