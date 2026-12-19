# Catatan perubahan CCare Klinik

## v3.40.0 - 2026-12-19
- **Suara Gadis, sama dengan Aplikasi Klinik**: panggilan pasien dan maskot dibacakan suara alami Gadis. Suara laki-laki: Pengaturan → Maskot → Suara maskot → Ardi. Suara lain yang sudah dipilih sendiri tetap dipakai.
- **Di Edge langsung jalan.** Di Chrome jalankan PASANG-SUARA.bat sekali per komputer (tombol **Unduh pemasang** di Suara maskot; PERBARUI-KLINIK.bat memasangnya sekalian). Sebelum dipasang, atau tanpa Edge, dipakai suara Google seperti sebelumnya.

## v3.39.0 - 2026-12-19
- **Suara pasien datang dan maskot seperti manusia** (mengikuti panduan pemanggilan C-CARE): nada asli suara (tanpa nada hewan), laju 0,9, dan emosi maskot hanya menggeser nada sedikit. Semua PC pindah sekali ke **Suara panggilan**; suara hewan tetap bisa dipilih lagi di Pengaturan → Bunyi → Suara maskot.
- **Suara otomatis = yang paling alami**: Natural/Neural, lalu Google, lalu suara di komputer; suara lama yang terdengar mengeja diturunkan. Suara yang dipilih sendiri di Pengaturan tetap dipakai.
- **Kalimat pendek berirama petugas panggil**, mis. "Pasien baru. Ibu Siti Aminah, mahasiswa, di Poli Umum." Sapaan dan gelar di nama (Tn., dr., Sp.PD) tidak dibaca.

## v3.38.0 - 2026-12-19
- **Otak AI maskot langsung menyala tanpa klik Izinkan**: izin situs Gemini kini bawaan ekstensi, jadi semua PC yang sudah 3.34.0 ke atas langsung memakai kunci Gemini bersama dari server cetak setelah memperbarui. Tombol Izinkan di Pengaturan → Maskot tidak diperlukan lagi.

## v3.36.0 - 2026-12-17
- **Kunjungan Sehat: Selesai bisa diklik lagi**: halaman ini tidak punya Tindak lanjut, sehingga kartu kanan kosong dan status tidak bisa dipilih (skrip berhenti di tengah, tombol isian wajib juga kosong). Kini kartu itu jadi **Status kunjungan** (Menunggu obat / Selesai) dan kartu resep yang kosong disembunyikan.
- **Resep obat: 5 baris sejak awal**: baris kosong tidak lagi disembunyikan. Kurangi dengan ×, tambah dengan **Tambah obat**.
- **Jarak CPPT dokter lebih rapat**: jarak antarkartu, isi kartu, kotak teks, dan kartu obat dikecilkan.

## v3.35.0 - 2026-12-17
- **CPPT dokter mengikuti artefak desain**: tiap obat jadi kartu sendiri ("Obat 1", pilihan Non racikan/Racikan dan tombol × di kanan atas; Obat, Jumlah, Dosis, Waktu, Keterangan dalam kisi 12 kolom). Baris resep kosong disembunyikan; tombol **Tambah obat** dan **Tambah alkes** membuka baris berikutnya. Judul resep memuat jumlah item, tombol memori resep pindah ke judul.
- Kartu A: **Kode ICD-10 | Diagnosa** berdampingan, Diagnosa cepat di bawahnya. Diagnosa kini ikut dihitung sebagai isian wajib.
- **Cito** pindah ke judul kartu S·O. Surat istirahat dan Pemeriksaan lab berdampingan.
- Tab **Riwayat kunjungan** dan **Riwayat lab** ditambahkan di samping tab tahap; klik Pemeriksaan untuk kembali.
- Kepala halaman seperti artefak: jejak "Poli / Rekam medis / CPPT dokter" dengan tombol **Formulir** dan **Tampilan asli** di kanan atas (judul dan breadcrumb C-CARE disembunyikan). Rapikan/Timpa ulang sebaris dengan label Anamnesa.
- Non racikan/Racikan dan Waktu (a.c/p.c) jadi tombol segmen; label "Jumlah"; tombol memori resep di bawah judul; "Total harga obat Rp …"; tombol lab putih; lencana "Belum diisi" (Diagnosa), "Otomatis dari resep" (Pengobatan), "Belum disimpan" (Tindak lanjut); urutan tindak lanjut Pulang, Rujuk, Rawat, Pulang paksa/APS, Meninggal, D.O.A.
## v3.34.0 - 2026-12-17
- **Otak AI maskot menyala di semua PC dengan satu kunci**: kunci Gemini bersama disimpan sekali di server cetak Unit Kesehatan dan dipakai semua PC yang belum punya kunci sendiri. Tiap PC cukup menekan **Izinkan** sekali di Pengaturan → Maskot → Kunci API Gemini. Kunci tidak pernah ditampilkan.
- **Model bawaan pindah ke gemini-4-hydrogen**: gemini-3.8-flash sering menolak karena antrean penuh (503). Batas tunggu jawaban dinaikkan ke 20 detik.

## v3.33.0 - 2026-12-17
- **Memori maskot dibagi ke semua PC**: yang dipelajari maskot di satu PC (panggilan akrab, kesukaan, candaan, kebiasaan, suasana hati) kini tersimpan di server cetak Unit Kesehatan dan dipakai maskot di semua PC klinik. Hapus dan Kosongkan di Pengaturan → Maskot juga berlaku di semua PC. Data pasien tetap tidak pernah masuk memori. Memakai rute server yang sudah ada (worker cetak 3.24.5), tanpa pasang ulang server. PC tanpa kunci cetak tetap memakai memori di komputernya sendiri.

## v3.32.0 - 2026-12-17
- **Tab Maskot di Pengaturan**: semua setelan maskot kini di tab sendiri (Pengaturan → Maskot): kartu Maskot (hewan profesi, watak, jumlah memori, sakelar Otak AI), Suara maskot (pindah dari Bunyi), Penampilan dan baju, Otak maskot, dan Memori tumbuh.
- **Otak maskot baru**: watak per hewan, membaca perasaan di balik kata, emosi berpindah pelan, menolak urusan klinis, darurat diarahkan ke dokter jaga.
- **Maskot belajar sendiri, tanpa diajari**: tiap obrolan menambah panggilan akrab, kesukaan, candaan, kebiasaan kerja, dan suasana hati terakhir, hanya di komputer ini. Data pasien tidak disimpan ke memori; maskot tetap bisa menyebut nama pasien saat mengobrol (ke AI luar nama diganti [nama] lalu dikembalikan di komputer ini). Perintah ajari, ajaran bersama, dan tombol 👎 dari 3.30.0 dihapus.
- **Kotak obrolan lebih bersih**: tanpa tombol pilihan cepat dan tanpa label sumber jawaban; muncul catatan kecil "Belajar sendiri: …" saat maskot mencatat hal baru.

## v3.31.0 - 2026-12-17
- **Pengaturan maskot dihapus**: kartu "Penampilan dan baju" dan "AI maskot" tidak lagi tampil di Pengaturan → Bunyi; maskot dikembangkan terpisah dulu (paket maskot-ccare-0.3.0). Kartu "Suara maskot" untuk panggilan pasien tetap ada. Baju, setelan AI, dan kunci yang sudah tersimpan di tiap PC tidak dihapus dan tetap dipakai maskot.

## v3.30.0 - 2026-12-17
- **Maskot bisa diajari, berlaku di semua PC**: di kotak chat maskot, ketik `ajari: jam istirahat = Yuk ngopi 10 menit` atau `kalau aku bilang halo, jawab Hai juga!`. Sejak itu, siapa pun di PC klinik mana pun yang mengetik "jam istirahat" mendapat jawaban itu (ajaran disimpan di server cetak Unit Kesehatan, tanpa penyaring sesuai permintaan pemilik). Ajaran didahulukan sebelum AI. Jawaban hasil ajaran diberi label "Diajari teman" dan tombol 👎 untuk melupakannya di semua PC. Butuh worker cetak 3.24.5 (rute /api/ajar); tanpa itu maskot tetap menjawab seperti biasa dan perintah ajari dibalas "server sedang tidak terjangkau".

## v3.28.0 - 2026-12-16
- **Bidan (Poli KIA) sementara sama dengan Perawat**: profesi Bidan kini memakai skrip halaman, halaman Pengaturan, pintasan balon, tabel Data Pasien (dengan centang bersama), dan Notif Poli milik Perawat. Ruangan dan status yang dipantau notif Bidan kini mengikuti Pengaturan → Bunyi, tidak lagi terkunci ke KIA. Sakelar Aktif/Mati di balon tetap `bidanAktif`. Isian khusus Bidan menyusul; untuk memisahkan lagi, cari tanda "v3.28.0" di kode.

## v3.27.3 - 2026-12-16
- **Balon maskot tidak lagi menimpa tombol Simpan CPPT**: bila tempat balon di kiri maskot menutupi tombol halaman, balon pindah ke atas maskot. Balon juga tidak muncul sendiri saat kursor menuju tombol di dekat maskot.
- **Klik di dekat maskot sampai ke halaman**: area kosong di kiri maskot tidak lagi menahan klik, sehingga tombol Simpan bisa diklik di seluruh lebarnya.

## v3.27.2 - 2026-12-16
- **Lama surat sakit di Perawat mengikuti dokter**: popup cetak surat sakit kini membaca lama istirahat dan tanggal mulai yang sudah diisi dokter di C-CARE. Sebelumnya selalu memakai angka terakhir di komputer itu (bawaan 1), dan saat dicetak angka itu menimpa isian dokter. Bila dokter belum mengisi, tetap memakai angka terakhir seperti dulu.

## v3.27.1 - 2026-12-16
- **Cetak tidak menggantung lagi saat jaringan macet**: permintaan ke server cetak (Ctrl+P, cetak surat, Pengaturan Cetak) dihentikan setelah 60 detik dan memberi pesan gagal, bukan berputar tanpa akhir.
- **Label lab tidak terkunci**: pengambilan data pasien untuk label lab dihentikan setelah 30 detik, sehingga tombol cetak label bisa dipakai lagi.
- **Memori resep tidak terkunci**: bila satu obat gagal diisi dari memori resep, sisanya tetap diisi dan memori resep bisa dipakai lagi tanpa memuat ulang halaman.
- Teks Auto Fill dokter yang tampil di keterangan sorot kini aman dari tanda kutip.

## v3.27.0 - 2026-12-16
- **Halaman Data Pasien sama untuk semua profesi**: ATLM, Bidan, dan Nutrisionis kini melihat tabel Data Pasien C-CARE (Poli) yang sama dengan Perawat, Dokter, Farmasi, dan Front Office: Nama tetap di kiri, kolom Jenis Kelamin, Jenis Pasien, Umur, ICD-10, Dokter, warna baris per tahap, dan Aksi tetap di kanan. Sakelar Aktif/Mati di balon tetap berlaku.

