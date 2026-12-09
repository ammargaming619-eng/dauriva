"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { BANTUL_LOCATIONS } from "@/lib/data/bantul-locations";
import { INITIAL_KREASI_ARTWORKS } from "@/lib/data/kreasi-artworks";
import type {
  ActivityLogEntry,
  BankSampahLocation,
  KreasiArtwork,
  LocationStatus,
  WasteStream,
} from "@/lib/types";

const STORAGE_KEY = "pilahcerdas:app-state-v1";
const GALLERY_STORAGE_KEY = "pilahcerdas:kreasi-gallery-v1";

const INITIAL_ACTIVITIES: ActivityLogEntry[] = [
  {
    id: "act-1",
    title: "Audit Scan Botol PET Bersih",
    locationOrModule: "Pemindai AI • Kantin Sekolah",
    stream: "anorganik",
    kgAmount: 1.4,
    greenPointsDelta: 40,
    timestampLabel: "Hari ini, 09.15",
  },
  {
    id: "act-2",
    title: "Setoran Kompos Daun & Sisa Buah",
    locationOrModule: "Mitra Kompos Panggungharjo",
    stream: "organik",
    kgAmount: 2.5,
    greenPointsDelta: 50,
    timestampLabel: "Kemarin, 15.40",
  },
  {
    id: "act-3",
    title: "Isolasi Wadah Makanan Berminyak",
    locationOrModule: "Audit Kontaminasi AI",
    stream: "residu",
    kgAmount: 0.4,
    greenPointsDelta: 10,
    timestampLabel: "2 hari lalu",
  },
  {
    id: "act-4",
    title: "Setoran Kardus Arsip Kelas XI RPL",
    locationOrModule: "Bank Sampah Gemah Ripah Bantul",
    stream: "anorganik",
    kgAmount: 3.2,
    greenPointsDelta: 95,
    timestampLabel: "3 hari lalu",
  },
];

interface PersistedState {
  greenPoints: number;
  divertedKg: number;
  co2SavedKg: number;
  activities: ActivityLogEntry[];
  lastScannedMaterials?: string[];
}

interface AppStateContextValue {
  locations: BankSampahLocation[];
  updateLocationCapacity: (id: string, capacityPercent: number) => void;
  greenPoints: number;
  streakDays: number;
  divertedKg: number;
  co2SavedKg: number;
  activities: ActivityLogEntry[];
  lastScannedMaterials: string[];
  setLastScannedMaterials: (materials: string[]) => void;
  recordDeposit: (
    locationName: string,
    stream: WasteStream,
    kgAmount: number,
    points: number
  ) => void;
  recordScanTelemetry: (params: {
    scanSessionId: string;
    summaryTitle: string;
    materialLabel: string;
    primaryStream: WasteStream;
    divertedKgAmount: number;
    pointsEarned: number;
    isKiosk?: boolean;
  }) => void;
  recordScanClaim: (
    summaryTitle: string,
    primaryStream: WasteStream,
    divertedKgAmount: number,
    pointsEarned: number,
    isKiosk?: boolean,
    materialLabel?: string,
    scanSessionId?: string
  ) => void;
  recordTutorialCompletion: (
    projectTitle: string,
    savedKg: number,
    bonusPoints: number
  ) => void;
  artworks: KreasiArtwork[];
  appreciateArtwork: (id: string) => void;
  addArtwork: (
    artwork: Omit<KreasiArtwork, "id" | "appreciationPoints">
  ) => KreasiArtwork;
  redeemNonCashItem: (title: string, costPoints: number) => boolean;
}

const AppStateContext = createContext<AppStateContextValue | null>(null);

