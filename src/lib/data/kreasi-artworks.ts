import type { KreasiArtwork, KreasiWasteType } from "@/lib/types";

export const DIY_STEP_TEMPLATES: Record<
  KreasiWasteType,
  [string, string, string]
> = {
  "Botol PET": [
    "Bilas botol PET hingga bersih dan potong bagian tengah menjadi dua bagian simetris.",
    "Buat lubang ventilasi & sumbu kain flanel pada tutup botol untuk aliran kapiler air.",
    "Balik bagian atas botol ke penampung bawah, isi media tanam, dan siap tanam.",
  ],
  Kardus: [
    "Ukur dan potong lembaran kardus kering menjadi sekat-sekat kompartemen ukuran seragam.",
    "Rangkai slot pengunci antar sekat tanpa lem berlebih lalu lapisi tepi dengan kertas kraft.",
    "Pasang alas ganda agar kokoh menahan buku, alat tulis, atau perangkat belajar.",
  ],
  "Plastik Kemasan": [
    "Cuci bersih bungkus kemasan kering, buang bagian ujung, dan gunting menjadi pita selebar 3 cm.",
    "Lipat setiap pita menjadi modul anyaman saling kunci hingga membentuk lembaran kuat.",
    "Satukan sisi samping menjadi badan tas dan pasang tali pegangan dari kepangan plastik.",
  ],
  Organik: [
    "Siapkan keranjang berlubang dengan lapisan kardus kering di dinding untuk sirkulasi udara.",
    "Masukkan bantalan sekam/kompos awal lalu tambahkan cacahan sisa sayur & daun kering.",
    "Aduk ringan tiap 3 hari hingga menjadi kompos matang bebas bau untuk taman sekolah.",
  ],
  "Botol Kaca": [
    "Rendam botol kaca dalam air hangat untuk melepas label kertas hingga permukaan bening.",
    "Bersihkan bagian dalam dan pasang rangkaian lampu LED hemat daya bertenaga USB.",
    "Tutup leher botol dengan penyangga kayu daur ulang sebagai lampu meja belajar.",
  ],
};

export const INITIAL_KREASI_ARTWORKS: KreasiArtwork[] = [
  {
    id: "kreasi-pot-hidroponik",
    title: "Pot Hidroponik Botol PET",
    creator: "Nadia Putri",
    schoolOrClass: "XI RPL 1 • SMKN 1 Bantul",
    wasteType: "Botol PET",
    savedKg: 1.2,
    appreciationPoints: 45,
    imageDataUrl: "/images/studio-olah-pet-pot.png",
    presetVariant: "hydroponic",
    steps: DIY_STEP_TEMPLATES["Botol PET"],
  },
  {
    id: "kreasi-organizer-kardus",
    title: "Organizer Meja Kardus",
    creator: "Dimas Pratama",
    schoolOrClass: "X DKV 2 • SMAN 1 Bantul",
    wasteType: "Kardus",
    savedKg: 0.9,
    appreciationPoints: 35,
    presetVariant: "organizer",
    steps: DIY_STEP_TEMPLATES["Kardus"],
  },
  {
    id: "kreasi-tas-anyaman",
    title: "Tas Anyaman Plastik",
    creator: "Siti Rahmawati",
    schoolOrClass: "Bank Sampah Sewon",
    wasteType: "Plastik Kemasan",
    savedKg: 1.2,
    appreciationPoints: 60,
    presetVariant: "woven-bag",
    steps: DIY_STEP_TEMPLATES["Plastik Kemasan"],
  },
  {
    id: "kreasi-komposter-takakura",
    title: "Komposter Takakura Sekolah",
    creator: "Tim Adiwiyata 9B",
    schoolOrClass: "SMPN 1 Sewon",
    wasteType: "Organik",
    savedKg: 4.5,
    appreciationPoints: 50,
    presetVariant: "composter",
    steps: DIY_STEP_TEMPLATES["Organik"],
  },
  {
    id: "kreasi-lampu-kaca",
    title: "Lampu Meja Botol Kaca",
    creator: "Raka Mahendra",
    schoolOrClass: "XI TKJ 1 • SMKN 1 Bantul",
    wasteType: "Botol Kaca",
    savedKg: 1.6,
    appreciationPoints: 30,
    presetVariant: "glass-lamp",
    steps: DIY_STEP_TEMPLATES["Botol Kaca"],
  },
];
