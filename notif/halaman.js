/* CCare Klinik · Notif Poli di halaman C-CARE (Perawat): tanda "Notif aktif" di pojok kanan bawah, laporan ID ruangan
 * dari menu samping, dan detak tiap 8 detik supaya latar memeriksa daftar pasien. Tidak memuat ulang halaman. */
(() => {
  if (window.__notifPoliCCare) return;
  window.__notifPoliCCare = true;
  const { ROOMS, CFG_KEY, normCfg, cleanId } = NOTIF_POLI;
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

  /* ---- tanda kecil di pojok kanan bawah (tidak bisa diklik, tidak menghalangi) ---- */
  const pill = document.createElement('div');
  pill.setAttribute('role', 'status');
  pill.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:2147483000;background:#2F5597;color:#fff;' +
    'font:600 12px/16px Inter,system-ui,"Segoe UI",sans-serif;padding:8px 12px;border-radius:999px;' +
    'box-shadow:0 4px 12px rgba(15,23,42,.18);pointer-events:none;opacity:.94;white-space:nowrap';
  document.documentElement.appendChild(pill);

  async function render() {
    if (!alive()) return;
    const o = await chrome.storage.local.get([CFG_KEY, 'notifStatus', 'perawatAktif']);
    pill.hidden = o.perawatAktif === false;
    const cfg = normCfg(o[CFG_KEY]), st = o.notifStatus || {};
    const act = ROOMS.filter(r => cfg.enabled[r.key] && cleanId(cfg.ids[r.key]));
    let txt, bg = '#2F5597';
    if (!cfg.master) { txt = '⏸ Notif dijeda'; bg = '#586579'; }
    else if (!act.length) txt = '+ pilih ruangan di Pengaturan → Bunyi';
    else if (st.error === 'LOGIN') { txt = '⚠ Login C-CARE dulu'; bg = '#B91C1C'; }
    else {
      const names = act.length > 2 ? act.length + ' ruangan' : act.map(r => r.name).join(', ');
      txt = '● Notif aktif · ' + names + (st.waiting ? ' · ' + st.waiting + ' menunggu' : '');
    }
    pill.textContent = txt;
    pill.style.background = bg;
  }
  chrome.storage.onChanged.addListener((ch, area) => { if (area === 'local' && (ch[CFG_KEY] || ch.notifStatus || ch.perawatAktif)) render(); });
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
