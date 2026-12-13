/* Pengaturan CCare Farmasi — tersimpan otomatis */
const BAWAAN = { aktif: true, interval: 3, notifSistem: true, bunyi: true, bunyiPilih: 'kapsul', volume: 80, ulang: 1, urutMenunggu: 'lama', isiOtomatis: true, petugasAkun: true, ttdPasienBuka: true, satuanOtomatis: true, jendelaSelesai: 30, ctrlS: true, statusSelesai: true, wtUrl: 'https://script.google.com/macros/s/AKfycbypKicgxKq-KVGtjf5jqjLon5en_IIwPb0JaxpcHH6L-6Q9cvxG9f2TLts8M_ToCyer/exec' };
const BUNYI = [
  { grup: 'Unik', id: 'kapsul', nama: 'Kapsul', ket: 'Dua nada naik, lembut' },
  { grup: 'Unik', id: 'apotek', nama: 'Apotek', ket: 'Marimba tiga nada' },
  { grup: 'Unik', id: 'panggil', nama: 'Panggil', ket: 'Cepat, mudah terdengar' },
  { grup: 'Unik', id: 'ding-dong', nama: 'Ding-dong', ket: 'Bel rumah' },
  { grup: 'Unik', id: 'lonceng', nama: 'Lonceng', ket: 'Satu dentang panjang' },
  { grup: 'Unik', id: 'kristal', nama: 'Kristal', ket: 'Akor berkilau' },
  { grup: 'Meme', id: 'meme-tetot', nama: 'Tetot!', ket: 'Bel kuis salah' },
  { grup: 'Meme', id: 'meme-tada', nama: 'Ta-da!', ket: 'Fanfare kemenangan' },
  { grup: 'Meme', id: 'meme-wah-wah', nama: 'Wah wah wah', ket: 'Trombon sedih' },
  { grup: 'Meme', id: 'meme-tung-tung', nama: 'Tung tung tung', ket: 'Kentongan sahur' },
  { grup: 'Meme', id: 'meme-kring', nama: 'Kring kring', ket: 'Bel sepeda' },
  { grup: 'Meme', id: 'meme-boing', nama: 'Boing', ket: 'Pegas kartun' },
  { grup: 'Sendiri', id: 'sendiri', nama: 'Suara sendiri', ket: 'File yang Anda unggah' }
];
const $ = (id) => document.getElementById(id);
const IKON_PUTAR = '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>';
let S = {};

const simpanTanda = (t = 'Tersimpan') => { $('statusSimpan').textContent = t; clearTimeout(simpanTanda.j); simpanTanda.j = setTimeout(() => { $('statusSimpan').textContent = ''; }, 1600); };
async function simpan(ubah) {
  const lama = (await chrome.storage.local.get('fSetelan')).fSetelan || {};
  S = Object.assign({}, BAWAAN, lama, ubah);
  await chrome.storage.local.set({ fSetelan: S });
  simpanTanda();
}

// ---------- tab ----------
const tabs = [...document.querySelectorAll('.tabs button')];
function pilihTab(nama) {
  tabs.forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === nama)));
  document.querySelectorAll('main section').forEach((s) => { s.hidden = s.id !== 'tab-' + nama; });
  history.replaceState(null, '', '#' + nama);
}
tabs.forEach((b) => b.addEventListener('click', () => pilihTab(b.dataset.tab)));

