import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { DIY_STEP_TEMPLATES } from "@/lib/data/kreasi-artworks";
import type {
  ActivityCategory,
  ActivityLogEntry,
  BankSampahLocation,
  KreasiArtwork,
  KreasiPresetVariant,
  KreasiWasteType,
  WasteStream,
} from "@/lib/types";

export interface ActivityLogRow {
  id: string;
  user_name: string;
  affiliation: string;
  activity_type: string;
  material: string;
  weight_kg: number | string;
  points: number;
  status: string;
  created_at: string;
}

export interface GalleryCraftRow {
  id: string;
  title: string;
  creator_name: string;
  material: string;
  image_url: string | null;
  curator_note: string | null;
  likes: number;
  is_featured: boolean;
  created_at: string;
}

export interface PartnerQuotaRow {
  id: string;
  name: string;
  category: string;
  region?: string | null;
  lat: number;
  lng: number;
  quota_used_percent: number;
  max_capacity_kg?: number | null;
  current_load_kg?: number | null;
  manual_closed?: boolean | null;
  validation_source?: string | null;
  citizen_report_count?: number | null;
  status: string;
  updated_at: string;
}

let cachedClient: SupabaseClient | null = null;
let bucketInitAttempted = false;

export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!url || !key) return false;
  if (url.startsWith("your_") || key.startsWith("your_")) return false;
  return url.startsWith("http://") || url.startsWith("https://");
}

export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  if (!cachedClient) {
    cachedClient = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!.trim(),
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!.trim(),
      { auth: { persistSession: false, autoRefreshToken: false } }
    );
  }
  return cachedClient;
}

function inferActivityCategory(typeText: string): ActivityCategory {
  const t = typeText.toLowerCase();
  if (t.includes("unggah") || t.includes("karya")) return "upload";
  if (t.includes("setor")) return "deposit";
  if (t.includes("studio") || t.includes("3d")) return "tutorial";
  return "scan";
}

function inferWasteStream(materialText: string): WasteStream {
  const m = materialText.toLowerCase();
  if (m.includes("organik") || m.includes("kompos") || m.includes("daun") || m.includes("pisang")) {
    return "organik";
  }
  if (m.includes("residu") || m.includes("minyak") || m.includes("kontaminasi")) {
    return "residu";
  }
  return "anorganik";
}

function normalizeWasteType(raw: string): KreasiWasteType {
  const r = raw.toLowerCase();
  if (r.includes("kardus")) return "Kardus";
  if (r.includes("kemasan") || r.includes("saset")) return "Plastik Kemasan";
  if (r.includes("organik") || r.includes("kompos")) return "Organik";
  if (r.includes("kaca")) return "Botol Kaca";
  return "Botol PET";
}

function variantForWasteType(wasteType: KreasiWasteType): KreasiPresetVariant {
  if (wasteType === "Kardus") return "organizer";
  if (wasteType === "Plastik Kemasan") return "woven-bag";
  if (wasteType === "Organik") return "composter";
  if (wasteType === "Botol Kaca") return "glass-lamp";
  return "hydroponic";
}

function extractSavedKgFromNote(note: string | null): number {
  if (!note) return 1.2;
  const match = note.match(/(\d+(?:[.,]\d+)?)\s*kg/i);
  if (!match?.[1]) return 1.2;
  const parsed = Number.parseFloat(match[1].replace(",", "."));
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1.2;
}

