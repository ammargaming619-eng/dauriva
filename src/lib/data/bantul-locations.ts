import type {
  BankSampahLocation,
  DiyRegion,
  LocationStatus,
  ValidationSource,
} from "@/lib/types";

export const DIY_REGIONS: DiyRegion[] = [
  "Kota Yogyakarta",
  "Sleman",
  "Bantul",
  "Kulon Progo",
  "Gunungkidul",
];

export const DIY_CENTER_COORDS = {
  lat: -7.875,
  lng: 110.426,
  zoom: 10,
  label: "Pusat Wilayah DIY",
} as const;

export const DIY_REGION_CENTERS: Record<
  DiyRegion,
  { lat: number; lng: number; zoom: number }
> = {
  "Kota Yogyakarta": { lat: -7.805, lng: 110.375, zoom: 13 },
  Sleman: { lat: -7.746, lng: 110.405, zoom: 12 },
  Bantul: { lat: -7.855, lng: 110.368, zoom: 12 },
  "Kulon Progo": { lat: -7.815, lng: 110.175, zoom: 12 },
  Gunungkidul: { lat: -7.972, lng: 110.607, zoom: 13 },
};

export const BANTUL_ORIGIN_COORDS = {
  lat: -7.8266,
  lng: 110.3788,
  label: "Titik Awal Wilayah DIY",
};

export function computeLocationCapacityState(
  currentLoadKg: number,
  maxCapacityKg: number,
  manualClosed = false,
  isPermanentClosed = false
): { capacityPercent: number; status: LocationStatus } {
  if (isPermanentClosed) {
    return { capacityPercent: 100, status: "ditutup" };
  }
  const safeMax = Math.max(1, maxCapacityKg);
  const safeLoad = Math.max(0, currentLoadKg);
  const capacityPercent = Math.min(
    100,
    Math.max(0, Math.round((safeLoad / safeMax) * 100))
  );

  if (manualClosed || capacityPercent >= 95) {
    return { capacityPercent, status: "penuh" };
  }
  if (capacityPercent >= 75) {
    return { capacityPercent, status: "hampir_penuh" };
  }
  return { capacityPercent, status: "tersedia" };
}

export function getStatusDisplayLabel(status: LocationStatus): string {
  if (status === "ditutup") return "Penuh / Ditutup";
  if (status === "penuh") return "Penuh";
  if (status === "hampir_penuh") return "Hampir Penuh";
  return "Tersedia";
}

