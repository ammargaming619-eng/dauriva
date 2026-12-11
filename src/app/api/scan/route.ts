import { NextResponse } from "next/server";
import { GoogleGenAI, createPartFromBase64 } from "@google/genai";
import { BANTUL_LOCATIONS } from "@/lib/data/bantul-locations";
import {
  buildSimulatedScanResult,
  selectAvailableDropPoint,
} from "@/lib/data/scan-presets";
import type {
  BankSampahLocation,
  ScanAgentResponse,
  ScanAgentStep,
  ScanCondition,
  ScanDetectedItem,
  ScanPresetId,
  WasteStream,
} from "@/lib/types";

const DEFAULT_GEMINI_MODEL =
  process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
const MODEL_CANDIDATES = Array.from(
  new Set([DEFAULT_GEMINI_MODEL, "gemini-3.5-flash-lite", "gemini-2.5-flash"])
);

interface ScanRequestBody {
  data?: string;
  imageBase64?: string;
  mimeType?: string;
  presetId?: ScanPresetId;
  locations?: BankSampahLocation[];
  autoScan?: boolean;
}

const SCAN_RESPONSE_SCHEMA = {
  type: "object",
  properties: {
    waste_detected: { type: "boolean" },
    confidence: { type: "number" },
    summary: { type: "string" },
    items: {
      type: "array",
      items: {
        type: "object",
        properties: {
          id: { type: "string" },
          name: { type: "string" },
          category: { type: "string", enum: ["organik", "anorganik", "residu"] },
          condition: {
            type: "string",
            enum: ["lolos", "perlu_bilas", "terkontaminasi"],
          },
          reason: { type: "string" },
          estimated_weight_gram: { type: "number" },
          points_earned: { type: "number" },
          bbox: {
            type: "array",
            items: { type: "number" },
          },
        },
        required: [
          "id",
          "name",
          "category",
          "condition",
          "reason",
          "estimated_weight_gram",
          "points_earned",
          "bbox",
        ],
      },
    },
    agent_steps: {
      type: "array",
      items: {
        type: "object",
        properties: {
          step: { type: "number" },
          title: { type: "string" },
          detail: { type: "string" },
          status: { type: "string", enum: ["done", "warn", "alert"] },
        },
        required: ["step", "title", "detail", "status"],
      },
    },
    kiosk_voice_instruction: { type: "string" },
  },
  required: ["summary", "items", "agent_steps", "kiosk_voice_instruction"],
};

const SYSTEM_INSTRUCTION = [
  "Anda adalah AI Waste Diversion Agent ahli pemilahan sampah untuk 5 wilayah DI Yogyakarta (Kota Yogyakarta, Sleman, Bantul, Kulon Progo, Gunungkidul) & Sekolah Adiwiyata.",
  "Analisis foto sampah campuran khas sekolah dan rumah tangga Indonesia (seperti botol plastik PET, gelas plastik PP, kemasan saset multilayer, kardus atau kotak nasi kertas, styrofoam, kaleng, sisa makanan, kulit buah, dan daun kering).",
  "Aturan klasifikasi ketat:",
  "1) Jika terlihat noda minyak, kuah, sambal, sisa lemak, tisu kotor, popok, atau kemasan multilayer/styrofoam basah, WAJIB tetapkan category='residu', condition='terkontaminasi', points_earned=0, dengan alasan kontaminasi yang spesifik.",
  "2) Jika botol PET/gelas plastik/kaleng masih kotor atau ada sisa minuman, tetapkan category='anorganik', condition='perlu_bilas', points_earned antara 15-30, dan jelaskan instruksi pembilasan singkat.",
  "3) Jika botol PET/kaleng/kertas/kardus bersih kering atau sisa organik bebas plastik/karet, tetapkan condition='lolos' dan points_earned antara 15-40 Poin Hijau.",
  "4) DILARANG KERAS menyebut mata uang Rupiah, Rp, harga per kg, atau penarikan uang tunai. Semua insentif murni menggunakan Poin Hijau.",
  "5) Berikan koordinat bounding box [ymin, xmin, ymax, xmax] dalam skala integer 0-1000 sesuai posisi aktual objek di gambar.",
  "6) Berikan 3 langkah agent_steps yang runtut dalam Bahasa Indonesia (identifikasi objek, audit kontaminasi, rekomendasi pengalihan) dan kiosk_voice_instruction yang ringkas dan ramah.",
].join("\n");

