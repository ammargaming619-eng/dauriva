# DAURIVA — Platform AI Daur Ulang & Pengalihan Sampah Berbasis Masyarakat & Sekolah (PLAITHON 2026)

*Daur + Inovasi + Value — Olah Dulu Baru Setor*

- **Kompetisi:** PLAITHON 2026 — Sub-Tema 1 (*Pengelolaan Sampah & Inovasi Daur Ulang*)
- **Cakupan Dampak:** Kontribusi Masyarakat & Sekolah (Studi Kasus Kabupaten Bantul / DI Yogyakarta & Skalabilitas Nasional)
- **Asisten AI Terintegrasi:** **Riva** (*Copilot AI Pemilahan & Kurator Karya Daur Ulang*)

**DAURIVA** (*Daur + Inovasi + Value*) adalah aplikasi web *full-stack* berbasis AI (**100% *software-driven*** tanpa ketergantungan perangkat keras mahal atau sensor IoT) yang membantu masyarakat dan pelajar memutus rantai sampah tercampur dari sumbernya—dengan prinsip **"Olah Dulu Baru Setor"**. Mulai dari audit foto sampah dan deteksi kontaminasi noda/minyak, panduan perakitan karya daur ulang **3D** interaktif, pameran virtual **3D**, pemetaan **GPS** mitra bank sampah/kompos terdekat menjauhi zona penuh **TPA Regional Piyungan**, hingga **Dashboard Pengelola** untuk memantau kontribusi masyarakat dan sekolah secara *real-time*.

---

## Alur Utama & Fitur Lengkap

```text
  [01] /scan                 [02] /studio               [03] /pameran
  Scan AI & Smart Kiosk ──▶  Studio Perakitan 3D  ──▶   Pameran Virtual 3D
  (Audit + Smart Routing)    (4 Langkah Exploded-View)  (Kurasi Riva AI)
         │                                                     │
         ▼ (Residu / Tidak Layak Olah / Siap Setor)            ▼
  [04] /peta                                            [05] /dashboard
  Radar Pengalihan TPA & GPS Terdekat                   Dashboard Warga & Pengelola
  (Haversine + Overpass API + Kuota Mitra)              (Log Real-Time + Ekspor CSV)

  [06] Copilot AI "Riva" (`Tanya Riva`) — Aktif Mengambang di Seluruh Halaman
```

### 01 • Scan AI & Zero-Hardware Smart Bin Kiosk (`/scan`)
- **Audit Multi-Objek & Kontaminasi:** Menganalisis foto kamera, unggahan gambar, atau preset simulasi untuk mengklasifikasikan material (**Organik**, **Anorganik**, **Residu**) sekaligus mendeteksi kebersihan/kontaminasi noda minyak atau sisa makanan.
- **Panduan Suara & Visual AR:** Dilengkapi *AR Cut-Line* (garis potong virtual), pemutaran instruksi suara otomatis berbahasa Indonesia (*Web Speech API*), serta **Mode Kios Smart Bin** berbasis QR dinamis tanpa sensor fisik.
- **Smart Routing Otomatis:** Sampah anorganik yang bersih dan layak olah langsung diarahkan ke 4 opsi ide karya DIY di Studio 3D, sedangkan sampah yang tidak layak olah/terkontaminasi atau siap setor langsung diarahkan ke **Peta (`/peta`)** mitra terdekat.

### 02 • Studio Perakitan 3D Interaktif (`/studio`)
- **Panduan Perakitan 4 Langkah Bertenaga AI:** Menghasilkan langkah perakitan terstruktur sesuai material yang dipindai atau dipilih pengguna.
- **Simulasi 3D *Exploded-View*:** Panggung visualisasi 3D interaktif menggunakan **React Three Fiber / Three.js** (putar, perbesar, dan sorotan komponen otomatis per langkah) sehingga masyarakat dan siswa mudah mempraktikkan proses daur ulang di rumah maupun sekolah.

