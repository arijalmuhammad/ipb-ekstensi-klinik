/* CCare Farmasi — waktu tunggu resep untuk penelitian (v3.8.0, sumber waktu diperbaiki v3.8.5).
 * Semua jam dari server C-CARE (halaman pasien), bukan jam PC:
 * t0 = Waktu "Pemeriksaan Dokter" di Riwayat Status Kunjungan (dokter menyimpan resep = resep masuk farmasi).
 *      Bukan "Tanggal Pemeriksaan" daftar: kolom itu ikut berubah saat farmasi menyimpan.
 * t1_ttd_pio = jam gambar TTD pasien di PIO diunggah; pasien biasanya TTD SESUDAH status Selesai,
 *      jadi baris ditunda dan dibaca ulang tiap menit sampai TTD ada (paling lama 30 menit).
 * t1_serah = Waktu "Pemberian Obat" di riwayat (farmasi menyimpan = status Selesai).
 * Dikirim ke Web App Google Sheet milik peneliti. Nama pasien hanya samaran "A** B**". Antrean disimpan bila gagal kirim. */
'use strict';
const CF_WT = (() => {
  const BULAN = { januari: 1, februari: 2, maret: 3, april: 4, mei: 5, juni: 6, juli: 7, agustus: 8, september: 9, oktober: 10, november: 11, desember: 12 };
  const dua = (n) => String(n).padStart(2, '0');
  /** "08 Desember 2026 17.47.29" → "2026-12-08 17:47:29" */
  const waktuCcare = (t) => { const m = String(t).match(/(\d{1,2}) ([A-Za-z]+) (\d{4}) (\d{1,2})[.:](\d{2})(?:[.:](\d{2}))?/); return m && BULAN[m[2].toLowerCase()] ? m[3] + '-' + dua(BULAN[m[2].toLowerCase()]) + '-' + dua(m[1]) + ' ' + dua(m[4]) + ':' + m[5] + ':' + (m[6] || '00') : ''; };
  const waktuMs = (ms) => { const d = new Date(ms); return d.getFullYear() + '-' + dua(d.getMonth() + 1) + '-' + dua(d.getDate()) + ' ' + dua(d.getHours()) + ':' + dua(d.getMinutes()) + ':' + dua(d.getSeconds()); };
  const samaran = (nama) => String(nama || '').split(/\s+/).filter(Boolean).map((k) => k[0].toUpperCase() + '**').join(' ');

  /** Isian dari halaman pasien /PemberianObat/Ubah/<id> (hanya baca). */
  function bacaUbah(html) {
    const d = new DOMParser().parseFromString(html, 'text/html');
    const nilai = (label) => {   // <div class="col-md-4"><p class="media-body">Label</p>…</div><div class="col-md-8">Nilai</div>
      const p = [...d.querySelectorAll('.media-body')].find((x) => x.textContent.trim().toLowerCase() === label);
      const v = p && p.closest('.col-md-4') && p.closest('.col-md-4').nextElementSibling;
      return v ? v.textContent.replace(/\s+/g, ' ').trim() : '';
    };
    const item = new Set([...d.querySelectorAll('[name^="ListResep["]')].map((i) => i.name.match(/ListResep\[(\d+)\]/)[1])).size;
    const rk = d.getElementById('RiwayatPoli_tab');
    const kunj = rk ? [...rk.querySelectorAll('tr')].filter((tr) => /\d{4}/.test(tr.textContent)).length : 0;
    // Riwayat Status Kunjungan: kepala = nama tahap, baris "Waktu" = jam tiap tahap
    const waktu = {};
    const tb = [...d.querySelectorAll('table')].find((t) => /Pemeriksaan Dokter/.test(t.textContent) && /Waktu/.test(t.textContent));
    if (tb) {
      const kepala = [...tb.rows[0].cells].map((x) => x.textContent.trim());   // baris 1: <th></th><th>Pendaftaran</th>…
      const tr = [...tb.rows].find((r) => r.cells[0] && r.cells[0].textContent.trim() === 'Waktu');   // label baris juga <th>
      if (tr) kepala.forEach((k, i) => { if (k && tr.cells[i]) waktu[k] = tr.cells[i].textContent.trim(); });
    }
    return { jk: nilai('jenis kelamin'), jp: nilai('jenis pasien'), umur: (nilai('umur').match(/\d+/) || [''])[0], item, kunjungan: kunj ? (kunj === 1 ? 'Pertama' : 'Ulang') : '',
      tDokter: waktu['Pemeriksaan Dokter'] || '', tObat: waktu['Pemberian Obat'] || '' };
  }

  /** Jam pasien TTD PIO + Simpan (tablet atau PC) = Last-Modified gambar TTD PengkajianResepPasien_… di server C-CARE. */
  async function jamTtdPio(id) {
    try {
      const h = await (await fetch('/PemberianObat/FormPemberiInformasiObat?id=' + id, { credentials: 'include', cache: 'no-store', priority: 'low' })).text();
      const src = (h.match(/https?:\/\/[^"'\s]+\/PengkajianResepPasien_[^"'\s]+/) || [])[0];
      const lm = src ? (await fetch(src, { method: 'HEAD', cache: 'no-store' })).headers.get('last-modified') : '';
      const ms = lm ? Date.parse(lm) : NaN;
      return isFinite(ms) ? waktuMs(ms) : '';
    } catch (e) { return ''; }
  }

  async function barisDari(b, t1) {
    const r = await fetch('/PemberianObat/Ubah/' + b.id, { credentials: 'include', cache: 'no-store', priority: 'low' });
    if (!r.ok) throw new Error('halaman pasien ' + r.status);
    const u = bacaUbah(await r.text());
    const t0 = waktuCcare(u.tDokter);
    if (!t0) throw new Error('jam Pemeriksaan Dokter tidak terbaca');
    const ttd = await jamTtdPio(b.id);
    return {
      id: b.id, no_rm: b.rm, nama_samaran: samaran(b.nama), poli: b.poli, jenis_resep: b.resep || '',
      jumlah_item: u.item || '', status_bayar: u.jp || '', kunjungan: u.kunjungan || '', jenis_kelamin: u.jk || '', usia_tahun: u.umur || '',
      t0_kirim_dokter: t0, t1_ttd_pio: ttd, t1_serah: waktuCcare(u.tObat) || waktuMs(t1)
    };
  }

  const MENIT = 60000;
  let cekTerakhir = 0;
  /** baris = baris daftar yang baru Selesai (dari pembaca latar daftar.js), t1 = { id: ms }. Dipanggil tiap putaran pantau. */
  async function kirim(baris, t1) {
    const S = await CF.setelan();
    if (!/^https:\/\/script\.google\.com\//.test(S.wtUrl || '')) return;   // URL dikosongkan di Pengaturan = fitur mati
    const simpan = await chrome.storage.local.get(['wtTunda', 'wtAntre']);
    const tunda = simpan.wtTunda || [], antre = simpan.wtAntre || [];
    const baru = baris.filter((b) => b.resep && b.resep !== '-' && !tunda.some((x) => x.b.id === b.id) && !antre.some((x) => x.id === b.id));   // tanpa resep (mis. Ruang Tindakan) tidak dihitung
    baru.forEach((b) => tunda.push({ b, t1: t1[b.id] || Date.now() }));
    if (baru.length) await chrome.storage.local.set({ wtTunda: tunda });
    const kini = Date.now();
    if (kini - cekTerakhir < MENIT) return;   // baca halaman pasien paling sering semenit sekali
    cekTerakhir = kini;
    const sisaTunda = [];
    for (const x of tunda) {
      const umur = kini - x.t1;
      if (umur < 2 * MENIT) { sisaTunda.push(x); continue; }   // beri waktu pasien TTD PIO
      try {
        const baris1 = await barisDari(x.b, x.t1);
        if (baris1.t1_ttd_pio || umur >= 30 * MENIT) antre.push(baris1); else sisaTunda.push(x);
      } catch (e) {
        if (umur < 120 * MENIT) sisaTunda.push(x);
        CF.log('galat', 'waktu tunggu', 'Baca #' + x.b.id + ' gagal: ' + (e && e.message || e));
      }
    }
    const dariTabLain = ((await chrome.storage.local.get('wtTunda')).wtTunda || []).filter((x) => !tunda.some((t) => t.b.id === x.b.id));   // yang masuk dari tab lain selama membaca
    await chrome.storage.local.set({ wtTunda: sisaTunda.concat(dariTabLain), wtAntre: antre });
    if (!antre.length) return;
    try {
      const j = await (await fetch(S.wtUrl, { method: 'POST', body: JSON.stringify({ baris: antre }) })).json();
      if (!j || !j.ok) throw new Error((j && j.galat) || 'jawaban tidak ok');
      const sisa = ((await chrome.storage.local.get('wtAntre')).wtAntre || []).filter((x) => !antre.some((a) => a.id === x.id));
      await chrome.storage.local.set({ wtAntre: sisa });
      CF.log('info', 'waktu tunggu', antre.length + ' resep dikirim ke Sheet (' + (j.ditambah || 0) + ' baru, ' + (j.diperbarui || 0) + ' diperbarui)');
    } catch (e) {
      CF.log('awas', 'waktu tunggu', 'Kirim ke Sheet gagal, ' + antre.length + ' resep disimpan untuk dicoba lagi: ' + (e && e.message || e));
    }
  }

  return { kirim, waktuCcare, samaran, bacaUbah, barisDari };
})();
