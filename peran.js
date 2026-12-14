/* Pemilih profesi: simpan "peran", minta service worker memasang skrip peran itu, lalu buka balon peran tsb. */
const POPUP = { perawat: 'balon.html', farmasi: 'balon.html', fo: 'balon.html', dokter: 'balon.html', atlm: 'balon.html', bidan: 'balon.html', gizi: 'balon.html' };
const NAMA = { perawat: 'Perawat', farmasi: 'Farmasi', fo: 'Front Office', dokter: 'Dokter', atlm: 'ATLM', bidan: 'Bidan', gizi: 'Nutrisionis' };
const diTab = !!new URLSearchParams(location.search).get('tab') || window.innerWidth > 600;   // innerWidth: popup di AlvisyaLabs Klinik ada di dalam jendela besar
if (diTab) document.body.classList.add('tab');   // dibuka sebagai tab: lebar penuh, bukan 400 px popup
const tombol = [...document.querySelectorAll('.peran')];

/* Dokter tersembunyi: tampil bila komputer ini sudah Dokter atau sudah dibuka dengan kode (ketuk logo 5x).
   shortcut: hanya menghalangi pengguna biasa; kode ekstensi tetap terbaca di zip. */
const KODE_HASH = '3b84cbb155c6cedf3d02743d2dafa931a4a94c9bd455424ca4170e209ec56dad';   // SHA-256 kode; nilainya di Drive Alvisya/Rahasia
const dokterBtn = document.querySelector('[data-peran="dokter"]');
let ketuk = 0, jedaKetuk;
document.getElementById('logo').addEventListener('click', () => {
  clearTimeout(jedaKetuk); jedaKetuk = setTimeout(() => { ketuk = 0; }, 2000);
  if (++ketuk >= 5 && dokterBtn.hidden) { document.getElementById('kotakKode').hidden = false; document.getElementById('kode').focus(); }
});
document.getElementById('kotakKode').addEventListener('submit', async (e) => {
  e.preventDefault();
  const isi = new TextEncoder().encode(document.getElementById('kode').value.trim());
  const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', isi))].map((b) => b.toString(16).padStart(2, '0')).join('');
  if (hash !== KODE_HASH) { document.getElementById('kodePesan').textContent = 'Kode salah.'; return; }
  await chrome.storage.local.set({ dokterBuka: true });
  document.getElementById('kotakKode').hidden = true;
  dokterBtn.hidden = false;
});

async function tandai() {
  const { peran, dokterBuka } = await chrome.storage.local.get(['peran', 'dokterBuka']);
  dokterBtn.hidden = !(dokterBuka || peran === 'dokter');
  tombol.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.peran === peran)));
  return peran;
}
tombol.forEach((b) => {   // gerak ubin mengikuti tetikus
  b.addEventListener('mousemove', (e) => {
    const r = b.getBoundingClientRect(), dx = (e.clientX - r.left) / r.width - 0.5, dy = (e.clientY - r.top) / r.height - 0.5;
    b.style.cssText = `--rx:${(-dy * 10).toFixed(1)}deg;--ry:${(dx * 10).toFixed(1)}deg;--ix:${(dx * 8).toFixed(1)}px;--iy:${(dy * 8).toFixed(1)}px`;
  });
  b.addEventListener('mouseleave', () => { b.style.cssText = ''; });
});
tombol.forEach((b) => b.addEventListener('click', async () => {
  const peran = b.dataset.peran;
  await chrome.storage.local.set({ peran });
  await chrome.runtime.sendMessage({ hub: 'peran' });
  await tandai();
  if (diTab) {
    document.getElementById('lanjut').hidden = false;
    document.getElementById('lanjutTeks').textContent = 'Profesi: ' + NAMA[peran] + '. Muat ulang tab C-CARE yang sudah terbuka.';
  } else location.href = POPUP[peran];
}));
tandai();