### 03 • Pameran Virtual 3D & Kurasi Riva AI (`/pameran`)
- **Galeri Pameran Virtual 3D:** Ruang pamer 3D untuk memajang hasil karya fisik daur ulang dari warga, karang taruna, dan pelajar sekolah.
- **Verifikasi Riva AI Curator & Apresiasi Komunitas:** Setiap unggahan karya diverifikasi oleh **Riva AI Curator** sebelum tampil di podium pameran, lengkap dengan sistem apresiasi komunitas (**+5 Poin Hijau**) dan pelaporan otomatis ke log Dashboard Pengelola.

### 04 • Radar Pengalihan TPA & GPS Terdekat (`/peta`)
- **Deteksi Lokasi GPS & Rumus Haversine:** Mendeteksi koordinat GPS pengguna secara *real-time* dan menghitung jarak asli ke tiap titik mitra menggunakan rumus **Haversine**.
- **Visualisasi Rute & Kuota Harian Mitra:** Menampilkan garis rute (*Polyline*), status kuota kapasitas mitra bank sampah/kompos, serta **Auto-Reroute** menjauhi **TPA Regional Piyungan** dan titik yang hampir penuh.
- **Pencarian Bank Sampah Sekitar:** Mendukung pencarian lokasi pengelolaan sampah dan bank sampah di sekitar posisi pengguna melalui **OpenStreetMap Overpass API**.

### 05 • Dashboard Warga & Pengelola (`/dashboard`)
- **Pergantian Mode `Warga | Pengelola`:** Terintegrasi langsung dengan *toggle* di Navbar untuk beralih antara tampilan **Rapor Hijau** warga/siswa dan **Dashboard Pengelola • Kontribusi Masyarakat & Sekolah** berlayout 2 kolom.
- **Sidebar Admin 5 Menu:**
  1. **Ringkasan & Volume** — Grafik komposisi aliran sampah (Organik, Anorganik, Residu) dan klasemen kontribusi sekolah.
  2. **Log Aktivitas Scan** — Tabel pantauan *real-time* hasil scan dari `/scan` dan unggahan karya dari `/pameran` dengan filter cepat (`Semua Aktivitas`, `Scan AI`, `Unggah Karya`).
  3. **Kurasi Karya 3D** — Daftar seluruh karya yang lolos kurasi **Riva AI**.
  4. **Kuota Mitra & Kios** — Kontrol penyesuaian kuota kapasitas mitra Bantul yang tersinkron langsung ke `/peta`.
  5. **Data Uji & Ekspor CSV** — Ringkasan metrik dan ekspor seluruh log pemilahan serta unggahan karya ke file `laporan-pengelola-dauriva.csv`.

### 06 • Copilot AI "Riva" (`Tanya Riva`)
- Asisten AI mengambang yang tersedia di seluruh halaman aplikasi untuk konsultasi pemilahan sampah, tips membersihkan kemasan (*Audit Bilas 2x*), ide proyek *upcycling*, serta informasi kuota dan titik setor mitra terdekat.

---

## Kebijakan Insentif 100% Non-Tunai

DAURIVA tidak memiliki dompet uang tunai, saldo Rupiah, maupun transaksi tarik tunai. Seluruh insentif dirancang edukatif dan berkelanjutan melalui **Poin Hijau**, **Streak Pilah Harian**, **Rapor Hijau (`A+`–`B`)**, dan **Katalog Tukar Non-Tunai** (bibit tanaman, pupuk kompos, voucher kantin bebas plastik, serta sertifikat kontribusi lingkungan).

---

## Tech Stack

