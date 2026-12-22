# NalarSTEM — Lab IPA STEM dengan AI Tutor

Aplikasi pembelajaran IPA berbasis **STEM** (SMP, Fase D) untuk melatih **berpikir kritis** murid,
dengan AI Tutor Sokratik **"Kak Nala"** (Google Gemini) yang menuntun lewat pertanyaan, bukan memberi jawaban.

## Isi
- **27 Misi STEM** (kontekstual pesisir Besuki), masing-masing 7 langkah (6 langkah Engineering Design Process + praktik nyata):
  1. Perahu Penyelamat Hasil Panen — Hukum Archimedes (kelas 8)
  2. Penjernih Air Sederhana — pemisahan campuran/filtrasi (kelas 7)
  3. Kotak Pendingin Ikan Nelayan — kalor & perpindahan kalor (kelas 7)
  4. Kebun Sawi Hidroponik — fotosintesis & faktor pembatas (kelas 7–8)
  5. Roket Cuka & Soda Kue — perubahan materi/perubahan kimia & pereaksi pembatas (kelas 7)
  6. Roket Air Bertekanan — tekanan gas, hukum Boyle & aksi–reaksi; simulasi numerik semburan air + hambatan udara (kelas 8)
  7. Jembatan Stik Es Krim — gaya tekan & tarik, rangka segitiga, tekuk Euler, efisiensi struktur (kelas 8)
  8. Pembangkit Listrik Tenaga Angin — perubahan energi, daya angin ½ρAv³, batas Betz, generator & gir (kelas 7–9)
  9. Lampu Belajar Darurat — rangkaian listrik sederhana: Hukum Ohm, seri vs paralel, LED & resistor pembatas, kapasitas baterai (kelas 8–9)
  10. Derek Elektromagnet Pemilah Sampah — kemagnetan, lilitan/arus/inti, besi lunak vs baja, bahan nonmagnetik, panas kawat I²R (kelas 9)
  11. Pengangkat Karung Garam — pesawat sederhana: tuas jenis 1 & katrol/takal, keuntungan mekanis, usaha & efisiensi (kelas 8)
  12. Proyektor HP dari Kardus — cermin & lensa: 1/f = 1/s + 1/s', bayangan nyata/maya, perbesaran, ketajaman, kecerahan, diagram sinar (kelas 8)
  13. Sasando Mini dari Kardus — getaran, gelombang & bunyi: hukum Mersenne, frekuensi vs amplitudo, resonansi, nada dibunyikan via Web Audio (kelas 8)
  14. Rumah Tahan Gempa dari Kardus — meja getar 3 Hz, frekuensi alami & resonansi, bresing/dinding geser, atap ringan, isolasi dasar karet vs kelereng (kelas 8)
  Misi 15–23 (masalah sehari-hari; data di `js/data-2.js`, simulasi di `js/sim-2.js`):
  15. Pengering Ikan Asin Tenaga Surya — radiasi & konveksi, penguapan vs kelembapan, ventilasi optimum, batas 60 °C (kelas 7)
  16. Panen Garam Lebih Cepat dan Bersih — campuran, penguapan & kristalisasi, air tua, alas & penyaringan, kemurnian 94% (kelas 7)
  17. Detektor Boraks dari Kunyit — zat aditif, indikator kurkumin, positif palsu basa (diasamkan), batas deteksi, etika penapisan (kelas 8)
  18. Perangkap Nyamuk DBD dari Botol — fermentasi ragi → CO₂, suhu optimum ragi, perilaku & daur hidup Aedes, ganti ≤ 7 hari (kelas 7–9)
  19. Kompos Sampah Kantin Tanpa Bau — dekomposer, rasio C/N, kelembapan, oksigen/pembalikan, suhu termofilik (kelas 7)
  20. Ruang Kelas Sejuk Tanpa AC — kalor dari atap/dinding/murid, ventilasi silang & roster, plafon/foil, suhu terasa vs suhu udara, CO₂ (kelas 7)
  21. Penyiram Tetes Otomatis — tekanan hidrostatis ρgh, Torricelli, debit ∝ luas lubang, keseragaman jalur, mulsa (kelas 8)
  22. Sabuk Mangrove Penahan Abrasi — redaman gelombang e^(−k·lebar), jenis/zona, kerapatan optimum, umur, karbon (kelas 7)
  23. Tempe Gagal Lagi? — bioteknologi konvensional, suhu optimum kapang, panas fermentasi vs ketebalan, oksigen, kontaminasi, kelewatan (kelas 9)
