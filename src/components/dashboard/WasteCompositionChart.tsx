"use client";

import { useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

export type ChartRange = "7d" | "30d";

export interface WasteChartRow {
  label: string;
  fullLabel: string;
  organik: number;
  anorganik: number;
  residu: number;
  points: number;
}

const WARGA_7D: WasteChartRow[] = [
  { label: "Sen", fullLabel: "Senin", organik: 1.3, anorganik: 1.0, residu: 0.35, points: 52 },
  { label: "Sel", fullLabel: "Selasa", organik: 2.1, anorganik: 1.4, residu: 0.55, points: 78 },
  { label: "Rab", fullLabel: "Rabu", organik: 1.6, anorganik: 1.9, residu: 0.72, points: 64 },
  { label: "Kam", fullLabel: "Kamis", organik: 1.95, anorganik: 2.35, residu: 0.48, points: 82 },
  { label: "Jum", fullLabel: "Jumat", organik: 2.4, anorganik: 1.8, residu: 0.52, points: 95 },
  { label: "Sab", fullLabel: "Sabtu", organik: 1.85, anorganik: 1.5, residu: 0.38, points: 68 },
  { label: "Min", fullLabel: "Minggu", organik: 2.25, anorganik: 1.75, residu: 0.42, points: 88 },
];

const WARGA_30D: WasteChartRow[] = [
  { label: "M1", fullLabel: "Minggu 1", organik: 1.5, anorganik: 1.2, residu: 0.5, points: 185 },
  { label: "M2", fullLabel: "Minggu 2", organik: 2.0, anorganik: 1.65, residu: 0.42, points: 240 },
  { label: "M3", fullLabel: "Minggu 3", organik: 1.75, anorganik: 2.1, residu: 0.55, points: 225 },
  { label: "M4", fullLabel: "Minggu 4", organik: 2.35, anorganik: 2.45, residu: 0.36, points: 310 },
  { label: "M5", fullLabel: "Minggu 5", organik: 2.65, anorganik: 2.05, residu: 0.32, points: 345 },
  { label: "M6", fullLabel: "Minggu 6", organik: 2.3, anorganik: 1.9, residu: 0.28, points: 295 },
  { label: "Kini", fullLabel: "Pekan Ini", organik: 2.8, anorganik: 2.25, residu: 0.25, points: 375 },
];

const PENGELOLA_7D: WasteChartRow[] = [
  { label: "Sen", fullLabel: "Senin", organik: 190, anorganik: 145, residu: 52, points: 820 },
  { label: "Sel", fullLabel: "Selasa", organik: 305, anorganik: 215, residu: 88, points: 1240 },
  { label: "Rab", fullLabel: "Rabu", organik: 220, anorganik: 270, residu: 112, points: 1090 },
  { label: "Kam", fullLabel: "Kamis", organik: 275, anorganik: 325, residu: 74, points: 1380 },
  { label: "Jum", fullLabel: "Jumat", organik: 355, anorganik: 265, residu: 84, points: 1620 },
  { label: "Sab", fullLabel: "Sabtu", organik: 255, anorganik: 210, residu: 58, points: 1150 },
  { label: "Min", fullLabel: "Minggu", organik: 320, anorganik: 250, residu: 64, points: 1410 },
];

const PENGELOLA_30D: WasteChartRow[] = [
  { label: "M1", fullLabel: "Minggu 1", organik: 220, anorganik: 175, residu: 92, points: 3120 },
  { label: "M2", fullLabel: "Minggu 2", organik: 280, anorganik: 235, residu: 76, points: 3840 },
  { label: "M3", fullLabel: "Minggu 3", organik: 255, anorganik: 295, residu: 84, points: 3620 },
  { label: "M4", fullLabel: "Minggu 4", organik: 335, anorganik: 345, residu: 64, points: 4480 },
  { label: "M5", fullLabel: "Minggu 5", organik: 370, anorganik: 290, residu: 58, points: 4890 },
  { label: "M6", fullLabel: "Minggu 6", organik: 315, anorganik: 260, residu: 52, points: 4210 },
  { label: "Kini", fullLabel: "Pekan Ini", organik: 385, anorganik: 315, residu: 46, points: 5150 },
];

interface PointXY {
  x: number;
  y: number;
}

function buildSmoothCurvePath(pts: PointXY[]): string {
  if (pts.length === 0) return "";
  if (pts.length === 1) return `M ${pts[0]!.x.toFixed(1)} ${pts[0]!.y.toFixed(1)}`;

  let d = `M ${pts[0]!.x.toFixed(1)} ${pts[0]!.y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)]!;
    const p1 = pts[i]!;
    const p2 = pts[i + 1]!;
    const p3 = pts[Math.min(pts.length - 1, i + 2)]!;

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

function formatMetricKg(value: number, isPengelola: boolean): string {
  return new Intl.NumberFormat("id-ID", {
    minimumFractionDigits: isPengelola ? 0 : 1,
    maximumFractionDigits: isPengelola ? 0 : 1,
  }).format(value);
}

export function WasteCompositionChart({
  isPengelola,
  range,
  livePulseOffset,
  isLive,
}: {
  isPengelola: boolean;
  range: ChartRange;
  livePulseOffset: number;
  isLive: boolean;
}) {
  const shouldReduceMotion = Boolean(useReducedMotion());
  const [selectedIdx, setSelectedIdx] = useState<number>(4);

  const liveSlotIdx = range === "7d" ? 4 : 6;

  const seriesData = useMemo(() => {
    const base = isPengelola
      ? range === "7d"
        ? PENGELOLA_7D
        : PENGELOLA_30D
      : range === "7d"
        ? WARGA_7D
        : WARGA_30D;

    const scaledPulse = isPengelola ? livePulseOffset * 38 : livePulseOffset;
    return base.map((row, idx) =>
      idx === liveSlotIdx
        ? {
            ...row,
            organik: Number(Math.max(0.2, row.organik + scaledPulse).toFixed(2)),
          }
        : row
    );
  }, [isPengelola, livePulseOffset, liveSlotIdx, range]);

  const maxY = isPengelola ? 420 : 3.2;
  const yTicks = isPengelola ? [0, 100, 200, 300, 400] : [0, 1, 2, 3];

  const chartLeft = 48;
  const chartRight = 656;
  const chartTop = 26;
  const chartBottom = 224;
  const plotHeight = chartBottom - chartTop;
  const plotWidth = chartRight - chartLeft;

  const computed = useMemo(() => {
    const stepX = plotWidth / Math.max(1, seriesData.length - 1);
    const toY = (val: number) =>
      chartBottom - Math.min(1, Math.max(0, val / maxY)) * plotHeight;

    const organikPts: PointXY[] = [];
    const anorganikPts: PointXY[] = [];
    const residuPts: PointXY[] = [];

    const bars = seriesData.map((row, i) => {
      const x = chartLeft + i * stepX;
      const yOrg = toY(row.organik);
      const yAnorg = toY(row.anorganik);
      const yRes = toY(row.residu);

      organikPts.push({ x, y: yOrg });
      anorganikPts.push({ x, y: yAnorg });
      residuPts.push({ x, y: yRes });

      return {
        x,
        yOrg,
        yAnorg,
        yRes,
        hOrg: Math.max(6, chartBottom - yOrg),
        hRes: Math.max(4, chartBottom - yRes),
        row,
      };
    });

    return {
      bars,
      organikPts,
      anorganikPts,
      residuPts,
      organikPath: buildSmoothCurvePath(organikPts),
      anorganikPath: buildSmoothCurvePath(anorganikPts),
      residuPath: buildSmoothCurvePath(residuPts),
    };
  }, [chartBottom, chartLeft, maxY, plotHeight, plotWidth, seriesData]);

  const activeIdx = Math.min(selectedIdx, seriesData.length - 1);
  const activePoint = computed.bars[activeIdx]!;
  const tooltipLeftPct = Math.min(
    78,
    Math.max(22, (activePoint.x / 680) * 100)
  );
  const tooltipTopPct = Math.max(4, (activePoint.yOrg / 265) * 100 - 18);

  return (
    <div className="relative w-full select-none">
      {/* Floating Glass Tooltip Above Active Node */}
      <motion.div
        key={`${range}-${isPengelola ? "p" : "w"}`}
        initial={shouldReduceMotion ? false : { opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        style={{
          left: `${tooltipLeftPct}%`,
          top: `${tooltipTopPct}%`,
        }}
        className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-full rounded-xl border border-white/25 bg-[#0D2E23]/92 px-3.5 py-2 text-xs text-white shadow-xl backdrop-blur-xl"
      >
        <p className="font-semibold whitespace-nowrap">
          {activePoint.row.fullLabel}:{" "}
          {formatMetricKg(activePoint.row.organik, isPengelola)} kg{" "}
          <span className="text-emerald-300">
            • +{activePoint.row.points} Poin
          </span>
        </p>
        <p className="mt-0.5 text-[10.5px] whitespace-nowrap text-emerald-100/75">
          Anorganik {formatMetricKg(activePoint.row.anorganik, isPengelola)} kg ·
          Residu {formatMetricKg(activePoint.row.residu, isPengelola)} kg
        </p>
      </motion.div>

      <div className="h-[260px] w-full">
        <svg
          viewBox="0 0 680 265"
          className="h-full w-full overflow-visible"
          role="img"
          aria-label="Grafik gelombang dan batang komposisi aliran sampah"
        >
          <defs>
            <linearGradient id="dash-bar-org" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#34D399" stopOpacity="0.92" />
              <stop offset="100%" stopColor="#059669" stopOpacity="0.32" />
            </linearGradient>
            <linearGradient id="dash-bar-res" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FB7185" stopOpacity="0.88" />
              <stop offset="100%" stopColor="#DC2626" stopOpacity="0.28" />
            </linearGradient>
            <linearGradient id="dash-line-org" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#34D399" />
              <stop offset="50%" stopColor="#6EE7B7" />
              <stop offset="100%" stopColor="#34D399" />
            </linearGradient>
            <linearGradient id="dash-line-amber" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#FBBF24" />
            </linearGradient>
            <filter id="dash-glow" x="-15%" y="-25%" width="130%" height="150%">
              <feGaussianBlur stdDeviation="3.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Horizontal Gridlines & Y-Axis Labels */}
          {yTicks.map((tick) => {
            const y =
              chartBottom - Math.min(1, tick / maxY) * plotHeight;
            return (
              <g key={tick}>
                <line
                  x1={chartLeft}
                  y1={y}
                  x2={chartRight}
                  y2={y}
                  stroke="rgba(255,255,255,0.08)"
                  strokeDasharray="4 5"
                />
                <text
                  x={chartLeft - 10}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-emerald-100/50 font-mono text-[10.5px]"
                >
                  {tick}
                </text>
              </g>
            );
          })}

          {/* Translucent Vertical Gradient Bars Behind Wave Curves */}
          {computed.bars.map((bar, idx) => {
            const isSelected = idx === activeIdx;
            return (
              <g key={bar.row.label}>
                <motion.rect
                  x={bar.x - 13}
                  width={12}
                  rx={4}
                  fill="url(#dash-bar-org)"
                  opacity={isSelected ? 0.95 : 0.65}
                  initial={false}
                  animate={{ y: bar.yOrg, height: bar.hOrg }}
                  transition={{
                    duration: shouldReduceMotion ? 0 : 0.55,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                />
                <motion.rect
                  x={bar.x + 1}
                  width={10}
                  rx={4}
                  fill="url(#dash-bar-res)"
                  opacity={isSelected ? 0.9 : 0.6}
                  initial={false}
                  animate={{ y: bar.yRes, height: bar.hRes }}
                  transition={{
                    duration: shouldReduceMotion ? 0 : 0.55,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                />
              </g>
            );
          })}

          {/* Glowing Residu Spline */}
          <motion.path
            fill="none"
            stroke="#F87171"
            strokeWidth="2.4"
            strokeLinecap="round"
            filter="url(#dash-glow)"
            initial={false}
            animate={{ d: computed.residuPath }}
            transition={{
              duration: shouldReduceMotion ? 0 : 0.6,
              ease: [0.22, 1, 0.36, 1],
            }}
          />

          {/* Glowing Anorganik Spline */}
          <motion.path
            fill="none"
            stroke="url(#dash-line-amber)"
            strokeWidth="2.5"
            strokeLinecap="round"
            filter="url(#dash-glow)"
            initial={false}
            animate={{ d: computed.anorganikPath }}
            transition={{
              duration: shouldReduceMotion ? 0 : 0.6,
              ease: [0.22, 1, 0.36, 1],
            }}
          />

          {/* Glowing Organik Primary Wave Spline */}
          <motion.path
            fill="none"
            stroke="url(#dash-line-org)"
            strokeWidth="3.2"
            strokeLinecap="round"
            filter="url(#dash-glow)"
            initial={false}
            animate={{ d: computed.organikPath }}
            transition={{
              duration: shouldReduceMotion ? 0 : 0.6,
              ease: [0.22, 1, 0.36, 1],
            }}
          />

          {/* Vertical Active Guide Line + Nodes + Hover Hit Targets */}
          {computed.bars.map((bar, idx) => {
            const isSelected = idx === activeIdx;
            const isLiveNode = idx === liveSlotIdx && isLive;
            return (
              <g
                key={`hit-${bar.row.label}`}
                className="cursor-pointer"
                onMouseEnter={() => setSelectedIdx(idx)}
                onClick={() => setSelectedIdx(idx)}
              >
                {isSelected && (
                  <line
                    x1={bar.x}
                    y1={bar.yOrg}
                    x2={bar.x}
                    y2={chartBottom}
                    stroke="rgba(110, 231, 183, 0.38)"
                    strokeDasharray="3 3"
                  />
                )}

                {/* Live Breathing Outer Ring on Today's Point or Selected Point */}
                {(isLiveNode || isSelected) && !shouldReduceMotion && (
                  <motion.circle
                    cx={bar.x}
                    cy={bar.yOrg}
                    r={11}
                    fill="rgba(52, 211, 153, 0.22)"
                    animate={{
                      r: [8, 15, 8],
                      opacity: [0.55, 0.12, 0.55],
                    }}
                    transition={{
                      duration: 2.2,
                      repeat: Number.POSITIVE_INFINITY,
                      ease: "easeInOut",
                    }}
                  />
                )}

                {/* Node Markers */}
                <motion.circle
                  cx={bar.x}
                  r={isSelected ? 6 : 4.2}
                  fill="#6EE7B7"
                  stroke="#062219"
                  strokeWidth="2"
                  initial={false}
                  animate={{ cy: bar.yOrg }}
                  transition={{ duration: shouldReduceMotion ? 0 : 0.5 }}
                />
                <motion.circle
                  cx={bar.x}
                  r={isSelected ? 4.8 : 3.5}
                  fill="#FBBF24"
                  stroke="#062219"
                  strokeWidth="1.6"
                  initial={false}
                  animate={{ cy: bar.yAnorg }}
                  transition={{ duration: shouldReduceMotion ? 0 : 0.5 }}
                />
                <motion.circle
                  cx={bar.x}
                  r={isSelected ? 4.5 : 3.2}
                  fill="#F87171"
                  stroke="#062219"
                  strokeWidth="1.6"
                  initial={false}
                  animate={{ cy: bar.yRes }}
                  transition={{ duration: shouldReduceMotion ? 0 : 0.5 }}
                />

                {/* X-Axis Label */}
                <text
                  x={bar.x}
                  y={250}
                  textAnchor="middle"
                  className={cn(
                    "font-sans text-[11px] transition-colors",
                    isSelected
                      ? "fill-emerald-200 font-bold"
                      : "fill-emerald-100/60 font-medium"
                  )}
                >
                  {bar.row.label}
                </text>

                {/* Wide Invisible Hit Column */}
                <rect
                  x={bar.x - 36}
                  y={0}
                  width={72}
                  height={265}
                  fill="transparent"
                />
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