// ---------- isian ----------
const SAKELAR = ['aktif', 'notifSistem', 'bunyi', 'isiOtomatis', 'petugasAkun', 'ttdPasienBuka', 'satuanOtomatis', 'ctrlS', 'statusSelesai'];
const SEG = ['interval', 'urutMenunggu', 'ulang', 'jendelaSelesai'];
function tampilSeg(id) { $(id).querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(String(S[id]) === b.dataset.v))); }
function gambarBunyi() {
  const wadah = $('daftarBunyi'); wadah.replaceChildren();
  let grup = '';
  for (const b of BUNYI) {
    if (b.grup !== grup) { grup = b.grup; const h = document.createElement('h3'); h.textContent = grup === 'Unik' ? 'Bunyi unik' : grup === 'Meme' ? 'Bunyi meme' : 'Milik Anda'; wadah.append(h); }
    const lbl = document.createElement('label'); lbl.className = 'snd';
    const r = document.createElement('input'); r.type = 'radio'; r.name = 'bunyiPilih'; r.value = b.id; r.checked = S.bunyiPilih === b.id;
    r.addEventListener('change', () => { simpan({ bunyiPilih: b.id }); chrome.runtime.sendMessage({ jenis: 'ujiBunyi', nama: b.id }); });
    const nm = document.createElement('span'); nm.className = 'nm'; nm.innerHTML = '<b></b><small></small>'; nm.firstChild.textContent = b.nama; nm.lastChild.textContent = b.ket;
    const p = document.createElement('button'); p.type = 'button'; p.className = 'putar'; p.title = 'Dengar ' + b.nama; p.setAttribute('aria-label', 'Dengar ' + b.nama); p.innerHTML = IKON_PUTAR;
    p.addEventListener('click', (e) => { e.preventDefault(); chrome.runtime.sendMessage({ jenis: 'ujiBunyi', nama: b.id }); });
    lbl.append(r, nm, p); wadah.append(lbl);
  }
}
async function tampilSendiri() {
  const s = (await chrome.storage.local.get('bunyiSendiri')).bunyiSendiri;
  $('sendiriNama').textContent = s ? s.nama : 'Belum ada';
  $('sendiriInfo').textContent = s ? Math.round(s.ukuran / 1024) + ' KB' : '';
  $('sendiriHapus').hidden = !s;
  const r = document.querySelector('input[name=bunyiPilih][value=sendiri]'); if (r) r.disabled = !s;
}
async function tampilHp() {
  const m = (await chrome.storage.local.get('hpRm')).hpRm || {};
  $('jumlahHp').textContent = Object.keys(m).length + ' No. RM tercatat.';
}

async function muat() {
  S = Object.assign({}, BAWAAN, (await chrome.storage.local.get('fSetelan')).fSetelan || {});
  SAKELAR.forEach((k) => { $(k).checked = !!S[k]; });
  SEG.forEach(tampilSeg);
  $('volume').value = S.volume; $('volumeTeks').textContent = S.volume + '%';
  gambarBunyi(); tampilSendiri(); tampilHp();
  TEKS.forEach((k) => { $(k).value = S[k] || ''; });
}
SAKELAR.forEach((k) => $(k).addEventListener('change', () => simpan({ [k]: $(k).checked })));
const TEKS = ['wtUrl'];
TEKS.forEach((k) => $(k).addEventListener('change', () => simpan({ [k]: $(k).value.trim() })));
SEG.forEach((id) => $(id).addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  const v = id === 'urutMenunggu' ? b.dataset.v : +b.dataset.v;
  simpan({ [id]: v }).then(() => tampilSeg(id));
}));
$('volume').addEventListener('input', () => { $('volumeTeks').textContent = $('volume').value + '%'; });
$('volume').addEventListener('change', () => simpan({ volume: +$('volume').value }).then(() => chrome.runtime.sendMessage({ jenis: 'ujiBunyi' })));
$('sendiriPilih').addEventListener('click', () => $('sendiriFile').click());
$('sendiriFile').addEventListener('change', async () => {
  const f = $('sendiriFile').files[0]; $('sendiriFile').value = '';
  if (!f) return;
  if (!/^audio\//.test(f.type)) return simpanTanda('Bukan file suara');
  if (f.size > 2 * 1024 * 1024) return simpanTanda('Maks. 2 MB');
  const data = await new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(f); });
  await chrome.storage.local.set({ bunyiSendiri: { nama: f.name, ukuran: f.size, data } });
  await simpan({ bunyiPilih: 'sendiri' }); await muat();
  chrome.runtime.sendMessage({ jenis: 'ujiBunyi', nama: 'sendiri' });
});
$('sendiriHapus').addEventListener('click', async () => {
  await chrome.storage.local.remove('bunyiSendiri');
  if (S.bunyiPilih === 'sendiri') await simpan({ bunyiPilih: 'kapsul' });
  muat();
});
$('hapusHp').addEventListener('click', async () => { await chrome.storage.local.remove('hpRm'); tampilHp(); simpanTanda('Catatan No. HP dihapus'); });
$('muatUlang').addEventListener('click', () => chrome.runtime.reload());
chrome.storage.onChanged.addListener((c) => { if (c.fSetelan) muat(); });

