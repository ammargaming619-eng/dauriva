import type { BankSampahLocation } from "@/lib/types";

export const DEFAULT_DIY_FALLBACK = {
  lat: -7.8266,
  lng: 110.3788,
  label: "Kota Yogyakarta / DIY (Default)",
} as const;

export const DEFAULT_BANTUL_FALLBACK = DEFAULT_DIY_FALLBACK;

const EARTH_RADIUS_KM = 6371;

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

/**
 * Menghitung jarak permukaan bumi (km) antara dua koordinat menggunakan rumus Haversine.
 */
export function calculateDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const rawKm = EARTH_RADIUS_KM * c;
  return Math.round(rawKm * 10) / 10;
}

/**
 * Format jarak dengan koma desimal Indonesia (contoh: "1,3 km").
 */
export function formatDistanceId(km: number): string {
  const safe = Number.isFinite(km) ? Math.max(0.1, Math.round(km * 10) / 10) : 0.1;
  return `${safe.toFixed(1).replace(".", ",")} km`;
}

/**
 * Estimasi waktu tempuh dalam kota (kecepatan rata-rata ±22 km/jam).
 */
export function estimateEtaMinutes(distanceKm: number): number {
  if (!Number.isFinite(distanceKm) || distanceKm <= 0) return 2;
  return Math.max(2, Math.round((distanceKm / 22) * 60));
}

/**
 * Mengecek apakah koordinat berada di cakupan wilayah DIY & Bantul.
 */
export function isWithinDIYRegion(lat: number, lng: number): boolean {
  return lat >= -8.25 && lat <= -7.5 && lng >= 109.95 && lng <= 110.9;
}

/**
 * Titik cadangan lokal di sekitar koordinat luar DIY jika Overpass API kosong atau rate-limited.
 */
export function buildLocalFallbackLocations(
  lat: number,
  lng: number
): BankSampahLocation[] {
  const bsCoords = { lat: lat + 0.0068, lng: lng + 0.0045 };
  const tpsCoords = { lat: lat - 0.0115, lng: lng + 0.0092 };
  const tpaCoords = { lat: lat + 0.0285, lng: lng - 0.0245 };

  const bsDist = calculateDistanceKm(lat, lng, bsCoords.lat, bsCoords.lng);
  const tpsDist = calculateDistanceKm(lat, lng, tpsCoords.lat, tpsCoords.lng);
  const tpaDist = calculateDistanceKm(lat, lng, tpaCoords.lat, tpaCoords.lng);

  return [
    {
      id: "osm-fallback-bank-sampah",
      name: "Bank Sampah Mitra Sekitar",
      district: "Radius 1 km dari Lokasimu",
      address: "Titik setor anorganik terdekat (Simulasi Radius Lokal)",
      type: "bank_sampah",
      categoryLabel: "Bank Sampah",
      status: "tersedia",
      coordinates: bsCoords,
      capacityPercent: 48,
      distanceKm: bsDist,
      etaMinutes: estimateEtaMinutes(bsDist),
      acceptedStreams: ["anorganik"],
      openHours: "08.00 – 16.00",
      dailyDivertedKg: 380,
      note: "Menerima botol PET bersih, kardus kering, kertas, dan kaleng aluminium.",
    },
    {
      id: "osm-fallback-tps3r",
      name: "Mitra Kompos & TPS3R Terdekat",
      district: "Radius 2 km dari Lokasimu",
      address: "Unit olah organik & pemilahan terpadu sekitar",
      type: "tps3r",
      categoryLabel: "Mitra Kompos & Maggot",
      status: "tersedia",
      coordinates: tpsCoords,
      capacityPercent: 62,
      distanceKm: tpsDist,
      etaMinutes: estimateEtaMinutes(tpsDist),
      acceptedStreams: ["organik", "anorganik"],
      openHours: "07.00 – 16.00",
      dailyDivertedKg: 740,
      note: "Mengolah sisa organik menjadi kompos dan menampung residu terpilah.",
    },
    {
      id: "osm-fallback-tpa-penuh",
      name: "TPA Regional Zona Penuh",
      district: "Zona Pengalihan TPA",
      address: "Pembatasan beban angkut ke TPA lokal",
      type: "tpa_tertutup",
      categoryLabel: "TPA Ditutup",
      status: "ditutup",
      coordinates: tpaCoords,
      capacityPercent: 100,
      distanceKm: tpaDist,
      etaMinutes: estimateEtaMinutes(tpaDist),
      acceptedStreams: [],
      openHours: "Ditutup / Dialihkan",
      dailyDivertedKg: 0,
      note: "Zona TPA penuh. Alihkan ke Bank Sampah atau Mitra Kompos terdekat.",
    },
  ];
}

