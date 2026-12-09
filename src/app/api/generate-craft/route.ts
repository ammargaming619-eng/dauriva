import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { generateLocalCraftGuide } from "@/lib/data/craft-ideas";
import type { GeneratedCraftStep } from "@/lib/types";

interface GenerateCraftBody {
  material?: string;
  category?: string;
  craftTitle?: string;
}

const CRAFT_GUIDE_SCHEMA = {
  type: "object",
  properties: {
    toolsAndMaterials: {
      type: "array",
      items: { type: "string" },
    },
    steps: {
      type: "array",
      items: {
        type: "object",
        properties: {
          stepNumber: { type: "number" },
          title: { type: "string" },
          description: { type: "string" },
        },
        required: ["stepNumber", "title", "description"],
      },
    },
  },
  required: ["toolsAndMaterials", "steps"],
};

export async function POST(req: Request) {
  let body: GenerateCraftBody = {};
  try {
    body = (await req.json()) as GenerateCraftBody;
  } catch {
    return NextResponse.json(
      { error: "Payload JSON tidak valid." },
      { status: 400 }
    );
  }

  const baseline = generateLocalCraftGuide({
    material: body.material,
    category: body.category,
    craftTitle: body.craftTitle,
  });

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json(baseline);
  }

  const defaultModel =
    process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
  const candidates = Array.from(
    new Set([defaultModel, "gemini-3.5-flash-lite", "gemini-2.5-flash"])
  );
  const ai = new GoogleGenAI({ apiKey });

  const prompt = [
    "Anda adalah Riva AI, mentor perakitan 3D dari platform DAURIVA.",
    `Buatkan panduan ringkas pembuatan karya "${baseline.craftTitle}" berbahan utama "${baseline.material}" (kategori: ${baseline.categoryLabel}).`,
    "Berikan 4 item toolsAndMaterials (alat & bahan tambahan rumah/sekolah) dan TEPAT 4 langkah perakitan praktis berbahasa Indonesia yang aman.",
    "DILARANG menyebut Rupiah atau uang tunai.",
  ].join(" ");

  for (const modelName of candidates) {
    try {
      const response = await ai.models.generateContent({
        model: modelName,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseJsonSchema: CRAFT_GUIDE_SCHEMA,
          temperature: 0.3,
        },
      });

      const rawText = response.text?.trim();
      if (!rawText) continue;

      const cleaned = rawText
        .replace(/^```json\s*/i, "")
        .replace(/^```\s*/i, "")
        .replace(/```$/i, "")
        .trim();
      const parsed = JSON.parse(cleaned) as {
        toolsAndMaterials?: unknown;
        steps?: unknown;
      };

      const tools = Array.isArray(parsed.toolsAndMaterials)
        ? parsed.toolsAndMaterials
            .filter((t): t is string => typeof t === "string" && t.trim().length > 0)
            .slice(0, 5)
        : baseline.toolsAndMaterials;

      const rawSteps = Array.isArray(parsed.steps) ? parsed.steps : [];
      const mergedSteps: GeneratedCraftStep[] = baseline.steps.map(
        (fallbackStep, idx) => {
          const candidate = rawSteps[idx] as
            | { title?: unknown; description?: unknown }
            | undefined;
          return {
            ...fallbackStep,
            stepNumber: idx + 1,
            title:
              typeof candidate?.title === "string" && candidate.title.trim()
                ? candidate.title.trim()
                : fallbackStep.title,
            description:
              typeof candidate?.description === "string" &&
              candidate.description.trim()
                ? candidate.description.trim()
                : fallbackStep.description,
          };
        }
      );

      return NextResponse.json({
        ...baseline,
        source: "gemini" as const,
        toolsAndMaterials: tools.length > 0 ? tools : baseline.toolsAndMaterials,
        steps: mergedSteps,
      });
    } catch (err) {
      console.warn(
        `[/api/generate-craft] Model ${modelName} error:`,
        err instanceof Error ? err.message : "Unknown error"
      );
    }
  }

  return NextResponse.json(baseline);
}
