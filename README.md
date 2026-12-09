# PilahCerdas — AI Waste Diversion & Sekolah Adiwiyata (PLAITHON 2026)

**Kompetisi:** PLAITHON 2026 — Sub-Tema 1 (Pengelolaan Sampah & Inovasi Daur Ulang)  
**Wilayah Studi Kasus:** Kabupaten Bantul / DI Yogyakarta & Lingkungan Sekolah Adiwiyata  
**Tim Pengembang:** Tim Pengembang RPL SMKN 1 Bantul  

**PilahCerdas** adalah aplikasi web *full-stack* **100% *software-driven*** (tanpa hardware, tanpa sensor fisik, tanpa IoT) yang membantu warga dan pelajar Kabupaten Bantul memutus rantai sampah tercampur dari sumbernya—mulai dari audit foto sampah campuran dengan deteksi kontaminasi noda/minyak, pengalihan rute Bank Sampah/TPS3R menjauhi zona merah **TPA Regional Piyungan**, panduan perakitan daur ulang **3D** interaktif, hingga **Rapor Hijau Adiwiyata** berbasis insentif **100% non-tunai**.

---

## 1. Arsitektur Sistem (100% Software-Driven)

```
┌─────────────────────────────────────────────────────────────────────────┐
│                    Next.js 15 App Router (React 19 + TS)                │
│                                                                         │
│  / (Landing) ──▶ /scan (AR-HUD & Kios) ──▶ /peta (Leaflet + OSRM)       │
│                        │                           ▲                    │
│                        ▼                           │ Auto-Reroute (>85%)│
│                  /kreasi (Olah 3D & Pameran 3D) ──▶ /dashboard (Rapor)  │
└───────────────┬──────────────────────┬───────────────────────┬──────────┘
                │                      │                       │
                ▼                      ▼                       ▼
     POST /api/scan        POST /api/scan/chat       POST /api/upcycle
   ┌─────────────────────────────────────────────────────────────────────┐
   │  Official @google/genai SDK (model: gemini-4-hydrogen, JSON Schema) │
   │  + Smart Deterministic Offline Fallback (100% Stage-Safe)           │
   └─────────────────────────────────────────────────────────────────────┘
```

### Stack Teknologi Utama
- **Framework:** Next.js `15.5.29` (App Router), React `19`, TypeScript (`strict: true`, `noUncheckedIndexedAccess: true`)
- **UI & Motion:** Tailwind CSS v4, Framer Motion (`useScroll`, `useTransform`, `layoutId`), Lucide React
- **AI Engine:** `@google/genai` (`gemini-4-hydrogen` via Interactions API + Structured JSON Output) dengan fallback simulasi cerdas deterministik
- **Geospasial:** Leaflet (`ssr: false`) + OpenStreetMap monokrom + OSRM routing & logika *Auto-Reroute* kapasitas `>= 85%`
- **3D WebGL:** Three.js + `@react-three/fiber` + `@react-three/drei` (Studio Tutorial Prosedural 3D + Pameran Museum *White-Cube* 3D)
- **Visualisasi Data:** Recharts (grafik komposisi Organik, Anorganik, Residu mingguan)

---

## 2. Alur Kerja Autonomous Waste Diversion Agent

1. **Multi-Object Vision & Contamination Audit (`/scan` & `/api/scan`):**
   - Menganalisis foto kamera/unggah atau 3 preset sampel uji (*Sampah Campuran Kantin*, *Botol PET Bersih*, *Kardus Berminyak*).
   - Mengembalikan koordinat *bounding box* AR (`[ymin, xmin, ymax, xmax]`), kategori (`organik` | `anorganik` | `residu`), status kelayakan (`lolos` | `perlu_bilas` | `terkontaminasi`), dan log berpikir agen bertahap (`agent_steps`).
   - Memanggil rekomendasi otomatis:
     - `route_to_drop_point` $\rightarrow$ mencocokkan dengan Bank Sampah / Mitra Kompos Bantul yang kapasitasnya masih di bawah 85%.
     - `suggest_3d_upcycle` $\rightarrow$ menyarankan proyek daur ulang di `/kreasi` apabila terdeteksi anorganik utuh.
     - `kiosk_voice_instruction` $\rightarrow$ memutar instruksi suara Bahasa Indonesia (`window.speechSynthesis`) dan menampilkan **Dynamic QR Code** sekali pakai (60 detik) pada **Mode Kios Smart Bin**.

