/* CCare Klinik · Notif Poli di halaman C-CARE (Perawat & Dokter): status di kapsul kanan bawah, laporan ID ruangan
 * dari menu samping, dan detak tiap 8 detik supaya latar memeriksa daftar pasien. Tidak memuat ulang halaman. */
(() => {
  if (window.__notifPoliCCare) return;
  window.__notifPoliCCare = true;
  const { ROOMS, CFG_KEY, normCfg, cleanId, aktifUntuk, KUNCI_AKTIF } = NOTIF_POLI;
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

  /* ---- status di kapsul kanan bawah (ui/dok.js): titik, ruangan, jumlah menunggu; berdenyut saat jumlah naik ---- */
  const { st, segar } = ccpDok;
  const titik = st.querySelector('.titik'), tx = st.querySelector('.tx'), n = st.querySelector('.n');
  let jumlahLalu = null;
  async function render() {
    if (!alive()) return;
    const o = await chrome.storage.local.get([CFG_KEY, 'notifStatus'].concat(KUNCI_AKTIF));
    st.hidden = !aktifUntuk(o);
    if (st.hidden) return;
    const cfg = normCfg(o[CFG_KEY]), s = o.notifStatus || {};
    const act = ROOMS.filter(r => cfg.enabled[r.key] && cleanId(cfg.ids[r.key]));
    let teks, kelas = '', jumlah = '';
    if (!cfg.master) teks = 'Notif dijeda';
    else if (!act.length) { teks = 'Pilih ruangan: Pengaturan → Bunyi'; kelas = 'awas'; }
    else if (s.error === 'LOGIN') { teks = 'Login C-CARE dulu'; kelas = 'galat'; }
    else {
      teks = act.length > 2 ? act.length + ' ruangan' : act.map(r => r.name).join(', ');
      kelas = 'ok';
      jumlah = String(s.waiting || 0);
    }
    titik.className = 'titik' + (kelas ? ' ' + kelas : '');
    tx.textContent = teks;
    n.textContent = jumlah;
    n.classList.toggle('ada', +jumlah > 0);
    n.setAttribute('aria-label', jumlah + ' pasien menunggu');
    st.title = teks + (jumlah ? ' · ' + jumlah + ' menunggu' : '');
    if (jumlahLalu !== null && jumlah !== String(jumlahLalu)) segar(+jumlah > +jumlahLalu);
    jumlahLalu = jumlah;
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
