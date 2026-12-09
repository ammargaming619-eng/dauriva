"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  LocateFixed,
  MapPin,
  MoreHorizontal,
  Recycle,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import type {
  MapFlyToTarget,
  MapUserLocation,
} from "@/components/peta/BantulLeafletMap";
import { MascotCapsule } from "@/components/shared/MascotCapsule";
import { useAppState } from "@/context/AppStateContext";
import { useRole } from "@/context/RoleContext";
import { BANTUL_ORIGIN_COORDS } from "@/lib/data/bantul-locations";
import type { BankSampahLocation, LocationType } from "@/lib/types";
import { cn } from "@/lib/utils";
import {
  calculateDistanceKm,
  DEFAULT_BANTUL_FALLBACK,
  estimateEtaMinutes,
  fetchOverpassWasteLocations,
  formatDistanceId,
  isWithinDIYRegion,
} from "@/lib/utils/geo";

const BantulLeafletMap = dynamic(
  () =>
    import("@/components/peta/BantulLeafletMap").then(
      (mod) => mod.BantulLeafletMap
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center bg-[#E8F3EE] text-xs font-medium text-emerald-900/70">
        Memuat Peta Pengalihan Bantul &amp; DIY...
      </div>
    ),
  }
);

type LocationFilter = "all" | "bank_sampah" | "tps3r";

const LUMI_WAVE_HEIGHTS = [
  4, 6, 8, 5, 11, 16, 10, 18, 20, 13, 17, 19, 14, 10, 15, 9, 7, 11, 6, 5, 4, 3,
] as const;

function buildFallbackRoute(
  origin: { lat: number; lng: number },
  dest: BankSampahLocation
): [number, number][] {
  const midLat = (origin.lat + dest.coordinates.lat) / 2 + 0.004;
  const midLng = (origin.lng + dest.coordinates.lng) / 2 - 0.002;
  return [
    [origin.lat, origin.lng],
    [midLat, midLng],
    [dest.coordinates.lat, dest.coordinates.lng],
  ];
}

function pickNearestAvailablePartner(
  list: BankSampahLocation[],
  origin: { lat: number; lng: number },
  preferredFilter: LocationFilter,
  jenisParam?: string | null
): BankSampahLocation | undefined {
  const normalizedJenis = jenisParam?.toLowerCase();
  const targetType: LocationType | null =
    normalizedJenis === "organik" || preferredFilter === "tps3r"
      ? "tps3r"
      : normalizedJenis === "anorganik" || preferredFilter === "bank_sampah"
        ? "bank_sampah"
        : null;

  const candidates = list.filter(
    (loc) => loc.type !== "tpa_tertutup" && loc.capacityPercent < 90
  );

  const matching = targetType
    ? candidates.filter((loc) => loc.type === targetType)
    : candidates;

  const pool = matching.length > 0 ? matching : candidates;
  return [...pool].sort(
    (a, b) =>
      calculateDistanceKm(origin.lat, origin.lng, a.coordinates.lat, a.coordinates.lng) -
      calculateDistanceKm(origin.lat, origin.lng, b.coordinates.lat, b.coordinates.lng)
  )[0];
}

function getCapacityBarStyle(capacityPercent: number): string {
  if (capacityPercent >= 85) {
    return "bg-gradient-to-r from-red-500 to-rose-600";
  }
  if (capacityPercent >= 70) {
    return "bg-gradient-to-r from-[#38BDF8] via-[#2DD4BF] to-[#10B981]";
  }
  return "bg-gradient-to-r from-[#10B981] to-[#34D399]";
}

function getCapacityText(capacityPercent: number): {
  label: string;
  textClass: string;
} {
  if (capacityPercent >= 85) {
    return {
      label: `${capacityPercent}% Hampir Penuh`,
      textClass: "text-[#DC2626]",
    };
  }
  if (capacityPercent >= 70) {
    return {
      label: `${capacityPercent}% Tersedia`,
      textClass: "text-[#15803D]",
    };
  }
  return {
    label: `${capacityPercent}% Longgar`,
    textClass: "text-[#047857]",
  };
}

function getShortLocationLabel(loc: BankSampahLocation): string {
  if (loc.id === "bs-gemah-ripah") return "Gemah Ripah";
  if (loc.id === "bs-mandiri-sewon") return "Mandiri Sewon";
  if (loc.id === "tps3r-panggungharjo") return "Kompos Sewon";
  return loc.name
    .replace("Bank Sampah ", "")
    .replace("Mitra Kompos & Maggot ", "")
    .replace("Mitra Kompos ", "");
}

