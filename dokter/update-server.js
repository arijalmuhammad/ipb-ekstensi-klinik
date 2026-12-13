/* Pembaruan dari server cetak dengan satu klik: periksa, unduh, pasang, muat ulang.
 * Yang menjaga keamanan: alamat server klinik sendiri (HTTPS), sidik SHA-256 paket,
 * dan hanya pemegang kunci pengelola yang bisa mengunggah paket ke server itu.
 * Memakai pembaca ZIP dan pegangan folder dari perbarui.js (dimuat lebih dulu). */
(() => {
  const SERVER = 'https://cetak.unitkesehatan.workers.dev';
  const $ = id => document.getElementById(id);
  if (!$('svCek')) return;
  const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  const m = chrome.runtime.getManifest();
  let baru = null;

  const ket = (t, jenis) => { const e = $('svKet'); e.textContent = t; e.dataset.jenis = jenis || ''; };

  const sahBentuk = i => !!i && /^\d+\.\d+\.\d+$/.test(i.versi || '') && /^[0-9a-f]{64}$/.test(i.sha256 || '')
    && /^CCare-Klinik-\d+\.\d+\.\d+\.zip$/.test(i.berkas || '');

  /** Pegangan folder diminta lebih dulu, selagi klik pengguna masih berlaku
   *  (showDirectoryPicker menolak dipanggil setelah menunggu jaringan). */
  async function folder() {
    let h = null;
    try { h = await ambilFolder(); } catch (e) {}
    if (h && await izinTulis(h, true) && await cocokFolder(h, m)) return h;
    ket('Sekali saja: pilih folder ekstensi (c-care ekstensi) lalu Izinkan, supaya pembaruan berikutnya tidak bertanya lagi.');
    h = await showDirectoryPicker({ id: 'ccare-klinik', mode: 'readwrite' });
    if (!await cocokFolder(h, m)) throw new Error('bukan folder ekstensi ini — pilih folder yang berisi manifest.json-nya');
    await simpanFolder(h);
    return h;
  }

  async function cek() {
    $('svCek').disabled = true; ket('Menghubungi server…');
    try {
      const r = await fetch(SERVER + '/ccare-klinik-terbaru.json', { cache: 'no-store' });
      if (!r.ok) throw new Error('server menjawab ' + r.status);
      const i = await r.json();
      if (!sahBentuk(i)) throw new Error('keterangan paket di server tidak terbaca');
      if (bandingVersi(i.versi, m.version) <= 0) { baru = null; $('svPasang').hidden = true; ket('Sudah versi terbaru (' + m.version + ').', 'hijau'); return; }
      baru = i;
      ket('Versi ' + i.versi + ' tersedia' + (i.catatan ? ' — ' + i.catatan : '') + '. Memasang…', 'kuning');
      await pasang();   // satu klik: langsung pasang (folder diminta di dalamnya, hanya bila perlu)
    } catch (e) { baru = null; $('svPasang').hidden = true; ket('Gagal: ' + (e.message || e), 'merah'); }
    finally { $('svCek').disabled = false; }
  }

  async function pasang(h) {
    if (!baru) return;
    $('svPasang').disabled = true;
    try {
      if (!h) h = await folder();
      ket('Mengunduh…');
      const r = await fetch(SERVER + '/' + baru.berkas, { cache: 'no-store' });
      if (!r.ok) throw new Error('unduhan gagal (' + r.status + ')');
      const buf = await r.arrayBuffer();
      if (hex(await crypto.subtle.digest('SHA-256', buf)) !== baru.sha256) throw new Error('unduhan rusak, coba lagi');
      const berkas = rapikan(await bacaZip(buf)), p = periksaPaket(berkas, m);
      if (p.versi !== baru.versi || p.beda <= 0) throw new Error('isi paket tidak sesuai versinya');
      berkas.sort((a, b) => (a.nama === 'manifest.json') - (b.nama === 'manifest.json'));   // manifest terakhir: bila terputus, versi lama tetap tercatat
      await tulisBerkas(h, berkas, (n, s) => ket('Memasang ' + n + ' dari ' + s + '…'));
      ket('Terpasang. Ekstensi dimuat ulang…', 'hijau');
      setTimeout(() => chrome.runtime.reload(), 800);
    } catch (e) {
      const bebas = e.name === 'SecurityError' || e.name === 'NotAllowedError' || /user gesture|user activation/i.test(e.message || '');
      if (bebas && baru) { $('svPasang').hidden = false; $('svPasang').textContent = 'Pasang v' + baru.versi; ket('Tekan "Pasang v' + baru.versi + '" sekali lagi untuk memilih folder ekstensi.', 'kuning'); }
      else ket(e.name === 'AbortError' ? 'Dibatalkan — folder ekstensi belum dipilih, versi lama tetap dipakai. Tekan Perbarui lagi lalu pilih folder c-care ekstensi.' : 'Gagal: ' + (e.message || e), e.name === 'AbortError' ? 'kuning' : 'merah');
      $('svPasang').disabled = false;
    }
  }

  $('svCek').onclick = cek;
  $('svCek').textContent = 'Perbarui sekarang';
  $('svPasang').onclick = () => pasang();   // cadangan bila pemasangan tadi terputus
  $('svVersi').textContent = 'v' + m.version;
})();
