"use client";

import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { CheckCircle2, ImagePlus, Loader2, Sparkles, X } from "lucide-react";
import { MascotCapsule } from "@/components/shared/MascotCapsule";
import { DIY_STEP_TEMPLATES } from "@/lib/data/kreasi-artworks";
import type { KreasiArtwork, KreasiWasteType } from "@/lib/types";
import { cn } from "@/lib/utils";

interface UploadCraftModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmitArtwork: (
    artwork: Omit<KreasiArtwork, "id" | "appreciationPoints">
  ) => void;
  initialTitle?: string;
  initialWasteType?: KreasiWasteType;
}

const WASTE_TYPE_OPTIONS: KreasiWasteType[] = [
  "Botol PET",
  "Kardus",
  "Plastik Kemasan",
  "Organik",
  "Botol Kaca",
];

const CURATOR_STAGES = [
  "Verifikasi keaslian foto karya",
  "Audit kesesuaian bahan daur ulang",
  "Publikasi ke Panggung Pameran 3D",
] as const;

export function UploadCraftModal({
  isOpen,
  onClose,
  onSubmitArtwork,
  initialTitle,
  initialWasteType,
}: UploadCraftModalProps) {
  const [title, setTitle] = useState(initialTitle ?? "");
  const [creator, setCreator] = useState("");
  const [schoolOrClass, setSchoolOrClass] = useState("XI RPL 1 • SMKN 1 Bantul");
  const [wasteType, setWasteType] = useState<KreasiWasteType>(
    initialWasteType ?? "Botol PET"
  );
  const [savedKg, setSavedKg] = useState("1.2");
  const [imageDataUrl, setImageDataUrl] = useState<string | undefined>(
    undefined
  );
  const [curatorStage, setCuratorStage] = useState<number>(0);

  useEffect(() => {
    if (!isOpen) return;
    const t = setTimeout(() => {
      if (initialTitle) setTitle(initialTitle);
      if (initialWasteType) setWasteType(initialWasteType);
      setCuratorStage(0);
    }, 0);
    return () => clearTimeout(t);
  }, [isOpen, initialTitle, initialWasteType]);

  if (!isOpen) return null;

  const steps = DIY_STEP_TEMPLATES[wasteType];
  const isCurating = curatorStage > 0;

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const rawDataUrl = reader.result;
      if (typeof rawDataUrl !== "string") return;

      const img = new window.Image();
      img.onload = () => {
        try {
          const maxDim = 720;
          const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
          const width = Math.max(1, Math.round(img.width * scale));
          const height = Math.max(1, Math.round(img.height * scale));
          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.drawImage(img, 0, 0, width, height);
            setImageDataUrl(canvas.toDataURL("image/jpeg", 0.82));
            return;
          }
        } catch {
          // Fall back to raw DataURL if canvas compression fails
        }
        setImageDataUrl(rawDataUrl);
      };
      img.onerror = () => setImageDataUrl(rawDataUrl);
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isCurating) return;

    const numericKg = Number.parseFloat(savedKg);

    setCuratorStage(1);
    await new Promise((r) => setTimeout(r, 520));
    setCuratorStage(2);
    await new Promise((r) => setTimeout(r, 520));
    setCuratorStage(3);
    await new Promise((r) => setTimeout(r, 480));

    onSubmitArtwork({
      title: title.trim() || `Karya ${wasteType} Terpilah`,
      creator: creator.trim() || "Siswa Adiwiyata",
      schoolOrClass: schoolOrClass.trim() || "SMKN 1 Bantul",
      wasteType,
      savedKg: Number.isFinite(numericKg) && numericKg > 0 ? numericKg : 1.0,
      imageDataUrl,
      presetVariant:
        wasteType === "Botol PET"
          ? "hydroponic"
          : wasteType === "Kardus"
            ? "organizer"
            : wasteType === "Plastik Kemasan"
              ? "woven-bag"
              : wasteType === "Organik"
                ? "composter"
                : "glass-lamp",
      steps,
    });
    setTitle("");
    setCreator("");
    setImageDataUrl(undefined);
    setCuratorStage(0);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="upload-craft-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#05241B]/55 p-4 backdrop-blur-sm"
    >
      <div className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-3xl border border-white bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between gap-2 border-b border-zinc-200 pb-4">
          <div>
            <h2
              id="upload-craft-title"
              className="text-lg font-extrabold text-[#05241B]"
            >
              Unggah Hasil Karya (+50 Poin Hijau)
            </h2>
            <p className="text-xs text-zinc-500">
              Riva AI Curator memverifikasi karya sebelum tampil di Panggung 3D.
            </p>
          </div>
          <button
            type="button"
            disabled={isCurating}
            onClick={onClose}
            aria-label="Tutup modal"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-zinc-200 text-zinc-500 hover:text-[#05241B] disabled:opacity-40"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {isCurating ? (
          <div className="mt-5 rounded-2xl border border-emerald-400/25 bg-[#05241B] p-5 text-white">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/95">
                <MascotCapsule size="xs" status="scan" animate />
              </span>
              <div>
                <p className="text-sm font-bold text-white">
                  Riva AI Curator Sedang Memeriksa...
                </p>
                <p className="text-[11px] text-emerald-200/80">
                  Menyiapkan +50 Poin Hijau &amp; Podium #1 Pameran Virtual
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-2.5">
              {CURATOR_STAGES.map((stageLabel, idx) => {
                const stepNum = idx + 1;
                const done = curatorStage > stepNum;
                const active = curatorStage === stepNum;
                return (
                  <div
                    key={stageLabel}
                    className={cn(
                      "flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition-all",
                      done
                        ? "border-emerald-400/40 bg-emerald-500/20 text-emerald-200"
                        : active
                          ? "border-emerald-400 bg-white/15 text-white"
                          : "border-white/10 bg-white/5 text-white/45"
                    )}
                  >
                    {done ? (
                      <CheckCircle2
                        className="h-4 w-4 shrink-0 text-emerald-300"
                        aria-hidden="true"
                      />
                    ) : active ? (
                      <Loader2
                        className="h-4 w-4 shrink-0 animate-spin text-emerald-300"
                        aria-hidden="true"
                      />
                    ) : (
                      <span className="h-4 w-4 shrink-0 rounded-full border border-white/30" />
                    )}
                    <span>
                      {stepNum}. {stageLabel}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <form onSubmit={(e) => void handleSubmit(e)} className="mt-4 space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#05241B]">
                  Judul Karya
                </label>
                <input
                  type="text"
                  required
                  placeholder="Mis. Pot Hidroponik Kelas"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full rounded-xl border border-zinc-200 bg-[#FAFAFA] px-3 py-2 text-sm text-[#05241B] focus:border-[#15803D] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#05241B]">
                  Nama Pembuat
                </label>
                <input
                  type="text"
                  required
                  placeholder="Mis. Bagus Kurniawan"
                  value={creator}
                  onChange={(e) => setCreator(e.target.value)}
                  className="w-full rounded-xl border border-zinc-200 bg-[#FAFAFA] px-3 py-2 text-sm text-[#05241B] focus:border-[#15803D] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="sm:col-span-1">
                <label className="mb-1 block text-xs font-semibold text-[#05241B]">
                  Bahan Utama
                </label>
                <select
                  value={wasteType}
                  onChange={(e) =>
                    setWasteType(e.target.value as KreasiWasteType)
                  }
                  className="w-full rounded-xl border border-zinc-200 bg-[#FAFAFA] px-3 py-2 text-sm text-[#05241B] focus:border-[#15803D] focus:outline-none"
                >
                  {WASTE_TYPE_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-1">
                <label className="mb-1 block text-xs font-semibold text-[#05241B]">
                  Berat Diselamatkan (kg)
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0.1"
                  max="50"
                  value={savedKg}
                  onChange={(e) => setSavedKg(e.target.value)}
                  className="tabular-metrics w-full rounded-xl border border-zinc-200 bg-[#FAFAFA] px-3 py-2 font-mono text-sm text-[#05241B] focus:border-[#15803D] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-1">
                <label className="mb-1 block text-xs font-semibold text-[#05241B]">
                  Sekolah / Komunitas
                </label>
                <input
                  type="text"
                  value={schoolOrClass}
                  onChange={(e) => setSchoolOrClass(e.target.value)}
                  className="w-full rounded-xl border border-zinc-200 bg-[#FAFAFA] px-3 py-2 text-sm text-[#05241B] focus:border-[#15803D] focus:outline-none"
                />
              </div>
            </div>

            {/* Photo upload */}
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#05241B]">
                Foto Hasil Karya Fisik
              </label>
              <label className="flex cursor-pointer items-center justify-center gap-3 rounded-2xl border border-dashed border-zinc-300 bg-[#FAFAFA] px-4 py-3 text-xs font-medium text-zinc-600 hover:border-[#15803D] hover:text-[#15803D]">
                {imageDataUrl ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={imageDataUrl}
                    alt="Pratinjau foto karya"
                    className="h-12 w-12 shrink-0 rounded-lg border border-zinc-200 object-cover"
                  />
                ) : (
                  <ImagePlus className="h-4 w-4 shrink-0" aria-hidden="true" />
                )}
                <span>
                  {imageDataUrl
                    ? "Foto siap diverifikasi Riva AI Curator (Klik ganti)"
                    : "Pilih foto hasil daur ulang (JPG/PNG)"}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            </div>

            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-3.5">
              <p className="flex items-center gap-1.5 text-xs font-bold text-[#0F5132]">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Ringkasan Verifikasi Riva Curator ({wasteType})
              </p>
              <ol className="mt-2 space-y-1 text-[11px] leading-relaxed text-zinc-700">
                {CURATOR_STAGES.map((stage, i) => (
                  <li key={stage}>
                    <strong className="font-mono text-[#0F5132]">
                      0{i + 1}.
                    </strong>{" "}
                    {stage}
                  </li>
                ))}
              </ol>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="cursor-pointer rounded-full border border-zinc-200 bg-white px-4 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50"
              >
                Batal
              </button>
              <button
                type="submit"
                className="cursor-pointer rounded-full bg-[#05241B] px-5 py-2 text-xs font-semibold text-white hover:bg-[#0B3B2C]"
              >
                Verifikasi &amp; Tayangkan (+50 Poin)
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