export function PetaWorkspace() {
  const { locations, recordDeposit, refreshFromSupabase } = useAppState();

  useEffect(() => {
    void refreshFromSupabase();
  }, [refreshFromSupabase]);
  const { isPengelola } = useRole();
  const searchParams = useSearchParams();
  const targetParam = searchParams.get("target");
  const jenisParam = searchParams.get("jenis");
  const itemParam = searchParams.get("item");
  const beratParam = searchParams.get("berat");
  const autoLocateParam = searchParams.get("autoLocate");
  const appliedTargetRef = useRef<string | null>(null);
  const appliedJenisRef = useRef<string | null>(null);
  const autoLocateStartedRef = useRef(false);
  const flyNonceRef = useRef(0);

  const [filter, setFilter] = useState<LocationFilter>("all");
  const [selectedId, setSelectedId] = useState<string>("bs-gemah-ripah");
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(
    null
  );
  const [gpsStatus, setGpsStatus] = useState<
    "idle" | "locating" | "active" | "fallback"
  >("idle");
  const [flyToTarget, setFlyToTarget] = useState<MapFlyToTarget | null>(null);
  const [regionMode, setRegionMode] = useState<"diy" | "national">("diy");
  const [nationalLocations, setNationalLocations] = useState<
    BankSampahLocation[]
  >([]);
  const [isFetchingOverpass, setIsFetchingOverpass] = useState(false);

  const activeOrigin: MapUserLocation = useMemo(() => {
    if (userCoords && gpsStatus === "active") {
      return {
        lat: userCoords.lat,
        lng: userCoords.lng,
        label: "Lokasi Kamu Saat Ini",
        isLiveGps: true,
      };
    }
    if (gpsStatus === "fallback") {
      return {
        lat: DEFAULT_BANTUL_FALLBACK.lat,
        lng: DEFAULT_BANTUL_FALLBACK.lng,
        label: DEFAULT_BANTUL_FALLBACK.label,
        isLiveGps: false,
      };
    }
    return {
      lat: BANTUL_ORIGIN_COORDS.lat,
      lng: BANTUL_ORIGIN_COORDS.lng,
      label: BANTUL_ORIGIN_COORDS.label,
      isLiveGps: false,
    };
  }, [userCoords, gpsStatus]);

  const baseLocations = useMemo(
    () =>
      regionMode === "national" && nationalLocations.length > 0
        ? nationalLocations
        : locations,
    [regionMode, nationalLocations, locations]
  );

  const enrichedLocations = useMemo(() => {
    return baseLocations
      .map((loc) => {
        const distanceKm = calculateDistanceKm(
          activeOrigin.lat,
          activeOrigin.lng,
          loc.coordinates.lat,
          loc.coordinates.lng
        );
        return {
          ...loc,
          distanceKm,
          etaMinutes: estimateEtaMinutes(distanceKm),
        };
      })
      .sort((a, b) => a.distanceKm - b.distanceKm);
  }, [baseLocations, activeOrigin.lat, activeOrigin.lng]);

  const [routeCoords, setRouteCoords] = useState<[number, number][]>(() => {
    const first = locations.find((l) => l.id === "bs-gemah-ripah");
    return first ? buildFallbackRoute(BANTUL_ORIGIN_COORDS, first) : [];
  });
  const [routeToast, setRouteToast] = useState<string | null>(null);
  const [mobileSheetExpanded, setMobileSheetExpanded] = useState<boolean>(true);

  const activeDropoffs = useMemo(
    () =>
      enrichedLocations.filter((loc) => {
        if (loc.type === "tpa_tertutup") return false;
        if (filter === "all") return true;
        return loc.type === filter;
      }),
    [enrichedLocations, filter]
  );

  const selectedLocation = useMemo(
    () =>
      enrichedLocations.find((loc) => loc.id === selectedId) ??
      activeDropoffs[0] ??
      enrichedLocations[0]!,
    [enrichedLocations, activeDropoffs, selectedId]
  );

  const tpaPiyunganLocation = useMemo(
    () => enrichedLocations.find((loc) => loc.type === "tpa_tertutup"),
    [enrichedLocations]
  );

  const rivaRecommendedLocation = useMemo(
    () =>
      activeDropoffs.find((loc) => loc.capacityPercent < 90) ??
      activeDropoffs[0] ??
      null,
    [activeDropoffs]
  );

  const recommendedAlternative = useMemo(() => {
    return (
      enrichedLocations.find(
        (loc) => loc.type !== "tpa_tertutup" && loc.capacityPercent < 90
      ) ?? activeDropoffs[0]
    );
  }, [enrichedLocations, activeDropoffs]);

  const availableLocationsCount = useMemo(
    () =>
      enrichedLocations.filter(
        (loc) => loc.type !== "tpa_tertutup" && loc.capacityPercent < 90
      ).length,
    [enrichedLocations]
  );

  const computeRouteTo = useCallback(
    async (
      dest: BankSampahLocation,
      awardPoints: boolean,
      originOverride?: { lat: number; lng: number }
    ) => {
      const origin = originOverride ?? {
        lat: activeOrigin.lat,
        lng: activeOrigin.lng,
      };
      const distKm = calculateDistanceKm(
        origin.lat,
        origin.lng,
        dest.coordinates.lat,
        dest.coordinates.lng
      );
      const etaMin = estimateEtaMinutes(distKm);

      if (dest.type === "tpa_tertutup") {
        setSelectedId(dest.id);
        if (recommendedAlternative) {
          setRouteCoords(buildFallbackRoute(origin, recommendedAlternative));
        }
        setRouteToast(
          `${dest.name} penuh/ditutup. Klik "Alihkan ke Mitra Terdekat" untuk pengalihan!`
        );
        return;
      }

      setSelectedId(dest.id);
      const fallback = buildFallbackRoute(origin, dest);
      setRouteCoords(fallback);

      if (awardPoints) {
        const stream = dest.acceptedStreams[0] ?? "anorganik";
        recordDeposit(dest.name, stream, 1.5, 30);
        setRouteToast(
          `Kuota setor dikunci di ${dest.name} (${formatDistanceId(distKm)}) — +30 Poin Hijau tercatat!`
        );
      } else if (dest.capacityPercent >= 85) {
        setRouteToast(
          `${dest.name} hampir penuh (${dest.capacityPercent}%). Pertimbangkan mitra terdekat yang lebih longgar.`
        );
      } else {
        setRouteToast(
          `Rute ke ${dest.name} (${formatDistanceId(distKm)} • ±${etaMin} mnt).`
        );
      }

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 3500);
      try {
        const url = `https://router.project-osrm.org/route/v1/driving/${origin.lng},${origin.lat};${dest.coordinates.lng},${dest.coordinates.lat}?overview=full&geometries=geojson`;
        const res = await fetch(url, { signal: controller.signal });
        if (res.ok) {
          const data = (await res.json()) as {
            routes?: { geometry?: { coordinates?: [number, number][] } }[];
          };
          const coords = data.routes?.[0]?.geometry?.coordinates;
          if (coords && coords.length >= 2) {
            setRouteCoords(coords.map(([lng, lat]) => [lat, lng]));
          }
        }
      } catch {
        // Keep clean fallback route when offline or rate-limited
      } finally {
        clearTimeout(timer);
      }
    },
    [activeOrigin.lat, activeOrigin.lng, recommendedAlternative, recordDeposit]
  );

  const handleLocateMe = useCallback(() => {
    const applyFallbackOrigin = (toastMessage: string) => {
      const fallback = DEFAULT_BANTUL_FALLBACK;
      setUserCoords(null);
      setGpsStatus("fallback");
      setRegionMode("diy");
      setNationalLocations([]);
      flyNonceRef.current += 1;
      setFlyToTarget({
        lat: fallback.lat,
        lng: fallback.lng,
        zoom: 13,
        nonce: flyNonceRef.current,
      });

      const best = pickNearestAvailablePartner(
        locations,
        fallback,
        filter,
        jenisParam
      );
      if (best) {
        void computeRouteTo(best, false, fallback).then(() => {
          setRouteToast(toastMessage);
        });
      } else {
        setRouteToast(toastMessage);
      }
    };

    if (typeof window === "undefined" || !("geolocation" in navigator)) {
      applyFallbackOrigin(
        "Browser tidak mendukung GPS — menggunakan titik default Bantul, DIY."
      );
      return;
    }

    setGpsStatus("locating");
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setUserCoords({ lat, lng });
        setGpsStatus("active");
        flyNonceRef.current += 1;
        setFlyToTarget({
          lat,
          lng,
          zoom: 13,
          nonce: flyNonceRef.current,
        });

        if (isWithinDIYRegion(lat, lng)) {
          setRegionMode("diy");
          setNationalLocations([]);
          const best = pickNearestAvailablePartner(
            locations,
            { lat, lng },
            filter,
            jenisParam
          );
          if (best) {
            void computeRouteTo(best, false, { lat, lng });
          } else {
            setRouteToast("Lokasi GPS aktif di wilayah Bantul & DIY.");
          }
        } else {
          setRegionMode("national");
          setIsFetchingOverpass(true);
          const result = await fetchOverpassWasteLocations(lat, lng, 8000);
          setNationalLocations(result.locations);
          setIsFetchingOverpass(false);
          const best = pickNearestAvailablePartner(
            result.locations,
            { lat, lng },
            filter,
            jenisParam
          );
          if (best) {
            void computeRouteTo(best, false, { lat, lng }).then(() => {
              if (result.fromFallback) {
                setRouteToast(
                  "Mode Luar DIY: menampilkan titik pengelolaan terdekat di sekitar lokasimu."
                );
              }
            });
          } else {
            setRouteToast(
              "Lokasi terdeteksi di luar DIY — menampilkan radius 8 km terdekat."
            );
          }
        }
      },
      () => {
        applyFallbackOrigin(
          "Izin lokasi tidak aktif — menggunakan titik default Bantul, DIY."
        );
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 30000,
      }
    );
  }, [computeRouteTo, filter, jenisParam, locations]);

  const handleResetToBantul = useCallback(() => {
    setRegionMode("diy");
    setNationalLocations([]);
    setUserCoords(null);
    setGpsStatus("idle");
    flyNonceRef.current += 1;
    setFlyToTarget({
      lat: BANTUL_ORIGIN_COORDS.lat,
      lng: BANTUL_ORIGIN_COORDS.lng,
      zoom: 12,
      nonce: flyNonceRef.current,
    });
    const best = pickNearestAvailablePartner(
      locations,
      BANTUL_ORIGIN_COORDS,
      filter,
      jenisParam
    );
    if (best) {
      void computeRouteTo(best, false, BANTUL_ORIGIN_COORDS);
    }
  }, [computeRouteTo, filter, jenisParam, locations]);

  useEffect(() => {
    if (autoLocateParam !== "true" || autoLocateStartedRef.current) return;
    autoLocateStartedRef.current = true;
    const t = setTimeout(() => {
      handleLocateMe();
    }, 60);
    return () => clearTimeout(t);
  }, [autoLocateParam, handleLocateMe]);

  useEffect(() => {
    if (!targetParam || appliedTargetRef.current === targetParam) return;
    const match = enrichedLocations.find((loc) => loc.id === targetParam);
    if (match) {
      appliedTargetRef.current = targetParam;
      void computeRouteTo(match, false);
    }
  }, [targetParam, enrichedLocations, computeRouteTo]);

  useEffect(() => {
    if (!jenisParam) return;
    const routingKey = `${jenisParam}|${itemParam ?? ""}`;
    if (appliedJenisRef.current === routingKey) return;

    const normalizedJenis = jenisParam.toLowerCase();
    const nextFilter: LocationFilter =
      normalizedJenis === "organik"
        ? "tps3r"
        : normalizedJenis === "anorganik"
          ? "bank_sampah"
          : "all";

    const best = pickNearestAvailablePartner(
      enrichedLocations,
      activeOrigin,
      nextFilter,
      normalizedJenis
    );

    appliedJenisRef.current = routingKey;
    const t = setTimeout(() => {
      setFilter(nextFilter);
      if (best) {
        void computeRouteTo(best, false);
      }
    }, 0);
    return () => clearTimeout(t);
  }, [jenisParam, itemParam, enrichedLocations, activeOrigin, computeRouteTo]);

  useEffect(() => {
    if (!routeToast) return;
    const t = setTimeout(() => setRouteToast(null), 5000);
    return () => clearTimeout(t);
  }, [routeToast]);

  const showRerouteAlert =
    selectedLocation.type === "tpa_tertutup" ||
    selectedLocation.capacityPercent >= 85;

  const shortSelectedName = getShortLocationLabel(selectedLocation);
  const shortAltName = recommendedAlternative
    ? getShortLocationLabel(recommendedAlternative)
    : "Gemah Ripah";

  return (
    <div className="mx-auto w-full max-w-[1380px] px-3 sm:px-6">
      {/* Clean Header with GPS Action & TPA Status */}
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold tracking-[-0.03em] text-[#0F172A] sm:text-3xl lg:text-[32px]">
            {isPengelola
              ? "Radar Kapasitas Titik Setor & Pengalihan Rute Bantul"
              : "Cari Bank Sampah & Mitra Kompos Terdekat"}
          </h1>
          <div className="tabular-metrics mt-1 flex flex-wrap items-center gap-2 text-xs font-medium text-[#1E3A34]/85">
            <span
              className={cn(
                "h-2 w-2 rounded-full",
                activeOrigin.isLiveGps ? "bg-[#2563EB]" : "bg-[#0F172A]"
              )}
              aria-hidden="true"
            />
            <span>
              {Math.abs(activeOrigin.lat).toFixed(4)}°{" "}
              {activeOrigin.lat < 0 ? "S" : "N"},{" "}
              {activeOrigin.lng.toFixed(4)}°{" "}
              {activeOrigin.lng >= 0 ? "E" : "W"}
            </span>
            {activeOrigin.isLiveGps && (
              <span className="rounded-full border border-blue-200 bg-blue-50/90 px-2 py-0.5 text-[10.5px] font-bold text-blue-700">
                GPS Aktif
              </span>
            )}
            {regionMode === "national" && (
              <span className="rounded-full border border-emerald-300 bg-emerald-50/90 px-2 py-0.5 text-[10.5px] font-bold text-[#0F5132]">
                Mode Luar DIY (Radius 8 km)
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleLocateMe}
            disabled={gpsStatus === "locating" || isFetchingOverpass}
            className={cn(
              "inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs font-bold shadow-md transition-all active:scale-[0.98] disabled:cursor-wait disabled:opacity-75",
              activeOrigin.isLiveGps
                ? "border border-blue-300 bg-blue-600 text-white shadow-blue-950/20 hover:bg-blue-700"
                : "bg-[#05241B] text-white shadow-emerald-950/20 hover:bg-[#0F5132]"
            )}
          >
            {gpsStatus === "locating" || isFetchingOverpass ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <LocateFixed className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>
              {gpsStatus === "locating"
                ? "Mencari GPS..."
                : isFetchingOverpass
                  ? "Memuat Radius 8 km..."
                  : "Gunakan Lokasiku"}
            </span>
          </button>

          {regionMode === "national" && (
            <button
              type="button"
              onClick={handleResetToBantul}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/90 bg-white/85 px-3.5 py-2 text-xs font-semibold text-[#05241B] shadow-sm transition-colors hover:bg-white"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Peta Bantul</span>
            </button>
          )}

          {tpaPiyunganLocation && (
            <button
              type="button"
              onClick={() => {
                void computeRouteTo(tpaPiyunganLocation, false);
              }}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-gradient-to-r from-[#581220] to-[#7F1D1D] px-4 py-2 text-xs font-semibold text-white shadow-md shadow-rose-950/20 transition-transform hover:scale-[1.02] active:scale-[0.98]"
            >
              <span>
                {regionMode === "national" ? "TPA Lokal" : "TPA Piyungan"}
              </span>
              <span
                className="h-1.5 w-1.5 rounded-full bg-rose-400"
                aria-hidden="true"
              />
              <span className="font-medium text-rose-200">Dialihkan</span>
            </button>
          )}

          <span
            aria-hidden="true"
            className="hidden h-6 w-6 items-center justify-center rounded-full bg-[#6B1220] text-xs font-extrabold text-white shadow-sm sm:flex"
          >
            !
          </span>
          <AlertTriangle
            aria-hidden="true"
            className="hidden h-5 w-5 fill-[#DC2626]/15 text-[#DC2626] sm:block"
          />
        </div>
      </div>

      {/* Main Framed Map Workspace */}
      <div className="relative overflow-hidden rounded-3xl border border-white/70 bg-[#E8F3EE] shadow-2xl shadow-emerald-950/12 md:h-[calc(100svh-11.2rem)] md:min-h-[620px]">
        {/* Map Canvas */}
        <div className="h-[46svh] min-h-[300px] w-full md:h-full">
          <BantulLeafletMap
            locations={enrichedLocations}
            selectedId={selectedId}
            recommendedId={rivaRecommendedLocation?.id ?? null}
            userLocation={activeOrigin}
            flyToTarget={flyToTarget}
            routeCoords={routeCoords}
            onSelectLocation={(loc) => void computeRouteTo(loc, false)}
          />
        </div>

        {/* Floating Route Status Toast (visible on mobile & desktop) */}
        {routeToast && (
          <div
            role="status"
            className="pointer-events-none absolute top-3 right-3 left-3 z-30 mx-auto flex max-w-md items-center gap-2 rounded-full border border-white/85 bg-white/90 px-3.5 py-2 text-[11.5px] font-semibold text-[#0F5132] shadow-lg backdrop-blur-xl sm:top-4 sm:right-auto sm:left-1/2 sm:-translate-x-1/2 sm:px-4 sm:text-xs"
          >
            <CheckCircle2
              className="h-4 w-4 shrink-0 text-[#10B981]"
              aria-hidden="true"
            />
            <span className="truncate">{routeToast}</span>
          </div>
        )}

        {/* Desktop Floating Glassmorphism Left Sidebar */}
        <aside
          aria-label="Daftar lokasi setor terdekat"
          className="hidden md:flex md:absolute md:top-4 md:bottom-4 md:left-4 md:z-20 md:w-[348px] md:flex-col md:rounded-3xl md:border md:border-white/80 md:bg-white/55 md:p-4 md:shadow-xl md:shadow-emerald-950/10 md:backdrop-blur-xl lg:w-[372px]"
        >
          {(jenisParam || itemParam) && (
            <RivaRouteBanner
              jenis={jenisParam}
              item={itemParam}
              berat={beratParam}
            />
          )}

          <SidebarFilterBar filter={filter} onChangeFilter={setFilter} />

          {showRerouteAlert && recommendedAlternative && (
            <AutoRerouteBanner
              target={selectedLocation}
              alternative={recommendedAlternative}
              onReroute={() => void computeRouteTo(recommendedAlternative, false)}
            />
          )}

          <div className="mt-3.5 flex-1 space-y-3 overflow-y-auto pr-1 [scrollbar-width:thin]">
            {activeDropoffs.map((loc) => (
              <LocationCard
                key={loc.id}
                location={loc}
                isSelected={loc.id === selectedId}
                isRecommended={loc.id === rivaRecommendedLocation?.id}
                isLiveGps={activeOrigin.isLiveGps}
                onSelect={() => void computeRouteTo(loc, false)}
                onDepositRoute={() => void computeRouteTo(loc, true)}
              />
            ))}
          </div>
        </aside>

        {/* Desktop Floating Bottom-Right Tanya Lumi Glass Card */}
        <div className="pointer-events-none hidden md:flex md:absolute md:right-5 md:bottom-5 md:z-20">
          <div className="pointer-events-auto flex w-[308px] items-center gap-3.5 rounded-2xl border border-white/85 bg-white/75 p-3.5 shadow-xl shadow-emerald-950/12 backdrop-blur-xl">
            <div className="flex shrink-0 items-center justify-center rounded-2xl border border-white/80 bg-emerald-50/75 p-1 shadow-inner">
              <MascotCapsule
                size="sm"
                status={showRerouteAlert ? "warn" : "scan"}
                animate
              />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-extrabold tracking-tight text-[#0F172A]">
                  AI Assistant • Riva
                </p>
                <MoreHorizontal
                  className="h-4 w-4 text-zinc-400"
                  aria-hidden="true"
                />
              </div>

              <p className="mt-0.5 text-[11.5px] leading-snug font-medium text-zinc-700">
                {showRerouteAlert
                  ? `Tanya Riva: "TPA penuh! Dialihkan ke ${shortAltName}."`
                  : `Tanya Riva: "Rute tercepat ke ${shortSelectedName} siap!"`}
              </p>

              {/* Thin Emerald Soundwave Animation */}
              <div
                aria-hidden="true"
                className="mt-2 flex h-5 items-center gap-[3px]"
              >
                {LUMI_WAVE_HEIGHTS.map((heightPx, idx) => (
                  <span
                    key={idx}
                    style={{
                      height: `${heightPx}px`,
                      animationDelay: `${(idx % 7) * 0.14}s`,
                    }}
                    className="lumi-wave-bar w-[2px] rounded-full bg-gradient-to-t from-[#059669] via-[#10B981] to-[#34D399]"
                  />
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Mobile Bottom Sheet Card (< md) */}
        <section
          aria-label="Lokasi setor terdekat mobile"
          className="border-t border-white/80 bg-white/75 p-4 backdrop-blur-xl md:hidden"
        >
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <MascotCapsule
                size="xs"
                status={showRerouteAlert ? "warn" : "scan"}
              />
              <p className="text-xs font-semibold text-[#0F172A]">
                Ada {availableLocationsCount} titik aktif • Hindari TPA Piyungan
              </p>
            </div>
            <button
              type="button"
              onClick={() => setMobileSheetExpanded((v) => !v)}
              className="rounded-full border border-white/90 bg-white/80 px-3 py-1 text-[11px] font-semibold text-[#0F172A] shadow-xs"
            >
              {mobileSheetExpanded ? "Ringkas" : "Buka Daftar"}
            </button>
          </div>

          {(jenisParam || itemParam) && (
            <RivaRouteBanner
              jenis={jenisParam}
              item={itemParam}
              berat={beratParam}
            />
          )}

          <SidebarFilterBar filter={filter} onChangeFilter={setFilter} />

          {showRerouteAlert && recommendedAlternative && (
            <AutoRerouteBanner
              target={selectedLocation}
              alternative={recommendedAlternative}
              onReroute={() => void computeRouteTo(recommendedAlternative, false)}
            />
          )}

          {mobileSheetExpanded && (
            <div className="mt-3 space-y-3">
              {activeDropoffs.map((loc) => (
                <LocationCard
                  key={loc.id}
                  location={loc}
                  isSelected={loc.id === selectedId}
                  isRecommended={loc.id === rivaRecommendedLocation?.id}
                  isLiveGps={activeOrigin.isLiveGps}
                  onSelect={() => void computeRouteTo(loc, false)}
                  onDepositRoute={() => void computeRouteTo(loc, true)}
                />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function RivaRouteBanner({
  jenis,
  item,
  berat,
}: {
  jenis: string | null;
  item: string | null;
  berat: string | null;
}) {
  const normalizedJenis = jenis?.toLowerCase() ?? "";
  const fallbackName =
    normalizedJenis === "organik"
      ? "Sampah Organik"
      : normalizedJenis === "residu"
      ? "Residu Terkontaminasi"
      : "Sampah Anorganik";
  const displayName = item?.trim() || fallbackName;
  const isResidu = normalizedJenis === "residu";

  return (
    <div
      className={cn(
        "mb-3 flex items-start gap-2.5 rounded-2xl border p-2.5 text-left shadow-xs",
        isResidu
          ? "border-amber-300/80 bg-amber-50/90 text-amber-950"
          : "border-emerald-300/80 bg-emerald-50/90 text-[#05241B]"
      )}
    >
      <div className="shrink-0 pt-0.5">
        <MascotCapsule size="xs" status={isResidu ? "warn" : "scan"} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[10.5px] font-extrabold tracking-wider text-[#0F5132] uppercase">
            Riva AI Routing
          </span>
          {berat && (
            <span className="rounded-full bg-white/85 px-2 py-0.5 text-[10px] font-bold text-[#0F5132]">
              {berat} kg
            </span>
          )}
        </div>
        <p className="mt-0.5 text-[11.5px] leading-snug font-medium">
          Menampilkan titik mitra terbaik untuk menyalurkan{" "}
          <span className="font-bold">{displayName}</span> di sekitar Anda.
        </p>
      </div>
    </div>
  );
}

function SidebarFilterBar({
  filter,
  onChangeFilter,
}: {
  filter: LocationFilter;
  onChangeFilter: (f: LocationFilter) => void;
}) {
  const chips: { value: LocationFilter; label: string }[] = [
    { value: "all", label: "Semua" },
    { value: "bank_sampah", label: "Bank Sampah" },
    { value: "tps3r", label: "Kompos & Maggot" },
  ];

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {chips.map((chip) => {
        const active = filter === chip.value;
        return (
          <button
            key={chip.value}
            type="button"
            onClick={() => onChangeFilter(chip.value)}
            className={cn(
              "cursor-pointer rounded-full border px-3 py-1.5 text-[11.5px] font-semibold transition-all",
              active
                ? "border-emerald-400/75 bg-white/90 text-[#0F5132] shadow-sm"
                : "border-white/70 bg-white/45 text-zinc-700 hover:bg-white/75 hover:text-zinc-900"
            )}
          >
            {chip.label}
          </button>
        );
      })}
    </div>
  );
}

function AutoRerouteBanner({
  target,
  alternative,
  onReroute,
}: {
  target: BankSampahLocation;
  alternative: BankSampahLocation;
  onReroute: () => void;
}) {
  const shortAltName = getShortLocationLabel(alternative);
  return (
    <div className="mt-3 rounded-2xl border border-rose-300/90 bg-rose-50/95 p-3 text-xs shadow-sm backdrop-blur-md">
      <div className="flex items-start gap-2">
        <AlertTriangle
          className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]"
          aria-hidden="true"
        />
        <div className="min-w-0 space-y-1.5">
          <p className="font-bold text-[#7F1D1D]">
            {target.type === "tpa_tertutup"
              ? `${target.name} Penuh / Ditutup!`
              : `${target.name} hampir penuh (${target.capacityPercent}%)`}
          </p>
          <p className="text-[11px] leading-snug text-rose-950/85">
            Riva menyarankan pengalihan langsung ke{" "}
            <strong className="text-[#0F5132]">{alternative.name}</strong> (
            {alternative.capacityPercent}% terisi).
          </p>
          <button
            type="button"
            onClick={onReroute}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#DC2626] px-3 py-1.5 text-[11px] font-bold text-white shadow-xs transition-colors hover:bg-[#B91C1C]"
          >
            <Sparkles className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span>
              Alihkan ke Mitra Terdekat ({shortAltName} •{" "}
              {formatDistanceId(alternative.distanceKm)})
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}

function LocationCard({
  location,
  isSelected,
  isRecommended,
  isLiveGps,
  onSelect,
  onDepositRoute,
}: {
  location: BankSampahLocation;
  isSelected: boolean;
  isRecommended: boolean;
  isLiveGps: boolean;
  onSelect: () => void;
  onDepositRoute: () => void;
}) {
  const cap = getCapacityText(location.capacityPercent);
  const barStyle = getCapacityBarStyle(location.capacityPercent);
  const isBankSampah = location.type === "bank_sampah";

  return (
    <div
      onClick={onSelect}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect();
        }
      }}
      className={cn(
        "cursor-pointer rounded-2xl border p-4 backdrop-blur-md transition-all duration-200 active:scale-[0.99]",
        isSelected
          ? "border-emerald-500/70 bg-white/88 shadow-md shadow-emerald-950/8 ring-1 ring-emerald-400/25"
          : isRecommended
            ? "border-emerald-300/80 bg-white/78 shadow-sm hover:border-emerald-400 hover:bg-white/88"
            : "border-white/80 bg-white/65 shadow-sm hover:border-white hover:bg-white/82"
      )}
    >
      {isRecommended && (
        <div className="mb-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-[#05241B] px-2.5 py-0.5 text-[10px] font-bold text-[#A7F3D0] shadow-xs">
            <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
            <span>Rekomendasi Terdekat Riva</span>
          </span>
        </div>
      )}

      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <span
            className={cn(
              "inline-flex items-center gap-1 text-[11px] font-semibold",
              isBankSampah ? "text-[#15803D]" : "text-[#D97706]"
            )}
          >
            {isBankSampah ? (
              <Recycle className="h-3 w-3 shrink-0" aria-hidden="true" />
            ) : (
              <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
            )}
            <span>{location.categoryLabel}</span>
          </span>
          <h3 className="mt-1 truncate text-[15px] font-bold text-[#0F172A]">
            {location.name}
          </h3>
          <p className="mt-0.5 truncate text-xs text-zinc-600">
            {location.district} • {location.openHours}
          </p>
        </div>

        <span className="tabular-metrics shrink-0 text-right text-xs font-semibold text-zinc-700">
          {formatDistanceId(location.distanceKm)}
          {isLiveGps ? " dari lokasimu" : ""} • ±{location.etaMinutes} mnt
        </span>
      </div>

      {/* Capacity Progress Bar */}
      <div className="mt-3 space-y-1.5">
        <div className="flex items-center justify-between text-[11.5px]">
          <span className="font-medium text-zinc-600">Kapasitas Harian</span>
          <span className={cn("tabular-metrics font-bold", cap.textClass)}>
            {cap.label}
          </span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-200/70">
          <div
            style={{ width: `${location.capacityPercent}%` }}
            className={cn(
              "h-full rounded-full transition-all duration-300",
              barStyle
            )}
          />
        </div>
      </div>

      {isSelected && (
        <div className="mt-3.5">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDepositRoute();
            }}
            className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#146C43] px-4 text-xs font-semibold text-white shadow-md shadow-emerald-950/15 transition-all hover:bg-[#0F5132] active:scale-[0.99]"
          >
            <span>Kunci Kuota Setor Sekarang</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
