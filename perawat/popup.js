/* CCare Perawat — balon ekstensi: sakelar aktif/mati, status sesi, menu cepat. */
const $ = (id) => document.getElementById(id);
const HOST = { ccare: 'https://c-care.ipb.ac.id/*', pcare: 'https://pcarejkn.bpjs-kesehatan.go.id/*' };
const AWAL = { ccare: 'https://c-care.ipb.ac.id/', pcare: 'https://pcarejkn.bpjs-kesehatan.go.id/eclaim/' };

async function tabSitus() {
  const o = {};
  for (const [s, p] of Object.entries(HOST)) { try { o[s] = await chrome.tabs.query({ url: p }); } catch (e) { o[s] = []; } }
  return o;
}

function setStatus(warna, teks) { $('status').className = 'status ' + warna; $('statusTeks').textContent = teks; }

async function gambar() {
  const s = await chrome.storage.local.get(['perawatAktif', 'nama', 'sesiStatus', 'ccareHitung', 'peringatanHitung', 'masterData', 'infoUpdate', 'log']);
  const aktif = s.perawatAktif !== false;
  $('sub').textContent = '- ' + ((s.nama || '').trim() || 'Perawat') + ' -';
  $('afSakelar').setAttribute('aria-checked', String(aktif));
  $('afTeks').textContent = aktif ? 'Aktif' : 'Mati';
  $('menu').hidden = !aktif; $('ver').hidden = !aktif;

  const iu = s.infoUpdate;
  if (iu && !iu.dilihat) {
    $('upKe').textContent = 'v' + iu.ke; $('upDari').textContent = 'v' + iu.dari; $('infoUp').hidden = false;
    chrome.storage.local.set({ infoUpdate: Object.assign({}, iu, { dilihat: true }) });
  }

  if (!aktif) { setStatus('', 'Mati — semua fitur berhenti'); return; }

  const tab = await tabSitus(), st = s.sesiStatus || {};
  const masalah = [];
  if (tab.pcare.length && st.pcare && st.pcare.status !== 'aktif') masalah.push(st.pcare.status === 'login' ? 'PCare: sesi berakhir — isi captcha' : 'PCare: sesi berakhir');
  if (tab.ccare.length && st.ccare && st.ccare.status !== 'aktif') masalah.push('C-CARE belum login');
  const buka = ['ccare', 'pcare'].filter((x) => tab[x].length);
  if (masalah.length) setStatus('kuning', masalah.join(' · '));
  else if (buka.length === 2) setStatus('hijau', 'Aktif — C-CARE & PCare berjalan');
  else if (buka.length === 1) setStatus('hijau', 'Aktif — ' + (buka[0] === 'ccare' ? 'C-CARE' : 'PCare') + ' berjalan');
  else setStatus('hijau', 'Aktif — siap; buka C-CARE atau PCare');

  const ket = (x) => (!tab[x].length ? 'Belum dibuka' : st[x] && st[x].status !== 'aktif' ? 'Perlu login' : 'Sesi aktif');
  $('mnCcareKet').textContent = ket('ccare');
  $('mnPcareKet').textContent = ket('pcare');

  const hari = tglHariIni();
  const dihitung = Object.values(s.ccareHitung || {}).filter((v) => v === hari).length;
  const ph = s.peringatanHitung && s.peringatanHitung.tanggal === hari ? s.peringatanHitung.jumlah : 0;
  $('rekapTeks').textContent = dihitung + ' dihitung · ' + ph + ' warning';
  const galat = (s.log || []).filter((l) => l.level === 'galat' && String(l.waktu).slice(0, 10) === hari).length;
  $('logKet').textContent = galat ? galat + ' galat hari ini' : 'Aktivitas & galat';
  $('ver').textContent = 'Ekstensi v' + chrome.runtime.getManifest().version + ' · Data ' + (s.masterData && s.masterData.versi ? s.masterData.versi : 'bawaan');
}

async function bukaSitus(x) {
  const tab = (await tabSitus())[x];
  if (tab.length) { await chrome.tabs.update(tab[0].id, { active: true }); await chrome.windows.update(tab[0].windowId, { focused: true }); }
  else {
    const { urlTerakhir = {} } = await chrome.storage.local.get('urlTerakhir');
    await chrome.tabs.create({ url: urlTerakhir[x] || AWAL[x] });
  }
  window.close();
}
const bukaPengaturan = (tab) => { chrome.tabs.create({ url: chrome.runtime.getURL('pengaturan.html') }); window.close(); };

$('afSakelar').onclick = async () => {
  const aktif = $('afSakelar').getAttribute('aria-checked') !== 'true';
  await chrome.storage.local.set({ perawatAktif: aktif });
  tulisLog('info', 'balon', 'CCare Perawat ' + (aktif ? 'dinyalakan' : 'dimatikan') + '.');
  gambar();
};
$('atur').onclick = () => { chrome.tabs.create({ url: chrome.runtime.getURL('pengaturan.html') }); window.close(); };
$('mnAtur').onclick = () => { chrome.tabs.create({ url: chrome.runtime.getURL('pengaturan.html') }); window.close(); };
$('mnCcare').onclick = () => bukaSitus('ccare');
$('mnPcare').onclick = () => bukaSitus('pcare');
$('mnUpdate').onclick = () => bukaPengaturan('pembaruan');
$('mnLog').onclick = () => bukaPengaturan('log');
chrome.storage.onChanged.addListener((ch, area) => { if (area === 'local' && (ch.perawatAktif || ch.sesiStatus || ch.nama)) gambar(); });
gambar();
