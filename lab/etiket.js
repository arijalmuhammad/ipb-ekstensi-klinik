/* Lab · tombol "Cetak Etiket" C-CARE (/Laboratorium/Tambah, /Laboratorium/Ubah/*) mencetak label 50 × 25 mm langsung
 * ke printer label lewat agen PASANG-LABEL.bat (TSPL mentah, tanpa driver). Agen tidak menjawab → pesan + PDF lama C-CARE. */
(() => {
  const PDF = (id, tgl) => '/Laboratorium/Etiket?id=' + encodeURIComponent(id) + '&tgl=' + encodeURIComponent(tgl);
  let sibuk = false, kotak = null;

  function kabar(teks, galat) {
    if (globalThis.ccpDok) return ccpDok.ucap(teks, 'lab', galat ? 12000 : 4000);   // v3.13.0: diucapkan maskot
    if (!kotak) {
      kotak = document.createElement('div'); kotak.setAttribute('role', 'status'); kotak.setAttribute('aria-live', 'polite');
      kotak.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:2147483646;max-width:360px;padding:12px 16px;border-radius:8px;color:#fff;font:14px/20px system-ui,sans-serif;box-shadow:0 8px 24px rgba(15,23,42,.2)';
      document.body.appendChild(kotak);
    }
    kotak.style.background = galat ? '#B42318' : '#1E3A6B'; kotak.textContent = teks; kotak.hidden = false;
    clearTimeout(kabar.t); kabar.t = setTimeout(() => { kotak.hidden = true; }, galat ? 12000 : 4000);
  }

  // balon "Cetak berapa label?": tombol 1–5, atau tekan angka 1–9; Esc/Batal = tidak mencetak
  function tanyaJumlah() {
    return new Promise((selesai) => {
      const d = document.createElement('dialog');
      d.setAttribute('aria-label', 'Jumlah label');
      d.style.cssText = 'box-sizing:border-box;width:320px;max-width:calc(100vw - 32px);padding:16px;border:0;border-radius:12px;box-shadow:0 16px 40px rgba(15,23,42,.24);font:14px/20px system-ui,sans-serif;color:#0F172A';
      const tombol = (teks, gaya) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = teks; b.style.cssText = 'box-sizing:border-box;height:44px;margin:0;border-radius:8px;font:600 16px/20px system-ui,sans-serif;cursor:pointer;' + gaya; return b; };
      const judul = document.createElement('div'); judul.textContent = 'Cetak berapa label?'; judul.style.cssText = 'font-weight:600;font-size:16px;line-height:24px;margin:0 0 12px';
      const baris = document.createElement('div'); baris.style.cssText = 'display:grid;grid-template-columns:repeat(5,1fr);gap:8px';
      const tutup = (n) => { d.close(); d.remove(); document.removeEventListener('keydown', kunci, true); selesai(n); };
      for (let n = 1; n <= 5; n++) { const b = tombol(String(n), 'border:1px solid #2F5597;background:' + (n === 1 ? '#2F5597;color:#fff' : '#fff;color:#2F5597')); b.onclick = () => tutup(n); baris.appendChild(b); }
      const batal = tombol('Batal', 'width:100%;margin-top:12px;border:1px solid #CBD5E1;background:#fff;color:#334155;font-weight:400');
      batal.onclick = () => tutup(null);
      const kunci = (e) => { if (/^[1-9]$/.test(e.key)) { e.preventDefault(); tutup(+e.key); } };
      d.addEventListener('cancel', (e) => { e.preventDefault(); tutup(null); });
      document.addEventListener('keydown', kunci, true);
      d.append(judul, baris, batal); document.body.appendChild(d); d.showModal(); baris.firstChild.focus();
    });
  }

  async function cetak(id, tgl, jumlah) {
    const r = await fetch('/Ajax/GetPasien', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/x-www-form-urlencoded; charset=UTF-8' }, body: 'PasienID=' + encodeURIComponent(id) });
    const p = r.ok ? await r.json().catch(() => null) : null;
    if (!p || !p.Nama) throw new Error('Data pasien tidak terbaca dari C-CARE.');
    const c = document.createElement('canvas'); c.width = LABEL_W; c.height = LABEL_H;
    const g = c.getContext('2d', { willReadFrequently: true });
    gambarLabel(g, { nama: p.Nama, lahir: tglId(p.TanggalLahir), jk: jkSingkat(p.JenisKelamin), periksa: tglId(tgl), rm: p.NoRekamMedis || '' });
    const t = keTspl(g.getImageData(0, 0, LABEL_W, LABEL_H).data, jumlah);
    let s = ''; for (let i = 0; i < t.length; i += 0x8000) s += String.fromCharCode.apply(null, t.subarray(i, i + 0x8000));
    const j = await chrome.runtime.sendMessage({ cetak: 'label', tspl: btoa(s) });
    if (!j || !j.ok) throw new Error((j && j.galat) || 'Ekstensi tidak menjawab.');
    return p.Nama;
  }

  document.addEventListener('click', (e) => {
    if (!e.target.closest || !e.target.closest('button[onclick*="CetakEtiket"]')) return;
    const id = (document.getElementById('PasienId') || {}).value, tgl = (document.getElementById('Waktu') || {}).value;
    if (!id || !tgl) return;   // biarkan C-CARE memberi peringatan aslinya
    e.preventDefault(); e.stopPropagation();   // fase tangkap di document: onclick asli tidak dijalankan
    if (sibuk) return;
    sibuk = true;
    let jumlah = 1;
    tanyaJumlah()
      .then((n) => { if (!n) throw null; jumlah = n; kabar('Mencetak ' + n + ' label…'); return cetak(id, tgl, n); })
      .then((nama) => kabar(jumlah + ' label ' + nama + ' terkirim ke printer label.'))
      .catch((x) => {
        if (x === null) return;   // Batal
        kabar('Label tidak tercetak langsung. ' + (x.message || x) + ' PDF label lama dibuka.', true);
        chrome.runtime.sendMessage({ cetak: 'label-pdf', jalur: PDF(id, tgl) });
      })
      .finally(() => { sibuk = false; });
  }, true);
})();