2. **AI Auto-Match Studio Olah 3D (`/kreasi` & `/api/upcycle`):**
   - Membaca daftar bahan layak olah terakhir dari `/scan` (atau input manual / *quick chips*) lalu menghasilkan rencana tutorial 3D terstruktur dengan sorotan bagian 3D otomatis per langkah (`Pot Hidroponik Botol PET`, `Organizer Meja Kardus`, `Celengan Kaleng`, `Modul Ecobrick Saset`).
   - Karya yang selesai maupun diunggah via modal **`Unggah Karya`** langsung masuk ke ruang **Pameran Virtual 3D** dan **Galeri Komunitas**.

---

## 3. Aturan Bisnis Ketat (100% Non-Tunai)

PilahCerdas **tidak memiliki** dompet uang tunai, saldo Rupiah (`Rp`), maupun fitur tarik saldo. Seluruh insentif menggunakan:
- **Poin Hijau:** Diperoleh dari hasil pindai bersih (item residu terkontaminasi bernilai `0 Poin`), rencana setor di `/peta`, penyelesaian panduan `/kreasi`, dan apresiasi karya.
- **Streak Pilah Harian & Rapor Hijau (`A+`–`B`):** Mendukung evaluasi **Sekolah Adiwiyata** di Kabupaten Bantul.
- **Katalog Penukaran Non-Tunai:** Penukaran Poin Hijau hanya untuk bibit tanaman, pupuk kompos TPS3R, voucher kantin sehat bebas plastik, dan sertifikat digital Adiwiyata.

---

## 4. Cara Instalasi & Menjalankan Secara Lokal

```bash
# 1. Install dependencies
npm install

# 2. (Opsional) Tambahkan API key Gemini di .env.local untuk mode live vision
# Tanpa file ini, aplikasi otomatis menggunakan Smart Deterministic Fallback
echo GEMINI_API_KEY=your_key_here > .env.local

# 3. Jalankan server pengembangan
npm run dev
```

Buka `http://localhost:3000` di browser.

### Perintah Verifikasi Produksi
```bash
npm run typecheck   # npx tsc --noEmit
npm run lint        # eslint .
npm run build       # next build
```

---

## 5. Struktur Folder

```text
src/
├── app/
│   ├── api/
│   │   ├── health/route.ts       # Healthcheck endpoint
│   │   ├── scan/route.ts         # Gemini Vision + Smart Fallback audit API
│   │   ├── scan/chat/route.ts    # Chat Tanya Maskot (Lumi) API
│   │   └── upcycle/route.ts      # AI Auto-Match 3D Tutorial Generator API
│   ├── dashboard/page.tsx        # Dual-View Rapor Hijau & Admin Pengelola
│   ├── kreasi/page.tsx           # Olah 3D + Pameran Virtual 3D + Galeri
│   ├── peta/page.tsx             # Geo-Diversion Map Bantul & Auto-Reroute
│   ├── scan/page.tsx             # AR-HUD Pemindai AI & Mode Kios Smart Bin
│   ├── layout.tsx                # Global Providers, Navbar, MobileBottomNav
│   └── page.tsx                  # Landing Page (4 Section Scrollytelling)
├── components/
│   ├── dashboard/                # DashboardWorkspace, Recharts, NonCashCatalog
│   ├── kreasi/                   # UpcycleTutorial3D, Gallery3DScene, UploadModal
│   ├── landing/                  # HeroSection, ScrollMorphSection, ZigZag, Bento
│   ├── peta/                     # BantulLeafletMap, PetaWorkspace
│   ├── scan/                     # ScanWorkspace (AR-HUD, Kiosk QR, Chat)
│   └── shared/                   # MascotCapsule SVG, Navbar, MobileBottomNav
├── context/
│   ├── AppStateContext.tsx       # Sinkronisasi Poin, Lokasi Bantul & Galeri
│   └── RoleContext.tsx           # Saklar peran global Warga | Pengelola
└── lib/
    ├── data/                     # Data Bantul, Kategori, Leaderboard, Presets
    ├── types.ts                  # Kontrak TypeScript strict
    └── utils.ts                  # Formatter & Tailwind cn()
```
