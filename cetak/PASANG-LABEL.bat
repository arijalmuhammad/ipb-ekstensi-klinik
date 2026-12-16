@echo off
setlocal EnableExtensions
title Label Lab - Blueprint BP-TD110
rem LABEL LAB = tombol "Cetak Etiket" di C-CARE Laboratorium mencetak langsung ke printer label Blueprint BP-TD110
rem (perintah TSPL mentah, tanpa driver, jadi ukuran kertas di driver tidak berpengaruh).
rem Jalankan sekali di PC yang dicolok printer label. Tanpa izin administrator. Setelah terpasang, satu label uji tercetak:
rem kotak tepi harus utuh di dalam satu label, dan ada kotak hitam kecil di kanan bawah.
set "CJ_PERAN=pasang"
set "CJ_BAT=%~f0"
powershell -NoProfile -ExecutionPolicy Bypass -Command "$t=[IO.File]::ReadAllText($env:CJ_BAT); $m=('#PS'+'-LABEL#'); $i=$t.IndexOf(([string][char]10)+$m); if($i -lt 0){Write-Host 'Berkas BAT rusak.'; exit 1}; $SKRIP=$t.Substring($i+$m.Length+1); Invoke-Expression $SKRIP"
echo.
pause
exit /b
#PS-LABEL#
# Label Lab untuk Windows. Teks ASCII saja.
#   pasang : PASANG-LABEL.bat - daftarkan agen untuk Chrome dan Edge (HKCU), lalu cetak satu label uji
#   agen   : dipanggil ekstensi CCare Klinik (native messaging): terima TSPL base64, kirim RAW ke printer
$ErrorActionPreference = 'Stop'
$AGEN = 'unitkesehatan.cetak_label'
$PRINTER = 'Blueprint BP-TD110'
$ASAL = 'chrome-extension://lfgcjhiggfifgihakdpegfamidfehhoj/'   # ID tetap ekstensi CCare Klinik (dari "key" di manifest.json)
$AKAR = Join-Path $env:LOCALAPPDATA 'CetakUnitKesehatan\label'

Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public static class RawLabel {
  [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
  public class DOCINFO { public string pDocName; public string pOutputFile; public string pDataType; }
  [DllImport("winspool.drv", CharSet = CharSet.Unicode, SetLastError = true)] static extern bool OpenPrinter(string n, out IntPtr h, IntPtr d);
  [DllImport("winspool.drv", SetLastError = true)] static extern bool ClosePrinter(IntPtr h);
  [DllImport("winspool.drv", CharSet = CharSet.Unicode, SetLastError = true)] static extern int StartDocPrinter(IntPtr h, int level, [In] DOCINFO di);
  [DllImport("winspool.drv", SetLastError = true)] static extern bool EndDocPrinter(IntPtr h);
  [DllImport("winspool.drv", SetLastError = true)] static extern bool StartPagePrinter(IntPtr h);
  [DllImport("winspool.drv", SetLastError = true)] static extern bool EndPagePrinter(IntPtr h);
  [DllImport("winspool.drv", SetLastError = true)] static extern bool WritePrinter(IntPtr h, byte[] b, int n, out int w);
  public static void Kirim(string printer, byte[] data) {
    IntPtr h;
    if (!OpenPrinter(printer, out h, IntPtr.Zero)) throw new Exception("Printer \"" + printer + "\" tidak bisa dibuka (kode " + Marshal.GetLastWin32Error() + ").");
    try {
      DOCINFO di = new DOCINFO(); di.pDocName = "Label lab CCare"; di.pDataType = "RAW";
      if (StartDocPrinter(h, 1, di) == 0) throw new Exception("Antrean printer menolak (kode " + Marshal.GetLastWin32Error() + ").");
      try {
        StartPagePrinter(h);
        int w;
        if (!WritePrinter(h, data, data.Length, out w) || w != data.Length) throw new Exception("Data label tidak terkirim utuh (kode " + Marshal.GetLastWin32Error() + ").");
        EndPagePrinter(h);
      } finally { EndDocPrinter(h); }
    } finally { ClosePrinter(h); }
  }
}
'@

function Masalah([string]$printer) {
  # '' = siap. Banyak printer label USB tidak melaporkan kertas habis; yang pasti terbaca: mati / kabel lepas.
  $p = Get-CimInstance Win32_Printer -Filter ("Name='" + $printer.Replace("'", "''") + "'")
  if (-not $p) { return 'tidak terpasang di komputer ini' }
  if ($p.WorkOffline -or $p.PrinterStatus -eq 7 -or $p.DetectedErrorState -eq 9) { return 'mati atau kabel USB lepas' }
  switch ([int]$p.DetectedErrorState) { 4 { return 'kertas habis' } 6 { return 'pita habis' } 7 { return 'tutup printer terbuka' } 8 { return 'kertas macet' } }
  return ''
}
function Cetak([string]$printer, [byte[]]$data) {
  $x = Masalah $printer
  if ($x) { throw ('Printer "' + $printer + '" ' + $x + '.') }
  [RawLabel]::Kirim($printer, $data)
}

if ($env:CJ_PERAN -ne 'pasang') {
  # mode agen: satu pesan native messaging (4 bita panjang + JSON UTF-8), satu balasan
  $masuk = [Console]::OpenStandardInput(); $keluar = [Console]::OpenStandardOutput()
  function Baca([int]$n) { $b = New-Object byte[] $n; $o = 0; while ($o -lt $n) { $r = $masuk.Read($b, $o, $n - $o); if ($r -le 0) { exit 0 }; $o += $r }; return ,$b }
  function Balas($obj) { $j = [Text.Encoding]::UTF8.GetBytes(($obj | ConvertTo-Json -Compress)); $keluar.Write([BitConverter]::GetBytes([int]$j.Length), 0, 4); $keluar.Write($j, 0, $j.Length); $keluar.Flush() }
  try {
    $n = [BitConverter]::ToInt32((Baca 4), 0)
    if ($n -le 0 -or $n -gt 1000000) { throw 'Pesan terlalu besar.' }
    $m = [Text.Encoding]::UTF8.GetString((Baca $n)) | ConvertFrom-Json
    $pr = if ($m.printer) { [string]$m.printer } else { $PRINTER }
    if ($m.cek) { $x = Masalah $pr; Balas @{ ok = $true; cek = $true; siap = -not $x; ket = $x }; exit 0 }   # v3.26.0: status untuk balon
    Cetak $pr ([Convert]::FromBase64String([string]$m.tspl))
    Balas @{ ok = $true }
  } catch { Balas @{ ok = $false; galat = [string]$_.Exception.Message } }
  exit 0
}

function Tulis($t, $w = 'Gray') { Write-Host $t -ForegroundColor $w }
Tulis 'Memasang agen Label Lab untuk Chrome dan Edge...' Cyan
New-Item -ItemType Directory -Force -Path $AKAR | Out-Null
$ps1 = Join-Path $AKAR 'label-agen.ps1'; $bat = Join-Path $AKAR 'label-agen.bat'; $json = Join-Path $AKAR ($AGEN + '.json')
[IO.File]::WriteAllText($ps1, $SKRIP, (New-Object Text.UTF8Encoding $false))
[IO.File]::WriteAllText($bat, ('@powershell -NoProfile -NonInteractive -ExecutionPolicy Bypass -File "%~dp0label-agen.ps1"' + "`r`n"), [Text.Encoding]::ASCII)
$man = [ordered]@{ name = $AGEN; description = 'Label Lab CCare Klinik (TSPL RAW)'; path = 'label-agen.bat'; type = 'stdio'; allowed_origins = @($ASAL) }
[IO.File]::WriteAllText($json, ($man | ConvertTo-Json), (New-Object Text.UTF8Encoding $false))
foreach ($k in @('HKCU:\Software\Google\Chrome\NativeMessagingHosts\', 'HKCU:\Software\Microsoft\Edge\NativeMessagingHosts\')) {
  New-Item -Force -Path ($k + $AGEN) -Value $json | Out-Null   # nilai (Default) = lokasi berkas JSON agen
}
Tulis ('Terpasang di ' + $AKAR) Green

Tulis 'Mencetak satu label uji...' Cyan
$a = [Text.Encoding]::ASCII
$teks = "SIZE 50 mm,25 mm`r`nGAP 2 mm,0 mm`r`nDIRECTION 1`r`nREFERENCE 0,0`r`nSPEED 3`r`nDENSITY 8`r`nCLS`r`n" +
  "BOX 0,0,399,199,4`r`nTEXT 16,16,`"3`",0,1,1,`"UJI LABEL CCARE`"`r`nTEXT 16,64,`"2`",0,1,1,`"Kotak tepi harus utuh`"`r`n" +
  "TEXT 16,96,`"2`",0,1,1,`"Kotak hitam di kanan bawah`"`r`nBITMAP 320,120,6,48,0,"
$data = $a.GetBytes($teks) + (New-Object byte[] (6 * 48)) + $a.GetBytes("`r`nPRINT 1,1`r`n")
try { Cetak $PRINTER $data; Tulis 'Label uji terkirim. Periksa: kotak tepi utuh di dalam satu label, dan ada kotak hitam kecil di kanan bawah.' Green }
catch { Tulis ('Label uji GAGAL: ' + $_.Exception.Message) Red }
Tulis 'Selesai. Muat ulang tab C-CARE, lalu tekan Cetak Etiket.' Green
