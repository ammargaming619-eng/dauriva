import type {
  R3Category,
  ScanCondition,
  ScanDetectedItem,
  WasteStream,
} from "@/lib/types";

const R3_ORDER: Record<R3Category, number> = {
  REUSE: 0,
  RECYCLE: 1,
  REDUCE: 2,
};

export function hasReuseOrRecycle(
  categories?: readonly R3Category[] | null
): boolean {
  if (!categories || categories.length === 0) return false;
  return categories.includes("REUSE") || categories.includes("RECYCLE");
}

export function isReduceOnlyCategories(
  categories?: readonly R3Category[] | null
): boolean {
  if (!categories || categories.length === 0) return false;
  return categories.length === 1 && categories[0] === "REDUCE";
}

export function normalizeR3Categories(
  raw: unknown,
  category: WasteStream,
  condition: ScanCondition
): R3Category[] {
  // Safety invariant: residu or terkontaminasi items must stay REDUCE-only
  if (category === "residu" || condition === "terkontaminasi") {
    return ["REDUCE"];
  }

  const normalized: R3Category[] = [];
  if (Array.isArray(raw)) {
    for (const val of raw) {
      if (typeof val !== "string") continue;
      const upper = val.trim().toUpperCase();
      if (
        (upper === "REUSE" || upper === "RECYCLE" || upper === "REDUCE") &&
        !normalized.includes(upper)
      ) {
        normalized.push(upper);
      }
    }
  }

  if (normalized.length > 0) {
    return [...normalized].sort((a, b) => R3_ORDER[a] - R3_ORDER[b]);
  }

  if (category === "anorganik") return ["REUSE", "RECYCLE"];
  if (category === "organik") return ["RECYCLE"];
  return ["REDUCE"];
}

export function buildFallbackR3Advice(
  name: string,
  categories: R3Category[],
  category: WasteStream,
  condition: ScanCondition
): string {
  const safeName = name.trim() || "benda ini";
  if (isReduceOnlyCategories(categories) || category === "residu") {
    return `Kurangi pemakaian ${safeName} sekali pakai dengan wadah atau produk isi ulang, lalu pisahkan residunya untuk disetor ke TPS3R terdekat.`;
  }
  if (category === "organik") {
    return `Salurkan ${safeName} ke Mitra Kompos atau TPS3R agar terurai menjadi pupuk organik tanpa mencemari aliran daur ulang.`;
  }
  if (condition === "perlu_bilas") {
    return `Bilas bersih dan tiriskan ${safeName} agar layak dipakai ulang sebagai karya di Studio 3D atau disetor ke Bank Sampah.`;
  }
  if (categories.includes("REUSE") && categories.includes("RECYCLE")) {
    return `Manfaatkan ulang ${safeName} menjadi karya fungsional di Studio Daur 3D atau setor dalam kondisi bersih ke Bank Sampah DIY.`;
  }
  if (categories.includes("REUSE")) {
    return `Gunakan kembali ${safeName} menjadi wadah serbaguna atau rakit ulang melalui Studio Daur 3D.`;
  }
  return `Pastikan ${safeName} tetap kering dan bersih sebelum disetorkan ke Bank Sampah terdekat.`;
}

export function aggregateResponseR3(items: ScanDetectedItem[]): {
  isRecyclable: boolean;
  r3_categories: R3Category[];
  r3_advice: string;
} {
  if (items.length === 0) {
    return {
      isRecyclable: false,
      r3_categories: ["REDUCE"],
      r3_advice:
        "Pisahkan sampah terdeteksi sesuai jenisnya dan kurangi penggunaan kemasan sekali pakai.",
    };
  }

  const combined: R3Category[] = [];
  for (const item of items) {
    for (const cat of item.r3_categories) {
      if (!combined.includes(cat)) {
        combined.push(cat);
      }
    }
  }
  combined.sort((a, b) => R3_ORDER[a] - R3_ORDER[b]);

  const primaryItem =
    items.find(
      (i) =>
        i.category === "anorganik" &&
        i.condition !== "terkontaminasi" &&
        hasReuseOrRecycle(i.r3_categories)
    ) ??
    items.find(
      (i) => i.category === "organik" && hasReuseOrRecycle(i.r3_categories)
    ) ??
    items[0]!;

  return {
    isRecyclable: hasReuseOrRecycle(combined),
    r3_categories: combined,
    r3_advice: primaryItem.r3_advice,
  };
}
