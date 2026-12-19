@echo off
setlocal EnableExtensions
title Suara Gadis / Ardi - CCare Klinik
rem SUARA ALAMI = panggilan pasien dan maskot di Chrome dibacakan suara Gadis / Ardi lewat Microsoft Edge di latar.
rem Jalankan sekali di tiap PC yang memakai Chrome. Tanpa izin administrator. Di Edge tidak perlu: suaranya sudah ada.
set "CJ_PERAN=pasang"
set "CJ_BAT=%~f0"
powershell -NoProfile -ExecutionPolicy Bypass -Command "$t=[IO.File]::ReadAllText($env:CJ_BAT); $m=('#PS'+'-SUARA#'); $i=$t.IndexOf(([string][char]10)+$m); if($i -lt 0){Write-Host 'Berkas BAT rusak.'; exit 1}; $SKRIP=$t.Substring($i+$m.Length+1); Invoke-Expression $SKRIP"
if not defined CJ_DIAM ( echo. & pause )
exit /b
#PS-SUARA#
# Suara alami untuk Windows. Teks ASCII saja.
#   pasang : PASANG-SUARA.bat - daftarkan agen untuk Chrome dan Edge (HKCU)
#   agen   : dipanggil ekstensi CCare Klinik (native messaging). Hanya penyambung: pesan dari ekstensi diteruskan ke
#            halaman kecil di Edge tanpa jendela (127.0.0.1, alamat acak), Edge yang membacakan. Ekstensi putus = Edge ditutup.
$ErrorActionPreference = 'Stop'
$AGEN = 'unitkesehatan.suara'
$ASAL = 'chrome-extension://lfgcjhiggfifgihakdpegfamidfehhoj/'   # ID tetap ekstensi CCare Klinik (dari "key" di manifest.json)
$AKAR = Join-Path $env:LOCALAPPDATA 'CetakUnitKesehatan\suara'
$EDGE = @(${env:ProgramFiles(x86)}, $env:ProgramFiles, $env:LOCALAPPDATA) | Where-Object { $_ } | ForEach-Object { Join-Path $_ 'Microsoft\Edge\Application\msedge.exe' } | Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1