- **Framework & Bahasa:** Next.js App Router (`15.x`), React (`19`), TypeScript (`strict`)
- **Styling & Animasi:** Tailwind CSS (`v4`), Framer Motion, GSAP, Lenis, Lucide React
- **3D WebGL:** Three.js, `@react-three/fiber`, `@react-three/drei`
- **AI Engine:** Google Gemini API (`@google/genai`) dengan *smart deterministic fallback* agar seluruh alur tetap berjalan andal saat demo luring/tanpa kuota API
- **Peta & Geospasial:** Leaflet, OpenStreetMap Overpass API, perhitungan jarak Haversine
- **Persistensi & Backend:** State persisten lokal (`localStorage` sinkron lintas tab) & dukungan integrasi **Supabase**

---

## Cara Menjalankan Secara Lokal

### 1. Kloning & Instalasi Dependensi
```bash
npm install
```

### 2. Konfigurasi Environment Variable
Salin file `.env.example` menjadi `.env`:

```bash
# macOS / Linux
cp .env.example .env

# Windows PowerShell
Copy-Item .env.example .env
```

Isi `GEMINI_API_KEY` di file `.env` dengan API Key Google Gemini milik Anda (jangan pernah membagikan atau menyertakan API Key asli ke repositori):

```env
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-3.5-flash-lite
```

> **Catatan:** Tanpa `GEMINI_API_KEY` aktif pun, DAURIVA tetap dapat dijalankan sepenuhnya menggunakan mode simulasi deterministik bawaan.

### 3. Jalankan Server Pengembangan
```bash
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000) di browser.

### Perintah Verifikasi
```bash
npm run typecheck   # tsc --noEmit
npm run lint        # eslint .
npm run build       # next build
```

---

## Struktur Proyek

```text
src/
├── app/
│   ├── api/
│   │   ├── chat/route.ts             # Copilot AI "Riva" API
│   │   ├── generate-craft/route.ts   # Generator ide & langkah perakitan karya 3D
│   │   ├── health/route.ts           # Endpoint healthcheck aplikasi
│   │   ├── scan/route.ts             # Gemini Vision + Smart Fallback audit API
│   │   ├── scan/chat/route.ts        # Konsultasi kontekstual hasil scan
│   │   └── upcycle/route.ts          # Generator panduan daur ulang 3D
│   ├── dashboard/page.tsx            # Dashboard Warga & Pengelola (2-kolom)
│   ├── kreasi/page.tsx               # Halaman alias Studio & Galeri 3D
│   ├── pameran/page.tsx              # Pameran Virtual 3D & Kurasi Riva AI
│   ├── peta/page.tsx                 # Radar Pengalihan TPA & GPS Terdekat
│   ├── scan/page.tsx                 # Scan AI & Zero-Hardware Smart Bin Kiosk
│   ├── studio/page.tsx               # Studio Perakitan 3D Interaktif
│   ├── layout.tsx                    # Global providers, Navbar, RivaAssistant
│   └── page.tsx                      # Landing page DAURIVA
├── components/
│   ├── dashboard/                    # DashboardWorkspace, PengelolaDashboard, Chart, Modal
│   ├── kreasi/                       # UpcycleTutorial3D, Gallery3DScene, UploadCraftModal
│   ├── landing/                      # Section landing page & diorama 3D
│   ├── pameran/                      # PameranWorkspace
│   ├── peta/                         # BantulLeafletMap, PetaWorkspace
│   ├── scan/                         # ScanWorkspace
│   ├── studio/                       # StudioWorkspace, StudioAssembly3D
│   ├── shared/                       # Navbar, MobileBottomNav, MascotCapsule
│   └── RivaAssistant.tsx             # Copilot AI mengambang "Tanya Riva"
├── context/
│   ├── AppStateContext.tsx           # State persisten poin, log aktivitas, mitra, galeri
│   └── RoleContext.tsx               # Saklar peran global Warga | Pengelola
└── lib/
    ├── data/                         # Data lokasi Bantul, ide karya, preset scan, klasemen
    ├── utils/geo.ts                  # Kalkulasi Haversine & integrasi Overpass API
    └── types.ts                      # Definisi tipe TypeScript ketat
```