## v3.26.0 - 2026-12-16
- **Pos Cetak tanpa jendela peramban**: Pos Cetak berjalan di latar dan jendelanya disembunyikan. Tandanya ikon bulat di dekat jam: hijau siap, kuning ada cetakan antre, merah Pos mati atau printer mati/kertas habis. Klik kanan ikon untuk menampilkan jendela Pos bila perlu.
- **Jendela Pos tidak muncul sekejap lagi**: Pos Cetak dibuka di luar layar sejak awal, jadi tidak ada jendela Chrome yang muncul lalu hilang saat Pos menyala atau dinyalakan ulang. "Tampilkan jendela Pos" (klik kanan ikon) membawanya ke layar.
- **Peringatan Pos Cetak mati**: pada jam kerja (Senin–Sabtu 07.00–16.00 WIB), maskot di C-CARE memberi tahu bila ada Pos yang mati lebih dari 10 menit, misalnya "Pos Cetak mati: Poli 3 sejak 12-12 13.53". Diulang paling cepat tiap 60 menit atau saat daftar Pos mati berubah.
- **Bunyi pendek saat cetakan masuk di Pos**, bisa dimatikan lewat klik kanan ikon. Berlaku setelah PASANG-POS-CETAK.bat dijalankan ulang di komputer Pos.
- **Barcode No. RM di label lab**: label kini memuat barcode Code 128 No. RM (angka RM di bawahnya), tanggal lahir, dan kotak L/P. Nama pasien maksimal 3 baris.
- **Balon "Cetak berapa label?" lebih lengkap**: status printer label (siap, mati/kabel USB lepas, kertas habis, macet), jumlah label hari ini dan sisa gulungan (merah bila tinggal 50 atau kurang), tombol Kalibrasi kertas (tanpa file .bat), dan tombol Gulungan baru (sisa diisi ulang 500). Status printer muncul setelah PASANG-LABEL.bat dijalankan ulang di PC Lab.
- **Cetak label beberapa pasien sekaligus**: tombol "Cetak label terpilih" di atas tabel halaman Laboratorium membuka daftar pasien lab hari ini. Centang pasien (atau Pilih semua), pilih 1–5 label per pasien, lalu cetak berurutan. Pasien yang gagal disebutkan namanya.
- **Ctrl+P memberi kabar sampai tercetak**: setelah "Terkirim", notifikasi kecil menyusul "Tercetak di Farmasi", "Gagal dicetak", atau "Tidak tercetak" bila Pos tidak menyala tepat waktu. Nama dokumen ikut terkirim sehingga mudah dikenali di Pos. Klik kanan ikon Cetak Klinik: Batalkan kiriman yang belum tercetak.
- **Kiriman yang menunggu lebih dari 10 menit dibatalkan otomatis** (dulu 15 menit), dan isi Ctrl+P disimpan di basis data server, bukan di penyimpanan rilis, sehingga Ctrl+P tidak bisa lagi menghabiskan kuota rilis ekstensi.
- **Pos tujuan mati?** Popup cetak surat menawarkan Pos lain yang menyala, khusus untuk surat itu.
- **Cetak ulang di Pos**: riwayat 20 cetakan terakhir di jendela Pos, tiap cetakan bisa dicetak ulang selama 10 menit (kertas macet). Isi dokumen di server tetap dihapus begitu tercetak.

## v3.25.0 - 2026-12-16
- **Maskot bisa diajak ngobrol**: sorot maskot lalu klik ikon obrolan, atau klik kanan maskot, atau Alt+klik. Ketik pertanyaan, jawabannya dibacakan dengan suara hewannya. Esc atau klik di luar menutup obrolan. Klik kiri tetap seperti biasa.
- **11 emosi, mulut bergerak mengikuti suara**: senang, tertawa, sedih, menangis, terkejut, marah, bingung, bangga, mengantuk, dan menyapa. Wajah, seruan, efek suara hewan, nada, dan kecepatan bicara ikut berubah.
- **6 baju maskot**: Seragam, Batik, APD, Piyama, Pesta, dan Olahraga. Pilih di kartu baru "Penampilan dan baju" (Pengaturan → Bunyi) atau minta lewat obrolan, mis. "ganti baju batik".
- **Aksi dan lemparan**: maskot bisa melompat, berputar, mengusap mata, dan melempar hati, bintang, pil, stetoskop, resep, konfeti, bantal, atau apel. Tidak tampil bila "kurangi gerak" di komputer aktif.
- **AI maskot, bawaannya tanpa internet**: kartu baru "AI maskot" (Pengaturan → Bunyi). Tanpa pengaturan apa pun maskot menjawab dari komputer sendiri, tanpa internet. AI luar (Gemini) hanya dipakai bila kunci diisi sendiri di kartu itu, dan nama pasien, NIK, nomor RM, tanggal, serta nomor telepon disaring dulu sebelum dikirim.
- **Kabar pasien baru tidak terpotong** saat maskot diklik atau sedang menjawab obrolan.

## v3.23.0 - 2026-12-15
- **Kartu baru "Suara maskot" di Pengaturan → Bunyi untuk semua profesi yang punya maskot**: pilih suara, gaya suara (Biasa, Kartun, Kartun super), volume, serta sakelar sebut pasien baru, sebut jenis pasien, sapaan hewan, efek suara hewan, dan kalimat bergantian.
- **Jenis suara, pilih salah satu**: Suara hewan (sapaan, efek, nada dan kecepatan tiap hewan dengan tombol Uji, plus Kembalikan bawaan) atau Suara panggilan biasa yang jernih (nada dan kecepatan sendiri).
- **Efek suara hewan**: bunyi pendek khas tiap hewan sebelum kalimat, dibuat di komputer tanpa internet.
- **Suara di komputer didahulukan** (mis. Microsoft Andika) sehingga nama pasien tidak keluar ke internet. Suara Google online tetap bisa dipilih. Baris Suara, Kecepatan, dan Sebut nama di kartu Notif Poli pindah ke kartu ini.

## v3.22.3 - 2026-12-15
- **Lencana CPPT tidak lagi melayang**: "Tidak ada alergi tercatat", jenis pasien (mis. Mahasiswa), dan penanda S · O / A / P kembali di tempatnya. Sebelumnya gaya lencana TTD ikut terpasang ke lencana ini sehingga muncul di atas kartu resep.
- **Satuan dosis tidak keluar kartu resep**: di tampilan dua kolom kotak Satuan (Tablet, Kapsul, …) kini selebar kolomnya, tidak melewati garis kartu.

## v3.22.2 - 2026-12-15
- **Ctrl+P tidak lagi bisa mengirim berulang tanpa henti**: Pos Cetak mengembalikan printer utamanya ke printer fisik bila berpindah ke "Kirim ke ...", komputer Pos tidak mengunggah cetakan ke lokasinya sendiri, dan pengiriman ke satu lokasi berhenti setelah 20 dokumen dalam 10 menit. Berlaku setelah PASANG-POS-CETAK.bat dan PASANG-CTRL-P.bat dijalankan ulang di PC itu.

## v3.22.1 - 2026-12-15
- **Centang Perawat yang dibatalkan tidak muncul lagi**: centang lama di komputer ini hanya dikirim ke server sekali per komputer, bukan setiap halaman dimuat. Sebelumnya centang yang dibatalkan di komputer lain bisa tertulis ulang ke server.

## v3.22.0 - 2026-12-15
- **SBAR Dokter menarik data langsung dari form CPPT**: diagnosis lengkap dengan nama ICD-10 (mis. "K30 - Functional dyspepsia"), daftar resep per obat (jumlah, dosis, a.c/p.c) menggantikan "Terlampir", dan pemeriksaan fisik (kepala/muka, thorax, abdomen, extremitas) masuk ke kotak "Pemeriksaan fisik & penunjang". Dari daftar pasien, form CPPT dibaca hanya-baca.
- **Laci SBAR lebih rapi**: Terapi, Pemeriksaan fisik & penunjang, Pemberi instruksi, dan Waktu selebar laci, sehingga nama dokter dan daftar obat tidak terpotong.
- **Aturan pakai a.c / p.c**: pilihan "Sebelum makan (a.c)" dan "Setelah makan (p.c)"; di tampilan dua kolom cukup "a.c"/"p.c" agar tidak terpotong. Ringkasan Pengobatan ikut, mis. "Hufadine 150 2×1 a.c".
- **Maskot menyingkir**: bila menutupi tombol, tautan, atau isian halaman, maskot naik sendiri ke tempat kosong.
- **Riwayat Kunjungan mudah dibaca**: resep satu obat per baris (tidak ada lagi tulisan "<br />"), tombol Salin ke resep di baris sendiri, panel riwayat setinggi 60% layar.
- **Pasien Pulang dengan resep selalu sampai ke farmasi**: bila Pulang diklik sebelum resep diisi, status dulu tertinggal Selesai. Kini status mengikuti resep (ada obat = Menunggu Obat) sampai Simpan, kecuali status dipilih sendiri.
- **Riwayat Lab menampilkan hasil langsung** (nilai + nilai normal) di bawah nama pemeriksaan, tanpa membuka Detail satu per satu.

## v3.21.0 - 2026-12-15
- **Maskot menyebut pasien baru di semua profesi** dengan kalimat lengkap: sapaan Bapak/Ibu/Adik, nama, jenis pasien (mis. mahasiswa, keluarga pegawai), dan poli tujuan. Pola kalimat bergantian supaya tidak kaku, mis. "Ada pasien baru, Ibu Siti Aminah, mahasiswa, mau ke Poli Umum."
- **Tiap hewan punya suara sendiri**: kucing "Meong!", burung hantu "Uhuu.", berang-berang "Halo, halo!", kelinci "Hop, hop!", domba "Mbeee!", penguin "Kwek, kwek!", tupai "Cit, cit!", masing-masing dengan nada dan kecepatan berbeda. Suara klik maskot juga memakai suara hewannya.
- Dokter kini mendengar maskot menyebut pasien Menunggu Dokter (nada tetap dari Siap dipanggil). Farmasi menyebut resep baru, ATLM menyebut orderan lab baru.
- **Bidan dan Nutrisionis kini punya maskot**: domba memantau KIA, kelinci memantau Poli Gizi dan Prolanis.

## v3.20.0 - 2026-12-15
- **Balon "Cetak berapa label?" ATLM menampilkan pasien**: nama, No. RM, jenis kelamin, dan tanggal lahir dengan tombol Salin (format dd/mm/yyyy). Cara cetak label tidak berubah.
- **Label lab kembali satu panel penuh** karena printer label PC Lab sudah diperbaiki: nama besar selebar label, RM dan tanggal lahir di baris bawah, L/P di kotak hitam.

## v3.19.0 - 2026-12-15
- **CPPT dokter tampil baru** sesuai desain yang disetujui: banner pasien dengan alergi merah dan 8 ubin tanda vital, tab tahap berbentuk tombol, kartu S·O, A, dan P di kiri, serta resep, surat & lab, dan kartu Tindak lanjut di kanan. Huruf Inter, jarak kelipatan 4 px, dan rapi di HP.
- **Resep obat dan alat kesehatan** tampil sebagai kartu per item, dengan Total harga obat di bawahnya.
- **Pengobatan terisi otomatis dari resep** dalam versi singkat, misalnya "Paracetamol 500 3×1", selama belum diketik sendiri.
- **Diagnosa cepat per kategori**: tombol hanya menampilkan kode, lebarnya sama, dan nama penyakit muncul saat tetikus diarahkan. Kategori disusun di Pengaturan → Tampilan.
- **ICD-10 tidak lagi terisi otomatis dari anamnesa**, dan Auto Fill tidak lagi mengisi Pengobatan "Terlampir". Keduanya bisa dinyalakan lagi di Pengaturan → Auto Fill.

