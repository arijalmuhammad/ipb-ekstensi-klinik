/* Pengaturan CCare Perawat — Umum · C-CARE · PCare · Peringatan · Update · Log · Tentang. Semua perubahan tersimpan otomatis. */
const $ = (id) => document.getElementById(id);
const jam = () => new Date(Date.now() + 7 * 36e5).toISOString().slice(11, 16).replace(':', '.');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const IK = {
  ok: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm-2 15-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/></svg>',
  galat: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/></svg>',
  awas: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z"/></svg>',
  info: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/></svg>',
  centang: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 16.17 4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>',
};
let tutupToast = null;
function pesan(t, k = '') {
  const e = $('pesan'); if (!t) { e.hidden = true; return; }
  e.textContent = t; e.className = 'toast ' + k; e.hidden = false;
  clearTimeout(tutupToast); tutupToast = setTimeout(() => { e.hidden = true; }, k === 'galat' ? 9000 : 5000);
}
function tandaTersimpan(akun) { const e = $('statusSimpan'); e.className = 'simpan'; e.innerHTML = IK.centang + '<span>Tersimpan ' + jam() + (akun ? ' · juga di akun Chrome' : '') + '</span>'; }
function teksSakelar() { document.querySelectorAll('.sk input').forEach((i) => { const s = i.parentElement.querySelector('.st'); if (s) s.textContent = i.checked ? 'Aktif' : 'Mati'; }); }
const versi = chrome.runtime.getManifest().version;
$('versi').textContent = 'v' + versi; $('verTerpasang').textContent = 'v' + versi; $('verTentang').textContent = 'v' + versi;

/* ================= isian umum: data-k = kunci penyimpanan ================= */
const ELK = [...document.querySelectorAll('[data-k]')];
function nilaiEl(el) {
  if (el.type === 'checkbox') return el.checked;
  if (el.dataset.k === 'sesiInterval') return Math.min(10, Math.max(2, parseInt(el.value, 10) || 4));
  if (el.type === 'password') return el.value;
  return el.tagName === 'TEXTAREA' ? el.value : el.value.trim();
}
function isiEl(el, v) {
  if (el.type === 'checkbox') el.checked = !!v;
  else el.value = v == null ? '' : String(v);
}
async function muatSemua() {
  const s = await ambilSetelan();
  ELK.forEach((el) => isiEl(el, s[el.dataset.k]));
  const A = Object.assign({}, BAWAAN.ttvAmbang, s.ttvAmbang || {});
  document.querySelectorAll('[data-ambang]').forEach((el) => { el.value = A[el.dataset.ambang]; });
  document.querySelectorAll('.ivTeks').forEach((e) => { e.textContent = s.sesiInterval; });
  teksSakelar(); infoPola(); tampilHitung();
}
let tAkun = null;
async function simpanKunci(k, v) {
  await chrome.storage.local.set({ [k]: v });
  if (KUNCI_RAHASIA.includes(k) || ['ccareUser', 'pcareUser'].includes(k)) { tandaTersimpan(false); return; }
  clearTimeout(tAkun);
  tAkun = setTimeout(() => chrome.runtime.sendMessage({ aksi: 'simpanSetelanAkun' }, (r) => tandaTersimpan(r && r.ok)), 400);
}
const tunda = {};
ELK.forEach((el) => {
  const ev = el.type === 'checkbox' || el.tagName === 'SELECT' ? 'change' : 'input';
  el.addEventListener(ev, () => {
    if (el.type === 'checkbox') teksSakelar();
    if (el.dataset.k === 'sesiInterval') document.querySelectorAll('.ivTeks').forEach((e) => { e.textContent = nilaiEl(el); });
    if (el.dataset.k === 'peringatanPola') infoPola();
    clearTimeout(tunda[el.dataset.k]);
    tunda[el.dataset.k] = setTimeout(() => simpanKunci(el.dataset.k, nilaiEl(el)), ev === 'change' ? 0 : 600);
  });
});
document.querySelectorAll('[data-ambang]').forEach((el) => el.addEventListener('input', () => {
  clearTimeout(tunda.ambang);
  tunda.ambang = setTimeout(() => {
    const o = {};
    document.querySelectorAll('[data-ambang]').forEach((x) => { const v = parseFloat(x.value); o[x.dataset.ambang] = isNaN(v) ? BAWAAN.ttvAmbang[x.dataset.ambang] : v; });
    simpanKunci('ttvAmbang', o);
  }, 600);
}));
$('ambangBawaan').onclick = async () => { await simpanKunci('ttvAmbang', Object.assign({}, BAWAAN.ttvAmbang)); muatSemua(); pesan('Ambang TTV dikembalikan ke bawaan.', 'ok'); };
$('favReset').onclick = async () => { if (!confirm('Reset hitungan diagnosa favorit?')) return; await chrome.storage.local.remove('sdkiPakai'); pesan('Hitungan favorit direset.', 'ok'); };
document.querySelectorAll('.lihat').forEach((b) => b.addEventListener('click', () => {
  const p = $(b.dataset.untuk); const buka = p.type === 'password'; p.type = buka ? 'text' : 'password'; b.textContent = buka ? 'Sembunyikan' : 'Lihat';
}));
document.querySelectorAll('.hapusKred').forEach((b) => b.addEventListener('click', async () => {
  const s = b.dataset.situs, nama = s === 'pcare' ? 'PCare' : 'C-CARE';
  if (!confirm('Hapus username & password ' + nama + ' dari komputer ini?')) return;
  await chrome.storage.local.remove([s + 'User', s + 'Pass']);
  await muatSemua(); pesan('Kredensial ' + nama + ' dihapus.', 'ok'); tulisLog('info', 'setelan', 'Kredensial ' + nama + ' dihapus.');
}));
chrome.runtime.sendMessage({ aksi: 'pulihkanSetelan' }, (r) => { if (r && r.dipulihkan) muatSemua(); });
chrome.storage.onChanged.addListener((ch, area) => {
  if (area !== 'local') return;
  if (ch.perawatAktif) { document.querySelectorAll('[data-k="perawatAktif"]').forEach((el) => { el.checked = ch.perawatAktif.newValue !== false; }); teksSakelar(); }
  if (ch.peringatanHitung) tampilHitung();
  if (ch.log && !$('tab-log').hidden) tampilLog();
});

