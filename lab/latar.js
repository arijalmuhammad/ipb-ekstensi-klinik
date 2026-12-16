/* ATLM (service worker): data lab baru dari lab/orderan.js → sebut nama + notifikasi Windows; lencana = Nomor Lab kosong. */
(() => {
  const hariIni = () => new Date().toLocaleDateString('sv-SE');
  chrome.runtime.onMessage.addListener((m) => {
    if (!m || m.lab !== 'orderan' || !Array.isArray(m.baris)) return;
    (async () => {
      const st = await chrome.storage.local.get(['peran', 'atlmAktif']);
      if (st.peran !== 'atlm' || st.atlmAktif === false) return;
      const menunggu = m.baris.filter((b) => !b.lab).length;
      await chrome.action.setBadgeText({ text: menunggu ? String(menunggu) : '' });
      await chrome.action.setBadgeBackgroundColor({ color: '#B91C1C' });
      const s = (await chrome.storage.session.get('labTerlihat')).labTerlihat;
      const pertama = !s || s.tanggal !== hariIni();   // buka pertama / hari baru: catat saja, jangan bunyi massal
      const lihat = new Set(pertama ? [] : s.id);
      const baru = m.baris.filter((b) => !lihat.has(b.id));
      baru.forEach((b) => lihat.add(b.id));
      await chrome.storage.session.set({ labTerlihat: { tanggal: hariIni(), id: [...lihat].slice(-2000) } });
      if (pertama || !baru.length) return;
      ccpSebut('Orderan lab baru: ' + baru.slice(0, 3).map((b) => (NOTIF_POLI.catatNama(b.nama), NOTIF_POLI.judul(b.nama))).join(', ') + '.', 'atlm', true);   // v3.21.0: suara penguin
      chrome.notifications.create('lab-' + Date.now(), { type: 'basic', iconUrl: 'ikon/128.png', title: 'Orderan lab baru (' + baru.length + ')', message: baru.slice(0, 5).map((b) => b.nama).join('\n'), priority: 2 });
    })();
  });
  chrome.notifications.onClicked.addListener(async (id) => {
    if (!id.startsWith('lab-')) return;
    chrome.notifications.clear(id);
    const [t] = await chrome.tabs.query({ url: 'https://c-care.ipb.ac.id/Laboratorium*' });
    if (t) { await chrome.tabs.update(t.id, { active: true }); await chrome.windows.update(t.windowId, { focused: true }); }
    else chrome.tabs.create({ url: 'https://c-care.ipb.ac.id/Laboratorium' });
  });
})();