- **Langkah 7 "Wujudkan di Dunia Nyata"** di setiap misi: alat & bahan, cek keselamatan wajib (langkah kerja terkunci sampai semua dicentang), **rencana langkah kerja yang disusun murid bersama Kak Nala** (murid menulis/mengurutkan langkahnya sendiri; Kak Nala meninjau keselamatan, takaran, pengukuran & keadilan uji lalu memberi maks. 4 saran tambah/ubah/hapus beralasan yang bisa diterima/diabaikan satu per satu; ada peninjau lokal bila AI mati), takaran praktis dihitung dari uji terbaik di simulasi, tabel data uji nyata + foto (dikompres, localStorage), selisih otomatis terhadap prediksi simulasi, tombol "Ada masalah?" ke Kak Nala (keselamatan didahulukan). Data di `NYATA` (js/data.js).
- **Laboratorium maya** (Canvas 2D) + tabel data + grafik pilih-sumbu + **detektor uji adil**
  (menandai uji yang mengubah >1 variabel) + kolom **prediksi sebelum menguji**.
- **Tampilan 3D laboratorium (Des 2026)** — **Misi 25 dan 27**; misi lain tetap 2D. Mesin gambarnya `js/tiga.js` (WebGL2 buatan
  sendiri, tanpa pustaka luar, jadi tetap bisa dipakai luring); adegannya di `js/sim-3d.js` sebagai `SIM[id].tiga = { batas, kamera, atas, bawah, lama, adegan, hias, titik }`.
  Rumus tetap satu di `hitung()`; 3D hanya mengganti gambarnya. Murid bisa memilih 3D/2D (tersimpan di perangkat). Bila WebGL2 tidak ada atau
  terputus, lab otomatis kembali ke 2D; bila perangkat lambat, resolusi lalu bayangan diturunkan sendiri. Presentasi tetap memakai gambar 2D.
  Misi 25: maket bergulir mengikuti troli (40 m diperpendek), kedalaman terbenam sebanding dengan ukuran troli, dan animasi berjalan
  ± 10× waktu tempuh hasil hitungan. Panah gaya hanya tampil saat mulai/diam, karena pada laju tetap resultannya bukan lagi 120 N − gesek.
  Untuk menambah misi 3D: tulis `adegan(g, v, h, p, waktu)` lalu pasang ke `SIM[id].tiga`; tombol 3D muncul sendiri.
- **Hasil disembunyikan sebelum diuji (Des 2026)** — di semua misi, gambar lab dengan p = 0 (sebelum tombol Uji ditekan, atau setelah pilihan diubah)
  tidak menampilkan hasil: angkanya ditulis "?" lewat `nilaiUji(p, nilai)` (js/sim.js) dan bilahnya kosong lewat `bilahHasil(...)` (js/sim-2.js).
  Petunjuk berupa gambar (panjang panah, jumlah gelembung, warna batang jembatan, skala layar) juga memakai bentuk netral. Saat menambah misi, ikuti aturan yang sama.
- **Tulisan lab muat di layar HP (Des 2026)** — semua tulisan di gambar lab lewat `label()` (js/sim.js): tulisan yang lebih lebar dari kanvas
  (atau dari `opsi.maks`) dipecah menjadi beberapa baris, lalu digeser agar tidak terpotong tepi. Tata letak khusus HP memakai `layarSempit(W)`
  (lebar kanvas < 420 px). Saat menambah misi, periksa gambarnya pada kanvas 295×300 (HP 360 px) dan 505×360 (laptop), sebelum dan sesudah uji.
- **Lembar kerja** tiap langkah, dinilai AI dengan rubrik 1–4 pada 6 indikator Facione
  (Interpretasi, Analisis, Inferensi, Evaluasi, Eksplanasi, Regulasi Diri).