## v3.18.0 - 2026-12-15
- **Kolom Aksi Dokter sama dengan Perawat**: tombol Rekap Tindakan kini juga ada di daftar pasien Dokter. Tombol centang "sudah dihitung" tetap hanya untuk Perawat.
- **Centang Perawat terlihat di semua komputer Perawat**: disimpan di server cetak Unit Kesehatan, diperbarui tiap 30 detik. Centang lama di komputer ini ikut dikirim sekali.
- **Semua ikon Aksi sama besar (24 px) dan sejajar**, termasuk tombol Ubah, Batal, dan Rekap Rekam Medis milik C-CARE.
- **Menu Cetak surat lebih ringkas**: klik Surat sakit, Surat berobat, atau Surat sehat langsung mencetak. Printer mengikuti Tujuan bawaan di Pengaturan → Printer (tautan Ubah di bawah menu).

## v3.17.0 - 2026-12-15
- **Balon ekstensi lebih ringkas**: satu kartu berisi profesi dan sakelar, pintasan utama profesi sebagai baris, lalu bilah bawah Log, Perbarui, Profesi, dan Atur.
- **Pilih profesi berupa ubin ikon** yang miring dan ikonnya ikut tetikus; keterangan muncul saat disorot.
- **Profesi baru Bidan dan Nutrisionis** (fiturnya menyusul; TTD tablet dan printer sudah bisa dipakai).
- **Profesi Dokter tersembunyi** di pemilih profesi dan di Pengaturan. Dokter dibuka dengan mengetuk logo 5 kali lalu mengisi kode; komputer yang sudah Dokter tetap Dokter.
- **Pengaturan C-CARE lebih rapi**: Bunyi dan Cepat Siap dipanggil kini punya baris sendiri, dan Impor JSON serta Salin struktur CPPT pindah ke kartu "Alat Auto Fill".

## v3.16.0 - 2026-12-15
- **Laci SBAR lebih ringkas dan rapi**: identitas pasien jadi satu kartu (tombol Ubah untuk mengedit), dan tanda vital jadi lima ubin sejajar.
- **Kotak teks setinggi isinya**, tanpa gulir kecil di dalam kotak dan tanpa ruang kosong; kotak yang sebaris selalu sama tinggi.
- **Tiap bagian S, B, A, R bisa disembunyikan** dengan tombol panah di kanan judulnya. Bagian yang disembunyikan tetap ikut terkirim.

## v3.15.0 - 2026-12-14
- **Maskot kanan bawah kini interaktif**: matanya mengikuti kursor, badannya condong saat kursor mendekat, dan mulutnya terbuka saat disorot.
- **Klik maskot** membuatnya menekuk lalu melompat kecil sambil mengucapkan satu kalimat penyemangat, lengkap dengan bunyi pendek dan suara Bahasa Indonesia. Daftar pasien atau antrean tetap terbuka seperti biasa.
- Klik maskot Perawat di halaman ruangannya sendiri tidak lagi memuat ulang halaman.
- Maskot tertidur setelah 8 detik tanpa gerak kursor bila tidak ada antrean, dan bangun saat kursor bergerak atau ada pasien baru.

## v3.14.2 - 2026-12-14
- **Isian otomatis SBAR kini diambil tepat dari Detail Rekam Medis**, tidak lagi menebak dari label halaman, sehingga data tidak tertukar.
- **Situation** memuat Data Subyektif lengkap dan Anamnesa Dokter; **Diagnosa** memuat kode ICD beserta namanya.
- **Tanda vital** diambil dari baris Sistole, Diastole, Nadi, Suhu, Respirasi, dan Saturasi O2; **Instruksi** dari Tata Laksana dokter.
- Riwayat alergi, riwayat penyakit, terapi, dan penunjang yang memang kosong di rekam medis tampil "-".
- Di halaman CPPT, Anamnesa, Tata Laksana, dan tanda vital yang sedang diketik dokter ikut terbaca walau belum disimpan.

## v3.14.1 - 2026-12-14
- **Maskot kanan bawah kini punya bayangan di lantai**, sehingga terlihat berdiri dan lebih jelas di atas tabel.

## v3.14.0 - 2026-12-14
- **Maskot kanan bawah kini tujuh hewan medis**: kucing (Perawat), burung hantu toska (Dokter Umum), berang-berang (Dokter Gigi), kelinci (Nutrisionis), domba (Bidan), penguin (Analis Lab), dan tupai (Apoteker). Gayanya datar tanpa garis tepi, seluruh badan, bermata besar.
- Maskot berukuran 48 px saat diam dan membesar ke 64 px sambil memantul saat menyampaikan pasien atau info baru.

## v3.13.0 - 2026-12-14
- **Tujuh maskot profesi menggantikan semua balon kanan bawah**: Perawat, Dokter Umum, Dokter Gigi, Nutrisionis, Bidan, Analis, dan Apoteker. Tokoh berganti sesuai ruangan: Poli Umum dan Kunjungan Sehat memakai Dokter Umum (bagi Perawat: tokoh Perawat), Ruang Tindakan memakai Perawat, Poli Gigi memakai Dokter Gigi, Gizi dan Prolanis memakai Nutrisionis, KIA memakai Bidan, Laboratorium memakai Analis, dan Farmasi memakai Apoteker.
- **Maskot "bicara" saat ada pasien atau info baru**: mulutnya bergerak, tangan mengayun, dan gelembung 2 baris menyebut nama pasien dan ruangan. Saat diam, maskot bernapas pelan dan berkedip. Pesan singkat kanan bawah (etiket lab, surat, rekap UGD, Auto Fill formulir) kini juga diucapkan maskot.
- Balon "Menunggu Obat" dan balon pasien Farmasi dihapus. Klik maskot Apoteker untuk membuka daftar atau rinciannya, seperti klik maskot Dokter yang membuka daftar Siap dipanggil.

## v3.12.1 - 2026-12-14
- **Balon "Siap" Dokter di kanan bawah dihapus**: kini hanya maskot Sapa. Klik Sapa untuk membuka daftar Siap dipanggil. Bunyi Siap dipanggil tetap berjalan seperti biasa.

## v3.12.0 - 2026-12-14
- **Maskot Sapa menggantikan kapsul notif di kanan bawah**: balon bicara berwajah dengan warna dan ikon per ruangan (Poli Umum, KIA, Ruang Tindakan, Poli Gigi, Farmasi, Laboratorium, Poli Gizi). Keadaannya: tidur (belum ada pasien), siaga (angka menunggu), pasien baru (membesar dan bergoyang sekali, gelembung oranye menyebut nama dan ruangan), dan abu-abu bila notif dijeda atau perlu login.
- Klik Sapa membuka halaman ruangan. Farmasi dan ATLM juga mendapat Sapa di halaman Pemberian Obat dan Laboratorium. Gerakan dimatikan bila Windows diatur mengurangi animasi.

## v3.11.1 - 2026-12-14
- **Tab SBAR biru kembali di tepi kanan**, untuk Perawat dan Dokter. Halaman diberi ruang kanan 40 px supaya tab tidak lagi menimpa kolom Aksi. Kapsul kanan bawah kini hanya untuk status Notif Poli.
- **SBAR benar-benar terisi otomatis dari Detail Rekam Medis**: tabel Perawat sebelumnya terlewat, sehingga TTV, Data Subyektif, riwayat, dan rencana/tindakan keperawatan tidak terbaca. Kini ikut terbaca, begitu pula kode diagnosa di bawah baris Diagnosa dan Pengobatan dokter.

## v3.11.0 - 2026-12-14
- **Profesi baru ATLM** (laboratorium): seperti Farmasi memantau Pemberian Obat, halaman C-CARE Laboratorium dicek tiap 30 detik. Data lab baru → nama pasien disebut, notifikasi Windows (klik untuk membuka Laboratorium), dan lencana ikon menghitung data lab yang Nomor Lab-nya masih kosong. Hanya membaca; tab Laboratorium perlu tetap terbuka.
- Cetak Etiket ke printer label tetap berjalan untuk semua profesi.

## v3.10.3 - 2026-12-14
- **Notif Poli dan SBAR kini satu kapsul di kanan bawah**, untuk Perawat dan Dokter. Isinya titik status, ruangan, jumlah pasien menunggu, dan tombol SBAR. Kapsul menyusut sendiri setelah 6 detik (hanya titik, angka, dan ikon), melebar lagi saat kursor mendekat, dan berdenyut saat ada pasien baru. Tab SBAR di tepi kanan dihapus karena menimpa kolom Aksi, dan halaman diberi ruang bawah supaya baris tabel terakhir tidak tertutup.
- **Dokter juga melihat jumlah Menunggu Pemeriksaan Dokter**, tanpa bunyi, karena bunyi Dokter tetap dari Siap dipanggil. Kapsul Dokter berada di atas balon Siap dipanggil.
- **SBAR lebih otomatis**: data pasien dilengkapi dari ringkasan kunjungan (hanya dibaca), Recommendation terisi dari Tata Laksana dokter atau rencana/tindakan keperawatan, dan di daftar pasien cukup klik baris pasien saat laci terbuka. Semua isian tetap bisa diedit sebelum kirim.
- Kepala laci SBAR punya tombol S, B, A, R untuk melompat ke bagiannya; tombol berwarna putih bila bagian itu sudah lengkap.

## v3.10.2 - 2026-12-14
- **Cetak Etiket menanyakan jumlah label**: balon "Cetak berapa label?" dengan tombol 1–5 (atau tekan angka 1–9 di papan ketik). Batal atau Esc tidak mencetak apa pun.

## v3.10.1 - 2026-12-14
- **Label lab dua panel dirapikan**: kiri pita KLINIK IPB DRAMAGA dan nama pasien, kanan pita tanggal periksa, No. RM, tanggal lahir, dan L/P. Jarak tengah disesuaikan dengan pita kepala cetak PC Lab yang mati (hasil self-test printer), jadi tidak ada huruf yang hilang.

## v3.10.0 - 2026-12-14
- **Cetak Etiket lab langsung keluar di printer label** (Blueprint BP-TD110, 50 × 25 mm): tombol Cetak Etiket di C-CARE Laboratorium tidak lagi membuka PDF, tetapi mengirim label ke printer tanpa lewat driver, jadi ukuran kertas tidak perlu diatur. Isi label: KLINIK IPB DRAMAGA dan tanggal periksa, nama tebal (dua baris bila panjang), tanggal lahir, No. RM, dan L/P.
- Sekali di PC yang dicolok printer label: klik 2× **cetak/PASANG-LABEL.bat** di folder ekstensi (tanpa izin administrator). Satu label uji tercetak untuk memeriksa posisi.
- Printer PC Lab punya pita ±5 mm di tengah yang tidak tercetak: selama belum diperbaiki, label memakai dua panel (nama di kiri, data di kanan) sehingga tidak ada huruf yang hilang.
- Bila printer mati, kabel lepas, atau agen belum dipasang, muncul pesan merah dan PDF label lama dari C-CARE terbuka seperti biasa.

