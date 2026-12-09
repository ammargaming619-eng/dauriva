"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { CheckCircle2, Pause, Play } from "lucide-react";
import { AnimatedNumber } from "@/components/dashboard/AnimatedNumber";
import { NonCashCatalogModal } from "@/components/dashboard/NonCashCatalogModal";
import { PengelolaDashboard } from "@/components/dashboard/PengelolaDashboard";
import {
  WasteCompositionChart,
  type ChartRange,
} from "@/components/dashboard/WasteCompositionChart";
import { MascotCapsule } from "@/components/shared/MascotCapsule";
import { useAppState } from "@/context/AppStateContext";
import { useRole } from "@/context/RoleContext";
import { SCHOOL_LEADERBOARD } from "@/lib/data/school-leaderboard";
import { cn, formatNumber } from "@/lib/utils";

type LeaderboardTab = "kelas" | "sekolah";

interface TelemetryPulseEvent {
  id: string;
  actor: string;
  schoolOrUnit: string;
  kg: number;
  points: number;
  stream: "organik" | "anorganik" | "residu";
}

const LIVE_TELEMETRY_SAMPLES: Omit<TelemetryPulseEvent, "id">[] = [
  {
    actor: "Raka",
    schoolOrUnit: "SMKN 1 Bantul",
    kg: 0.6,
    points: 35,
    stream: "anorganik",
  },
  {
    actor: "Nadia",
    schoolOrUnit: "Bank Sampah Gemah Ripah",
    kg: 0.8,
    points: 45,
    stream: "organik",
  },
  {
    actor: "Dimas",
    schoolOrUnit: "Mitra Kompos Sewon",
    kg: 0.4,
    points: 25,
    stream: "organik",
  },
  {
    actor: "Siti",
    schoolOrUnit: "BS Mandiri Sewon",
    kg: 0.5,
    points: 30,
    stream: "anorganik",
  },
  {
    actor: "Bima",
    schoolOrUnit: "SMAN 1 Bantul",
    kg: 0.3,
    points: 20,
    stream: "anorganik",
  },
];

const PULSE_CHART_OFFSETS = [0.16, -0.1, 0.28, -0.06, 0.22] as const;

