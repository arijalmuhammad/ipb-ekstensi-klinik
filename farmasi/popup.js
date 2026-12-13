/* Balon ekstensi: sakelar Aktif/Mati, pengaturan, status satu baris */
const $ = (id) => document.getElementById(id);

async function tampil() {
  const d = await chrome.storage.local.get(['fSetelan', 'akun']);
  const aktif = !d.fSetelan || d.fSetelan.aktif !== false;
  $('sakelar').setAttribute('aria-checked', String(aktif));
  $('teks').textContent = aktif ? 'Aktif' : 'Mati';
  $('sub').textContent = d.akun || 'Pemberian Obat';
  $('titik').className = '';
  if (!aktif) { $('statusTeks').textContent = 'Mati — semua fitur berhenti'; return; }
  const st = await chrome.runtime.sendMessage({ jenis: 'status' }).catch(() => null);
  if (!st || !st.tabDaftar) { $('statusTeks').textContent = 'Buka C-CARE → Pemberian Obat untuk memantau'; return; }
  $('titik').className = 'ok';
  $('statusTeks').replaceChildren();
  if (st.jumlah) { const b = document.createElement('b'); b.textContent = st.jumlah; $('statusTeks').append(b, ' pasien Menunggu Obat · memantau'); }
  else $('statusTeks').textContent = 'Memantau · tidak ada yang menunggu';
}
$('sakelar').addEventListener('click', async () => {
  const lama = (await chrome.storage.local.get('fSetelan')).fSetelan || {};
  await chrome.storage.local.set({ fSetelan: Object.assign({}, lama, { aktif: lama.aktif === false }) });
  tampil();
});
$('atur').addEventListener('click', () => chrome.tabs.create({ url: chrome.runtime.getURL('pengaturan.html') }));
tampil();
