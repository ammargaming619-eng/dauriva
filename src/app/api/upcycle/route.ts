import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import {
  UPCYCLE_TUTORIAL_PRESETS,
  matchUpcyclePreset,
} from "@/lib/data/upcycle-tutorials";
import type {
  UpcycleModelPreset,
  UpcycleStepIcon,
  UpcycleTutorialPlan,
  UpcycleTutorialStep,
} from "@/lib/types";

interface UpcycleRequestBody {
  materialsQuery?: string;
  scannedItems?: string[];
}

const UPCYCLE_SCHEMA = {
  type: "object",
  properties: {
    project_title: { type: "string" },
    difficulty: { type: "string", enum: ["Mudah", "Menengah"] },
    estimated_minutes: { type: "number" },
    saved_weight_kg: { type: "number" },
    bonus_points: { type: "number" },
    model_preset: {
      type: "string",
      enum: [
        "pet_hydroponic",
        "cardboard_organizer",
        "tin_can_craft",
        "ecobrick_module",
      ],
    },
    steps: {
      type: "array",
      items: {
        type: "object",
        properties: {
          step_number: { type: "number" },
          title: { type: "string" },
          description: { type: "string" },
          icon_type: {
            type: "string",
            enum: ["scissors", "sprout", "droplets", "wrench"],
          },
          tools_tags: { type: "array", items: { type: "string" } },
          material_tags: { type: "array", items: { type: "string" } },
          highlight_part: { type: "string" },
        },
        required: [
          "step_number",
          "title",
          "description",
          "icon_type",
          "tools_tags",
          "material_tags",
          "highlight_part",
        ],
      },
    },
  },
  required: [
    "project_title",
    "difficulty",
    "estimated_minutes",
    "saved_weight_kg",
    "bonus_points",
    "model_preset",
    "steps",
  ],
};

function sanitizeSteps(
  rawSteps: unknown,
  preset: UpcycleModelPreset
): UpcycleTutorialStep[] {
  const fallbackSteps = UPCYCLE_TUTORIAL_PRESETS[preset].steps;
  if (!Array.isArray(rawSteps) || rawSteps.length === 0) return fallbackSteps;

  return rawSteps.slice(0, 5).map((item, idx) => {
    const obj = item as Record<string, unknown>;
    const iconType: UpcycleStepIcon =
      obj.icon_type === "scissors" ||
      obj.icon_type === "sprout" ||
      obj.icon_type === "droplets" ||
      obj.icon_type === "wrench"
        ? obj.icon_type
        : fallbackSteps[idx % fallbackSteps.length]?.icon_type ?? "wrench";

    const tools = Array.isArray(obj.tools_tags)
      ? obj.tools_tags.filter((t): t is string => typeof t === "string")
      : ["Gunting"];
    const materials = Array.isArray(obj.material_tags)
      ? obj.material_tags.filter((m): m is string => typeof m === "string")
      : ["Bahan Terpilah"];

    return {
      step_number: idx + 1,
      title:
        typeof obj.title === "string" && obj.title
          ? obj.title
          : `Langkah ${idx + 1}`,
      description:
        typeof obj.description === "string" && obj.description
          ? obj.description
          : "Ikuti perakitan aman di lingkungan sekolah/rumah.",
      icon_type: iconType,
      tools_tags: tools.length > 0 ? tools : ["Gunting"],
      material_tags: materials.length > 0 ? materials : ["Bahan Terpilah"],
      highlight_part:
        typeof obj.highlight_part === "string" && obj.highlight_part
          ? obj.highlight_part
          : fallbackSteps[idx % fallbackSteps.length]?.highlight_part ?? "base",
    };
  });
}

export async function POST(req: Request) {
  let body: UpcycleRequestBody = {};
  try {
    body = (await req.json()) as UpcycleRequestBody;
  } catch {
    return NextResponse.json(
      { error: "Payload JSON tidak valid." },
      { status: 400 }
    );
  }

  const materialsQuery = (body.materialsQuery ?? "").trim();
  const scannedItems = Array.isArray(body.scannedItems)
    ? body.scannedItems.filter((s): s is string => typeof s === "string")
    : [];

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (apiKey && (materialsQuery.length > 0 || scannedItems.length > 0)) {
    const defaultModel =
      process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
    const candidates = Array.from(
      new Set([defaultModel, "gemini-3.5-flash-lite", "gemini-2.5-flash"])
    );
    const ai = new GoogleGenAI({ apiKey });
    const materialList = materialsQuery || scannedItems.join(", ");
    const prompt = [
      "Anda adalah Studio Tutorial Daur Ulang 3D untuk siswa & warga Bantul (Sekolah Adiwiyata).",
      `Bahan tersedia: ${materialList}.`,
      "Pilih model_preset paling cocok ('pet_hydroponic' | 'cardboard_organizer' | 'tin_can_craft' | 'ecobrick_module') dan buat 3-4 langkah perakitan praktis dalam Bahasa Indonesia.",
      "Gunakan bonus_points (25-45 Poin Hijau), DILARANG menyebut Rupiah/uang.",
    ].join(" ");

    let rawText = "";
    for (const modelName of candidates) {
      try {
        const response = await ai.models.generateContent({
          model: modelName,
          contents: prompt,
          config: {
            responseMimeType: "application/json",
            responseJsonSchema: UPCYCLE_SCHEMA,
            temperature: 0.3,
          },
        });
        const text = response.text?.trim() ?? "";
        if (text) {
          rawText = text;
          break;
        }
      } catch (err) {
        console.warn(
          `[/api/upcycle] Model ${modelName} error:`,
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
        const parsed = JSON.parse(cleanedJson) as Record<string, unknown>;
        const preset: UpcycleModelPreset =
          parsed.model_preset === "pet_hydroponic" ||
          parsed.model_preset === "cardboard_organizer" ||
          parsed.model_preset === "tin_can_craft" ||
          parsed.model_preset === "ecobrick_module"
            ? parsed.model_preset
            : matchUpcyclePreset(materialsQuery, scannedItems).model_preset;

        const plan: UpcycleTutorialPlan = {
          source: "gemini",
          project_title:
            typeof parsed.project_title === "string" && parsed.project_title
              ? parsed.project_title
              : UPCYCLE_TUTORIAL_PRESETS[preset].project_title,
          matched_materials: materialsQuery ? [materialsQuery] : scannedItems,
          difficulty: parsed.difficulty === "Menengah" ? "Menengah" : "Mudah",
          estimated_minutes:
            typeof parsed.estimated_minutes === "number"
              ? Math.max(10, Math.min(60, Math.round(parsed.estimated_minutes)))
              : 15,
          saved_weight_kg:
            typeof parsed.saved_weight_kg === "number"
              ? Number(Math.max(0.1, parsed.saved_weight_kg).toFixed(2))
              : 0.35,
          bonus_points:
            typeof parsed.bonus_points === "number"
              ? Math.max(20, Math.min(50, Math.round(parsed.bonus_points)))
              : 35,
          model_preset: preset,
          steps: sanitizeSteps(parsed.steps, preset),
        };
        return NextResponse.json(plan);
      } catch (err) {
        console.warn(
          "[/api/upcycle] JSON parse fallback to preset:",
          err instanceof Error ? err.message : "Unknown error"
        );
      }
    }
  }

  return NextResponse.json(matchUpcyclePreset(materialsQuery, scannedItems));
}
