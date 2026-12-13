/* CCare Perawat — Pengkajian Ulang dan Asuhan Keperawatan
 * - Data Subjektif: pencarian seperti ICD-10 (ketik kode/gejala → pilih → chip), + Keluhan jadi baris awal.
 * - Data Objektif: KU & TTV dasar otomatis.
 * - Diagnosa Keperawatan (SDKI): pencarian (kode/nama) + saran dari DS + favorit (sering dipakai).
 * - IMT/Status Gizi otomatis, Skala Nyeri 0–10, tarik Riwayat dari kunjungan sebelumnya.
 * - Pengingat: kelengkapan isian & penanda TTV di luar ambang (tidak memblokir simpan).
 * Bisa dinyalakan/dimatikan tanpa muat ulang; data ZIP update langsung dipakai. Semua isian tetap bisa diedit manual.
 */
(async function () {
  if (window.__ccpPengkajian) return;
  window.__ccpPengkajian = true;
  const C = window.CCP;
  if (!C) return;
  const $ = (id) => document.getElementById(id);

  /* ---------- data (diganti di tempat agar komponen langsung memakai data baru) ---------- */
  const DS = [], LBL = {}, SDKI_LIST = [];
  async function muatData() {
    let md = null;
    try { ({ masterData: md } = await chrome.storage.local.get('masterData')); } catch (e) {}
    const ds = md && Array.isArray(md.ds) && md.ds.length ? md.ds : (window.CCP_DS || []);
    const lbl = md && md.label ? md.label : (window.CCP_SDKI_LABEL || {});
    let list = md && Array.isArray(md.sdkiList) && md.sdkiList.length ? md.sdkiList : (window.CCP_SDKI_LIST || []);
    if (!list.length) list = Object.keys(lbl).sort().map((k) => ({ kode: k, nama: lbl[k] }));
    DS.splice(0, DS.length, ...ds);
    Object.keys(LBL).forEach((k) => delete LBL[k]); Object.assign(LBL, lbl);
    SDKI_LIST.splice(0, SDKI_LIST.length, ...list);
  }
  await muatData();
  let S = await C.setelan();

  const sdkiText = (k) => (LBL[k] ? k + ' ' + LBL[k] : k);
  const norm = (s) => (s || '').toLowerCase().replace(/[\[\]{}]/g, '');
  function ttvValue(key) {
    const g = (id) => { const e = $(id); return e && e.value !== '' ? e.value : null; };
    switch (key) {
      case 'ttv_skalanyeri': return g('SkalaNyeri') || '[0–10]';
      case 'ttv_rr': return g('Respirasi') || '[RR]';
      case 'ttv_spo2': return g('SaturasiO2') || '[SpO₂]';
      case 'ttv_suhu': return g('Suhu') || '[suhu]';
      case 'ttv_nadi': return g('Nadi') || '[nadi]';
      case 'ttv_td': { const s = g('Sistole'), d = g('Diastole'); return (s && d) ? s + '/' + d : '[sistole/diastole]'; }
      case 'ttv_imt': return g('Imt') || '[IMT]';
      default: return '[' + key + ']';
    }
  }
  const renderTeks = (tpl) => tpl.replace(/\{\{(.+?)\}\}/g, (_, k) => ttvValue(k.trim()));

  /* ================= siklus hidup: mulai / berhenti tanpa muat ulang ================= */
  let ac = null, sig = null, sisip = [], jalan = false;
  let refreshSaran = () => {}, tampilFavorit = () => {}, perbaruiKelengkapan = () => {}, tandaiTTV = () => {};

  function mulai() {
    const root = document.getElementById('PengkajianUlang_tab');
    if (!root || jalan) return;
    jalan = true; ac = new AbortController(); sig = { signal: ac.signal }; sisip = [];
    /* ============ Komponen pencarian seperti ICD-10 ============
     * opts: { placeholder, items, idOf, labelOf, matchOf, codeOf?, onChange } */
    function buildSearch(opts) {
      const wrap = document.createElement('div');
      wrap.className = 'ccp-dx';
      const cari = document.createElement('div');
      cari.className = 'ccp-dx-cari';
      const input = document.createElement('input');
      input.type = 'text';
      input.placeholder = opts.placeholder;
      const drop = document.createElement('div');
      drop.className = 'ccp-dx-drop';
      cari.appendChild(input); cari.appendChild(drop);
      const chipsEl = document.createElement('div');
      chipsEl.className = 'ccp-dx-chips';
      wrap.appendChild(cari); wrap.appendChild(chipsEl);

      const selected = []; // array of item
      let aktifIdx = -1, hasil = [], seq = 0, editItem = null;

      function sudahPilih(it) { return selected.some((s) => opts.idOf(s) === opts.idOf(it)); }
      function emit() { opts.onChange && opts.onChange(selected.slice()); }
      const adaPlaceholder = (t) => /\[[^\]]*\]/.test(t);
      const renderItem = (it) => (opts.renderOf ? opts.renderOf(it) : opts.labelOf(it));
      function pilihPlaceholder(dari) {
        const t = input.value; const re = /\[[^\]]*\]/g; let m, target = null;
        while ((m = re.exec(t))) { if (m.index >= (dari || 0)) { target = m; break; } }
        if (!target) { re.lastIndex = 0; target = re.exec(t); }
        if (target) { input.setSelectionRange(target.index, target.index + target[0].length); return true; }
        return false;
      }
      function masukEdit(it) {
        editItem = it; input.value = renderItem(it); drop.classList.remove('show'); input.classList.add('isi');
        input.focus(); setTimeout(() => { if (!pilihPlaceholder(0)) input.setSelectionRange(input.value.length, input.value.length); }, 0);
      }
      function komitEdit() {
        const teks = input.value.trim();
        input.classList.remove('isi');
        if (teks) { selected.push({ kode: opts.idOf(editItem) + '@' + (++seq), teks: teks, sdki: editItem.sdki || [] }); tampilChips(); emit(); }
        editItem = null; input.value = ''; render(''); input.focus();
      }

      function tampilChips() {
        chipsEl.innerHTML = '';
        selected.forEach((it) => {
          const c = document.createElement('span');
          c.className = 'ccp-dx-chip';
          c.appendChild(document.createTextNode(opts.labelOf(it)));
          const x = document.createElement('span'); x.className = 'x'; x.textContent = '×'; x.title = 'Hapus';
          x.addEventListener('click', () => { const i = selected.indexOf(it); if (i >= 0) { selected.splice(i, 1); tampilChips(); emit(); } });
          c.appendChild(x);
          chipsEl.appendChild(c);
        });
      }
      function tambah(it) {
        if (!sudahPilih(it)) { selected.push(it); tampilChips(); emit(); }
        input.value = ''; render(''); input.focus();
      }
      function render(q) {
        q = norm(q.trim());
        const qCode = q.replace(/[^0-9]/g, '');
        hasil = [];
        for (const it of opts.items) {
          const hay = norm(opts.matchOf(it));
          const code = opts.codeOf ? opts.codeOf(it).replace(/[^0-9]/g, '') : '';
          let ok = !q;
          if (!ok && qCode && code) ok = code.includes(qCode);
          if (!ok && q) ok = hay.includes(q);
          if (ok) hasil.push(it);
          if (hasil.length >= 20) break;
        }
        aktifIdx = -1;
        drop.innerHTML = '';
        if (!q && !hasil.length) { drop.classList.remove('show'); return; }
        if (!hasil.length) { drop.innerHTML = '<div class="ccp-dx-kosong">Tidak ada yang cocok.</div>'; drop.classList.add('show'); return; }
        hasil.forEach((it, i) => {
          const o = document.createElement('div');
          o.className = 'ccp-dx-opt' + (sudahPilih(it) ? ' terpilih' : '');
          if (opts.codeOf) {
            const kode = document.createElement('span'); kode.className = 'kode'; kode.textContent = opts.codeOf(it);
            const nama = document.createElement('span'); nama.className = 'nama'; nama.textContent = opts.secondOf ? opts.secondOf(it) : opts.labelOf(it);
            o.appendChild(kode); o.appendChild(nama);
          } else {
            const nama = document.createElement('span'); nama.className = 'nama'; nama.textContent = opts.labelOf(it);
            o.appendChild(nama);
          }
          o.addEventListener('mousedown', (e) => { e.preventDefault(); if (opts.editPlaceholder && adaPlaceholder(renderItem(it))) masukEdit(it); else tambah(it); });
          drop.appendChild(o);
        });
        drop.classList.add('show');
      }
      input.addEventListener('input', () => { if (!editItem) render(input.value); });
      input.addEventListener('focus', () => { if (!editItem) render(input.value); });
      input.addEventListener('blur', () => setTimeout(() => drop.classList.remove('show'), 150));
      input.addEventListener('keydown', (e) => {
        // mode isi placeholder
        if (editItem) {
          if (e.key === 'Enter') { e.preventDefault(); komitEdit(); }
          else if (e.key === 'Tab') { e.preventDefault(); pilihPlaceholder((input.selectionEnd || 0)); }
          else if (e.key === 'Escape') { e.preventDefault(); editItem = null; input.classList.remove('isi'); input.value = ''; render(''); }
          return;
        }
        const opt = drop.querySelectorAll('.ccp-dx-opt');
        if (e.key === 'ArrowDown') { e.preventDefault(); aktifIdx = Math.min(aktifIdx + 1, opt.length - 1); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); aktifIdx = Math.max(aktifIdx - 1, 0); }
        else if (e.key === 'Enter') {
          e.preventDefault();
          const it = hasil[aktifIdx] || hasil[0];
          if (it) { if (opts.editPlaceholder && adaPlaceholder(renderItem(it))) masukEdit(it); else tambah(it); }
          return;
        }
        else return;
        opt.forEach((el, i) => el.classList.toggle('aktif', i === aktifIdx));
        if (opt[aktifIdx]) opt[aktifIdx].scrollIntoView({ block: 'nearest' });
      });

      wrap.getSelected = () => selected.slice();
      wrap.tambahItem = (it) => tambah(it);
      wrap.sudahPilih = sudahPilih;
      return wrap;
    }

    /* ============ Data Subjektif — pencarian seperti ICD-10 ============ */
    const dsTextarea = $('DataSubyektif'), keluhan = $('Keluhan');
    let dsSearch;
    if (dsTextarea && keluhan) {
      const hint = document.createElement('p'); hint.className = 'ccp-hint';
      hint.textContent = 'Cari gejala/keluhan lalu pilih — tersusun otomatis ke Data Subjektif (tetap bisa diedit).';
      dsSearch = buildSearch({
        placeholder: 'Cari data subjektif (mis. nyeri, demam, batuk)…',
        items: DS,
        idOf: (it) => it.kode,
        labelOf: (it) => it.teks.replace(/\{\{.+?\}\}/g, () => '…'),
        matchOf: (it) => it.teks + ' ' + it.kat,
        editPlaceholder: true,
        renderOf: (it) => renderTeks(it.teks),
        onChange: () => rebuildDS(),
      });
      dsTextarea.insertAdjacentElement('beforebegin', dsSearch);
      dsTextarea.insertAdjacentElement('beforebegin', hint);
      hint.parentNode.insertBefore(hint, dsSearch);
      sisip.push(dsSearch, hint);
      const prefix = () => ($('noAutoamnesis')?.checked ? 'Keluarga mengatakan ' : 'Pasien mengatakan ');
      const stripSubj = (t) => t.replace(/^(Pasien|Keluarga|Ibu)\s+mengatakan\s+/i, '').trim();
      // isian DS yang sudah ada/diketik sendiri tidak ditimpa; muncul tombol "Susun ulang" sebagai gantinya
      let lastDS = '', tombolDS = null;
      function susunDS() {
        const parts = [];
        const k = (keluhan.value || '').trim();
        if (k) parts.push(stripSubj(k));
        dsSearch.getSelected().forEach((it) => parts.push(stripSubj(renderTeks(it.teks))));
        return parts.length ? prefix() + parts.join(', ') : '';
      }
      function tulisDS(v) { dsTextarea.value = v; lastDS = v; dsTextarea.dispatchEvent(new Event('change', { bubbles: true })); if (tombolDS) tombolDS.style.display = 'none'; }
      function rebuildDS() {
        // satu kalimat: "Pasien mengatakan <keluhan>, <gejala>, <gejala>" (koma-spasi, cepat dirangkai)
        const baru = susunDS();
        if (dsTextarea.value.trim() && dsTextarea.value !== lastDS) {
          if (baru && baru !== dsTextarea.value) {
            if (!tombolDS) {
              tombolDS = document.createElement('div'); tombolDS.className = 'ccp-row';
              const b = document.createElement('button'); b.type = 'button'; b.className = 'ccp-btn'; b.textContent = 'Susun ulang Data Subjektif dari pilihan';
              const nt = document.createElement('span'); nt.className = 'ccp-note warn'; nt.textContent = 'Data Subjektif sudah berisi/diedit — tidak ditimpa otomatis.';
              b.addEventListener('click', () => tulisDS(susunDS()));
              tombolDS.appendChild(b); tombolDS.appendChild(nt);
              dsTextarea.insertAdjacentElement('afterend', tombolDS); sisip.push(tombolDS);
            }
            tombolDS.style.display = '';
          }
        } else tulisDS(baru);
        refreshSaran();
      }
      keluhan.addEventListener('input', rebuildDS, sig);
      $('yesAutoamnesis')?.addEventListener('change', rebuildDS, sig);
      $('noAutoamnesis')?.addEventListener('change', rebuildDS, sig);
      window._ccpRebuildDS = rebuildDS;
    }

    /* ============ Data Objektif — hanya baris dasar KU + TTV (tanpa pemilih) ============ */
    const doTextarea = $('DataObyektif');
    let doBox; // sengaja tidak dipakai lagi; saran diagnosa memakai DS saja
    if (doTextarea) {
      const sgTeks = () => { const s = $('StatusGiziId'); return s && s.selectedIndex > 0 ? s.options[s.selectedIndex].text.toLowerCase() : ''; };
      const dasarTTV = () => 'TD ' + ttvValue('ttv_td') + ' mmHg, N ' + ttvValue('ttv_nadi') + 'x/menit, RR ' + ttvValue('ttv_rr') + 'x/menit, S ' + ttvValue('ttv_suhu') + ' °C, SpO₂ ' + ttvValue('ttv_spo2') + '%, IMT ' + ttvValue('ttv_imt') + (sgTeks() ? ' (' + sgTeks() + ')' : '');
      const baris = () => 'Keadaan umum baik, kesadaran compos mentis. ' + dasarTTV();
      let lastDO = doTextarea.value;
      function rebuildDO() {
        // hanya isi bila kosong atau belum diedit manual (sama dengan hasil kita sebelumnya)
        if (!doTextarea.value.trim() || doTextarea.value === lastDO) { doTextarea.value = baris(); lastDO = doTextarea.value; }
      }
      rebuildDO();
      ['TinggiBadan', 'BeratBadan', 'Respirasi', 'Nadi', 'Sistole', 'Diastole', 'Suhu', 'SaturasiO2', 'StatusGiziId'].forEach((id) => { $(id)?.addEventListener('input', rebuildDO, sig); $(id)?.addEventListener('change', rebuildDO, sig); });
    }

    /* ============ Autoanamnesis terpilih otomatis ============ */
    const yesAuto = $('yesAutoamnesis'), noAuto = $('noAutoamnesis');
    if (yesAuto && noAuto && !yesAuto.checked && !noAuto.checked) { yesAuto.checked = true; yesAuto.dispatchEvent(new Event('change', { bubbles: true })); }

    /* ============ Keadaan Umum = Baik ============ */
    const ku = $('KeadaanUmumID');
    if (ku && !ku.value) { const o = [...ku.options].find((x) => /^baik$/i.test(x.text.trim())); if (o) { ku.value = o.value; ku.dispatchEvent(new Event('change', { bubbles: true })); } }

    /* ============ Skala Nyeri 0–10 ============ */
    const sn = $('SkalaNyeri');
    if (sn && !sn.parentElement.querySelector('.ccp-nyeri')) {
      sn.min = 0; sn.max = 10;
      const row = document.createElement('div'); row.className = 'ccp-nyeri'; const chips = [];
      const paint = () => chips.forEach((c, i) => c.classList.toggle('on', String(i) === String(sn.value)));
      for (let i = 0; i <= 10; i++) { const b = document.createElement('span'); b.textContent = i; b.addEventListener('click', () => { sn.value = i; sn.dispatchEvent(new Event('input', { bubbles: true })); paint(); }); row.appendChild(b); chips.push(b); }
      sn.insertAdjacentElement('afterend', row); sisip.push(row); sn.addEventListener('input', paint, sig); paint();
    }

    /* ============ IMT & Status Gizi otomatis ============ */
    const tb = $('TinggiBadan'), bb = $('BeratBadan'), imtInput = $('Imt'), sgSelect = $('StatusGiziId');
    function hitungGizi() {
      const t = parseFloat(tb?.value), b = parseFloat(bb?.value);
      if (!t || !b || !imtInput) return;
      const imt = b / ((t / 100) * (t / 100));
      imtInput.value = imt.toFixed(2);
      if (!sgSelect) return;
      const label = imt < 18.5 ? 'Berat badan di bawah normal' : imt < 25 ? 'Berat badan normal' : imt < 30 ? 'Berat badan berlebih' : 'Obesitas';
      const o = [...sgSelect.options].find((x) => x.text.trim() === label);
      if (o) { sgSelect.value = o.value; sgSelect.dispatchEvent(new Event('change', { bubbles: true })); }
    }
    tb?.addEventListener('input', hitungGizi, sig); bb?.addEventListener('input', hitungGizi, sig);

    /* ============ Tarik Riwayat dari kunjungan sebelumnya ============ */
    const riwayatIds = { RiwayatAlergi: 'Riwayat Alergi Obat', RiwayatPenyakit: 'Riwayat Penyakit', RiwayatPengobatan: 'Riwayat Pengobatan' };
    const rFirst = $('RiwayatAlergi');
    if (rFirst) {
      const row = document.createElement('div'); row.className = 'ccp-row';
      const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'ccp-btn'; btn.textContent = 'Tarik dari riwayat kunjungan';
      const note = document.createElement('span'); note.className = 'ccp-note';
      row.appendChild(btn); row.appendChild(note); rFirst.insertAdjacentElement('beforebegin', row); sisip.push(row);
      btn.addEventListener('click', async () => {
        btn.disabled = true; note.textContent = 'Mencari…'; note.className = 'ccp-note';
        try {
          const curId = (location.pathname.match(/Poli\/Ubah\/(\d+)/) || [])[1];
          const table = document.querySelector('#RiwayatPoli_tab table');
          const hrefs = table ? [...table.querySelectorAll('a[href*="/Poli/Detail/"]')].map((a) => a.getAttribute('href')) : [];
          const past = [...new Set(hrefs)].filter((h) => !curId || !h.includes('/Poli/Detail/' + curId));
          const hasil = {};
          for (const h of past) {
            const html = await fetch(h, { credentials: 'include' }).then((r) => r.text());
            const d = new DOMParser().parseFromString(html, 'text/html');
            const rows = [...d.querySelectorAll('.row')].filter((r) => r.querySelector('.col-md-4') && r.querySelector('.col-md-8'));
            const kv = {};
            rows.forEach((r) => { kv[r.querySelector('.col-md-4').innerText.trim().replace(/\s*:\s*$/, '')] = r.querySelector('.col-md-8').innerText.trim(); });
            Object.entries(riwayatIds).forEach(([id, label]) => { if (!hasil[id]) { const v = kv[label]; if (v && v !== '-') hasil[id] = v; } });
            if (Object.keys(hasil).length === 3) break;
          }
          let isi = 0;
          Object.keys(riwayatIds).forEach((id) => { const el = $(id); const kosong = el && (!el.value || el.value.trim() === '-' || el.value.trim() === ''); if (el && hasil[id] && kosong) { el.value = hasil[id]; isi++; } });
          note.textContent = isi ? ('Terisi ' + isi + ' isian. Mohon periksa kembali.') : 'Tidak ada riwayat sebelumnya yang relevan.';
          note.className = isi ? 'ccp-note' : 'ccp-note warn';
        } catch (e) { note.textContent = 'Gagal: ' + (e.message || e); note.className = 'ccp-note warn'; }
        finally { btn.disabled = false; }
      });
    }

    /* ============ Diagnosa Keperawatan (SDKI) — pencarian seperti ICD-10 ============ */
    let dxSearch;
    const dk = $('DiagnosaKeperawatan');
    if (dk) {
      const hint = document.createElement('p'); hint.className = 'ccp-hint';
      hint.textContent = 'Cari diagnosa SDKI (kode mis. 77, atau nama mis. nyeri) lalu pilih. Tersimpan sebagai "D.xxxx Nama, …".';
      const saranRow = document.createElement('div'); saranRow.className = 'ccp-dx-saran';
      const favRow = document.createElement('div'); favRow.className = 'ccp-dx-saran ccp-dx-fav';
      let memuatLama = true, kodeSebelum = new Set();
      dxSearch = buildSearch({
        placeholder: 'Cari diagnosa SDKI (kode atau nama)…',
        items: SDKI_LIST,
        idOf: (it) => it.kode,
        labelOf: (it) => it.kode + ' ' + it.nama,
        secondOf: (it) => it.nama,
        codeOf: (it) => it.kode,
        matchOf: (it) => it.kode + ' ' + it.nama,
        onChange: (sel) => {
          dk.value = sel.map((s, i) => (i + 1) + '. ' + s.kode + ' ' + s.nama).join('\n');
          isiRencanaTindakan(sel);
          const kini = new Set(sel.map((s) => s.kode));
          if (!memuatLama) [...kini].filter((k) => !kodeSebelum.has(k)).forEach(catatPakai);
          kodeSebelum = kini;
          tampilFavorit();
          perbaruiKelengkapan();
        },
      });

      /* --- Rencana & Tindakan Keperawatan terisi otomatis dari saran tiap diagnosa --- */
      const rencanaEl = $('RencanaKeperawatan'), tindakanEl = $('TindakanKeperawatan');
      let lastRencana = rencanaEl ? rencanaEl.value : '', lastTindakan = tindakanEl ? tindakanEl.value : '';
      const asLines = (v) => (v == null ? [] : Array.isArray(v) ? v.map((x) => String(x).trim()).filter(Boolean) : String(v).split(/\r?\n/).map((x) => x.trim()).filter(Boolean));
      function susun(sel, ambil) {
        // daftar baris polos (tanpa nomor, tanpa judul diagnosa)
        const lines = [];
        sel.forEach((s) => asLines(ambil(s)).forEach((l) => lines.push(l)));
        return lines.join('\n');
      }
      function diedit(el, last) { return el && el.value.trim() !== '' && el.value !== last; }
      function isiRencanaTindakan(sel) {
        if (rencanaEl) { const baru = susun(sel, (s) => s.rencana); if (baru && !diedit(rencanaEl, lastRencana)) { rencanaEl.value = baru; lastRencana = baru; } }
        if (tindakanEl) { const baru = susun(sel, (s) => s.tindakan); if (baru && !diedit(tindakanEl, lastTindakan)) { tindakanEl.value = baru; lastTindakan = baru; } }
        perbaruiTombolIsiUlang(sel);
      }
      // tombol "Isi ulang dari saran SDKI" muncul bila isi berbeda dari saran (mis. setelah diketik sendiri)
      let tombolIsiUlang = null;
      function adaSaran(sel) { return sel.some((s) => asLines(s.rencana).length || asLines(s.tindakan).length); }
      function perbaruiTombolIsiUlang(sel) {
        const perlu = adaSaran(sel) && (diedit(rencanaEl, lastRencana) || diedit(tindakanEl, lastTindakan));
        if (perlu && !tombolIsiUlang && tindakanEl) {
          const row = document.createElement('div'); row.className = 'ccp-row';
          tombolIsiUlang = document.createElement('button'); tombolIsiUlang.type = 'button'; tombolIsiUlang.className = 'ccp-btn';
          tombolIsiUlang.textContent = 'Isi ulang rencana & tindakan dari saran SDKI';
          tombolIsiUlang.addEventListener('click', () => {
            const sel2 = dxSearch.getSelected();
            if (rencanaEl) { const b = susun(sel2, (s) => s.rencana); if (b) { rencanaEl.value = b; lastRencana = b; } }
            if (tindakanEl) { const b = susun(sel2, (s) => s.tindakan); if (b) { tindakanEl.value = b; lastTindakan = b; } }
            perbaruiTombolIsiUlang(sel2);
          });
          row.appendChild(tombolIsiUlang); tindakanEl.insertAdjacentElement('afterend', row); sisip.push(row);
        }
        if (tombolIsiUlang) tombolIsiUlang.parentElement.style.display = perlu ? '' : 'none';
      }
      dk.insertAdjacentElement('beforebegin', hint);
      dk.insertAdjacentElement('beforebegin', saranRow);
      dk.insertAdjacentElement('beforebegin', dxSearch);
      // urutkan: hint, saran, search
      dxSearch.parentNode.insertBefore(hint, dxSearch);
      dxSearch.parentNode.insertBefore(saranRow, dxSearch);
      dxSearch.parentNode.insertBefore(favRow, saranRow);
      sisip.push(hint, saranRow, favRow, dxSearch);

      // muat isian lama DiagnosaKeperawatan (bila ada "D.xxxx") jadi chip
      const lama = (dk.value || '').match(/D\.\d{4}/g);
      if (lama) lama.forEach((kode) => { const it = SDKI_LIST.find((x) => x.kode === kode) || { kode, nama: (LBL[kode] || '').trim() }; dxSearch.tambahItem(it); });
      memuatLama = false;

      /* --- favorit: 5 diagnosa yang paling sering dipakai (hitungan lokal, tanpa data pasien) --- */
      async function catatPakai(kode) {
        try { const { sdkiPakai = {} } = await chrome.storage.local.get('sdkiPakai'); sdkiPakai[kode] = (sdkiPakai[kode] || 0) + 1; await chrome.storage.local.set({ sdkiPakai }); } catch (e) {}
      }
      tampilFavorit = async function () {
        favRow.innerHTML = '';
        if (!S.sdkiFavorit) return;
        let pakai = {};
        try { ({ sdkiPakai: pakai = {} } = await chrome.storage.local.get('sdkiPakai')); } catch (e) {}
        const top = Object.entries(pakai).sort((a, b) => b[1] - a[1]).map(([k]) => k).filter((k) => !dxSearch.sudahPilih({ kode: k })).slice(0, 5);
        favRow.innerHTML = '';
        if (!top.length) return;
        const lbl = document.createElement('span'); lbl.className = 'lbl'; lbl.textContent = 'Sering dipakai:'; favRow.appendChild(lbl);
        top.forEach((k) => {
          const it = SDKI_LIST.find((x) => x.kode === k) || { kode: k, nama: (LBL[k] || '').trim() };
          const c = document.createElement('span'); c.className = 'ccp-dx-saranchip fav'; c.textContent = sdkiText(k);
          c.addEventListener('click', () => { dxSearch.tambahItem(it); refreshSaran(); });
          favRow.appendChild(c);
        });
      };
      tampilFavorit();

      refreshSaran = function () {
        const items = [...(dsSearch?.getSelected() || []), ...(doBox?.getSelected() || [])];
        const hit = new Map();
        items.forEach((it) => (it.sdki || []).forEach((k) => hit.set(k, (hit.get(k) || 0) + 1)));
        const top = [...hit.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k]) => k).filter((k) => !dxSearch.sudahPilih({ kode: k }));
        saranRow.innerHTML = '';
        if (!top.length) return;
        const lbl = document.createElement('span'); lbl.className = 'lbl'; lbl.textContent = 'Saran:'; saranRow.appendChild(lbl);
        top.forEach((k) => {
          const it = SDKI_LIST.find((x) => x.kode === k) || { kode: k, nama: (LBL[k] || '').trim() };
          const c = document.createElement('span'); c.className = 'ccp-dx-saranchip'; c.textContent = sdkiText(k) + ' +';
          c.addEventListener('click', () => { dxSearch.tambahItem(it); refreshSaran(); });
          saranRow.appendChild(c);
        });
      };
      refreshSaran();
    }

    pasangPengingat(root);
    C.log('info', 'pengkajian', 'Bantuan Pengkajian Ulang aktif.');
  }

  function berhenti() {
    if (!jalan) return;
    jalan = false;
    try { ac.abort(); } catch (e) {}
    sisip.forEach((n) => { try { n.remove(); } catch (e) {} });
    sisip = [];
    document.querySelectorAll('.ccp-ttv-tinggi, .ccp-ttv-rendah, .ccp-kosong').forEach((el) => {
      el.classList.remove('ccp-ttv-tinggi', 'ccp-ttv-rendah', 'ccp-kosong');
      if (el.dataset.ccpJudul !== undefined) { el.title = el.dataset.ccpJudul; delete el.dataset.ccpJudul; }
    });
    refreshSaran = () => {}; tampilFavorit = () => {}; perbaruiKelengkapan = () => {}; tandaiTTV = () => {};
  }

  /* ================= pengingat (P2): kelengkapan & TTV di luar ambang ================= */
  const WAJIB = [['Keluhan', 'Keluhan'], ['Sistole', 'TD sistole'], ['Diastole', 'TD diastole'], ['Nadi', 'Nadi'], ['Respirasi', 'RR'], ['Suhu', 'Suhu'], ['SaturasiO2', 'SpO₂'], ['DiagnosaKeperawatan', 'Diagnosa keperawatan']];
  function pasangPengingat(root) {
    const bar = document.createElement('div'); bar.className = 'ccp-lengkap'; bar.setAttribute('role', 'status');
    root.insertAdjacentElement('afterbegin', bar); sisip.push(bar);
    const kosong = () => WAJIB.filter(([id]) => $(id)).filter(([id]) => !String($(id).value || '').trim());
    perbaruiKelengkapan = function () {
      if (!S.cekKelengkapan) { bar.style.display = 'none'; return; }
      bar.style.display = '';
      const k = kosong();
      bar.className = 'ccp-lengkap ' + (k.length ? 'kurang' : 'lengkap');
      bar.textContent = k.length ? 'Belum diisi: ' + k.map(([, l]) => l).join(', ') : 'Isian utama lengkap ✓';
    };
    const sorot = () => {
      if (!S.cekKelengkapan) return;
      kosong().forEach(([id]) => { const el = $(id); el.classList.add('ccp-kosong'); setTimeout(() => el.classList.remove('ccp-kosong'), 6000); });
    };
    root.addEventListener('input', () => { perbaruiKelengkapan(); tandaiTTV(); }, sig);
    root.addEventListener('change', () => { perbaruiKelengkapan(); tandaiTTV(); }, sig);
    document.addEventListener('click', (e) => {
      const b = e.target && e.target.closest && e.target.closest('button, input[type=submit], a.btn');
      if (b && /simpan/i.test(b.innerText || b.value || '')) { perbaruiKelengkapan(); sorot(); }   // hanya menyorot, tidak memblokir
    }, Object.assign({ capture: true }, sig));

    const nilai = (id) => { const e = $(id); if (!e || e.value === '') return null; const v = parseFloat(String(e.value).replace(',', '.')); return isNaN(v) ? null : v; };
    function tanda(id, status, ket) {
      const el = $(id); if (!el) return;
      if (el.dataset.ccpJudul === undefined) el.dataset.ccpJudul = el.title || '';
      el.classList.toggle('ccp-ttv-tinggi', status === 'tinggi');
      el.classList.toggle('ccp-ttv-rendah', status === 'rendah');
      el.title = status ? ket : el.dataset.ccpJudul;
    }
    tandaiTTV = function () {
      const A = Object.assign({}, C.BAWAAN.ttvAmbang, S.ttvAmbang || {});
      const on = !!S.ttvPenanda;
      // aturan: tinggi 'ge' = ≥ ambang, 'gt' = > ambang; rendah selalu < ambang
      const cek = (id, tinggi, modeT, rendah, satuan) => {
        const v = nilai(id);
        if (!on || v == null) return tanda(id, null);
        if (tinggi != null && (modeT === 'gt' ? v > tinggi : v >= tinggi)) return tanda(id, 'tinggi', 'Di atas ambang (' + (modeT === 'gt' ? '> ' : '≥ ') + tinggi + satuan + ') — periksa ulang');
        if (rendah != null && v < rendah) return tanda(id, 'rendah', 'Di bawah ambang (< ' + rendah + satuan + ') — periksa ulang');
        tanda(id, null);
      };
      cek('Suhu', A.suhuTinggi, 'ge', A.suhuRendah, ' °C');
      cek('Nadi', A.nadiTinggi, 'gt', A.nadiRendah, 'x/menit');
      cek('Respirasi', A.rrTinggi, 'gt', A.rrRendah, 'x/menit');
      cek('SaturasiO2', null, 'ge', A.spo2Rendah, '%');
      cek('Sistole', A.sisTinggi, 'ge', A.sisRendah, ' mmHg');
      cek('Diastole', A.diaTinggi, 'ge', A.diaRendah, ' mmHg');
    };
    perbaruiKelengkapan(); tandaiTTV();
  }

  /* ================= sakelar & data langsung ================= */
  function terap(s) {
    S = s;
    if (s.perawatAktif && s.fiturPengkajian) {
      if (!jalan) mulai(); else { perbaruiKelengkapan(); tandaiTTV(); tampilFavorit(); }
    } else berhenti();
  }
  terap(S);
  C.pantau(['perawatAktif', 'fiturPengkajian', 'ttvPenanda', 'ttvAmbang', 'cekKelengkapan', 'sdkiFavorit'], terap);
  try {
    chrome.storage.onChanged.addListener(async (ch, area) => {
      if (area !== 'local' || !ch.masterData) return;
      await muatData();
      if (jalan) { refreshSaran(); C.log('info', 'pengkajian', 'Data templat baru langsung dipakai.'); }
    });
  } catch (e) {}
})();
