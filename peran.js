/* Pemilih profesi: simpan "peran", minta service worker memasang skrip peran itu, lalu buka balon peran tsb. */
const POPUP = { perawat: 'balon.html', farmasi: 'balon.html', fo: 'balon.html', dokter: 'balon.html', atlm: 'balon.html' };
const NAMA = { perawat: 'Perawat', farmasi: 'Farmasi', fo: 'Front Office', dokter: 'Dokter', atlm: 'ATLM' };
const diTab = !!new URLSearchParams(location.search).get('tab') || window.innerWidth > 600;   // innerWidth: popup di AlvisyaLabs Klinik ada di dalam jendela besar
if (diTab) document.body.classList.add('tab');   // dibuka sebagai tab: lebar penuh, bukan 400 px popup
const tombol = [...document.querySelectorAll('.peran')];

async function tandai() {
  const { peran } = await chrome.storage.local.get('peran');
  tombol.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.peran === peran)));
  return peran;
}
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