function stripRupiah(text: string): string {
  return text.replace(/rp\.?\s?[\d.,]+(\s*\/\s*kg)?/gi, "Poin Hijau").trim();
}

function clampPercentCoord(val: number, fallback: number): number {
  if (Number.isNaN(val)) return fallback;
  return Math.max(2, Math.min(98, Math.round(val)));
}

function normalizeBbox(
  raw: unknown,
  idx: number
): [number, number, number, number] {
  if (Array.isArray(raw) && raw.length === 4) {
    const nums = raw.map((n) => (typeof n === "number" ? n : Number(n)));
    if (nums.every((n) => Number.isFinite(n))) {
      const maxVal = Math.max(...nums);
      const scaled =
        maxVal > 100
          ? nums.map((n) => n / 10)
          : maxVal <= 1
          ? nums.map((n) => n * 100)
          : nums;

      const ymin = clampPercentCoord(scaled[0]!, 18);
      const xmin = clampPercentCoord(scaled[1]!, 12 + idx * 24);
      const ymax = Math.min(
        98,
        Math.max(ymin + 10, clampPercentCoord(scaled[2]!, 72))
      );
      const xmax = Math.min(
        98,
        Math.max(xmin + 10, clampPercentCoord(scaled[3]!, 40 + idx * 24))
      );
      return [ymin, xmin, ymax, xmax];
    }
  }
  const left = Math.min(68, 12 + idx * 26);
  return [22, left, 76, left + 24];
}

function sanitizeItems(rawItems: unknown): ScanDetectedItem[] {
  if (!Array.isArray(rawItems) || rawItems.length === 0) return [];

  return rawItems.slice(0, 6).map((item, idx) => {
    const obj = item as Record<string, unknown>;
    const category: WasteStream =
      obj.category === "organik" ||
      obj.category === "anorganik" ||
      obj.category === "residu"
        ? obj.category
        : "residu";

    const condition: ScanCondition =
      obj.condition === "lolos" ||
      obj.condition === "perlu_bilas" ||
      obj.condition === "terkontaminasi"
        ? obj.condition
        : category === "residu"
        ? "terkontaminasi"
        : "lolos";

    // Business rule: residu or terkontaminasi MUST earn 0 points; zero Rupiah values
    const isRejected =
      category === "residu" || condition === "terkontaminasi";
    const rawPts =
      typeof obj.points_earned === "number" ? Math.round(obj.points_earned) : 20;
    const points_earned = isRejected ? 0 : Math.max(5, Math.min(40, rawPts));

    const weight =
      typeof obj.estimated_weight_gram === "number" &&
      obj.estimated_weight_gram > 0
        ? Math.round(obj.estimated_weight_gram)
        : 80;

    return {
      id: typeof obj.id === "string" && obj.id ? obj.id : `item-${idx + 1}`,
      name:
        typeof obj.name === "string" && obj.name
          ? stripRupiah(obj.name)
          : `Objek Sampah #${idx + 1}`,
      category,
      condition,
      reason:
        typeof obj.reason === "string" && obj.reason
          ? stripRupiah(obj.reason)
          : "Hasil audit AI Vision.",
      estimated_weight_gram: weight,
      points_earned,
      bbox: normalizeBbox(obj.bbox, idx),
    };
  });
}

