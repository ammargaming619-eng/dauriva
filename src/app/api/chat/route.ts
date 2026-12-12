import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import {
  buildDiyLocationReply,
  formatDiyLocationsPromptContext,
} from "@/lib/data/diy-ai-context";
import type {
  LocationCapacitySummary,
  ScanAgentResponse,
  SelectiveUpcycleContext,
} from "@/lib/types";

interface ChatHistoryItem {
  role: "user" | "assistant";
  text: string;
}

interface ChatRequestBody {
  message?: string;
  question?: string;
  history?: ChatHistoryItem[];
  scanContext?: ScanAgentResponse | null;
  upcycleContext?: SelectiveUpcycleContext | null;
  locationsSummary?: LocationCapacitySummary[] | null;
}

function buildRivaFallbackReply(
  question: string,
  locationsSummary?: LocationCapacitySummary[] | null,
  scanContext?: ScanAgentResponse | null,
  upcycleContext?: SelectiveUpcycleContext | null
): string {
  const q = question.toLowerCase();

  const locationReply = buildDiyLocationReply(question, locationsSummary);
  if (locationReply) return locationReply;

  if (
    q.includes("bilas") ||
    q.includes("audit") ||
    q.includes("label") ||
    q.includes("pet") ||
    q.includes("botol")
  ) {
    return "Audit Bilas 2x: Lepas label & cincin tutup botol PET, bilas 2x dengan sedikit air bekas cuci, lalu tiriskan hingga kering agar bebas residu gula dan lolos +40 Poin Hijau.";
  }

  if (
    q.includes("studio") ||
    q.includes("rakit") ||
    q.includes("3d") ||
    q.includes("hidroponik") ||
    q.includes("pot")
  ) {
    return "Rakit Studio 3D: Buka menu Daur 3D (/studio), ikuti Garis Potong AR pada sepertiga atas botol PET, pasang sumbu kain kapiler, lalu isi media & bibit untuk klaim +40 Poin Hijau.";
  }

  if (
    q.includes("poin") ||
    q.includes("tukar") ||
    q.includes("katalog") ||
    q.includes("non-tunai") ||
    q.includes("uang")
  ) {
    return "DAURIVA menggunakan 100% Poin Hijau non-tunai. Tukarkan Poin Hijau Anda di Katalog Tukar Non-Tunai untuk bibit tanaman, pupuk kompos organik, atau voucher tumbler kantin sekolah.";
  }

  if (upcycleContext) {
    const toolsText =
      upcycleContext.availableTools.length > 0
        ? upcycleContext.availableTools.join(", ")
        : "teknik selip/lipat tanpa lem";
    return `Saya melihat kamu sedang mengolah ${upcycleContext.detectedObject} (fungsi: ${upcycleContext.selectedCategory}) dengan alat: ${toolsText}. Tanyakan detail langkah perakitan atau titik setor se-DIY kapan saja!`;
  }

  if (scanContext) {
    return `Hasil scan aktifmu: ${scanContext.summary} Titik setor saran saat ini: ${scanContext.recommended_actions.route_to_drop_point.locationName}.`;
  }

  return "Halo! Saya Riva, Copilot resmi DAURIVA se-DIY. Silakan tanyakan cara Audit Bilas 2x, langkah rakitan di Studio Daur 3D, atau cek titik setor tersedia di Kota Yogyakarta, Sleman, Bantul, Kulon Progo, & Gunungkidul.";
}

export async function POST(req: Request) {
  let body: ChatRequestBody = {};
  try {
    body = (await req.json()) as ChatRequestBody;
  } catch {
    return NextResponse.json(
      { error: "Format permintaan chat tidak valid." },
      { status: 400 }
    );
  }

  const promptText = (body.message ?? body.question ?? "").trim();
  if (!promptText) {
    return NextResponse.json(
      { error: "Pesan tidak boleh kosong." },
      { status: 400 }
    );
  }

  const recentHistory = Array.isArray(body.history)
    ? body.history
        .slice(-4)
        .map((h) => `${h.role === "user" ? "Pengguna" : "Riva"}: ${h.text}`)
        .join("\n")
    : "";

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (apiKey) {
    const defaultModel =
      process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
    const candidates = Array.from(
      new Set([defaultModel, "gemini-3.5-flash-lite", "gemini-2.5-flash"])
    );
    const ai = new GoogleGenAI({ apiKey });

    const scanNote = body.scanContext
      ? `Konteks scan aktif di layar user: ringkasan="${body.scanContext.summary}", item=[${body.scanContext.items.map((i) => `${i.name} (${i.category}/${i.condition}${i.r3_categories?.length ? ` | 3R: ${i.r3_categories.join("+")}` : ""})`).join(", ")}], saran_lokasi="${body.scanContext.recommended_actions.route_to_drop_point.locationName}".`
      : "";

    const upcycleNote = body.upcycleContext
      ? `Konteks konsultasi alat pengguna saat ini: sampah="${body.upcycleContext.detectedObject}", fungsi="${body.upcycleContext.selectedCategory}", alat_tersedia=${JSON.stringify(body.upcycleContext.availableTools)}, catatan="${body.upcycleContext.customNotes || "-"}". Wajib sesuaikan saran daur ulang hanya menggunakan alat tersebut.`
      : "";

    const diyLocationsContext = formatDiyLocationsPromptContext(
      body.locationsSummary
    );

    const systemInstruction = [
      "Anda adalah Riva, Copilot AI resmi dari platform DAURIVA (Daur, Inovasi & Value) untuk warga dan sekolah di seluruh 5 wilayah Daerah Istimewa Yogyakarta (Kota Yogyakarta, Sleman, Bantul, Kulon Progo, dan Gunungkidul).",
      "Prinsip wajib: 100% non-tunai menggunakan Poin Hijau di dalam ekosistem aplikasi (kecuali menyebut estimasi harga pasar Bank Sampah jika ditanya).",
      "Prioritaskan merekomendasikan titik berstatus Tersedia (<75%) dan ingatkan jika titik lain berstatus Hampir Penuh atau Penuh.",
      diyLocationsContext,
      scanNote,
      upcycleNote,
      "Jawab ringkas (maksimal 3 kalimat), ramah, jelas, dan praktis dalam Bahasa Indonesia.",
    ]
      .filter(Boolean)
      .join("\n");

    const composedPrompt = recentHistory
      ? `${systemInstruction}\n\nRiwayat singkat:\n${recentHistory}\n\nPertanyaan terbaru: ${promptText}`
      : `${systemInstruction}\n\nPertanyaan: ${promptText}`;

    for (const modelName of candidates) {
      try {
        const response = await ai.models.generateContent({
          model: modelName,
          contents: composedPrompt,
          config: {
            temperature: 0.35,
          },
        });

        const text = response.text?.trim();
        if (text) {
          return NextResponse.json({
            source: "gemini",
            answer: text,
          });
        }
      } catch (err) {
        console.warn(
          `[/api/chat] Model ${modelName} error:`,
          err instanceof Error ? err.message : "Unknown error"
        );
      }
    }
  }

  return NextResponse.json({
    source: "simulation",
    answer: buildRivaFallbackReply(
      promptText,
      body.locationsSummary,
      body.scanContext,
      body.upcycleContext
    ),
  });
}