export async function fetchActivityLogs(
  limit = 50
): Promise<ActivityLogEntry[] | null> {
  const client = getSupabaseClient();
  if (!client) return null;

  try {
    const { data, error } = await client
      .from("activity_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(limit);

    if (error || !Array.isArray(data)) return null;

    return (data as ActivityLogRow[]).map((row) => ({
      id: `sb-act-${row.id}`,
      supabaseId: row.id,
      title: `${row.activity_type}: ${row.material}`,
      locationOrModule: row.affiliation,
      stream: inferWasteStream(row.material),
      kgAmount: Number(row.weight_kg ?? 0),
      greenPointsDelta: Number(row.points ?? 0),
      timestampLabel: "Baru saja",
      activityType: inferActivityCategory(row.activity_type),
      userName: row.user_name,
      userOrigin: row.affiliation,
      materialBadge: `${row.activity_type} • ${row.material}`,
      createdAtIso: row.created_at,
      statusLabel: row.status || "Terverifikasi AI",
    }));
  } catch {
    return null;
  }
}

export async function insertActivityLog(payload: {
  user_name: string;
  affiliation: string;
  activity_type: string;
  material: string;
  weight_kg: number;
  points: number;
  status?: string;
}): Promise<string | null> {
  const client = getSupabaseClient();
  if (!client) return null;

  try {
    const { data, error } = await client
      .from("activity_logs")
      .insert({
        user_name: payload.user_name,
        affiliation: payload.affiliation,
        activity_type: payload.activity_type,
        material: payload.material,
        weight_kg: Number(payload.weight_kg.toFixed(2)),
        points: Math.round(payload.points),
        status: payload.status ?? "Terverifikasi AI",
      })
      .select("id")
      .single();

    if (error || !data) return null;
    return (data as { id: string }).id;
  } catch {
    return null;
  }
}

export async function updateActivityLogById(
  id: string,
  patch: Partial<{ weight_kg: number; points: number; status: string }>
): Promise<boolean> {
  const client = getSupabaseClient();
  if (!client) return false;

  try {
    const { error } = await client
      .from("activity_logs")
      .update(patch)
      .eq("id", id);
    return !error;
  } catch {
    return false;
  }
}

function dataUrlToBlob(dataUrl: string): { blob: Blob; ext: string } | null {
  const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match?.[1] || !match[2]) return null;

  const mimeType = match[1];
  const ext = mimeType.split("/")[1]?.replace("jpeg", "jpg") || "jpg";
  const binary = atob(match[2]);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return { blob: new Blob([bytes], { type: mimeType }), ext };
}

export async function uploadCraftImageToStorage(
  imageDataUrl: string,
  titleHint: string
): Promise<string | null> {
  const client = getSupabaseClient();
  if (!client) return null;

  const decoded = dataUrlToBlob(imageDataUrl);
  if (!decoded) return null;

  const slug =
    titleHint
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 32) || "karya";
  const path = `craft-${Date.now()}-${slug}.${decoded.ext}`;

  const tryUpload = async (): Promise<string | null> => {
    const { error } = await client.storage
      .from("crafts")
      .upload(path, decoded.blob, {
        contentType: decoded.blob.type,
        upsert: false,
      });
    if (error) return null;
    const { data } = client.storage.from("crafts").getPublicUrl(path);
    return data?.publicUrl ?? null;
  };

  try {
    const firstUrl = await tryUpload();
    if (firstUrl) return firstUrl;

    if (!bucketInitAttempted && typeof window !== "undefined") {
      bucketInitAttempted = true;
      await fetch("/api/supabase/ensure-bucket", { method: "POST" }).catch(
        () => null
      );
      return await tryUpload();
    }
    return null;
  } catch {
    return null;
  }
}

export async function fetchGalleryCrafts(): Promise<KreasiArtwork[] | null> {
  const client = getSupabaseClient();
  if (!client) return null;

  try {
    const { data, error } = await client
      .from("gallery_crafts")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(30);

    if (error || !Array.isArray(data)) return null;

    return (data as GalleryCraftRow[]).map((row) => {
      const parts = row.creator_name.split("•").map((s) => s.trim());
      const creator = parts[0] || "Kreator DAURIVA";
      const schoolOrClass = parts[1] || "Komunitas & Sekolah DIY";
      const wasteType = normalizeWasteType(row.material);
      const likes = Number(row.likes ?? 0);

      return {
        id: `sb-craft-${row.id}`,
        supabaseId: row.id,
        title: row.title,
        creator,
        schoolOrClass,
        wasteType,
        savedKg: extractSavedKgFromNote(row.curator_note),
        appreciationPoints: likes * 5,
        likes,
        curatorNote: row.curator_note ?? undefined,
        isFeatured: Boolean(row.is_featured),
        imageDataUrl: row.image_url ?? undefined,
        presetVariant: variantForWasteType(wasteType),
        steps: DIY_STEP_TEMPLATES[wasteType],
      };
    });
  } catch {
    return null;
  }
}

