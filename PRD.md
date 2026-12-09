# Product Requirements Document (PRD) — DAURIVA

*Daur + Inovasi + Value — Olah Dulu Baru Setor*

**Kompetisi:** PLAITHON 2026 — Sub-Tema 1 (Pengelolaan Sampah & Inovasi Daur Ulang)  
**Studi Kasus Wilayah:** Kontribusi Masyarakat & Sekolah (Kabupaten Bantul / DI Yogyakarta & Skalabilitas Nasional)  
**Arsitektur:** 100% *Software-Driven Web Application* (Tanpa Hardware / Tanpa IoT / Tanpa Sensor Fisik)

---

## 1. Ringkasan Eksekutif & Latar Belakang Masalah

Pasca pembatasan dan penutupan **TPA Regional Piyungan** (Sitimulyo, Piyungan, Bantul), pengelolaan sampah di Kabupaten Bantul dan DI Yogyakarta bergeser dari pola kumpul-angkut-buang menuju desentralisasi pilah dari sumber (rumah tangga, sekolah, TPS3R, dan Bank Sampah).

Dua hambatan terbesar di lapangan yang dapat diselesaikan murni melalui perangkat lunak adalah:
1. **Kesalahan Pemilahan & Kontaminasi Silang:** Warga dan siswa sering mencampur plastik bernilai dengan sisa makanan/minyak (*food-soiled contamination*), sehingga sampah anorganik ditolak Bank Sampah dan berakhir sebagai residu.
2. **Ketidakpastian Titik Setor & Penumpukan Kapasitas:** Warga tidak mengetahui kapasitas terkini TPS3R/Bank Sampah terdekat dan bingung ke mana harus menyalurkan sampah terpilah agar tidak membebani jalur menuju TPA Piyungan.

**DAURIVA** hadir sebagai aplikasi web penuh berbasis browser yang menggabungkan **AI Vision Audit** (kamera ponsel/laptop), **Studio Perakitan 3D**, **Pameran Virtual 3D & Kurasi Riva AI**, **Peta Pengalihan Geospasial Bantul**, serta **Dashboard Warga & Pengelola**.

---

## 2. Aturan Bisnis Tegas (Non-Tunai / Anti-FinTech)

> [!CAUTION]
> **ATURAN MUTLAK:** Aplikasi ini **TIDAK MEMILIKI** fitur dompet uang tunai, saldo Rupiah (`Rp`), *top-up*, transfer bank, ataupun tarik saldo tunai.

Seluruh mekanisme partisipasi dan penghargaan bersifat **edukatif, ekologis, dan non-tunai**, yaitu:
1. **Poin Hijau:** Didapatkan saat hasil pindai (`/scan`) dinyatakan **lolos pilah / bebas kontaminasi** atau saat setor tercatat ke Bank Sampah/TPS3R.
2. **Streak Pemilahan Harian:** Menghitung konsistensi hari berturut-turut warga/siswa melakukan audit pemilahan bersih.
3. **Rapor Hijau (Predikat `A+`, `A`, `B+`, `B`):** Ringkasan performa ekologis individu/kelas/sekolah berdasarkan akurasi pemilahan dan kg sampah yang berhasil dialihkan dari TPA Piyungan.
4. **Leaderboard Adiwiyata Sekolah & Kelas:** Papan peringkat antar-sekolah dan antar-kelas di Kabupaten Bantul/DIY untuk mendukung penilaian program **Sekolah Adiwiyata**.
5. **Penukaran Non-Tunai (Katalog Ekologis):** Poin Hijau hanya dapat ditukarkan dengan insentif non-uang seperti **bibit tanaman produktif**, **pupuk kompos TPS3R**, **perlengkapan sekolah ramah lingkungan**, **voucher kantin sehat bebas plastik**, dan **sertifikat digital Adiwiyata**.

---

## 3. Dual Role (`Warga | Pengelola`)

Aplikasi menyediakan saklar peran langsung pada bilah navigasi (`Warga | Pengelola`) tanpa hambatan login rumit untuk mempermudah demo dan operasional lapangan:

| Aspek | Mode **Warga / Siswa** | Mode **Pengelola (Bank Sampah / Adiwiyata)** |
| :--- | :--- | :--- |
| **Fokus Utama** | Edukasi pilah, scan harian, setor sampah, cek Poin Hijau | Monitoring kapasitas titik, pengalihan tonase TPA, evaluasi sekolah |
| **Navigasi `/dashboard`** | Tampil sebagai **Rapor** (Rapor Hijau pribadi, Streak, Leaderboard sekolah) | Tampil sebagai **Dashboard** (Analitik komposisi sampah, kapasitas TPS3R, rekap Adiwiyata) |
| **`/scan`** | Panduan pilah cepat & perolehan Poin Hijau | Audit kualitas setoran masuk & tingkat kontaminasi per aliran |
| **`/peta`** | Cari Bank Sampah terdekat & rute aman menjauhi TPA Piyungan | Pantau radar kapasitas titik (>85% status `hampir_penuh`) & auto-reroute |
| **`/kreasi`** | Panduan DIY daur ulang 3D untuk siswa/warga | Modul proyek keterampilan Adiwiyata kelas & target pengurangan residu |

---

## 4. Spesifikasi 4 Modul Utama

### Modul 1: `/scan` — Audit Foto Sampah Campuran & Deteksi Kontaminasi
- **Alur:** Pengguna mengunggah foto atau mengambil gambar langsung dari kamera browser (tanpa perangkat keras tambahan).
- **Mesin AI:** Gemini Vision API (`@google/genai`) dengan keluaran **Structured JSON Output** yang mendeteksi:
  - Daftar objek sampah dalam satu bingkai foto campuran.
  - Klasifikasi ke 3 aliran semantik: **Organik** (`#15803D`), **Anorganik Bernilai** (`#D97706`), atau **Residu Terkontaminasi** (`#DC2626`).
  - Deteksi noda minyak, kuah, atau sisa makanan yang membatalkan kelayakan daur ulang (*contamination flag* + instruksi bilas/keringkan).
  - Estimasi **Poin Hijau** non-tunai dan langkah tindak lanjut (kompos, setor ke Bank Sampah, atau residu).

### Modul 2: `/peta` — Peta Pengalihan Sampah Bantul & Auto-Reroute OSRM
- **Wilayah Fokus:** Kabupaten Bantul & DI Yogyakarta (Sewon, Bantul, Kasihan, Banguntapan, Jetis, Sedayu, Piyungan).
- **Visualisasi Geospasial (Leaflet):**
  - **Zona Merah TPA Regional Piyungan:** Ditandai sebagai `ditutup / restricted` agar warga dan pengelola memahami urgensi pengalihan aliran sampah.
  - **Radar Kapasitas Bank Sampah & TPS3R:** Pin semantik (Emerald `<75%`, Amber `75–89%`, Merah `>=90%`).
  - **Auto-Reroute OSRM:** Jika titik tujuan pilihan pengguna melebihi ambang kapasitas (`>85%`), sistem otomatis menghitung rute pengalihan ke titik tersedia terdekat via OSRM.

### Modul 3: `/kreasi` — Studio Olah 3D Interaktif
- **Teknologi:** React Three Fiber + Three.js (*client-side*, *lazy-loaded*).
- **Fungsi:** Menampilkan model 3D interaktif (putar, zoom, bongkar lapisan) untuk produk olahan sampah rumah tangga & sekolah (mis. *Ecobrick*, Pot Self-Watering Botol PET, Komposter Takakura sekolah, Papan Cetak Kardus).
- **Nilai Adiwiyata:** Setiap model dilengkapi estimasi berat sampah terselamatkan (kg), alat sederhana rumah tangga, dan perolehan Poin Hijau setelah dokumentasi selesai.

### Modul 4: `/dashboard` — Rapor Hijau, Komposisi Sampah & Leaderboard Adiwiyata
- **Mode Warga (`Rapor`):** Kartu Rapor Hijau (`A+` s.d. `B`), total Poin Hijau, Streak harian, progres penukaran non-tunai, dan posisi sekolah di Leaderboard Bantul.
- **Mode Pengelola (`Dashboard`):** Grafik komposisi aliran sampah (Organik vs Anorganik vs Residu) berbasis **Recharts**, total kilogram sampah berhasil dialihkan dari TPA Piyungan, status kapasitas seluruh mitra Bank Sampah/TPS3R Bantul, dan rekap sekolah Adiwiyata.

---

## 5. Kriteria Keberhasilan Tahap 1 (Prototype Shell)
- Seluruh 4 rute modul (`/scan`, `/peta`, `/kreasi`, `/dashboard`) beserta `/` (Landing) terhubung penuh lewat `Navbar.tsx` (Floating Glass Pill desktop) dan `MobileBottomNav.tsx` (mobile thumb dock).
- Saklar `Warga | Pengelola` berfungsi sinkron di seluruh halaman.
- Zero error pada `tsc --noEmit`, `npm run lint`, dan `npm run build`.
