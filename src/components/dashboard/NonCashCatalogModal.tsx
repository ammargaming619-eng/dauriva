"use client";

import { Award, Gift, Leaf, Sprout, Ticket, X } from "lucide-react";
import { AnimatedNumber } from "@/components/dashboard/AnimatedNumber";
import { formatNumber } from "@/lib/utils";

interface NonCashReward {
  id: string;
  title: string;
  category: string;
  costPoints: number;
  description: string;
  icon: "sprout" | "leaf" | "ticket" | "award";
}

const NON_CASH_CATALOG: NonCashReward[] = [
  {
    id: "rew-bibit",
    title: "Bibit Cabai & Tomat Organik",
    category: "Kebun Sekolah / Rumah",
    costPoints: 350,
    description:
      "Paket 2 polibag bibit tanaman produktif siap tanam dari mitra TPS3R Sewon.",
    icon: "sprout",
  },
  {
    id: "rew-kompos",
    title: "Pupuk Kompos Organik (2 kg)",
    category: "Mitra Kompos Panggungharjo",
    costPoints: 450,
    description:
      "Kompos matang hasil olahan sampah daun dan sisa dapur Kabupaten Bantul.",
    icon: "leaf",
  },
  {
    id: "rew-kantin",
    title: "Voucher Tumbler & Minuman Sehat",
    category: "Kantin Sekolah Adiwiyata",
    costPoints: 250,
    description:
      "Tukar di kantin sekolah menggunakan tumbler pribadi (bebas gelas sekali pakai).",
    icon: "ticket",
  },
  {
    id: "rew-sertifikat",
    title: "Sertifikat Digital Pelopor Adiwiyata",
    category: "Rekam Prestasi Sekolah",
    costPoints: 600,
    description:
      "Piagam digital pengakuan kontribusi pengalihan sampah untuk rapor ekstrakurikuler.",
    icon: "award",
  },
];

export function NonCashCatalogModal({
  isOpen,
  greenPoints,
  onClose,
  onRedeem,
}: {
  isOpen: boolean;
  greenPoints: number;
  onClose: () => void;
  onRedeem: (title: string, costPoints: number) => void;
}) {
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="non-cash-catalog-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#02110C]/70 p-4 backdrop-blur-sm"
    >
      <div className="max-h-[90dvh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-emerald-400/25 bg-[#062219]/95 p-6 text-white shadow-2xl backdrop-blur-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-white/15 pb-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3 py-1 text-[11px] font-semibold text-emerald-200">
              <Gift className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
              100% Non-Tunai • Ekologis &amp; Edukatif
            </span>
            <h2
              id="non-cash-catalog-title"
              className="mt-2 text-lg font-bold text-white sm:text-xl"
            >
              Katalog Tukar Non-Tunai &amp; Kantin Sekolah
            </h2>
            <p className="mt-0.5 text-xs text-emerald-100/75">
              Saldo aktif Anda:{" "}
              <strong className="tabular-metrics font-mono text-emerald-300">
                <AnimatedNumber value={greenPoints} /> Poin Hijau
              </strong>
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup katalog"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-white/10 text-emerald-100 hover:bg-white/20 hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          {NON_CASH_CATALOG.map((item) => {
            const affordable = greenPoints >= item.costPoints;
            return (
              <div
                key={item.id}
                className="flex flex-col justify-between rounded-2xl border border-white/15 bg-white/[0.06] p-4 backdrop-blur-md"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-400/30 bg-emerald-500/15 text-emerald-300">
                      {item.icon === "sprout" && <Sprout className="h-4 w-4" />}
                      {item.icon === "leaf" && <Leaf className="h-4 w-4" />}
                      {item.icon === "ticket" && <Ticket className="h-4 w-4" />}
                      {item.icon === "award" && <Award className="h-4 w-4" />}
                    </span>
                    <span className="tabular-metrics rounded-full border border-emerald-400/25 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-xs font-bold text-emerald-300">
                      {formatNumber(item.costPoints)} Poin
                    </span>
                  </div>

                  <p className="mt-3 text-[11px] font-medium text-emerald-200/70">
                    {item.category}
                  </p>
                  <h3 className="text-sm font-bold text-white">{item.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-emerald-100/70">
                    {item.description}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={!affordable}
                  onClick={() => onRedeem(item.title, item.costPoints)}
                  className="mt-4 inline-flex h-9 w-full cursor-pointer items-center justify-center rounded-xl bg-[#146C43] px-4 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#10B981] disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-white/40"
                >
                  {affordable ? "Tukar Non-Tunai" : "Poin Belum Cukup"}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
