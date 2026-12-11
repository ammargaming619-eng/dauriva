"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  BarChart3,
  Box,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  Lock,
  MapPin,
  Pause,
  Play,
  ScanLine,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
} from "lucide-react";
import { AnimatedNumber } from "@/components/dashboard/AnimatedNumber";
import {
  WasteCompositionChart,
  type ChartRange,
} from "@/components/dashboard/WasteCompositionChart";
import { CraftArtworkVisual } from "@/components/kreasi/CraftArtworkVisual";
import { useAppState } from "@/context/AppStateContext";
import {
  DIY_REGIONS,
  formatValidationRelativeTime,
  getStatusDisplayLabel,
  getValidationSourceLabel,
} from "@/lib/data/bantul-locations";
import { SCHOOL_LEADERBOARD } from "@/lib/data/school-leaderboard";
import type { ActivityLogEntry, DiyRegion } from "@/lib/types";
import { cn, formatNumber } from "@/lib/utils";

type SidebarSectionId =
  | "ringkasan"
  | "log-aktivitas"
  | "kurasi-karya"
  | "kuota-mitra"
  | "data-uji";

type ActivityFilterTab = "semua" | "scan" | "upload";

interface PengelolaActivityRow {
  id: string;
  userName: string;
  userOrigin: string;
  activityBadge: string;
  filterKind: "scan" | "upload" | "other";
  timeLabel: string;
  points: number;
  statusLabel: string;
  kgAmount: number;
  isLiveUserEntry: boolean;
}

const SEEDED_WARGA_ACTIVITY_IDS = new Set(["act-1", "act-2", "act-3", "act-4"]);

const SAMPLE_PENGELOLA_ROWS: Omit<PengelolaActivityRow, "isLiveUserEntry">[] = [
  {
    id: "sample-p-1",
    userName: "Raka Pratama",
    userOrigin: "Komunitas Pemuda Sewon",
    activityBadge: "Scan AI • Botol PET Bersih",
    filterKind: "scan",
    timeLabel: "Baru Saja",
    points: 40,
    statusLabel: "Terverifikasi AI",
    kgAmount: 0.9,
  },
  {
    id: "sample-p-2",
    userName: "Nadia Putri",
    userOrigin: "Pelajar SMA Bantul",
    activityBadge: "Unggah Karya • Pot Hidroponik",
    filterKind: "upload",
    timeLabel: "5 mnt lalu",
    points: 50,
    statusLabel: "Terverifikasi AI",
    kgAmount: 1.2,
  },
  {
    id: "sample-p-3",
    userName: "Bima Saputra",
    userOrigin: "Karang Taruna Kasihan",
    activityBadge: "Audit Bilas 2x • Kardus Kering",
    filterKind: "scan",
    timeLabel: "12 mnt lalu",
    points: 80,
    statusLabel: "Terverifikasi AI",
    kgAmount: 2.1,
  },
  {
    id: "sample-p-4",
    userName: "Siti Aminah",
    userOrigin: "Warga RT 04 Badegan",
    activityBadge: "Setor Organik • Sisa Rumah Tangga",
    filterKind: "other",
    timeLabel: "25 mnt lalu",
    points: 20,
    statusLabel: "Terverifikasi AI",
    kgAmount: 1.5,
  },
  {
    id: "sample-p-5",
    userName: "Dimas Pratama",
    userOrigin: "X DKV 2 SMAN 1 Bantul",
    activityBadge: "Unggah Karya • Organizer Meja Kardus",
    filterKind: "upload",
    timeLabel: "38 mnt lalu",
    points: 50,
    statusLabel: "Terverifikasi AI",
    kgAmount: 0.9,
  },
  {
    id: "sample-p-6",
    userName: "Tim Adiwiyata 9B",
    userOrigin: "SMPN 1 Sewon",
    activityBadge: "Unggah Karya • Komposter Takakura",
    filterKind: "upload",
    timeLabel: "52 mnt lalu",
    points: 50,
    statusLabel: "Terverifikasi AI",
    kgAmount: 4.5,
  },
];

const SIDEBAR_ITEMS: {
  id: SidebarSectionId;
  label: string;
  icon: typeof BarChart3;
}[] = [
  { id: "ringkasan", label: "Ringkasan & Volume", icon: BarChart3 },
  { id: "log-aktivitas", label: "Log Aktivitas Scan", icon: ScanLine },
  { id: "kurasi-karya", label: "Kurasi Karya 3D", icon: Box },
  { id: "kuota-mitra", label: "Kuota Mitra & Kios", icon: Users },
  { id: "data-uji", label: "Data Uji & Ekspor", icon: Download },
];

const FILTER_TABS: { id: ActivityFilterTab; label: string }[] = [
  { id: "semua", label: "Semua Aktivitas" },
  { id: "scan", label: "Scan AI" },
  { id: "upload", label: "Unggah Karya" },
];

function inferFilterKind(entry: ActivityLogEntry): "scan" | "upload" | "other" {
  if (entry.activityType === "scan") return "scan";
  if (entry.activityType === "upload") return "upload";

  const text = `${entry.title} ${entry.locationOrModule}`.toLowerCase();
  if (text.includes("unggah karya") || text.includes("pameran")) {
    return "upload";
  }
  if (
    text.includes("scan") ||
    text.includes("pemindai") ||
    text.includes("kios")
  ) {
    return "scan";
  }
  return "other";
}