// ---------- log ----------
let saring = 'semua';
const fmtW = (t) => new Date(t).toLocaleString('id-ID', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
async function tampilLog() {
  const semua = (await chrome.storage.local.get('fLog')).fLog || [];
  const daftar = semua.filter((x) => saring === 'semua' || x.j !== 'info').slice().reverse();
  $('logJumlah').textContent = semua.length + ' baris' + (saring === 'semua' ? '' : ' · ' + daftar.length + ' galat/peringatan');
  const tb = $('logIsi'); tb.replaceChildren();
  for (const x of daftar.slice(0, 300)) {
    const tr = document.createElement('tr');
    [[fmtW(x.t), 'w'], [x.j, 'lv lv-' + x.j], [x.s, ''], [x.p, ''], ['v' + x.v, '']].forEach(([v, k]) => { const td = document.createElement('td'); td.textContent = v; if (k) td.className = k; tr.append(td); });
    tb.append(tr);
  }
  if (!daftar.length) { const tr = document.createElement('tr'); const td = document.createElement('td'); td.colSpan = 5; td.className = 'ket'; td.textContent = 'Belum ada catatan.'; tr.append(td); tb.append(tr); }
}
$('logSaring').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; saring = b.dataset.v; $('logSaring').querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); tampilLog(); });
$('logSalin').addEventListener('click', async () => {
  const semua = (await chrome.storage.local.get('fLog')).fLog || [];
  const m = chrome.runtime.getManifest();
  const s = (await chrome.storage.local.get('fSetelan')).fSetelan || {};
  const kepala = ['CCare Farmasi v' + m.version + ' · ' + new Date().toLocaleString('id-ID'), navigator.userAgent.match(/(Windows[^;)]*|Mac OS X[^;)]*|Linux)/)?.[0] + ' · ' + (navigator.userAgent.match(/Chrome\/[\d.]+/) || [''])[0],
    'Setelan: ' + ['aktif', 'interval', 'bunyi', 'bunyiPilih', 'isiOtomatis', 'petugasAkun', 'ttdPasienBuka', 'satuanOtomatis', 'jendelaSelesai', 'ctrlS', 'statusSelesai'].map((k) => k + '=' + s[k]).join(', '), '---'];
  const teks = kepala.concat(semua.slice(-300).map((x) => fmtW(x.t) + ' [' + x.j + '] ' + x.s + ': ' + x.p)).join('\n');
  await navigator.clipboard.writeText(teks); simpanTanda('Log disalin (' + Math.min(300, semua.length) + ' baris)');
});
$('logHapus').addEventListener('click', async () => { await chrome.storage.local.remove('fLog'); tampilLog(); simpanTanda('Log dihapus'); });
chrome.storage.onChanged.addListener((c) => { if (c.fLog && !document.getElementById('tab-log').hidden) tampilLog(); });
tabs.forEach((b) => b.addEventListener('click', () => { if (b.dataset.tab === 'log') tampilLog(); }));
if (location.hash === '#log') tampilLog();

$('versi').textContent = 'v' + chrome.runtime.getManifest().version;
pilihTab((location.hash || '#pantau').slice(1).replace(/[^a-z]/g, '') || 'pantau');
muat();