- **Uji Nalar** — 38 soal literasi sains/berpikir kritis + pembahasan + diskusi dengan Kak Nala. Aturan menulis soal: kunci tetap opsi[0] (diacak saat tampil), keempat pilihan dibuat sepanjang setara (rasio terpanjang/terpendek ≤ 1,3) dan kunci tidak boleh selalu terpanjang/terpendek; pengecoh berupa miskonsepsi masuk akal dengan alasan, pola kalimat sama (mis. semua "Tepat: …/Kurang tepat: …"), kata hati-hati dan kata mutlak tersebar di kunci maupun pengecoh.
- **Mode presentasi** (js/presentasi.js) — salindia 16:9 otomatis dari data murid (judul & kelompok, masalah, hipotesis, rancangan terbaik + gambar simulasi, data uji, rencana kerja ✨, hasil uji nyata vs simulasi, evaluasi, kesimpulan CER, penutup) dengan tips bicara per salindia, navigasi keyboard/geser, layar penuh, dan cetak/PDF satu salindia per halaman. Dibuka dari Langkah 7 atau Portofolio.
- **Portofolio** — grafik radar indikator, ringkasan, jawaban lengkap, cetak/PDF.
- **Misi 24 — Botol Rumah Kaca (perubahan iklim, Okt 2026)**: `iklim` di js/data-2.js & js/sim-2.js (hitungIklim). Dua botol PET disinari lampu; selisih suhu botol CO₂ − udara ≥ 2 °C, botol ≤ 50 °C, posisi sejajar, ≤ 30 menit, ≤ Rp 10.000. Jebakan berpikir kritis: reaksi langsung di botol uji meninggalkan cairan yang menyerap kalor (botol CO₂ bisa lebih dingin); lampu LED hampir tanpa inframerah; tutup longgar → CO₂ bocor. Mode Tes di alat/tes-bagian-6.js.
- **Misi 25 — Troli Pengangkut Ikan di Pasir (gerak & gaya, Des 2026)**: `troli` di js/data-2.js & js/sim-2.js (hitungTroli), materi di js/materi-7.js. Muatan 30 kg ditarik satu murid (gaya tetap 120 N) sejauh 40 m di pasir; syarat: gaya gesek ≤ 120 N, sampai ≤ 45 detik, tumpuan terbenam ≤ 3 cm, biaya ≤ Rp 60.000. Variabel: cara menumpu (seret/rol/roda), lebar tumpuan, jumlah roda, pelumas poros, muatan, lintasan. Jebakan berpikir kritis: gaya gesek tidak bergantung luas sentuh (roda lebar menolong karena tidak terbenam, bukan karena luasnya); resultan nol → troli diam meski ditarik kuat; tumpuan sempit terbenam lalu gesekan melonjak. Mode Tes di alat/tes-bagian-7.js & alat/konsep-bagian-5.js.
- **Misi 26 — Kunci Identifikasi Makhluk Hidup Mangrove (klasifikasi, Des 2026)**: `identifikasi` di js/data-2.js & js/sim-2.js (susunKunci, hitungKunci), materi di js/materi-7.js. Murid merancang kunci dikotomi untuk 10 makhluk hidup; syarat: 10/10 jenis terpisah, ketepatan ≥ 85%, ≤ 60 detik per jenis, biaya ≤ Rp 30.000. Pohon kunci BENAR-BENAR disusun dari tabel ciri `CIRI_KUNCI` (bukan rumus karangan); peluang keliru dan lama tiap pernyataan adalah angka perkiraan model. Variabel: jenis ciri (warna/tempat hidup/struktur), cara menyusun (satu-satu/membagi dua), jumlah pasang pernyataan, kalimat relatif/terukur, sketsa, lup. Jebakan berpikir kritis: n jenis butuh n − 1 pasang; hewan yang tinggal/berperilaku sama belum tentu sekelompok (kuntul dan capung); warna mentok di 6 dari 10 jenis; lup + sketsa sekaligus melewati anggaran. Langkah 7 menampilkan isi kunci lengkap (1a/1b …) dari rancangan murid. Gambar makhluk hidup: `assets/img/sim/mh-*.png`. Mode Tes di alat/tes-bagian-8.js & alat/konsep-bagian-6.js.
- **Misi 27 — Sekolah Tangguh Iklim: Rencana Aksi 5 Tahun (perubahan iklim, Des 2026)**: `aksiiklim` di js/data-2.js & js/sim-2.js (hitungAksi, gambarAksi), materi di js/materi-7.js. Murid merancang upaya mencegah (mitigasi) dan mengatasi (adaptasi) perubahan iklim di sekolah pesisir; syarat: emisi turun ≥ 30%, hari belajar terganggu ≤ 10, dana ≤ Rp 45 juta, perawatan ≤ Rp 6 juta/tahun. Melengkapi Misi 24 (`iklim`, membuktikan efek rumah kaca). Faktor emisi dibulatkan dan jumlah hari terganggu adalah perkiraan model (lihat komentar di js/sim-2.js). Bank soal di alat/tes-bagian-9.js & alat/konsep-bagian-7.js.
- **Akun guru** (Okt 2026): tiap guru daftar/masuk sendiri di `#/jejak` (email + sandi, tabel `nalar_guru` + sesi token 30 hari `nalar_guru_sesi`, RPC `nalar_akun_*` dan `nalar_g_*`); `nalar_kelas.guru_id` = pemilik, jadi kelas & jejak murid hanya terlihat oleh gurunya. Admin (`peran=admin`) mengelola guru di `#/admin-guru` (nonaktifkan, atur ulang sandi) dan tetap memegang kurasi memori. Fungsi lama `nalar_guru_*` bersandi global tetap ada untuk aplikasi Angket & kurasi; kelas yang dibuat lewat fungsi lama otomatis milik admin.
- **Kunci Gemini per guru** (Okt 2026): guru menempel kunci API Gemini miliknya di Peta Jejak (diuji ke Google dulu, format AIza… atau AQ.…). Disimpan terenkripsi `pgp_sym_encrypt` dengan rahasia server env `NALAR_RAHASIA` (DB hanya menyimpan sha256-nya di `nalar_pengaturan.rahasia_server_sha256`). `api/tutor.js` menerima `kode` kelas murid → RPC `nalar_kunci_kelas(p_kode, p_rahasia)` (cache 5 menit) → kunci guru dipakai dulu, gagal/kuota habis → kunci sekolah `GEMINI_API_KEY`. Tanpa rahasia server kunci tidak bisa diambil.
- **Peta Jejak Berpikir** (`#/jejak`, akun guru) — guru membuat kelas berkode; murid memasukkan kode di Beranda dan jejak ujinya terkirim otomatis (tabel `nalar_kelas`/`nalar_jejak`, RPC `nalar_jejak_kirim`, `nalar_guru_*`). Per murid: uji adil vs coba-coba, prediksi, jeda berpikir antar-uji, kapan kriteria terpenuhi → pola Sistematis/Berkembang/Coba-coba/Tebak cepat/Berhenti dini + saran tindak lanjut; peta jejak per uji; unduh CSV. Tab **Partisipasi**: skor 0–100 (langkah selesai 30, uji maya 20, prediksi 10, pertanyaan diketik sendiri ke Kak Nala 20, isian lembar kerja 10, pemeriksaan lembar kerja 10), pertanyaan sendiri vs tombol, lembar kerja diisi/diperiksa/diperbaiki, hari aktif, Uji Nalar pertama → terakhir (riwayat di S.ujiNalarRiwayat, dikirim sebagai misi "ujinalar"), daftar "perlu disapa". Isi chat tidak ikut terkirim, hanya hitungannya.
- **Mode Tes** (`#/tes`, dibuka guru dari `#/jejak`) — tes awal (Paket A) & tes akhir (Paket B) **khusus tiap misi**: 27 misi × 2 paket × 10 soal = 540 soal sesuai materi & tujuan pembelajaran (3 tujuan per misi): soal 1–4 **pemahaman konsep** materi Gali Konsep (`alat/konsep-bagian-*.js`, kisi TP + level C2–C4, diperiksa `node alat/cek-konsep.js`), soal 5–10 berpikir kritis satu per indikator berurutan interpretasi → analisis → inferensi → evaluasi → eksplanasi → regulasi; Paket A/B paralel. Panel guru menampilkan kisi-kisi (TP, indikator soal, level, aspek, kunci), pedoman penskoran, sub-nilai konsep & berpikir kritis, dan tombol cetak. Murid mengerjakan sekali, tanpa Kak Nala, hanya melihat skor + ✔/✗ per indikator; kunci & pembahasan tampil setelah guru menekan "Buka pembahasan". Hasil dikirim sebagai jejak misi "tes" (`S.tes`); guru melihat rata-rata awal/akhir, N-gain (Hake), persentase benar per indikator, per murid, unduh CSV. Kolom `nalar_kelas.tes` + RPC `nalar_kelas_info`, `nalar_guru_tes_atur`. Bank soal disunting di `alat/tes-bagian-*.js` → `node alat/cek-tes.js` (aturan panjang opsi) → `node alat/gabung-tes.js` (menulis `js/tes.js`).
- **Panduan Guru** — sintaks, rubrik, catatan model.

