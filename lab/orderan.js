/* ATLM · halaman Laboratorium (daftar): seperti Farmasi memantau Pemberian Obat. Tiap 30 detik membaca daftar lab
 * hari ini dari C-CARE (sama dengan tabel halaman ini); data lab baru → bunyi + sebut nama + notifikasi Windows, dan
 * lencana ikon = jumlah yang Nomor Lab-nya masih kosong. Hanya membaca. */
(() => {
  const DUA = (n) => String(n).padStart(2, '0');
  const kini = () => { const d = new Date(); return DUA(d.getMonth() + 1) + '/' + DUA(d.getDate()) + '/' + d.getFullYear() + ' ' + DUA(d.getHours()) + ':' + DUA(d.getMinutes()) + ':' + DUA(d.getSeconds()); };
  let lihat = null;
  async function cek() {
    try {
      const q = new URLSearchParams({ tanggal: kini(), draw: 1, start: 0, length: 500 });
      const r = await fetch('/Laboratorium/DataTablesLaboratorium?' + q, { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: q });
      const j = r.ok ? await r.json().catch(() => null) : null;
      if (!j || !Array.isArray(j.aaData)) return;
      // kolom: [id, no, tgl daftar, RM, NIP/NIM, nama, tgl periksa, nomor lab, aksi]
      const baris = j.aaData.map((b) => ({ id: String(b[0]), nama: String(b[5] || '').trim(), lab: String(b[7] || '').trim() }));
      chrome.runtime.sendMessage({ lab: 'orderan', baris }).catch(() => {});
      // maskot Sapa (ui/dok.js): menunggu = Nomor Lab kosong; baris yang belum terlihat di putaran sebelumnya = baru
      const n = baris.filter((b) => !b.lab).length, baru = lihat ? baris.filter((b) => !lihat.has(b.id)) : [];
      lihat = new Set(baris.map((b) => b.id));
      if (baru.length) ccpDok.tampil({ ruang: 'lab', keadaan: 'baru', jumlah: n, judul: baru.length > 1 ? baru.length + ' orderan baru!' : 'Orderan lab baru!', isi: baru[0].nama + ' · Laboratorium' });
      else ccpDok.tampil({ ruang: 'lab', keadaan: n ? 'siaga' : 'tidur', jumlah: n, judul: n ? n + ' belum bernomor lab' : 'Belum ada orderan', isi: 'Laboratorium' });
    } catch (e) { /* jaringan putus: coba lagi di putaran berikut */ }
  }
  cek();
  setInterval(cek, 30000);
})();
