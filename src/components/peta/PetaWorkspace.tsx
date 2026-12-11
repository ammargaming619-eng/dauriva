"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Flag,
  Loader2,
  LocateFixed,
  Lock,
  MapPin,
  MoreHorizontal,
  Recycle,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import type {
  MapFlyToTarget,
  MapUserLocation,
} from "@/components/peta/BantulLeafletMap";
import { MascotCapsule } from "@/components/shared/MascotCapsule";
import { useAppState } from "@/context/AppStateContext";
import { useRole } from "@/context/RoleContext";
import {
  BANTUL_ORIGIN_COORDS,
  DIY_CENTER_COORDS,
  DIY_REGION_CENTERS,
  DIY_REGIONS,
  formatValidationRelativeTime,
  getStatusDisplayLabel,
  getValidationSourceLabel,
} from "@/lib/data/bantul-locations";
import type {
  BankSampahLocation,
  DiyRegion,
  LocationType,
} from "@/lib/types";
import { cn } from "@/lib/utils";
import {
  calculateDistanceKm,
  DEFAULT_DIY_FALLBACK,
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
        Memuat Peta Pengalihan Sampah Se-DIY...
      </div>
    ),
  }
);

type LocationFilter = "all" | "bank_sampah" | "tps3r";
type RegionFilter = "all" | DiyRegion;
type StatusFilter = "all" | "tersedia";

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

function isLocationFullOrClosed(loc: BankSampahLocation): boolean {
  return (
    loc.type === "tpa_tertutup" ||
    loc.status === "ditutup" ||
    loc.status === "penuh" ||
    Boolean(loc.manualClosed) ||
    loc.capacityPercent >= 95
  );
}

function pickNearestRoutingPair(
  list: BankSampahLocation[],
  origin: { lat: number; lng: number },
  preferredFilter: LocationFilter,
  jenisParam?: string | null
): {
  nearestOverall: BankSampahLocation | undefined;
  nearestAvailable: BankSampahLocation | undefined;
} {
  const normalizedJenis = jenisParam?.toLowerCase();
  const targetType: LocationType | null =
    normalizedJenis === "organik" || preferredFilter === "tps3r"
      ? "tps3r"
      : normalizedJenis === "anorganik" || preferredFilter === "bank_sampah"
        ? "bank_sampah"
        : null;

  const nonClosedTpa = list.filter((loc) => loc.type !== "tpa_tertutup");
  const streamFiltered = targetType
    ? nonClosedTpa.filter((loc) => loc.type === targetType)
    : nonClosedTpa;

  const overallPool = streamFiltered.length > 0 ? streamFiltered : nonClosedTpa;
  const sortedOverall = [...overallPool].sort(
    (a, b) =>
      calculateDistanceKm(
        origin.lat,
        origin.lng,
        a.coordinates.lat,
        a.coordinates.lng
      ) -
      calculateDistanceKm(
        origin.lat,
        origin.lng,
        b.coordinates.lat,
        b.coordinates.lng
      )
  );

  const availableStrict = sortedOverall.filter(
    (loc) => loc.status === "tersedia" && !isLocationFullOrClosed(loc)
  );
  const availableRelaxed = sortedOverall.filter(
    (loc) => !isLocationFullOrClosed(loc)
  );

  return {
    nearestOverall: sortedOverall[0],
    nearestAvailable: availableStrict[0] ?? availableRelaxed[0],
  };
}

function getCapacityBarStyle(loc: BankSampahLocation): string {
  if (isLocationFullOrClosed(loc)) {
    return "bg-gradient-to-r from-red-500 to-rose-600";
  }
  if (loc.status === "hampir_penuh" || loc.capacityPercent >= 75) {
    return "bg-gradient-to-r from-amber-400 to-amber-500";
  }
  return "bg-gradient-to-r from-[#10B981] to-[#34D399]";
}

function getCapacityText(loc: BankSampahLocation): {
  label: string;
  textClass: string;
  badgeClass: string;
} {
  if (isLocationFullOrClosed(loc)) {
    return {
      label: `${loc.capacityPercent}% • Penuh`,
      textClass: "text-[#DC2626]",
      badgeClass: "border-rose-200 bg-rose-50 text-[#DC2626]",
    };
  }
  if (loc.status === "hampir_penuh" || loc.capacityPercent >= 75) {
    return {
      label: `${loc.capacityPercent}% • Hampir Penuh`,
      textClass: "text-[#D97706]",
      badgeClass: "border-amber-200 bg-amber-50 text-[#B45309]",
    };
  }
  return {
    label: `${loc.capacityPercent}% • Tersedia`,
    textClass: "text-[#15803D]",
    badgeClass: "border-emerald-200 bg-emerald-50 text-[#15803D]",
  };
}

