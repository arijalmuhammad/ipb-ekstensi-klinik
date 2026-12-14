/* CCare Klinik · kartu "Operan SBAR" di Pengaturan → C-CARE (Perawat & Dokter).
 * Alamat Apps Script disimpan di chrome.storage.sync (ikut akun Chrome), tidak ditulis di kode atau repo. */
(() => {
  const tab = document.getElementById('tab-ccare');
  if (!tab || document.getElementById('kartuSbar')) return;
  tab.querySelector(':scope > .kosong-tab')?.remove();
  tab.insertAdjacentHTML('beforeend', `
    <div class="kartu" id="kartuSbar">
      <div class="kk"><h2>Operan SBAR</h2><p>Tombol <b>SBAR</b> di kapsul kanan bawah C-CARE menyusun operan Situation, Background, Assessment, Recommendation lalu mengirimnya ke Google Sheet lewat Apps Script.</p></div>
      <div class="baris"><div class="t g2">
        <div class="fld"><label for="sbarUrl">URL web app Apps Script</label><input type="url" id="sbarUrl" autocomplete="off" spellcheck="false" placeholder="https://script.google.com/macros/s/…/exec">
          <small class="ket">Apps Script: Deploy → Manage deployments → salin URL berakhiran /exec. Tersimpan di akun Chrome ini.</small></div>
        <div class="fld"><label for="sbarDokter">Nama dokter bawaan</label><input type="text" id="sbarDokter" maxlength="60" placeholder="mis. dr. Nama Dokter">
          <small class="ket">Dipakai sebagai Pemberi instruksi bila nama dokter tidak terbaca dari halaman.</small></div></div></div>
      <div class="baris"><div class="t"><b>Cache data pasien</b><span>Pasien yang pernah tampil di C-CARE diingat 24 jam di komputer ini untuk isi otomatis.</span></div>
        <button type="button" class="kedua" id="sbarHapus">Hapus cache</button></div>
    </div>`);
  const $ = (id) => document.getElementById(id);
  const tanda = (t, galat) => { const e = $('statusSimpan'); if (!e) return; e.textContent = t; e.style.color = galat ? 'var(--merah)' : ''; clearTimeout(tanda.j); tanda.j = setTimeout(() => { e.textContent = ''; e.style.color = ''; }, 2400); };
  chrome.storage.sync.get({ sbarUrl: '', sbarDokter: '' }, (v) => { $('sbarUrl').value = v.sbarUrl; $('sbarDokter').value = v.sbarDokter; });
  $('sbarUrl').addEventListener('change', () => {
    const u = $('sbarUrl').value.trim();
    if (u && !/^https:\/\/script\.google\.com\/.+\/exec$/.test(u)) { $('sbarUrl').setAttribute('aria-invalid', 'true'); tanda('Alamat harus diawali https://script.google.com/ dan berakhiran /exec', true); return; }
    $('sbarUrl').removeAttribute('aria-invalid');
    chrome.storage.sync.set({ sbarUrl: u }, () => tanda('Tersimpan'));
  });
  $('sbarDokter').addEventListener('change', () => chrome.storage.sync.set({ sbarDokter: $('sbarDokter').value.trim() }, () => tanda('Tersimpan')));
  $('sbarHapus').addEventListener('click', () => chrome.storage.local.remove('sbarPasien', () => tanda('Cache data pasien SBAR dihapus')));
})();