function formatRelativeTime(
  createdAtIso: string | undefined,
  fallbackLabel: string,
  nowMs: number | null
): string {
  if (!createdAtIso || nowMs === null) return fallbackLabel;
  const parsed = Date.parse(createdAtIso);
  if (Number.isNaN(parsed)) return fallbackLabel;

  const diffSeconds = Math.max(0, Math.floor((nowMs - parsed) / 1000));
  if (diffSeconds < 60) return "Baru Saja";
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes} mnt lalu`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours} jam lalu`;

  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(parsed));
}

function escapeCsvField(value: string | number): string {
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function PengelolaDashboard() {
  const {
    activities,
    artworks,
    divertedKg,
    locations,
    updateLocationLoad,
    recordScanTelemetry,
    refreshFromSupabase,
  } = useAppState();

  useEffect(() => {
    void refreshFromSupabase();
  }, [refreshFromSupabase]);

  const [activeSidebar, setActiveSidebar] =
    useState<SidebarSectionId>("log-aktivitas");
  const [filterTab, setFilterTab] = useState<ActivityFilterTab>("semua");
  const [regionFilter, setRegionFilter] = useState<"all" | DiyRegion>("all");
  const [chartRange, setChartRange] = useState<ChartRange>("7d");
  const [isLiveTelemetry, setIsLiveTelemetry] = useState<boolean>(true);
  const [nowMs, setNowMs] = useState<number | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    const initTimer = setTimeout(() => {
      setNowMs(Date.now());
    }, 0);
    const id = setInterval(() => {
      setNowMs(Date.now());
    }, 30000);
    return () => {
      clearTimeout(initTimer);
      clearInterval(id);
    };
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const t = setTimeout(() => setToastMsg(null), 4500);
    return () => clearTimeout(t);
  }, [toastMsg]);

  const realUserRows = useMemo<PengelolaActivityRow[]>(() => {
    return activities
      .filter(
        (act) =>
          !SEEDED_WARGA_ACTIVITY_IDS.has(act.id) &&
          act.greenPointsDelta >= 0 &&
          act.activityType !== "redeem"
      )
      .map((act) => {
        const kind = inferFilterKind(act);
        const defaultName =
          kind === "upload" ? "Kreator Dauriva" : "Kontributor Warga/Siswa";
        const defaultOrigin = act.locationOrModule || "DIY";
        const defaultBadge =
          act.materialBadge ??
          (kind === "upload"
            ? act.title
            : `Scan AI • ${act.title.replace(/^Audit Scan:\s*/i, "")}`);

        return {
          id: act.id,
          userName: act.userName?.trim() || defaultName,
          userOrigin: act.userOrigin?.trim() || defaultOrigin,
          activityBadge: defaultBadge,
          filterKind: kind,
          timeLabel: formatRelativeTime(
            act.createdAtIso,
            act.timestampLabel || "Baru Saja",
            nowMs
          ),
          points: act.greenPointsDelta,
          statusLabel: act.statusLabel ?? "Terverifikasi AI",
          kgAmount: act.kgAmount,
          isLiveUserEntry: true,
        };
      });
  }, [activities, nowMs]);

  const mergedRows = useMemo<PengelolaActivityRow[]>(() => {
    const hasNewUserEntries = realUserRows.length > 0;
    const samples: PengelolaActivityRow[] = SAMPLE_PENGELOLA_ROWS.map(
      (row, idx) => ({
        ...row,
        timeLabel:
          idx === 0 && hasNewUserEntries ? "2 mnt lalu" : row.timeLabel,
        isLiveUserEntry: false,
      })
    );
    return [...realUserRows, ...samples];
  }, [realUserRows]);

  const filteredRows = useMemo(() => {
    if (filterTab === "semua") return mergedRows;
    return mergedRows.filter((row) => row.filterKind === filterTab);
  }, [filterTab, mergedRows]);

  const activeDropoffs = useMemo(
    () => locations.filter((loc) => loc.type !== "tpa_tertutup"),
    [locations]
  );

  const filteredDropoffs = useMemo(
    () =>
      regionFilter === "all"
        ? activeDropoffs
        : activeDropoffs.filter((loc) => loc.region === regionFilter),
    [activeDropoffs, regionFilter]
  );

  const regionSummaries = useMemo(() => {
    return DIY_REGIONS.map((reg) => {
      const items = activeDropoffs.filter((l) => l.region === reg);
      const tersedia = items.filter((l) => l.status === "tersedia").length;
      const hampirPenuh = items.filter((l) => l.status === "hampir_penuh").length;
      const penuh = items.filter((l) => l.status === "penuh").length;
      const avgPercent =
        items.length > 0
          ? Math.round(
              items.reduce((sum, l) => sum + l.capacityPercent, 0) / items.length
            )
          : 0;
      const totalLoadKg = items.reduce(
        (sum, l) =>
          sum +
          (l.currentLoadKg ??
            Math.round(((l.maxCapacityKg ?? 1500) * l.capacityPercent) / 100)),
        0
      );
      const totalMaxKg = items.reduce(
        (sum, l) => sum + (l.maxCapacityKg ?? 1500),
        0
      );
      return {
        region: reg,
        total: items.length,
        tersedia,
        hampirPenuh,
        penuh,
        avgPercent,
        totalLoadKg,
        totalMaxKg,
      };
    });
  }, [activeDropoffs]);

  const totalSortedKg = useMemo(() => {
    const realRowsKg = realUserRows.reduce((sum, r) => sum + r.kgAmount, 0);
    return Number(
      (124.2 + Math.max(divertedKg, 18.6 + realRowsKg)).toFixed(1)
    );
  }, [divertedKg, realUserRows]);

  // Active contributors count (48 baseline + unique custom contributor names)
  const activeContributorsCount = useMemo(() => {
    const sampleNames = new Set(
      SAMPLE_PENGELOLA_ROWS.map((r) => r.userName.toLowerCase())
    );
    const customNames = new Set(
      realUserRows
        .map((r) => r.userName.toLowerCase())
        .filter(
          (name) =>
            !sampleNames.has(name) &&
            name !== "kontributor warga/siswa" &&
            name !== "pengguna kios qr"
        )
    );
    return 48 + customNames.size;
  }, [realUserRows]);

  // Curated 3D artworks count (14 archive + artworks.length -> 19 default)
  const curatedWorksCount = 14 + artworks.length;

  const nearestMitraSummary = useMemo(() => {
    const first =
      activeDropoffs.find((l) => l.id === "tps3r-panggungharjo") ??
      activeDropoffs[0];
    const second =
      activeDropoffs.find((l) => l.id === "bsi-kota-yogyakarta") ??
      activeDropoffs[1];

    const parts: string[] = [];
    if (first) {
      parts.push(
        `${first.name} [${first.region ?? "DIY"}] (${first.capacityPercent}% - ${getStatusDisplayLabel(first.status)})`
      );
    }
    if (second) {
      parts.push(
        `${second.name} [${second.region ?? "DIY"}] (${second.capacityPercent}% - ${getStatusDisplayLabel(second.status)})`
      );
    }
    return parts.join(" • ");
  }, [activeDropoffs]);

  const handleExportCsv = () => {
    const header = [
      "ID Log",
      "Nama Pengguna",
      "Asal Komunitas / Sekolah / RT",
      "Kategori Aktivitas",
      "Aktivitas & Material",
      "Berat Terpilah (kg)",
      "Tanggal & Waktu",
      "Poin Hijau",
      "Status Verifikasi",
      "Sumber Data",
    ];

    const rows = mergedRows.map((row) => [
      escapeCsvField(row.id),
      escapeCsvField(row.userName),
      escapeCsvField(row.userOrigin),
      escapeCsvField(
        row.filterKind === "scan"
          ? "Scan AI"
          : row.filterKind === "upload"
            ? "Unggah Karya"
            : "Setor & Lainnya"
      ),
      escapeCsvField(row.activityBadge),
      escapeCsvField(row.kgAmount.toFixed(2)),
      escapeCsvField(row.timeLabel),
      escapeCsvField(`+${row.points}`),
      escapeCsvField(row.statusLabel),
      escapeCsvField(
        row.isLiveUserEntry ? "Aktivitas Real-Time" : "Sampel Komunitas DIY"
      ),
    ]);

    const csvContent =
      "\uFEFF" + [header.join(","), ...rows.map((r) => r.join(","))].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "laporan-pengelola-dauriva.csv";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setToastMsg(
      `Berhasil mengunduh laporan-pengelola-dauriva.csv (${mergedRows.length} log aktivitas).`
    );
  };

  const handleInjectDemoTelemetry = () => {
    const sessionId = `demo-pengelola-${Date.now()}`;
    recordScanTelemetry({
      scanSessionId: sessionId,
      summaryTitle: "Audit Scan: Botol PET & Kardus",
      materialLabel: "Botol PET Bersih + Kardus",
      primaryStream: "anorganik",
      divertedKgAmount: 1.4,
      pointsEarned: 45,
      isKiosk: false,
    });
    setActiveSidebar("log-aktivitas");
    setFilterTab("semua");
    setToastMsg("Simulasi log Scan AI baru ditambahkan ke urutan teratas tabel.");
  };

  return (
    <div className="mx-auto w-full max-w-[1380px] space-y-5 px-4 sm:px-6">
      {toastMsg && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-2xl border border-white bg-white/90 px-4 py-2.5 text-xs font-semibold text-[#0F5132] shadow-md backdrop-blur-xl"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Top Banner Header */}
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-white bg-white/95 px-5 py-4 shadow-lg shadow-emerald-950/6 backdrop-blur-xl sm:px-7">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-lg font-extrabold tracking-[-0.025em] text-[#05241B] sm:text-xl lg:text-[22px]">
            Dashboard Pengelola • Kontribusi Masyarakat &amp; Sekolah DIY
          </h1>

          <button
            type="button"
            onClick={() => setIsLiveTelemetry((v) => !v)}
            title={
              isLiveTelemetry
                ? "Klik untuk jeda status Live Telemetry DIY"
                : "Klik untuk aktifkan Live Telemetry DIY"
            }
            className={cn(
              "inline-flex cursor-pointer items-center gap-2 rounded-full px-3.5 py-1 text-xs font-semibold shadow-xs transition-all active:scale-[0.98]",
              isLiveTelemetry
                ? "bg-[#108A65] text-white"
                : "border border-zinc-200 bg-zinc-100 text-zinc-700"
            )}
          >
            <span
              className={cn(
                "h-2 w-2 rounded-full",
                isLiveTelemetry
                  ? "animate-pulse bg-emerald-200 shadow-[0_0_8px_#FFFFFF]"
                  : "bg-zinc-400"
              )}
            />
            <span>
              {isLiveTelemetry ? "Live Telemetry DIY" : "Telemetry Dijeda"}
            </span>
            {isLiveTelemetry ? (
              <Pause className="h-3 w-3 opacity-80" aria-hidden="true" />
            ) : (
              <Play className="h-3 w-3" aria-hidden="true" />
            )}
          </button>
        </div>

        <span className="inline-flex items-center rounded-full border border-zinc-200/90 bg-zinc-50 px-3.5 py-1.5 text-xs font-semibold text-[#05241B]">
          Mode Pengelola Aktif
        </span>
      </header>

      {/* 2-Column Layout: Left Sidebar + Right Main Admin Area */}
      <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-[270px_minmax(0,1fr)]">
        {/* LEFT COLUMN: Pengelola Sidebar */}
        <aside className="flex flex-col justify-between rounded-3xl border border-white bg-white/95 p-5 shadow-xl shadow-emerald-950/8 backdrop-blur-xl">
          <div>
            {/* Sidebar Title with Circular Seal Emblem */}
            <div className="flex items-center gap-3 border-b border-zinc-100 pb-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-emerald-200 bg-gradient-to-br from-emerald-50 to-teal-100 shadow-xs">
                <svg
                  viewBox="0 0 40 40"
                  className="h-7 w-7"
                  aria-hidden="true"
                >
                  <circle
                    cx="20"
                    cy="20"
                    r="17"
                    fill="#05241B"
                    stroke="#10B981"
                    strokeWidth="2"
                  />
                  <path
                    d="M20 9 L29 13 V20 C29 25.5 25 29.5 20 31.5 C15 29.5 11 25.5 11 20 V13 Z"
                    fill="#108A65"
                    stroke="#A7F3D0"
                    strokeWidth="1.4"
                  />
                  <path
                    d="M16.5 20.5 L19 23 L24 17.5"
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <h2 className="text-sm font-extrabold leading-snug text-[#05241B]">
                Panel Pengelola • Masyarakat &amp; Sekolah
              </h2>
            </div>

            {/* 5 Vertical Navigation Items */}
            <nav
              aria-label="Navigasi panel pengelola"
              className="mt-4 space-y-1.5"
            >
              {SIDEBAR_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeSidebar === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveSidebar(item.id)}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      "flex w-full cursor-pointer items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-[13px] transition-all active:scale-[0.99]",
                      isActive
                        ? "bg-[#05241B] font-semibold text-white shadow-md shadow-emerald-950/15"
                        : "font-medium text-[#1E3A34]/85 hover:bg-emerald-50/80 hover:text-[#05241B]"
                    )}
                  >
                    <Icon
                      className={cn(
                        "h-4 w-4 shrink-0",
                        isActive ? "text-emerald-300" : "text-[#108A65]"
                      )}
                      aria-hidden="true"
                    />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Bottom Sidebar Action: Unduh Laporan CSV */}
          <div className="mt-6 border-t border-zinc-100 pt-4">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#108A65] px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-emerald-950/15 transition-all hover:bg-[#0D7555] active:scale-[0.98]"
            >
              <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Unduh Laporan CSV</span>
            </button>
          </div>
        </aside>

        {/* RIGHT COLUMN: Main Admin Area */}
        <div className="min-w-0 space-y-5">
          {/* Top Row: 3 High-Contrast KPI Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {/* KPI Card 1: Dark Obsidian-Emerald Card */}
            <div className="relative flex flex-col justify-between overflow-hidden rounded-3xl bg-[#05241B] p-5 text-white shadow-xl shadow-emerald-950/20">
              <div className="flex items-start justify-between">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/10">
                  <Trash2
                    className="h-4 w-4 text-emerald-300"
                    aria-hidden="true"
                  />
                </span>
              </div>

              <div className="mt-4 flex items-end justify-between gap-3">
                <div>
                  <p className="tabular-metrics text-3xl font-extrabold tracking-tight text-white sm:text-[34px]">
                    <AnimatedNumber
                      value={totalSortedKg}
                      decimals={1}
                      suffix=" kg"
                    />
                  </p>
                  <p className="mt-1 text-xs font-medium text-emerald-100/85">
                    Total Sampah Terpilah
                  </p>
                  <p className="mt-0.5 text-[11px] font-semibold text-emerald-300">
                    +92% Bebas TPA Piyungan
                  </p>
                </div>

                {/* Upward Green Sparkline SVG */}
                <svg
                  viewBox="0 0 88 38"
                  className="h-10 w-20 shrink-0 overflow-visible"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient
                      id="pengelola-sparkline"
                      x1="0"
                      y1="0"
                      x2="1"
                      y2="0"
                    >
                      <stop offset="0%" stopColor="#10B981" stopOpacity="0.4" />
                      <stop offset="100%" stopColor="#6EE7B7" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M 4 31 C 18 30, 24 21, 36 22 C 48 23, 55 11, 68 14 C 75 15, 79 9, 83 6"
                    fill="none"
                    stroke="url(#pengelola-sparkline)"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                  <circle
                    cx="83"
                    cy="6"
                    r="3.2"
                    fill="#6EE7B7"
                    className="drop-shadow-[0_0_6px_#34D399]"
                  />
                </svg>
              </div>
            </div>

            {/* KPI Card 2: White High-Contrast Card (Warga & Siswa Aktif) */}
            <div className="flex flex-col justify-between rounded-3xl border border-white bg-white/95 p-5 shadow-xl shadow-emerald-950/6 backdrop-blur-xl">
              <div>
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-100 bg-emerald-50/80">
                  <Users
                    className="h-4 w-4 text-[#108A65]"
                    aria-hidden="true"
                  />
                </span>
              </div>

              <div className="mt-4">
                <p className="tabular-metrics text-3xl font-extrabold tracking-tight text-[#05241B] sm:text-[34px]">
                  <AnimatedNumber value={activeContributorsCount} />
                </p>
                <p className="mt-1 text-sm font-bold text-[#05241B]">
                  Warga &amp; Siswa Aktif
                </p>
                <p className="mt-0.5 text-[11px] font-medium text-zinc-500">
                  Masyarakat &amp; Sekolah • Aktif Hari Ini
                </p>
              </div>
            </div>

            {/* KPI Card 3: White High-Contrast Card (Karya Terkurasi AI) */}
            <div className="flex flex-col justify-between rounded-3xl border border-white bg-white/95 p-5 shadow-xl shadow-emerald-950/6 backdrop-blur-xl">
              <div>
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-100 bg-emerald-50/80">
                  <Sparkles
                    className="h-4 w-4 text-[#108A65]"
                    aria-hidden="true"
                  />
                </span>
              </div>

              <div className="mt-4">
                <p className="tabular-metrics text-3xl font-extrabold tracking-tight text-[#05241B] sm:text-[34px]">
                  <AnimatedNumber value={curatedWorksCount} />
                </p>
                <p className="mt-1 text-sm font-bold text-[#05241B]">
                  Karya Terkurasi AI
                </p>
                <p className="mt-0.5 text-[11px] font-medium text-zinc-500">
                  Studio 3D • Lolos Kurasi Riva
                </p>
              </div>
            </div>
          </div>

          {/* ACTIVE SIDEBAR PANEL */}
          {activeSidebar === "log-aktivitas" && (
            <section
              aria-labelledby="realtime-table-heading"
              className="rounded-3xl border border-white bg-white/95 p-5 shadow-xl shadow-emerald-950/6 backdrop-blur-xl sm:p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2
                  id="realtime-table-heading"
                  className="text-base font-extrabold tracking-tight text-[#05241B] sm:text-lg"
                >
                  Pantauan Aktivitas Scan &amp; Unggah Karya Real-Time
                </h2>
              </div>

              {/* Quick Filter Tabs */}
              <div
                role="tablist"
                aria-label="Filter aktivitas pengelola"
                className="mt-4 flex flex-wrap items-center gap-2"
              >
                {FILTER_TABS.map((tab) => {
                  const selected = filterTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => setFilterTab(tab.id)}
                      className={cn(
                        "cursor-pointer rounded-full px-4 py-1.5 text-xs font-semibold transition-all active:scale-[0.98]",
                        selected
                          ? "bg-[#108A65] text-white shadow-sm"
                          : "border border-zinc-200/80 bg-zinc-50 text-[#1E3A34]/80 hover:bg-emerald-50 hover:text-[#05241B]"
                      )}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {/* Real-Time Table */}
              <div className="mt-4 overflow-x-auto rounded-2xl border border-zinc-100 bg-white">
                <table className="w-full min-w-[680px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-zinc-100 bg-zinc-50/70 text-[11px] font-semibold text-zinc-500">
                      <th scope="col" className="px-4 py-3">
                        Pengguna
                      </th>
                      <th scope="col" className="px-4 py-3">
                        Aktivitas &amp; Material
                      </th>
                      <th scope="col" className="px-4 py-3">
                        Tanggal &amp; Waktu
                      </th>
                      <th scope="col" className="px-4 py-3">
                        Poin
                      </th>
                      <th scope="col" className="px-4 py-3">
                        Status
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 text-xs">
                    {filteredRows.length === 0 ? (
                      <tr>
                        <td
                          colSpan={5}
                          className="px-4 py-8 text-center text-xs text-zinc-500"
                        >
                          Belum ada aktivitas pada kategori filter ini.
                        </td>
                      </tr>
                    ) : (
                      filteredRows.map((row) => (
                        <tr
                          key={row.id}
                          className={cn(
                            "transition-colors hover:bg-emerald-50/40",
                            row.isLiveUserEntry && "bg-emerald-50/25"
                          )}
                        >
                          <td className="px-4 py-3.5 font-semibold text-[#05241B]">
                            <span>{row.userName}</span>{" "}
                            <span className="font-medium text-zinc-500">
                              • {row.userOrigin}
                            </span>
                          </td>
                          <td className="px-4 py-3.5">
                            <span className="inline-flex items-center rounded-full border border-zinc-200/90 bg-zinc-50 px-3 py-1 text-[11px] font-semibold text-[#05241B]">
                              {row.activityBadge}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 whitespace-nowrap text-zinc-600">
                            {row.timeLabel}
                          </td>
                          <td className="tabular-metrics px-4 py-3.5 font-mono font-bold whitespace-nowrap text-[#05241B]">
                            +{formatNumber(row.points)} Poin
                          </td>
                          <td className="px-4 py-3.5 whitespace-nowrap">
                            <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-[#108A65]">
                              {row.statusLabel}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Bottom Nearest Partner Capacity Info Strip */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-200/80 bg-zinc-50/85 px-4 py-3 text-xs text-zinc-700">
                <p>
                  <strong className="font-bold text-[#05241B]">
                    Kapasitas Mitra Terdekat:
                  </strong>{" "}
                  {nearestMitraSummary}
                </p>
                <button
                  type="button"
                  onClick={() => setActiveSidebar("kuota-mitra")}
                  className="cursor-pointer font-semibold text-[#108A65] hover:underline"
                >
                  Atur Kuota →
                </button>
              </div>
            </section>
          )}

          {activeSidebar === "ringkasan" && (
            <div className="space-y-5">
              <section className="rounded-3xl border border-white bg-white/95 p-5 shadow-xl shadow-emerald-950/6 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-extrabold text-[#05241B] sm:text-lg">
                      Status Kapasitas 5 Wilayah DIY
                    </h2>
                    <p className="text-xs text-zinc-500">
                      Ringkasan real-time beban fasilitas TPST, TPS3R &amp; Bank
                      Sampah per kabupaten/kota di DIY.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveSidebar("kuota-mitra")}
                    className="cursor-pointer rounded-full bg-[#05241B] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0B3B2C]"
                  >
                    Kelola Tonase →
                  </button>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
                  {regionSummaries.map((item) => (
                    <button
                      key={item.region}
                      type="button"
                      onClick={() => {
                        setRegionFilter(item.region);
                        setActiveSidebar("kuota-mitra");
                      }}
                      className="cursor-pointer rounded-2xl border border-zinc-200/80 bg-zinc-50/75 p-3.5 text-left transition-all hover:border-emerald-400 hover:bg-emerald-50/50"
                    >
                      <p className="truncate text-xs font-extrabold text-[#05241B]">
                        {item.region}
                      </p>
                      <p className="tabular-metrics mt-1 font-mono text-xl font-extrabold text-[#108A65]">
                        {item.avgPercent}%
                      </p>
                      <p className="mt-1 text-[10.5px] text-zinc-600">
                        <span className="font-semibold text-emerald-700">
                          {item.tersedia} Tersedia
                        </span>
                        {item.hampirPenuh > 0
                          ? ` • ${item.hampirPenuh} Hampir`
                          : ""}
                        {item.penuh > 0 ? (
                          <span className="font-semibold text-rose-600">
                            {` • ${item.penuh} Penuh`}
                          </span>
                        ) : (
                          ""
                        )}
                      </p>
                    </button>
                  ))}
                </div>
              </section>

              <section className="rounded-3xl border border-white/20 bg-[#05241B] p-5 text-white shadow-xl sm:p-6">
                <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-base font-bold text-white sm:text-lg">
                      Komposisi Aliran Sampah Wilayah DIY
                    </h2>
                    <div className="mt-1.5 flex flex-wrap items-center gap-4 text-xs text-emerald-100/75">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-emerald-400" />
                        Organik
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-amber-400" />
                        Anorganik
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-rose-400" />
                        Residu
                      </span>
                    </div>
                  </div>

                  <div
                    role="group"
                    aria-label="Rentang waktu grafik pengelola"
                    className="inline-flex items-center rounded-full border border-white/20 bg-white/[0.06] p-0.5"
                  >
                    <button
                      type="button"
                      onClick={() => setChartRange("7d")}
                      className={cn(
                        "cursor-pointer rounded-full px-3 py-1 text-xs font-semibold transition-all",
                        chartRange === "7d"
                          ? "bg-white/25 text-white"
                          : "text-emerald-100/70 hover:text-white"
                      )}
                    >
                      7 Hari
                    </button>
                    <button
                      type="button"
                      onClick={() => setChartRange("30d")}
                      className={cn(
                        "cursor-pointer rounded-full px-3 py-1 text-xs font-semibold transition-all",
                        chartRange === "30d"
                          ? "bg-white/25 text-white"
                          : "text-emerald-100/70 hover:text-white"
                      )}
                    >
                      30 Hari
                    </button>
                  </div>
                </div>

                <WasteCompositionChart
                  isPengelola={true}
                  range={chartRange}
                  livePulseOffset={0}
                  isLive={isLiveTelemetry}
                />
              </section>

              <section className="rounded-3xl border border-white bg-white/95 p-5 shadow-xl shadow-emerald-950/6 sm:p-6">
                <h2 className="text-base font-extrabold text-[#05241B]">
                  Klasemen Kontribusi Sekolah Adiwiyata Se-DIY
                </h2>
                <div className="mt-3 overflow-x-auto rounded-2xl border border-zinc-100">
                  <table className="w-full min-w-[540px] border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-zinc-100 bg-zinc-50 text-[11px] font-semibold text-zinc-500">
                        <th className="px-4 py-2.5">Peringkat</th>
                        <th className="px-4 py-2.5">Sekolah</th>
                        <th className="px-4 py-2.5">Kecamatan</th>
                        <th className="px-4 py-2.5">Teralihkan</th>
                        <th className="px-4 py-2.5">Akurasi Pilah</th>
                        <th className="px-4 py-2.5">Grade</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100">
                      {SCHOOL_LEADERBOARD.map((s) => (
                        <tr key={s.id} className="hover:bg-emerald-50/40">
                          <td className="tabular-metrics px-4 py-3 font-mono font-bold text-[#108A65]">
                            #{s.rank}
                          </td>
                          <td className="px-4 py-3 font-semibold text-[#05241B]">
                            {s.schoolName}
                          </td>
                          <td className="px-4 py-3 text-zinc-600">
                            {s.district}
                          </td>
                          <td className="tabular-metrics px-4 py-3 font-mono font-semibold text-[#05241B]">
                            {formatNumber(s.divertedFromTpaKg)} kg
                          </td>
                          <td className="tabular-metrics px-4 py-3 font-mono text-zinc-700">
                            {s.sortingAccuracyPercent}%
                          </td>
                          <td className="px-4 py-3">
                            <span className="inline-flex rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-[#108A65]">
                              {s.raporGrade}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          )}

          {activeSidebar === "kurasi-karya" && (
            <section className="rounded-3xl border border-white bg-white/95 p-5 shadow-xl shadow-emerald-950/6 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-extrabold text-[#05241B] sm:text-lg">
                    Kurasi Karya 3D • Lolos Riva AI Curator
                  </h2>
                  <p className="text-xs text-zinc-500">
                    Menampilkan {artworks.length} karya aktif galeri (termasuk
                    unggahan baru dari /pameran).
                  </p>
                </div>
                <Link
                  href="/pameran"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#05241B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B3B2C]"
                >
                  <span>Buka Pameran 3D</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {artworks.map((art) => (
                  <article
                    key={art.id}
                    className="flex flex-col justify-between rounded-2xl border border-zinc-200/80 bg-zinc-50/50 p-4"
                  >
                    <div>
                      <div className="h-36 w-full overflow-hidden rounded-xl border border-zinc-200/70 bg-white">
                        <CraftArtworkVisual artwork={art} />
                      </div>
                      <div className="mt-3 flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span className="inline-block rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[10.5px] font-bold text-[#108A65]">
                            {art.wasteType}
                          </span>
                          <h3 className="mt-1.5 truncate text-sm font-bold text-[#05241B]">
                            {art.title}
                          </h3>
                          <p className="truncate text-xs text-zinc-600">
                            {art.creator} • {art.schoolOrClass}
                          </p>
                        </div>
                        <span className="tabular-metrics shrink-0 rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-bold text-[#0F5132]">
                          {art.savedKg} kg
                        </span>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-zinc-200/70 pt-2.5 text-[11px]">
                      <span className="truncate font-semibold text-[#108A65]">
                        {art.curatorNote ?? "Lolos Kurasi Riva"}
                      </span>
                      <span className="tabular-metrics shrink-0 font-mono font-semibold text-zinc-600">
                        {art.likes ?? Math.round(art.appreciationPoints / 5)}{" "}
                        Suka
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}

          {activeSidebar === "kuota-mitra" && (
            <section className="rounded-3xl border border-white bg-white/95 p-5 shadow-xl shadow-emerald-950/6 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 pb-4">
                <div>
                  <h2 className="text-base font-extrabold text-[#05241B] sm:text-lg">
                    Kuota Mitra &amp; Simulasi Tonase Se-DIY
                  </h2>
                  <p className="text-xs text-zinc-500">
                    Ubah beban tonase masuk (kg) atau tandai penuh untuk melihat
                    perubahan marker &amp; Smart Fallback Routing live di /peta.
                  </p>
                </div>
                <Link
                  href="/peta"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#05241B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B3B2C]"
                >
                  <MapPin className="h-3.5 w-3.5 text-emerald-300" />
                  <span>Cek Efek Live di /peta</span>
                </Link>
              </div>

              {/* Ringkasan & Filter Per Kabupaten/Kota DIY */}
              <div className="mt-4 flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setRegionFilter("all")}
                  className={cn(
                    "cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-bold transition-all",
                    regionFilter === "all"
                      ? "bg-[#05241B] text-white shadow-sm"
                      : "border border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-emerald-50"
                  )}
                >
                  Semua DIY ({activeDropoffs.length})
                </button>
                {regionSummaries.map((reg) => {
                  const active = regionFilter === reg.region;
                  return (
                    <button
                      key={reg.region}
                      type="button"
                      onClick={() => setRegionFilter(reg.region)}
                      className={cn(
                        "cursor-pointer rounded-full px-3 py-1.5 text-xs font-semibold transition-all",
                        active
                          ? "bg-[#108A65] text-white shadow-sm"
                          : "border border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-emerald-50"
                      )}
                    >
                      {reg.region} ({reg.avgPercent}%)
                    </button>
                  );
                })}
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                {filteredDropoffs.map((loc) => {
                  const maxCap = loc.maxCapacityKg ?? 1500;
                  const currentLoad =
                    loc.currentLoadKg ??
                    Math.round((loc.capacityPercent / 100) * maxCap);
                  const isPenuh =
                    loc.status === "penuh" ||
                    Boolean(loc.manualClosed) ||
                    loc.capacityPercent >= 95;
                  const isHampir =
                    !isPenuh &&
                    (loc.status === "hampir_penuh" || loc.capacityPercent >= 75);
                  const sourceText = getValidationSourceLabel(
                    loc.validationSource,
                    loc.citizenReportCount ?? 0
                  );
                  const relTime = formatValidationRelativeTime(
                    loc.lastUpdatedIso,
                    nowMs
                  );

                  return (
                    <div
                      key={loc.id}
                      className="rounded-2xl border border-zinc-200/80 bg-zinc-50/70 p-4"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="mb-1 flex flex-wrap items-center gap-1.5">
                            <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-[#05241B] ring-1 ring-zinc-200">
                              {loc.region ?? "DIY"}
                            </span>
                            {loc.facilityTypeLabel && (
                              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-[#108A65]">
                                {loc.facilityTypeLabel}
                              </span>
                            )}
                          </div>
                          <p className="truncate text-xs font-bold text-[#05241B]">
                            {loc.name}
                          </p>
                          <p className="tabular-metrics text-[11px] text-zinc-600">
                            {loc.district} •{" "}
                            <strong className="text-[#05241B]">
                              {currentLoad.toLocaleString("id-ID")} /{" "}
                              {maxCap.toLocaleString("id-ID")} kg
                            </strong>
                          </p>
                        </div>
                        <span
                          className={cn(
                            "tabular-metrics shrink-0 rounded-full px-2.5 py-0.5 font-mono text-[11px] font-bold",
                            isPenuh
                              ? "bg-rose-100 text-rose-700"
                              : isHampir
                                ? "bg-amber-100 text-amber-800"
                                : "bg-emerald-100 text-[#0F5132]"
                          )}
                        >
                          {loc.capacityPercent}% •{" "}
                          {getStatusDisplayLabel(loc.status)}
                        </span>
                      </div>

                      <input
                        type="range"
                        min={0}
                        max={maxCap}
                        step={Math.max(25, Math.round(maxCap / 40))}
                        value={currentLoad}
                        aria-label={`Atur beban tonase ${loc.name}`}
                        onChange={(e) =>
                          updateLocationLoad(
                            loc.id,
                            Number(e.target.value),
                            loc.manualClosed
                          )
                        }
                        className="mt-3 w-full cursor-pointer accent-[#108A65]"
                      />

                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-zinc-500">
                        <span className="inline-flex items-center gap-1 font-medium text-zinc-600">
                          <ShieldCheck className="h-3 w-3 text-[#108A65]" />
                          {sourceText}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {relTime}
                        </span>
                      </div>

                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-200/70 pt-2.5 text-[11px]">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              updateLocationLoad(
                                loc.id,
                                Math.round(maxCap * 0.4),
                                false
                              )
                            }
                            className="cursor-pointer font-semibold text-[#108A65] hover:underline"
                          >
                            Kosongkan (40%)
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateLocationLoad(
                                loc.id,
                                Math.min(maxCap, currentLoad + 250),
                                loc.manualClosed
                              )
                            }
                            className="cursor-pointer font-semibold text-amber-700 hover:underline"
                          >
                            +250 kg
                          </button>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              updateLocationLoad(
                                loc.id,
                                loc.manualClosed
                                  ? Math.round(maxCap * 0.55)
                                  : Math.max(currentLoad, Math.round(maxCap * 0.96)),
                                !loc.manualClosed
                              )
                            }
                            className={cn(
                              "inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-0.5 font-semibold",
                              loc.manualClosed
                                ? "bg-rose-600 text-white"
                                : "bg-rose-50 text-rose-700 hover:bg-rose-100"
                            )}
                          >
                            <Lock className="h-3 w-3" />
                            <span>
                              {loc.manualClosed
                                ? "Buka Kembali"
                                : "Tandai Penuh"}
                            </span>
                          </button>
                          <Link
                            href={`/peta?target=${loc.id}`}
                            className="font-semibold text-[#05241B] hover:underline"
                          >
                            Peta →
                          </Link>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {activeSidebar === "data-uji" && (
            <section className="rounded-3xl border border-white bg-white/95 p-5 shadow-xl shadow-emerald-950/6 sm:p-6">
              <h2 className="text-base font-extrabold text-[#05241B] sm:text-lg">
                Data Uji Real-Time &amp; Ekspor Laporan Pengelola
              </h2>
              <p className="mt-1 text-xs text-zinc-600">
                Seluruh log dari halaman <code>/scan</code> dan unggahan karya
                dari <code>/pameran</code> digabung otomatis ke file{" "}
                <code>laporan-pengelola-dauriva.csv</code>.
              </p>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-2xl border border-zinc-200/80 bg-zinc-50 p-4">
                  <p className="text-[11px] font-semibold text-zinc-500">
                    Total Baris Log
                  </p>
                  <p className="tabular-metrics mt-1 text-2xl font-extrabold text-[#05241B]">
                    {mergedRows.length}
                  </p>
                </div>
                <div className="rounded-2xl border border-zinc-200/80 bg-zinc-50 p-4">
                  <p className="text-[11px] font-semibold text-zinc-500">
                    Aktivitas Real-Time Lokal
                  </p>
                  <p className="tabular-metrics mt-1 text-2xl font-extrabold text-[#108A65]">
                    {realUserRows.length}
                  </p>
                </div>
                <div className="rounded-2xl border border-zinc-200/80 bg-zinc-50 p-4">
                  <p className="text-[11px] font-semibold text-zinc-500">
                    Karya Terverifikasi
                  </p>
                  <p className="tabular-metrics mt-1 text-2xl font-extrabold text-[#05241B]">
                    {artworks.length}
                  </p>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#108A65] px-4 py-2.5 text-xs font-bold text-white shadow-md hover:bg-[#0D7555]"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>Unduh laporan-pengelola-dauriva.csv</span>
                </button>
                <button
                  type="button"
                  onClick={handleInjectDemoTelemetry}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-xs font-semibold text-[#05241B] hover:bg-emerald-50"
                >
                  <ScanLine className="h-4 w-4 text-[#108A65]" />
                  <span>Uji Tambah Log Scan AI</span>
                </button>
                <Link
                  href="/scan"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-2.5 text-xs font-semibold text-[#05241B] hover:bg-zinc-100"
                >
                  <span>Buka /scan</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
                <Link
                  href="/pameran"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-2.5 text-xs font-semibold text-[#05241B] hover:bg-zinc-100"
                >
                  <span>Buka /pameran</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