## Aplikasi terpasang & offline (PWA)

- `manifest.webmanifest` + `sw.js` (service worker). Setelah dibuka sekali saat online, semua halaman, kode, gambar (±5 MB) dan Google Fonts tersimpan di perangkat; aplikasi bisa dibuka tanpa internet dan dipasang ke layar utama (tombol "📲 Pasang aplikasi" atau menu browser).
- Strategi: berkas aplikasi stale-while-revalidate (cepat & offline, diperbarui di latar); `/api/*` selalu lewat jaringan. Saat offline Kak Nala memakai salinan Memori + tutor lokal; jejak Peta Jejak antre lalu terkirim saat online. Status kesiapan offline ada di halaman Pengaturan.
- **Wajib sebelum commit bila ada berkas aplikasi yang berubah/ditambah:** `node alat/perbarui-sw.js` (memperbarui DAFTAR_SIMPAN & VERSI di sw.js). Folder `alat/` tidak ikut tayang (.vercelignore).

## Sumber AI (menu Pengaturan AI)
| Mode | Keterangan |
|---|---|
| Server sekolah | Browser → `/api/tutor` → Gemini. Kunci di env `GEMINI_API_KEY` (Vercel atau `.env` lokal). |
| Kunci pribadi | Browser memanggil Gemini langsung dengan kunci milik pengguna (disimpan di localStorage). |
| Tutor lokal | Tanpa internet: petunjuk & penilaian berbasis aturan. Juga jadi cadangan otomatis bila AI gagal. |

