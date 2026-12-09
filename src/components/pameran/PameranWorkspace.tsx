"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Heart, Plus, Search, Sparkles } from "lucide-react";
import { CraftArtworkVisual } from "@/components/kreasi/CraftArtworkVisual";
import { UploadCraftModal } from "@/components/kreasi/UploadCraftModal";
import { useAppState } from "@/context/AppStateContext";
import {
  CRAFT_SESSION_KEY,
  mapMaterialToWasteType,
} from "@/lib/data/craft-ideas";
import type {
  KreasiArtwork,
  KreasiWasteType,
  SelectedCraftSession,
} from "@/lib/types";
import { cn } from "@/lib/utils";

const Gallery3DScene = dynamic(
  () =>
    import("@/components/kreasi/Gallery3DScene").then(
      (mod) => mod.Gallery3DScene
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[540px] w-full items-center justify-center rounded-3xl border border-emerald-400/20 bg-[#062219] text-xs font-medium text-emerald-200/80 shadow-2xl sm:h-[600px]">
        Menyiapkan Panggung Pameran Virtual 3D...
      </div>
    ),
  }
);

export function PameranWorkspace() {
  const searchParams = useSearchParams();
  const { artworks, appreciateArtwork, addArtwork, refreshFromSupabase } =
    useAppState();

  useEffect(() => {
    void refreshFromSupabase();
  }, [refreshFromSupabase]);

  const openUploadParam = searchParams.get("openUpload");
  const paramTitle = searchParams.get("judul");
  const paramMaterial = searchParams.get("bahan");

  const [focusedIndex, setFocusedIndex] = useState<number>(0);
  const [gallerySearch, setGallerySearch] = useState<string>("");
  const [isUploadOpen, setIsUploadOpen] = useState<boolean>(false);
  const [uploadPrefill, setUploadPrefill] = useState<{
    title?: string;
    wasteType?: KreasiWasteType;
  }>({});
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const autoOpenedRef = useRef<boolean>(false);

  // Auto-open Upload Modal prefilled when navigated from /studio?openUpload=true
  useEffect(() => {
    if (openUploadParam !== "true" || autoOpenedRef.current) return;
    autoOpenedRef.current = true;

    let prefillTitle = paramTitle?.trim() || "";
    let prefillMaterial = paramMaterial?.trim() || "";

    if (!prefillTitle || !prefillMaterial) {
      try {
        const raw = window.sessionStorage.getItem(CRAFT_SESSION_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<SelectedCraftSession>;
          if (!prefillTitle && parsed.craftTitle) {
            prefillTitle = parsed.craftTitle;
          }
          if (!prefillMaterial && parsed.material) {
            prefillMaterial = parsed.material;
          }
        }
      } catch {
        // Ignore sessionStorage restrictions
      }
    }

    setUploadPrefill({
      title: prefillTitle || undefined,
      wasteType: prefillMaterial
        ? mapMaterialToWasteType(prefillMaterial)
        : "Botol PET",
    });
    setIsUploadOpen(true);
  }, [openUploadParam, paramMaterial, paramTitle]);

  useEffect(() => {
    if (!toastMsg) return;
    const t = setTimeout(() => setToastMsg(null), 5000);
    return () => clearTimeout(t);
  }, [toastMsg]);

  const handleUploadSubmit = (
    payload: Omit<KreasiArtwork, "id" | "appreciationPoints">
  ) => {
    addArtwork(payload);
    setFocusedIndex(0);
    setToastMsg(
      `Riva AI Curator menyetujui "${payload.title}"! Karya tayang di Podium #1 Pameran Virtual 3D (+50 Poin Hijau).`
    );
  };

  const filteredArtworks = useMemo(() => {
    const q = gallerySearch.trim().toLowerCase();
    if (!q) return artworks;
    return artworks.filter(
      (a) =>
        a.title.toLowerCase().includes(q) ||
        a.creator.toLowerCase().includes(q) ||
        a.wasteType.toLowerCase().includes(q) ||
        a.schoolOrClass.toLowerCase().includes(q)
    );
  }, [artworks, gallerySearch]);

  return (
    <div className="mx-auto w-full max-w-[1380px] space-y-6 px-4 sm:px-6">
      {/* Clean Header */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/80 bg-white/75 px-3 py-1 text-[11px] font-bold text-[#0F5132] shadow-2xs backdrop-blur-md">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Riva AI Curator • Galeri Komunitas Bantul
          </span>
          <h1 className="mt-2 text-2xl font-extrabold tracking-[-0.03em] text-[#05241B] sm:text-4xl">
            Pameran Virtual 3D &amp; Galeri Karya
          </h1>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2.5">
          <Link
            href="/studio"
            className="rounded-full border border-white/80 bg-white/70 px-4 py-2.5 text-xs font-semibold text-[#05241B] backdrop-blur-md hover:bg-white"
          >
            ← Kembali ke Studio 3D
          </Link>
          <button
            type="button"
            onClick={() => {
              setUploadPrefill({});
              setIsUploadOpen(true);
            }}
            className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full bg-[#05241B] px-5 text-xs font-semibold text-white shadow-lg shadow-emerald-950/20 transition-all hover:bg-[#0B3B2C] active:scale-[0.98]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Unggah Hasil Karya</span>
          </button>
        </div>
      </div>

      {toastMsg && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-2xl border border-white bg-white/90 px-4 py-3 text-xs font-semibold text-[#0F5132] shadow-md backdrop-blur-xl"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Main 3D Virtual Exhibition Stage */}
      <Gallery3DScene
        artworks={artworks}
        focusedIndex={focusedIndex}
        onSelectIndex={setFocusedIndex}
        onAppreciate={(id) => {
          appreciateArtwork(id);
          setToastMsg("+5 Poin Apresiasi tercatat di Dashboard!");
        }}
        onFallbackToGrid={() => {
          const gridEl = document.getElementById("galeri-komunitas-grid");
          gridEl?.scrollIntoView({ behavior: "smooth" });
        }}
      />

      {/* Community Artwork Gallery Grid */}
      <section id="galeri-komunitas-grid" className="space-y-4 pt-2">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/80 bg-white/65 p-4 shadow-sm backdrop-blur-xl">
          <div>
            <h2 className="text-lg font-extrabold text-[#05241B]">
              Galeri Karya Komunitas DAURIVA
            </h2>
            <p className="text-xs text-[#1E3A34]/75">
              Klik karya untuk menyorot di Panggung 3D atau beri +5 Poin
              Apresiasi.
            </p>
          </div>

          <div className="flex w-full items-center gap-3 sm:w-auto">
            <div className="relative min-w-0 flex-1 sm:w-64">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500"
                aria-hidden="true"
              />
              <input
                type="text"
                value={gallerySearch}
                onChange={(e) => setGallerySearch(e.target.value)}
                placeholder="Cari karya atau sekolah..."
                className="h-9 w-full rounded-full border border-white bg-white/85 pr-3 pl-9 text-xs text-[#05241B] focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <span className="tabular-metrics shrink-0 font-mono text-xs font-semibold text-[#0F5132]">
              {filteredArtworks.length} Karya
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredArtworks.map((art) => (
            <article
              key={art.id}
              className="flex min-w-0 flex-col justify-between rounded-3xl border border-white/85 bg-white/75 p-5 shadow-lg shadow-emerald-950/5 backdrop-blur-xl transition-all hover:bg-white/95"
            >
              <div>
                <div className="h-44 w-full overflow-hidden rounded-2xl border border-white bg-white/80">
                  <CraftArtworkVisual artwork={art} />
                </div>

                <div className="mt-4 flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="inline-block rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[10.5px] font-bold text-[#0F5132]">
                      {art.wasteType}
                    </span>
                    <h3 className="mt-2 truncate text-base font-bold text-[#05241B]">
                      {art.title}
                    </h3>
                    <p className="truncate text-xs text-zinc-600">
                      {art.creator} • {art.schoolOrClass}
                    </p>
                  </div>
                  <span className="tabular-metrics shrink-0 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-bold text-[#0F5132]">
                    {art.savedKg} kg
                  </span>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between gap-2 border-t border-zinc-200/70 pt-3">
                <button
                  type="button"
                  onClick={() => {
                    const idx = artworks.findIndex((a) => a.id === art.id);
                    if (idx >= 0) {
                      setFocusedIndex(idx);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }
                  }}
                  className="cursor-pointer text-xs font-semibold text-[#0F5132] hover:underline"
                >
                  Sorot di Podium 3D
                </button>

                <button
                  type="button"
                  onClick={() => {
                    appreciateArtwork(art.id);
                    setToastMsg(`+5 Poin Apresiasi untuk "${art.title}"!`);
                  }}
                  disabled={art.appreciatedByUser}
                  className={cn(
                    "inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors",
                    art.appreciatedByUser
                      ? "border-emerald-200 bg-emerald-50 text-[#0F5132]"
                      : "border-zinc-200 bg-white text-[#05241B] hover:border-emerald-300 hover:bg-emerald-50 hover:text-[#0F5132]"
                  )}
                >
                  <Heart
                    className={cn(
                      "h-3.5 w-3.5",
                      art.appreciatedByUser && "fill-[#0F5132] text-[#0F5132]"
                    )}
                    aria-hidden="true"
                  />
                  <span>
                    {art.appreciatedByUser
                      ? `Diapresiasi (${art.appreciationPoints})`
                      : `+5 Poin Apresiasi`}
                  </span>
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      <UploadCraftModal
        isOpen={isUploadOpen}
        onClose={() => setIsUploadOpen(false)}
        onSubmitArtwork={handleUploadSubmit}
        initialTitle={uploadPrefill.title}
        initialWasteType={uploadPrefill.wasteType}
      />
    </div>
  );
}