if ($env:CJ_PERAN -ne 'pasang') {
  if (-not $EDGE) { exit 1 }
  $HALAMAN = @'
<!doctype html><meta charset="utf-8"><title>Suara CCare Klinik</title><script>
const kirim = (o) => fetch("hasil", { method: "POST", body: JSON.stringify(o) }).catch(() => {}), S = speechSynthesis;
const cari = (nama) => S.getVoices().find((v) => /^id/i.test(v.lang) && /Natural/.test(v.name) && v.name.includes(nama));
const t = setInterval(() => { if (!cari("Gadis")) return;
  clearInterval(t);   // pemanasan senyap: kalimat pertama sesudah Edge hidup bisa tertunda 8 detik (diukur 19 Des 2026)
  const u = new SpeechSynthesisUtterance("Siap."); u.voice = cari("Gadis"); u.volume = 0; u.onend = () => kirim({ siap: true }); u.onerror = (e) => kirim({ macet: e.error }); S.speak(u);
}, 200);
function ucap(p) {
  if (p.batal) return S.cancel();
  const u = new SpeechSynthesisUtterance(p.teks), v = cari(p.suara), k = (ev) => kirim({ id: p.id, ev }); if (!v) return k("gagal");
  u.voice = v; u.lang = v.lang; u.rate = p.rate; u.pitch = p.pitch; u.volume = p.volume;
  u.onstart = () => k("start"); u.onboundary = () => k("word"); u.onend = () => k("end"); u.onerror = () => k("gagal"); S.speak(u);
}
(async () => { try { for (;;) { const r = await fetch("antre"); if (r.status === 200) ucap(await r.json()); } } catch (e) { window.close(); } })();   // agen mati = Edge ikut tertutup
</script>
'@
  Add-Type -TypeDefinition @'
using System; using System.Collections.Concurrent; using System.Diagnostics; using System.IO; using System.Net; using System.Net.Sockets; using System.Security.Cryptography; using System.Text; using System.Threading;
public static class AgenSuara {
  static readonly BlockingCollection<byte[]> antre = new BlockingCollection<byte[]>();
  static readonly Stream masuk = Console.OpenStandardInput(), keluar = Console.OpenStandardOutput();
  static Process edge; static FileStream kunci;
  static void Selesai() { try { if (edge != null) edge.Kill(); } catch { } Environment.Exit(0); }
  static byte[] Baca(int n) { var b = new byte[n]; int o = 0; while (o < n) { int r = masuk.Read(b, o, n - o); if (r <= 0) Selesai(); o += r; } return b; }
  static void Terima() { try { for (;;) { int n = BitConverter.ToInt32(Baca(4), 0); if (n <= 0 || n > 100000) Selesai(); antre.Add(Baca(n)); } } catch { Selesai(); } }
  static void Balas(byte[] j) { lock (keluar) { keluar.Write(BitConverter.GetBytes(j.Length), 0, 4); keluar.Write(j, 0, j.Length); keluar.Flush(); } }
  static void Layani(HttpListenerContext c, string akar, byte[] halaman) {
    try {
      string p = c.Request.Url.AbsolutePath; byte[] isi = null;
      if (p == akar) { c.Response.ContentType = "text/html; charset=utf-8"; isi = halaman; }
      else if (p == akar + "antre") { if (!antre.TryTake(out isi, 20000)) c.Response.StatusCode = 204; }
      else if (p == akar + "hasil" && c.Request.HttpMethod == "POST" && c.Request.ContentLength64 > 0 && c.Request.ContentLength64 < 2000) {
        var b = new byte[c.Request.ContentLength64]; int o = 0, r; while (o < b.Length && (r = c.Request.InputStream.Read(b, o, b.Length - o)) > 0) o += r; Balas(b); }
      else c.Response.StatusCode = 404;
      if (isi != null) c.Response.OutputStream.Write(isi, 0, isi.Length);
      c.Response.Close();
    } catch { }
  }
  public static void Jalan(string exe, string profil, string html) {
    for (int i = 1; kunci == null; i++) {   // Chrome dan Edge atau dua profil bersamaan: masing-masing memakai profil suara sendiri
      if (i > 8) return; Directory.CreateDirectory(profil + i);
      try { kunci = new FileStream(profil + i + ".kunci", FileMode.OpenOrCreate, FileAccess.ReadWrite, FileShare.None); profil += i; } catch (IOException) { }
    }
    var acak = new byte[24]; using (var g = RandomNumberGenerator.Create()) g.GetBytes(acak);
    var cari = new TcpListener(IPAddress.Loopback, 0); cari.Start(); int port = ((IPEndPoint)cari.LocalEndpoint).Port; cari.Stop();
    string akar = "/" + BitConverter.ToString(acak).Replace("-", "") + "/", alamat = "http://127.0.0.1:" + port + akar;
    var s = new HttpListener(); s.Prefixes.Add(alamat); s.Start();
    var a = new ProcessStartInfo(exe, "--app=" + alamat + " --user-data-dir=\"" + profil + "\" --no-first-run --no-default-browser-check --autoplay-policy=no-user-gesture-required --headless=new") { UseShellExecute = true, WindowStyle = ProcessWindowStyle.Hidden };
    edge = Process.Start(a); edge.EnableRaisingEvents = true; edge.Exited += delegate { Environment.Exit(0); };
    new Thread(Terima) { IsBackground = true }.Start();
    byte[] halaman = Encoding.UTF8.GetBytes(html);
    for (;;) { var c = s.GetContext(); ThreadPool.QueueUserWorkItem(delegate { Layani(c, akar, halaman); }); }
  }
}
'@
  [AgenSuara]::Jalan($EDGE, (Join-Path $AKAR 'edge'), $HALAMAN)
  exit 0
}

function Tulis($t, $w = 'Gray') { Write-Host $t -ForegroundColor $w }
if (-not $EDGE) { Tulis 'GAGAL: Microsoft Edge tidak ada di komputer ini. Suara panggilan tetap memakai suara Google.' Red; exit 1 }
New-Item -ItemType Directory -Force -Path $AKAR | Out-Null
$ps1 = Join-Path $AKAR 'suara-agen.ps1'; $bat = Join-Path $AKAR 'suara-agen.bat'; $json = Join-Path $AKAR ($AGEN + '.json')
[IO.File]::WriteAllText($ps1, $SKRIP, (New-Object Text.UTF8Encoding $false))
[IO.File]::WriteAllText($bat, ('@powershell -NoProfile -NonInteractive -ExecutionPolicy Bypass -File "%~dp0suara-agen.ps1"' + "`r`n"), [Text.Encoding]::ASCII)
$man = [ordered]@{ name = $AGEN; description = 'Suara alami CCare Klinik (Microsoft Edge di latar)'; path = 'suara-agen.bat'; type = 'stdio'; allowed_origins = @($ASAL) }
[IO.File]::WriteAllText($json, ($man | ConvertTo-Json), (New-Object Text.UTF8Encoding $false))
foreach ($k in @('HKCU:\Software\Google\Chrome\NativeMessagingHosts\', 'HKCU:\Software\Microsoft\Edge\NativeMessagingHosts\')) {
  New-Item -Force -Path ($k + $AGEN) -Value $json | Out-Null   # nilai (Default) = lokasi berkas JSON agen
}
Tulis 'BERHASIL: suara Gadis / Ardi terpasang. Di Chrome: Pengaturan -> Maskot -> Suara maskot -> Uji.' Green