Model: `gemini-3.6-flash` (tercepat, ± 1–2 detik), dengan rantai cadangan otomatis `3.5-flash` → `3.5-flash-lite` → `3.1-flash-lite` → `flash-lite-latest` → `flash-latest` → `2.5-flash` (batas 12 detik per model, 45 detik total) saat model sibuk (503), kuota habis (429), atau sudah ditutup Google (404). `3.8-flash` dan `3.7-flash` bisa dipilih di Pengaturan AI, tetapi tidak masuk rantai bawaan karena saat diuji (26 Okt 2026) sering sibuk. Model yang tak lagi tersedia di pengaturan lama otomatis diganti bawaan.

## Memori Kak Nala (kecerdasan lokal)
- Setiap jawaban chat & penilaian AI direkam **tanpa nama** (email/telepon/tautan disamarkan) ke Supabase,
  tabel `nalar_memori` (proyek bersama `wddfpmsurcftapbczise`, migrasi `nalar_memori_kak_nala`).
- Tabel dikunci RLS tanpa policy; akses hanya lewat fungsi `nalar_*` (SECURITY DEFINER) melalui `api/memori.js`.
- Saat AI gagal: chat mencari tanya-jawab mirip (trigram `pg_trgm`, misi & langkah sama, yang **disetujui guru** diutamakan);
  penilaian memakai rata-rata berbobot skor jawaban-jawaban serupa. Tanpa internet: salinan di localStorage (`nalarstem-memori`, diperbarui tiap 6 jam).
- Guru mengkurasi di `#/kurasi` (sandi guru disimpan bcrypt di `nalar_pengaturan`; bisa diganti dari halaman itu).
- Murid bisa mematikan perekaman di Pengaturan AI.

## Menjalankan
```bash
node server-lokal.js      # http://localhost:3140
```
Buat berkas `.env` berisi `GEMINI_API_KEY=...` agar mode "Server sekolah" aktif.
Bisa juga dibuka langsung `index.html` (file://) — pakai mode kunci pribadi atau tutor lokal.

## Deploy ke Vercel
Folder ini siap deploy apa adanya (statis + fungsi `api/tutor.js`). Setel env `GEMINI_API_KEY` di Vercel.

Data murid disimpan di `localStorage` perangkat masing-masing (kunci `nalarstem-v1`).