function sanitizeAgentSteps(
  rawSteps: unknown,
  items: ScanDetectedItem[],
  hasResidu: boolean,
  dropPoint: BankSampahLocation
): ScanAgentStep[] {
  if (Array.isArray(rawSteps) && rawSteps.length > 0) {
    return rawSteps.slice(0, 4).map((stepObj, idx) => {
      const obj = stepObj as Record<string, unknown>;
      const status: ScanAgentStep["status"] =
        obj.status === "done" || obj.status === "warn" || obj.status === "alert"
          ? obj.status
          : "done";

      return {
        step: idx + 1,
        title:
          typeof obj.title === "string" && obj.title
            ? stripRupiah(obj.title)
            : `Langkah Audit ${idx + 1}`,
        detail:
          typeof obj.detail === "string" && obj.detail
            ? stripRupiah(obj.detail)
            : "Audit otomatis Gemini Vision selesai.",
        status,
      };
    });
  }

  return [
    {
      step: 1,
      title: "Deteksi Multimodal Gemini Vision",
      detail: `${items.length} objek terdeteksi dari gambar kamera/unggahan.`,
      status: "done",
    },
    {
      step: 2,
      title: "Audit Kontaminasi Noda & Minyak",
      detail: hasResidu
        ? "Terdeteksi residu/kontaminasi (0 Poin) — wajib dipisah agar tidak mencemari daur ulang."
        : "Tidak ditemukan noda minyak; bahan terpilah layak mendapat Poin Hijau.",
      status: hasResidu ? "alert" : "done",
    },
    {
      step: 3,
      title: "Rekomendasi Rute Setor DIY",
      detail: `Dialihkan ke ${dropPoint.name} (${dropPoint.capacityPercent}% terisi).`,
      status: "done",
    },
  ];
}

export async function GET() {
  return NextResponse.json({
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    model: DEFAULT_GEMINI_MODEL,
  });
}

