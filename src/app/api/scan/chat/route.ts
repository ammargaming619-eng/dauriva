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

interface ChatRequestBody {
  question?: string;
  scanContext?: ScanAgentResponse | null;
  upcycleContext?: SelectiveUpcycleContext | null;
  locationsSummary?: LocationCapacitySummary[] | null;
}

function buildContextualFallbackReply(
  question: string,
  scanContext?: ScanAgentResponse | null,
  upcycleContext?: SelectiveUpcycleContext | null,
  locationsSummary?: LocationCapacitySummary[] | null
): string {
  const q = question.toLowerCase();
  const hasGlue =
    upcycleContext?.availableTools.some((t) =>
      t.toLowerCase().includes("lem")
    ) ?? true;
  const toolsNote = upcycleContext
    ? `Dengan alatmu (${upcycleContext.availableTools.join(", ") || "teknik lipat/selip"}) untuk fungsi ${upcycleContext.selectedCategory}, `
    : "";

  const diyLocReply = buildDiyLocationReply(question, locationsSummary);
  if (diyLocReply) {
    return diyLocReply;
  }

  if (
    q.includes("label") ||
    q.includes("botol") ||
    q.includes("pet") ||
    q.includes("bilas")
  ) {
    return `${toolsNote}lepas cincin segel & label plastik pada botol PET, bilas sebentar agar bebas gula/susu, lalu tiriskan sebelum diolah atau disetor ke Bank Sampah (+30 Poin Hijau).`;
  }

  if (
    q.includes("minyak") ||
    q.includes("kardus") ||
    q.includes("kuah") ||
    q.includes("residu")
  ) {
    return "Bagian kardus yang sudah menyerap minyak atau kuah harus digunting/dipisahkan ke tong merah Residu (0 Poin). Hanya bagian kardus yang benar-benar kering dan bersih yang boleh diolah atau disetor ke Bank Sampah.";
  }

  if (
    q.includes("kompos") ||
    q.includes("organik") ||
    q.includes("pisang") ||
    q.includes("daun")
  ) {
    return "Sisa buah, kulit pisang, dan daun kering bisa langsung masuk komposter sekolah atau disetor ke TPS3R / TPST terdekat di wilayah DIY yang berstatus Tersedia.";
  }

  if (q.includes("poin") || q.includes("uang") || q.includes("rupiah") || q.includes("tukar")) {
    return "DAURIVA 100% non-tunai (tanpa saldo Rupiah). Poin Hijau dikumpulkan dari pemilahan bersih untuk Rapor Hijau Adiwiyata sekolah dan ditukarkan bibit, kompos, atau voucher kantin sehat di Dashboard.";
  }

  if (upcycleContext) {
    const glueAdvice = !hasGlue
      ? "Karena belum ada lem, gunakan teknik sambungan selip/slot silang atau lipat bibir agar kokoh."
      : "Pastikan sambungan lem tipis merata dan kering sempurna.";
    return `Untuk ${upcycleContext.detectedObject} (fungsi: ${upcycleContext.selectedCategory}) memakai ${upcycleContext.availableTools.join(", ") || "alat seadanya"}: ${glueAdvice}`;
  }

  if (scanContext) {
    return `Berdasarkan hasil audit aktif (${scanContext.summary}), fokus utama Anda adalah menyalurkan item lolos ke ${scanContext.recommended_actions.route_to_drop_point.locationName} dan memisahkan residu terkontaminasi agar poin tetap terjaga.`;
  }

  return "Saya Riva, asisten pemilahan DAURIVA se-DIY. Silakan tanya cara membersihkan botol berlabel, penanganan kardus berminyak, atau titik setor terdekat di Sleman, Kota Yogyakarta, Bantul, Kulon Progo, & Gunungkidul!";
}

export async function POST(req: Request) {
  let body: ChatRequestBody = {};
  try {
    body = (await req.json()) as ChatRequestBody;
  } catch {
    return NextResponse.json(
      { error: "Permintaan chat tidak valid." },
      { status: 400 }
    );
  }

  const question = (body.question ?? "").trim();
  if (!question) {
    return NextResponse.json(
      { error: "Pertanyaan tidak boleh kosong." },
      { status: 400 }
    );
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (apiKey) {
    const defaultModel =
      process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
    const candidates = Array.from(
      new Set([defaultModel, "gemini-3.5-flash-lite", "gemini-2.5-flash"])
    );
    const ai = new GoogleGenAI({ apiKey });
    const scanSummary = body.scanContext
      ? `Konteks audit aktif: ${body.scanContext.summary}. Titik saran: ${body.scanContext.recommended_actions.route_to_drop_point.locationName}.`
      : "Konteks: Warga/siswa di seluruh 5 wilayah DI Yogyakarta (Kota Yogyakarta, Sleman, Bantul, Kulon Progo, Gunungkidul).";
    const upcycleSummary = body.upcycleContext
      ? ` Konteks konsultasi alat pengguna: objek="${body.upcycleContext.detectedObject}", fungsi="${body.upcycleContext.selectedCategory}", alat_tersedia=${JSON.stringify(body.upcycleContext.availableTools)}, catatan="${body.upcycleContext.customNotes || "-"}". Sesuaikan saran teknik perakitan hanya memakai alat tersebut (gunakan teknik selip/lipat jika tidak ada lem).`
      : "";
    const diyLocationsContext = formatDiyLocationsPromptContext(
      body.locationsSummary
    );

    for (const modelName of candidates) {
      try {
        const response = await ai.models.generateContent({
          model: modelName,
          contents: `Anda adalah Riva, asisten pemilahan sampah DAURIVA untuk masyarakat & sekolah se-DIY (100% non-tunai tanpa Rupiah, pakai Poin Hijau). ${scanSummary}${upcycleSummary}\n${diyLocationsContext}\nPrioritaskan titik berstatus Tersedia saat menjawab lokasi setor. Jawab pertanyaan berikut secara praktis, singkat (maks 3 kalimat), dalam Bahasa Indonesia:\n\nPertanyaan: ${question}`,
          config: {
            temperature: 0.4,
          },
        });

        if (response.text) {
          return NextResponse.json({
            source: "gemini",
            answer: response.text.trim(),
          });
        }
      } catch (err) {
        console.warn(
          `[/api/scan/chat] Model ${modelName} error:`,
          err instanceof Error ? err.message : "Unknown error"
        );
      }
    }
  }

  return NextResponse.json({
    source: "simulation",
    answer: buildContextualFallbackReply(
      question,
      body.scanContext,
      body.upcycleContext,
      body.locationsSummary
    ),
  });
}
