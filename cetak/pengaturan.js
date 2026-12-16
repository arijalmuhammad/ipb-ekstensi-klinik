/* CCare Klinik — halaman Pengaturan Cetak. Data lokasi disimpan di server agar sama di semua komputer;
 * halaman ini hanya tampilan dan tombolnya. Kunci cetak & alamat server sama dengan cetak/latar.js.
 * Pos Cetak = komputer yang dicolok printer; pengirim = komputer lain (popup C-CARE, Ctrl+P "Kirim ke ..."). */
(() => {
  const SERVER = 'https://cetak.unitkesehatan.workers.dev';
  const KUNCI = 'IPB123';
  const LOKAL = '__lokal';
  const $ = (i) => document.getElementById(i);
  const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const jam = (t) => { try { return new Date(t).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; } };
  let grup = '', lokasi = [], terhubung = false;

  async function hitungGrup() {
    const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('unitkesehatan-ipb|grup|' + KUNCI));
    grup = [...new Uint8Array(h)].map((x) => x.toString(16).padStart(2, '0')).join('');
  }
  async function api(jalur, opsi) {
    const r = await fetch(SERVER + jalur, { cache: 'no-store', signal: AbortSignal.timeout(60000), ...opsi });
    const j = await r.json().catch(() => null);
    if (!j) throw new Error('Server tidak menjawab (' + r.status + ').');
    if (!j.ok) throw new Error((j.error && j.error.message) || 'Server menolak.');
    return j.data;
  }
  const kunciPengelola = () => $('kp').value.trim();
  const simpanKunci = () => chrome.storage.local.set({ cetakPengelola: kunciPengelola() });
  function unduh(isi, nama) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([isi], { type: 'application/octet-stream' })); a.download = nama;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  }
  /** Pemasang dari berkas bawaan ekstensi; lokasi & token Pos diisikan ke baris set "..." di awal BAT. */
  async function buatBat(berkas, lok, token, peran) {
    let isi = await fetch(chrome.runtime.getURL('cetak/' + berkas)).then((r) => r.text());
    if (peran) isi = isi.replace('set "CJ_PERAN=pos"', 'set "CJ_PERAN=' + peran + '"');
    if (lok) isi = isi.replace('set "LOKASI="', 'set "LOKASI=' + encodeURIComponent(lok).replace(/%/g, '%%') + '"');   // %% = persen harfiah di .bat
    if (token) isi = isi.replace('set "TOKEN="', 'set "TOKEN=' + token + '"');
    return isi;
  }
  /** Satu halaman PDF polos (ASCII) untuk uji cetak, tanpa pustaka. */
  function pdfUji(baris) {
    const aman = (s) => s.replace(/[^\x20-\x7e]/g, '?').replace(/[\\()]/g, (m) => '\\' + m);
    const isi = 'BT /F1 22 Tf 72 770 Td (' + aman(baris[0]) + ') Tj /F1 12 Tf 0 -30 Td (' + aman(baris[1]) + ') Tj 0 -18 Td (' + aman(baris[2]) + ') Tj ET';
    const obj = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
      '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>', '<< /Length ' + isi.length + ' >>\nstream\n' + isi + '\nendstream'];
    let s = '%PDF-1.4\n'; const off = [];
    obj.forEach((o, i) => { off.push(s.length); s += (i + 1) + ' 0 obj\n' + o + '\nendobj\n'; });
    const x = s.length;
    s += 'xref\n0 ' + (obj.length + 1) + '\n0000000000 65535 f \n' + off.map((o) => String(o).padStart(10, '0') + ' 00000 n \n').join('') +
      'trailer\n<< /Size ' + (obj.length + 1) + ' /Root 1 0 R >>\nstartxref\n' + x + '\n%%EOF\n';
    return btoa(s);
  }

  function isiPilihan() {
    const opsi = lokasi.map((x) => '<option value="' + esc(x.nama) + '">' + esc(x.nama) + (x.online ? '' : ' (mati)') + '</option>').join('');
    const b = $('bawaan'), t = $('tujuanDok'), lamaT = t.value;
    b.innerHTML = '<option value="' + LOKAL + '">Printer komputer ini</option>' + (opsi ? '<optgroup label="Pos Cetak (lewat internet)">' + opsi + '</optgroup>' : '');
    t.innerHTML = opsi || '<option value="">Belum ada lokasi — tambahkan di bagian 1</option>';
    if (lamaT && lokasi.some((x) => x.nama === lamaT)) t.value = lamaT;
    chrome.storage.local.get('cetakPrinter').then(({ cetakPrinter = LOKAL }) => {
      b.value = [...b.options].some((o) => o.value === cetakPrinter) ? cetakPrinter : LOKAL;
    });
    $('kirimDok').disabled = !lokasi.length;
  }
  /** Peran komputer ini: Pos Cetak hanya bila waktu pendaftaran Pos di server sama dengan yang dicatat saat dijadikan Pos di sini. */
  async function keadaan() {
    const { cetakPos = null, cetakPasangSini = '' } = await chrome.storage.local.get(['cetakPos', 'cetakPasangSini']);
    if (!terhubung) return { peran: 'memuat' };
    const x = cetakPos && lokasi.find((l) => l.nama === cetakPos.nama);
    if (x && x.pos_utc && x.pos_utc === cetakPos.pos_utc) return { peran: 'pos', nama: x.nama, x };
    if (cetakPos || cetakPasangSini) return { peran: 'dipindah', nama: cetakPos ? cetakPos.nama : cetakPasangSini };   // cetakPasangSini: versi 1.x/2.0.0
    return { peran: 'pengirim' };
  }
  function tombol(teks, kelas, aksi) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'tbt ' + kelas; b.textContent = teks; b.onclick = () => aksi(b); return b;
  }
  async function tampilSini(k) {
    const kartu = document.querySelector('.sini'), aksi = $('siniAksi');
    kartu.dataset.peran = k.peran; aksi.innerHTML = '';
    if (k.peran === 'memuat') { $('siniJudul').textContent = terhubung ? 'Memuat…' : 'Server tidak terjangkau'; $('siniKet').textContent = ''; return; }
    if (k.peran === 'pos') {
      $('siniJudul').textContent = 'Pos Cetak · ' + k.nama;
      $('siniKet').textContent = k.x.online ? 'Siap. Surat untuk ' + k.nama + ' dicetak di printer komputer ini.'
        : 'Pos Cetak belum menyala. Klik 2× PASANG-POS-CETAK.bat di folder Unduhan, atau nyalakan ulang komputer.';
      aksi.append(tombol('Uji cetak', 'kedua', (b) => uji(k.nama, b)), tombol('Pasang ulang', 'kedua', () => jadikan(k.nama)), tombol('Berhenti jadi Pos Cetak', 'bahaya', () => lepas(k.nama)));
    } else if (k.peran === 'dipindah') {
      $('siniJudul').textContent = 'Bukan Pos Cetak lagi';
      $('siniKet').textContent = 'Pos Cetak ' + k.nama + ' sekarang di komputer lain atau sudah dilepas. Bersihkan agar Pos tidak menyala lagi saat komputer ini menyala.';
      aksi.append(tombol('Bersihkan komputer ini', 'kedua', () => bersihkan()));
    } else {
      $('siniJudul').textContent = 'Komputer pengirim';
      $('siniKet').textContent = 'Mengirim surat ke Pos Cetak. Komputer ini dicolok printer dan harus menerima surat? Pilih lokasinya lalu jadikan Pos Cetak.';
      const s = document.createElement('select'); s.setAttribute('aria-label', 'Lokasi Pos Cetak');
      s.innerHTML = lokasi.map((x) => '<option value="' + esc(x.nama) + '">' + esc(x.nama) + (x.pos_utc ? ' (pindahkan ke sini)' : '') + '</option>').join('');
      if (!lokasi.length) s.innerHTML = '<option value="">Belum ada lokasi</option>';
      aksi.append(s, tombol('Jadikan Pos Cetak', '', () => s.value && jadikan(s.value)));
    }
  }
  async function tampilDaftar() {
    const k = await keadaan();
    tampilSini(k);
    $('daftar').innerHTML = lokasi.length ? lokasi.map((x, i) => {
      const sini = k.peran === 'pos' && k.nama === x.nama;
      return '<tr><td class="no">' + (i + 1) + '</td><td><b>' + esc(x.nama) + '</b></td>' +
        '<td><span class="titik' + (x.online ? ' on' : '') + '"></span>' + (x.online ? 'Siap' : x.pos_utc ? 'Mati' : 'Belum ada') +
          (!x.pos_utc && x.online ? '<span class="sub">Pos lama — pasang ulang</span>' : '') + '</td>' +
        '<td class="redup">' + (x.terakhir_utc ? jam(x.terakhir_utc) : 'belum pernah') + '</td>' +
        '<td>' + (sini ? '<span class="lencana sini">Pos Cetak di sini</span>' : '<span class="redup">—</span>') + '</td>' +
        '<td class="aksi"><button class="tbt kedua kecil" type="button" data-pasang="' + esc(x.nama) + '">' + (sini ? 'Pasang ulang' : x.pos_utc ? 'Pindahkan Pos ke sini' : 'Jadikan Pos Cetak di sini') + '</button>' +
        '<button class="tbt kedua kecil" type="button" data-uji="' + esc(x.nama) + '">Uji cetak</button>' +
        '<button class="tbt bahaya kecil" type="button" data-hapus="' + esc(x.nama) + '">Hapus</button></td></tr>';
    }).join('') : '<tr><td colspan="6" class="redup">Belum ada lokasi. Tambahkan di bawah, mis. Ruang Tindakan.</td></tr>';
    $('daftar').querySelectorAll('[data-hapus]').forEach((b) => { b.onclick = () => hapus(b.dataset.hapus); });
    $('daftar').querySelectorAll('[data-pasang]').forEach((b) => { b.onclick = () => jadikan(b.dataset.pasang); });
    $('daftar').querySelectorAll('[data-uji]').forEach((b) => { b.onclick = () => uji(b.dataset.uji, b); });
  }
  const pesanSini = (galat, hasil) => { $('gSini').textContent = galat || ''; $('hSiniHasil').textContent = hasil || ''; $('hSini').scrollIntoView({ block: 'nearest' }); };
  /** Jadikan / pindahkan Pos Cetak lokasi itu ke komputer ini (juga untuk menukar: Pos lokasi lain di komputer ini dilepas dulu). */
  async function jadikan(lok) {
    const k = await keadaan(), x = lokasi.find((l) => l.nama === lok) || {};
    if (!kunciPengelola()) { pesanSini('Isi kunci pengelola di bagian 6.'); return; }
    const lain = k.peran === 'pos' && k.nama !== lok;
    if (lain && !confirm('Komputer ini sekarang Pos Cetak "' + k.nama + '".\n\nJadikan Pos Cetak "' + lok + '"? Pos "' + k.nama + '" dilepas dan tidak menerima surat sampai ada komputer lain yang dijadikan Pos-nya.')) return;
    if (!lain && x.pos_utc && !(k.peran === 'pos' && k.nama === lok) && !confirm('Pos Cetak "' + lok + '" sekarang ada di komputer lain.\n\nPindahkan ke komputer ini? Komputer lama langsung berhenti menerima surat.')) return;
    pesanSini();
    try {
      if (lain) await api('/api/pos?grup=' + grup + '&nama=' + encodeURIComponent(k.nama), { method: 'DELETE', headers: { 'x-unggah': kunciPengelola() } });
      const d = await api('/api/pos', { method: 'POST', headers: { 'content-type': 'application/json', 'x-unggah': kunciPengelola() }, body: JSON.stringify({ grup, nama: lok }) });
      unduh(await buatBat('PASANG-POS-CETAK.bat', lok, d.token), 'PASANG-POS-CETAK.bat');
      simpanKunci();
      await chrome.storage.local.set({ cetakPos: { nama: lok, pos_utc: d.pos_utc } }); await chrome.storage.local.remove('cetakPasangSini');
      pesanSini('', 'Terunduh: PASANG-POS-CETAK.bat untuk "' + lok + '". Klik 2× berkas itu di folder Unduhan (bila Chrome bertanya, pilih Simpan). Ikon bulat hijau Pos Cetak ' + lok + ' muncul di dekat jam, lalu klik Uji cetak untuk memastikan kertas keluar.');
    } catch (e) { pesanSini(e.message); }
    muat();
  }
  async function lepas(lok) {
    if (!confirm('Komputer ini berhenti menjadi Pos Cetak "' + lok + '".\n\nSurat untuk ' + lok + ' tidak dicetak di mana pun sampai ada komputer lain yang dijadikan Pos-nya. Lanjutkan?')) return;
    if (!kunciPengelola()) { pesanSini('Isi kunci pengelola di bagian 6.'); return; }
    try {
      await api('/api/pos?grup=' + grup + '&nama=' + encodeURIComponent(lok), { method: 'DELETE', headers: { 'x-unggah': kunciPengelola() } });
      await bersihkan('Pos Cetak ' + lok + ' dilepas. ');
    } catch (e) { pesanSini(e.message); }
    muat();
  }
  async function bersihkan(awal = '') {
    unduh(await buatBat('PASANG-POS-CETAK.bat', '', '', 'hapus'), 'LEPAS-POS-CETAK.bat');
    await chrome.storage.local.remove(['cetakPos', 'cetakPasangSini']);
    pesanSini('', awal + 'Terunduh: LEPAS-POS-CETAK.bat. Klik 2× di folder Unduhan untuk menutup jendela Pos Cetak dan menghapus pintasannya. Komputer ini kembali menjadi komputer pengirim.');
    muat();
  }
  async function uji(lok, b) {
    b.disabled = true; $('hPasang').textContent = 'Mengirim halaman uji ke ' + lok + '…';
    const w = new Date().toLocaleString('id-ID');
    try {
      const r = await chrome.runtime.sendMessage({ cetak: 'kirim', printer: lok, judul: 'Uji cetak',
        pdf: pdfUji(['Uji cetak - ' + lok, 'Dikirim ' + w + ' dari ekstensi CCare Klinik.', 'Bila kertas ini keluar, Pos Cetak ' + lok + ' siap dipakai.']) });
      if (!r || !r.ok) throw new Error(r ? r.galat : 'Ekstensi baru diperbarui. Tutup dan buka lagi halaman ini.');
      $('hPasang').textContent = r.data.status === 'selesai' ? 'Halaman uji dicetak di ' + lok + '. Cek kertasnya di printer.'
        : r.data.status === 'gagal' ? 'Pos Cetak ' + lok + ' gagal mencetak: ' + (r.data.pesan || 'tanpa keterangan')
        : r.data.online === false ? 'Pos Cetak ' + lok + ' sedang mati. Halaman uji tercetak bila dinyalakan dalam 10 menit.' : 'Halaman uji terkirim ke ' + lok + '.';
    } catch (e) { $('hPasang').textContent = 'Uji cetak gagal: ' + e.message; }
    b.disabled = false;
  }
  async function pasangCtrlP() {
    unduh(await buatBat('PASANG-CTRL-P.bat'), 'PASANG-CTRL-P.bat');
    await chrome.storage.local.set({ cetakCtrlP: true });
    $('hCtrl').textContent = 'Terunduh: PASANG-CTRL-P.bat. Klik 2× di folder Unduhan dan pilih Yes. Setelah itu Ctrl+P di program mana pun punya printer: ' +
      (lokasi.map((x) => 'Kirim ke ' + x.nama).join(', ') || 'Kirim ke <lokasi>') + '.';
  }
  /** Dokumen apa pun yang sudah disimpan sebagai PDF, dikirim tersandi lewat jalur cetak yang sama dengan surat sakit. */
  async function kirimDokumen() {
    const f = $('berkas').files[0], tujuan = $('tujuanDok').value, btn = $('kirimDok');
    $('gDok').textContent = ''; $('hDokHasil').textContent = '';
    if (!f) { $('gDok').textContent = 'Pilih berkas PDF dulu.'; $('berkas').focus(); return; }
    if (!/\.pdf$/i.test(f.name) && f.type !== 'application/pdf') { $('gDok').textContent = 'Hanya berkas PDF. Simpan dokumennya sebagai PDF dulu (Ctrl+P › Simpan sebagai PDF).'; return; }
    if (f.size > 1_250_000) { $('gDok').textContent = 'Berkas ' + (f.size / 1048576).toFixed(1) + ' MB terlalu besar (maks. 1,2 MB). Bagi jadi beberapa PDF, atau kurangi gambar.'; return; }
    if (!tujuan) return;
    btn.disabled = true; btn.textContent = 'Mengirim…';
    try {
      const b64 = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).slice(String(r.result).indexOf(',') + 1)); r.onerror = no; r.readAsDataURL(f); });
      const r = await chrome.runtime.sendMessage({ cetak: 'kirim', printer: tujuan, judul: f.name, pdf: b64 });
      if (!r || !r.ok) throw new Error(r ? r.galat : 'Ekstensi baru diperbarui. Tutup dan buka lagi halaman ini.');
      if (r.data.status === 'gagal') throw new Error('Komputer printer gagal mencetak: ' + (r.data.pesan || 'tanpa keterangan'));
      $('hDokHasil').textContent = r.data.status === 'selesai' ? '"' + f.name + '" dicetak di ' + tujuan + '.'
        : r.data.online === false ? 'Printer ' + tujuan + ' sedang mati. "' + f.name + '" tercetak bila dinyalakan dalam 10 menit.' : '"' + f.name + '" terkirim ke ' + tujuan + '.';
      $('berkas').value = '';
    } catch (e) { $('gDok').textContent = e.message; }
    finally { btn.disabled = false; btn.textContent = 'Kirim ke printer'; }
  }
  async function muat() {
    try {
      lokasi = await api('/api/lokasi?grup=' + grup); terhubung = true;
      $('koneksi').textContent = 'Terhubung'; $('koneksi').className = 'lencana ok';
      $('segar').textContent = 'diperbarui ' + new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    } catch (e) {
      terhubung = false; $('koneksi').textContent = 'Terputus'; $('koneksi').className = 'lencana no';
      $('gLokasi').textContent = 'Server tidak terjangkau: ' + e.message;
    }
    tampilDaftar(); isiPilihan();
  }
  async function tambah() {
    const nm = $('nb').value.trim();
    if (!nm) { $('nb').focus(); return; }
    if (!kunciPengelola()) { $('gLokasi').textContent = 'Isi kunci pengelola di bagian 6.'; return; }
    try {
      await api('/api/lokasi', { method: 'POST', headers: { 'content-type': 'application/json', 'x-unggah': kunciPengelola() }, body: JSON.stringify({ grup, nama: nm }) });
      $('nb').value = ''; $('gLokasi').textContent = ''; simpanKunci();
    } catch (e) { $('gLokasi').textContent = e.message; }
    muat();
  }
  async function hapus(nm) {
    if (!confirm('Hapus lokasi "' + nm + '"? Pos Cetak di lokasi itu berhenti menerima surat.')) return;
    try {
      await api('/api/lokasi?grup=' + grup + '&nama=' + encodeURIComponent(nm), { method: 'DELETE', headers: { 'x-unggah': kunciPengelola() } });
      $('gLokasi').textContent = ''; simpanKunci();
    } catch (e) { $('gLokasi').textContent = e.message; }
    muat();
  }

  /* Tab Printer (v3.0.2): satu halaman tanpa sub-tab, urut seperti desain A —
     Komputer ini (peran · tujuan bawaan · Ctrl+P) → Pos Cetak tiap lokasi → Pengelola & kirim PDF (dilipat).
     Dipakai di bingkai tab Printer (?tertanam) dan langsung di tab Printer profesi Front Office.
     Elemen dipindah, bukan dibuat ulang: id & pendengar kliknya tetap. */
  const tertanam = new URLSearchParams(location.search).has('tertanam');
  const wadah = tertanam ? document.querySelector('main') : $('tab-cetak');
  if (tertanam) document.documentElement.classList.add('tertanam');
  if (wadah && $('siniAksi') && $('bawaan') && $('ctrlp') && !$('gabungPrinter')) {
    const sini = document.querySelector('.kartu.sini'), lokasiKartu = $('daftar').closest('.kartu');
    const baris = (label, isi, aksi) => { const d = document.createElement('div'); d.className = 'br3';
      d.innerHTML = '<span class="br3-l"></span><div class="br3-i"></div><div class="br3-a"></div>'; d.firstChild.textContent = label;
      isi.forEach((e) => e && d.children[1].appendChild(e)); aksi.forEach((e) => e && d.children[2].appendChild(e)); return d; };
    const ket = document.createElement('p'); ket.className = 'redup'; ket.textContent = 'Printer "Kirim ke <lokasi>" di Word, Excel, PDF';
    const kartuBawaan = $('bawaan').closest('.kartu'), kartuCtrl = $('ctrlp').closest('.kartu');
    const isiSini = [$('siniJudul'), $('siniKet')], b1 = baris('Peran', isiSini, [$('siniAksi')]),
      ketB = Object.assign(document.createElement('p'), { className: 'redup', textContent: 'Terpilih otomatis saat mencetak surat dari popup C-CARE; tetap bisa diganti di popup.' }),
      b2 = baris('Tujuan bawaan popup C-CARE', [ketB, $('hKomp')], [$('bawaan')]),
      b3 = baris('Ctrl+P (Word, PDF)', [ket, $('hCtrl')], [$('ctrlp')]);
    const galat = [$('gSini'), $('hSiniHasil')];
    sini.innerHTML = '<div class="kk"><h2 id="hSini">Komputer ini</h2></div>';
    sini.append(b1, b2, b3, ...galat.filter(Boolean));
    sini.id = 'gabungPrinter';
    const lain = document.createElement('details'); lain.className = 'kartu lipat';
    lain.innerHTML = '<summary>Pengelola: tambah/hapus lokasi, kunci pengelola, kirim berkas PDF</summary>';
    const tambah = lokasiKartu.querySelector('.tambah');
    if (tambah) { const k = document.createElement('div'); k.className = 'lipat-isi'; k.append(tambah, ...['gLokasi', 'hPasang'].map($).filter(Boolean)); lain.appendChild(k); }
    [$('kp') && $('kp').closest('.kartu'), $('berkas') && $('berkas').closest('.kartu')].forEach((k) => k && lain.appendChild(k));
    wadah.prepend(sini, lokasiKartu, lain);
    [kartuBawaan, kartuCtrl].forEach((k) => k && k.remove());
    if (tertanam) document.querySelectorAll('main > section[id^="tab-"]').forEach((s) => { s.hidden = true; });   // sub-tab lama: kosong atau sudah ada di halaman induk
  }
  $('versi').textContent = 'versi ' + chrome.runtime.getManifest().version;
  $('alamat').textContent = SERVER;
  $('tb').onclick = tambah;
  $('nb').addEventListener('keydown', (e) => { if (e.key === 'Enter') tambah(); });
  $('kp').addEventListener('change', simpanKunci);
  $('cek').onclick = () => { $('koneksi').textContent = '…'; $('koneksi').className = 'lencana'; $('gLokasi').textContent = ''; muat(); };
  $('bawaan').onchange = () => {
    chrome.storage.local.set({ cetakPrinter: $('bawaan').value });
    $('hKomp').textContent = 'Tujuan bawaan: ' + $('bawaan').selectedOptions[0].textContent + '.';
  };
  $('kirimDok').onclick = kirimDokumen;
  $('ctrlp').onclick = pasangCtrlP;
  $('unduhPanduan').onclick = async () => unduh(await fetch(chrome.runtime.getURL('cetak/PANDUAN.txt')).then((r) => r.text()), 'PANDUAN.txt');

  chrome.storage.local.get('cetakPengelola').then(({ cetakPengelola = KUNCI }) => { $('kp').value = cetakPengelola; });
  hitungGrup().then(muat);
  setInterval(muat, 15000);
})();
