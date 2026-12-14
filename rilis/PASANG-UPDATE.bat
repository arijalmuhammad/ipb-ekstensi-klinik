@echo off
setlocal
title CCare Klinik - Pasang Update
set "CCP_BAT=%~f0"
powershell -NoProfile -ExecutionPolicy Bypass -Command "$t=[IO.File]::ReadAllText($env:CCP_BAT); $m=('#PS'+'-MULAI#'); $i=$t.IndexOf(([string][char]10)+$m); if($i -lt 0){Write-Host 'Berkas BAT rusak.'; exit 1}; Invoke-Expression $t.Substring($i+$m.Length+1)"
echo.
pause
exit /b
#PS-MULAI#
# CCare Klinik - pasang update kode ekstensi (PowerShell). Teks ASCII saja.
$ErrorActionPreference = 'Stop'
$KUNCI = 'MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAni4vq38hddxwm/CBNLAFc5iA6pwilHFk2OMYxuhgzm7euMy8irFkuUV9F7wONJmnbP87XAKIRtCTfynZ6agWWc4QYeChft6ps5KTL2AgzhnNVKAjTqxTLOShHHi/WSD1aMl3cfCL+yuTOVfNnc12p9VXpNflPR2MIfIWuZdPC1MXT+N+i/ZZ3lVRx1SyYHb4NFqaiQGgDPMnCoiU8hXtzY3+rHKhf2lX34MB1S5E0jlr+fMsMjXJef2GXdWY4ronfOXZMkAxH1T98fLxhb5mi4fYjNAe3ciIBp0SYuVNO5GdCuUi1/e7qgBxALixzNkvsTcbhQfWtVadGJcaGIW+sQIDAQAB'
$asal = Split-Path -Parent $env:CCP_BAT
$bawaan = 'C:\AlvisyaLabs\Aplikasi Klinik IPB\c-care ekstensi'
$catatan = Join-Path $env:LOCALAPPDATA 'AlvisyaLabs\ccare-ekstensi-lokasi.txt'
$cad = $null
function Tulis($t, $w = 'Gray') { Write-Host $t -ForegroundColor $w }
function Gagal($t) { Write-Host ''; Write-Host ('GAGAL: ' + $t) -ForegroundColor Red; exit 1 }

Tulis '=== CCare Klinik - Pasang Update ===' Cyan
$zip = Get-ChildItem -LiteralPath $asal -Filter 'CCare-Klinik-*.zip' -File | Where-Object { $_.Name -notmatch '-data-' } | Sort-Object LastWriteTime -Descending | Select-Object -First 1
if (-not $zip) { Gagal ('Tidak ada CCare-Klinik-x.y.z.zip di folder ' + $asal) }
Tulis ('Paket          : ' + $zip.Name)