/* ---------- ekspor / impor pengaturan (tanpa password) ---------- */
function unduh(nama, teks) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([teks], { type: 'text/csv;charset=utf-8' }));
  a.download = nama; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
$('ekspor').onclick = async () => {
  const s = await ambilSetelan(KUNCI_EKSPOR);
  const rows = [['kunci', 'nilai'], ['#jenis', 'ccare-perawat-pengaturan'], ['#versi', versi], ['#diekspor', new Date().toISOString()]];
  KUNCI_EKSPOR.forEach((k) => { if (k in s) rows.push([k, typeof s[k] === 'boolean' ? (s[k] ? 'ya' : 'tidak') : s[k]]); });
  unduh('ccare-perawat-pengaturan-' + tglHariIni() + '.csv', tulisCsv(rows));
  pesan('Pengaturan diekspor (tanpa password).', 'ok');
};
$('impor').onclick = () => $('imporFile').click();
$('imporFile').addEventListener('change', async () => {
  const f = $('imporFile').files[0]; $('imporFile').value = ''; if (!f) return;
  try {
    const teks = await f.text(); let set = {};
    if (/\.json$/i.test(f.name)) {   // cadangan lama (.json) tetap bisa dipulihkan
      const o = parseJsonBerbaris(teks, f.name);
      if (!o || o.jenis !== 'ccare-perawat-pengaturan' || typeof o.setelan !== 'object') throw new Error('Bukan berkas pengaturan CCare Perawat.');
      set = o.setelan;
    } else {
      const rows = parseCsv(teks);
      if (!rows.some((r) => r[0] === '#jenis' && r[1] === 'ccare-perawat-pengaturan')) throw new Error('Bukan berkas pengaturan CCare Perawat (.csv).');
      rows.forEach(([k, v = '']) => {
        if (!(k in BAWAAN)) return;
        const t = typeof BAWAAN[k];
        set[k] = t === 'boolean' ? /^(ya|true|1)$/i.test(v.trim()) : t === 'number' ? Number(v) : v;
      });
    }
    const baru = {};
    KUNCI_EKSPOR.forEach((k) => { if (k in set && typeof set[k] === typeof BAWAAN[k] && !(typeof set[k] === 'number' && !isFinite(set[k]))) baru[k] = set[k]; });
    if (!Object.keys(baru).length) throw new Error('Tidak ada pengaturan yang dikenal.');
    await chrome.storage.local.set(baru);
    chrome.runtime.sendMessage({ aksi: 'simpanSetelanAkun' });
    await muatSemua(); pesan(Object.keys(baru).length + ' pengaturan diimpor.', 'ok'); tulisLog('info', 'setelan', 'Pengaturan diimpor dari ' + f.name + '.');
  } catch (e) { pesan('Impor gagal: ' + (e.message || e), 'galat'); }
});

