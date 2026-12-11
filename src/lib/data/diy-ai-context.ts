import { DIY_LOCATIONS, getStatusDisplayLabel } from "@/lib/data/bantul-locations";
import type {
  BankSampahLocation,
  DiyRegion,
  LocationCapacitySummary,
  WasteStream,
} from "@/lib/types";

export function toLocationCapacitySummaries(
  locations: BankSampahLocation[] = DIY_LOCATIONS
): LocationCapacitySummary[] {
  return locations
    .filter((loc) => loc.type !== "tpa_tertutup")
    .map((loc) => ({
      id: loc.id,
      name: loc.name,
      region: loc.region ?? "Bantul",
      facilityTypeLabel: loc.facilityTypeLabel ?? loc.categoryLabel,
      status: loc.status,
      capacityPercent: loc.capacityPercent,
      currentLoadKg:
        loc.currentLoadKg ??
        Math.round(((loc.maxCapacityKg ?? 1500) * loc.capacityPercent) / 100),
      maxCapacityKg: loc.maxCapacityKg ?? 1500,
      acceptedStreams: loc.acceptedStreams,
      district: loc.district,
    }));
}

export function formatDiyLocationsPromptContext(
  summaries?: LocationCapacitySummary[] | null
): string {
  const list =
    summaries && summaries.length > 0
      ? summaries
      : toLocationCapacitySummaries(DIY_LOCATIONS);

  const lines = list.map(
    (loc) =>
      `- [${loc.region}] ${loc.name} (${loc.facilityTypeLabel}, ${loc.district}): status=${getStatusDisplayLabel(loc.status)} (${loc.capacityPercent}%, ${loc.currentLoadKg}/${loc.maxCapacityKg} kg), terima=${loc.acceptedStreams.join("/")}`
  );

  return [
    "Data status kapasitas lokasi setor aktif se-DIY (Kota Yogyakarta, Sleman, Bantul, Kulon Progo, Gunungkidul):",
    ...lines,
    "- [Bantul] TPA Regional Piyungan: status=Penuh / Ditutup Ketat (dialihkan otomatis).",
  ].join("\n");
}

function detectRegionFromQuery(q: string): DiyRegion | null {
  if (q.includes("sleman") || q.includes("kalasan") || q.includes("mlati") || q.includes("ngaglik")) {
    return "Sleman";
  }
  if (q.includes("jogja") || q.includes("yogyakarta") || q.includes("nitikan") || q.includes("mandala")) {
    return "Kota Yogyakarta";
  }
  if (q.includes("kulon progo") || q.includes("kulonprogo") || q.includes("wates") || q.includes("banyuroto")) {
    return "Kulon Progo";
  }
  if (q.includes("gunungkidul") || q.includes("gunung kidul") || q.includes("wonosari") || q.includes("wukirsari")) {
    return "Gunungkidul";
  }
  if (q.includes("bantul") || q.includes("sewon") || q.includes("banguntapan") || q.includes("panggungharjo")) {
    return "Bantul";
  }
  return null;
}

function detectStreamFromQuery(q: string): WasteStream | null {
  if (
    q.includes("botol") ||
    q.includes("plastik") ||
    q.includes("pet") ||
    q.includes("kardus") ||
    q.includes("kaleng") ||
    q.includes("kertas") ||
    q.includes("anorganik")
  ) {
    return "anorganik";
  }
  if (
    q.includes("organik") ||
    q.includes("kompos") ||
    q.includes("maggot") ||
    q.includes("daun") ||
    q.includes("buah")
  ) {
    return "organik";
  }
  return null;
}

export function buildDiyLocationReply(
  question: string,
  summaries?: LocationCapacitySummary[] | null
): string | null {
  const q = question.toLowerCase();
  const list =
    summaries && summaries.length > 0
      ? summaries
      : toLocationCapacitySummaries(DIY_LOCATIONS);

  const region = detectRegionFromQuery(q);
  const stream = detectStreamFromQuery(q);
  const isAskingLocation =
    Boolean(region) ||
    q.includes("kuota") ||
    q.includes("setor") ||
    q.includes("lokasi") ||
    q.includes("tempat") ||
    q.includes("tps") ||
    q.includes("kosong") ||
    q.includes("tersedia") ||
    q.includes("terdekat") ||
    q.includes("peta") ||
    q.includes("piyungan") ||
    q.includes("diy");

  if (!isAskingLocation) return null;

  let pool = region ? list.filter((loc) => loc.region === region) : list;
  if (stream) {
    const streamMatched = pool.filter((loc) =>
      loc.acceptedStreams.includes(stream)
    );
    if (streamMatched.length > 0) pool = streamMatched;
  }

  const available = pool
    .filter((loc) => loc.status === "tersedia")
    .sort((a, b) => a.capacityPercent - b.capacityPercent);
  const nearFull = pool.filter((loc) => loc.status === "hampir_penuh");
  const full = pool.filter((loc) => loc.status === "penuh");

  if (region) {
    const regionLabel = region;
    if (available.length > 0) {
      const topList = available
        .slice(0, 2)
        .map((l) => `${l.name} (${l.capacityPercent}% — Tersedia)`)
        .join(" dan ");
      const warnNote =
        full.length > 0
          ? ` Catatan: ${full[0]!.name} saat ini Penuh (${full[0]!.capacityPercent}%).`
          : nearFull.length > 0
            ? ` ${nearFull[0]!.name} berstatus Hampir Penuh (${nearFull[0]!.capacityPercent}%).`
            : "";
      return `Titik setor ${stream ? `${stream} ` : ""}yang masih tersedia di ${regionLabel}: ${topList}.${warnNote} Cek rute langsung di halaman Peta Se-DIY.`;
    }
    if (nearFull.length > 0) {
      return `Di ${regionLabel}, belum ada titik berstatus Tersedia (<75%), tetapi ${nearFull[0]!.name} masih Hampir Penuh (${nearFull[0]!.capacityPercent}%) dan dapat menampung sementara.`;
    }
    return `Seluruh titik terpantau di ${regionLabel} sedang Penuh. Smart Fallback Routing menyarankan cek titik Tersedia di kabupaten DIY terdekat melalui menu Peta.`;
  }

  const totalTersedia = list.filter((l) => l.status === "tersedia").length;
  const sampleTop = list
    .filter((l) => l.status === "tersedia")
    .sort((a, b) => a.capacityPercent - b.capacityPercent)
    .slice(0, 3)
    .map((l) => `${l.name} [${l.region}] ${l.capacityPercent}%`)
    .join(", ");

  return `Pantauan Se-DIY saat ini (${totalTersedia}/${list.length} titik Tersedia, TPA Piyungan ditutup): paling longgar antara lain ${sampleTop}. Buka menu Peta untuk filter kabupaten/kota & Smart Fallback Routing.`;
}
