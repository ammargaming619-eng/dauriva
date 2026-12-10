import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import type { ScanAgentResponse } from "@/lib/types";

interface ChatRequestBody {
  question?: string;
  scanContext?: ScanAgentResponse | null;
}

function buildContextualFallbackReply(
  question: string,
  scanContext?: ScanAgentResponse | null
): string {
  const q = question.toLowerCase();

  if (q.includes("label") || q.includes("botol") || q.includes("pet") || q.includes("bilas")) {
    return "Lepas cincin segel & label plastik pada botol PET, bilas sebentar dengan air bekas bilasan agar bebas gula/susu, lalu tiriskan sebelum disetor ke Bank Sampah agar tidak ditolak dan meraih +30 Poin Hijau.";
  }

  if (q.includes("minyak") || q.includes("kardus") || q.includes("kuah") || q.includes("residu")) {
    return "Bagian kardus yang sudah menyerap minyak atau kuah harus digunting/dipisahkan ke tong merah Residu (0 Poin). Hanya bagian tutup kardus yang benar-benar kering dan bersih yang boleh disetor ke Bank Sampah.";
  }

  if (q.includes("kompos") || q.includes("organik") || q.includes("pisang") || q.includes("daun")) {
    return "Sisa buah, kulit pisang, dan daun kering bisa langsung masuk komposter Takakura sekolah atau disetor ke Mitra Kompos Panggungharjo (Sewon) tanpa tercampur plastik/karet gelang.";
  }

  if (q.includes("peta") || q.includes("piyungan") || q.includes("setor") || q.includes("lokasi")) {
    const rec = scanContext?.recommended_actions.route_to_drop_point;
    if (rec) {
      return `Untuk menghindari TPA Regional Piyungan, silakan setor hasil pilahan ke ${rec.locationName} (${rec.district}, ${rec.distanceKm} km, kapasitas terisi ${rec.capacityPercent}%). Klik tombol "Lihat Rute Setor di Peta" di panel kanan.`;
    }
    return "TPA Regional Piyungan dibatasi/ditutup. Gunakan menu Peta untuk melihat rute otomatis menuju Bank Sampah Gemah Ripah Bantul atau Mitra Kompos Sewon.";
  }

  if (q.includes("poin") || q.includes("uang") || q.includes("rupiah") || q.includes("tukar")) {
    return "DAURIVA 100% non-tunai (tanpa saldo Rupiah). Poin Hijau dikumpulkan dari pemilahan bersih untuk Rapor Hijau Adiwiyata sekolah dan ditukarkan bibit, kompos, atau voucher kantin sehat di Dashboard.";
  }

  if (scanContext) {
    return `Berdasarkan hasil audit aktif (${scanContext.summary}), fokus utama Anda adalah menyalurkan item lolos ke ${scanContext.recommended_actions.route_to_drop_point.locationName} dan memisahkan residu terkontaminasi agar poin kelas tetap terjaga.`;
  }

  return "Saya Riva, asisten pemilahan DAURIVA. Silakan tanya cara membersihkan botol berlabel, penanganan kardus berminyak, atau rute Bank Sampah terdekat!";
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
    const contextSummary = body.scanContext
      ? `Konteks audit aktif: ${body.scanContext.summary}. Titik saran: ${body.scanContext.recommended_actions.route_to_drop_point.locationName}.`
      : "Konteks: Warga/siswa di Kabupaten Bantul / DI Yogyakarta.";

    for (const modelName of candidates) {
      try {
        const response = await ai.models.generateContent({
          model: modelName,
          contents: `Anda adalah Riva, asisten pemilahan sampah DAURIVA untuk masyarakat & sekolah (100% non-tunai tanpa Rupiah, pakai Poin Hijau). ${contextSummary} Jawab pertanyaan berikut secara praktis, singkat (maks 3 kalimat), dalam Bahasa Indonesia:\n\nPertanyaan: ${question}`,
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
    answer: buildContextualFallbackReply(question, body.scanContext),
  });
}