/* ---------- peringatan ---------- */
function infoPola() { const n = CCP.polaRegex($('pola').value).length; $('polaJumlah').textContent = n + ' pola aktif'; }
async function tampilHitung() {
  const { peringatanHitung: h } = await chrome.storage.local.get('peringatanHitung');
  $('hitungHari').textContent = h && h.tanggal === tglHariIni() ? h.jumlah : 0;
}
$('polaBawaan').onclick = async () => { $('pola').value = BAWAAN.peringatanPola; infoPola(); await simpanKunci('peringatanPola', BAWAAN.peringatanPola); pesan('Pola dikembalikan ke bawaan.', 'ok'); };
$('ujiBtn').onclick = () => {
  const t = $('ujiTeks').value.trim(), h = $('ujiHasil');
  if (!t) { h.className = 'ujihasil'; h.textContent = 'Isi contoh teks dulu.'; return; }
  if (CCP.LINDUNG.test(t)) { h.className = 'ujihasil lindung'; h.textContent = 'Tetap tampil — terdeteksi pesan galat/validasi.'; return; }
  const p = CCP.polaRegex($('pola').value).find((x) => new RegExp(x, 'i').test(t));
  h.className = 'ujihasil ' + (p ? 'kena' : '');
  h.textContent = p ? 'Akan disembunyikan (pola: ' + p + ')' : 'Tidak cocok — tetap tampil.';
};

/* ---------- tab ---------- */
const TAB = ['umum', 'ccare', 'pcare', 'printer', 'peringatan', 'pembaruan', 'log', 'tentang'];
/* tab Printer = halaman cetak/pengaturan.html di dalam bingkai; tinggi bingkai mengikuti isinya */
(() => {
  const f = document.getElementById('bingkaiPrinter'); if (!f) return;
  f.addEventListener('load', () => {
    const d = f.contentDocument; if (!d) return;
    const atur = () => { f.style.height = (d.documentElement.scrollHeight + 8) + 'px'; };
    new ResizeObserver(atur).observe(d.body); atur();
  });
})();
function bukaTab(nama, fokus) {
  if (nama === 'tampilan') nama = 'ccare';
  if (!TAB.includes(nama)) nama = 'umum';
  TAB.forEach((x) => { const b = $('tb-' + x), on = x === nama; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; $('tab-' + x).hidden = !on; });
  if (fokus) $('tb-' + nama).focus();
  try { localStorage.setItem('tabPengaturanPerawat', nama); } catch (e) {}
  history.replaceState(null, '', '#' + nama);
  if (nama === 'log') tampilLog();
  if (nama === 'tentang') tampilChangelog();
}
document.querySelectorAll('.tabs button').forEach((b) => (b.onclick = () => bukaTab(b.dataset.tab)));
document.querySelector('.tabs').onkeydown = (e) => {
  const i = TAB.indexOf(document.activeElement.dataset.tab); if (i < 0) return;
  if (e.key === 'ArrowRight') bukaTab(TAB[(i + 1) % TAB.length], true);
  else if (e.key === 'ArrowLeft') bukaTab(TAB[(i - 1 + TAB.length) % TAB.length], true);
};
window.addEventListener('hashchange', () => bukaTab(location.hash.slice(1)));