function resolveLocationStatus(
  currentStatus: LocationStatus,
  capacityPercent: number
): LocationStatus {
  if (currentStatus === "ditutup") return "ditutup";
  if (capacityPercent >= 95) return "penuh";
  if (capacityPercent >= 85) return "hampir_penuh";
  return "tersedia";
}

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [locations, setLocations] =
    useState<BankSampahLocation[]>(BANTUL_LOCATIONS);
  const [greenPoints, setGreenPoints] = useState<number>(1540);
  const [streakDays] = useState<number>(7);
  const [divertedKg, setDivertedKg] = useState<number>(18.6);
  const [co2SavedKg, setCo2SavedKg] = useState<number>(24.4);
  const [activities, setActivities] =
    useState<ActivityLogEntry[]>(INITIAL_ACTIVITIES);
  const [artworks, setArtworks] = useState<KreasiArtwork[]>(
    INITIAL_KREASI_ARTWORKS
  );
  const [lastScannedMaterials, setLastScannedMaterials] = useState<string[]>([
    "Botol Plastik PET Bening",
  ]);
  const [hydrated, setHydrated] = useState<boolean>(false);

  // Restore persisted state safely on client mount & sync cross-tab updates
  useEffect(() => {
    const hydrateFromStorage = () => {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<PersistedState>;
          if (typeof parsed.greenPoints === "number") {
            setGreenPoints(parsed.greenPoints);
          }
          if (typeof parsed.divertedKg === "number") {
            setDivertedKg(parsed.divertedKg);
          }
          if (typeof parsed.co2SavedKg === "number") {
            setCo2SavedKg(parsed.co2SavedKg);
          }
          if (Array.isArray(parsed.activities) && parsed.activities.length > 0) {
            setActivities(parsed.activities);
          }
          if (
            Array.isArray(parsed.lastScannedMaterials) &&
            parsed.lastScannedMaterials.length > 0
          ) {
            setLastScannedMaterials(parsed.lastScannedMaterials);
          }
        }

        const rawGallery = window.localStorage.getItem(GALLERY_STORAGE_KEY);
        if (rawGallery) {
          const parsedGallery = JSON.parse(rawGallery) as unknown;
          if (Array.isArray(parsedGallery) && parsedGallery.length > 0) {
            setArtworks(parsedGallery as KreasiArtwork[]);
          }
        }
      } catch {
        // Ignore storage read errors
      }
    };

    hydrateFromStorage();
    setHydrated(true);

    const handleStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY || e.key === GALLERY_STORAGE_KEY) {
        hydrateFromStorage();
      }
    };
    window.addEventListener("storage", handleStorage);
    return () => {
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(
        GALLERY_STORAGE_KEY,
        JSON.stringify(artworks.slice(0, 18))
      );
    } catch {
      // Ignore storage write errors
    }
  }, [hydrated, artworks]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      const payload: PersistedState = {
        greenPoints,
        divertedKg,
        co2SavedKg,
        activities: activities.slice(0, 40),
        lastScannedMaterials,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage write errors
    }
  }, [
    hydrated,
    greenPoints,
    divertedKg,
    co2SavedKg,
    activities,
    lastScannedMaterials,
  ]);

  const updateLocationCapacity = useCallback(
    (id: string, nextCapacity: number) => {
      const clamped = Math.max(5, Math.min(100, Math.round(nextCapacity)));
      setLocations((prev) =>
        prev.map((loc) =>
          loc.id === id
            ? {
                ...loc,
                capacityPercent: clamped,
                status: resolveLocationStatus(loc.status, clamped),
              }
            : loc
        )
      );
    },
    []
  );

  const recordDeposit = useCallback(
    (
      locationName: string,
      stream: WasteStream,
      kgAmount: number,
      points: number
    ) => {
      const nowIso = new Date().toISOString();
      setGreenPoints((prev) => prev + points);
      setDivertedKg((prev) => Number((prev + kgAmount).toFixed(1)));
      setCo2SavedKg((prev) => Number((prev + kgAmount * 1.32).toFixed(1)));
      setActivities((prev) => [
        {
          id: `act-${Date.now()}`,
          title: `Rencana Setor Terpilah (${kgAmount} kg)`,
          locationOrModule: locationName,
          stream,
          kgAmount,
          greenPointsDelta: points,
          timestampLabel: "Baru saja",
          activityType: "deposit",
          userName: "Kontributor Warga",
          userOrigin: locationName,
          materialBadge: `Setor ${stream === "organik" ? "Organik" : "Anorganik"} • ${kgAmount} kg`,
          createdAtIso: nowIso,
          statusLabel: "Terverifikasi AI",
        },
        ...prev,
      ]);
    },
    []
  );

  const recordScanTelemetry = useCallback(
    ({
      scanSessionId,
      summaryTitle,
      materialLabel,
      primaryStream,
      divertedKgAmount,
      pointsEarned,
      isKiosk = false,
    }: {
      scanSessionId: string;
      summaryTitle: string;
      materialLabel: string;
      primaryStream: WasteStream;
      divertedKgAmount: number;
      pointsEarned: number;
      isKiosk?: boolean;
    }) => {
      const safePoints = Math.max(0, Math.round(pointsEarned));
      const safeKg = Math.max(0, Number(divertedKgAmount.toFixed(2)));
      const nowIso = new Date().toISOString();
      const cleanMaterial = materialLabel.trim() || summaryTitle;
      const nextEntry: ActivityLogEntry = {
        id: `act-${Date.now()}`,
        title: summaryTitle,
        locationOrModule: isKiosk
          ? "Kios Smart Bin QR"
          : "Pemindai AI (/scan)",
        stream: primaryStream,
        kgAmount: safeKg,
        greenPointsDelta: safePoints,
        timestampLabel: "Baru saja",
        activityType: "scan",
        userName: isKiosk ? "Pengguna Kios QR" : "Kontributor Warga/Siswa",
        userOrigin: isKiosk ? "Kios Smart Bin Bantul" : "Pemindai AI • Bantul",
        materialBadge: `Scan AI • ${cleanMaterial}`,
        createdAtIso: nowIso,
        statusLabel: "Terverifikasi AI",
        scanSessionId,
      };

      setActivities((prev) => [
        nextEntry,
        ...prev.filter((item) => item.scanSessionId !== scanSessionId),
      ]);
    },
    []
  );

  const recordScanClaim = useCallback(
    (
      summaryTitle: string,
      primaryStream: WasteStream,
      divertedKgAmount: number,
      pointsEarned: number,
      isKiosk = false,
      materialLabel?: string,
      scanSessionId?: string
    ) => {
      const safePoints = Math.max(0, Math.round(pointsEarned));
      const safeKg = Math.max(0, Number(divertedKgAmount.toFixed(2)));
      const nowIso = new Date().toISOString();
      const cleanMaterial = (materialLabel ?? "").trim() || summaryTitle;

      setGreenPoints((prev) => prev + safePoints);
      if (safeKg > 0) {
        setDivertedKg((prev) => Number((prev + safeKg).toFixed(1)));
        setCo2SavedKg((prev) => Number((prev + safeKg * 1.32).toFixed(1)));
      }

      setActivities((prev) => {
        const existing = scanSessionId
          ? prev.find((item) => item.scanSessionId === scanSessionId)
          : undefined;
        const entry: ActivityLogEntry = {
          ...(existing ?? {}),
          id: existing?.id ?? `act-${Date.now()}`,
          title: summaryTitle,
          locationOrModule: isKiosk
            ? "Kios Smart Bin QR"
            : "Pemindai AI (/scan)",
          stream: primaryStream,
          kgAmount: safeKg,
          greenPointsDelta: safePoints,
          timestampLabel: "Baru saja",
          activityType: "scan",
          userName: isKiosk ? "Pengguna Kios QR" : "Kontributor Warga/Siswa",
          userOrigin: isKiosk
            ? "Kios Smart Bin Bantul"
            : "Pemindai AI • Bantul",
          materialBadge: `Scan AI • ${cleanMaterial}`,
          createdAtIso: nowIso,
          statusLabel: "Terverifikasi AI",
          scanSessionId: scanSessionId ?? existing?.scanSessionId,
        };

        const rest = scanSessionId
          ? prev.filter((item) => item.scanSessionId !== scanSessionId)
          : prev;
        return [entry, ...rest];
      });
    },
    []
  );

  const recordTutorialCompletion = useCallback(
    (projectTitle: string, savedKg: number, bonusPoints: number) => {
      const safePoints = Math.max(0, Math.round(bonusPoints));
      const safeKg = Math.max(0, Number(savedKg.toFixed(2)));
      const nowIso = new Date().toISOString();
      setGreenPoints((prev) => prev + safePoints);
      if (safeKg > 0) {
        setDivertedKg((prev) => Number((prev + safeKg).toFixed(1)));
        setCo2SavedKg((prev) => Number((prev + safeKg * 1.32).toFixed(1)));
      }
      setActivities((prev) => [
        {
          id: `act-${Date.now()}`,
          title: `Selesai Panduan 3D: ${projectTitle}`,
          locationOrModule: "Studio Olah 3D (/kreasi)",
          stream: "anorganik",
          kgAmount: safeKg,
          greenPointsDelta: safePoints,
          timestampLabel: "Baru saja",
          activityType: "tutorial",
          userName: "Peserta Studio 3D",
          userOrigin: "Studio Olah 3D • Bantul",
          materialBadge: `Studio 3D • ${projectTitle}`,
          createdAtIso: nowIso,
          statusLabel: "Terverifikasi AI",
        },
        ...prev,
      ]);
    },
    []
  );

  const appreciateArtwork = useCallback((id: string) => {
    let awarded = false;
    setArtworks((prev) =>
      prev.map((art) => {
        if (art.id !== id || art.appreciatedByUser) return art;
        awarded = true;
        return {
          ...art,
          appreciationPoints: art.appreciationPoints + 5,
          appreciatedByUser: true,
        };
      })
    );

    if (awarded) {
      setGreenPoints((prev) => prev + 5);
      setActivities((prev) => [
        {
          id: `act-${Date.now()}`,
          title: "Apresiasi Karya Pameran 3D",
          locationOrModule: "Studio & Galeri /kreasi",
          stream: "anorganik",
          kgAmount: 0,
          greenPointsDelta: 5,
          timestampLabel: "Baru saja",
        },
        ...prev,
      ]);
    }
  }, []);

  const addArtwork = useCallback(
    (newArt: Omit<KreasiArtwork, "id" | "appreciationPoints">) => {
      const created: KreasiArtwork = {
        ...newArt,
        id: `kreasi-${Date.now()}`,
        appreciationPoints: 5,
      };
      setArtworks((prev) => [created, ...prev]);
      setGreenPoints((prev) => prev + 50);
      setDivertedKg((prev) => Number((prev + newArt.savedKg).toFixed(1)));
      setCo2SavedKg((prev) =>
        Number((prev + newArt.savedKg * 1.32).toFixed(1))
      );
      const nowIso = new Date().toISOString();
      setActivities((prev) => [
        {
          id: `act-${Date.now()}`,
          title: `Unggah Karya: ${newArt.title}`,
          locationOrModule: "Pameran Virtual 3D • Riva Curator",
          stream: newArt.wasteType === "Organik" ? "organik" : "anorganik",
          kgAmount: newArt.savedKg,
          greenPointsDelta: 50,
          timestampLabel: "Baru saja",
          activityType: "upload",
          userName: newArt.creator,
          userOrigin: newArt.schoolOrClass,
          materialBadge: `Unggah Karya • ${newArt.title}`,
          createdAtIso: nowIso,
          statusLabel: "Terverifikasi AI",
        },
        ...prev,
      ]);
      return created;
    },
    []
  );

  const redeemNonCashItem = useCallback(
    (title: string, costPoints: number): boolean => {
      if (greenPoints < costPoints) return false;
      setGreenPoints((prev) => prev - costPoints);
      setActivities((prev) => [
        {
          id: `act-${Date.now()}`,
          title: `Penukaran Non-Tunai: ${title}`,
          locationOrModule: "Katalog Kantin & Adiwiyata",
          stream: "organik",
          kgAmount: 0,
          greenPointsDelta: -costPoints,
          timestampLabel: "Baru saja",
        },
        ...prev,
      ]);
      return true;
    },
    [greenPoints]
  );

  const value = useMemo<AppStateContextValue>(
    () => ({
      locations,
      updateLocationCapacity,
      greenPoints,
      streakDays,
      divertedKg,
      co2SavedKg,
      activities,
      lastScannedMaterials,
      setLastScannedMaterials,
      recordDeposit,
      recordScanTelemetry,
      recordScanClaim,
      recordTutorialCompletion,
      artworks,
      appreciateArtwork,
      addArtwork,
      redeemNonCashItem,
    }),
    [
      locations,
      updateLocationCapacity,
      greenPoints,
      streakDays,
      divertedKg,
      co2SavedKg,
      activities,
      lastScannedMaterials,
      recordDeposit,
      recordScanTelemetry,
      recordScanClaim,
      recordTutorialCompletion,
      artworks,
      appreciateArtwork,
      addArtwork,
      redeemNonCashItem,
    ]
  );

  return (
    <AppStateContext.Provider value={value}>
      {children}
    </AppStateContext.Provider>
  );
}

export function useAppState(): AppStateContextValue {
  const context = useContext(AppStateContext);
  if (!context) {
    throw new Error("useAppState must be used within an AppStateProvider");
  }
  return context;
}
