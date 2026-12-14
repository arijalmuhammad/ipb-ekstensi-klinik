/* CCare Perawat — Rekap UGD (halaman C-CARE /Poli/Index/*).
 * Tombol "Rekap UGD": pindai pasien selesai di Ruang Tindakan + pasien poli lain yang ditindak,
 * lalu kirim ke Web App Apps Script klinik (tab REKAP PASIEN UGD). URL & kunci di Pengaturan > C-CARE.
 * Hanya MEMBACA C-CARE; alamat lain diblokir. URL kosong = uji coba (hanya menghitung).
 */
(function () {
  if (window.__ccpRekapUgd) return;
  window.__ccpRekapUgd = true;
  const C = window.CCP;
  if (!C) return;

  const POLI_TINDAKAN = 5; // Ruang Tindakan: semua pasien selesai masuk rekap
  // Poli Gigi (2) tidak dipindai: tindakan gigi bukan tindakan UGD.
  // shortcut: KIA (/Kia) halamannya berbeda, belum dipindai; tambahkan bila ada pasien KIA yang ditindak.
  const POLI_LAIN = { 1: 'Poli Umum', 4: 'Kunjungan Sehat', 7: 'Poli Gizi', 8: 'Poli Prolanis' };
  // shortcut: pasien poli lain dikenali dari kata tindakan di Tata Laksana / Tindakan Keperawatan.
  const KATA_TINDAKAN = /hecting|heacting|hacting|jahit|perawatan luka|rawat luka|ganti balut|bandage|insisi|ekstraksi kuku|nebul|pasang infus|infus|injeksi|pemberian oksigen|oksigenasi|irigasi|\brjp\b|\bekg\b/i;
  const ALAMAT_AMAN = /^\/(Poli\/Index\/\d+|Poli\/Ubah\/\d+|RekapRekamMedis\/Detail\/\d+)$/;
  const JENIS = { 'Mahasiswa': 'Mahasiswa IPB' };
  const TINDAK_LANJUT = { 'Rujuk': 'Dirujuk' };
  const TGL = /^\d{4}-\d{2}-\d{2}$/;

  const teks = (el) => (el ? el.textContent : '').replace(/\s+/g, ' ').trim();

  async function ambil(path, body) {
    if (!ALAMAT_AMAN.test(path)) throw new Error('Alamat diblokir: ' + path);
    const r = await fetch(path, body ? { method: 'POST', body, credentials: 'include' } : { credentials: 'include' });
    if (!r.ok) throw new Error(path + ' → ' + r.status);
    if (/\/Account\/Login/i.test(r.url)) throw new Error('Sesi C-CARE habis, login ulang');
    return new DOMParser().parseFromString(await r.text(), 'text/html');
  }

  async function daftar(form, poli, tgl) {
    const fd = new FormData(form);
    fd.set('JenisPoliId', poli);
    fd.set('Tanggal', tgl);
    fd.set('StatusKunjunganId', '');
    const d = await ambil('/Poli/Index/' + poli, fd);
    const head = [...d.querySelectorAll('table thead th')].map(teks);
    const i = (n) => head.indexOf(n);
    return [...d.querySelectorAll('table tbody tr')].map((tr) => {
      const c = [...tr.children].map(teks);
      const a = tr.querySelector('a[href^="/RekapRekamMedis/Detail/"]');
      return a && {
        id: a.getAttribute('href').split('/').pop(),
        nama: c[i('Nama Pasien')],
        rm: c[i('Nomor Rekam Medis')],
        jam: c[i('Tanggal Kunjungan')],
        status: c[i('Status Pemeriksaan')] || ''
      };
    }).filter(Boolean);
  }

  function bacaDetail(d) {
    const baris = {};
    d.querySelectorAll('tr').forEach((tr) => {
      const k = teks(tr.children[0]);
      if (k && !(k in baris)) baris[k] = [...tr.children].slice(1).map(teks).filter((x) => x && x !== '-').join(' ');
    });
    const trD = [...d.querySelectorAll('tr')].find((tr) => teks(tr.children[0]) === 'Diagnosa');
    const diagnosa = trD
      ? [trD.children[1], trD.nextElementSibling && trD.nextElementSibling.children[0]].map(teks).filter((x) => x && x !== '-').join('; ')
      : '';
    const lbl = [...d.querySelectorAll('p.media-body')].find((p) => teks(p) === 'Jenis Pasien');
    const jenis = lbl ? teks(lbl.closest('div').nextElementSibling) : '';
    return {
      diagnosa,
      jenis,
      dokter: (baris['Dokter'] || '').replace(/\s*-\s*$/, ''),
      perawat: baris['Perawat'] || '',
      tataLaksana: baris['Tata Laksana'] || '',
      tindakanKep: baris['Tindakan Keperawatan'] || '',
      tindakLanjut: baris['Tindak Lanjut Pengobatan'] || ''
    };
  }

  /* Diagnosa lengkap "kode - nama" (bisa lebih dari satu) dari pilihan ICD-10 di halaman periksa; Detail hanya memuat kode. */
  const KODE_ICD = /^([A-Z]\d{1,2}(?:\.\d{1,3})?)\s*[-–:.]*\s*/;
  async function dxLengkap(id) {
    try {
      const sel = (await ambil('/Poli/Ubah/' + id)).querySelector('#KodePenyakit');
      return sel ? [...sel.selectedOptions].map((o) => { const t = teks(o), m = t.match(KODE_ICD); return m && t.length > m[0].length ? m[1] + ' - ' + t.slice(m[0].length) : t; }).filter(Boolean).join('; ') : '';
    } catch (e) { return ''; }
  }

  const rekam = (r, x, poli, tgl) => ({
    tanggal: tgl, nama: r.nama, rm: r.rm,
    status: JENIS[x.jenis] || x.jenis,
    diagnosa: x.diagnosa,
    tindakan: x.tataLaksana || x.tindakanKep,
    statusPasien: TINDAK_LANJUT[x.tindakLanjut] || x.tindakLanjut,
    dpjp: x.dokter, perawat: x.perawat,
    tanggalKunjungan: r.jam, idKunjungan: r.id,
    caraMasuk: poli === POLI_TINDAKAN ? 'UGD' : 'Dari Poli'
  });

  async function pindaiHari(form, tgl) {
    const hasil = [];
    for (const poli of [POLI_TINDAKAN, ...Object.keys(POLI_LAIN).map(Number)]) {
      const rows = (await daftar(form, poli, tgl)).filter((r) => /selesai/i.test(r.status));
      for (let i = 0; i < rows.length; i += 4) {
        await Promise.all(rows.slice(i, i + 4).map(async (r) => {
          const x = bacaDetail(await ambil('/RekapRekamMedis/Detail/' + r.id));
          if (poli !== POLI_TINDAKAN && !KATA_TINDAKAN.test(x.tataLaksana + ' ' + x.tindakanKep)) return;
          x.diagnosa = (await dxLengkap(r.id)) || x.diagnosa;
          hasil.push(rekam(r, x, poli, tgl));
        }));
      }
    }
    return hasil;
  }

  async function kirim(url, kunci, baris) {
    const r = await fetch(url, { method: 'POST', body: JSON.stringify({ kunci, baris }) });   // text/plain: tanpa preflight
    const j = await r.json();
    if (!j.ok) throw new Error('Sheet menolak: ' + j.error);
    return j;
  }

  async function tujuan() {
    const s = await C.setelan(['rekapUrl', 'rekapKunci']);
    const URL_LAMA = 'https://script.google.com/macros/s/AKfycbyFCANEpy2jnEshsNwK3YIum0R_SVNFmQS-iowWzGO96YM3QJPRUZ0w0uBURH2Mqe0Y/exec';   // Web App lama (401), tersimpan di PC yang pernah menekan Simpan
    const rekapUrl = (s.rekapUrl && s.rekapUrl !== URL_LAMA ? s.rekapUrl : '') || C.BAWAAN.rekapUrl, rekapKunci = s.rekapKunci;   // isian URL dikosongkan = kembali ke URL bawaan klinik
    const uji = !/^https:\/\/script\.google\.com\//.test(rekapUrl);
    if (!uji && !rekapKunci) throw new Error('Kunci rekap belum diisi di Pengaturan');
    return { rekapUrl, rekapKunci, uji };
  }

  /* Rekap Tindakan satu pasien: data otomatis dari C-CARE + isian petugas (dropdown dari tab PILIHAN). */
  const UNIT = { 1: 'Poli Umum', 2: 'Gigi', 4: 'Sehat', 5: 'Tindakan' };
  let pilihanCache = null;
  async function pilihan(t) {   // sekali per halaman; GET berkunci → { tindakan, statusPasien, petugas, insiden, fktp, saran }
    if (pilihanCache) return pilihanCache;
    const j = await (await fetch(t.rekapUrl + '?kunci=' + encodeURIComponent(t.rekapKunci))).json();
    if (!j.ok) throw new Error('Sheet menolak: ' + j.error);
    if (!j.pilihan) throw new Error('Web App belum versi 2.2 (daftar pilihan tidak ada)');
    return (pilihanCache = j.pilihan);
  }
  async function siapkanSatu(form, poli, tgl, id) {
    const t = await tujuan();
    if (t.uji) throw new Error('URL Web App belum diisi di Pengaturan > C-CARE');
    const [r, x, p] = await Promise.all([
      daftar(form, poli, tgl).then((l) => l.find((y) => y.id === id)),
      Promise.all([ambil('/RekapRekamMedis/Detail/' + id).then(bacaDetail), dxLengkap(id)]).then(([x, dx]) => Object.assign(x, dx ? { diagnosa: dx } : {})),
      pilihan(t)
    ]);
    if (!r) throw new Error('pasien tidak ditemukan di daftar tanggal ' + tgl);
    const b = rekam(r, x, poli, tgl);
    b.unitAsal = UNIT[poli] || 'Poli ' + poli;
    b.fktp = p.fktp[0] || 'Klinik IPB';
    return { t, b, p };
  }
  async function kirimBaris(t, b) {
    const j = await kirim(t.rekapUrl, t.rekapKunci, [b]);
    if (j.ditolak.length) throw new Error('data ditolak Sheet (No. RM kosong?)');
    return j.ditambah ? 'baru' : 'ada';
  }

  async function rekapUgd(form, mulai, akhir, kabar) {
    if (!TGL.test(mulai) || !TGL.test(akhir) || akhir < mulai) throw new Error('Tanggal tidak valid');
    const { rekapUrl, rekapKunci, uji } = await tujuan();
    const tot = { ditemukan: 0, ditambah: 0, dilewati: 0, ditolak: 0 };
    for (let d = new Date(mulai + 'T12:00:00'); d <= new Date(akhir + 'T12:00:00'); d.setDate(d.getDate() + 1)) {
      const tgl = [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
      kabar('Memindai ' + tgl + '…');
      const baris = await pindaiHari(form, tgl);
      const r = uji || !baris.length ? { ditambah: 0, dilewati: 0, ditolak: [] } : await kirim(rekapUrl, rekapKunci, baris);
      tot.ditemukan += baris.length; tot.ditambah += r.ditambah; tot.dilewati += r.dilewati; tot.ditolak += r.ditolak.length;
    }
    return Object.assign(tot, { uji });
  }

  /* ---------- tampilan ---------- */
  const POLI = Number((location.pathname.match(/\/Poli\/Index\/(\d+)/i) || [])[1]);
  const GAYA = '#ccp-rekap{box-sizing:border-box;display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;width:100%;margin:0 0 16px;padding:12px 16px;border:1px solid #E2E8F0;border-radius:12px;background:#fff;font:14px/20px Inter,system-ui,sans-serif;color:#0F172A}' +
    '#ccp-rekap b{font-weight:600;margin-right:4px}#ccp-rekap label{display:inline-flex;align-items:center;gap:8px;margin:0;font-weight:400;color:#586579}' +
    '#ccp-rekap input{box-sizing:border-box;width:160px;height:36px;padding:0 8px;border:1px solid #E2E8F0;border-radius:8px;background:#F1F5F9;font:inherit;color:#0F172A}' +
    '#ccp-rekap .kirim{height:36px;padding:0 16px;border:0;border-radius:20px;background:#2F5597;color:#fff;font:inherit;font-weight:600;cursor:pointer}' +
    '#ccp-rekap .kirim:hover{background:#1E3A6B}#ccp-rekap .kirim:disabled{opacity:.6;cursor:wait}' +
    '#ccp-rekap .st{flex:1 1 240px;min-width:0;color:#586579}#ccp-rekap .st[data-j=ok]{color:#2E7D32}#ccp-rekap .st[data-j=gagal]{color:#B91C1C}' +
    '.ccp-rekap{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;margin-left:4px;vertical-align:middle;border:1.5px solid #2F5597;border-radius:6px;background:#fff;color:#2F5597;cursor:pointer}' +
    '.ccp-rekap:hover{background:#E8F0FE}.ccp-rekap:disabled{opacity:.6;cursor:wait}.ccp-rekap[data-j=ok]{background:#2E7D32;border-color:#2E7D32;color:#fff}.ccp-rekap[data-j=gagal]{background:#B91C1C;border-color:#B91C1C;color:#fff}' +
    '.ccp-rekap svg{width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}' +
    '.ccp-rekap:focus-visible{outline:3px solid #94A3B8;outline-offset:2px}' +
    '.ccp-rt{position:fixed;inset:0;z-index:2147483645;display:grid;place-items:center;padding:16px;background:rgba(15,23,42,.32)}' +
    '.ccp-rt form{box-sizing:border-box;width:min(560px,100%);max-height:calc(100vh - 32px);overflow:auto;margin:0;padding:24px;border-radius:16px;background:#fff;box-shadow:0 8px 24px rgba(15,23,42,.16);font:14px/20px Inter,system-ui,sans-serif;color:#0F172A}' +
    '.ccp-rt h2{margin:0 0 4px;font:700 20px/28px Inter,system-ui,sans-serif}.ccp-rt h3{margin:16px 0 8px;font:600 12px/16px Inter,system-ui,sans-serif;color:#586579;text-transform:uppercase;letter-spacing:.04em}' +
    '.ccp-rt dl{display:grid;grid-template-columns:128px 1fr;gap:4px 16px;margin:0;padding:12px 16px;border-radius:12px;background:#F2F2F7}.ccp-rt dt{color:#586579}.ccp-rt dd{margin:0;min-width:0;overflow-wrap:anywhere}' +
    '.ccp-rt [hidden]{display:none!important}.ccp-rt .isi{display:grid;grid-template-columns:1fr 1fr;gap:12px 16px}.ccp-rt .fld{display:grid;gap:4px;min-width:0}.ccp-rt .fld.lebar{grid-column:1/-1}.ccp-rt .lb{font-weight:600;color:#0F172A}' +
    '.ccp-rt .cb{position:relative;display:grid;gap:8px}.ccp-rt .cb-t{display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;height:40px;padding:0 8px 0 12px;border:1px solid #E2E8F0;border-radius:8px;background:#F1F5F9;font:400 14px Inter,system-ui,sans-serif;color:#0F172A;text-align:left;cursor:pointer}' +
    '.ccp-rt .cb-t:focus-visible,.ccp-rt .cb-q:focus{outline:2px solid #2F5597;outline-offset:1px}.ccp-rt .cb-v{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ccp-rt .cb-v.kosong{color:#586579}' +
    '.ccp-rt .cb-t svg{flex:none;width:16px;height:16px;fill:none;stroke:#586579;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}' +
    '.ccp-rt .cb-p{position:absolute;top:calc(100% + 4px);left:0;right:0;z-index:2;padding:8px;border:1px solid #E2E8F0;border-radius:12px;background:#fff;box-shadow:0 8px 24px rgba(15,23,42,.16)}' +
    '.ccp-rt .cb-l{max-height:224px;overflow:auto;margin:8px 0 0;padding:0;list-style:none}.ccp-rt .cb-l li{padding:8px 12px;border-radius:8px;cursor:pointer}.ccp-rt .cb-l li[aria-selected=true]{background:#E8F0FE;color:#1E3A6B}' +
    '.ccp-rt .cb-l li.baru{color:#2F5597;font-weight:600}.ccp-rt .cb-l li.nihil{color:#586579;cursor:default}' +
    '.ccp-rt .cb-chips{display:flex;flex-wrap:wrap;gap:8px}.ccp-rt .cb-chips:empty{display:none}.ccp-rt .chip{display:inline-flex;align-items:center;gap:4px;min-height:32px;padding:0 4px 0 12px;border-radius:16px;background:#E8F0FE;color:#1E3A6B;font-weight:500}' +
    '.ccp-rt .chip button{width:24px;height:24px;border:0;border-radius:12px;background:none;color:#1E3A6B;font:600 16px/1 Inter,system-ui,sans-serif;cursor:pointer}.ccp-rt .chip button:hover{background:#D6E2F3}' +
    '.ccp-rt .cb-q{box-sizing:border-box;width:100%;height:40px;padding:0 8px;border:1px solid #E2E8F0;border-radius:8px;background:#F1F5F9;font:400 14px Inter,system-ui,sans-serif;color:#0F172A}' +
    '.ccp-rt .aksi{display:flex;justify-content:flex-end;gap:8px;margin-top:24px}.ccp-rt .aksi button{height:40px;padding:0 20px;border-radius:20px;font:600 14px Inter,system-ui,sans-serif;cursor:pointer}' +
    '.ccp-rt .batal{border:1px solid #E2E8F0;background:#fff;color:#0F172A}.ccp-rt .kirim{border:0;background:#2F5597;color:#fff}.ccp-rt .kirim:disabled{opacity:.6;cursor:wait}' +
    '.ccp-rt .st{margin:12px 0 0;color:#586579}.ccp-rt .st[data-j=gagal]{color:#B91C1C}.ccp-rt .st:empty{display:none}' +
    '@media (max-width:560px){.ccp-rt .isi,.ccp-rt dl{grid-template-columns:1fr}.ccp-rt .fld{grid-column:1/-1}.ccp-rt dt{margin-top:4px}}' +
    '#ccp-rekap-kabar{position:fixed;right:16px;bottom:16px;z-index:2147483646;max-width:380px;padding:8px 12px;border-radius:8px;background:#0F172A;color:#fff;font:13px/20px system-ui,sans-serif}#ccp-rekap-kabar[data-j=gagal]{background:#B91C1C}';
  const IKON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/><path d="M15 8h4v4"/></svg>';

  function kabarMelayang(t, j) {
    if (globalThis.ccpDok) return ccpDok.ucap(t, 'tindakan', 6000);   // v3.13.0: diucapkan maskot
    let k = document.getElementById('ccp-rekap-kabar');
    if (!k) { k = document.createElement('div'); k.id = 'ccp-rekap-kabar'; k.setAttribute('role', 'status'); document.body.appendChild(k); }
    k.textContent = t; k.dataset.j = j || ''; clearTimeout(k._t); k._t = setTimeout(() => k.remove(), 6000);
  }

  /* Ruang Tindakan: bilah rentang tanggal + Kirim ke Sheet, di atas tabel */
  function pasangBilah(form) {
    if (document.getElementById('ccp-rekap')) return;
    const tabel = document.getElementById('datatable-poli_wrapper') || document.getElementById('datatable-poli') || document.querySelector('table');
    if (!tabel) return;
    const hari = C.tglHariIni();
    const bar = document.createElement('div');
    bar.id = 'ccp-rekap';
    bar.innerHTML = '<b>Rekap UGD</b>' +
      '<label>Dari <input type="date" class="m" value="' + hari + '"></label>' +
      '<label>Sampai <input type="date" class="a" value="' + hari + '"></label>' +
      '<button type="button" class="kirim">Kirim ke Sheet</button><span class="st" role="status" aria-live="polite"></span>';
    tabel.insertAdjacentElement('beforebegin', bar);
    if (location.hash === '#rekap-ugd') { bar.scrollIntoView({ block: 'center' }); bar.querySelector('.m').focus(); }   // dibuka dari balon
    const btn = bar.querySelector('.kirim'), st = bar.querySelector('.st');
    const kabar = (t, j) => { st.textContent = t; st.dataset.j = j || ''; };
    btn.addEventListener('click', async () => {
      btn.disabled = true;
      try {
        const r = await rekapUgd(form, bar.querySelector('.m').value, bar.querySelector('.a').value, kabar);
        kabar(r.uji
          ? 'Uji coba (URL Web App belum diisi): ' + r.ditemukan + ' pasien ditemukan, tidak dikirim.'
          : r.ditemukan + ' pasien ditemukan, ' + r.ditambah + ' baru, ' + r.dilewati + ' sudah ada' + (r.ditolak ? ', ' + r.ditolak + ' ditolak' : '') + '.', 'ok');
        C.log('info', 'rekap-ugd', 'ditemukan ' + r.ditemukan + ', baru ' + r.ditambah + ', ada ' + r.dilewati + ', tolak ' + r.ditolak + (r.uji ? ' (uji)' : ''));
      } catch (e) {
        kabar('Gagal: ' + e.message, 'gagal');
        C.log('galat', 'rekap-ugd', e.message);
      } finally { btn.disabled = false; }
    });
  }

  /* semua poli (termasuk Ruang Tindakan): ikon "Rekap Tindakan" di kolom Aksi tiap pasien → formulir */
  function pasangIkon(form) {
    const tgl = () => (form.querySelector('[name="Tanggal"]') || {}).value || C.tglHariIni();
    const tempel = () => document.querySelectorAll('table tbody tr').forEach((tr) => {
      const a = tr.querySelector('a[href^="/RekapRekamMedis/Detail/"]');
      if (!a || tr.querySelector('.ccp-rekap')) return;
      const id = a.getAttribute('href').split('/').pop();
      const sel = tr.querySelector('td.ccp-ka') || tr.lastElementChild;
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'ccp-rekap'; b.innerHTML = IKON;
      b.title = 'Rekap Tindakan (masuk Sheet Rekap UGD)'; b.setAttribute('aria-label', 'Rekap Tindakan');
      b.addEventListener('click', async (e) => {
        e.preventDefault(); e.stopPropagation();
        const t = tgl();
        if (!TGL.test(t)) { kabarMelayang('Tanggal di filter tidak terbaca', 'gagal'); return; }
        b.disabled = true;
        try { bukaFormulir(b, await siapkanSatu(form, POLI, t, id)); }
        catch (err) { kabarMelayang('Rekap gagal: ' + err.message, 'gagal'); C.log('galat', 'rekap-ugd', err.message); }
        finally { b.disabled = false; }
      });
      sel.insertBefore(b, sel.querySelector('.ccp-cetak, .ccp-cek'));
    });
    tempel();
    const t = document.querySelector('table tbody');
    if (t) new MutationObserver(() => { tempel(); cekNanti(1000); }).observe(t, { childList: true });   // DataTables ganti halaman/cari, daftar disegarkan
    /* Tanda hijau dibaca dari Sheet (bukan memori tab): tetap ada sesudah pindah poli, sama di semua PC. */
    let tCek = 0;
    const cekNanti = (ms) => { clearTimeout(tCek); tCek = setTimeout(cekSheet, ms); };
    async function cekSheet() {
      try {
        if (document.visibilityState !== 'visible') return;
        const tu = await tujuan().catch(() => null), tg = tgl();
        if (!tu || tu.uji || !TGL.test(tg)) return;
        const th = [...document.querySelectorAll('table thead tr:last-child th')], kRm = th.findIndex((c) => /rekam medis/i.test(c.textContent));
        const ikon = {}, cek = [];
        document.querySelectorAll('table tbody tr').forEach((tr) => {
          const b = tr.querySelector('.ccp-rekap'), a = tr.querySelector('a[href^="/RekapRekamMedis/Detail/"]');
          if (!b || !a) return;
          const id = a.getAttribute('href').split('/').pop();
          ikon[id] = b; cek.push({ id, rm: kRm >= 0 && tr.children[kRm] ? teks(tr.children[kRm]) : '', tanggal: tg });
        });
        if (!cek.length) return;
        const j = await (await fetch(tu.rekapUrl, { method: 'POST', body: JSON.stringify({ kunci: tu.rekapKunci, cek }) })).json();
        if (!j.ok || !Array.isArray(j.ada)) return;   // Web App < 2.7: tanda hanya dari kiriman di tab ini
        j.ada.forEach((id) => { const b = ikon[id]; if (b && b.dataset.j !== 'ok') { b.dataset.j = 'ok'; b.title = 'Sudah ada di Rekap UGD'; } });
      } catch (e) { /* jaringan putus: coba lagi di putaran berikutnya */ }
      finally { cekNanti(30000); }
    }
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') cekNanti(300); });
    cekNanti(500);
  }

  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  /* Dropdown pilih + kotak cari. Klik → daftar pilihan dari tab PILIHAN; ketik untuk menyaring.
     Tidak ada yang cocok → baris "Tambah …" (Web App menambahkannya ke PILIHAN). multi = bisa lebih dari satu (Tindakan). */
  const PANAH = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
  const kotak = (nama, label, kelas, wajib, multi) => '<div class="fld' + (kelas ? ' ' + kelas : '') + '"><span class="lb" id="ccp-rt-lb-' + nama + '">' + label + (wajib ? ' *' : '') + '</span>' +
    '<div class="cb" data-n="' + nama + '"' + (multi ? ' data-multi' : '') + '><input type="hidden" name="' + nama + '">' + (multi ? '<div class="cb-chips"></div>' : '') +
    '<button type="button" class="cb-t" aria-haspopup="listbox" aria-expanded="false" aria-labelledby="ccp-rt-lb-' + nama + '"><span class="cb-v"></span>' + PANAH + '</button>' +
    '<div class="cb-p" hidden><input class="cb-q" type="text" maxlength="120" autocomplete="off" placeholder="Cari…" aria-label="Cari ' + label + '"><ul class="cb-l" role="listbox" aria-label="' + label + '"></ul></div></div></div>';
  const PISAH = ', ';
  function pasangKotak(el, daftar, ubah) {
    const multi = el.hasAttribute('data-multi'), nilai = el.querySelector('input[type=hidden]'), t = el.querySelector('.cb-t'), v = el.querySelector('.cb-v');
    const pn = el.querySelector('.cb-p'), q = el.querySelector('.cb-q'), ul = el.querySelector('.cb-l'), chips = el.querySelector('.cb-chips');
    let pilih = [], item = [], aktif = 0;
    const sama = (a, b) => a.toLowerCase().replace(/\s+/g, ' ').trim() === b.toLowerCase().replace(/\s+/g, ' ').trim();
    const tulis = () => {
      nilai.value = pilih.join(PISAH);
      v.textContent = multi ? (pilih.length ? 'Tambah tindakan lain' : 'Pilih tindakan') : (pilih[0] || 'Pilih');
      v.classList.toggle('kosong', multi || !pilih.length);
      if (chips) chips.replaceChildren(...pilih.map((x) => {
        const c = document.createElement('span'); c.className = 'chip'; c.textContent = x;
        const h = document.createElement('button'); h.type = 'button'; h.setAttribute('aria-label', 'Hapus ' + x); h.textContent = '×';
        h.addEventListener('click', () => { pilih = pilih.filter((y) => y !== x); tulis(); ubah && ubah(); });
        c.appendChild(h); return c;
      }));
    };
    const gambar = () => {
      const k = q.value.replace(/\s+/g, ' ').trim(), kl = k.toLowerCase();
      item = daftar.filter((o) => !pilih.includes(o) && o.toLowerCase().includes(kl)).map((o) => [o, o]);
      if (k && !daftar.some((o) => sama(o, k)) && !pilih.some((o) => sama(o, k))) item.push([k, 'Tambah “' + k + '”']);
      aktif = Math.min(aktif, Math.max(item.length - 1, 0));
      ul.replaceChildren(...item.map(([val, teks], i) => {
        const li = document.createElement('li'); li.setAttribute('role', 'option'); li.textContent = teks;
        if (val !== teks) li.className = 'baru';
        li.setAttribute('aria-selected', String(i === aktif));
        li.addEventListener('mousedown', (e) => { e.preventDefault(); ambil(val); });
        return li;
      }));
      if (!item.length) { const li = document.createElement('li'); li.className = 'nihil'; li.textContent = 'Tidak ada pilihan'; ul.appendChild(li); }
      const a = ul.children[aktif]; if (a && a.scrollIntoView) a.scrollIntoView({ block: 'nearest' });
    };
    const buka = () => { pn.hidden = false; t.setAttribute('aria-expanded', 'true'); q.value = ''; aktif = 0; gambar(); q.focus(); };
    const tutup = (fokus) => { if (pn.hidden) return; pn.hidden = true; t.setAttribute('aria-expanded', 'false'); if (fokus) t.focus(); };
    const ambil = (val) => {
      const ada = daftar.find((o) => sama(o, val)) || val;   // "pulang" → "Pulang"
      pilih = multi ? pilih.concat(pilih.includes(ada) ? [] : [ada]) : [ada];
      tulis(); tutup(true); ubah && ubah();
    };
    t.addEventListener('click', () => (pn.hidden ? buka() : tutup(true)));
    q.addEventListener('input', () => { aktif = 0; gambar(); });
    q.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (item.length) { aktif = (aktif + (e.key === 'ArrowDown' ? 1 : item.length - 1)) % item.length; gambar(); } }
      else if (e.key === 'Enter') { e.preventDefault(); if (item[aktif]) ambil(item[aktif][0]); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); tutup(true); }
      else if (e.key === 'Tab') tutup(false);
    });
    el.ownerDocument.addEventListener('mousedown', (e) => { if (!el.contains(e.target)) tutup(false); });
    el._set = (val) => { pilih = val ? [daftar.find((o) => sama(o, val)) || val] : []; tulis(); };
    el._fokus = () => t.focus();
    tulis();
  }
  // tebakan awal dari C-CARE; tetap bisa diganti petugas
  const tebak = (l, v) => { const n = String(v || '').toLowerCase(); return l.find((o) => o.toLowerCase() === n) || ''; };

  function bukaFormulir(ikon, { t, b, p }) {
    const waktu = new Date().toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
    const w = document.createElement('div');
    w.className = 'ccp-rt';
    w.innerHTML = '<form role="dialog" aria-modal="true" aria-labelledby="ccp-rt-j" novalidate>' +
      '<h2 id="ccp-rt-j">Rekap Tindakan</h2>' +
      '<h3>Data otomatis</h3><dl>' +
      [['Nama Pasien', b.nama], ['No. RM', b.rm], ['Status', b.status], ['Diagnosa', b.diagnosa], ['DPJP', b.dpjp],
        ['Perawat / Bidan', b.perawat], ['Unit Asal', b.unitAsal], ['FKTP', b.fktp], ['Waktu Input', waktu]]
        .map(([k, v]) => '<dt>' + k + '</dt><dd>' + esc(v || '-') + '</dd>').join('') + '</dl>' +
      '<h3>Isian petugas</h3><div class="isi">' +
      kotak('tindakan', 'Tindakan', 'lebar', true, true) +
      kotak('insiden', 'Insiden', '', true) +
      kotak('statusPasien', 'Status Pasien', '', true) +
      kotak('rujukan', 'RS Rujukan', 'lebar ccp-rt-rs', true) +
      kotak('saran', 'Saran Pasien (opsional)', 'lebar', false) +
      kotak('petugas', 'Petugas IGD', 'lebar', true) +
      '</div><p class="st" role="status" aria-live="polite"></p>' +
      '<div class="aksi"><button type="button" class="batal">Batal</button><button type="submit" class="kirim">Kirim ke Sheet</button></div></form>';
    document.body.appendChild(w);
    const f = w.querySelector('form'), st = w.querySelector('.st');
    const KB = (n) => w.querySelector('.cb[data-n=' + n + ']');
    const rujuk = () => /rujuk/i.test(f.statusPasien.value);   // Dirujuk / Menolak Dirujuk
    const aturRs = () => { w.querySelector('.ccp-rt-rs').hidden = !rujuk(); };
    const bersih = () => { if (st.dataset.j === 'gagal') st.textContent = ''; };
    const DAFTAR = { tindakan: p.tindakan, insiden: p.insiden, statusPasien: p.statusPasien, rujukan: p.rs, saran: p.saran, petugas: p.petugas };
    Object.keys(DAFTAR).forEach((n) => pasangKotak(KB(n), DAFTAR[n] || [], n === 'statusPasien' ? () => { aturRs(); bersih(); } : bersih));
    KB('statusPasien')._set(tebak(p.statusPasien, b.statusPasien));
    chrome.storage.local.get('rekapPetugas').then((s) => { if (s.rekapPetugas && !f.petugas.value) KB('petugas')._set(tebak(p.petugas, s.rekapPetugas)); }).catch(() => {});
    aturRs();
    const tutup = () => { w.remove(); ikon.focus(); };
    w.querySelector('.batal').addEventListener('click', tutup);
    w.addEventListener('mousedown', (e) => { if (e.target === w) tutup(); });
    w.addEventListener('keydown', (e) => { if (e.key === 'Escape') tutup(); });
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      const kosong = ['tindakan', 'insiden', 'statusPasien', ...(rujuk() ? ['rujukan'] : []), 'petugas'].find((n) => !f[n].value);
      if (kosong) { st.textContent = 'Lengkapi isian bertanda *.'; st.dataset.j = 'gagal'; KB(kosong)._fokus(); return; }
      Object.assign(b, { manual: true, tindakan: f.tindakan.value, insiden: f.insiden.value, statusPasien: f.statusPasien.value, rujukan: rujuk() ? f.rujukan.value : '', saran: f.saran.value, petugas: f.petugas.value });
      chrome.storage.local.set({ rekapPetugas: b.petugas }).catch(() => {});   // petugas jaga biasanya sama sepanjang shift
      const k = f.querySelector('.kirim'); k.disabled = true; st.textContent = 'Mengirim…'; st.dataset.j = '';
      try {
        const h = await kirimBaris(t, b);
        ikon.dataset.j = 'ok'; ikon.title = h === 'baru' ? 'Sudah masuk Rekap UGD' : 'Sudah ada di Rekap UGD';
        kabarMelayang(h === 'baru' ? 'Masuk Rekap UGD.' : 'Pasien ini sudah ada di Rekap UGD (tidak ditimpa).');
        C.log('info', 'rekap-ugd', 'rekap tindakan dari poli ' + POLI + ': ' + h);
        tutup();
      } catch (err) {
        ikon.dataset.j = 'gagal'; st.textContent = 'Gagal: ' + err.message; st.dataset.j = 'gagal'; k.disabled = false;
        C.log('galat', 'rekap-ugd', err.message);
      }
    });
    KB('tindakan')._fokus();
  }

  function pasang() {
    const form = document.querySelector('form[action^="/Poli/Index/"]');
    if (!form || !POLI) return;
    const st = document.createElement('style'); st.textContent = GAYA; document.head.appendChild(st);
    if (POLI === POLI_TINDAKAN) pasangBilah(form);
    pasangIkon(form);
  }

  C.setelan(['perawatAktif']).then((s) => { if (s.perawatAktif !== false) pasang(); });
})();