/* ---------- log ---------- */
async function tampilLog() {
  const { log = [] } = await chrome.storage.local.get('log');
  $('logJumlah').textContent = log.length ? log.length + ' entri.' : 'Belum ada log.';
  $('logIsi').innerHTML = log.slice().reverse().map((l) => `<tr><td class="w">${esc(l.waktu)}</td><td><span class="lv lv-${esc(l.level)}">${IK[l.level] || ''}${esc(l.level)}</span></td><td>${esc(l.sumber)}</td><td>${esc(l.teks)}${l.detail ? `<details><summary>Detail</summary><pre>${esc(l.detail)}</pre></details>` : ''}</td><td class="w">${esc(l.versi)}</td></tr>`).join('') || '<tr><td colspan="5" class="w">—</td></tr>';
}
$('logSalin').onclick = async () => {
  const { log = [] } = await chrome.storage.local.get('log');
  const teks = log.map((l) => `${l.waktu}\t${l.level}\t${l.sumber}\t${l.teks}${l.detail ? ' | ' + l.detail : ''}\tv${l.versi}`).join('\n');
  try { await navigator.clipboard.writeText(teks || '(log kosong)'); pesan('Log disalin.', 'ok'); } catch (e) { pesan('Gagal menyalin: ' + e.message, 'galat'); }
};
$('logHapus').onclick = async () => { if (!confirm('Hapus semua log?')) return; await chrome.storage.local.set({ log: [] }); tampilLog(); pesan('Log dihapus.', 'ok'); };