## v3.9.0 - 2026-12-14
- **Operan SBAR tergabung di CCare Klinik (Perawat & Dokter).** Tab **SBAR** di tepi kanan halaman C-CARE membuka laci operan yang disusun per bagian: **S** Situation (identitas, keluhan, diagnosis), **B** Background (riwayat penyakit, alergi, terapi, penunjang), **A** Assessment (TD, nadi, suhu, RR, SpO2), **R** Recommendation (instruksi, pemberi instruksi, waktu). Isi otomatis dari tabel/halaman pasien dan kirim ke Google Sheet tetap sama dengan ekstensi SBAR 3.1.1; data yang dikirim tidak berubah, jadi Apps Script tidak perlu diubah.
- **Instruksi / rencana tindakan (R) wajib diisi** sebelum Kirim SBAR, selain Nama PX dan No RM.
- **Assessment menandai tanda vital di luar ambang** (mis. "Perlu perhatian: TD 150/95 tinggi · Suhu 38,2 tinggi"), memakai ambang yang sama dengan Penanda TTV Perawat (Pengaturan → C-CARE). Untuk pasien di bawah 18 tahun hanya suhu dan SpO2 yang dinilai.
- **Notif Poli untuk Perawat**: nada dan nama pasien disebut saat ada pasien baru Menunggu Pemeriksaan di ruangan yang dipilih, dengan tanda "Notif aktif" di pojok kanan bawah. Diatur di Pengaturan → Bunyi.
- Alamat Apps Script SBAR diisi sekali di Pengaturan → C-CARE → Operan SBAR (ikut akun Chrome). Ekstensi lama "C-Care Poli: Notif + SBAR" sebaiknya dimatikan supaya tidak bunyi dobel.

## v3.8.12 - 2026-12-13
- **Dokter bisa menyimpan CPPT dan resep sebelum form Informasi Rencana Asuhan ditandatangani.** Pasien menandatangani form itu di akhir, saat menerima asuhan keperawatan, jadi peringatan "Formulir informasi rencana asuhan wajib diisi terlebih dahulu" tidak lagi menahan Simpan dokter. Hanya pemeriksaan di peramban yang dilepas, dan hanya untuk profesi Dokter. Tidak ada tanda tangan yang dibuat atau dikirim: form tetap tercatat belum TTD (lencana "Belum TTD" tetap tampil), dan perawat tetap meminta tanda tangan di akhir.
- **Kotak tanda tangan form asuhan di CPPT disembunyikan** untuk Dokter (dulu terbuka sendiri bila tablet tidak terhubung). Untuk menampilkannya: klik lencana "Belum TTD" di kepala kartu CPPT, lalu **Tanda tangan di PC**.

## v3.8.11 - 2026-12-13
- **TTD tablet bawaannya kini Tunggu klik**: form tidak langsung tampil di tablet saat dibuka, supaya salah buka pasien tidak sampai ke pasien. PC yang sudah memilih Otomatis di popup Tablet TTD tetap Otomatis.
- **Kartu TTD menyebut nama pasien** (bila terbaca di halaman), dan tidak lagi menutupi bilah Simpan CPPT.
- **Bilah bawah CPPT**: Kembali dipindah ke kiri, jauh dari tombol tindak lanjut dan Simpan.
- **Tabel Data Pasien**: membatalkan tanda "sudah dihitung" minta konfirmasi, jarak tombolnya dari Cetak/GC dilebarkan; tombol General Consent kembali 24 px seperti ikon lain.
- **CPPT dan daftar pasien Dokter lebih ringan**: pemeriksaan berkala berhenti saat tab tidak dilihat, satu jam pemeriksaan bocor saat beralih Tampilan asli diperbaiki, dan daftar-tahap/balon mengikuti tabel Data Pasien alih-alih memantau sendiri.
- Tampilan: jarak popup Rujuk dan kartu TTD mengikuti kelipatan 4 px, efek kaca buram dan bayangan dekoratif ikon balon dihapus.

## v3.8.10 - 2026-12-09
- **Pilihan kirim TTD per PC: Otomatis atau Tunggu klik** di popup Tablet TTD (di atas Lepas tablet). Bawaannya Otomatis, seperti sebelumnya. Bila Tunggu klik, form tidak langsung tampil di tablet; petugas menekan **Kirim ke tablet**. Tombol ini juga muncul di CPPT di samping tautan Informasi Rencana Asuhan.

## v3.8.9 - 2026-12-09
- **Front Office: kolom ICD-10 dan Dokter tidak ditampilkan** di daftar pasien, jadi tabel lebih ramping di layar sempit. Data dokter juga tidak dibaca lagi untuk Front Office, jadi daftar lebih cepat terisi.

## v3.8.8 - 2026-12-09
- **TTD tablet lebih cepat**: form terkirim otomatis 0,3 detik setelah halaman dibuka (dulu 1,2 detik), dan status tablet diperiksa tiap 1 detik (dulu 2 detik).
- **Sesudah pasien menekan Simpan di tablet, PC tersegarkan sendiri**: halaman pengirim (termasuk CPPT dan daftar pasien) dimuat ulang, begitu pula tab lain yang membuka pasien yang sama. Kalau ada isian yang belum disimpan, halaman tidak dimuat ulang; kartu menawarkan tombol Muat ulang.

## v3.8.7 - 2026-12-09
- **Front Office: tombol General Consent di kolom Aksi** daftar pasien. Tombol ini membuka form General Consent pasien itu, lalu form langsung terkirim ke tablet bila tablet terhubung. Ukurannya 1 px lebih besar dari ikon aksi lain.

## v3.8.6 - 2026-12-09
- **Waktu tunggu resep diperbaiki (sebelumnya selalu 0 menit)**: jam resep masuk kini diambil dari jam Pemeriksaan Dokter di Riwayat Status Kunjungan, dan jam Selesai dari jam Pemberian Obat. Kolom Tanggal Pemeriksaan di daftar ternyata ikut berubah saat farmasi menyimpan.
- Pasien biasanya TTD PIO sesudah status Selesai, jadi baris ditunda dan dibaca ulang tiap menit sampai TTD ada (paling lama 30 menit) sebelum dikirim ke Sheet.

## v3.8.5 - 2026-12-09
- **Bilah bawah CPPT dokter dibuat minimalis**: tombol teks datar 32 px, tanpa ikon dan keterangan kecil; "Resep masih kosong" kini hanya warna kuning pada tombol Menunggu obat.
- **Pilihan Lainnya tampil langsung di bilah** (Rawat, Rujuk internal, dll. diambil dari daftar Tindak Lanjut C-CARE); isian lanjutannya muncul di kotak kanan.
- **Perbaikan Menunggu obat / Selesai kadang tidak menetap**: status dipasang ulang sampai tidak diubah lagi oleh C-CARE atau Auto Fill (maks 4 detik).

## v3.8.4 - 2026-12-09
- **Jam TTD pasien di PIO ikut dikirim** ke Sheet waktu tunggu resep: dibaca dari jam unggah gambar tanda tangan di server C-CARE, jadi tetap tercatat walau pasien TTD di tablet tanpa ekstensi.

## v3.8.3 - 2026-12-08
- Perbaikan audit Lighthouse: balon diberi penanda isi utama (`main`) untuk pembaca layar (aksesibilitas 98 → 100); halaman Pilih profesi tidak lagi bergeser saat dibuka sebagai tab (CLS 0,14 → 0).

## v3.8.2 - 2026-12-08
- **Panel Auto Fill di CPPT dibuat sangat mini**: lebar 320 → 240 px, huruf 12 px, pesan dipersingkat ("3 isian sudah berisi" + tombol Timpa sebaris; nama isian muncul saat kursor di atasnya). Pengingat "belum disimpan" pindah ke judul.

## v3.8.1 - 2026-12-08
- **Waktu tunggu resep langsung berjalan** di semua PC Farmasi tanpa mengisi kunci (instruksi kepala klinik). Isian Kunci dihapus dari Pengaturan.

## v3.8.0 - 2026-12-08
- **Waktu tunggu resep ke Google Sheet (Farmasi, untuk penelitian)**: saat resep di Pemberian Obat berubah jadi Selesai, ekstensi mengirim satu baris ke Sheet: jam resep masuk farmasi (Tanggal Pemeriksaan C-CARE), jam Selesai (dilihat ekstensi), poli, jenis resep, jumlah item, jenis pasien, kunjungan pertama/ulang, jenis kelamin, umur, No. RM, dan nama samaran (A** B**). Pasien tanpa resep tidak dikirim. Gagal kirim disimpan dan dicoba lagi.
- Pengaturan → Farmasi → Perangkat: URL Web App sudah terisi; isi Kunci di tiap PC farmasi. Kunci kosong = tidak dikirim.

## v3.7.6 - 2026-12-08
- **Tabel Data Pasien untuk semua profesi**: Farmasi dan Front Office kini juga memakai kolom No | Nama Pasien | Rekam Medis | Jenis Kelamin | Jenis Pasien | Umur | ICD-10 | Dokter | Jam Kunjungan | Aksi, dengan cache 2 hari. Tanda hitung morbiditas tetap hanya di Perawat.
- Sakelar Aktif/Mati di balon langsung berlaku untuk tabel ini di semua profesi.

## v3.7.5 - 2026-12-08
- **Kolom tidak kosong lagi saat muat ulang**: Jenis Kelamin, Jenis Pasien, Umur, ICD-10, dan Dokter disimpan di komputer ini selama 2 hari per kunjungan, jadi langsung tampil sesudah reload. Tetap dibaca ulang dari C-CARE bila status pasien berubah. Data lebih dari 2 hari dibuang otomatis.

## v3.7.4 - 2026-12-08
- **Kolom Umur** ditambah sesudah Jenis Pasien (Perawat dan Dokter): tampil "22 th", umur lengkap muncul saat kursor di sel. Rata kanan.

## v3.7.3 - 2026-12-08
- **MCU tidak lagi ikut gabungan poli** kecuali dipilih grupnya di Atur gabungan (sebelumnya MCU tanpa grup otomatis ikut Kunjungan Sehat ke dalam gabungan). Tanpa grup, MCU hanya tampil di halaman Kunjungan Sehat yang tidak digabung, berlabel MCU dan di bawah.
- Bila MCU dipilih segrup, barisnya tetap ditaruh di bawah poli lain.

## v3.7.2 - 2026-12-08
- **MCU dipisah dari Kunjungan Sehat** (Dokter): keduanya tetap satu halaman C-CARE (/Poli/Index/4), tetapi baris MCU kini berlabel MCU dan dikumpulkan di bawah Kunjungan Sehat karena CPPT-nya beda. Baris Sehat berlabel Sehat. Keterangan di samping tombol: "Dipisah: Sehat · MCU".
- Label poli pada daftar gabungan kini ditaruh di depan jam, jadi Jam Kunjungan tetap terlihat.

## v3.7.1 - 2026-12-08
- **Kolom Jenis Pasien** ditambah sesudah Jenis Kelamin.
- **Data Pasien lebih rapat**: tinggi baris dari ±45 px jadi ±28 px agar lebih banyak pasien terlihat sekaligus. Ikon Aksi 24 × 24 px.

## v3.7.0 - 2026-12-08
- **Data Pasien (Perawat dan Dokter), kolom baru**: No | Nama Pasien | Rekam Medis | Jenis Kelamin | ICD-10 | Dokter | Jam Kunjungan | Aksi. Nama diagnosa muncul saat kursor di sel ICD-10. No dan Nama tetap di kiri, Aksi tetap di kanan.
- Balon identitas saat kursor di baris dihapus (isinya kini di kolom). Jenis Kelamin sebelumnya tampil "-" karena salah baca halaman C-CARE; sudah dibetulkan dan dicek pada C-CARE asli (hanya baca).
- Kolom Status dan Tanggal Pemeriksaan disembunyikan; tahap terlihat dari warna baris (kini juga di Perawat) dan dari judul sel No saat kursor di atasnya.
- Semua ikon di kolom Aksi (milik C-CARE dan ekstensi, termasuk Rekap) sama besar 28 × 28 px.