export function DashboardWorkspace() {
  const { role, setRole, isPengelola } = useRole();
  const {
    greenPoints,
    streakDays,
    divertedKg,
    co2SavedKg,
    activities,
    redeemNonCashItem,
  } = useAppState();
  const shouldReduceMotion = Boolean(useReducedMotion());

  const [isCatalogOpen, setIsCatalogOpen] = useState(false);
  const [chartRange, setChartRange] = useState<ChartRange>("7d");
  const [leaderboardTab, setLeaderboardTab] =
    useState<LeaderboardTab>("kelas");
  const [isLiveTelemetry, setIsLiveTelemetry] = useState<boolean>(true);
  const [liveKgDelta, setLiveKgDelta] = useState<number>(0);
  const [liveChartPulse, setLiveChartPulse] = useState<number>(0);
  const [liveFeedEntries, setLiveFeedEntries] = useState<TelemetryPulseEvent[]>(
    () => [
      {
        id: "seed-1",
        actor: "Raka",
        schoolOrUnit: "SMKN 1 Bantul",
        kg: 2.4,
        points: 95,
        stream: "anorganik",
      },
      {
        id: "seed-2",
        actor: "Raka",
        schoolOrUnit: "SMKN 1 Bantul",
        kg: 1.8,
        points: 65,
        stream: "organik",
      },
    ]
  );
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!toastMsg) return;
    const t = setTimeout(() => setToastMsg(null), 4500);
    return () => clearTimeout(t);
  }, [toastMsg]);

  // Real-time 7-second Bantul telemetry stream pulse
  useEffect(() => {
    if (!isLiveTelemetry || shouldReduceMotion) return;

    let step = 0;
    const intervalId = setInterval(() => {
      const sample =
        LIVE_TELEMETRY_SAMPLES[step % LIVE_TELEMETRY_SAMPLES.length]!;
      const pulseOffset =
        PULSE_CHART_OFFSETS[step % PULSE_CHART_OFFSETS.length]!;
      step += 1;

      setLiveKgDelta((prev) => Number((prev + sample.kg).toFixed(1)));
      setLiveChartPulse(pulseOffset);
      setLiveFeedEntries((prev) => [
        {
          ...sample,
          id: `live-${Date.now()}-${step}`,
        },
        ...prev.slice(0, 4),
      ]);
    }, 7000);

    return () => clearInterval(intervalId);
  }, [isLiveTelemetry, shouldReduceMotion]);

  const displayedKg = Number((divertedKg + liveKgDelta).toFixed(1));

  const displayedCo2 = Number((co2SavedKg + liveKgDelta * 1.32).toFixed(1));

  const targetPercent = Math.min(99, Math.round(92 + liveKgDelta * 0.4));

  const classRtRows = useMemo(() => {
    const dynamicUserPoints = greenPoints;
    const rows = [
      {
        id: "rpl-1",
        name: "XI RPL 1 • SMKN 1 Bantul",
        points: 1620,
        isUser: false,
      },
      {
        id: "rt-04",
        name: "RT 04 Badegan",
        points: dynamicUserPoints,
        isUser: true,
      },
      {
        id: "rt-05",
        name: "RT 05 Badegan",
        points: 1290,
        isUser: false,
      },
      {
        id: "dkv-2",
        name: "X DKV 2 • SMAN 1 Bantul",
        points: 1180,
        isUser: false,
      },
    ].sort((a, b) => b.points - a.points);

    return rows.map((row, idx) => ({ ...row, rank: idx + 1 }));
  }, [greenPoints]);

  const mergedFeed = useMemo(() => {
    const userItems: TelemetryPulseEvent[] = activities.slice(0, 2).map((act) => ({
      id: act.id,
      actor: act.title,
      schoolOrUnit: act.locationOrModule,
      kg: act.kgAmount > 0 ? act.kgAmount : 0.4,
      points: act.greenPointsDelta,
      stream: act.stream,
    }));

    return [...liveFeedEntries, ...userItems].slice(0, 3);
  }, [activities, liveFeedEntries]);

  if (isPengelola) {
    return <PengelolaDashboard />;
  }

  return (
    <div className="mx-auto w-full max-w-[1380px] space-y-4 px-4 sm:px-6">
      {toastMsg && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-2xl border border-white/80 bg-white/75 px-4 py-2.5 text-xs font-semibold text-[#0F5132] shadow-md backdrop-blur-xl"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Unified Telemetry Chassis: Frosted Top Header + Dark Obsidian-Emerald Glass Panel */}
      <div className="relative overflow-hidden rounded-3xl border border-white/75 shadow-2xl shadow-emerald-950/25">
        {/* Frosted Mint Top Header */}
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/60 bg-white/55 px-5 py-4 backdrop-blur-xl sm:px-7">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-xl font-extrabold tracking-[-0.03em] text-[#0B1F18] sm:text-2xl lg:text-[26px]">
              Rapor Hijau &amp; Dampak Pemilahan
            </h1>

            <button
              type="button"
              onClick={() => setIsLiveTelemetry((v) => !v)}
              title={
                isLiveTelemetry
                  ? "Klik untuk jeda simulasi live telemetry"
                  : "Klik untuk lanjutkan live telemetry"
              }
              className={cn(
                "group inline-flex cursor-pointer items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold shadow-sm transition-all active:scale-[0.98]",
                isLiveTelemetry
                  ? "bg-gradient-to-r from-[#146C43] to-[#10B981] text-white"
                  : "border border-emerald-900/20 bg-white/80 text-[#1E3A34]"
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
                {isLiveTelemetry
                  ? "Live Telemetry Bantul"
                  : "Telemetry Dijeda"}
              </span>
              {isLiveTelemetry ? (
                <Pause
                  className="h-3 w-3 opacity-75 transition-opacity group-hover:opacity-100"
                  aria-hidden="true"
                />
              ) : (
                <Play className="h-3 w-3" aria-hidden="true" />
              )}
            </button>
          </div>

          {/* Segmented Role Switcher: Mode Warga | Mode Pengelola */}
          <div className="flex items-center gap-3">
            <div
              role="group"
              aria-label="Pilih mode tampilan dashboard"
              className="inline-flex items-center rounded-full border border-white/85 bg-white/55 p-1 shadow-xs backdrop-blur-md"
            >
              <button
                type="button"
                onClick={() => setRole("warga")}
                aria-pressed={role === "warga"}
                className={cn(
                  "cursor-pointer rounded-full px-3.5 py-1 text-xs font-semibold transition-all",
                  role === "warga"
                    ? "bg-white text-[#0B1F18] shadow-sm"
                    : "text-[#1E3A34]/75 hover:text-[#0B1F18]"
                )}
              >
                Mode Warga
              </button>
              <button
                type="button"
                onClick={() => setRole("pengelola")}
                aria-pressed={role === "pengelola"}
                className={cn(
                  "cursor-pointer rounded-full px-3.5 py-1 text-xs font-semibold transition-all",
                  role === "pengelola"
                    ? "bg-[#146C43] text-white shadow-sm"
                    : "text-[#1E3A34]/75 hover:text-[#0B1F18]"
                )}
              >
                Mode Pengelola
              </button>
            </div>
          </div>
        </header>

        {/* Dark Obsidian-Emerald Glass Telemetry Body */}
        <div className="relative bg-[#062219] p-5 text-white sm:p-6">
          {/* Subtle Ambient Radial Glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_25%_15%,rgba(16,185,129,0.16),transparent_48%),radial-gradient(circle_at_82%_20%,rgba(52,211,153,0.12),transparent_45%)]"
          />

          <div className="relative z-10 space-y-5">
            {/* TOP ROW: 3 Glass Telemetry KPI Cards */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              {/* Card 1: Glowing Trophy + Animated Green Points + 7 Streak Bars + Katalog Tukar Non-Tunai */}
              <div className="flex items-center gap-4 rounded-2xl border border-white/15 bg-white/[0.06] p-5 shadow-lg backdrop-blur-xl">
                {/* Glowing Neon Emerald Trophy SVG */}
                <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border border-emerald-400/20 bg-emerald-500/10">
                  <svg
                    viewBox="0 0 80 80"
                    className="h-16 w-16 drop-shadow-[0_0_14px_rgba(52,211,153,0.65)]"
                    aria-hidden="true"
                  >
                    <path
                      d="M 22 18 L 58 18 L 54 40 C 52 50 46 54 40 54 C 34 54 28 50 26 40 Z"
                      fill="rgba(16, 185, 129, 0.22)"
                      stroke="#6EE7B7"
                      strokeWidth="2.6"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M 22 23 C 12 23 11 36 22 39 M 58 23 C 68 23 69 36 58 39"
                      fill="none"
                      stroke="#34D399"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                    />
                    <path
                      d="M 40 54 L 40 64 M 28 65 L 52 65"
                      fill="none"
                      stroke="#6EE7B7"
                      strokeWidth="3"
                      strokeLinecap="round"
                    />
                    {/* Simple recycle triangles inside cup */}
                    <path
                      d="M 40 27 L 46 37 L 34 37 Z"
                      fill="none"
                      stroke="#A7F3D0"
                      strokeWidth="2"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-2">
                    <AnimatedNumber
                      value={greenPoints}
                      className="tabular-metrics text-2xl font-extrabold tracking-tight text-white sm:text-[28px]"
                    />
                    <span className="text-xs font-medium text-emerald-100/80">
                      Poin Hijau
                    </span>
                  </div>

                  {/* 7-Day Streak Equalizer Bars */}
                  <div className="mt-2 flex items-center gap-2">
                    <span className="text-[11px] leading-tight font-medium text-emerald-100/70">
                      Streak {streakDays} Hari
                    </span>
                    <div
                      className="flex flex-1 items-center gap-1"
                      aria-hidden="true"
                    >
                      {[0, 1, 2, 3, 4, 5, 6].map((idx) => (
                        <span
                          key={idx}
                          className={cn(
                            "h-4 flex-1 rounded-sm",
                            idx < 5
                              ? "bg-gradient-to-t from-[#059669] to-[#34D399] shadow-[0_0_8px_rgba(52,211,153,0.45)]"
                              : "bg-white/15"
                          )}
                        />
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setIsCatalogOpen(true)}
                    className="mt-3 inline-flex h-8 w-full cursor-pointer items-center justify-center rounded-full bg-gradient-to-r from-[#146C43] to-[#10B981] px-4 text-xs font-semibold text-white shadow-md shadow-emerald-950/40 transition-all hover:brightness-110 active:scale-[0.98]"
                  >
                    Katalog Tukar Non-Tunai
                  </button>
                </div>
              </div>

              {/* Card 2: Diverted Waste + CO2e Prevented + Target Bebas TPA Piyungan Progress */}
              <div className="flex flex-col justify-between rounded-2xl border border-white/15 bg-white/[0.06] p-5 shadow-lg backdrop-blur-xl">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="tabular-metrics text-2xl font-extrabold tracking-tight text-white sm:text-[28px]">
                      <AnimatedNumber
                        value={displayedKg}
                        decimals={1}
                        suffix=" kg"
                      />
                    </p>
                    <p className="mt-0.5 text-xs text-emerald-100/70">
                      Sampah Terselamatkan
                    </p>
                  </div>

                  <span className="self-center text-lg font-medium text-white/35">
                    &amp;
                  </span>

                  <div className="text-right">
                    <p className="tabular-metrics text-2xl font-extrabold tracking-tight text-white sm:text-[28px]">
                      <AnimatedNumber
                        value={displayedCo2}
                        decimals={1}
                        suffix=" kg"
                      />
                    </p>
                    <p className="mt-0.5 text-xs text-emerald-100/70">
                      CO₂e Dicegah
                    </p>
                  </div>
                </div>

                <div className="mt-4 space-y-2">
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/10">
                    <motion.div
                      animate={{ width: `${targetPercent}%` }}
                      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                      className="h-full rounded-full bg-gradient-to-r from-[#10B981] via-[#84CC16] to-[#F59E0B] shadow-[0_0_12px_rgba(16,185,129,0.5)]"
                    />
                  </div>
                  <p className="text-xs font-medium text-emerald-100/80">
                    Target Bebas TPA Piyungan •{" "}
                    <strong className="font-bold text-emerald-300">
                      {targetPercent}%
                    </strong>
                  </p>
                </div>
              </div>

              {/* Card 3: Glowing Shield Grade A+ & Peringkat #2 SMKN 1 Bantul */}
              <div className="flex items-center gap-4 rounded-2xl border border-white/15 bg-white/[0.06] p-5 shadow-lg backdrop-blur-xl">
                <div className="relative flex h-20 w-20 shrink-0 items-center justify-center">
                  <svg
                    viewBox="0 0 80 86"
                    className="h-full w-full drop-shadow-[0_0_16px_rgba(52,211,153,0.65)]"
                    aria-hidden="true"
                  >
                    <path
                      d="M 40 7 L 68 18 L 68 42 C 68 60 55 72 40 79 C 25 72 12 60 12 42 L 12 18 Z"
                      fill="rgba(16, 185, 129, 0.22)"
                      stroke="#6EE7B7"
                      strokeWidth="2.8"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M 40 13 L 62 22 L 62 42 C 62 56 51 66 40 72 C 29 66 18 56 18 42 L 18 22 Z"
                      fill="none"
                      stroke="rgba(167, 243, 208, 0.45)"
                      strokeWidth="1.2"
                    />
                  </svg>
                  <span className="absolute text-2xl font-extrabold tracking-tight text-white">
                    A+
                  </span>
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-emerald-100/75">
                    Grade <strong className="text-white">A+</strong> • Peringkat{" "}
                    <strong className="text-emerald-300">#2</strong>
                  </p>
                  <h2 className="mt-1 truncate text-xl font-extrabold tracking-tight text-white">
                    SMKN 1 Bantul
                  </h2>
                  <div className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                    <span
                      className={cn(
                        "h-2 w-2 rounded-full",
                        isLiveTelemetry
                          ? "animate-pulse bg-emerald-400 shadow-[0_0_8px_#34D399]"
                          : "bg-zinc-400"
                      )}
                    />
                    <span>{isLiveTelemetry ? "Live" : "Dijeda"}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* BOTTOM ROW: 60% Wave+Bar Chart | 40% Leaderboard + Live Activity Feed */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              {/* Left (60% / 7 cols): Komposisi Aliran Sampah Mingguan */}
              <section className="flex min-w-0 flex-col justify-between rounded-2xl border border-white/15 bg-white/[0.06] p-5 shadow-lg backdrop-blur-xl lg:col-span-7">
                <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-base font-bold text-white sm:text-lg">
                      Komposisi Aliran Sampah Mingguan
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

                  {/* Range Switcher: 7 Hari | 30 Hari */}
                  <div
                    role="group"
                    aria-label="Rentang waktu grafik"
                    className="inline-flex items-center rounded-full border border-white/20 bg-white/[0.06] p-0.5 backdrop-blur-md"
                  >
                    <button
                      type="button"
                      onClick={() => setChartRange("7d")}
                      className={cn(
                        "cursor-pointer rounded-full px-3 py-1 text-xs font-semibold transition-all",
                        chartRange === "7d"
                          ? "bg-white/25 text-white shadow-xs"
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
                          ? "bg-white/25 text-white shadow-xs"
                          : "text-emerald-100/70 hover:text-white"
                      )}
                    >
                      30 Hari
                    </button>
                  </div>
                </div>

                <WasteCompositionChart
                  isPengelola={false}
                  range={chartRange}
                  livePulseOffset={liveChartPulse}
                  isLive={isLiveTelemetry}
                />
              </section>

              {/* Right (40% / 5 cols): Tabbed Leaderboard + Live Activity Feed */}
              <div className="flex min-w-0 flex-col gap-4 lg:col-span-5">
                {/* Leaderboard Card (Kelas & RT | Sekolah Bantul) */}
                <section className="rounded-2xl border border-white/15 bg-white/[0.06] p-4 shadow-lg backdrop-blur-xl">
                  <div
                    role="tablist"
                    aria-label="Pilih papan klasemen"
                    className="grid grid-cols-2 rounded-full border border-white/15 bg-white/[0.06] p-1"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={leaderboardTab === "kelas"}
                      onClick={() => setLeaderboardTab("kelas")}
                      className={cn(
                        "cursor-pointer rounded-full py-1.5 text-xs font-semibold transition-all",
                        leaderboardTab === "kelas"
                          ? "bg-white/25 text-white shadow-xs"
                          : "text-emerald-100/70 hover:text-white"
                      )}
                    >
                      Kelas &amp; RT
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={leaderboardTab === "sekolah"}
                      onClick={() => setLeaderboardTab("sekolah")}
                      className={cn(
                        "cursor-pointer rounded-full py-1.5 text-xs font-semibold transition-all",
                        leaderboardTab === "sekolah"
                          ? "bg-white/25 text-white shadow-xs"
                          : "text-emerald-100/70 hover:text-white"
                      )}
                    >
                      Sekolah Bantul
                    </button>
                  </div>

                  <div className="mt-3 space-y-2">
                    {leaderboardTab === "kelas"
                      ? classRtRows.slice(0, 3).map((row) => (
                          <div
                            key={row.id}
                            className={cn(
                              "flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2 text-xs transition-colors",
                              row.rank === 1 || row.isUser
                                ? "border-white/25 bg-white/[0.12] text-white"
                                : "border-white/10 bg-white/[0.04] text-emerald-100/80"
                            )}
                          >
                            <div className="flex min-w-0 items-center gap-2.5">
                              <span className="tabular-metrics font-mono font-bold text-emerald-300">
                                #{row.rank}
                              </span>
                              <span className="truncate font-semibold">
                                {row.name}
                              </span>
                            </div>
                            <span className="tabular-metrics shrink-0 font-mono font-bold text-white">
                              {formatNumber(row.points)} Poin
                            </span>
                          </div>
                        ))
                      : SCHOOL_LEADERBOARD.slice(0, 3).map((school) => (
                          <div
                            key={school.id}
                            className="flex items-center justify-between gap-2 rounded-xl border border-white/12 bg-white/[0.06] px-3.5 py-2 text-xs text-white"
                          >
                            <div className="flex min-w-0 items-center gap-2.5">
                              <span className="tabular-metrics font-mono font-bold text-emerald-300">
                                #{school.rank}
                              </span>
                              <span className="truncate font-semibold">
                                {school.schoolName}
                              </span>
                            </div>
                            <div className="flex shrink-0 items-center gap-2">
                              <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                                {school.raporGrade}
                              </span>
                              <span className="tabular-metrics font-mono text-emerald-100/85">
                                {formatNumber(school.divertedFromTpaKg)} kg
                              </span>
                            </div>
                          </div>
                        ))}
                  </div>
                </section>

                {/* Live Activity Feed with AnimatePresence */}
                <section className="relative flex-1 rounded-2xl border border-white/15 bg-white/[0.06] p-4 shadow-lg backdrop-blur-xl lg:pr-28">
                  <div className="space-y-2.5">
                    <AnimatePresence initial={false}>
                      {mergedFeed.map((item) => (
                        <motion.div
                          key={item.id}
                          initial={
                            shouldReduceMotion
                              ? false
                              : { opacity: 0, y: -10, scale: 0.98 }
                          }
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: 8 }}
                          transition={{ duration: 0.28 }}
                          className="flex items-start gap-2.5 text-xs"
                        >
                          <span
                            className={cn(
                              "mt-1 h-2 w-2 shrink-0 rounded-full",
                              item.stream === "anorganik"
                                ? "bg-amber-400 shadow-[0_0_8px_#FBBF24]"
                                : item.stream === "residu"
                                  ? "bg-rose-400"
                                  : "bg-emerald-400 shadow-[0_0_8px_#34D399]"
                            )}
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-semibold text-white">
                              {item.actor}{" "}
                              <span className="tabular-metrics font-medium text-emerald-100/80">
                                {item.kg.toString().replace(".", ",")} kg
                              </span>{" "}
                              <span className="tabular-metrics font-bold text-emerald-300">
                                {item.points >= 0
                                  ? `+${item.points}`
                                  : item.points}{" "}
                                Poin
                              </span>
                            </p>
                            <p className="truncate text-[11px] text-emerald-100/60">
                              • {item.schoolOrUnit}
                            </p>
                          </div>
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  </div>
                </section>
              </div>
            </div>

          </div>

          {/* Floating MascotCapsule at Bottom-Right (Strictly NO leaf on head) */}
          <div className="pointer-events-none absolute -right-2 -bottom-4 z-20 hidden drop-shadow-[0_14px_24px_rgba(2,17,12,0.65)] lg:block">
            <MascotCapsule size="md" status="scan" animate />
          </div>
        </div>
      </div>

      <NonCashCatalogModal
        isOpen={isCatalogOpen}
        greenPoints={greenPoints}
        onClose={() => setIsCatalogOpen(false)}
        onRedeem={(title, cost) => {
          const ok = redeemNonCashItem(title, cost);
          if (ok) {
            setIsCatalogOpen(false);
            setToastMsg(
              `Berhasil menukar "${title}" (${formatNumber(cost)} Poin Hijau).`
            );
          }
        }}
      />
    </div>
  );
}
