@echo off
setlocal
title CCare Klinik - Perbarui dari server
set "CCP_BAT=%~f0"
powershell -NoProfile -ExecutionPolicy Bypass -Command "$t=[IO.File]::ReadAllText($env:CCP_BAT); $m=('#PS'+'-MULAI#'); $i=$t.IndexOf(([string][char]10)+$m); if($i -lt 0){Write-Host 'Berkas BAT rusak.'; exit 1}; Invoke-Expression $t.Substring($i+$m.Length+1)"
if errorlevel 1 ( echo. & pause ) else ( timeout /t 6 >nul )
exit /b
#PS-MULAI#
# CCare Klinik - unduh paket terbaru dari server klinik lalu pasang. Teks ASCII saja.
$ErrorActionPreference = 'Stop'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$SERVER  = 'https://cetak.unitkesehatan.workers.dev'
$KUNCI   = 'MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAni4vq38hddxwm/CBNLAFc5iA6pwilHFk2OMYxuhgzm7euMy8irFkuUV9F7wONJmnbP87XAKIRtCTfynZ6agWWc4QYeChft6ps5KTL2AgzhnNVKAjTqxTLOShHHi/WSD1aMl3cfCL+yuTOVfNnc12p9VXpNflPR2MIfIWuZdPC1MXT+N+i/ZZ3lVRx1SyYHb4NFqaiQGgDPMnCoiU8hXtzY3+rHKhf2lX34MB1S5E0jlr+fMsMjXJef2GXdWY4ronfOXZMkAxH1T98fLxhb5mi4fYjNAe3ciIBp0SYuVNO5GdCuUi1/e7qgBxALixzNkvsTcbhQfWtVadGJcaGIW+sQIDAQAB'
$bawaan  = 'C:\AlvisyaLabs\Aplikasi Klinik IPB\c-care ekstensi'
$catatan = Join-Path $env:LOCALAPPDATA 'AlvisyaLabs\ccare-ekstensi-lokasi.txt'
$cad = $null
function Tulis($t, $w = 'Gray') { Write-Host $t -ForegroundColor $w }
function Gagal($t) { Write-Host ''; Write-Host ('GAGAL: ' + $t) -ForegroundColor Red; exit 1 }

Tulis '=== CCare Klinik - Perbarui dari server ===' Cyan

function Tersembunyi($lnk) {
  # pintasan Startup lama menjalankan powershell.exe langsung: jendela hitam berkedip tiap Windows menyala.
  # Diganti: wscript menjalankan .vbs yang memanggil powershell tanpa jendela sama sekali. Tanpa wscript (Windows Lite) dibiarkan.
  if (-not (Test-Path -LiteralPath $lnk)) { return $true }
  $s = (New-Object -ComObject WScript.Shell).CreateShortcut($lnk)
  if ($s.TargetPath -notlike '*powershell.exe' -or $s.Arguments -notmatch '-File "([^"]+\.ps1)"') { return $true }
  $ps1 = $Matches[1]; $ws = Join-Path $env:WINDIR 'System32\wscript.exe'
  if (-not (Test-Path -LiteralPath $ws) -or -not (Test-Path -LiteralPath $ps1)) { return $true }
  $vbs = [IO.Path]::ChangeExtension($ps1, '.vbs')
  try {
    [IO.File]::WriteAllText($vbs, ('CreateObject("WScript.Shell").Run """' + $s.TargetPath + '"" ' + ($s.Arguments -replace '"', '""') + '", 0, False'), [Text.Encoding]::Unicode)
    $s.TargetPath = $ws; $s.Arguments = '//B //Nologo "' + $vbs + '"'; $s.Save(); return $true
  } catch { return $false }
}
# 0. hilangkan jendela hitam saat Windows menyala (Pos Cetak di Startup pengguna, Ctrl+P di Startup semua pengguna)
$lnkPos = Join-Path ([Environment]::GetFolderPath('Startup')) 'Pos Cetak Unit Kesehatan.lnk'
$lnkKirim = Join-Path ([Environment]::GetFolderPath('CommonStartup')) 'Kirim Cetak Klinik.lnk'
Tersembunyi $lnkPos | Out-Null
if (-not (Tersembunyi $lnkKirim)) {
  Tulis 'Windows meminta izin administrator untuk merapikan pintasan Ctrl+P: pilih Yes.' Yellow
  $kode = (Get-Command Tersembunyi).ScriptBlock.ToString()
  $isiAdmin = 'function Tersembunyi($lnk) {' + $kode + '}' + [Environment]::NewLine + "Tersembunyi '" + $lnkKirim.Replace("'", "''") + "' | Out-Null"
  try { Start-Process powershell -Verb RunAs -Wait -WindowStyle Hidden -ArgumentList ('-NoProfile -ExecutionPolicy Bypass -EncodedCommand ' + [Convert]::ToBase64String([Text.Encoding]::Unicode.GetBytes($isiAdmin))) }
  catch { Tulis 'Izin tidak diberikan: jendela hitam Ctrl+P tetap muncul saat Windows menyala.' Yellow }
}