## v3.6.1 - 2026-12-08
- **Kartu mengambang di C-CARE ikut tema iPhone**: balon data pasien (Perawat), menu ⋯, balon anamnesa Dokter, panel Rangkum, Atur isi cepat, kartu TTD, dan jendela CPPT kini sudut 16 px, kaca tembus pandang (blur), garis tipis, bayangan lembut. Tombol di dalamnya sudut 10 px.

## v3.6.0 - 2026-12-08
- **Tema iPhone**: latar abu iOS (#F2F2F7), garis tipis transparan, bayangan kartu lebih lembut, sakelar kapsul 40 × 24 dengan gerak halus, sudut isian 10 px, angka sama lebar (tabular). Menu samping Pengaturan tembus pandang (blur).
- **Warna disatukan** di semua berkas: hijau #2E7D32, kuning muda #FFF4E5, biru tua #1E3A6B, biru muda #E8F0FE. Teks keterangan sedikit lebih gelap (#586579) agar kontras ≥ 4,5:1 di latar baru.
- **Popup Perawat, Farmasi, Scan** kini memakai huruf Inter seperti halaman lain.
- **Data Pasien (Perawat, Dokter, Per tahap) dan tabel Farmasi**: warna lembut per tahap dengan garis kiri 4 px (Dokter biru, Perawat jingga, Obat hijau, Batal abu). Saat kursor di baris atau di Nama, **1 baris penuh** (termasuk kolom lekat kiri-kanan) berubah biru lembut #DCE8FA.
- **Balon didesain ulang** (gaya Pusat Kontrol iPhone): kartu profesi dengan ikon besar, status Aktif/Mati + versi, sakelar kapsul; pintasan jadi ubin 3 kolom sama besar dengan ikon bulat; Pengaturan jadi baris sendiri di bawah.

## v3.5.0 - 2026-12-07
- **Pengaturan rapi**: baris yang punya beberapa tombol (Log anamnesa, ICD-10 favorit, Memori resep, Suara sendiri, Diagnosa SDKI favorit, suara Farmasi) kini satu baris sejajar dengan sakelarnya, tidak bertumpuk.
- **Pengaturan bisa dibuka dari menu Chrome** (klik kanan ikon > Opsi). Halaman pilih profesi yang dibuka di tab tampil di tengah, tidak sempit.
- **CPPT Dokter di layar 1280–1366 px**: tombol bilah atas tidak lagi disembunyikan, hanya dikecilkan; kotak pilihan (Select2) tidak melewati kolomnya.
- **Scan Dokter**: tombol pilihan menyesuaikan lebar jendela, label tidak terpotong.
- **Keamanan**: nama ICD-10 favorit ditampilkan sebagai teks biasa (tidak bisa menyisipkan kode).
- Kolom Dokter di Data Pasien: paling banyak 3 bacaan sekaligus agar C-CARE tidak terbebani; lebar kolom kiri ikut menyesuaikan saat jendela diubah.

## v3.4.1 - 2026-12-07
- **Dokter, Data Pasien**: kolom **Dokter** di depan Nama Pasien, berisi nama dokter pemeriksa dari Rekap Rekam Medis C-CARE (kosong bila belum diperiksa; dibaca ulang saat status pasien berubah). Kolom No, Dokter, dan Nama tetap di kiri saat tabel digulir.

## v3.4.0 - 2026-12-07
- **Dokter, Data Pasien**: tabel kini sama dengan tampilan Perawat (No dan Nama tetap di kiri, Aksi tetap di kanan, tanggal singkat, tombol Cetak surat). Tampilan "Per tahap" bawaannya Mati, bisa dinyalakan lagi.
- **Dokter, stabilo per tahap**: baris diberi warna lembut yang tetap: Menunggu Dokter biru, Menunggu Perawat jingga, Menunggu Obat hijau, Batal abu-abu, Selesai putih.
- **Dokter, segar otomatis**: saat ada pasien baru, daftar langsung diperbarui tanpa muat ulang dan tanpa kedip (baris sudah rapi sebelum tampil).
- **Rekap IGD, tanda hijau**: dibaca dari Sheet, jadi tetap ada sesudah pindah poli dan sama di semua PC (diperiksa tiap 30 detik). Butuh Web App 2.7.
- **Rekap IGD, Diagnosa**: berisi kode ICD-10 dan namanya, semua diagnosa pasien (dipisah titik koma), diambil dari halaman periksa C-CARE.

## v3.3.1 - 2026-12-06
- Rekap Tindakan: Tindakan, Insiden, Status Pasien, RS Rujukan, Saran, dan Petugas IGD kini **dropdown pilih sungguhan** (klik → daftar terbuka + kotak cari), bukan isian bebas. Pilihan yang belum ada tetap bisa ditambah lewat baris "Tambah …" di daftar.
- **Tindakan bisa lebih dari satu**: tiap pilihan tampil sebagai label dengan tombol ×; dikirim ke Sheet dipisah koma. Butuh Web App 2.6.
- Berkas lama dibuang: dokter/ttd-tablet.js, farmasi/BACA-SAYA.txt.

## v3.3.0 - 2026-12-06
- Rekap Tindakan: Tindakan, Insiden, Status Pasien, RS Rujukan, dan Petugas IGD kini **dropdown yang bisa dicari** (ketik untuk menyaring). Pilihan yang belum ada boleh diketik; Web App menambahkannya ke tab PILIHAN. Insiden pindah dari data otomatis ke isian petugas. Daftar Tindakan baru (31 pilihan) dari tab PILIHAN. Butuh Web App 2.5.
- **Profesi Prolanis dilepas** dari CCare Klinik (bot PCare/C-CARE Program Prolanis, masuk otomatis website Prolanis, izin cookies). PC yang memilih Prolanis diminta memilih profesi lagi. Poli Prolanis di C-CARE tetap dikenali profesi lain.

## v3.2.9 - 2026-12-06
- Rekap Tindakan: bila Status Pasien Dirujuk / Menolak Dirujuk, muncul pilihan **RS Rujukan** (wajib), dari tab PILIHAN kolom RS Tujuan Rujukan (kini 33 rumah sakit). Butuh Web App 2.3.

## v3.2.8 - 2026-12-06
- **Rekap Tindakan** (ikon di kolom Aksi, kini di semua poli termasuk Ruang Tindakan): membuka formulir. Data otomatis dari C-CARE: Nama, No. RM, Status, Insiden, Diagnosa, DPJP, Perawat/Bidan, Unit Asal, FKTP, Waktu Input. Isian petugas: Tindakan, Status Pasien, Saran Pasien (pilih atau ketik), Petugas IGD (diingat untuk pasien berikutnya). Pilihan dropdown diambil dari tab PILIHAN di Sheet (butuh Web App 2.2).
- **Cetak Surat**: pilih Jenis surat (Surat Sakit, Surat Berobat, Surat Sehat) dan Printer (pilihan terakhir diingat), lalu Cetak. Surat kematian dilepas dari menu ini.

## v3.2.7 - 2026-12-06
- Rekap UGD: URL Web App bawaan diganti ke Web App baru "Rekap UGD dari CCare" (proyek terpisah). URL lama yang tersimpan di PC otomatis diganti ke yang baru. Petugas cukup mengisi kunci rekap di Pengaturan > C-CARE.

## v3.2.6 - 2026-12-06
- Profesi Prolanis: panel di PCare kini **Agen Prolanis** (status + Aktivitas saja). Tombol Bridging PCare lama (Jalankan semua, Nonstop, Simpan otomatis, manual) disembunyikan; bot hanya mengerjakan tugas dari website.

## v3.2.5 - 2026-12-06
- **Website Program Prolanis masuk otomatis** bila C-CARE sudah login di peramban yang sama (semua profesi). Sesi C-CARE hanya diberikan ke halaman website Program Prolanis, dipakai sekali untuk mengenali akun, tidak disimpan. Bila gagal, form Masuk biasa tetap ada.
- Izin baru: cookies (membaca sesi C-CARE untuk masuk otomatis di atas).
- Balon: **Ganti profesi** langsung dari balon, plus pintasan tambahan (C-CARE, Tablet TTD, Log) sehingga tiap profesi punya 6 pintasan.

## v3.2.4 - 2026-12-06
- Rekap UGD: **URL Web App klinik terisi otomatis** di semua PC Perawat. Petugas cukup mengisi kunci rekap sekali di Pengaturan > C-CARE.

## v3.2.3 - 2026-12-06
- **Rekap UGD diperbaiki letaknya.** Bilah "Kirim ke Sheet" kini hanya di halaman **Ruang Tindakan**, selebar tabel, di atas daftar pasien (tidak lagi terjepit di samping filter).
- **Poli lain (Umum, Gigi, Kunjungan Sehat, Prolanis, Gizi):** ikon baru **Rekap ke Tindakan** di kolom Aksi tiap pasien. Klik = pasien itu masuk Sheet Rekap UGD (Cara Masuk: Dari Poli). Ikon jadi hijau bila berhasil, merah bila gagal.
- Kolom Aksi: semua ikon (milik C-CARE dan ekstensi) sama besar 36×32 px dengan jarak sama.

## v3.2.2 - 2026-12-06
- **Balon kini punya pintasan** sesuai profesi, di bawah sakelar. Perawat: Rekap UGD, Daftar Poli, PCare, Perbarui. Dokter: Daftar Poli, PCare, Tablet TTD, Perbarui. Farmasi: Pemberian Obat, Tablet TTD, Log, Perbarui. Front Office: Pos Cetak, C-CARE, Tablet TTD, Perbarui. Prolanis: Web Prolanis, PCare, Log, Perbarui.
- Pintasan **Rekap UGD** membuka daftar Ruang Tindakan di C-CARE dan langsung menuju bilah Rekap UGD.
- Pengaturan: isian dua kolom (URL Web App dan kunci rekap, login C-CARE/PCare) kini sejajar rapi di layar lebar.

## v3.2.1 - 2026-12-06
- Tombol **Perbarui sekarang** (ambil versi terbaru dari server klinik) kini ada di tab Pembaruan untuk semua profesi: Perawat, Farmasi, dan Prolanis, sama seperti Dokter dan Front Office.

## v3.2.0 - 2026-12-06
- **Profesi baru: Prolanis** (untuk PC admin Program Prolanis). Agen Prolanis Web 6.4.0 kini ada di dalam CCare Klinik, jadi PC admin cukup satu ekstensi. Bot mengambil tugas dari website Program Prolanis lalu mengisi PCare (daftar, pelayanan, generalis, lab, cetak SPP/FKPP) dan C-CARE (diisi bot, Simpan oleh petugas).
- Pengaturan > Perangkat: alamat website, token agen (disimpan di komputer ini saja), status agen, tombol **Sudah saya Simpan** / **Ada masalah, hentikan**. Pengaturan > Log: salin log bot.
- Sakelar di balon untuk Prolanis = jeda/lanjutkan agen. Hanya satu profesi per komputer: PC admin Prolanis tidak sekaligus Dokter/Perawat/Farmasi/FO.
- Dari agen lama tidak ikut: aplikasi BridgingPCare.exe, klasifikasi obat RxNav, dan pembaruan sendiri (pembaruan ikut CCare Klinik). Host baru: program-prolanis.muhammad-arijal-fba.workers.dev.
- Halaman pilih profesi: kartu Prolanis selebar baris (jumlah profesi ganjil).

## v3.1.2 - 2026-12-06
- **Perawat: Rekap UGD ke Google Sheet.** Bilah baru di halaman Poli C-CARE: pilih tanggal Dari–Sampai, tekan **Kirim ke Sheet**. Ekstensi membaca pasien selesai di Ruang Tindakan dan pasien poli lain yang ditindak (jahit, rawat luka, nebul, infus, injeksi, dll.), lalu menambahkannya ke tab REKAP PASIEN UGD. Baris yang sudah ada tidak ditimpa. Hanya membaca C-CARE.
- Pengaturan > C-CARE: kartu **Rekap UGD ke Google Sheet** (URL Web App + kunci). Kunci tidak ikut sinkron akun, ekspor, atau log. URL kosong = uji coba (hanya menghitung).

## v3.1.1 - 2026-12-06
- Pos Cetak (Front Office) kini memakai kode pembaruan yang sama dengan Dokter: tombol **Perbarui sekarang** di tab Pembaruan. Kartu UPDATE di atas halaman dan berkas `cetak/update.js` (salinan ganda yang ditandai Windows Defender sebagai positif palsu) dihapus.

## v3.1.0 - 2026-12-06 (tema IPB)
- **Balon ekstensi baru, sama untuk semua profesi:** profesi aktif | sakelar Aktif/Mati | tombol Pengaturan. Hanya satu profesi aktif per komputer (seperti sebelumnya).
- Sakelar memakai setelan yang sudah ada: Perawat (CCare Perawat aktif), Farmasi (Aktif/Mati), Dokter (Alvisya Dokter aktif). **Front Office kini punya sakelar sendiri**; Mati = tidak ada fitur di halaman C-CARE (muat ulang tab C-CARE).
- Fitur yang dulu ada di balon kini dari Pengaturan: Tablet TTD dan Scan jasa harian (tab Profesi → Buka TTD), pembaruan ZIP (tab Pembaruan), log (tab Log).
- **Tema IPB:** warna toska diganti biru IPB lembut (#2F5597) di semua halaman ekstensi dan tampilan di C-CARE/PCare; ikon ekstensi ikut biru. Hanya mode terang.
- Pengaturan: menu tab pindah ke **sidebar ikon di kiri** (layar 768 px ke atas); kartu bersudut 16 px, tombol berbentuk pil; huruf Inter (OFL) ditanam di ekstensi.

## v3.0.4 - 2026-12-05
- **Cetak surat jadi menu cepat kecil** (desain C, sama dengan menu Cetak di daftar Dokter), menggantikan kotak besar. Klik jenis surat = langsung tercetak ke tujuan terakhir.
- Surat sakit: lama istirahat − / + langsung di menu, keterangan "mulai hari ini · s.d. …"; tanggal mulai bisa diganti dengan satu klik. Surat kematian: isian waktu & tempat terbuka di dalam menu.
- Baris bawah "Cetak ke": pilih Printer komputer ini atau Pos Cetak, dengan status siap/mati.
- **Tidak lagi hilang saat kursor menjauh.** Menu tertutup hanya oleh Esc, klik di luar menu, klik ikon cetak lagi, atau setelah mencetak. Balon identitas pasien tidak muncul selama menu terbuka.

## v3.0.3 - 2026-12-05
- **Tab Printer: letak segaris antarbaris.** Semua pilihan dan tombol di kartu Komputer ini memakai satu kolom kanan yang sama lebar; keterangan di kolom tengah.
- Tabel lokasi: tiap tombol (Jadikan/Pindahkan Pos, Uji cetak, Hapus) lebarnya tetap sehingga lurus dari baris ke baris; judul Aksi rata kanan; **Hapus kini merah bergaris**, tidak lagi sewarna tombol utama.

## v3.0.2 - 2026-12-05
- **Pengaturan printer muncul lagi, di tab sendiri: Printer.** Sama untuk semua profesi. Sebabnya: satu aturan tampilan menyembunyikan seluruh halaman printer yang tertanam di tab Perangkat (Dokter, Perawat, Farmasi).
- Isi tab Printer satu halaman tanpa sub-tab: **Komputer ini** (peran, tujuan bawaan popup C-CARE, Ctrl+P) → **Pos Cetak tiap lokasi** → **Pengelola** (tambah/hapus lokasi, kunci pengelola, kirim berkas PDF) dilipat karena jarang dipakai.
- Tabel lokasi digulir di kotaknya sendiri di layar sempit; tombol dan isian 44 px di layar di bawah 1024 px.

## v3.0.1 - 2026-12-05
- **Tidak ada lagi jendela hitam saat Windows menyala.** Pos Cetak dan pengirim Ctrl+P kini dijalankan tanpa jendela (lewat wscript). PERBARUI-KLINIK.bat sekaligus merapikan pintasan yang sudah terpasang; untuk Ctrl+P Windows meminta izin administrator sekali.

## v3.0.0 - 2026-12-05 (satu ekstensi untuk semua)
- **Alvisya Dokter, TTD Dokter Umum, dan TTD Front Office tergabung di CCare Klinik.** Setelah pembaruan, ketiga ekstensi lama itu dimatikan otomatis (tidak dihapus) supaya tidak berjalan dobel.
- **Dokter mendapat yang dulu hanya ada di Alvisya Dokter:** daftar pasien ringkas + tampilan Per tahap + balon Siap dipanggil di pojok, balon anamnesa saat kursor di nama pasien, cek ICD-10 di CPPT, dan **Scan jasa harian** (balon: popup → "Scan jasa harian"; pengaturan: tab C-CARE → Scan jasa, termasuk QR untuk HP).
- Untuk profesi Dokter, daftar pasien memakai versi Alvisya Dokter (menggantikan tabel versi Perawat). Profesi lain tidak berubah.
- Tanda tangan pasien untuk semua profesi lewat satu aplikasi tablet/HP: **CCare Klinik TTD** (Informasi Rencana Asuhan dan General Consent).
- Pengaturan & data ekstensi lama tidak ikut pindah (Chrome memisahkan penyimpanan tiap ekstensi): Scan jasa perlu diisi ulang Nama, Alamat Web App, dan Kunci.

## v2.10.0 - 2026-12-05 (tablet TTD 3.0)
- **Form yang sudah ditandatangani tidak muncul lagi di tablet** setiap CPPT dibuka: ekstensi membaca form asuhan sekali (hanya membaca) sebelum mengirim.
- **Token tablet dikirim lewat header**, tidak lagi di alamat relay. Relay Apps Script lama tetap memakai cara lama.
- **Pesan gagal dari tablet lebih jelas**: belum login, sudah ditandatangani, belum tersimpan setelah 3 kali, Wi-Fi tablet, aplikasi tablet terhenti.
- Berpasangan dengan CCare Klinik TTD 3.0.0 (aplikasi tablet baru milik Unit Kesehatan) dan relay v2 di server cetak.

## v2.9.0 - 2026-12-04
- **Garis tombol dan isian kini terlihat.** Semua kendali memakai token baru `--garis-kendali` #7C9197 (3,3:1 terhadap putih) menggantikan #D5E0E0 (1,35:1) yang di bawah syarat WCAG 1.4.11 - tombol putih kita hanya dikenali dari garisnya. Kartu, pemisah, dan garis tabel tetap hairline terang seperti sebelumnya, jadi kesan tenangnya tidak berubah.
- Berlaku di: popup, halaman Pengaturan semua profesi, halaman printer/Pos Cetak, dan tombol di toast tablet. Mode gelap memakai #6E868F.
- Setelah perubahan ini, pemindaian otomatis di popup, Pengaturan Dokter, Pengaturan Perawat, toast, panel TTD, dan kartu Auto Fill tidak menyisakan satu pun pelanggaran kontras, label, atau nama kendali.

## v2.8.2 - 2026-12-04 (aksesibilitas)
- **Fokus keyboard terlihat di halaman printer/Pos Cetak.** Halaman itu sama sekali tidak punya penanda fokus (WCAG 2.4.7); sekarang ada, dan karena halaman ini tertanam di tab Perangkat semua profesi, perbaikannya berlaku untuk semua.
- **Sakelar bisa ditekan dengan tetikus.** Area ketuk label sakelar hanya 20px (WCAG 2.5.8 minta 24px); 44px sebelumnya hanya berlaku di layar sentuh. Sekarang 24px di mana saja, tetap 44px di layar sentuh.
- **Rel sakelar padam** #9DB0B8 -> #7C9197 agar kontrasnya 3,3:1 terhadap latar putih (WCAG 1.4.11; sebelumnya 2,25:1 - sakelar mati nyaris tidak terlihat).
- Tautan dalam teks ("buka Auto Fill") diberi tinggi minimal 24px.

## v2.8.1 - 2026-12-04
- **Pengaturan printer kembali untuk semua profesi.** Kartunya hanya ada di halaman bersama, jadi Dokter dan Farmasi tidak kebagian setelah pengaturan digabung. Sekarang keduanya menumpang halaman yang sama lewat bingkai di tab **Perangkat**, persis seperti Perawat.
- **Pemantau "Siap dipanggil" tidak lagi dibatasi jam 06-22.** Klinik IPB ada jaga malam; di luar jam itu pemantau diam total tanpa memberi tahu, sehingga terlihat seperti rusak. Pemborosan tetap dicegah syarat lain: harus ada tab C-CARE terbuka.
- **Tablet yang baru tersambung tidak perlu memuat ulang CPPT.** Dulu pengiriman otomatis hanya dicoba sekali, 1,2 detik setelah halaman dibuka; kalau tablet belum siap, tidak ada yang terjadi sampai CPPT dimuat ulang. Sekarang dicoba lagi tiap 5 detik selama 2 menit, berhenti begitu terkirim atau begitu Anda mulai mengetik.

## v2.8.0 - 2026-12-04
- **Empat tampilan dirapikan dengan satu pola** (arah A: satu baris berikon). Toast tablet, panel TTD di CPPT, popup ekstensi, dan kartu Auto Fill kini memakai bentuk yang sama: ikon 18px di kiri, judul tebal + satu kalimat keterangan di kolom tengah, aksi selalu di kanan, tinggi baris 44px.
- **Popup: empat kotak jadi satu.** Status relay, status tablet, kode QR, dan tombol Lepas/Token baru/Salin tautan sekarang satu kartu yang dipisah garis 1px, bukan empat kotak berbingkai. Logo dan tombol roda gigi 44px -> 32px, kotak info teal jadi baris teks biasa. Tinggi popup berkurang sekitar sepertiga.
- **Toast tablet**: judul dipendekkan jadi "Menunggu tablet", nama formulir pindah ke baris keterangan; ubin ikon 34px diganti ikon 18px tanpa kotak.
- **Panel TTD**: baris keterangan dibatasi selebar kotak tanda tangan, jadi tombol "Form lengkap" tidak lagi terlempar ke ujung kanan layar lebar; tombolnya jadi tautan teks.
- **Kartu Auto Fill**: lebar 300 -> 320px, keterangan 12 -> 13px, baris "Belum disimpan" dipisah garis sebagai kaki kartu, semua tombol minimal 32px.

## v2.7.0 - 2026-12-04
- **Bunyi "Siap dipanggil" hidup untuk Dokter.** Pemantau antrean dari Alvisya Dokter dipindahkan ke sini (`dokter/latar.js` + `dokter/aktivitas.js`): begitu perawat menyimpan pengkajian dan pasien pindah ke "Menunggu Pemeriksaan Dokter", ekstensi berbunyi, memunculkan pemberitahuan Windows, dan menulis jumlahnya di ikon. Sebelumnya tab **Bunyi** hanya tampilan — tombol ▶ pun tidak bersuara karena tidak ada yang menjawabnya.
- Bunyi memakai berkas WAV dan dokumen offscreen milik modul Farmasi; tidak ada berkas yang digandakan.
- Pemantau hanya jalan bila profesi yang dipilih **Dokter**, jadi lencana ikon tidak berebut dengan Farmasi.
- **Periksa di C-CARE** (Pengaturan → Perangkat) kini mengisi semua barisnya: Jalur baca, Halaman CPPT, dan Simpan CPPT terdeteksi tidak lagi "Belum ada data".

## v2.5.4 - 2026-12-03
- **Sambungkan tablet cukup dipindai.** Balon TTD menampilkan kode QR; tablet memindainya dengan kamera dan langsung tersambung. Tidak ada tautan yang perlu dikirim lewat WhatsApp dan tidak ada yang perlu diketik. Tombol "Salin tautan" tetap ada sebagai cadangan.

## v2.5.3 - 2026-12-03
- **Pembaruan punya dua jalur di satu tempat** (Pengaturan Dokter -> Pembaruan): *Cek pembaruan dari server* (paket diambil dari server cetak, dipasang hanya bila bertanda tangan ECDSA pemilik, versi dan SHA-256 dicocokkan sebelum ditulis) dan *Pasang dari berkas ZIP* (tarik berkas, ada pratinjau versi dan catatan sebelum dipasang).
- Keduanya memakai satu mesin yang sama (`perbarui.js`): pembaca ZIP, pemeriksa paket, dan pegangan folder — jadi tidak ada dua cara menulis folder ekstensi yang bisa berebut.
- manifest.json ditulis paling akhir saat memasang: bila terputus di tengah, versi lama tetap tercatat dan pemasangan bisa diulang.

## v2.5.2 - 2026-12-03
- **CPPT tidak lagi terlihat "berubah-ubah posisi".** Isi halaman disembunyikan sejak awal lalu muncul sekali saja setelah tampilan dua kolom selesai disusun; ada batas waktu 2,5 detik supaya halaman tetap muncul walau ada yang gagal. Kepala dan menu C-CARE tetap terlihat selama itu.
- **Penyusunan dimulai lebih cepat:** dulu selalu menunggu 600 ms, sekarang begitu browser senggang (paling lama tetap 600 ms). Perbaikan letak tombol surat diulang pada 900 ms, bukan 1,5 detik.
- Bila tampilan dua kolom dimatikan, tidak ada yang disembunyikan.

## v2.5.1 - 2026-12-03
- **Tiap profesi punya tombol Pengaturan.** Perawat dan Farmasi sudah punya; balon Dokter dan Front Office sekarang juga (ikon roda gigi di kanan atas).
- **Halaman Pengaturan Dokter** (`dokter/pengaturan.html`): Siap dipanggil, Bunyi, Auto Fill, Tampilan, PCare, Log. Tab "Scan Jasa" dibuang (scan tetap di Alvisya Dokter).
- **Pembagian pengaturan.** Bersama (printer, Pos Cetak, lokasi, Ctrl+P, kunci pengelola, pembaruan bertanda tangan lewat server) di `cetak/pengaturan.html`; sisanya milik profesi masing-masing. Tab Pembaruan di halaman Dokter hanya menunjuk ke halaman bersama, bukan update dari ZIP.
- Front Office belum punya modul sendiri, jadi tombolnya membuka pengaturan bersama.

## v2.5.0 - 2026-12-03 (tahap 1 penggabungan Alvisya Dokter)
- **Profesi Dokter jadi modul penuh.** Dari Alvisya Dokter 4.10.33 dipindahkan ke `dokter/`: Isi Cepat CPPT, draf CPPT 24 jam, dua kolom kerja, memori resep 3 slot, obat sering, CPPT ringkas, salin resep dari riwayat, surat istirahat + ICD-10 favorit, menu Formulir, Auto Fill formulir, cetak surat, menu samping "Atur gabungan", penjaga filter daftar poli, TTD (lencana, layar penuh, tablet), dan bantuan PCare.
- **MCU: batas IMT memakai kriteria WHO** (<18,5 kurang · 18,5-24,9 normal · 25-29,9 lebih · 30-34,9 obesitas I · 35-39,9 obesitas II · >=40 obesitas III), menggantikan kriteria Asia-Pasifik.
- Untuk profesi Dokter, modul TTD bawaan (`ttd/kirim.js`) tidak dipasang supaya tidak dobel dengan TTD milik modul dokter.
- Tidak diambil dari Alvisya Dokter (keputusan pemilik): daftar ringkas, tampilan per tahap, balon anamnesa, cek ICD-10, dan seluruh scan jasa harian (tetap di Alvisya Dokter).

## v2.4.1 - 2026-12-03
- Folder pemasangan baku pindah ke `C:\AlvisyaLabs\Aplikasi Klinik IPB\c-care ekstensi` (satu rumah dengan Bridging dan Prolanis). Hanya teks petunjuk dan PASANG-UPDATE.bat yang berubah; tidak ada perubahan fitur.

## v2.4.0 — 2026-12-01
- **UPDATE satu klik:** tab Printer menampilkan kartu "Versi ... tersedia" dengan tombol UPDATE. Pertama kali pilih folder ekstensi sekali; berikutnya cukup klik (Chrome bisa meminta izin sekali). Hanya paket bertanda tangan pemilik yang dipasang.

## v2.3.0 — 2026-12-01
- **Pos Cetak tidak bisa "hilang" karena jendelanya ditutup:** penjaga kecil membuka lagi jendela Pos dalam 15 detik, dan Pos tidak tidur selama dicolok listrik (bila Windows mengizinkan). Pos yang sudah terpasang: klik *Pasang ulang* di komputer itu.
- Tombol *Pasang ulang* juga ada di kartu "Komputer ini".

## v2.2.0 — 2026-11-30
- **Ctrl+P: batas dokumen naik dari 1 MB ke 10 MB.** PDF dikirim apa adanya lalu disimpan sementara di server (hilang begitu dicetak, paling lambat 30 menit). Komputer yang sudah dipasang Ctrl+P perlu menjalankan PASANG-CTRL-P.bat sekali lagi.

## v2.1.0 — 2026-11-30
- Kartu baru **Komputer ini** di tab Printer: menampilkan peran komputer ini (Pos Cetak lokasi mana / komputer pengirim / bukan Pos lagi) dan tombol yang sesuai.
- **Salah pasang bisa dibalik:** *Berhenti jadi Pos Cetak* melepas Pos di server dan mengunduh LEPAS-POS-CETAK.bat untuk menutup jendela Pos dan menghapus pintasannya.
- **Pindah/tukar Pos:** dari komputer yang benar, *Pindahkan Pos ke sini*; komputer lama otomatis berhenti, dan di ekstensinya muncul *Bersihkan komputer ini*. Pos lokasi A di komputer ini bisa langsung ditukar menjadi Pos lokasi B.
- Tanda "Pos Cetak di sini" kini dicocokkan dengan server, jadi tidak lagi tertinggal di komputer yang Pos-nya sudah dipindah.

## v2.0.0 — 2026-11-30
- **Nama baru, tiga peran:** *Pos Cetak* (komputer yang dicolok printer, menerima & mencetak), *komputer pengirim* (popup C-CARE, Ctrl+P), *printer komputer ini*.
- **Surat tidak keluar padahal terkirim — diperbaiki:** Pos Cetak kini selalu mencetak ke printer utama Windows (bukan printer terakhir yang diingat Chrome), dan Windows tidak lagi memindah printer utama sendiri.
- **Ctrl+P lewat internet:** "Pasang Ctrl+P di komputer ini" memasang printer *Kirim ke Poli 1*, *Kirim ke Ruang Tindakan*, dst. di semua program. Tidak perlu satu Wi-Fi dengan printer (berbagi printer Windows versi 1.7 diganti; akun "cetakklinik" dihapus otomatis).
- **Pos Cetak terkunci:** halaman Pos tanpa tombol; hanya komputer yang dijadikan Pos dari ekstensi (memegang token) yang bisa mengambil surat lokasinya. Memindah Pos menghentikan Pos lama.
- **Uji cetak** per lokasi dari tabel.
- Pemasang berganti nama: PASANG-POS-CETAK.bat (dulu CETAK-SERVER.bat) dan PASANG-CTRL-P.bat (dulu PRINTER-CTRL-P.bat).

## v1.8.0 — 2026-11-28
- Tombol printer di kolom Aksi kini **Cetak surat** dengan pilihan **Jenis surat**: Keterangan Sakit, Keterangan Sehat, Keterangan Berobat, Keterangan Kematian — semua surat yang disediakan C-CARE di Rekap Rekam Medis.
- Isian menyesuaikan jenis: sakit (lama istirahat, mulai), kematian (waktu & tempat, selalu kosong saat dibuka), sehat & berobat tanpa isian (isi dari pemeriksaan di C-CARE).
- Jenis terakhir diingat, kecuali surat kematian (tidak pernah terpilih sendiri).
- Semua jenis bisa dicetak ke printer komputer ini atau dikirim ke printer lokasi lewat server.

## v1.7.0 — 2026-11-28
- **Printer klinik langsung di Ctrl+P** (Word, Excel, PDF, aplikasi apa pun), tanpa unggah dokumen. Syarat: komputer satu Wi-Fi/LAN dengan komputer printer.
- **Pasang di komputer ini** (komputer printer) kini juga membagikan printer utamanya ke jaringan klinik dengan nama "(Merk Tipe) - (Lokasi)", mis. "EPSON L3210 - Poli 1", lalu melapor ke server.
- Tombol baru **Pasang ke Ctrl+P** per lokasi untuk komputer lain: unduh PRINTER-CTRL-P.bat, klik 2x, pilih Yes. Tombol aktif setelah komputer printer lokasi itu terpasang.
- Kirim PDF (bagian 3) tetap ada sebagai cadangan bila komputer beda jaringan.

## v1.6.0 — 2026-11-28
- **Tab Printer** di halaman Pengaturan (sebelah C-CARE, PCare, Update, Log).
- **Tabel printer**: No · Lokasi · Status · Terakhir aktif · Komputer ini · Aksi. Tombol **Pasang di komputer ini** per lokasi membuat pemasang CETAK-SERVER.bat untuk komputer yang tersambung printer; kolom "Komputer ini" menandai lokasi yang terpasang di komputer tersebut.
- **Cetak dokumen lain ke printer lokasi**: dokumen apa pun yang disimpan sebagai PDF (maks. 1,2 MB) bisa dikirim ke printer lokasi mana pun dari komputer mana pun, tanpa memasang apa pun.

## v1.5.0 — 2026-11-28
- **Pengaturan Cetak di dalam ekstensi** (menu ekstensi › "Pengaturan cetak surat sakit", atau tautan di bawah popup cetak). Website tidak perlu diatur lagi.
  1. Lokasi cetak — tabel No · Lokasi · Status · Terakhir aktif · Aksi; tambah/hapus lokasi.
  2. Komputer ini — tujuan cetak bawaan, dan "Jadikan komputer ini printer" (pemasang CETAK-SERVER.bat dibuat dari ekstensi, lokasi sudah terisi).
  3. Server — alamat, status koneksi, kunci pengelola.
  4. Berkas — CETAK-SERVER.bat dan PANDUAN.txt tersimpan di dalam ekstensi.

## v1.4.1 — 2026-11-28
- **Popup cetak tidak lagi mengunci halaman**: melayang di pojok kanan bawah, tabel pasien di belakangnya tetap bisa diklik. Esc atau Batal menutupnya.
- **Cetak berjalan di latar belakang**: setelah tombol Cetak ditekan popup langsung tertutup; kemajuan dan hasilnya tampil sebagai notifikasi kecil di pojok (merah bila gagal), sehingga staf bisa langsung lanjut ke pasien berikutnya.

## v1.4.0 — 2026-11-28
- **Cetak ke "Printer komputer ini"**: pilihan pertama di popup. Jendela cetak Chrome langsung terbuka (seperti Ctrl+P), tanpa mengunduh berkas.
- **Printer di lokasi lain (lewat server)**: daftar lokasi dari pengelola, dalam kelompok tersendiri di bawahnya.
- **Perbaikan daftar lokasi tidak sama di tiap PC**: kunci dan alamat server kini selalu bawaan; nilai lama yang tersimpan di PC diabaikan.
- Nomor versi tampil di bawah popup untuk memudahkan pengecekan.
- Pembaca halaman /atur dihapus (tidak diperlukan lagi).

## v1.3.0 — 2026-11-28
- **Tanpa pengaturan**: kunci cetak klinik sudah tertanam. Setelah PASANG-UPDATE.bat, tombol cetak langsung bisa dipakai; tidak perlu membuka halaman Atur.
- **Lokasi printer** (Ruang Tindakan, Poli 1, Poli 3, …) diatur pengelola di halaman web Lokasi cetak; popup menampilkan daftar itu. Lokasi yang printernya mati tetap bisa dipilih — surat antre 15 menit.

## v1.2.3 — 2026-11-28
- **Tanda "sudah dihitung" jadi tombol aksi**: sekali klik untuk menandai, sekali lagi untuk membatalkan. Ukurannya sama dengan tombol C-CARE, letaknya paling kanan setelah tombol cetak. Klik 2× pada baris tidak lagi menandai (mencegah tanda tak sengaja).

## v1.2.2 — 2026-11-28
- Daftar printer di popup cetak kini memakai **nama lokasi** yang diatur di halaman web (mis. "Poli Umum"), bukan nama teknis printer.

## v1.2.1 — 2026-11-28
- Kunci cetak tidak lagi harus 16 karakter; panjang bebas, asal tidak kosong.

## v1.2.0 — 2026-11-28
- **Tanda "sudah dihitung" pindah ke kolom Aksi**, satu baris dengan tombol C-CARE dan tombol cetak.
- **Popup cetak surat sakit disederhanakan**: hanya Lama istirahat, Mulai, dan Printer. Isian Kunci cetak dihapus dari C-CARE supaya tidak mudah tersentuh dan membuat cetak gagal.
- **Kunci cetak diatur di web**: buka `https://cetak.unitkesehatan.workers.dev/atur` sekali di tiap PC staf, tempel kunci, Simpan. Ekstensi membacanya sendiri dari halaman itu.
- Tampilan popup dan halaman server dirapikan: tepi kiri–kanan sejajar, sudut lebih lembut.

## v1.1.1 — 2026-11-27
- Alamat server cetak mengikuti subdomain Cloudflare akun Unit Kesehatan: `https://cetak.unitkesehatan.workers.dev`.

## v1.1.0 — 2026-11-27
- **Daftar Poli ditata ulang**: No dan Nama Pasien tetap di kiri, Rekam Medis · Tanggal+jam singkat (mis. "27 Nov · 11.05") · Status bisa digulir ke samping, Aksi tetap di kanan. Kolom Tanggal Pemeriksaan disembunyikan.
- **Sudah dihitung = klik 2× baris** (klik 2× lagi untuk menghapus). Baris bertanda berwarna hijau muda dengan centang di kolom No. Tombol "Sudah Dihitung"/"Dihapus" di bawah baris dihapus.
- **Cetak surat sakit langsung ke printer**: tombol printer hijau di kolom Aksi → popup kecil (Lama istirahat … hari, Mulai, Printer) → **Cetak**. Ekstensi mengisi form "Cetak Surat Keterangan Sakit" C-CARE, lalu PDF-nya dikirim tersandi lewat server Cloudflare Unit Kesehatan ke PC printer dan tercetak tanpa dialog. Tidak ada berkas yang terunduh. Lama istirahat dan printer terakhir diingat.
- Daftar Poli kini juga berjalan untuk profesi **Dokter**.

## v1.0.0 — 2026-11-18
- **CCare Klinik**: CCare Perawat 0.7.5, CCare Farmasi 1.3.0, dan CCare MCU 1.0.0 digabung jadi satu ekstensi. Saat pertama dibuka, pegawai **memilih profesinya**: Farmasi, Perawat, Front Office, atau Dokter (templat MCU). Hanya skrip profesi itu yang berjalan; profesi bisa diganti dari balon ("Ganti profesi").
- **Tanda tangan pasien di tablet (semua profesi)**: tombol **Kirim ke tablet** di bawah setiap kotak TTD C-CARE (Rencana Asuhan, Tindakan Kedokteran, Edukasi, Surat Rujukan, paraf pasien Farmasi, dll.). Tablet (aplikasi **CCare TTD 3.0**) membuka form itu, hanya menampilkan kotak yang diminta, lalu menekan Simpan asli C-CARE; halaman PC dimuat ulang otomatis. Satu PC = satu tablet. **General Consent hanya bisa dikirim dari Front Office.** Isian yang belum disimpan harus disimpan dulu sebelum mengirim.
- **Front Office: tombol tablet di kolom Aksi daftar poli** (paling kanan, setelah cetak): General Consent baris itu langsung muncul di tablet tanpa membuka formnya. Pasien mengisi Nama/Alamat/Telepon/"Saya selaku" lalu tanda tangan di tablet; Petugas Klinik dipilih otomatis sesuai akun C-CARE di tablet. Butuh CCare TTD 3.1.
- **Relay baru** (Apps Script akun klinik): hanya membawa URL form + id kotak TTD + status, tanpa data pasien.
- **JSON → CSV**: data templat Perawat (master-data) dan cadangan pengaturan kini berupa **.csv** (pemisah ";", langsung rapi di Excel). Berkas .json lama tetap bisa diimpor sekali untuk peralihan.

# Riwayat CCare Perawat

## v0.7.5 — 2026-11-16
- **PCare diarahkan ke /eclaim/**: tombol PCare di balon, "Login ulang di tab baru", dan jaga sesi kini memakai `pcarejkn.bpjs-kesehatan.go.id/eclaim/` (alamat akar tidak bisa dihubungi → "This site can't be reached").

## v0.7.4 — 2026-11-16
- **PCare: login otomatis tidak lagi kembali ke halaman terakhir.** Halaman dalam PCare terikat sesi, sehingga membuka ulang URL lama memicu galat dan login berulang. Setelah login, PCare tetap di beranda. C-CARE tidak berubah.

## v0.7.3 — 2026-11-11
- **Balon identitas**: tambah baris **Diagnosa** (nama penyakit) di bawah ICD-10, diambil dari nama diagnosis ICD terpilih.

## v0.7.2 — 2026-11-11
- **Daftar Poli — balon identitas saat hover**: identitas pasien (Nama, Umur, Jenis Kelamin, Jenis Pasien, ICD-10) muncul sebagai balon begitu kursor didekatkan ke baris; dipramuat sehingga langsung tampil tanpa teks "Memuat".
- Tombol **Identitas** dan **Salin** dihapus. Penanda rekap **Sudah Dihitung** / **Dihapus** tetap.

## v0.7.1 — 2026-11-11
- **Daftar Poli — tombol Salin**: menyalin identitas pasien untuk rekap (tempel ke Excel, satu nilai per baris): Nama, Umur (tahun), Jenis Kelamin, Jenis Pasien, dan ICD-10 (kode saja, mis. J06.9).
- Tombol **Identitas** menampilkan/menyembunyikan kelima isian itu di layar (sebelumnya selalu tampil).
- Penanda rekap jadi dua tombol: **Sudah Dihitung** dan **Dihapus** (menggantikan satu kotak centang); tetap bertanggal & dipangkas >7 hari.

## v0.7.0 — 2026-11-10
- **Sakelar utama berlaku untuk semua fitur** (C-CARE & PCare) dan langsung bereaksi tanpa muat ulang; tiap fitur punya sakelar sendiri.
- **Login otomatis saat logout** untuk C-CARE & PCare: isi username/password, kirim otomatis bila tanpa captcha (batas 2× / 10 menit, berhenti bila password salah), kembali ke halaman terakhir. Captcha tetap diisi manual; kursor langsung ke kolom captcha.
- **Jaga sesi** memakai permintaan ringan ke server (bukan simulasi gerakan mouse), interval 2–10 menit. Sesi berakhir saat ada isian belum tersimpan → tombol "Login ulang di tab baru".
- **Hilangkan peringatan** di C-CARE & PCare: modal Bootstrap, SweetAlert, toastr, ui-dialog, dan alert() — berdasarkan daftar pola yang bisa diedit + uji pola. Pesan galat/validasi tidak pernah disembunyikan; tombol OK/Ya tidak pernah ditekan. Hitungan harian di balon.
- **Update via ZIP anti-gagal**: validasi ketat (galat menunjuk baris/item), pratinjau perubahan, konfirmasi versi lebih lama, cadangan 3 versi + pulihkan, data langsung dipakai halaman C-CARE. ZIP paket ekstensi dikenali (cek versi & ID) dan bisa diimpor data templatnya. PASANG-UPDATE.bat untuk pasang kode.
- **Tampilan balon baru**: kepala dengan nama, sakelar Perawat Aktif/Mati, status sesi berwarna, menu cepat (C-CARE, PCare, rekap hari ini, Update ZIP, Log, Pengaturan).
- **Pengaturan dirapikan**: Umum · C-CARE · PCare · Peringatan · Update · Log · Tentang; ekspor/impor pengaturan (tanpa password); hapus kredensial.
- **Privasi**: info pasien di Daftar Poli hanya di penyimpanan sesi browser (maks. 24 jam); penanda "Sudah dihitung" bertanggal dan dipangkas >7 hari.
- **Pengkajian Ulang**: Data Subjektif yang sudah berisi/diedit tidak lagi ditimpa otomatis (ada tombol "Susun ulang"); pengingat kelengkapan; penanda TTV di luar ambang; chip diagnosa SDKI favorit.
- Pintasan keyboard: Alt+Shift+P (nyala/mati), Alt+Shift+O (Pengaturan). Badge "!" bila sesi berakhir.

## v0.6.1
- Login otomatis PCare (prefill), cegah logout, sembunyikan warning SIP; File ZIP update data templat.