$tujuan = $null
if (Test-Path -LiteralPath $catatan) { $tujuan = (Get-Content -LiteralPath $catatan -Raw).Trim() }
if (-not $tujuan) {
  Tulis ''
  Tulis 'Lokasi folder ekstensi yang dipakai Chrome: chrome://extensions -> CCare Klinik -> Details -> "Loaded from".'
  $isi = Read-Host ('Tempel lokasinya, atau Enter untuk ' + $bawaan)
  if ($isi -and $isi.Trim()) { $tujuan = $isi.Trim().Trim('"') } else { $tujuan = $bawaan }
}
$tujuan = [IO.Path]::GetFullPath($tujuan).TrimEnd('\')
if ($tujuan -ieq $asal.TrimEnd('\')) { Gagal 'Jalankan PASANG-UPDATE.bat dari folder unduhan, bukan dari folder ekstensi.' }
Tulis ('Folder tujuan  : ' + $tujuan)

$tmp = Join-Path $env:TEMP ('ccp-' + [guid]::NewGuid().ToString('N'))
try {
  Expand-Archive -LiteralPath $zip.FullName -DestinationPath $tmp -Force
  $src = $tmp
  if (-not (Test-Path -LiteralPath (Join-Path $src 'manifest.json'))) {
    $sub = Get-ChildItem -LiteralPath $tmp -Directory | Where-Object { Test-Path -LiteralPath (Join-Path $_.FullName 'manifest.json') } | Select-Object -First 1
    if (-not $sub) { Gagal 'manifest.json tidak ditemukan di dalam ZIP.' }
    $src = $sub.FullName
  }
  $mBaru = Get-Content -LiteralPath (Join-Path $src 'manifest.json') -Raw -Encoding UTF8 | ConvertFrom-Json
  if ($mBaru.key -ne $KUNCI) { Gagal 'ID ekstensi di paket berbeda. Paket ini bukan CCare Klinik/Perawat yang sama.' }
  $vBaru = [version]$mBaru.version
  Tulis ('Versi paket    : ' + $vBaru)
  $mLama = $null
  $manTujuan = Join-Path $tujuan 'manifest.json'
  if (Test-Path -LiteralPath $manTujuan) {
    $mLama = Get-Content -LiteralPath $manTujuan -Raw -Encoding UTF8 | ConvertFrom-Json
    if ($mLama.key -ne $KUNCI) { Gagal 'Folder tujuan berisi ekstensi lain (ID berbeda). Hapus berkas lokasi lalu pilih folder CCare Klinik/Perawat yang benar.' }
    $vLama = [version]$mLama.version
    Tulis ('Versi terpasang: ' + $vLama)
    if ($vBaru -le $vLama) {
      $j = Read-Host 'Versi paket tidak lebih baru. Tetap pasang? (y/N)'
      if ($j -notmatch '^[yY]') { Tulis 'Dibatalkan. Tidak ada yang berubah.' Yellow; exit 0 }
    }
    $cadAkar = $tujuan + '-cadangan'
    New-Item -ItemType Directory -Force -Path $cadAkar | Out-Null
    $cad = Join-Path $cadAkar ('v' + $vLama + '-' + (Get-Date -Format 'yyyyMMdd-HHmmss'))
    Copy-Item -LiteralPath $tujuan -Destination $cad -Recurse -Force
    Tulis ('Cadangan       : ' + $cad)
    Get-ChildItem -LiteralPath $cadAkar -Directory | Sort-Object LastWriteTime -Descending | Select-Object -Skip 3 | Remove-Item -Recurse -Force -ErrorAction SilentlyContinue
  } elseif ((Test-Path -LiteralPath $tujuan) -and (Get-ChildItem -LiteralPath $tujuan -Force | Select-Object -First 1)) {
    Gagal 'Folder tujuan tidak kosong dan bukan folder ekstensi. Pilih folder lain.'
  }
  New-Item -ItemType Directory -Force -Path $tujuan | Out-Null
  $null = & robocopy $src $tujuan /MIR /R:2 /W:1 /NFL /NDL /NJH /NJS /NP
  if ($LASTEXITCODE -ge 8) {
    if ($cad) { Tulis 'Penyalinan gagal, memulihkan cadangan...' Yellow; $null = & robocopy $cad $tujuan /MIR /R:2 /W:1 /NFL /NDL /NJH /NJS /NP }
    Gagal ('Penyalinan gagal (kode robocopy ' + $LASTEXITCODE + '). Tutup program yang membuka folder tujuan lalu coba lagi.')
  }
  $cek = Get-Content -LiteralPath $manTujuan -Raw -Encoding UTF8 | ConvertFrom-Json
  if ($cek.version -ne $mBaru.version -or $cek.key -ne $KUNCI) { Gagal 'Verifikasi gagal: isi folder tujuan tidak sesuai paket.' }
  New-Item -ItemType Directory -Force -Path (Split-Path -Parent $catatan) | Out-Null
  Set-Content -LiteralPath $catatan -Value $tujuan -Encoding UTF8
  Tulis ''
  if ($mLama) {
    Tulis ('BERHASIL: v' + $mLama.version + ' -> v' + $mBaru.version) Green
    Tulis 'Langkah terakhir: ikon CCare Klinik -> Perawat: Pengaturan -> Update -> "Muat ulang ekstensi"'
    Tulis '(atau chrome://extensions -> CCare Klinik -> ikon muat ulang).'
  } else {
    Tulis ('BERHASIL: v' + $mBaru.version + ' disalin ke ' + $tujuan) Green
    Tulis 'Pasang pertama kali: chrome://extensions -> Developer mode -> Load unpacked -> pilih folder di atas.'
  }
} finally { Remove-Item -LiteralPath $tmp -Recurse -Force -ErrorAction SilentlyContinue }
