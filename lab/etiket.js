/* Lab · tombol "Cetak Etiket" C-CARE (/Laboratorium/Tambah, /Laboratorium/Ubah/*) mencetak label 50 × 25 mm langsung
 * ke printer label lewat agen PASANG-LABEL.bat (TSPL mentah, tanpa driver). Agen tidak menjawab → pesan + PDF lama C-CARE. */
(() => {
  const PDF = (id, tgl) => '/Laboratorium/Etiket?id=' + encodeURIComponent(id) + '&tgl=' + encodeURIComponent(tgl);
  let sibuk = false, kotak = null;
  const ISI_GULUNGAN = 500, SISA_TIPIS = 50;   // shortcut: isi gulungan tetap 500 label; jadikan pengaturan bila ukuran gulungan berganti-ganti

  // v3.26.0: penghitung label per hari dan sisa gulungan (komputer ini saja). sisa null = gulungan belum pernah diisi.
  async function hitung(tambah, gulunganBaru) {
    const h = (await chrome.storage.local.get('labelHitung')).labelHitung || {};
    const hari = new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10);   // tanggal WIB
    if (h.tgl !== hari) { h.tgl = hari; h.hari = 0; }
    if (gulunganBaru) h.sisa = ISI_GULUNGAN;
    if (tambah) { h.hari += tambah; if (h.sisa != null) h.sisa = Math.max(0, h.sisa - tambah); }
    await chrome.storage.local.set({ labelHitung: h });
    return h;
  }
  const teksHitung = (h) => 'Hari ini ' + h.hari + ' label' + (h.sisa == null ? '' : ' · sisa ±' + h.sisa + (h.sisa <= SISA_TIPIS ? ', hampir habis' : ''));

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
  function tanyaJumlah(p) {
    return new Promise((selesai) => {
      const d = document.createElement('dialog');
      d.setAttribute('aria-label', 'Jumlah label');
      d.style.cssText = 'box-sizing:border-box;width:320px;max-width:calc(100vw - 32px);padding:16px;border:0;border-radius:12px;box-shadow:0 16px 40px rgba(15,23,42,.24);font:14px/20px system-ui,sans-serif;color:#0F172A';
      const tombol = (teks, gaya) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = teks; b.style.cssText = 'box-sizing:border-box;height:44px;margin:0;border-radius:8px;font:600 16px/20px system-ui,sans-serif;cursor:pointer;' + gaya; return b; };
      const judul = document.createElement('div'); judul.textContent = 'Cetak berapa label?'; judul.style.cssText = 'font-weight:600;font-size:16px;line-height:24px;margin:0 0 12px';
      const baris = document.createElement('div'); baris.style.cssText = 'display:grid;grid-template-columns:repeat(5,1fr);gap:8px';
      const tutup = (n) => { d.close(); d.remove(); document.removeEventListener('keydown', kunci, true); selesai(n); };
      for (let n = 1; n <= 5; n++) { const b = tombol(String(n), 'border:1px solid #2F5597;background:' + (n === 1 ? '#2F5597;color:#fff' : '#fff;color:#2F5597')); b.onclick = () => tutup(n); baris.appendChild(b); }
      const batal = tombol('Batal', 'width:100%;margin-top:8px;border:1px solid #CBD5E1;background:#fff;color:#334155;font-weight:400');
      batal.onclick = () => tutup(null);
      const kunci = (e) => { if (/^[1-9]$/.test(e.key)) { e.preventDefault(); tutup(+e.key); } };
      d.addEventListener('cancel', (e) => { e.preventDefault(); tutup(null); });
      document.addEventListener('keydown', kunci, true);
      // v3.20.0: kartu pasien (nama, RM, L/P) + tanggal lahir dengan tombol Salin
      const ps = document.createElement('div'); ps.style.cssText = 'border:1px solid #E2E8F0;border-radius:8px;margin:0 0 12px';
      const nm = document.createElement('div'); nm.style.cssText = 'padding:8px 12px;font-weight:600;border-bottom:1px solid #E2E8F0;overflow-wrap:anywhere';
      nm.textContent = p.Nama;
      const sub = document.createElement('small'); sub.style.cssText = 'display:block;font-weight:400;font-size:13px;color:#586579';
      sub.textContent = ['RM ' + (p.NoRekamMedis || '-'), jkSingkat(p.JenisKelamin)].filter(Boolean).join(' · ');
      nm.appendChild(sub);
      const lahir = tglId(p.TanggalLahir);
      const br = document.createElement('div'); br.style.cssText = 'display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:8px;padding:4px 4px 4px 12px;min-height:44px;box-sizing:border-box';
      const tk = document.createElement('div'); const kt = document.createElement('span'); kt.style.cssText = 'display:block;font-size:13px;color:#586579'; kt.textContent = 'Tanggal lahir';
      const nil = document.createElement('b'); nil.style.cssText = 'display:block;font-size:16px;font-variant-numeric:tabular-nums'; nil.textContent = lahir || '-';
      tk.append(kt, nil);
      const IKON_SALIN = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/></svg>';
      const salin = tombol('', 'width:36px;height:36px;display:grid;place-items:center;padding:0;border:1px solid #CBD5E1;background:#fff;color:#2F5597');
      salin.title = 'Salin tanggal lahir'; salin.setAttribute('aria-label', 'Salin tanggal lahir'); salin.innerHTML = IKON_SALIN; salin.disabled = !lahir;
      salin.onclick = () => navigator.clipboard.writeText(lahir).then(() => {
        kt.textContent = 'Tanggal lahir · tersalin';
        salin.style.cssText += ';background:#EAF4E6;border-color:#2E7D32;color:#2E7D32';
        salin.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 5 5 9-10"/></svg>';
      }, () => { kt.textContent = 'Tanggal lahir · gagal disalin'; });
      br.append(tk, salin); ps.append(nm, br);
      // v3.26.0: status printer label + penghitung, lalu tombol Kalibrasi kertas & Gulungan baru
      const info = document.createElement('div'); info.style.cssText = 'margin:0 0 12px;font-size:13px;line-height:20px;color:#586579';
      const stPr = document.createElement('div'); stPr.textContent = 'Printer label: memeriksa…';
      const stHit = document.createElement('div');
      info.append(stPr, stHit);
      const tampilHitung = (h) => { stHit.textContent = teksHitung(h); stHit.style.color = h.sisa != null && h.sisa <= SISA_TIPIS ? '#B42318' : ''; };
      hitung(0).then(tampilHitung);
      chrome.runtime.sendMessage({ cetak: 'label-cek' }).then((j) => {
        const r = j && j.data;
        if (!r || !r.cek) { stPr.remove(); return; }   // agen lama: status tidak tersedia
        stPr.textContent = 'Printer label: ' + (r.siap ? 'siap' : r.ket);
        stPr.style.color = r.siap ? '#2E7D32' : '#B42318';
      }, () => stPr.remove());
      const alat = document.createElement('div'); alat.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px';
      const GAYA_ALAT = 'border:1px solid #CBD5E1;background:#fff;color:#334155;font-weight:400;font-size:14px';
      const kal = tombol('Kalibrasi kertas', GAYA_ALAT), gul = tombol('Gulungan baru', GAYA_ALAT);
      kal.title = 'Printer mengukur jarak antarlabel (GAPDETECT). Pakai bila label tercetak bergeser.';
      kal.onclick = () => { kal.disabled = true; kirimTspl('GAPDETECT\r\n').then(() => kabar('Kalibrasi kertas selesai.'), (x) => kabar('Kalibrasi gagal. ' + (x.message || x), true)).finally(() => { kal.disabled = false; }); };
      gul.title = 'Pasang gulungan baru: sisa diisi ulang ' + ISI_GULUNGAN + ' label.';
      gul.onclick = () => hitung(0, true).then(tampilHitung);
      alat.append(kal, gul);
      d.append(judul, ps, info, baris, alat, batal); document.body.appendChild(d); d.showModal(); baris.firstChild.focus();
    });
  }

  async function ambilPasien(id) {
    const r = await fetch('/Ajax/GetPasien', { method: 'POST', credentials: 'same-origin', signal: AbortSignal.timeout(30000), headers: { 'content-type': 'application/x-www-form-urlencoded; charset=UTF-8' }, body: 'PasienID=' + encodeURIComponent(id) });
    const p = r.ok ? await r.json().catch(() => null) : null;
    if (!p || !p.Nama) throw new Error('Data pasien tidak terbaca dari C-CARE.');
    return p;
  }

  async function cetak(p, tgl, jumlah) {
    const c = document.createElement('canvas'); c.width = LABEL_W; c.height = LABEL_H;
    const g = c.getContext('2d', { willReadFrequently: true });
    gambarLabel(g, { nama: p.Nama, lahir: tglId(p.TanggalLahir), jk: jkSingkat(p.JenisKelamin), periksa: tglId(tgl), rm: p.NoRekamMedis || '' });
    await kirimTspl(keTspl(g.getImageData(0, 0, LABEL_W, LABEL_H).data, jumlah));
    return p.Nama;
  }
  async function kirimTspl(t) {   // t: Uint8Array atau teks ASCII
    if (typeof t === 'string') t = Uint8Array.from(t, (c) => c.charCodeAt(0));
    let s = ''; for (let i = 0; i < t.length; i += 0x8000) s += String.fromCharCode.apply(null, t.subarray(i, i + 0x8000));
    const j = await chrome.runtime.sendMessage({ cetak: 'label', tspl: btoa(s) });
    if (!j || !j.ok) throw new Error((j && j.galat) || 'Ekstensi tidak menjawab.');
  }

  document.addEventListener('click', (e) => {
    if (!e.target.closest || !e.target.closest('button[onclick*="CetakEtiket"]')) return;
    const id = (document.getElementById('PasienId') || {}).value, tgl = (document.getElementById('Waktu') || {}).value;
    if (!id || !tgl) return;   // biarkan C-CARE memberi peringatan aslinya
    e.preventDefault(); e.stopPropagation();   // fase tangkap di document: onclick asli tidak dijalankan
    if (sibuk) return;
    sibuk = true;
    let jumlah = 1;
    ambilPasien(id)
      .then((p) => tanyaJumlah(p).then((n) => { if (!n) throw null; jumlah = n; kabar('Mencetak ' + n + ' label…'); return cetak(p, tgl, n); }))
      .then((nama) => hitung(jumlah).then((h) => kabar(jumlah + ' label ' + nama + ' terkirim ke printer label.' + (h.sisa != null && h.sisa <= SISA_TIPIS ? ' Gulungan hampir habis (±' + h.sisa + ').' : ''))))
      .catch((x) => {
        if (x === null) return;   // Batal
        kabar('Label tidak tercetak langsung. ' + (x.message || x) + ' PDF label lama dibuka.', true);
        chrome.runtime.sendMessage({ cetak: 'label-pdf', jalur: PDF(id, tgl) });
      })
      .finally(() => { sibuk = false; });
  }, true);

  // v3.26.0: halaman daftar Laboratorium → tombol "Cetak label terpilih": centang beberapa pasien hari ini, cetak berurutan.
  // Data daftar = DataTablesLaboratorium (sama dengan lab/orderan.js); PasienId & tanggal periksa dibaca dari halaman Ubah tiap baris.
  if (!/^\/Laboratorium(\/|\/Index.*)?$/i.test(location.pathname)) return;
  const DUA = (n) => String(n).padStart(2, '0');
  const kini = () => { const d = new Date(); return DUA(d.getMonth() + 1) + '/' + DUA(d.getDate()) + '/' + d.getFullYear() + ' ' + DUA(d.getHours()) + ':' + DUA(d.getMinutes()) + ':' + DUA(d.getSeconds()); };
  async function daftarHariIni() {
    const q = new URLSearchParams({ tanggal: kini(), draw: 1, start: 0, length: 500 });
    const r = await fetch('/Laboratorium/DataTablesLaboratorium?' + q, { method: 'POST', credentials: 'same-origin', signal: AbortSignal.timeout(30000), headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: q });
    const j = r.ok ? await r.json().catch(() => null) : null;
    if (!j || !Array.isArray(j.aaData)) throw new Error('Daftar lab tidak terbaca dari C-CARE.');
    // kolom: [id, no, tgl daftar, RM, NIP/NIM, nama, tgl periksa, nomor lab, aksi]
    return j.aaData.map((b) => ({ id: String(b[0]), rm: String(b[3] || '').trim(), nama: String(b[5] || '').trim(), lab: String(b[7] || '').trim(),
      ubah: ((/href=["']([^"']*\/Laboratorium\/Ubah[^"']*)/i.exec(String(b[8] || '')) || [])[1]) || '/Laboratorium/Ubah/' + encodeURIComponent(b[0]) }));
  }
  async function dariUbah(jalur) {
    const r = await fetch(jalur, { credentials: 'same-origin', signal: AbortSignal.timeout(30000) });
    const h = new DOMParser().parseFromString(r.ok ? await r.text() : '', 'text/html');
    const id = (h.getElementById('PasienId') || {}).value, tgl = (h.getElementById('Waktu') || {}).value;
    if (!id || !tgl) throw new Error('Data pasien di halaman Ubah tidak terbaca.');
    return { id, tgl };
  }
  function pilihMassal(baris) {
    return new Promise((selesai) => {
      const d = document.createElement('dialog');
      d.setAttribute('aria-label', 'Cetak label terpilih');
      d.style.cssText = 'box-sizing:border-box;width:400px;max-width:calc(100vw - 32px);padding:16px;border:0;border-radius:12px;box-shadow:0 16px 40px rgba(15,23,42,.24);font:14px/20px system-ui,sans-serif;color:#0F172A';
      const judul = document.createElement('div'); judul.textContent = 'Cetak label terpilih'; judul.style.cssText = 'font-weight:600;font-size:16px;line-height:24px;margin:0 0 12px';
      const daftar = document.createElement('div'); daftar.style.cssText = 'max-height:320px;overflow:auto;border:1px solid #E2E8F0;border-radius:8px;margin:0 0 12px';
      const kotak = baris.map((b) => {
        const l = document.createElement('label'); l.style.cssText = 'display:grid;grid-template-columns:20px minmax(0,1fr);gap:8px;align-items:center;padding:8px 12px;border-bottom:1px solid #E2E8F0;cursor:pointer';
        const c = document.createElement('input'); c.type = 'checkbox'; c.style.cssText = 'width:16px;height:16px;margin:0';
        const t = document.createElement('span'); t.style.cssText = 'overflow-wrap:anywhere';
        t.textContent = b.nama; const s = document.createElement('small'); s.style.cssText = 'display:block;font-size:13px;color:#586579';
        s.textContent = ['RM ' + (b.rm || '-'), b.lab ? 'Lab ' + b.lab : 'belum bernomor lab'].join(' · ');
        t.appendChild(s); l.append(c, t); daftar.appendChild(l); return c;
      });
      if (!baris.length) daftar.textContent = 'Belum ada pasien lab hari ini.';
      const tombol = (teks, gaya) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = teks; b.style.cssText = 'box-sizing:border-box;height:44px;margin:0;border-radius:8px;font:400 14px/20px system-ui,sans-serif;cursor:pointer;' + gaya; return b; };
      const GAYA2 = 'border:1px solid #CBD5E1;background:#fff;color:#334155';
      const atas = document.createElement('div'); atas.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:0 0 12px';
      const semua = tombol('Pilih semua', GAYA2);
      const jml = document.createElement('select'); jml.setAttribute('aria-label', 'Label per pasien'); jml.style.cssText = 'box-sizing:border-box;height:44px;margin:0;padding:0 12px;border:1px solid #CBD5E1;border-radius:8px;background:#fff;font:14px/20px system-ui,sans-serif;color:#0F172A';
      for (let n = 1; n <= 5; n++) jml.add(new Option(n + ' label per pasien', n));
      atas.append(semua, jml);
      const bawah = document.createElement('div'); bawah.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:8px';
      const batal = tombol('Batal', GAYA2), cetakB = tombol('Cetak 0 pasien', 'border:1px solid #2F5597;background:#2F5597;color:#fff;font-weight:600');
      const hitungPilih = () => { const n = kotak.filter((c) => c.checked).length; cetakB.textContent = 'Cetak ' + n + ' pasien'; cetakB.disabled = !n; cetakB.style.opacity = n ? '' : '.5'; };
      kotak.forEach((c) => c.addEventListener('change', hitungPilih)); hitungPilih();
      semua.onclick = () => { const isi = !kotak.every((c) => c.checked); kotak.forEach((c) => { c.checked = isi; }); hitungPilih(); };
      const tutup = (v) => { d.close(); d.remove(); selesai(v); };
      batal.onclick = () => tutup(null);
      cetakB.onclick = () => tutup({ pilih: baris.filter((_, i) => kotak[i].checked), n: +jml.value });
      d.addEventListener('cancel', (e) => { e.preventDefault(); tutup(null); });
      bawah.append(batal, cetakB);
      d.append(judul, atas, daftar, bawah); document.body.appendChild(d); d.showModal();
    });
  }
  async function cetakMassal(btn) {
    if (sibuk) return;
    sibuk = true; btn.disabled = true;
    try {
      const v = await pilihMassal(await daftarHariIni());
      if (!v) return;
      let ok = 0; const gagal = [];
      for (const b of v.pilih) {
        kabar('Mencetak label ' + (ok + gagal.length + 1) + ' dari ' + v.pilih.length + ': ' + b.nama + '…');
        try { const u = await dariUbah(b.ubah); await cetak(await ambilPasien(u.id), u.tgl, v.n); await hitung(v.n); ok++; }
        catch (x) { gagal.push(b.nama); }
      }
      kabar(ok + ' pasien tercetak (' + ok * v.n + ' label).' + (gagal.length ? ' Gagal: ' + gagal.join(', ') + '. Cetak dari halaman Ubah.' : ''), gagal.length > 0);
    } catch (x) { kabar('Cetak label terpilih gagal. ' + (x.message || x), true); }
    finally { sibuk = false; btn.disabled = false; }
  }
  const btn = document.createElement('button');
  btn.type = 'button'; btn.textContent = 'Cetak label terpilih';
  btn.style.cssText = 'box-sizing:border-box;height:36px;margin:0 0 12px;padding:0 16px;border:1px solid #2F5597;border-radius:8px;background:#fff;color:#2F5597;font:600 14px/20px system-ui,sans-serif;cursor:pointer';
  btn.onclick = () => cetakMassal(btn);
  const tbl = document.querySelector('.dataTables_wrapper') || document.querySelector('table');
  if (tbl) tbl.parentNode.insertBefore(btn, tbl);
  else { btn.style.cssText += ';position:fixed;left:16px;bottom:16px;z-index:2147483645;margin:0;box-shadow:0 8px 24px rgba(15,23,42,.2)'; document.body.appendChild(btn); }
})();
