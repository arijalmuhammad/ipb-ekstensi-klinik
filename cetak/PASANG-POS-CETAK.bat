@echo off
setlocal EnableExtensions
title Pos Cetak - Unit Kesehatan IPB
rem POS CETAK = komputer yang dicolok printer. Ia menerima surat dari komputer lain (popup C-CARE dan Ctrl+P "Kirim ke ...")
rem lalu mencetaknya ke printer utama Windows, tanpa jendela cetak.
rem Unduh berkas ini dari ekstensi CCare Klinik: Pengaturan > Printer > "Jadikan Pos Cetak" (lokasi sudah terisi).
rem Klik 2x. Tanpa izin administrator. Lepas Pos Cetak: jalankan  PASANG-POS-CETAK.bat hapus
set "LOKASI="
set "TOKEN="
set "CJ_PERAN=pos"
if /i "%~1"=="hapus" set "CJ_PERAN=hapus"
set "CJ_BAT=%~f0"
powershell -NoProfile -ExecutionPolicy Bypass -Command "$t=[IO.File]::ReadAllText($env:CJ_BAT); $m=('#PS'+'-CETAK#'); $i=$t.IndexOf(([string][char]10)+$m); if($i -lt 0){Write-Host 'Berkas BAT rusak.'; exit 1}; $SKRIP=$t.Substring($i+$m.Length+1); Invoke-Expression $SKRIP"
echo.
echo Jendela ini menutup sendiri...
timeout /t 15 >nul
exit /b
#PS-CETAK#
# Cetak Klinik untuk Windows. Teks ASCII saja.
#   pos    : PASANG-POS-CETAK.bat - komputer yang dicolok printer menjadi Pos Cetak satu lokasi (tanpa izin admin)
#   hapus  : PASANG-POS-CETAK.bat hapus - lepas Pos Cetak dari komputer ini
#   ctrlp  : PASANG-CTRL-P.bat - pasang printer "Kirim ke <lokasi>" di Ctrl+P semua program (izin admin sekali)
#   kirim  : penjaga diam di latar: cetakan "Kirim ke ..." dikirim ke server, lalu dicetak Pos Cetak lokasi itu
#   jagapos: penjaga Pos Cetak: ikon dekat jam (warna status, bunyi), jendela Pos disembunyikan dan dibuka lagi bila tertutup
#   bersih : hapus akun "cetakklinik" peninggalan versi 1.7 (berbagi printer lewat Wi-Fi, sudah tidak dipakai)
$ErrorActionPreference = 'Stop'
$SERVER = 'https://cetak.unitkesehatan.workers.dev'
$GRUP = 'ec72a1d3560bb5be6074d6f8f2f92f77347a9e9180b7fe58664e763d8129b2e1'   # SHA-256 dari kunci cetak klinik (sama dengan ekstensi)
$AKAR = Join-Path $env:ProgramData 'CetakKlinik'
$PROFIL = Join-Path $env:LOCALAPPDATA 'CetakUnitKesehatan'
$PINTAS = 'Pos Cetak Unit Kesehatan'
$PINTAS_LAMA = 'Printer Server Unit Kesehatan'
$DRIVER = 'Microsoft Print To PDF'
$MAKS = 10000000   # batas server untuk dokumen Ctrl+P (10 MB)
[Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12

function Tulis($t, $w = 'Gray') { Write-Host $t -ForegroundColor $w }
function Gagal($t) { Tulis ''; Tulis ('GAGAL: ' + $t) Red; Read-Host 'Tekan Enter untuk menutup' | Out-Null; exit 1 }
function Layanan($n) {
  $s = Get-Service -Name $n -ErrorAction SilentlyContinue
  if (-not $s) { Gagal ('Komponen Windows "' + $n + '" tidak ada di komputer ini (dibuang oleh Windows Lite).') }
  if ($s.StartType -eq 'Disabled') { Set-Service -Name $n -StartupType Automatic }
  if ($s.Status -ne 'Running') { Start-Service -Name $n }
}
function Pintasan($file, $target, $arg, $ket) {
  $s = (New-Object -ComObject WScript.Shell).CreateShortcut($file)
  $s.TargetPath = $target; $s.Arguments = $arg; $s.Description = $ket; $s.Save()
}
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
function Naikkan($peran) {
  # jalankan ulang sebagai administrator; lingkungan (env) tidak ikut, jadi nilai ditulis di kepala skrip
  $f = Join-Path $env:TEMP ('cetak-klinik-' + $PID + '.ps1')
  $kepala = "`$DIANGKAT = 1; `$Peran = '{0}'; `$Lokasi = '{1}'; `$Token = ''`r`n" -f $peran, $Lokasi.Replace("'", "''")
  [IO.File]::WriteAllText($f, $kepala + $SKRIP, (New-Object Text.UTF8Encoding $true))
  Tulis 'Windows meminta izin administrator: pilih Yes.' Yellow
  try { $p = Start-Process powershell -Verb RunAs -Wait -PassThru -ArgumentList ('-NoProfile -ExecutionPolicy Bypass -File "' + $f + '"') }
  catch { Remove-Item -LiteralPath $f -ErrorAction SilentlyContinue; Tulis 'Izin administrator tidak diberikan.' Yellow; return 1 }
  Remove-Item -LiteralPath $f -ErrorAction SilentlyContinue
  return $p.ExitCode
}
function Chrome {
  foreach ($c in @("$env:ProgramFiles\Google\Chrome\Application\chrome.exe", "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe", "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe")) {
    if (Test-Path -LiteralPath $c) { return $c }
  }
  return $null
}
function TutupPos {
  # penjaga dulu, agar jendela tidak dibuka lagi selagi ditutup
  Get-CimInstance Win32_Process -Filter "Name='powershell.exe'" | Where-Object { $_.CommandLine -like '*jaga-pos.ps1*' -and $_.ProcessId -ne $PID } |
    ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
  Get-CimInstance Win32_Process -Filter "Name='chrome.exe'" | Where-Object { $_.CommandLine -like '*CetakUnitKesehatan*' } |
    ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
  Start-Sleep 2
}
function PosJalan { @(Get-CimInstance Win32_Process -Filter "Name='chrome.exe'" | Where-Object { $_.CommandLine -like '*CetakUnitKesehatan*' }).Count -gt 0 }
function JagaPos {
  $mx = New-Object Threading.Mutex($false, 'Local\CetakKlinikPos')
  if (-not $mx.WaitOne(0)) { exit 0 }   # sudah berjalan
  $c = [IO.File]::ReadAllText((Join-Path $PROFIL 'pos.json')) | ConvertFrom-Json
  Add-Type -AssemblyName System.Windows.Forms, System.Drawing
  Add-Type -Namespace CetakKlinik -Name Jendela -MemberDefinition '[DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int n); [DllImport("user32.dll")] public static extern bool MoveWindow(IntPtr h, int x, int y, int w, int t, bool r);'
  $bulat = @{}
  foreach ($w in 'SeaGreen', 'Goldenrod', 'Crimson') {
    $b = New-Object Drawing.Bitmap 16, 16; $g = [Drawing.Graphics]::FromImage($b); $g.SmoothingMode = 'AntiAlias'
    $g.FillEllipse((New-Object Drawing.SolidBrush ([Drawing.Color]::$w)), 1, 1, 14, 14); $g.Dispose()
    $bulat[$w] = [Drawing.Icon]::FromHandle($b.GetHicon())
  }
  $fBunyi = Join-Path $PROFIL 'bunyi-mati'
  $s = @{ tampil = $false; hwnd = [IntPtr]::Zero; detik = 15; tugas = 0 }
  $ikon = New-Object Windows.Forms.NotifyIcon
  $ikon.Icon = $bulat.Goldenrod; $ikon.Text = 'Pos Cetak: menyiapkan'; $ikon.Visible = $true
  $menu = New-Object Windows.Forms.ContextMenuStrip
  $mJendela = $menu.Items.Add('Tampilkan jendela Pos')
  $mBunyi = $menu.Items.Add('Bunyi saat cetakan masuk'); $mBunyi.Checked = -not (Test-Path -LiteralPath $fBunyi)
  $ikon.ContextMenuStrip = $menu
  $mJendela.add_Click({
    $s.tampil = -not $s.tampil
    if ($s.hwnd -ne [IntPtr]::Zero) {
      [CetakKlinik.Jendela]::ShowWindow($s.hwnd, $(if ($s.tampil) { 9 } else { 0 })) | Out-Null
      if ($s.tampil) { [CetakKlinik.Jendela]::MoveWindow($s.hwnd, 80, 80, 520, 720, $true) | Out-Null }   # Pos dibuka di luar layar (lihat --window-position)
    }
    $mJendela.Text = $(if ($s.tampil) { 'Sembunyikan jendela Pos' } else { 'Tampilkan jendela Pos' })
  })
  $mBunyi.add_Click({
    $mBunyi.Checked = -not $mBunyi.Checked
    if ($mBunyi.Checked) { Remove-Item -LiteralPath $fBunyi -ErrorAction SilentlyContinue } else { New-Item -ItemType File -Force -Path $fBunyi | Out-Null }
  })
  $jam = New-Object Windows.Forms.Timer; $jam.Interval = 3000
  $jam.add_Tick({
    try {
      $pr = @(Get-CimInstance Win32_Process -Filter "Name='chrome.exe'" | Where-Object { $_.CommandLine -like '*CetakUnitKesehatan*' -and $_.CommandLine -notlike '*--type=*' })
      $s.detik += 3
      if (-not $pr.Count -and $s.detik -ge 15) { $s.detik = 0; $s.hwnd = [IntPtr]::Zero; Start-Process -FilePath $c.chrome -ArgumentList $c.arg }
      # jendela Pos terlihat (baru dibuka) = sembunyikan; Process.MainWindowHandle hanya ada selagi jendela terlihat
      foreach ($x in $pr) {
        $h = (Get-Process -Id $x.ProcessId -ErrorAction SilentlyContinue).MainWindowHandle
        if ($h -and $h -ne [IntPtr]::Zero) { $s.hwnd = $h; if (-not $s.tampil) { [CetakKlinik.Jendela]::ShowWindow($h, 0) | Out-Null } }
      }
      # printer utama berpindah ke "Kirim ke ..." = cetakan Pos diunggah lagi ke Pos (putaran, 2026-12-15 Lab 1.057 PDF): kembalikan ke printer fisik
      $u = Get-CimInstance Win32_Printer -Filter 'Default=True' | Select-Object -First 1
      if ($c.printer -and $u -and $u.Name -match 'Kirim ke') { Get-CimInstance Win32_Printer | Where-Object { $_.Name -eq $c.printer } | Invoke-CimMethod -MethodName SetDefaultPrinter | Out-Null }
      # warna ikon: merah = Pos mati / printer bermasalah, kuning = ada antrean di printer, hijau = siap
      $p = Get-CimInstance Win32_Printer | Where-Object { $_.Name -eq $c.printer } | Select-Object -First 1
      $n = @(Get-CimInstance Win32_PrintJob | Where-Object { $_.Name -like ($c.printer + ', *') }).Count
      if ($n -gt $s.tugas -and $mBunyi.Checked) { [Media.SystemSounds]::Asterisk.Play() }
      $s.tugas = $n
      if (-not $pr.Count) { $ikon.Icon = $bulat.Crimson; $t = 'Pos mati, menyalakan lagi' }
      elseif (-not $p) { $ikon.Icon = $bulat.Crimson; $t = 'printer tidak ditemukan' }
      elseif ($p.WorkOffline -or $p.PrinterStatus -eq 7 -or @(4, 6, 7, 8, 9) -contains [int]$p.DetectedErrorState) { $ikon.Icon = $bulat.Crimson; $t = 'printer mati/kertas habis' }
      elseif ($n) { $ikon.Icon = $bulat.Goldenrod; $t = [string]$n + ' cetakan antre' }
      else { $ikon.Icon = $bulat.SeaGreen; $t = 'siap' }
      $t = 'Pos Cetak: ' + $t + ' (' + $c.printer + ')'
      $ikon.Text = $t.Substring(0, [Math]::Min(63, $t.Length))   # batas Windows 63 huruf
    } catch { }
  })
  $jam.Start()
  [Windows.Forms.Application]::Run()
}
function AdaAkunLama { @(Get-CimInstance Win32_UserAccount -Filter 'LocalAccount=True' | Where-Object { $_.Name -eq 'cetakklinik' }).Count -gt 0 }

function Pos {
  Tulis ('=== Pos Cetak "' + $Lokasi + '" ===') Cyan
  $chrome = Chrome
  if (-not $chrome) { Gagal 'Google Chrome tidak ditemukan. Pasang Google Chrome dulu, lalu jalankan lagi.' }
  # Pos Cetak mencetak ke printer utama Windows (Chrome --use-system-default-printer): kunci printer fisik sebagai utama
  $maya = 'PDF|XPS|OneNote|Fax|Send To|AnyDesk|Print to|Kirim ke'
  $semua = @(Get-CimInstance Win32_Printer | Where-Object { -not $_.Network -and $_.Name -notmatch $maya -and $_.DriverName -notmatch $maya })
  $p = $semua | Where-Object { $_.Default } | Select-Object -First 1
  if (-not $p) { $p = $semua | Select-Object -First 1 }
  if ($p) {
    $p | Invoke-CimMethod -MethodName SetDefaultPrinter | Out-Null
    Set-ItemProperty -Path 'HKCU:\Software\Microsoft\Windows NT\CurrentVersion\Windows' -Name LegacyDefaultPrinterMode -Value 1 -Type DWord   # Windows tidak lagi memindah printer utama sendiri
    Tulis ('Printer utama: ' + $p.Name) Green
  } else { Tulis 'Peringatan: belum ada printer terpasang. Pasang driver printernya, lalu jalankan berkas ini lagi.' Yellow }

  TutupPos
  $url = $SERVER + '/pos#nama=' + [Uri]::EscapeDataString($Lokasi)
  if ($Token) { $url += '&t=' + $Token }
  if ($p) { $url += '&p=' + [Uri]::EscapeDataString($p.Name) }
  $arg = '--user-data-dir="' + $PROFIL + '" --no-first-run --no-default-browser-check --disable-background-timer-throttling --disable-renderer-backgrounding --disable-backgrounding-occluded-windows --kiosk-printing --use-system-default-printer --window-position=-32000,-32000 --app="' + $url + '"'
  # penjaga Pos: menyalakan Pos (jendela tersembunyi) saat Windows menyala, dan lagi bila tertutup
  New-Item -ItemType Directory -Force -Path $PROFIL | Out-Null
  $u8 = New-Object Text.UTF8Encoding $false
  [IO.File]::WriteAllText((Join-Path $PROFIL 'pos.json'), (@{ chrome = $chrome; arg = $arg; printer = $(if ($p) { $p.Name } else { '' }) } | ConvertTo-Json), $u8)
  [IO.File]::WriteAllText((Join-Path $PROFIL 'jaga-pos.ps1'), "`$DIANGKAT = 3; `$Peran = 'jagapos'; `$Lokasi = ''; `$Token = ''`r`n" + $SKRIP, (New-Object Text.UTF8Encoding $true))
  $ps = Join-Path $env:WINDIR 'System32\WindowsPowerShell\v1.0\powershell.exe'
  $jaga = '-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File "' + (Join-Path $PROFIL 'jaga-pos.ps1') + '"'
  foreach ($tempat in 'Desktop', 'Startup') {
    $d = [Environment]::GetFolderPath($tempat)
    Remove-Item -LiteralPath (Join-Path $d ($PINTAS_LAMA + '.lnk')) -ErrorAction SilentlyContinue
    Pintasan (Join-Path $d ($PINTAS + '.lnk')) $ps $jaga 'Pos Cetak Unit Kesehatan IPB'
    Tersembunyi (Join-Path $d ($PINTAS + '.lnk')) | Out-Null
  }
  Start-Process powershell -WindowStyle Hidden -ArgumentList $jaga
  try { powercfg /change standby-timeout-ac 0 | Out-Null } catch { }   # Pos tidak tidur selama dicolok listrik (bila Windows mengizinkan)
  if (AdaAkunLama) { if ($adalahAdmin) { Bersih } else { Naikkan 'bersih' | Out-Null } }
  Tulis ''
  Tulis ('SELESAI. Komputer ini Pos Cetak "' + $Lokasi + '". Pos Cetak berjalan di latar: lihat ikon bulat hijau di dekat jam.') Green
}
function Hapus {
  TutupPos
  foreach ($tempat in 'Desktop', 'Startup') {
    $d = [Environment]::GetFolderPath($tempat)
    foreach ($n in $PINTAS, $PINTAS_LAMA) { Remove-Item -LiteralPath (Join-Path $d ($n + '.lnk')) -ErrorAction SilentlyContinue }
  }
  foreach ($n in 'jaga-pos.ps1', 'pos.json') { Remove-Item -LiteralPath (Join-Path $PROFIL $n) -ErrorAction SilentlyContinue }
  Tulis 'Pos Cetak dilepas dari komputer ini.' Green
}
function Bersih {
  if (AdaAkunLama) { net user cetakklinik /delete | Out-Null }
  Remove-ItemProperty -Path 'HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Winlogon\SpecialAccounts\UserList' -Name 'cetakklinik' -ErrorAction SilentlyContinue
}

function CtrlP {
  Tulis '=== Memasang printer klinik di Ctrl+P ===' Cyan
  Layanan 'Spooler'
  if (-not (Get-PrinterDriver -Name $DRIVER -ErrorAction SilentlyContinue)) {
    try { Enable-WindowsOptionalFeature -Online -FeatureName 'Printing-PrintToPDFServices-Features' -All -NoRestart | Out-Null } catch { }
    if (-not (Get-PrinterDriver -Name $DRIVER -ErrorAction SilentlyContinue)) { Gagal 'Komponen "Microsoft Print to PDF" tidak ada di Windows ini. Nyalakan di Fitur Windows, lalu ulangi.' }
  }
  try { $d = Invoke-RestMethod -Uri ($SERVER + '/api/printer?grup=' + $GRUP) -UseBasicParsing } catch { Gagal ('Server tidak bisa dihubungi: ' + $_.Exception.Message) }
  $daftar = @(@($d.data) | ForEach-Object { [string]$_.nama } | Where-Object { $_ })
  if (-not $daftar.Count) { Gagal 'Belum ada lokasi printer. Pengelola menambahkannya di ekstensi: Pengaturan > Printer.' }

  $antre = Join-Path $AKAR 'antre'
  foreach ($sub in 'antre', 'kirim', 'gagal') { New-Item -ItemType Directory -Force -Path (Join-Path $AKAR $sub) | Out-Null }
  icacls $AKAR /grant '*S-1-5-32-545:(OI)(CI)M' /T /Q | Out-Null   # Users: penjaga (akun biasa) memindah berkas yang ditulis Windows
  $peta = [ordered]@{}
  $nama = @()
  foreach ($lok in $daftar) {
    $slug = ($lok -replace '[^A-Za-z0-9]+', '-').Trim('-')
    if (-not $slug) { $slug = 'lokasi' }
    while ($peta.Contains($slug)) { $slug += '-2' }
    $peta[$slug] = $lok
    $port = Join-Path $antre ($slug + '.pdf')   # port berupa berkas: Windows menulis PDF ke sini tanpa jendela Simpan
    if (-not (Get-PrinterPort -Name $port -ErrorAction SilentlyContinue)) { Add-PrinterPort -Name $port }
    $n = 'Kirim ke ' + (($lok -replace '[,!\\]', ' ') -replace '\s+', ' ').Trim()
    $ada = Get-Printer -Name $n -ErrorAction SilentlyContinue
    if ($ada -and $ada.PortName -ne $port) { Remove-Printer -Name $n; $ada = $null }
    if (-not $ada) { Add-Printer -Name $n -DriverName $DRIVER -PortName $port }
    $nama += $n
  }
  # lokasi yang sudah dihapus pengelola
  Get-Printer | Where-Object { $_.Name -like 'Kirim ke *' -and $_.PortName -like ($antre + '\*') -and
    $peta.Keys -notcontains [IO.Path]::GetFileNameWithoutExtension($_.PortName) } | ForEach-Object { Remove-Printer -Name $_.Name }
  [IO.File]::WriteAllText((Join-Path $AKAR 'peta.json'), ($peta | ConvertTo-Json), (New-Object Text.UTF8Encoding $false))

  # penjaga kiriman: salinan skrip ini + pintasan Startup untuk semua pengguna komputer
  if ($SKRIP) { $badan = $SKRIP } else { $t = [IO.File]::ReadAllText($PSCommandPath); $badan = $t.Substring($t.IndexOf("`n") + 1) }
  [IO.File]::WriteAllText((Join-Path $AKAR 'kirim.ps1'), "`$DIANGKAT = 3; `$Peran = 'kirim'; `$Lokasi = ''; `$Token = ''`r`n" + $badan, (New-Object Text.UTF8Encoding $true))
  $ps = Join-Path $env:WINDIR 'System32\WindowsPowerShell\v1.0\powershell.exe'
  Pintasan (Join-Path ([Environment]::GetFolderPath('CommonStartup')) 'Kirim Cetak Klinik.lnk') $ps ('-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File "' + (Join-Path $AKAR 'kirim.ps1') + '"') 'Mengirim cetakan Ctrl+P ke Pos Cetak klinik'
  Tersembunyi (Join-Path ([Environment]::GetFolderPath('CommonStartup')) 'Kirim Cetak Klinik.lnk') | Out-Null
  if (AdaAkunLama) { Bersih }
  return $nama
}
function MulaiPenjaga {
  # penjaga versi lama masih memegang kunci "satu per sesi": hentikan dulu agar skrip baru yang berjalan
  Get-CimInstance Win32_Process -Filter "Name='powershell.exe'" | Where-Object { $_.CommandLine -like '*CetakKlinik\kirim.ps1*' } |
    ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
  Start-Process powershell -WindowStyle Hidden -ArgumentList ('-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File "' + (Join-Path $AKAR 'kirim.ps1') + '"')
}

function JudulPdf($berkas) {
  # v3.26.0: nama dokumen dari /Title PDF (Microsoft Print to PDF mengisinya dengan nama dokumen), agar mudah dikenali di Pos
  $t = ''
  try {
    $b = [IO.File]::ReadAllBytes($berkas); $n = [Math]::Min($b.Length, 65536)
    $s = [Text.Encoding]::GetEncoding(28591).GetString($b, 0, $n) + [Text.Encoding]::GetEncoding(28591).GetString($b, $b.Length - $n, $n)
    if ($s -match '/Title\s*<FEFF([0-9A-Fa-f]+)>') { $h = $Matches[1]; $t = [Text.Encoding]::BigEndianUnicode.GetString([byte[]]@(for ($i = 0; $i + 1 -lt $h.Length; $i += 2) { [Convert]::ToByte($h.Substring($i, 2), 16) })) }
    elseif ($s -match '/Title\s*\((.{1,200}?)(?<!\\)\)') { $t = $Matches[1] -replace '\\(.)', '$1'; if ($t.StartsWith([string][char]0xFE + [char]0xFF)) { $t = [Text.Encoding]::BigEndianUnicode.GetString([Text.Encoding]::GetEncoding(28591).GetBytes($t.Substring(2))) } }
  } catch { }
  $t = ($t -replace '[\x00-\x1f]', ' ').Trim()
  if (-not $t) { return 'Ctrl+P - ' + $env:COMPUTERNAME }
  return ($t + ' - ' + $env:COMPUTERNAME).Substring(0, [Math]::Min(120, ($t + ' - ' + $env:COMPUTERNAME).Length))
}
function Penjaga {
  $mx = New-Object Threading.Mutex($false, 'Local\CetakKlinikKirim')
  if (-not $mx.WaitOne(0)) { exit 0 }   # sudah berjalan
  Add-Type -AssemblyName System.Windows.Forms, System.Drawing
  $ikon = New-Object Windows.Forms.NotifyIcon
  $ikon.Icon = [Drawing.SystemIcons]::Information; $ikon.Text = 'Cetak Klinik: siap mengirim'; $ikon.Visible = $true
  $kabar = { param($t, $galat) $ikon.ShowBalloonTip(6000, 'Cetak Klinik', $t, $(if ($galat) { 'Error' } else { 'Info' })) }
  # v3.26.0: klik kanan ikon -> batalkan kiriman yang belum tercetak (mis. salah pilih lokasi, Pos sedang mati)
  $menu = New-Object Windows.Forms.ContextMenuStrip
  $menu.Items.Add('Batalkan kiriman yang belum tercetak').add_Click({
    $n = 0
    foreach ($id in @($pantau.Keys)) {
      try {
        $b = @{ grup = $GRUP; id = $id } | ConvertTo-Json -Compress
        $r = Invoke-RestMethod -Method Post -Uri ($SERVER + '/api/batal') -ContentType 'application/json' -Body $b -TimeoutSec 15 -UseBasicParsing
        if ($r.data.batal) { $n++; $pantau.Remove($id) }
      } catch { }
    }
    & $kabar $(if ($n) { [string]$n + ' kiriman dibatalkan.' } else { 'Tidak ada kiriman yang bisa dibatalkan (sudah tercetak atau belum ada).' }) $false
  }) | Out-Null
  $ikon.ContextMenuStrip = $menu
  $antre = Join-Path $AKAR 'antre'; $kirim = Join-Path $AKAR 'kirim'; $gagal = Join-Path $AKAR 'gagal'
  $tunda = @{}; $jejak = @{}; $pantau = @{}
  while ($true) {
    try {
      $peta = [IO.File]::ReadAllText((Join-Path $AKAR 'peta.json')) | ConvertFrom-Json
      # 1. cetakan baru: pindah dengan nama unik begitu Windows selesai menulis (cetakan berikutnya menimpa berkas yang sama)
      foreach ($f in @(Get-ChildItem -LiteralPath $antre -Filter *.pdf)) {
        if ($f.Length -eq 0 -or ((Get-Date) - $f.LastWriteTime).TotalSeconds -lt 2) { continue }
        try { Move-Item -LiteralPath $f.FullName -Destination (Join-Path $kirim ($f.BaseName + '__' + (Get-Date -Format 'yyyyMMddHHmmssfff') + '.pdf')) } catch { }
      }
      # 2. kirim
      foreach ($f in @(Get-ChildItem -LiteralPath $kirim -Filter *.pdf | Sort-Object Name)) {
        if ($tunda[$f.Name] -and (Get-Date) -lt $tunda[$f.Name]) { continue }
        $lok = [string]$peta.($f.BaseName -replace '__\d+$', '')
        if (-not $lok) { Move-Item -LiteralPath $f.FullName -Destination $gagal -Force; continue }
        if ($f.Length -gt $MAKS) {
          Move-Item -LiteralPath $f.FullName -Destination $gagal -Force
          & $kabar ('Dokumen ' + [Math]::Round($f.Length / 1MB, 1) + ' MB terlalu besar (maks. 10 MB). Cetak per bagian.') $true; continue
        }
        # pengaman putaran: komputer ini Pos Cetak lokasi itu (cetakan Pos jatuh ke "Kirim ke"), atau >= 20 dokumen ke satu lokasi dalam 10 menit
        $posSini = ''; try { $posSini = ([IO.File]::ReadAllText((Join-Path $PROFIL 'pos.json')) | ConvertFrom-Json).arg } catch { }
        $baru = @(@($jejak[$lok]) | Where-Object { $_ -and ((Get-Date) - $_).TotalMinutes -lt 10 })
        if (($posSini -and $posSini -match ('nama=' + [regex]::Escape([Uri]::EscapeDataString($lok)) + '[&"]')) -or $baru.Count -ge 20) {
          Move-Item -LiteralPath $f.FullName -Destination $gagal -Force
          & $kabar ('Tidak dikirim ke ' + $lok + ': cetakan berulang. Printer utama komputer ini jangan "Kirim ke ' + $lok + '".') $true; continue
        }
        $jejak[$lok] = $baru + (Get-Date)
        $uri = $SERVER + '/api/kirim-pdf?grup=' + $GRUP + '&printer=' + [Uri]::EscapeDataString($lok) + '&judul=' + [Uri]::EscapeDataString((JudulPdf $f.FullName))
        try {
          $r = Invoke-RestMethod -Method Post -Uri $uri -ContentType 'application/pdf' -InFile $f.FullName -TimeoutSec 300 -UseBasicParsing
          Remove-Item -LiteralPath $f.FullName -Force; $tunda.Remove($f.Name)
          if ($r.data.id) { $pantau[[string]$r.data.id] = @{ lok = $lok; cek = (Get-Date).AddSeconds(5); habis = (Get-Date).AddMinutes(20) } }
          & $kabar ($(if ($r.data.printer_online) { 'Terkirim ke ' + $lok + '.' } else { 'Pos Cetak ' + $lok + ' sedang mati. Tercetak bila dinyalakan dalam 10 menit.' })) $false
        } catch {
          $kode = 0; try { $kode = [int]$_.Exception.Response.StatusCode } catch { }
          if ($kode -ge 400 -and $kode -lt 500) { Move-Item -LiteralPath $f.FullName -Destination $gagal -Force; & $kabar ('Tidak terkirim ke ' + $lok + ' (ditolak server ' + $kode + ').') $true }
          else { if (-not $tunda[$f.Name]) { & $kabar ('Belum terkirim ke ' + $lok + ': internet terputus. Dicoba lagi otomatis.') $true }; $tunda[$f.Name] = (Get-Date).AddSeconds(20) }
        }
      }
      # 3. v3.26.0: kabar hasil cetak di Pos (tercetak / gagal / tidak tercetak), dicek tiap 5 detik sampai 20 menit
      foreach ($id in @($pantau.Keys)) {
        $k = $pantau[$id]
        if ((Get-Date) -lt $k.cek) { continue }
        $k.cek = (Get-Date).AddSeconds(5)
        $st = ''; $pesan = ''
        try { $s = Invoke-RestMethod -Uri ($SERVER + '/api/status?grup=' + $GRUP + '&id=' + $id) -TimeoutSec 15 -UseBasicParsing; $st = [string]$s.data.status; $pesan = [string]$s.data.pesan } catch { }
        if ($st -eq 'selesai') { & $kabar ('Tercetak di ' + $k.lok + '.') $false }
        elseif ($st -eq 'gagal') { & $kabar ('Gagal dicetak di ' + $k.lok + ($(if ($pesan) { ': ' + $pesan } else { '' })) + '.') $true }
        elseif ($st -eq 'kedaluwarsa' -or $st -eq 'batal' -or (Get-Date) -gt $k.habis) { & $kabar ('Tidak tercetak di ' + $k.lok + ': Pos Cetak tidak menyala tepat waktu. Kirim ulang bila masih perlu.') $true }
        else { continue }
        $pantau.Remove($id)
      }
    } catch { }
    [Windows.Forms.Application]::DoEvents()   # menu klik kanan ikon
    Start-Sleep 1
  }
}

$adalahAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $DIANGKAT) {
  $Peran = [string]$env:CJ_PERAN
  $Lokasi = [Uri]::UnescapeDataString([string]$env:LOKASI)
  $Token = [string]$env:TOKEN
  if ($Peran -notmatch '^(pos|hapus|ctrlp)$') { Gagal 'Berkas BAT rusak (peran).' }
  if ($Token -and $Token -notmatch '^[0-9a-f]{64}$') { Gagal 'Berkas BAT rusak (token).' }
  if ($Peran -eq 'pos' -and -not $Lokasi) { Gagal 'Lokasi belum dipilih. Unduh berkas ini dari ekstensi CCare Klinik: Pengaturan > Printer > "Jadikan Pos Cetak".' }
  if ($Peran -eq 'ctrlp' -and -not $adalahAdmin) {
    $kode = Naikkan 'ctrlp'
    if ($kode -ne 0) { Gagal 'Printer Ctrl+P belum terpasang.' }
    MulaiPenjaga   # penjaga berjalan sebagai akun yang sedang dipakai, bukan administrator
    Tulis ''
    Tulis 'SELESAI. Di Word, Excel, PDF, dll.: Ctrl+P > pilih "Kirim ke <lokasi>" > Cetak.' Green
    exit 0
  }
}
switch ($Peran) {
  'pos' { Pos; exit 0 }
  'hapus' { Hapus; exit 0 }
  'bersih' { Bersih; exit 0 }
  'kirim' { Penjaga }
  'jagapos' { JagaPos }
  'ctrlp' {
    $n = CtrlP
    Tulis ('Terpasang: ' + ($n -join ', ')) Green
    if ($DIANGKAT -eq 1) { Start-Sleep 4; exit 0 }   # jendela administrator; penjaga dinyalakan jendela awal
    MulaiPenjaga
    Tulis 'SELESAI. Di Word, Excel, PDF, dll.: Ctrl+P > pilih "Kirim ke <lokasi>" > Cetak.' Green
    exit 0
  }
}