interface OverpassElement {
  type: "node" | "way" | "relation";
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

/**
 * Mengambil titik pengelolaan sampah dari OpenStreetMap Overpass API untuk lokasi di luar DIY.
 */
export async function fetchOverpassWasteLocations(
  lat: number,
  lng: number,
  radiusMeters = 8000
): Promise<{ locations: BankSampahLocation[]; fromFallback: boolean }> {
  const query = `
    [out:json][timeout:8];
    (
      node["amenity"~"^(recycling|waste_transfer_station)$"](around:${radiusMeters},${lat},${lng});
      way["amenity"~"^(recycling|waste_transfer_station)$"](around:${radiusMeters},${lat},${lng});
    );
    out center 20;
  `.trim();

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);

  try {
    const res = await fetch("https://overpass-api.de/api/interpreter", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
      },
      body: `data=${encodeURIComponent(query)}`,
      signal: controller.signal,
    });

    if (!res.ok) {
      return { locations: buildLocalFallbackLocations(lat, lng), fromFallback: true };
    }

    const data = (await res.json()) as { elements?: OverpassElement[] };
    const elements = data.elements ?? [];
    const mapped: BankSampahLocation[] = [];

    for (const el of elements) {
      const elLat = el.lat ?? el.center?.lat;
      const elLng = el.lon ?? el.center?.lon;
      if (typeof elLat !== "number" || typeof elLng !== "number") continue;

      const tags = el.tags ?? {};
      const amenity = tags.amenity ?? "recycling";
      const isTransfer = amenity === "waste_transfer_station";
      const distKm = calculateDistanceKm(lat, lng, elLat, elLng);
      const deterministicCapacity = 35 + ((el.id * 17) % 46); // 35% - 80%
      const name =
        tags.name ||
        tags["name:id"] ||
        tags.operator ||
        (isTransfer ? `TPS3R / Transfer #${el.id % 1000}` : `Titik Daur Ulang #${el.id % 1000}`);
      const district =
        tags["addr:suburb"] ||
        tags["addr:city"] ||
        tags["addr:street"] ||
        "OpenStreetMap Sekitar";

      mapped.push({
        id: `osm-${el.type}-${el.id}`,
        name,
        district,
        address: tags["addr:full"] || tags["addr:street"] || "Data OpenStreetMap Overpass API",
        type: isTransfer ? "tps3r" : "bank_sampah",
        categoryLabel: isTransfer ? "Mitra Kompos & Maggot" : "Bank Sampah",
        status: deterministicCapacity >= 95 ? "penuh" : deterministicCapacity >= 75 ? "hampir_penuh" : "tersedia",
        coordinates: { lat: elLat, lng: elLng },
        capacityPercent: deterministicCapacity,
        maxCapacityKg: isTransfer ? 2000 : 1200,
        currentLoadKg: Math.round(((isTransfer ? 2000 : 1200) * deterministicCapacity) / 100),
        validationSource: "official",
        distanceKm: distKm,
        etaMinutes: estimateEtaMinutes(distKm),
        acceptedStreams: isTransfer ? ["organik", "anorganik"] : ["anorganik"],
        openHours: tags.opening_hours || "08.00 – 16.00",
        dailyDivertedKg: 350 + ((el.id * 29) % 450),
        note: isTransfer
          ? "Titik alih/kompos terdeteksi via OpenStreetMap Overpass API."
          : "Titik daur ulang terdeteksi via OpenStreetMap Overpass API.",
      });
    }

    if (mapped.length === 0) {
      return { locations: buildLocalFallbackLocations(lat, lng), fromFallback: true };
    }

    const sorted = mapped.sort((a, b) => a.distanceKm - b.distanceKm);
    return { locations: sorted, fromFallback: false };
  } catch {
    return { locations: buildLocalFallbackLocations(lat, lng), fromFallback: true };
  } finally {
    clearTimeout(timer);
  }
}