export async function POST(req: Request) {
  let body: ScanRequestBody = {};
  try {
    body = (await req.json()) as ScanRequestBody;
  } catch {
    return NextResponse.json(
      { error: "Payload JSON tidak valid." },
      { status: 400 }
    );
  }

  const locations =
    Array.isArray(body.locations) && body.locations.length > 0
      ? body.locations
      : BANTUL_LOCATIONS;

  const presetId: ScanPresetId =
    body.presetId === "clean_pet" ||
    body.presetId === "clean_cardboard" ||
    body.presetId === "sachet_residu" ||
    body.presetId === "oily_cardboard" ||
    body.presetId === "organic_food" ||
    body.presetId === "mixed_canteen"
      ? body.presetId
      : "mixed_canteen";

  const isAutoScan = Boolean(body.autoScan);
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const rawPayload =
    typeof body.data === "string" && body.data.length > 0
      ? body.data
      : typeof body.imageBase64 === "string"
      ? body.imageBase64
      : "";
  const cleanBase64 = rawPayload.includes(",")
    ? (rawPayload.split(",")[1] ?? "").trim()
    : rawPayload.trim();
  const hasRealImage = cleanBase64.length > 40 && !body.presetId;

  if (apiKey && hasRealImage) {
    const mimeType =
      typeof body.mimeType === "string" && body.mimeType.startsWith("image/")
        ? body.mimeType
        : "image/jpeg";

    const ai = new GoogleGenAI({ apiKey });
    const userPrompt = isAutoScan
      ? "Mode Auto-Scan Kamera Live: periksa apakah terlihat objek sampah nyata (botol plastik, kaleng, kardus, kertas, sisa makanan, kemasan) secara jelas. Jika kamera hanya menampilkan latar ruangan kosong, meja kosong, dinding, wajah, atau tangan tanpa objek sampah yang jelas, WAJIB kembalikan waste_detected=false, confidence=0, dan items=[]. Jika objek sampah jelas terlihat, kembalikan waste_detected=true, confidence (0-100), summary, items (bbox 0-1000, alasan spesifik, gram, Poin Hijau 0-40), agent_steps, dan kiosk_voice_instruction."
      : "Audit seluruh objek sampah yang tampak pada foto ini. Kembalikan JSON terstruktur berisi waste_detected=true, confidence, summary, items (lengkap dengan bbox 0-1000, alasan kontaminasi spesifik, estimasi gram, dan Poin Hijau 0-40), agent_steps, dan kiosk_voice_instruction.";

    let rawText = "";
    let usedModel = DEFAULT_GEMINI_MODEL;

    for (const modelName of MODEL_CANDIDATES) {
      try {
        const response = await ai.models.generateContent({
          model: modelName,
          contents: [userPrompt, createPartFromBase64(cleanBase64, mimeType)],
          config: {
            systemInstruction: SYSTEM_INSTRUCTION,
            responseMimeType: "application/json",
            responseJsonSchema: SCAN_RESPONSE_SCHEMA,
            temperature: 0.2,
          },
        });
        const candidateText = response.text?.trim() ?? "";
        if (candidateText) {
          rawText = candidateText;
          usedModel = modelName;
          break;
        }
      } catch (err) {
        console.warn(
          `[/api/scan] Model ${modelName} error:`,
          err instanceof Error ? err.message : "Unknown error"
        );
      }
    }

    if (rawText) {
      try {
        const cleanedJson = rawText
          .replace(/^```json\s*/i, "")
          .replace(/^```\s*/i, "")
          .replace(/```$/i, "")
          .trim();
        const parsed = JSON.parse(cleanedJson) as {
          waste_detected?: boolean;
          confidence?: number;
          summary?: string;
          items?: unknown;
          agent_steps?: unknown;
          kiosk_voice_instruction?: string;
        };

        const parsedConfidence =
          typeof parsed.confidence === "number" ? parsed.confidence : 90;
        const items = sanitizeItems(parsed.items);

        if (
          isAutoScan &&
          (parsed.waste_detected === false ||
            items.length === 0 ||
            parsedConfidence < 70)
        ) {
          return NextResponse.json({
            detected: false,
            items: [],
            confidence: parsedConfidence,
          });
        }

        if (items.length > 0) {
          const totalPoints = items.reduce(
            (sum, i) => sum + i.points_earned,
            0
          );
          const divertedGram = items
            .filter((i) => i.category !== "residu")
            .reduce((sum, i) => sum + i.estimated_weight_gram, 0);

          const hasAnorganik = items.some((i) => i.category === "anorganik");
          const hasOrganik = items.some((i) => i.category === "organik");
          const hasResidu = items.some((i) => i.category === "residu");

          const primaryStream: WasteStream = hasAnorganik
            ? "anorganik"
            : hasOrganik
            ? "organik"
            : "residu";

          const dropPoint = selectAvailableDropPoint(primaryStream, locations);
          const overallStatus =
            totalPoints === 0 && hasResidu
              ? "alert"
              : hasAnorganik && !hasOrganik
              ? "warn"
              : "scan";

          const responsePayload: ScanAgentResponse = {
            source: "gemini",
            model: usedModel,
            summary: parsed.summary
              ? stripRupiah(parsed.summary)
              : `${items.length} objek diaudit dengan total +${totalPoints} Poin Hijau.`,
            overall_status: overallStatus,
            total_points: totalPoints,
            total_diverted_gram: divertedGram,
            items,
            agent_steps: sanitizeAgentSteps(
              parsed.agent_steps,
              items,
              hasResidu,
              dropPoint
            ),
            recommended_actions: {
              route_to_drop_point: {
                locationId: dropPoint.id,
                locationName: dropPoint.name,
                district: dropPoint.district,
                capacityPercent: dropPoint.capacityPercent,
                distanceKm: dropPoint.distanceKm,
                reason:
                  "Titik mitra aktif DIY dengan kapasitas tersedia di bawah ambang penuh.",
              },
              suggest_3d_upcycle: hasAnorganik
                ? {
                    title: "Pot Hidroponik Botol PET",
                    wasteType: "Botol PET",
                    savedKgEstimate: 1.2,
                    reason:
                      "Sampah anorganik bersih dapat diolah di Studio Daur 3D.",
                  }
                : null,
              kiosk_voice_instruction: parsed.kiosk_voice_instruction
                ? stripRupiah(parsed.kiosk_voice_instruction)
                : `Audit selesai. Total perolehan ${totalPoints} poin hijau. Silakan pisahkan sesuai warna kategori.`,
            },
          };

          return NextResponse.json({
            ...responsePayload,
            detected: true,
          });
        }
      } catch (err) {
        console.warn(
          "[/api/scan] Gemini Vision JSON parse fallback to simulation:",
          err instanceof Error ? err.message : "Unknown error"
        );
      }
    }
  }

  if (isAutoScan) {
    return NextResponse.json({
      detected: false,
      items: [],
      confidence: 0,
    });
  }

  const simulated = buildSimulatedScanResult(presetId, locations);
  return NextResponse.json(simulated);
}
