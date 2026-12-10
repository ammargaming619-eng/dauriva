import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import type { SelectiveUpcycleContext } from "@/lib/types";

interface ChatHistoryItem {
  role: "user" | "assistant";
  text: string;
}

interface ChatRequestBody {
  message?: string;
  question?: string;
  history?: ChatHistoryItem[];
  upcycleContext?: SelectiveUpcycleContext | null;
}

function buildRivaFallbackReply(question: string): string {
  const q = question.toLowerCase();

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
    return "Rakit Studio 3D: Buka menu Pameran 3D (/kreasi), ikuti Garis Potong AR pada sepertiga atas botol PET, pasang sumbu kain kapiler, lalu isi media & bibit untuk klaim +40 Poin Hijau.";
  }

  if (
    q.includes("sewon") ||
    q.includes("kuota") ||
    q.includes("peta") ||
    q.includes("setor") ||
    q.includes("piyungan")
  ) {
    return "Info Kuota Bantul: Mitra Kompos Sewon saat ini 60% (Longgar), BS Mandiri Sewon 40% (Longgar), dan BS Gemah Ripah 78% (Tersedia). Jalur ke TPA Piyungan dialihkan otomatis.";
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

  return "Halo! Saya Riva, Copilot resmi DAURIVA. Silakan tanyakan cara Audit Bilas 2x botol PET, langkah rakitan Pot Hidroponik di Studio 3D, atau kuota Bank Sampah Sewon & Bantul.";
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

    const upcycleNote = body.upcycleContext
      ? `Konteks pengguna saat ini: sampah="${body.upcycleContext.detectedObject}", fungsi="${body.upcycleContext.selectedCategory}", alat_tersedia=${JSON.stringify(body.upcycleContext.availableTools)}, catatan="${body.upcycleContext.customNotes || "-"}". Wajib sesuaikan saran daur ulang hanya menggunakan alat tersebut.`
      : "";

    const systemInstruction = [
      "Anda adalah Riva, Copilot AI resmi dari platform DAURIVA (Daur, Inovasi & Value) untuk warga dan sekolah Adiwiyata di Kabupaten Bantul, DIY.",
      "Prinsip wajib: 100% non-tunai menggunakan Poin Hijau (dilarang keras menyebut Rupiah atau penarikan uang).",
      "Konteks data langsung: Mitra Kompos Sewon (60% longgar), BS Mandiri Sewon (40% longgar), BS Gemah Ripah (78% tersedia), TPA Regional Piyungan berstatus Penuh / Dialihkan.",
      upcycleNote,
      "Jawab ringkas (maksimal 3 kalimat), ramah, jelas, dan praktis dalam Bahasa Indonesia.",
    ]
      .filter(Boolean)
      .join(" ");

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
    answer: buildRivaFallbackReply(promptText),
  });
}
