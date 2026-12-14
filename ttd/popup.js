const $ = (id) => document.getElementById(id);
const NAMA = { perawat: 'Perawat', farmasi: 'Farmasi', fo: 'Front Office', dokter: 'Dokter', atlm: 'ATLM' };
const POPUP = { perawat: '../perawat/popup.html', farmasi: '../farmasi/popup.html' };
const kirim = (m) => chrome.runtime.sendMessage(m);
const pesan = (t) => { $('pesan').textContent = t || ''; };
function status(id, kelas, teks) { const el = $(id); el.className = 'status ' + kelas; el.querySelector('span').textContent = teks; }

async function muat() {
  const { peran, ttdRelay, ttdMode } = await chrome.storage.local.get(['peran', 'ttdRelay', 'ttdMode']);
  tandaMode(ttdMode);
  $('judul').textContent = 'CCare Klinik · ' + (NAMA[peran] || '—');
  $('kotakMcu').hidden = peran !== 'dokter';
  $('kotakFo').hidden = peran !== 'fo';
  $('kotakScan').hidden = peran !== 'dokter';
  $('bukaScan').onclick = () => { location.href = '../dokter/scan.html'; };
  const ATUR = { dokter: '../pengaturan.html', fo: '../pengaturan.html' };   // FO belum punya modul sendiri: pakai pengaturan bersama
  if (ATUR[peran]) { $('atur').hidden = false; $('atur').onclick = () => { chrome.tabs.create({ url: chrome.runtime.getURL(ATUR[peran]) }); window.close(); }; }
  if (POPUP[peran]) { $('kembali').hidden = false; $('kembali').onclick = () => { location.href = POPUP[peran]; }; }
  $('relay').value = ttdRelay || '';
  const info = await kirim({ ttd: 'info' });
  $('tautan').value = info.tautan || '';
  gambarQr(info.tautan || '');
  if (!info.relay) { status('stRelay', 'kuning', 'Relay belum diatur'); status('stTablet', '', 'Tablet: —'); return; }
  const r = await kirim({ ttd: 'status' });
  if (!r.ok) { status('stRelay', 'kuning', r.pesan || 'Relay tidak menjawab'); status('stTablet', '', 'Tablet: —'); return; }
  status('stRelay', 'hijau', 'Relay terhubung');
  if (!r.tablet) status('stTablet', '', 'Belum ada tablet tersambung');
  else if (r.tablet.aktif) status('stTablet', 'hijau', 'Tablet siap menerima TTD');
  else status('stTablet', 'kuning', 'Tablet terakhir terlihat ' + new Date(r.tablet.w).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }));
}

/* Saat form dibuka di PC: Tunggu klik (bawaan sejak v3.8.11) atau Otomatis — per PC */
function tandaMode(m) { $('modeOto').setAttribute('aria-pressed', String(m === 'otomatis')); $('modeKlik').setAttribute('aria-pressed', String(m !== 'otomatis')); }
['modeOto', 'modeKlik'].forEach((id) => { $(id).onclick = async () => { const m = id === 'modeKlik' ? 'klik' : 'otomatis'; await chrome.storage.local.set({ ttdMode: m }); tandaMode(m); pesan(m === 'klik' ? 'Form dikirim saat tombol Kirim ke tablet diklik.' : 'Form langsung tampil di tablet saat dibuka.'); }; });

function gambarQr(tautan) {
  const kotak = $('qr');
  if (!tautan) { kotak.innerHTML = '<span id="qrKet" class="catatan">Relay belum diatur</span>'; return; }
  const q = qrcode(0, 'M'); q.addData(tautan); q.make();
  kotak.innerHTML = q.createImgTag(4, 0, 'Kode QR untuk menyambungkan tablet');
  const img = kotak.querySelector('img');
  img.style.cssText = 'width:164px;height:164px;image-rendering:pixelated';
}

$('salin').onclick = async () => { if (!$('tautan').value) return pesan('Atur relay dulu.'); await navigator.clipboard.writeText($('tautan').value); pesan('Tautan tersalin.'); };
$('lepas').onclick = async () => { const r = await kirim({ ttd: 'lepas' }); pesan(r.ok ? 'Tablet dilepas. Tablet lain bisa tersambung.' : (r.pesan || 'Gagal')); muat(); };
$('tokenBaru').onclick = async () => {
  if (!confirm('Buat token baru? Tablet yang tersambung harus ditempel ulang tautannya.')) return;
  const r = await kirim({ ttd: 'tokenBaru' }); pesan(r.ok ? 'Token baru dibuat — salin & tempel ulang di tablet.' : 'Gagal'); muat();
};
$('simpanRelay').onclick = async () => { const r = await kirim({ ttd: 'aturRelay', relay: $('relay').value }); pesan(r.ok ? 'Relay tersimpan' + (r.v ? ' (versi ' + r.v + ')' : '') + '.' : (r.pesan || 'Relay tidak menjawab')); muat(); };
$('ganti').onclick = () => { location.href = '../peran.html'; };
muat();