function getShortLocationLabel(loc: BankSampahLocation): string {
  if (loc.id === "bsi-kota-yogyakarta") return "BSI Kota Jogja";
  if (loc.id === "tps3r-panggungharjo") return "TPS3R Panggungharjo";
  if (loc.id === "tpst-tamanmartani") return "TPST Tamanmartani";
  return loc.name
    .replace("Bank Sampah Induk ", "BSI ")
    .replace("Bank Sampah Unit ", "BSU ")
    .replace("Bank Sampah ", "")
    .replace("Mitra Kompos & Maggot ", "");
}

export function PetaWorkspace() {
  const {
    locations,
    recordDeposit,
    updateLocationLoad,
    reportLocationCondition,
    refreshFromSupabase,
  } = useAppState();
  const { isPengelola } = useRole();

  useEffect(() => {
    void refreshFromSupabase();
  }, [refreshFromSupabase]);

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

  const [regionFilter, setRegionFilter] = useState<RegionFilter>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [filter, setFilter] = useState<LocationFilter>("all");
  const [selectedId, setSelectedId] = useState<string>("bsi-kota-yogyakarta");
  const [userCoords, setUserCoords] = useState<{
    lat: number;
    lng: number;
  } | null>(null);
  const [gpsStatus, setGpsStatus] = useState<
    "idle" | "locating" | "active" | "fallback"
  >("idle");
  const [flyToTarget, setFlyToTarget] = useState<MapFlyToTarget | null>(null);
  const [fitRouteNonce, setFitRouteNonce] = useState<number>(0);
  const [regionMode, setRegionMode] = useState<"diy" | "national">("diy");
  const [nationalLocations, setNationalLocations] = useState<
    BankSampahLocation[]
  >([]);
  const [isFetchingOverpass, setIsFetchingOverpass] = useState(false);
  const [nowMs, setNowMs] = useState<number | null>(null);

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
        lat: DEFAULT_DIY_FALLBACK.lat,
        lng: DEFAULT_DIY_FALLBACK.lng,
        label: DEFAULT_DIY_FALLBACK.label,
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
    const first =
      locations.find((l) => l.id === "bsi-kota-yogyakarta") ?? locations[0];
    return first ? buildFallbackRoute(BANTUL_ORIGIN_COORDS, first) : [];
  });
  const [routeToast, setRouteToast] = useState<string | null>(null);
  const [mobileSheetExpanded, setMobileSheetExpanded] = useState<boolean>(true);

  const visibleMapLocations = useMemo(() => {
    return enrichedLocations.filter((loc) => {
      if (loc.type === "tpa_tertutup") {
        return regionFilter === "all" || regionFilter === "Bantul";
      }
      if (
        regionMode === "diy" &&
        regionFilter !== "all" &&
        loc.region !== regionFilter
      ) {
        return false;
      }
      if (statusFilter === "tersedia" && loc.status !== "tersedia") {
        return false;
      }
      if (filter !== "all" && loc.type !== filter) {
        return false;
      }
      return true;
    });
  }, [enrichedLocations, regionMode, regionFilter, statusFilter, filter]);

  const activeDropoffs = useMemo(
    () => visibleMapLocations.filter((loc) => loc.type !== "tpa_tertutup"),
    [visibleMapLocations]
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

  const routingPair = useMemo(
    () =>
      pickNearestRoutingPair(
        enrichedLocations,
        activeOrigin,
        filter,
        jenisParam
      ),
    [enrichedLocations, activeOrigin, filter, jenisParam]
  );

  const nearestFallbackTriggered =
    Boolean(routingPair.nearestOverall) &&
    isLocationFullOrClosed(routingPair.nearestOverall!) &&
    Boolean(routingPair.nearestAvailable) &&
    routingPair.nearestOverall!.id !== routingPair.nearestAvailable!.id;

  const rivaRecommendedLocation = useMemo(
    () =>
      activeDropoffs.find((loc) => loc.status === "tersedia") ??
      routingPair.nearestAvailable ??
      activeDropoffs[0] ??
      null,
    [activeDropoffs, routingPair.nearestAvailable]
  );

  const recommendedAlternative = useMemo(() => {
    return (
      routingPair.nearestAvailable ??
      enrichedLocations.find(
        (loc) => loc.type !== "tpa_tertutup" && !isLocationFullOrClosed(loc)
      ) ??
      activeDropoffs[0]
    );
  }, [routingPair.nearestAvailable, enrichedLocations, activeDropoffs]);

  const availableLocationsCount = useMemo(
    () =>
      enrichedLocations.filter(
        (loc) => loc.type !== "tpa_tertutup" && loc.status === "tersedia"
      ).length,
    [enrichedLocations]
  );

  const computeRouteTo = useCallback(
    async (
      dest: BankSampahLocation,
      awardPoints: boolean,
      originOverride?: { lat: number; lng: number },
      shouldFitMap = true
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

      if (dest.type === "tpa_tertutup" || isLocationFullOrClosed(dest)) {
        setSelectedId(dest.id);
        if (recommendedAlternative) {
          setRouteCoords(buildFallbackRoute(origin, recommendedAlternative));
          if (shouldFitMap) setFitRouteNonce((n) => n + 1);
        }
        setRouteToast(
          `TPS terdekat (${dest.name}) sedang penuh/ditutup! Disarankan beralih ke ${recommendedAlternative?.name ?? "mitra terdekat"}.`
        );
        return;
      }

      setSelectedId(dest.id);
      const fallback = buildFallbackRoute(origin, dest);
      setRouteCoords(fallback);
      if (shouldFitMap) {
        setFitRouteNonce((n) => n + 1);
      }

      if (awardPoints) {
        const stream = dest.acceptedStreams[0] ?? "anorganik";
        recordDeposit(dest.name, stream, 1.5, 30);
        setRouteToast(
          `Kuota setor dikunci di ${dest.name} (${formatDistanceId(distKm)}) — +30 Poin Hijau tercatat!`
        );
      } else if (dest.status === "hampir_penuh") {
        setRouteToast(
          `${dest.name} hampir penuh (${dest.capacityPercent}%). Pertimbangkan mitra terdekat berstatus Tersedia.`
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

  const handleRegionSelect = useCallback(
    (nextRegion: RegionFilter) => {
      setRegionFilter(nextRegion);
      setRegionMode("diy");
      flyNonceRef.current += 1;
      if (nextRegion === "all") {
        setFlyToTarget({
          lat: DIY_CENTER_COORDS.lat,
          lng: DIY_CENTER_COORDS.lng,
          zoom: DIY_CENTER_COORDS.zoom,
          nonce: flyNonceRef.current,
        });
      } else {
        const center = DIY_REGION_CENTERS[nextRegion];
        setFlyToTarget({
          lat: center.lat,
          lng: center.lng,
          zoom: center.zoom,
          nonce: flyNonceRef.current,
        });
        const firstInRegion =
          enrichedLocations.find(
            (l) =>
              l.region === nextRegion &&
              l.type !== "tpa_tertutup" &&
              l.status === "tersedia"
          ) ??
          enrichedLocations.find(
            (l) => l.region === nextRegion && l.type !== "tpa_tertutup"
          );
        if (firstInRegion) {
          setSelectedId(firstInRegion.id);
        }
      }
    },
    [enrichedLocations]
  );

  const handleLocateMe = useCallback(() => {
    const applyFallbackOrigin = (toastMessage: string) => {
      const fallback = DEFAULT_DIY_FALLBACK;
      setUserCoords(null);
      setGpsStatus("fallback");
      setRegionMode("diy");
      setNationalLocations([]);
      flyNonceRef.current += 1;
      setFlyToTarget({
        lat: fallback.lat,
        lng: fallback.lng,
        zoom: 12,
        nonce: flyNonceRef.current,
      });

      const { nearestOverall, nearestAvailable } = pickNearestRoutingPair(
        locations,
        fallback,
        filter,
        jenisParam
      );
      if (nearestAvailable) {
        void computeRouteTo(nearestAvailable, false, fallback, true).then(
          () => {
            if (nearestOverall && isLocationFullOrClosed(nearestOverall)) {
              setRouteToast(
                `TPS terdekat (${nearestOverall.name}) penuh! Otomatis dialihkan ke ${nearestAvailable.name}.`
              );
            } else {
              setRouteToast(toastMessage);
            }
          }
        );
      } else {
        setRouteToast(toastMessage);
      }
    };

    if (typeof window === "undefined" || !("geolocation" in navigator)) {
      applyFallbackOrigin(
        "Browser tidak mendukung GPS — menggunakan titik default DIY."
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
          zoom: 12,
          nonce: flyNonceRef.current,
        });

        if (isWithinDIYRegion(lat, lng)) {
          setRegionMode("diy");
          setNationalLocations([]);
          const { nearestOverall, nearestAvailable } = pickNearestRoutingPair(
            locations,
            { lat, lng },
            filter,
            jenisParam
          );
          if (nearestAvailable) {
            void computeRouteTo(
              nearestAvailable,
              false,
              { lat, lng },
              true
            ).then(() => {
              if (nearestOverall && isLocationFullOrClosed(nearestOverall)) {
                setRouteToast(
                  `TPS terdekat (${nearestOverall.name}) penuh (${nearestOverall.capacityPercent}%). Dialihkan otomatis ke ${nearestAvailable.name}!`
                );
              }
            });
          } else {
            setRouteToast("Lokasi GPS aktif di wilayah DIY.");
          }
        } else {
          setRegionMode("national");
          setIsFetchingOverpass(true);
          const result = await fetchOverpassWasteLocations(lat, lng, 8000);
          setNationalLocations(result.locations);
          setIsFetchingOverpass(false);
          const { nearestAvailable } = pickNearestRoutingPair(
            result.locations,
            { lat, lng },
            filter,
            jenisParam
          );
          if (nearestAvailable) {
            void computeRouteTo(
              nearestAvailable,
              false,
              { lat, lng },
              true
            ).then(() => {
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
          "Izin lokasi tidak aktif — menggunakan titik default DIY."
        );
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 30000,
      }
    );
  }, [computeRouteTo, filter, jenisParam, locations]);

  const handleResetToDIY = useCallback(() => {
    setRegionMode("diy");
    setRegionFilter("all");
    setStatusFilter("all");
    setNationalLocations([]);
    setUserCoords(null);
    setGpsStatus("idle");
    flyNonceRef.current += 1;
    setFlyToTarget({
      lat: DIY_CENTER_COORDS.lat,
      lng: DIY_CENTER_COORDS.lng,
      zoom: DIY_CENTER_COORDS.zoom,
      nonce: flyNonceRef.current,
    });
    const { nearestAvailable } = pickNearestRoutingPair(
      locations,
      BANTUL_ORIGIN_COORDS,
      filter,
      jenisParam
    );
    if (nearestAvailable) {
      setSelectedId(nearestAvailable.id);
      setRouteCoords(buildFallbackRoute(BANTUL_ORIGIN_COORDS, nearestAvailable));
    }
    setRouteToast("Menampilkan peta penuh 5 wilayah Daerah Istimewa Yogyakarta.");
  }, [filter, jenisParam, locations]);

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
      const t = setTimeout(() => {
        void computeRouteTo(match, false, undefined, true);
      }, 0);
      return () => clearTimeout(t);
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

    const { nearestOverall, nearestAvailable } = pickNearestRoutingPair(
      enrichedLocations,
      activeOrigin,
      nextFilter,
      normalizedJenis
    );

    appliedJenisRef.current = routingKey;
    const t = setTimeout(() => {
      setFilter(nextFilter);
      if (nearestAvailable) {
        void computeRouteTo(nearestAvailable, false, undefined, true).then(
          () => {
            if (nearestOverall && isLocationFullOrClosed(nearestOverall)) {
              setRouteToast(
                `TPS terdekat (${nearestOverall.name}) sedang penuh — otomatis dialihkan ke ${nearestAvailable.name}.`
              );
            }
          }
        );
      }
    }, 0);
    return () => clearTimeout(t);
  }, [jenisParam, itemParam, enrichedLocations, activeOrigin, computeRouteTo]);

  useEffect(() => {
    if (!routeToast) return;
    const t = setTimeout(() => setRouteToast(null), 5500);
    return () => clearTimeout(t);
  }, [routeToast]);

  const showRerouteAlert =
    isLocationFullOrClosed(selectedLocation) ||
    selectedLocation.status === "hampir_penuh" ||
    nearestFallbackTriggered;

  const rerouteSourceTarget =
    isLocationFullOrClosed(selectedLocation) ||
    selectedLocation.status === "hampir_penuh"
      ? selectedLocation
      : (routingPair.nearestOverall ?? selectedLocation);

  const shortSelectedName = getShortLocationLabel(selectedLocation);
  const shortAltName = recommendedAlternative
    ? getShortLocationLabel(recommendedAlternative)
    : "BSI Kota Jogja";

  const handleCitizenReport = (
    loc: BankSampahLocation,
    condition: "penuh" | "hampir_penuh" | "tersedia"
  ) => {
    reportLocationCondition(loc.id, condition);
    const labelMap = {
      penuh: "Penuh",
      hampir_penuh: "Hampir Penuh",
      tersedia: "Masih Tersedia",
    } as const;
    setRouteToast(
      `Laporan Warga terkirim: ${loc.name} ditandai "${labelMap[condition]}" & disinkronkan.`
    );
  };

  return (
    <div className="mx-auto w-full max-w-[1380px] px-3 sm:px-6">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold tracking-[-0.03em] text-[#0F172A] sm:text-3xl lg:text-[32px]">
            {isPengelola
              ? "Radar Kapasitas Titik Setor & Pengalihan Rute Se-DIY"
              : "Peta Bank Sampah, TPST & TPS3R Se-DIY"}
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
            <span className="rounded-full border border-emerald-300/70 bg-white/75 px-2.5 py-0.5 text-[10.5px] font-bold text-[#0F5132]">
              5 Wilayah DIY • {availableLocationsCount} Titik Tersedia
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

          {(regionMode === "national" || regionFilter !== "all") && (
            <button
              type="button"
              onClick={handleResetToDIY}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/90 bg-white/85 px-3.5 py-2 text-xs font-semibold text-[#05241B] shadow-sm transition-colors hover:bg-white"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Semua DIY</span>
            </button>
          )}

          {tpaPiyunganLocation && (
            <button
              type="button"
              onClick={() => {
                void computeRouteTo(tpaPiyunganLocation, false, undefined, true);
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
        </div>
      </div>

      {/* Top DIY Regency + Status Filter Bar */}
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/80 bg-white/65 p-2.5 shadow-sm backdrop-blur-xl">
        <div
          role="group"
          aria-label="Filter wilayah DIY"
          className="flex flex-wrap items-center gap-1.5"
        >
          <button
            type="button"
            onClick={() => handleRegionSelect("all")}
            className={cn(
              "cursor-pointer rounded-full px-3 py-1.5 text-xs font-bold transition-all",
              regionFilter === "all"
                ? "bg-[#05241B] text-white shadow-sm"
                : "border border-white/80 bg-white/75 text-[#0F172A] hover:bg-white"
            )}
          >
            Semua DIY
          </button>
          {DIY_REGIONS.map((reg) => {
            const active = regionFilter === reg;
            return (
              <button
                key={reg}
                type="button"
                onClick={() => handleRegionSelect(reg)}
                className={cn(
                  "cursor-pointer rounded-full px-3 py-1.5 text-xs font-semibold transition-all",
                  active
                    ? "bg-[#108A65] text-white shadow-sm"
                    : "border border-white/80 bg-white/75 text-[#1E3A34] hover:bg-white"
                )}
              >
                {reg}
              </button>
            );
          })}
        </div>

        <div
          role="group"
          aria-label="Filter status ketersediaan"
          className="flex items-center gap-1.5"
        >
          <button
            type="button"
            onClick={() => setStatusFilter("all")}
            className={cn(
              "cursor-pointer rounded-full px-3 py-1.5 text-xs font-semibold transition-all",
              statusFilter === "all"
                ? "bg-white text-[#05241B] shadow-sm ring-1 ring-emerald-400/50"
                : "bg-white/45 text-zinc-700 hover:bg-white/80"
            )}
          >
            Semua Status
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter("tersedia")}
            className={cn(
              "inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-all",
              statusFilter === "tersedia"
                ? "bg-emerald-600 text-white shadow-sm"
                : "bg-white/45 text-zinc-700 hover:bg-white/80"
            )}
          >
            <span
              className={cn(
                "h-2 w-2 rounded-full",
                statusFilter === "tersedia" ? "bg-white" : "bg-emerald-500"
              )}
            />
            <span>Hanya yang Tersedia</span>
          </button>
        </div>
      </div>

      {/* Main Framed Map Workspace */}
      <div className="relative overflow-hidden rounded-3xl border border-white/70 bg-[#E8F3EE] shadow-2xl shadow-emerald-950/12 md:h-[calc(100svh-14.2rem)] md:min-h-[600px]">
        {/* Map Canvas */}
        <div className="h-[46svh] min-h-[300px] w-full md:h-full">
          <BantulLeafletMap
            locations={visibleMapLocations}
            selectedId={selectedId}
            recommendedId={rivaRecommendedLocation?.id ?? null}
            userLocation={activeOrigin}
            flyToTarget={flyToTarget}
            routeCoords={routeCoords}
            fitRouteNonce={fitRouteNonce}
            isNationalMode={regionMode === "national"}
            onSelectLocation={(loc) => void computeRouteTo(loc, false, undefined, true)}
          />
        </div>

        {/* Floating Route Status Toast */}
        {routeToast && (
          <div
            role="status"
            className="pointer-events-none absolute top-3 right-3 left-3 z-30 mx-auto flex max-w-lg items-center gap-2 rounded-full border border-white/85 bg-white/92 px-3.5 py-2 text-[11.5px] font-semibold text-[#0F5132] shadow-lg backdrop-blur-xl sm:top-4 sm:right-auto sm:left-1/2 sm:-translate-x-1/2 sm:px-4 sm:text-xs"
          >
            <CheckCircle2
              className="h-4 w-4 shrink-0 text-[#10B981]"
              aria-hidden="true"
            />
            <span className="truncate">{routeToast}</span>
          </div>
        )}

        {/* Map Legend Chip */}
        <div className="pointer-events-none hidden md:flex md:absolute md:top-4 md:right-14 md:z-20 md:items-center md:gap-3 md:rounded-full md:border md:border-white/85 md:bg-white/88 md:px-3.5 md:py-1.5 md:text-[11px] md:font-semibold md:text-zinc-700 md:shadow-md md:backdrop-blur-md">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#10B981]" />
            Tersedia (&lt;75%)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#F59E0B]" />
            Hampir Penuh (75–94%)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#DC2626]" />
            Penuh (≥95% / Tutup)
          </span>
        </div>

        {/* Desktop Floating Glassmorphism Left Sidebar */}
        <aside
          aria-label="Daftar lokasi setor se-DIY"
          className="hidden md:flex md:absolute md:top-4 md:bottom-4 md:left-4 md:z-20 md:w-[356px] md:flex-col md:rounded-3xl md:border md:border-white/80 md:bg-white/62 md:p-4 md:shadow-xl md:shadow-emerald-950/10 md:backdrop-blur-xl lg:w-[388px]"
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
              target={rerouteSourceTarget}
              alternative={recommendedAlternative}
              isNearestFallback={nearestFallbackTriggered}
              onReroute={() =>
                void computeRouteTo(recommendedAlternative, false, undefined, true)
              }
            />
          )}

          <div className="mt-3.5 flex-1 space-y-3 overflow-y-auto pr-1 [scrollbar-width:thin]">
            {activeDropoffs.length === 0 ? (
              <div className="rounded-2xl border border-white/80 bg-white/80 p-5 text-center text-xs text-zinc-600">
                Tidak ada titik lokasi yang cocok dengan filter wilayah &amp;
                status saat ini.
              </div>
            ) : (
              activeDropoffs.map((loc) => (
                <LocationCard
                  key={loc.id}
                  location={loc}
                  isSelected={loc.id === selectedId}
                  isRecommended={loc.id === rivaRecommendedLocation?.id}
                  isLiveGps={activeOrigin.isLiveGps}
                  isPengelola={isPengelola}
                  nowMs={nowMs}
                  onSelect={() =>
                    void computeRouteTo(loc, false, undefined, true)
                  }
                  onDepositRoute={() =>
                    void computeRouteTo(loc, true, undefined, true)
                  }
                  onUpdateLoad={(nextKg, manualClosed) =>
                    updateLocationLoad(loc.id, nextKg, manualClosed)
                  }
                  onCitizenReport={(cond) => handleCitizenReport(loc, cond)}
                />
              ))
            )}
          </div>
        </aside>

        {/* Desktop Floating Bottom-Right Tanya Riva Glass Card */}
        <div className="pointer-events-none hidden md:flex md:absolute md:right-5 md:bottom-5 md:z-20">
          <div className="pointer-events-auto flex w-[316px] items-center gap-3.5 rounded-2xl border border-white/85 bg-white/80 p-3.5 shadow-xl shadow-emerald-950/12 backdrop-blur-xl">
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
                  AI Assistant • Riva DIY
                </p>
                <MoreHorizontal
                  className="h-4 w-4 text-zinc-400"
                  aria-hidden="true"
                />
              </div>

              <p className="mt-0.5 text-[11.5px] leading-snug font-medium text-zinc-700">
                {showRerouteAlert
                  ? `Tanya Riva: "TPS penuh! Dialihkan ke ${shortAltName}."`
                  : `Tanya Riva: "Rute tercepat ke ${shortSelectedName} siap!"`}
              </p>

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
          className="border-t border-white/80 bg-white/80 p-4 backdrop-blur-xl md:hidden"
        >
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <MascotCapsule
                size="xs"
                status={showRerouteAlert ? "warn" : "scan"}
              />
              <p className="text-xs font-semibold text-[#0F172A]">
                {availableLocationsCount} titik Tersedia se-DIY • Hindari TPA
                Piyungan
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

          <div className="mb-3 flex flex-wrap items-center gap-3 rounded-2xl border border-white/85 bg-white/75 px-3 py-2 text-[10.5px] font-semibold text-zinc-700 md:hidden">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#10B981]" />
              Tersedia (&lt;75%)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#F59E0B]" />
              Hampir Penuh (75–94%)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#DC2626]" />
              Penuh (≥95%)
            </span>
          </div>

          <SidebarFilterBar filter={filter} onChangeFilter={setFilter} />

          {showRerouteAlert && recommendedAlternative && (
            <AutoRerouteBanner
              target={rerouteSourceTarget}
              alternative={recommendedAlternative}
              isNearestFallback={nearestFallbackTriggered}
              onReroute={() =>
                void computeRouteTo(recommendedAlternative, false, undefined, true)
              }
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
                  isPengelola={isPengelola}
                  nowMs={nowMs}
                  onSelect={() =>
                    void computeRouteTo(loc, false, undefined, true)
                  }
                  onDepositRoute={() =>
                    void computeRouteTo(loc, true, undefined, true)
                  }
                  onUpdateLoad={(nextKg, manualClosed) =>
                    updateLocationLoad(loc.id, nextKg, manualClosed)
                  }
                  onCitizenReport={(cond) => handleCitizenReport(loc, cond)}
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
          Menampilkan titik mitra terbaik se-DIY untuk menyalurkan{" "}
          <span className="font-bold">{displayName}</span>.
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
    { value: "tps3r", label: "TPST & TPS3R" },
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
                ? "border-emerald-400/75 bg-white/95 text-[#0F5132] shadow-sm"
                : "border-white/70 bg-white/55 text-zinc-700 hover:bg-white/80 hover:text-zinc-900"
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
  isNearestFallback,
  onReroute,
}: {
  target: BankSampahLocation;
  alternative: BankSampahLocation;
  isNearestFallback: boolean;
  onReroute: () => void;
}) {
  const shortAltName = getShortLocationLabel(alternative);
  const isFull = isLocationFullOrClosed(target);

  return (
    <div
      className={cn(
        "mt-3 rounded-2xl border p-3 text-xs shadow-sm backdrop-blur-md",
        isFull
          ? "border-rose-300/90 bg-rose-50/95"
          : "border-amber-300/90 bg-amber-50/95"
      )}
    >
      <div className="flex items-start gap-2">
        <AlertTriangle
          className={cn(
            "mt-0.5 h-4 w-4 shrink-0",
            isFull ? "text-[#DC2626]" : "text-[#D97706]"
          )}
          aria-hidden="true"
        />
        <div className="min-w-0 space-y-1.5">
          <p
            className={cn(
              "font-bold",
              isFull ? "text-[#7F1D1D]" : "text-[#92400E]"
            )}
          >
            {target.type === "tpa_tertutup"
              ? `${target.name} Ditutup / Dialihkan`
              : isFull || isNearestFallback
                ? `TPS terdekat (${target.name}) sedang penuh!`
                : `${target.name} hampir penuh (${target.capacityPercent}%)`}
          </p>
          <p className="text-[11px] leading-snug text-zinc-800">
            Smart Fallback Routing merekomendasikan{" "}
            <strong className="text-[#0F5132]">{alternative.name}</strong> (
            {alternative.capacityPercent}% •{" "}
            {getStatusDisplayLabel(alternative.status)}).
          </p>
          <button
            type="button"
            onClick={onReroute}
            className={cn(
              "inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-bold text-white shadow-xs transition-colors",
              isFull
                ? "bg-[#DC2626] hover:bg-[#B91C1C]"
                : "bg-[#D97706] hover:bg-[#B45309]"
            )}
          >
            <Sparkles className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span>
              Alihkan ke {shortAltName} ({formatDistanceId(alternative.distanceKm)})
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
  isPengelola,
  nowMs,
  onSelect,
  onDepositRoute,
  onUpdateLoad,
  onCitizenReport,
}: {
  location: BankSampahLocation;
  isSelected: boolean;
  isRecommended: boolean;
  isLiveGps: boolean;
  isPengelola: boolean;
  nowMs: number | null;
  onSelect: () => void;
  onDepositRoute: () => void;
  onUpdateLoad: (currentLoadKg: number, manualClosed?: boolean) => void;
  onCitizenReport: (condition: "penuh" | "hampir_penuh" | "tersedia") => void;
}) {
  const cap = getCapacityText(location);
  const barStyle = getCapacityBarStyle(location);
  const isBankSampah = location.type === "bank_sampah";
  const maxCap = location.maxCapacityKg ?? 1500;
  const currentLoad =
    location.currentLoadKg ?? Math.round((location.capacityPercent / 100) * maxCap);
  const validationLabel = getValidationSourceLabel(
    location.validationSource,
    location.citizenReportCount ?? 0
  );
  const relativeTime = formatValidationRelativeTime(
    location.lastUpdatedIso,
    nowMs
  );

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
        "cursor-pointer rounded-2xl border p-4 backdrop-blur-md transition-all duration-200",
        isSelected
          ? "border-emerald-500/75 bg-white/95 shadow-md shadow-emerald-950/8 ring-1 ring-emerald-400/25"
          : isRecommended
            ? "border-emerald-300/80 bg-white/85 shadow-sm hover:border-emerald-400 hover:bg-white/92"
            : "border-white/80 bg-white/75 shadow-sm hover:border-white hover:bg-white/88"
      )}
    >
      <div className="mb-2 flex flex-wrap items-center justify-between gap-1.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {location.region && (
            <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] font-bold text-[#05241B]">
              {location.region}
            </span>
          )}
          {location.facilityTypeLabel && (
            <span className="rounded-full border border-zinc-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-zinc-600">
              {location.facilityTypeLabel}
            </span>
          )}
        </div>

        {isRecommended && (
          <span className="inline-flex items-center gap-1 rounded-full bg-[#05241B] px-2.5 py-0.5 text-[10px] font-bold text-[#A7F3D0] shadow-xs">
            <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
            <span>Rekomendasi Terdekat</span>
          </span>
        )}
      </div>

      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <span
            className={cn(
              "inline-flex items-center gap-1 text-[11px] font-semibold",
              isBankSampah ? "text-[#15803D]" : "text-[#0F766E]"
            )}
          >
            {isBankSampah ? (
              <Recycle className="h-3 w-3 shrink-0" aria-hidden="true" />
            ) : (
              <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
            )}
            <span>{location.categoryLabel}</span>
          </span>
          <h3 className="mt-0.5 text-[14.5px] leading-snug font-bold text-[#0F172A]">
            {location.name}
          </h3>
          <p className="mt-0.5 truncate text-[11.5px] text-zinc-600">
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
          <span className="tabular-metrics font-medium text-zinc-600">
            Beban: {currentLoad.toLocaleString("id-ID")} /{" "}
            {maxCap.toLocaleString("id-ID")} kg
          </span>
          <span
            className={cn(
              "tabular-metrics rounded-full border px-2 py-0.5 text-[10.5px] font-bold",
              cap.badgeClass
            )}
          >
            {cap.label}
          </span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-200/75">
          <div
            style={{ width: `${location.capacityPercent}%` }}
            className={cn("h-full rounded-full transition-all duration-300", barStyle)}
          />
        </div>
      </div>

      {/* Validation Metadata Badge (Layer 3) */}
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1.5 text-[10.5px] text-zinc-500">
        <span className="inline-flex items-center gap-1 font-semibold text-zinc-700">
          <ShieldCheck
            className="h-3.5 w-3.5 shrink-0 text-[#108A65]"
            aria-hidden="true"
          />
          <span>{validationLabel}</span>
        </span>
        <span className="inline-flex items-center gap-1">
          <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
          <span>{relativeTime}</span>
        </span>
      </div>

      {isSelected && (
        <div
          className="mt-3 space-y-2.5 border-t border-zinc-200/80 pt-3"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Layer 2: Quick Pengelola Capacity & Status Control */}
          {isPengelola ? (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/75 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-[#05241B]">
                  <SlidersHorizontal className="h-3.5 w-3.5 text-[#108A65]" />
                  <span>Kontrol Live Pengelola</span>
                </span>
                <button
                  type="button"
                  onClick={() => onUpdateLoad(currentLoad, !location.manualClosed)}
                  className={cn(
                    "inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-[10.5px] font-bold transition-colors",
                    location.manualClosed
                      ? "bg-[#DC2626] text-white"
                      : "border border-rose-300 bg-white text-[#DC2626] hover:bg-rose-50"
                  )}
                >
                  <Lock className="h-3 w-3" />
                  <span>
                    {location.manualClosed ? "Buka Kembali" : "Tandai Penuh / Tutup"}
                  </span>
                </button>
              </div>

              <input
                type="range"
                min={0}
                max={maxCap}
                step={Math.max(25, Math.round(maxCap / 40))}
                value={currentLoad}
                aria-label={`Ubah tonase ${location.name}`}
                onChange={(e) =>
                  onUpdateLoad(Number(e.target.value), location.manualClosed)
                }
                className="mt-2.5 w-full cursor-pointer accent-[#108A65]"
              />
              <div className="mt-1 flex items-center justify-between text-[10.5px] font-medium text-zinc-600">
                <span>0 kg</span>
                <span>
                  {currentLoad} / {maxCap} kg ({location.capacityPercent}%)
                </span>
              </div>
            </div>
          ) : (
            /* Layer 3: Citizen Crowdsourced Validation Controls */
            <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/85 p-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#05241B]">
                  <Flag className="h-3 w-3 text-[#108A65]" />
                  <span>Validasi Kondisi Lapangan</span>
                </span>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => onCitizenReport("penuh")}
                  className="cursor-pointer rounded-full border border-rose-200 bg-rose-50 px-2.5 py-1 text-[10.5px] font-bold text-[#DC2626] transition-colors hover:bg-rose-100"
                >
                  Lapor Kondisi / Konfirmasi Penuh
                </button>
                <button
                  type="button"
                  onClick={() => onCitizenReport("hampir_penuh")}
                  className="cursor-pointer rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[10.5px] font-semibold text-[#B45309] transition-colors hover:bg-amber-100"
                >
                  Hampir Penuh
                </button>
                <button
                  type="button"
                  onClick={() => onCitizenReport("tersedia")}
                  className="cursor-pointer rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[10.5px] font-semibold text-[#15803D] transition-colors hover:bg-emerald-100"
                >
                  Masih Kosong
                </button>
              </div>
            </div>
          )}

          <button
            type="button"
            disabled={isLocationFullOrClosed(location)}
            onClick={onDepositRoute}
            className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#146C43] px-4 text-xs font-semibold text-white shadow-md shadow-emerald-950/15 transition-all hover:bg-[#0F5132] active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-zinc-200 disabled:text-zinc-500"
          >
            <span>
              {isLocationFullOrClosed(location)
                ? "Lokasi Sedang Penuh — Pilih Alternatif"
                : "Kunci Kuota Setor Sekarang"}
            </span>
            {!isLocationFullOrClosed(location) && (
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
        </div>
      )}
    </div>
  );
}