# 1. folder ekstensi
$tujuan = $null
if (Test-Path -LiteralPath $catatan) { $tujuan = (Get-Content -LiteralPath $catatan -Raw).Trim() }
if (-not $tujuan -and (Test-Path -LiteralPath (Join-Path $bawaan 'manifest.json'))) { $tujuan = $bawaan }
if (-not $tujuan) {
  Tulis 'Lokasi folder ekstensi: chrome://extensions -> CCare Klinik -> Details -> "Loaded from".'
  $isi = Read-Host ('Tempel lokasinya, atau Enter untuk ' + $bawaan)
  if ($isi -and $isi.Trim()) { $tujuan = $isi.Trim().Trim('"') } else { $tujuan = $bawaan }
}
$tujuan = [IO.Path]::GetFullPath($tujuan).TrimEnd('\')
Tulis ('Folder         : ' + $tujuan)

# 2. keterangan versi di server
try { $info = Invoke-RestMethod -Uri ($SERVER + '/ccare-klinik-terbaru.json?x=' + [guid]::NewGuid().ToString('N')) -UseBasicParsing -TimeoutSec 30 }
catch { Gagal ('Server tidak terjawab. Periksa internet. (' + $_.Exception.Message + ')') }
if ($info.berkas -notmatch '^CCare-Klinik-\d+\.\d+\.\d+\.zip$' -or $info.sha256 -notmatch '^[0-9a-f]{64}$') { Gagal 'Keterangan paket di server tidak terbaca.' }
$vBaru = [version]$info.versi
Tulis ('Versi di server: ' + $vBaru)

$manTujuan = Join-Path $tujuan 'manifest.json'
$mLama = $null
if (Test-Path -LiteralPath $manTujuan) {
  $mLama = Get-Content -LiteralPath $manTujuan -Raw -Encoding UTF8 | ConvertFrom-Json
  if ($mLama.key -ne $KUNCI) { Gagal 'Folder itu berisi ekstensi lain. Hapus berkas lokasi lalu jalankan lagi.' }
  Tulis ('Versi terpasang: ' + $mLama.version)
  if ([version]$mLama.version -ge $vBaru) { Tulis ''; Tulis 'Sudah versi terbaru. Tidak ada yang diubah.' Green; exit 0 }
} elseif ((Test-Path -LiteralPath $tujuan) -and (Get-ChildItem -LiteralPath $tujuan -Force | Select-Object -First 1)) {
  Gagal 'Folder itu tidak kosong dan bukan folder ekstensi CCare Klinik. Tidak ada yang diubah.'
}

# 3. unduh + cocokkan sidik
$tmp = Join-Path $env:TEMP ('ccp-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Force -Path $tmp | Out-Null
try {
  $zip = Join-Path $tmp $info.berkas
  Tulis 'Mengunduh...'
  Invoke-WebRequest -Uri ($SERVER + '/' + $info.berkas) -OutFile $zip -UseBasicParsing -TimeoutSec 300
  $sha = (Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash.ToLower()
  if ($sha -ne $info.sha256.ToLower()) { Gagal 'Unduhan rusak (sidik tidak cocok). Coba lagi.' }

  $isiZip = Join-Path $tmp 'isi'
  Expand-Archive -LiteralPath $zip -DestinationPath $isiZip -Force
  $src = $isiZip
  if (-not (Test-Path -LiteralPath (Join-Path $src 'manifest.json'))) {
    $sub = Get-ChildItem -LiteralPath $isiZip -Directory | Where-Object { Test-Path -LiteralPath (Join-Path $_.FullName 'manifest.json') } | Select-Object -First 1
    if (-not $sub) { Gagal 'manifest.json tidak ada di dalam paket.' }
    $src = $sub.FullName
  }
  $mBaru = Get-Content -LiteralPath (Join-Path $src 'manifest.json') -Raw -Encoding UTF8 | ConvertFrom-Json
  if ($mBaru.key -ne $KUNCI) { Gagal 'ID ekstensi di paket berbeda.' }
  if ($mBaru.version -ne $info.versi) { Gagal 'Isi paket tidak sesuai versinya.' }

  # 4. cadangan lalu salin
  if ($mLama) {
    $cadAkar = $tujuan + '-cadangan'
    New-Item -ItemType Directory -Force -Path $cadAkar | Out-Null
    $cad = Join-Path $cadAkar ('v' + $mLama.version + '-' + (Get-Date -Format 'yyyyMMdd-HHmmss'))
    Copy-Item -LiteralPath $tujuan -Destination $cad -Recurse -Force
    Tulis ('Cadangan       : ' + $cad)
    Get-ChildItem -LiteralPath $cadAkar -Directory | Sort-Object LastWriteTime -Descending | Select-Object -Skip 3 | Remove-Item -Recurse -Force -ErrorAction SilentlyContinue
  }
  New-Item -ItemType Directory -Force -Path $tujuan | Out-Null
  $null = & robocopy $src $tujuan /MIR /R:2 /W:1 /NFL /NDL /NJH /NJS /NP
  if ($LASTEXITCODE -ge 8) {
    if ($cad) { Tulis 'Penyalinan gagal, memulihkan cadangan...' Yellow; $null = & robocopy $cad $tujuan /MIR /R:2 /W:1 /NFL /NDL /NJH /NJS /NP }
    Gagal ('Penyalinan gagal (robocopy ' + $LASTEXITCODE + '). Tutup program yang membuka folder itu lalu coba lagi.')
  }
  $cek = Get-Content -LiteralPath $manTujuan -Raw -Encoding UTF8 | ConvertFrom-Json
  if ($cek.version -ne $info.versi) { Gagal 'Verifikasi gagal: isi folder tidak sesuai paket.' }
  New-Item -ItemType Directory -Force -Path (Split-Path -Parent $catatan) | Out-Null
  Set-Content -LiteralPath $catatan -Value $tujuan -Encoding UTF8

  Tulis ''
  if ($mLama) { Tulis ('BERHASIL: v' + $mLama.version + ' -> v' + $info.versi) Green }
  else { Tulis ('BERHASIL: v' + $info.versi + ' disalin ke ' + $tujuan) Green; Tulis 'Pasang pertama kali: chrome://extensions -> Developer mode -> Load unpacked -> pilih folder itu.' }
  # v3.40.0: suara Gadis / Ardi untuk Chrome (agen kecil, tanpa izin administrator); gagal = pembaruan tetap berhasil
  $suara = Join-Path $tujuan 'notif\PASANG-SUARA.bat'
  if (Test-Path -LiteralPath $suara) { $env:CJ_DIAM = '1'; try { & $suara } catch { Tulis ('Suara Gadis belum terpasang: ' + $_.Exception.Message) Yellow } }
  Tulis 'Chrome memakai versi baru setelah ekstensi dimuat ulang (chrome://extensions -> ikon muat ulang) atau Chrome ditutup-buka.'
} finally { Remove-Item -LiteralPath $tmp -Recurse -Force -ErrorAction SilentlyContinue }