/* ---------- tentang: catatan perubahan ---------- */
let changelogDimuat = false;
async function tampilChangelog() {
  if (changelogDimuat) return; changelogDimuat = true;
  try {
    const md = await (await fetch(chrome.runtime.getURL('CHANGELOG.md'))).text();
    const html = md.split('\n').map((l) => {
      if (/^## /.test(l)) return '<h3>' + esc(l.slice(3)) + '</h3>';
      if (/^# /.test(l)) return '';
      if (/^- /.test(l)) return '<li>' + esc(l.slice(2)).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>') + '</li>';
      return l.trim() ? '<p>' + esc(l) + '</p>' : '';
    }).join('').replace(/(<li>.*?<\/li>)+/g, (m) => '<ul>' + m + '</ul>');
    $('changelog').innerHTML = html;
  } catch (e) { $('changelog').textContent = 'Catatan perubahan tidak tersedia.'; }
}

/* ================= Tab Update ================= */
function dataBawaan() {
  return { versi: 'bawaan v' + versi, label: window.CCP_SDKI_LABEL || {}, ds: window.CCP_DS || [], sdkiList: window.CCP_SDKI_LIST || [] };
}
async function dataAktif() {
  const b = dataBawaan(), md = await ambilMasterData();
  if (!md) return b;
  return { versi: md.versi || b.versi, label: md.label || b.label, ds: md.ds || b.ds, sdkiList: md.sdkiList || b.sdkiList };
}
const fmtWaktu = (t) => new Date(t + 7 * 36e5).toISOString().slice(0, 16).replace('T', ' ');
async function tampilStatusMaster() {
  const md = await ambilMasterData(), akt = await dataAktif();
  $('mdStatus').textContent = (md ? 'update ' + (md.versi || '-') : 'bawaan v' + versi) + ' · ' + akt.ds.length + ' Data Subjektif, ' + akt.sdkiList.length + ' diagnosa';
  const { masterCadangan = [] } = await chrome.storage.local.get('masterCadangan');
  $('mdCadangan').textContent = masterCadangan.length ? masterCadangan.slice().reverse().map((c) => (c.data ? c.data.versi : 'bawaan') + ' (disimpan ' + fmtWaktu(c.waktu) + ')').join(' · ') : 'Belum ada cadangan.';
  $('mdPulihkan').disabled = !masterCadangan.length;
  $('mdReset').disabled = !md;
}
function pesanIsi(t, jenis) { const e = $('mdPesan'); if (!t) { e.hidden = true; return; } e.hidden = false; e.className = 'pesan-isi ' + (jenis || ''); e.textContent = t; }
function tutupPratinjau() { $('pratinjau').hidden = true; $('pratinjau').innerHTML = ''; }

const bed = (b) => (b ? `<span class="t">+${b.tambah}</span> <span class="u">~${b.ubah}</span> <span class="h">−${b.hapus}</span>` : '<span class="ket">tidak berubah</span>');
/** tampilkan pratinjau data & tunggu keputusan */
async function pratinjauData(teks, namaBerkas) {
  const { data: baru, peringatan } = rapikanMasterData(bacaDataTeks(teks, namaBerkas));
  const akt = await dataAktif();
  const gabung = { versi: baru.versi, label: baru.label || akt.label, ds: baru.ds || akt.ds, sdkiList: baru.sdkiList || akt.sdkiList };
  const lebihLama = bandingVersi(baru.versi, akt.versi) < 0;
  const sama = JSON.stringify(gabung.ds) === JSON.stringify(akt.ds) && JSON.stringify(gabung.sdkiList) === JSON.stringify(akt.sdkiList) && JSON.stringify(gabung.label) === JSON.stringify(akt.label);
  const p = $('pratinjau');
  p.innerHTML = `<h3>Pratinjau data templat</h3>
    <dl>
      <dt>Versi</dt><dd>${esc(akt.versi)} → <b>${esc(baru.versi)}</b>${lebihLama ? ' <span class="lencana awas">lebih lama</span>' : ''}</dd>
      <dt>Data Subjektif</dt><dd>${baru.ds ? baru.ds.length + ' item · ' + bed(bedaDaftar(akt.ds, baru.ds, 'kode')) : bed(null)}</dd>
      <dt>Diagnosa SDKI</dt><dd>${baru.sdkiList ? baru.sdkiList.length + ' item · ' + bed(bedaDaftar(akt.sdkiList, baru.sdkiList, 'kode')) : bed(null)}</dd>
      <dt>Label SDKI</dt><dd>${baru.label ? Object.keys(baru.label).length + ' label' : bed(null)}</dd>
    </dl>
    ${peringatan.length ? '<p class="ket">' + esc(peringatan.join(' · ')) + '</p>' : ''}
    ${sama ? '<p class="ket">Isi sama dengan data aktif.</p>' : ''}
    ${lebihLama ? '<label class="cek"><input type="checkbox" id="pvLama"> Saya mengerti versi ini lebih lama dari data aktif</label>' : ''}
    <div class="aksi"><button type="button" class="utama" id="pvPasang"${lebihLama ? ' disabled' : ''}>Pasang</button><button type="button" class="kedua" id="pvBatal">Batal</button></div>`;
  p.hidden = false;
  if (lebihLama) $('pvLama').onchange = () => { $('pvPasang').disabled = !$('pvLama').checked; };
  $('pvBatal').onclick = () => { tutupPratinjau(); pesanIsi('Dibatalkan — tidak ada yang berubah.'); };
  $('pvPasang').onclick = async () => {
    $('pvPasang').disabled = true;
    try {
      await pasangMasterData(gabung);
      tutupPratinjau(); await tampilStatusMaster();
      pesanIsi('Terpasang: versi ' + baru.versi + '. Halaman C-CARE yang terbuka langsung memakai data baru.', 'ok');
      pesan('Data templat diperbarui.', 'ok');
    } catch (e) { pesanIsi('Gagal memasang: ' + (e.message || e), 'galat'); $('pvPasang').disabled = false; }
  };
}
/** pratinjau paket ekstensi */
function pratinjauEkstensi(z) {
  const m = z.manifest, p = $('pratinjau');
  const cocok = m.keySama, baru = z.lebihBaru;
  p.innerHTML = `<h3>Paket ekstensi terdeteksi</h3>
    <dl>
      <dt>Versi paket</dt><dd><b>v${esc(m.versi)}</b> (terpasang v${esc(z.versiTerpasang)}) ${baru ? '<span class="lencana ok">lebih baru</span>' : z.sama ? '<span class="lencana">sama</span>' : '<span class="lencana awas">lebih lama</span>'}</dd>
      <dt>ID ekstensi</dt><dd>${cocok ? '<span class="lencana ok">cocok</span>' : '<span class="lencana galat">beda — jangan dipasang di folder ini</span>'}</dd>
      <dt>Struktur</dt><dd>${m.bersarang ? '<span class="lencana awas">manifest di dalam folder</span> — PASANG-UPDATE.bat tetap bisa menanganinya' : 'manifest.json di akar ZIP ✓'}</dd>
    </dl>
    <p class="ket">Kode ekstensi dipasang lewat <b>PASANG-UPDATE.bat</b> (lihat kartu "Update kode ekstensi" di bawah), bukan dari sini.</p>
    <div class="aksi">${z.dataNama ? '<button type="button" class="kedua" id="pvData">Impor data templat dari paket (' + esc(z.dataNama.split('/').pop()) + ')</button>' : ''}<button type="button" class="kedua" id="pvBatal">Tutup</button></div>`;
  p.hidden = false;
  $('pvBatal').onclick = tutupPratinjau;
  if (z.dataNama) $('pvData').onclick = async () => { try { await pratinjauData(await z.baca(z.dataNama), z.dataNama); } catch (e) { pesanIsi('Gagal: ' + (e.message || e), 'galat'); } };
}
async function prosesBerkas(f) {
  tutupPratinjau(); pesanIsi('Membaca ' + f.name + '…');
  try {
    if (f.size > 20 * 1024 * 1024) throw new Error('Berkas terlalu besar (maks 20 MB).');
    if (/\.zip$/i.test(f.name) || /zip/.test(f.type)) {
      const z = await analisisZip(await f.arrayBuffer());
      if (z.jenis === 'ekstensi') { pesanIsi(''); pratinjauEkstensi(z); tulisLog('info', 'update', 'Paket ekstensi v' + z.manifest.versi + ' diperiksa (ID ' + (z.manifest.keySama ? 'cocok' : 'beda') + ').'); return; }
      pesanIsi(''); await pratinjauData(await z.baca(z.dataNama), z.dataNama.split('/').pop());
    } else if (/\.(csv|json)$/i.test(f.name) || /csv|json/.test(f.type)) {
      pesanIsi(''); await pratinjauData(await f.text(), f.name);
    } else throw new Error('Jenis berkas tidak didukung. Pakai .csv atau .zip.');
  } catch (e) {
    pesanIsi('Gagal: ' + (e.message || e), 'galat');
    tulisLog('awas', 'update', 'Impor ' + f.name + ' gagal: ' + (e.message || e));
  }
}
const dz = $('dz');
dz.onclick = () => $('mdFile').click();
dz.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('mdFile').click(); } };
$('mdFile').addEventListener('change', () => { const f = $('mdFile').files[0]; if (f) prosesBerkas(f); $('mdFile').value = ''; });
['dragenter', 'dragover'].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.add('seret'); }));
dz.addEventListener('dragleave', (e) => { if (!dz.contains(e.relatedTarget)) dz.classList.remove('seret'); });
dz.addEventListener('drop', (e) => { e.preventDefault(); dz.classList.remove('seret'); const f = e.dataTransfer.files[0]; if (f) prosesBerkas(f); });
// cegah browser membuka berkas yang meleset dari zona tarik
['dragover', 'drop'].forEach((ev) => window.addEventListener(ev, (e) => { if (!dz.contains(e.target)) e.preventDefault(); }));

