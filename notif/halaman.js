/* CCare Klinik · Notif Poli di halaman C-CARE (Perawat & Dokter): status di maskot kanan bawah, laporan ID ruangan
 * dari menu samping, dan detak tiap 8 detik supaya latar memeriksa daftar pasien. Tidak memuat ulang halaman. */
(() => {
  if (window.__notifPoliCCare) return;
  window.__notifPoliCCare = true;
  const { ROOMS, CFG_KEY, normCfg, cleanId, aktifUntuk, KUNCI_AKTIF, RUANG_PERAN } = NOTIF_POLI;
  const alive = () => { try { return !!chrome.runtime.id; } catch (e) { return false; } };

  function scan() {
    const out = [];
    document.querySelectorAll('a[href*="Poli/Index/" i]').forEach(a => {
      const m = (a.getAttribute('href') || '').match(/Poli\/Index\/(\d+)/i);
      if (m) out.push({ id: m[1], text: (a.textContent || '').replace(/\s+/g, ' ').trim() });
    });
    // halaman ruangan yang sedang dibuka: /Poli/Index/ID dipasangkan dengan judul halaman
    const pm = location.pathname.match(/\/Poli\/Index\/(\d+)/i);
    if (pm) {
      const titles = [document.title.replace(/^.*?-\s*/, '')];
      document.querySelectorAll('h1,h2,h3,h4,h5,.card-title,.page-title').forEach(h => {
        const m = (h.textContent || '').replace(/\s+/g, ' ').trim().match(/^Data Pasien\s+(.+)$/i);
        if (m) titles.unshift(m[1]);
      });
      titles.forEach(t => out.push({ id: pm[1], text: t }));
    }
    return out;
  }
  function report() {
    if (!alive()) return;
    const links = scan();
    if (links.length) chrome.runtime.sendMessage({ notif: 'sidebar', links }).catch(() => {});
  }
  chrome.runtime.onMessage.addListener((m, _s, send) => { if (m && m.notif === 'scan') send({ links: scan() }); });

  /* ---- maskot kanan bawah (ui/dok.js): tidur, siaga, pasien baru (membesar dan bergoyang sekali), putus ---- */
  let tsBaru = null;
  async function render() {
    if (!alive()) return;
    const o = await chrome.storage.local.get([CFG_KEY, 'notifStatus'].concat(KUNCI_AKTIF));
    if (!aktifUntuk(o)) { ccpDok.tampil(null); return; }
    const cfg = normCfg(o[CFG_KEY]), s = o.notifStatus || {};
    const tetap = RUANG_PERAN[o.peran], alamat = r => r.key === 'kia' && !cleanId(cfg.ids.kia) ? '/Kia' : '/Poli/Index/' + cleanId(cfg.ids[r.key]);   // v3.21.0: Bidan/Nutrisionis ruangan tetap
    const act = ROOMS.filter(r => (tetap ? tetap.includes(r.key) : cfg.enabled[r.key]) && (r.key === 'kia' || cleanId(cfg.ids[r.key])));
    const ruang = act[0] ? act[0].key : 'umum';
    const nama = act.length > 2 ? act.length + ' ruangan' : act.map(r => r.name).join(', ');
    const buka = r => () => { if (globalThis.ccpSiapLembar) return globalThis.ccpSiapLembar(); const t = alamat(r); if (location.pathname.toLowerCase() !== t.toLowerCase()) location.href = t; };   // v3.15.0: sudah di ruangan itu = tidak dimuat ulang, maskot cukup menyapa   // Dokter: daftar Siap dipanggil
    const jumlah = s.waiting || 0;
    if (!cfg.master) return ccpDok.tampil({ ruang, keadaan: 'putus', judul: 'Notif dijeda', isi: 'Nyalakan di Pengaturan → Bunyi' });
    if (!act.length) return ccpDok.tampil({ ruang, keadaan: 'putus', judul: 'Pilih ruangan', isi: 'Pengaturan → Bunyi' });
    if (s.error === 'LOGIN') return ccpDok.tampil({ ruang, keadaan: 'putus', judul: 'Login C-CARE dulu', isi: 'Pemantauan berhenti' });
    const b = s.baru;
    if (b && s.ts !== tsBaru && tsBaru !== null) {
      tsBaru = s.ts;
      const r = ROOMS.find(x => x.key === b.ruang) || act[0];
      return ccpDok.tampil({ ruang: r.key, keadaan: 'baru', jumlah, judul: b.n > 1 ? b.n + ' pasien baru,' : 'Pasien ' + b.nama + ',', isi: 'silakan menuju ' + r.name, klik: buka(r) });
    }
    tsBaru = s.ts || 0;
    ccpDok.tampil({ ruang, keadaan: jumlah ? 'siaga' : 'tidur', jumlah, judul: jumlah ? jumlah + ' menunggu' : 'Belum ada pasien', isi: nama, klik: buka(act[0]) });
  }
  chrome.storage.onChanged.addListener((ch, area) => { if (area === 'local' && [CFG_KEY, 'notifStatus'].concat(KUNCI_AKTIF).some(k => ch[k])) render(); });
  render();

  report();
  setTimeout(report, 2500);
  const send = () => {
    if (!alive()) { clearInterval(timer); return; }
    chrome.runtime.sendMessage({ notif: 'tick' }).catch(() => {});
  };
  const timer = setInterval(send, 8000);
  send();
})();
