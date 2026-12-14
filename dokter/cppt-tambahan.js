/* CPPT (Poli/Ubah): tambahan untuk dr. pemakai ekstensi ini saja.
 * 1. Surat istirahat: − [n] + hari di baris Status Kunjungan → Diagnosa, Tanggal Mulai, Tanggal Selesai diisi ke formulir
 *    Surat Keterangan Sakit C-CARE (yang biasa dibuka di Detail). Tombol Cetak = tombol Cetak formulir itu (dokter/perawat yang menekan).
 * 2. ICD-10 favorit: 10 diagnosis yang paling sering Anda simpan, sekali klik menambah ke Diagnosa. Dipelajari di komputer ini.
 * 3. Ctrl+S (⌘S) = tombol Simpan C-CARE (sama seperti mengklik Simpan sendiri).
 * 4. Diagnosa (isian utama, bukan Surat istirahat): otomatis mengikuti ICD-10 yang dipilih selama belum diketik manual.
 * 5. Log anamnesa: Keluhan + Anamnesa + ICD-10 tiap CPPT disimpan (tanpa nama/No. RM) — bahan perkiraan diagnosa nanti.
 * Semua (kecuali #4) bisa dimatikan di Pengaturan → Tampilan. */
(() => {
  const m = location.pathname.match(/\/Poli\/Ubah\/(\d+)/i);
  if (!m || window.__sjcTambahan) return; window.__sjcTambahan = true;
  const ID = m[1];
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const bersih = s => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
  const wib = (n = 0) => new Date(Date.now() + 7 * 36e5 + n * 864e5).toISOString().slice(0, 10);
  const tglId = t => t ? t.slice(8, 10) + '/' + t.slice(5, 7) + '/' + t.slice(0, 4) : '';
  const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const tglPendek = t => +t.slice(8, 10) + ' ' + BLN[+t.slice(5, 7) - 1];
  const IK = {
    min: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 13H5v-2h14v2z"/></svg>',
    plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/></svg>',
    ok: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm-2 15-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/></svg>',
    awas: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z"/></svg>',
    jam: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1 11h-5v-2h3V7h2v6z"/></svg>',
    cetak: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 8H5a3 3 0 0 0-3 3v6h4v4h12v-4h4v-6a3 3 0 0 0-3-3zm-3 11H8v-5h8v5zm3-7a1 1 0 1 1 0-2 1 1 0 0 1 0 2zm-1-9H6v4h12V3z"/></svg>',
    bintang: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>',
  };
  const gaya = document.createElement('style');
  gaya.textContent = `
  .sjc-surat-blok{margin-top:8px;padding-top:8px;border-top:1px dashed #E2E8F0;display:flex;flex-wrap:wrap;align-items:flex-start;gap:8px 12px}
  .sjc-surat-blok.tanpa-garis{margin-top:0;padding-top:0;border-top:0}.sjc-surat-fg{display:flex;flex-wrap:wrap}.sjc-st:empty,.sjc-st[hidden],.sjc-surat-blok [hidden]{display:none!important}
  .sjc-surat-blok .sjc-lbl{font-weight:700;color:#0F172A;white-space:nowrap;line-height:36px}.sjc-surat-blok .sjc-surat{flex:1 1 420px;min-width:0}
  .sjc-surat{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;font:14px/1.4 inherit}
  .sjc-step{display:inline-flex;align-items:center;gap:6px}
  .sjc-step button{display:grid;place-items:center;width:36px;height:36px;border:1px solid #E2E8F0;border-radius:8px;background:#fff;color:#0F172A;cursor:pointer;padding:0}
  .sjc-step button:hover{border-color:#2F5597;color:#2F5597}.sjc-step button:disabled{opacity:.4;cursor:default}
  .sjc-step svg,.sjc-st svg,.sjc-fav svg{width:18px;height:18px;fill:currentColor}
  .sjc-step input{width:56px;height:36px;text-align:center;border:1px solid #E2E8F0;border-radius:8px;font:600 16px/1 inherit;font-variant-numeric:tabular-nums}
  .sjc-cetak-w{position:relative;display:inline-block}
  .sjc-surat .sjc-cetak{display:grid;place-items:center;width:36px;height:36px;padding:0;border:1px solid #E2E8F0;border-radius:8px;background:#F7F9FC;color:#0F172A;cursor:pointer}
  .sjc-surat .sjc-cetak:hover,.sjc-surat .sjc-cetak[aria-expanded=true]{border-color:#2F5597;color:#2F5597;box-shadow:0 0 0 2px #E8F0FE}.sjc-surat .sjc-cetak svg{width:18px;height:18px;fill:currentColor}
  .sjc-cetak-m{position:absolute;z-index:1000;top:40px;left:0;min-width:180px;padding:4px;background:#fff;border:1px solid #E2E8F0;border-radius:10px;box-shadow:0 6px 18px rgba(15,23,42,.14)}
  .sjc-cetak-m button{display:flex;width:100%;align-items:center;height:34px;padding:0 10px;border:0;border-radius:6px;background:none;color:#0F172A;font:14px/1 inherit;text-align:left;cursor:pointer;white-space:nowrap}
  .sjc-cetak-m button:hover,.sjc-cetak-m button:focus-visible{background:#E8F0FE;outline:0}.sjc-cetak-m button:disabled{color:#94A3B8;cursor:default;background:none}
  .sjc-cetak-m button small{margin-left:auto;padding-left:12px;color:#94A3B8;font-size:12px}
  .sjc-cetak-m .gp{display:block;border-top:1px solid #EEF1F5;margin-top:4px;padding-top:4px}.sjc-cetak-m .gp button{color:#2F5597;font-size:13px}
  .sjc-surat .sjc-rentang{color:#586579;font-variant-numeric:tabular-nums;min-width:120px}
  .sjc-surat .sjc-dg{flex:1 1 260px;min-width:0;height:36px;border:1px solid #E2E8F0;border-radius:8px;padding:0 10px;font:inherit}
  .sjc-st{display:inline-flex;align-items:center;gap:4px;font-size:13px;font-weight:600;flex-basis:100%}
  .sjc-st.ok{color:#2E7D32}.sjc-st.awas{color:#B45309}.sjc-st.info{color:#586579}
  .sjc-fav{display:flex;flex-direction:column;gap:8px;margin:0 0 12px;padding:12px;border:1px solid #dce5f2;border-radius:12px;background:#f6f9fe}
  .sjc-fav .kat{display:grid;grid-template-columns:160px minmax(0,1fr);gap:12px;align-items:start}
  .sjc-fav .katn{display:flex;align-items:center;gap:8px;min-height:32px;font-size:13px;font-weight:600;color:#142033}
  .sjc-fav .katn i{flex:none;width:24px;height:24px;display:grid;place-items:center;border-radius:999px;background:#e6f0ff;color:#1d6fe8;font-style:normal;font-size:12px;font-weight:700}
  .sjc-fav .kodes{display:grid;grid-template-columns:repeat(auto-fill,64px);gap:8px;min-width:0}
  .sjc-fav button{width:64px;height:32px;padding:0;border:1px solid #c3d2e8;border-radius:999px;background:#fff;color:#142033;font-size:12px;font-weight:600;font-variant-numeric:tabular-nums;text-align:center;cursor:pointer}
  .sjc-fav button:hover{border-color:#1d6fe8;color:#1d6fe8}.sjc-fav button[aria-pressed=true]{background:#e6f0ff;border-color:#1d6fe8;color:#1d6fe8}
  .sjc-fav button:focus-visible{outline:2px solid #1d6fe8;outline-offset:2px}
  .sjc-fav .sjc-fav-j{display:inline-flex;align-items:center;gap:4px;color:#5a6b85;font-size:12px;font-weight:600}
  @media (max-width:680px){.sjc-fav .kat{grid-template-columns:1fr;gap:8px}}
  .sjc-kunci{display:inline-block;margin-left:8px;padding:1px 6px;border:1px solid #E2E8F0;border-radius:6px;color:#586579;font:600 11px/1.4 inherit;vertical-align:middle}`;

  function setNilai(el, v) {
    const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : el.tagName === 'SELECT' ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, v);
    el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true }));
  }
  const kp = () => document.getElementById('KodePenyakit');
  const icdTerpilih = () => { const s = kp(); return s ? [...s.options].filter(o => o.selected && o.value).map(o => ({ kode: o.value, teks: bersih(o.textContent) })) : []; };

  /* ---------- 1. Surat istirahat ---------- */
  function pasangSurat() {
    if (document.getElementById('sjcSurat')) return;
    /* tempat: di baris Status Kunjungan (dekat Simpan, selalu terlihat); cadangan: baris sendiri di bawah Tindak Lanjut */
    const stk = document.getElementById('StatusKunjunganID'), tdSt = stk && stk.closest('td'), fgSt = stk && !tdSt && stk.closest('.form-group');
    const tl = document.getElementById('TindakLanjutPengobatanId'), trTl = tl && tl.closest('tr');
    if (!tdSt && !fgSt && !trTl) return;
    const td = document.createElement('div'); td.id = 'sjcSurat'; td.className = 'sjc-surat-blok';
    td.innerHTML = `<span class="sjc-lbl" id="sjcLbl">Surat istirahat</span><div class="sjc-surat">
      <span class="sjc-step" role="group" aria-labelledby="sjcLbl"><button type="button" data-d="-1" aria-label="Kurangi hari">${IK.min}</button><input id="sjcHari" inputmode="numeric" aria-label="Jumlah hari istirahat" value="0"><button type="button" data-d="1" aria-label="Tambah hari">${IK.plus}</button></span>
      <span class="sjc-rentang" id="sjcRentang">Tidak perlu</span>
      <span class="sjc-cetak-w"><button type="button" class="sjc-cetak" id="sjcCetak" title="Cetak surat" aria-label="Cetak surat" aria-haspopup="menu" aria-expanded="false">${IK.cetak}</button>
      <span class="sjc-cetak-m" id="sjcCetakM" role="menu" hidden><button type="button" role="menuitem" data-s="sakit">Surat Sakit<small></small></button><button type="button" role="menuitem" data-s="berobat">Surat Berobat</button><button type="button" role="menuitem" data-s="sehat">Surat Sehat</button>
      <span class="gp"><button type="button" role="menuitem" data-s="ganti">Ganti printer…</button></span></span></span>
      <input class="sjc-dg" id="sjcDg" aria-label="Diagnosa di surat" placeholder="Diagnosa di surat (dari ICD-10)">
      <span class="sjc-st info" id="sjcSt" role="status" aria-live="polite"></span></div>`;
    if (tdSt) tdSt.appendChild(td);
    else if (fgSt) {                                   // C-CARE asli: Status Kunjungan di kotak form-group (bukan tabel) → baris sendiri tepat di bawahnya
      const fg = document.createElement('div'); fg.className = 'form-group sjc-surat-fg';
      fg.innerHTML = '<div class="col-md-3 text-bold"><p class="media-body">Surat istirahat</p><p class="media-right">:</p></div><div class="col-md-8"></div>';
      td.querySelector('.sjc-lbl').hidden = true; td.classList.add('tanpa-garis');
      fg.querySelector('.col-md-8').appendChild(td); fgSt.after(fg);
    } else {
      const tr = document.createElement('tr'), lbl = trTl.cells[0].cloneNode(false), sel = document.createElement('td');
      lbl.textContent = 'Surat istirahat'; td.querySelector('.sjc-lbl').hidden = true;
      sel.colSpan = Math.max(1, trTl.cells.length - 1); sel.appendChild(td); tr.append(lbl, sel); trTl.after(tr);
    }
    const hari = td.querySelector('#sjcHari'), dg = td.querySelector('#sjcDg'), st = td.querySelector('#sjcSt'), rentang = td.querySelector('#sjcRentang');
    const cetak = td.querySelector('#sjcCetak');
    let token = null, tersembunyi = [], dgManual = false, tunda = null, tersimpan = null;
    const status = (k, t) => { st.className = 'sjc-st ' + k; st.innerHTML = (k === 'ok' ? IK.ok : k === 'awas' ? IK.awas : IK.jam) + '<span></span>'; st.lastChild.textContent = t; st.hidden = !t; };
    const n = () => Math.max(0, Math.min(30, parseInt(hari.value, 10) || 0));
    const tanggal = () => ({ mulai: wib(), selesai: wib(Math.max(0, n() - 1)) });
    const dgOtomatis = () => icdTerpilih().map(x => x.teks.replace(/^[A-Z]\d+(\.\d+)?\s*\/\s*/, '')).join(', ');
    function gambar() {
      const k = n(), t = tanggal();
      td.querySelector('[data-d="-1"]').disabled = k === 0;
      rentang.textContent = k ? `${k} hari · ${tglPendek(t.mulai)}${k > 1 ? '–' + tglPendek(t.selesai) : ''}` : 'Tidak perlu';
      dg.hidden = !k;
      if (k && !dgManual) dg.value = dgOtomatis();
    }
    async function bacaForm() {                                      // nilai yang sudah tersimpan + token formulir
      const d = new DOMParser().parseFromString(await (await fetch('/RekapRekamMedis/SuratKeteranganSakit/' + ID, { credentials: 'include', cache: 'no-store', priority: 'low' })).text(), 'text/html');
      const f = d.querySelector('form'); if (!f) throw new Error('formulir surat tidak ditemukan');
      token = (f.querySelector('[name=__RequestVerificationToken]') || {}).value || token;
      tersembunyi = $$('input[type=hidden]', f).filter(i => i.name && i.name !== '__RequestVerificationToken').map(i => [i.name, i.value]);   // Id, __Invariant, … persis seperti formulir C-CARE
      try { chrome.storage.local.set({ diagSurat: { waktu: Date.now(), ok: !!(f.querySelector('[name=Diagnosa]') && f.querySelector('[name=Tmt]') && f.querySelector('[name=Tst]') && token) } }); } catch (e) {}   // Periksa di C-CARE
      return { dg: bersih((f.querySelector('[name=Diagnosa]') || {}).value), mulai: (f.querySelector('[name=Tmt]') || {}).value || '', selesai: (f.querySelector('[name=Tst]') || {}).value || '' };
    }
    async function simpan() {
      const k = n(); if (!k) return;
      const t = tanggal(), dgv = bersih(dg.value);
      if (!dgv) { status('awas', 'Isi diagnosa di surat dulu (pilih ICD-10 atau ketik).'); return; }
      status('info', 'Mengisi surat sakit di C-CARE…');
      try {
        if (!token) await bacaForm();
        const body = new URLSearchParams(tersembunyi.length ? tersembunyi : [['Id', ID]]);
        body.append('Diagnosa', dgv); body.append('Tmt', t.mulai); body.append('Tst', t.selesai); body.append('__RequestVerificationToken', token);
        await fetch('/RekapRekamMedis/SuratKeteranganSakit/' + ID, { method: 'POST', body, credentials: 'include' });
        const cek = await bacaForm();                                 // pastikan benar-benar tersimpan
        if (cek.mulai === t.mulai && cek.selesai === t.selesai) { tersimpan = cek; status('ok', `Terisi di C-CARE ${new Date().toTimeString().slice(0, 5).replace(':', '.')} · perawat tinggal mencetak (Detail → Cetak Surat Keterangan Sakit)`); }
        else status('awas', 'Terkirim, tetapi C-CARE tidak menampilkannya kembali. Periksa di Detail → Cetak Surat Keterangan Sakit.');
      } catch (e) { status('awas', 'Gagal mengisi surat sakit: ' + (e.message || e) + '. Coba ubah jumlah hari lagi.'); }
    }
    const jadwal = () => { clearTimeout(tunda); gambar(); if (n()) { status('info', 'Akan diisi ke C-CARE…'); tunda = setTimeout(simpan, 1200); } else status('info', tersimpan && tersimpan.mulai ? `Surat sakit sudah terisi sebelumnya (${tglId(tersimpan.mulai)}–${tglId(tersimpan.selesai)}); ubah di Detail bila perlu dibatalkan.` : ''); };
    td.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { hari.value = Math.max(0, Math.min(30, n() + +b.dataset.d)); jadwal(); });
    hari.addEventListener('input', () => { hari.value = hari.value.replace(/\D/g, '').slice(0, 2); jadwal(); });
    hari.addEventListener('keydown', e => { if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); hari.value = Math.max(0, Math.min(30, n() + (e.key === 'ArrowUp' ? 1 : -1))); jadwal(); } });
    dg.addEventListener('input', () => { dgManual = true; clearTimeout(tunda); if (n()) { status('info', 'Akan diisi ke C-CARE…'); tunda = setTimeout(simpan, 1500); } });
    const s = kp(); if (s) { s.addEventListener('change', () => { if (!dgManual && n()) { gambar(); jadwal(); } }); document.addEventListener('isicepat-ubah', e => { if (/KodePenyakit/.test(e.detail || '') && !dgManual && n()) { gambar(); jadwal(); } }); }
    /* Ikon Cetak → menu kecil: Surat Sakit (formulir C-CARE, POST seperti tombol Cetak-nya; isian disimpan dulu bila belum),
       Surat Berobat & Sehat (/Report/…/{id}, PDF dari data CPPT yang sudah tersimpan). Di Alvisya Browser PDF langsung ke
       printer terakhir; "Ganti printer" = ?sjcPilih=1 → jendela pilihan printer muncul sekali. Di Chrome menjadi unduhan. */
    const menu = td.querySelector('#sjcCetakM');
    const tutupMenu = (fokus) => { menu.hidden = true; cetak.setAttribute('aria-expanded', 'false'); if (fokus) cetak.focus(); };
    const itemMenu = () => $$('button:not(:disabled)', menu);
    cetak.onclick = () => {
      if (!menu.hidden) return tutupMenu();
      const sk = menu.querySelector('[data-s=sakit]'); sk.disabled = !n(); sk.lastChild.textContent = n() ? `${n()} hari` : 'isi hari dulu';
      menu.querySelector('[data-s=ganti]').textContent = S.ganti ? 'Printer dipilih saat cetak ✓' : 'Ganti printer…';
      menu.hidden = false; cetak.setAttribute('aria-expanded', 'true'); (itemMenu()[0] || cetak).focus();
    };
    menu.addEventListener('keydown', e => {
      const it = itemMenu(), i = it.indexOf(document.activeElement);
      if (e.key === 'Escape') { e.preventDefault(); tutupMenu(true); }
      else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); it[(i + (e.key === 'ArrowDown' ? 1 : it.length - 1)) % it.length].focus(); }
    });
    document.addEventListener('click', e => { if (!menu.hidden && !e.target.closest('.sjc-cetak-w')) tutupMenu(); }, true);
    const S = window.__sjcSurat;
    async function cetakSakit() {
      clearTimeout(tunda);
      const t = tanggal();
      if (!tersimpan || tersimpan.mulai !== t.mulai || tersimpan.selesai !== t.selesai || tersimpan.dg !== bersih(dg.value)) await simpan();
      if (!tersimpan || tersimpan.mulai !== t.mulai) return;           // simpan gagal: pesan sudah tampil
      await bacaForm();                                                 // token formulir terbaru
      S.kirimSakit(ID, { tersembunyi, token, dg: tersimpan.dg, mulai: tersimpan.mulai, selesai: tersimpan.selesai });
      status('ok', 'Surat Sakit dikirim ke pencetak…');
    }
    menu.addEventListener('click', async e => {
      const b = e.target.closest('button[data-s]'); if (!b || b.disabled) return;
      const jenis = b.dataset.s;
      if (jenis === 'ganti') { S.ganti = !S.ganti; b.textContent = S.ganti ? 'Printer dipilih saat cetak ✓' : 'Ganti printer…'; return; }
      tutupMenu(true); cetak.disabled = true;
      try {
        if (jenis === 'sakit') await cetakSakit();
        else { S.bingkai(S.urlLain(jenis, ID)); status('ok', `Surat ${jenis === 'berobat' ? 'Berobat' : 'Sehat'} dikirim ke pencetak (memakai data CPPT yang sudah disimpan)…`); }
      } catch (err) { status('awas', 'Surat tidak bisa dicetak: ' + (err.message || err)); }
      finally { setTimeout(() => { cetak.disabled = false; }, 2500); }
    });
    gambar(); status('info', '');
    bacaForm().then(v => {                                           // sudah pernah diisi → tampilkan
      tersimpan = v;
      if (v.mulai && v.selesai) {
        const k = Math.round((Date.parse(v.selesai) - Date.parse(v.mulai)) / 864e5) + 1;
        if (k > 0 && k <= 30) { hari.value = k; dgManual = !!v.dg; dg.value = v.dg; gambar(); }
        status('ok', `Sudah terisi di C-CARE: ${tglId(v.mulai)}–${tglId(v.selesai)}`);
      }
    }).catch(() => {});
  }

  /* ---------- 2. ICD-10 favorit ---------- */
  async function pasangFavorit() {
    const s = kp(); if (!s) return;
    const trDg = s.closest('tr'), sel = trDg ? [...trDg.cells].find(c => c.contains(s)) : s.parentElement;
    if (!sel || sel.querySelector('.sjc-fav')) return;
    const { icdFavorit = {}, icdPilihan = [], icdKategori = [] } = await chrome.storage.local.get(['icdFavorit', 'icdPilihan', 'icdKategori']);
    /* kategori yang Anda susun (Pengaturan → Tampilan) didahulukan; bila kosong → daftar 1–12 sendiri, lalu 12 tersering */
    const kat = icdKategori.filter(k => k && (k.kode || []).length);
    const top = icdPilihan.filter(x => x && x.kode).length
      ? icdPilihan.filter(x => x && x.kode).slice(0, 12).map(x => [x.kode, { teks: x.teks || x.kode }])
      : Object.entries(icdFavorit).sort((a, b) => b[1].n - a[1].n || b[1].t - a[1].t).slice(0, 12);
    const grup = kat.length ? kat.map(k => ({ nama: k.nama, isi: k.kode.map(x => [x.kode, { teks: x.teks || x.kode }]) })) : top.length ? [{ nama: 'Sering dipakai', isi: top }] : [];
    grup.forEach(g => g.isi.forEach(([k, x]) => { if (!icdFavorit[k] || kat.length) icdFavorit[k] = Object.assign({}, icdFavorit[k], x); }));
    const w = document.createElement('div'); w.className = 'sjc-fav'; w.setAttribute('role', 'group'); w.setAttribute('aria-label', 'Diagnosa cepat ICD-10');
    if (!grup.length) { w.innerHTML = `<span class="sjc-fav-j">${IK.bintang}Diagnosa cepat muncul setelah beberapa CPPT disimpan, atau susun kategorinya di Pengaturan</span>`; sel.prepend(w); return; }
    const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
    const titik = k => /^[A-Z]\d{3,}$/.test(k) ? k.slice(0, 3) + '.' + k.slice(3) : k;      // R509 → R50.9 (tampilan saja)
    w.innerHTML = `<span class="sjc-fav-j">Diagnosa cepat · arahkan tetikus untuk melihat nama</span>` + grup.map((g, i) => `<div class="kat"><span class="katn"><i>${i + 1}</i>${esc(g.nama)}</span><div class="kodes">${
      g.isi.map(([kode, x]) => { const nm = x.teks.replace(/^[A-Z]\d+(\.\d+)?\s*\/\s*/, ''); return `<button type="button" data-k="${esc(kode)}" title="${esc(titik(kode) + ' — ' + nm)}" aria-label="${esc(titik(kode) + ' ' + nm)}">${esc(titik(kode))}</button>`; }).join('')}</div></div>`).join('');
    sel.prepend(w);
    const tanda = () => { const ada = new Set(icdTerpilih().map(x => x.kode)); w.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(ada.has(b.dataset.k)))); };
    w.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      const x = icdFavorit[b.dataset.k]; let o = [...s.options].find(o => o.value === b.dataset.k);
      if (!o) { o = new Option(x.teks, b.dataset.k, false, false); s.appendChild(o); }
      o.selected = !o.selected; s.dispatchEvent(new Event('change', { bubbles: true })); tanda();
    });
    s.addEventListener('change', tanda); document.addEventListener('isicepat-ubah', e => { if (/KodePenyakit/.test(e.detail || '')) tanda(); }); tanda();
  }
  function catatFavorit() {                                          // dipanggil saat Simpan: hitung ICD-10 yang dipakai
    let icd = icdTerpilih(); if (!icd.length) return;
    /* v4.6.4: Simpan yang terulang di kunjungan yang sama (gagal simpan, klik dua kali) tidak dihitung lagi.
     * Penanda hanya di sessionStorage tab ini — tidak disimpan permanen. */
    const kunciSesi = 'sjcFav:' + location.pathname;
    let sudah = []; try { sudah = JSON.parse(sessionStorage.getItem(kunciSesi) || '[]'); } catch (e) {}
    icd = icd.filter(x => !sudah.includes(x.kode)); if (!icd.length) return;
    try { sessionStorage.setItem(kunciSesi, JSON.stringify(sudah.concat(icd.map(x => x.kode)))); } catch (e) {}
    chrome.storage.local.get('icdFavorit', ({ icdFavorit = {} }) => {
      icd.forEach(x => { const a = icdFavorit[x.kode] || { n: 0 }; icdFavorit[x.kode] = { n: a.n + 1, t: Date.now(), teks: x.teks }; });
      const k = Object.keys(icdFavorit); if (k.length > 300) k.sort((a, b) => icdFavorit[a].n - icdFavorit[b].n).slice(0, k.length - 300).forEach(x => delete icdFavorit[x]);
      chrome.storage.local.set({ icdFavorit });
    });
  }

  /* ---------- 5. Log anamnesa: Keluhan + Anamnesa + ICD-10 tiap CPPT disimpan (tanpa nama/No. RM) ----------
   * Bahan untuk nanti menyimpulkan diagnosa dari kata kunci (lihat Pengaturan → Tampilan → Log anamnesa). */
  function catatLogAnamnesa() {
    const icd = icdTerpilih();
    const potong = s => bersih(s).slice(0, 400);
    const keluhan = potong((document.getElementById('Keluhan') || {}).value);
    const anamnesa = potong((document.getElementById('AmnesaDokter') || {}).value);
    if (!icd.length && !keluhan && !anamnesa) return;                // tidak ada apa pun yang berarti untuk dicatat
    const kunciSesi = 'sjcLog:' + location.pathname;               // Simpan ulang kunjungan yang sama → perbarui catatan, bukan tambah
    let tLama = 0; try { tLama = +sessionStorage.getItem(kunciSesi) || 0; } catch (e) {}
    chrome.storage.local.get('logAnamnesa', ({ logAnamnesa = [] }) => {
      const baru = { t: Date.now(), keluhan, anamnesa, icd };
      const i = tLama ? logAnamnesa.findIndex(x => x.t === tLama) : -1;
      if (i >= 0) logAnamnesa[i] = baru; else logAnamnesa.push(baru);
      try { sessionStorage.setItem(kunciSesi, String(baru.t)); } catch (e) {}
      if (logAnamnesa.length > 3000) logAnamnesa = logAnamnesa.slice(logAnamnesa.length - 3000);   // batasi agar storage tidak membengkak
      chrome.storage.local.set({ logAnamnesa });
    });
  }

  /* ---------- 4. Diagnosa (isian utama) mengikuti ICD-10 terpilih ---------- */
  function pasangSinkronDiagnosa() {
    const dx = document.getElementById('Diagnosa'), s = kp();
    if (!dx || !s || window.__sjcSinkronDiagnosa) return; window.__sjcSinkronDiagnosa = true;
    const teksIcd = () => icdTerpilih().map(x => x.teks).join(', ');
    let otomatis = !bersih(dx.value);                       // kosong di awal → boleh diisi otomatis; sudah ada isi → dianggap manual, tidak ditimpa
    let sedangMengisi = false;
    function sinkron() {
      const teks = teksIcd(); if (!teks || !otomatis) return;
      sedangMengisi = true; setNilai(dx, teks); sedangMengisi = false;
    }
    dx.addEventListener('input', () => { if (!sedangMengisi) otomatis = false; });   // ketikan manual → berhenti mengikuti ICD-10 (sampai kolom dikosongkan & ICD-10 diganti lagi)
    dx.addEventListener('input', () => { if (!bersih(dx.value)) otomatis = true; });
    s.addEventListener('change', sinkron);
    document.addEventListener('isicepat-ubah', e => { if (/KodePenyakit/.test(e.detail || '')) sinkron(); });
  }

  /* ---------- 3. Ctrl+S = Simpan ---------- */
  function pasangPintasan() {
    const btn = document.getElementById('btn-simpan'); if (!btn) return;
    if (!btn.parentElement.querySelector('.sjc-kunci')) { const k = document.createElement('span'); k.className = 'sjc-kunci'; k.textContent = /Mac/i.test(navigator.platform) ? '⌘S' : 'Ctrl+S'; k.title = 'Pintasan Simpan (Alvisya Dokter)'; btn.after(k); }
    document.addEventListener('keydown', e => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey || e.key.toLowerCase() !== 's') return;
      if (!ATUR.pintasan) return;
      e.preventDefault();
      if ($$('.modal.in, .modal.show').some(x => x.offsetParent !== null)) return;   // ada jendela C-CARE terbuka → jangan
      btn.click();                                                    // tombol Simpan milik C-CARE (validasi C-CARE tetap berjalan)
    }, true);
  }

  const ATUR = { surat: true, favorit: true, pintasan: true, log: true };
  chrome.storage.local.get('isiCepat', ({ isiCepat: ic = {} }) => {
    if (ic.mati) return;
    ATUR.surat = !ic.suratMati; ATUR.favorit = !ic.favoritMati; ATUR.pintasan = !ic.pintasanMati; ATUR.log = !ic.logMati;
    document.head.appendChild(gaya);
    if (ATUR.surat) pasangSurat();
    if (ATUR.favorit) pasangFavorit();
    pasangPintasan();
    pasangSinkronDiagnosa();
    const f = document.getElementById('btn-simpan') && document.getElementById('btn-simpan').form;
    if (f) f.addEventListener('submit', () => { catatFavorit(); if (ATUR.log) catatLogAnamnesa(); }, true);
  });
})();