export function formatValidationRelativeTime(
  iso: string | undefined,
  nowMs: number | null
): string {
  if (!iso || nowMs === null) return "Baru saja";
  const parsed = Date.parse(iso);
  if (Number.isNaN(parsed)) return "Baru saja";

  const diffSeconds = Math.max(0, Math.floor((nowMs - parsed) / 1000));
  if (diffSeconds < 60) return "Baru saja";
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes} mnt lalu`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours} jam lalu`;
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays} hari lalu`;
}

export function getValidationSourceLabel(
  source: ValidationSource | undefined,
  citizenReportCount = 0
): string {
  if (source === "pengelola") return "Terverifikasi Pengelola";
  if (source === "warga") {
    return citizenReportCount > 1
      ? `Laporan Warga (${citizenReportCount} konfirmasi)`
      : "Laporan Warga";
  }
  return "Baseline Resmi DIY";
}

export const TPA_PIYUNGAN_ZONE: BankSampahLocation = {
  id: "tpa-regional-piyungan",
  name: "TPA Regional Piyungan",
  district: "Sitimulyo, Piyungan",
  region: "Bantul",
  address: "Jl. Wonosari Km 14, Sitimulyo, Kec. Piyungan, Bantul",
  type: "tpa_tertutup",
  categoryLabel: "TPA Ditutup",
  facilityTypeLabel: "TPA",
  status: "ditutup",
  coordinates: { lat: -7.8689, lng: 110.4278 },
  capacityPercent: 100,
  maxCapacityKg: 10000,
  currentLoadKg: 10000,
  manualClosed: true,
  validationSource: "official",
  lastUpdatedIso: "2026-12-10T14:00:00Z",
  citizenReportCount: 0,
  distanceKm: 11.6,
  etaMinutes: 26,
  acceptedStreams: [],
  openHours: "Ditutup / Pembatasan Ketat",
  dailyDivertedKg: 0,
  note: "TPA Regional Piyungan dibatasi ketat. Alihkan sampah terpilah ke TPST, TPS3R, atau Bank Sampah aktif di 5 wilayah DIY.",
};

export const DIY_LOCATIONS: BankSampahLocation[] = [
  {
    id: "bsi-kota-yogyakarta",
    name: "Bank Sampah Induk (BSI) Kota Yogyakarta",
    district: "Sorosutan, Umbulharjo",
    region: "Kota Yogyakarta",
    address: "Jl. Tegalturi No. 45, Sorosutan, Umbulharjo, Kota Yogyakarta",
    type: "bank_sampah",
    categoryLabel: "Bank Sampah",
    facilityTypeLabel: "Bank Sampah Induk",
    status: "tersedia",
    coordinates: { lat: -7.8134, lng: 110.3761 },
    capacityPercent: 56,
    maxCapacityKg: 1500,
    currentLoadKg: 840,
    manualClosed: false,
    validationSource: "pengelola",
    lastUpdatedIso: "2026-12-10T14:55:00Z",
    citizenReportCount: 0,
    distanceKm: 1.5,
    etaMinutes: 5,
    acceptedStreams: ["anorganik"],
    openHours: "08.00 – 16.00 WIB",
    dailyDivertedKg: 840,
    note: "Menerima botol PET bersih, kardus kering, kertas arsip sekolah, kaca, dan kaleng aluminium.",
  },
  {
    id: "tps3r-nitikan",
    name: "TPS3R Nitikan",
    district: "Nitikan, Umbulharjo",
    region: "Kota Yogyakarta",
    address: "Jl. Sorogenen, Nitikan, Kec. Umbulharjo, Kota Yogyakarta",
    type: "tps3r",
    categoryLabel: "Mitra Kompos & Maggot",
    facilityTypeLabel: "TPS3R",
    status: "hampir_penuh",
    coordinates: { lat: -7.8266, lng: 110.3788 },
    capacityPercent: 82,
    maxCapacityKg: 2500,
    currentLoadKg: 2050,
    manualClosed: false,
    validationSource: "pengelola",
    lastUpdatedIso: "2026-12-10T14:50:00Z",
    citizenReportCount: 1,
    distanceKm: 0.4,
    etaMinutes: 2,
    acceptedStreams: ["organik", "anorganik"],
    openHours: "07.00 – 16.00 WIB",
    dailyDivertedKg: 2050,
    note: "Pengolahan organik terpadu & pemilahan anorganik Kota Yogyakarta.",
  },
  {
    id: "depo-mandala-krida",
    name: "Depo Mandala Krida",
    district: "Semaki, Umbulharjo",
    region: "Kota Yogyakarta",
    address: "Kawasan Mandala Krida, Semaki, Kec. Umbulharjo, Kota Yogyakarta",
    type: "tps3r",
    categoryLabel: "Mitra Kompos & Maggot",
    facilityTypeLabel: "Depo",
    status: "penuh",
    coordinates: { lat: -7.7959, lng: 110.3847 },
    capacityPercent: 97,
    maxCapacityKg: 2000,
    currentLoadKg: 1940,
    manualClosed: false,
    validationSource: "warga",
    lastUpdatedIso: "2026-12-10T15:02:00Z",
    citizenReportCount: 3,
    distanceKm: 3.5,
    etaMinutes: 10,
    acceptedStreams: ["organik", "anorganik", "residu"],
    openHours: "06.00 – 15.00 WIB",
    dailyDivertedKg: 1940,
    note: "Kapasitas harian mencapai 97% (Penuh). Sistem otomatis mengarahkan ke BSI Kota Yogyakarta.",
  },
  {
    id: "tpst-tamanmartani",
    name: "TPST Tamanmartani (Kalasan)",
    district: "Tamanmartani, Kalasan",
    region: "Sleman",
    address: "Tamanmartani, Kec. Kalasan, Kabupaten Sleman",
    type: "tps3r",
    categoryLabel: "Mitra Kompos & Maggot",
    facilityTypeLabel: "TPST",
    status: "tersedia",
    coordinates: { lat: -7.7426, lng: 110.4712 },
    capacityPercent: 58,
    maxCapacityKg: 4000,
    currentLoadKg: 2320,
    manualClosed: false,
    validationSource: "pengelola",
    lastUpdatedIso: "2026-12-10T14:48:00Z",
    citizenReportCount: 0,
    distanceKm: 13.8,
    etaMinutes: 30,
    acceptedStreams: ["organik", "anorganik"],
    openHours: "07.00 – 17.00 WIB",
    dailyDivertedKg: 2320,
    note: "TPST regional Sleman timur dengan kapasitas olah kompos, RDF, dan bank sampah terpadu.",
  },
  {
    id: "tps3r-sinduadi",
    name: "TPS3R Sinduadi (Mlati)",
    district: "Sinduadi, Mlati",
    region: "Sleman",
    address: "Sinduadi, Kec. Mlati, Kabupaten Sleman",
    type: "tps3r",
    categoryLabel: "Mitra Kompos & Maggot",
    facilityTypeLabel: "TPS3R",
    status: "hampir_penuh",
    coordinates: { lat: -7.7524, lng: 110.3652 },
    capacityPercent: 82,
    maxCapacityKg: 1800,
    currentLoadKg: 1476,
    manualClosed: false,
    validationSource: "pengelola",
    lastUpdatedIso: "2026-12-10T14:42:00Z",
    citizenReportCount: 1,
    distanceKm: 8.4,
    etaMinutes: 20,
    acceptedStreams: ["organik", "anorganik"],
    openHours: "07.30 – 15.30 WIB",
    dailyDivertedKg: 1476,
    note: "Titik pemilahan kawasan perkotaan Sleman selatan. Kapasitas mendekati batas sore.",
  },
  {
    id: "tps3r-minomartani",
    name: "TPS3R Minomartani (Ngaglik)",
    district: "Minomartani, Ngaglik",
    region: "Sleman",
    address: "Perum Minomartani, Kec. Ngaglik, Kabupaten Sleman",
    type: "bank_sampah",
    categoryLabel: "Bank Sampah",
    facilityTypeLabel: "TPS3R",
    status: "tersedia",
    coordinates: { lat: -7.7438, lng: 110.4052 },
    capacityPercent: 45,
    maxCapacityKg: 1600,
    currentLoadKg: 720,
    manualClosed: false,
    validationSource: "pengelola",
    lastUpdatedIso: "2026-12-10T14:58:00Z",
    citizenReportCount: 0,
    distanceKm: 9.6,
    etaMinutes: 22,
    acceptedStreams: ["anorganik", "organik"],
    openHours: "08.00 – 16.00 WIB",
    dailyDivertedKg: 720,
    note: "Kapasitas longgar untuk setoran botol PET bersih, kardus, dan sampah organik rumah tangga.",
  },
  {
    id: "tpst-modalan",
    name: "TPST Modalan (Banguntapan)",
    district: "Modalan, Banguntapan",
    region: "Bantul",
    address: "Modalan, Banguntapan, Kec. Banguntapan, Bantul",
    type: "tps3r",
    categoryLabel: "Mitra Kompos & Maggot",
    facilityTypeLabel: "TPST",
    status: "tersedia",
    coordinates: { lat: -7.8124, lng: 110.4071 },
    capacityPercent: 64,
    maxCapacityKg: 3500,
    currentLoadKg: 2240,
    manualClosed: false,
    validationSource: "pengelola",
    lastUpdatedIso: "2026-12-10T14:53:00Z",
    citizenReportCount: 0,
    distanceKm: 3.5,
    etaMinutes: 10,
    acceptedStreams: ["organik", "anorganik"],
    openHours: "07.00 – 16.30 WIB",
    dailyDivertedKg: 2240,
    note: "TPST penyangga strategis Bantul timur untuk pengalihan langsung dari TPA Piyungan.",
  },
  {
    id: "tps3r-panggungharjo",
    name: "TPS3R Panggungharjo (Sewon)",
    district: "Panggungharjo, Sewon",
    region: "Bantul",
    address: "Jl. Ali Maksum, Panggungharjo, Kec. Sewon, Bantul",
    type: "tps3r",
    categoryLabel: "Mitra Kompos & Maggot",
    facilityTypeLabel: "TPS3R",
    status: "tersedia",
    coordinates: { lat: -7.8435, lng: 110.369 },
    capacityPercent: 58,
    maxCapacityKg: 2200,
    currentLoadKg: 1276,
    manualClosed: false,
    validationSource: "pengelola",
    lastUpdatedIso: "2026-12-10T14:57:00Z",
    citizenReportCount: 0,
    distanceKm: 2.2,
    etaMinutes: 7,
    acceptedStreams: ["organik", "anorganik"],
    openHours: "07.00 – 16.00 WIB",
    dailyDivertedKg: 1276,
    note: "Unit olah kompos, maggot BSF, dan pemilahan anorganik terpadu Desa Panggungharjo.",
  },
  {
    id: "bsi-bantul",
    name: "Bank Sampah Induk Bantul",
    district: "Badegan, Bantul",
    region: "Bantul",
    address: "Dusun Badegan RT 02, Bantul, Kec. Bantul",
    type: "bank_sampah",
    categoryLabel: "Bank Sampah",
    facilityTypeLabel: "Bank Sampah Induk",
    status: "tersedia",
    coordinates: { lat: -7.8878, lng: 110.3394 },
    capacityPercent: 62,
    maxCapacityKg: 1500,
    currentLoadKg: 930,
    manualClosed: false,
    validationSource: "pengelola",
    lastUpdatedIso: "2026-12-10T14:52:00Z",
    citizenReportCount: 0,
    distanceKm: 8.1,
    etaMinutes: 20,
    acceptedStreams: ["anorganik"],
    openHours: "08.00 – 15.00 WIB",
    dailyDivertedKg: 930,
    note: "Menerima botol PET bersih, kardus kering, kertas HVS sekolah Adiwiyata, dan kaleng.",
  },
  {
    id: "tpa-banyuroto",
    name: "TPA Banyuroto (Nanggulan)",
    district: "Banyuroto, Nanggulan",
    region: "Kulon Progo",
    address: "Banyuroto, Kec. Nanggulan, Kabupaten Kulon Progo",
    type: "tps3r",
    categoryLabel: "Mitra Kompos & Maggot",
    facilityTypeLabel: "TPA",
    status: "hampir_penuh",
    coordinates: { lat: -7.7689, lng: 110.1931 },
    capacityPercent: 81,
    maxCapacityKg: 5000,
    currentLoadKg: 4050,
    manualClosed: false,
    validationSource: "official",
    lastUpdatedIso: "2026-12-10T14:30:00Z",
    citizenReportCount: 0,
    distanceKm: 21.4,
    etaMinutes: 46,
    acceptedStreams: ["organik", "anorganik", "residu"],
    openHours: "07.00 – 16.00 WIB",
    dailyDivertedKg: 4050,
    note: "Fasilitas pengolahan terpadu wilayah Kulon Progo bagian utara dan tengah.",
  },
  {
    id: "bsu-wates",
    name: "Bank Sampah Unit Wates",
    district: "Wates, Kulon Progo",
    region: "Kulon Progo",
    address: "Jl. Perwakilan, Wates, Kec. Wates, Kabupaten Kulon Progo",
    type: "bank_sampah",
    categoryLabel: "Bank Sampah",
    facilityTypeLabel: "Bank Sampah Unit",
    status: "tersedia",
    coordinates: { lat: -7.8576, lng: 110.1604 },
    capacityPercent: 42,
    maxCapacityKg: 1000,
    currentLoadKg: 420,
    manualClosed: false,
    validationSource: "pengelola",
    lastUpdatedIso: "2026-12-10T14:56:00Z",
    citizenReportCount: 0,
    distanceKm: 24.3,
    etaMinutes: 52,
    acceptedStreams: ["anorganik"],
    openHours: "08.00 – 15.00 WIB",
    dailyDivertedKg: 420,
    note: "Titik setor anorganik bersih komunitas & sekolah area Wates dan sekitarnya.",
  },
  {
    id: "tpa-wukirsari",
    name: "TPA Wukirsari (Baleharjo)",
    district: "Baleharjo, Wonosari",
    region: "Gunungkidul",
    address: "Baleharjo, Kec. Wonosari, Kabupaten Gunungkidul",
    type: "tps3r",
    categoryLabel: "Mitra Kompos & Maggot",
    facilityTypeLabel: "TPA",
    status: "tersedia",
    coordinates: { lat: -7.9776, lng: 110.6122 },
    capacityPercent: 72,
    maxCapacityKg: 4500,
    currentLoadKg: 3240,
    manualClosed: false,
    validationSource: "official",
    lastUpdatedIso: "2026-12-10T14:35:00Z",
    citizenReportCount: 0,
    distanceKm: 30.7,
    etaMinutes: 64,
    acceptedStreams: ["organik", "anorganik", "residu"],
    openHours: "07.00 – 16.00 WIB",
    dailyDivertedKg: 3240,
    note: "Pusat pengolahan sampah terpadu dan komposting skala kabupaten Gunungkidul.",
  },
  {
    id: "bsi-wonosari",
    name: "Bank Sampah Induk Wonosari",
    district: "Wonosari, Gunungkidul",
    region: "Gunungkidul",
    address: "Jl. Brigjen Katamso, Wonosari, Kabupaten Gunungkidul",
    type: "bank_sampah",
    categoryLabel: "Bank Sampah",
    facilityTypeLabel: "Bank Sampah Induk",
    status: "tersedia",
    coordinates: { lat: -7.9665, lng: 110.6025 },
    capacityPercent: 45,
    maxCapacityKg: 1200,
    currentLoadKg: 540,
    manualClosed: false,
    validationSource: "pengelola",
    lastUpdatedIso: "2026-12-10T14:54:00Z",
    citizenReportCount: 0,
    distanceKm: 29.1,
    etaMinutes: 60,
    acceptedStreams: ["anorganik"],
    openHours: "08.00 – 15.30 WIB",
    dailyDivertedKg: 540,
    note: "Bank sampah induk kabupaten Gunungkidul untuk setoran botol PET, kardus, dan logam.",
  },
  TPA_PIYUNGAN_ZONE,
];

export const BANTUL_LOCATIONS: BankSampahLocation[] = DIY_LOCATIONS;