export async function insertGalleryCraft(payload: {
  title: string;
  creator: string;
  schoolOrClass: string;
  wasteType: KreasiWasteType;
  imageUrl?: string;
  curatorNote: string;
  likes?: number;
  isFeatured?: boolean;
}): Promise<string | null> {
  const client = getSupabaseClient();
  if (!client) return null;

  try {
    const { data, error } = await client
      .from("gallery_crafts")
      .insert({
        title: payload.title,
        creator_name: `${payload.creator} • ${payload.schoolOrClass}`,
        material: payload.wasteType,
        image_url: payload.imageUrl ?? null,
        curator_note: payload.curatorNote,
        likes: payload.likes ?? 1,
        is_featured: Boolean(payload.isFeatured),
      })
      .select("id")
      .single();

    if (error || !data) return null;
    return (data as { id: string }).id;
  } catch {
    return null;
  }
}

export async function updateGalleryCraftLikes(
  supabaseId: string,
  nextLikes: number
): Promise<boolean> {
  const client = getSupabaseClient();
  if (!client) return false;

  try {
    const { error } = await client
      .from("gallery_crafts")
      .update({ likes: nextLikes })
      .eq("id", supabaseId);
    return !error;
  } catch {
    return false;
  }
}

export async function fetchPartnersQuota(): Promise<PartnerQuotaRow[] | null> {
  const client = getSupabaseClient();
  if (!client) return null;

  try {
    const { data, error } = await client
      .from("partners_quota")
      .select("*")
      .order("name", { ascending: true });

    if (error || !Array.isArray(data)) return null;
    return data as PartnerQuotaRow[];
  } catch {
    return null;
  }
}

export async function upsertPartnerQuota(
  loc: BankSampahLocation
): Promise<boolean> {
  const client = getSupabaseClient();
  if (!client || loc.type === "tpa_tertutup") return false;

  const operationalStatus =
    loc.manualClosed || loc.capacityPercent >= 95
      ? "Penuh"
      : loc.capacityPercent >= 75
        ? "Hampir Penuh"
        : "Tersedia";
  const nowIso = loc.lastUpdatedIso ?? new Date().toISOString();

  try {
    const { error: extendedError } = await client.from("partners_quota").upsert(
      {
        name: loc.name,
        category: loc.categoryLabel,
        region: loc.region ?? "Bantul",
        lat: loc.coordinates.lat,
        lng: loc.coordinates.lng,
        quota_used_percent: loc.capacityPercent,
        max_capacity_kg: loc.maxCapacityKg ?? 1500,
        current_load_kg:
          loc.currentLoadKg ??
          Math.round(((loc.maxCapacityKg ?? 1500) * loc.capacityPercent) / 100),
        manual_closed: Boolean(loc.manualClosed),
        validation_source: loc.validationSource ?? "pengelola",
        citizen_report_count: loc.citizenReportCount ?? 0,
        status: operationalStatus,
        updated_at: nowIso,
      },
      { onConflict: "name" }
    );

    if (!extendedError) return true;

    const { error: fallbackError } = await client.from("partners_quota").upsert(
      {
        name: loc.name,
        category: loc.categoryLabel,
        lat: loc.coordinates.lat,
        lng: loc.coordinates.lng,
        quota_used_percent: loc.capacityPercent,
        status: operationalStatus === "Tersedia" ? "Buka" : operationalStatus,
        updated_at: nowIso,
      },
      { onConflict: "name" }
    );
    return !fallbackError;
  } catch {
    return false;
  }
}