$('mdUnduh').onclick = async () => {
  const md = await dataAktif();
  unduh('master-data.csv', masterKeCsv(md));
};
$('mdPulihkan').onclick = async () => {
  if (!confirm('Pulihkan data templat ke versi sebelumnya?')) return;
  try { const v = await pulihkanMasterData(); await tampilStatusMaster(); pesanIsi('Dipulihkan ke versi ' + v + '.', 'ok'); } catch (e) { pesanIsi('Gagal: ' + (e.message || e), 'galat'); }
};
$('mdReset').onclick = async () => {
  if (!confirm('Kembalikan data templat ke bawaan ekstensi? (Data sekarang disimpan sebagai cadangan.)')) return;
  await hapusMasterData(); await tampilStatusMaster(); pesanIsi('Dikembalikan ke bawaan.', 'ok');
};
$('muatUlang').onclick = () => { tulisLog('info', 'update', 'Ekstensi dimuat ulang dari Pengaturan.'); chrome.runtime.sendMessage({ aksi: 'muatUlang' }); };

/* ---------- mulai ---------- */
let awal = location.hash.slice(1); if (!awal) { try { awal = localStorage.getItem('tabPengaturanPerawat'); } catch (e) {} }
muatSemua().then(() => bukaTab(awal));
tampilStatusMaster();
