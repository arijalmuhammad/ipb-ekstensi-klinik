/* Lab · tombol "Cetak Etiket" C-CARE (/Laboratorium/Tambah, /Laboratorium/Ubah/*) mencetak label 50 × 25 mm langsung
 * ke printer label lewat agen PASANG-LABEL.bat (TSPL mentah, tanpa driver). Agen tidak menjawab → pesan + PDF lama C-CARE. */
(() => {
  const PDF = (id, tgl) => '/Laboratorium/Etiket?id=' + encodeURIComponent(id) + '&tgl=' + encodeURIComponent(tgl);
  let sibuk = false, kotak = null;

  function kabar(teks, galat) {
    if (!kotak) {
      kotak = document.createElement('div'); kotak.setAttribute('role', 'status'); kotak.setAttribute('aria-live', 'polite');
      kotak.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:2147483646;max-width:360px;padding:12px 16px;border-radius:8px;color:#fff;font:14px/20px system-ui,sans-serif;box-shadow:0 8px 24px rgba(15,23,42,.2)';
      document.body.appendChild(kotak);
    }
    kotak.style.background = galat ? '#B42318' : '#1E3A6B'; kotak.textContent = teks; kotak.hidden = false;
    clearTimeout(kabar.t); kabar.t = setTimeout(() => { kotak.hidden = true; }, galat ? 12000 : 4000);
  }

  async function cetak(id, tgl) {
    const r = await fetch('/Ajax/GetPasien', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/x-www-form-urlencoded; charset=UTF-8' }, body: 'PasienID=' + encodeURIComponent(id) });
    const p = r.ok ? await r.json().catch(() => null) : null;
    if (!p || !p.Nama) throw new Error('Data pasien tidak terbaca dari C-CARE.');
    const c = document.createElement('canvas'); c.width = LABEL_W; c.height = LABEL_H;
    const g = c.getContext('2d', { willReadFrequently: true });
    gambarLabel(g, { nama: p.Nama, lahir: tglId(p.TanggalLahir), jk: jkSingkat(p.JenisKelamin), periksa: tglId(tgl), rm: p.NoRekamMedis || '' });
    const t = keTspl(g.getImageData(0, 0, LABEL_W, LABEL_H).data, 1);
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
    sibuk = true; kabar('Mencetak label…');
    cetak(id, tgl)
      .then((nama) => kabar('Label ' + nama + ' terkirim ke printer label.'))
      .catch((x) => {
        kabar('Label tidak tercetak langsung. ' + (x.message || x) + ' PDF label lama dibuka.', true);
        chrome.runtime.sendMessage({ cetak: 'label-pdf', jalur: PDF(id, tgl) });
      })
      .finally(() => { sibuk = false; });
  }, true);
})();
