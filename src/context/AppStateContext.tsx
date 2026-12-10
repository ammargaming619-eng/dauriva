"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { BANTUL_LOCATIONS } from "@/lib/data/bantul-locations";
import { INITIAL_KREASI_ARTWORKS } from "@/lib/data/kreasi-artworks";
import {
  fetchActivityLogs,
  fetchGalleryCrafts,
  fetchPartnersQuota,
  getSupabaseClient,
  insertActivityLog,
  insertGalleryCraft,
  updateActivityLogById,
  updateGalleryCraftLikes,
  uploadCraftImageToStorage,
  upsertPartnerQuota,
} from "@/lib/supabase";
import type {
  ActivityLogEntry,
  BankSampahLocation,
  KreasiArtwork,
  LocationStatus,
  SelectiveUpcycleContext,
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
  upcycleContext: SelectiveUpcycleContext | null;
  setUpcycleContext: (ctx: SelectiveUpcycleContext | null) => void;
  supabaseConnected: boolean;
  refreshFromSupabase: () => Promise<void>;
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

function mergeRemoteActivities(
  remote: ActivityLogEntry[],
  local: ActivityLogEntry[]
): ActivityLogEntry[] {
  const remoteIds = new Set(
    remote.map((r) => r.supabaseId).filter((v): v is string => Boolean(v))
  );
  const remoteFingerprints = new Set(
    remote.map((r) => `${r.title}|${r.userOrigin ?? ""}|${r.kgAmount}`)
  );

  const localUnsynced = local.filter((item) => {
    if (item.supabaseId && remoteIds.has(item.supabaseId)) return false;
    const fp = `${item.title}|${item.userOrigin ?? ""}|${item.kgAmount}`;
    if (remoteFingerprints.has(fp)) return false;
    return true;
  });

  return [...remote, ...localUnsynced].slice(0, 50);
}

function mergeRemoteArtworks(
  remote: KreasiArtwork[],
  local: KreasiArtwork[]
): KreasiArtwork[] {
  const remoteIds = new Set(
    remote.map((r) => r.supabaseId).filter((v): v is string => Boolean(v))
  );
  const remoteTitles = new Set(
    remote.map((r) => `${r.title.toLowerCase()}|${r.creator.toLowerCase()}`)
  );

  const localRest = local.filter((item) => {
    if (item.supabaseId && remoteIds.has(item.supabaseId)) return false;
    const key = `${item.title.toLowerCase()}|${item.creator.toLowerCase()}`;
    if (remoteTitles.has(key)) return false;
    return true;
  });

  return [...remote, ...localRest];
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
  const [upcycleContext, setUpcycleContext] =
    useState<SelectiveUpcycleContext | null>(null);
  const [supabaseConnected, setSupabaseConnected] = useState<boolean>(false);
  const [hydrated, setHydrated] = useState<boolean>(false);

  const scanSessionToSupabaseIdRef = useRef<Map<string, string>>(new Map());
  const partnerSyncTimersRef = useRef<
    Map<string, ReturnType<typeof setTimeout>>
  >(new Map());

  const refreshFromSupabase = useCallback(async () => {
    const [remoteLogs, remoteCrafts, remotePartners] = await Promise.all([
      fetchActivityLogs(50),
      fetchGalleryCrafts(),
      fetchPartnersQuota(),
    ]);

    if (remoteLogs !== null || remoteCrafts !== null || remotePartners !== null) {
      setSupabaseConnected(true);
    }

    if (remoteLogs !== null) {
      setActivities((prev) => mergeRemoteActivities(remoteLogs, prev));
    }

    if (remoteCrafts !== null) {
      setArtworks((prev) => mergeRemoteArtworks(remoteCrafts, prev));
    }

    if (remotePartners !== null && remotePartners.length > 0) {
      const byName = new Map(
        remotePartners.map((p) => [p.name.trim().toLowerCase(), p])
      );
      setLocations((prev) =>
        prev.map((loc) => {
          if (loc.type === "tpa_tertutup") return loc;
          const match = byName.get(loc.name.trim().toLowerCase());
          if (!match) return loc;
          const quota = Math.max(
            5,
            Math.min(100, Math.round(Number(match.quota_used_percent)))
          );
          return {
            ...loc,
            supabaseId: match.id,
            capacityPercent: quota,
            status: resolveLocationStatus(loc.status, quota),
          };
        })
      );
    }
  }, []);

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
    void refreshFromSupabase();

    const handleStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY || e.key === GALLERY_STORAGE_KEY) {
        hydrateFromStorage();
      }
    };
    window.addEventListener("storage", handleStorage);

    const sb = getSupabaseClient();
    let channel: ReturnType<NonNullable<typeof sb>["channel"]> | null = null;
    if (sb) {
      try {
        channel = sb
          .channel("dauriva-realtime-sync")
          .on(
            "postgres_changes",
            { event: "*", schema: "public", table: "activity_logs" },
            () => void refreshFromSupabase()
          )
          .on(
            "postgres_changes",
            { event: "*", schema: "public", table: "gallery_crafts" },
            () => void refreshFromSupabase()
          )
          .on(
            "postgres_changes",
            { event: "*", schema: "public", table: "partners_quota" },
            () => void refreshFromSupabase()
          )
          .subscribe();
      } catch {
        channel = null;
      }
    }

    const timersMap = partnerSyncTimersRef.current;

    return () => {
      window.removeEventListener("storage", handleStorage);
      for (const timer of timersMap.values()) {
        clearTimeout(timer);
      }
      if (sb && channel) {
        void sb.removeChannel(channel).catch(() => {});
      }
    };
  }, [refreshFromSupabase]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(
        GALLERY_STORAGE_KEY,
        JSON.stringify(artworks.slice(0, 24))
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
      let updatedLoc: BankSampahLocation | null = null;

      setLocations((prev) =>
        prev.map((loc) => {
          if (loc.id !== id) return loc;
          updatedLoc = {
            ...loc,
            capacityPercent: clamped,
            status: resolveLocationStatus(loc.status, clamped),
          };
          return updatedLoc;
        })
      );

      const existingTimer = partnerSyncTimersRef.current.get(id);
      if (existingTimer) clearTimeout(existingTimer);

      const timer = setTimeout(() => {
        if (updatedLoc) {
          void upsertPartnerQuota(updatedLoc).catch(() => {});
        }
      }, 350);
      partnerSyncTimersRef.current.set(id, timer);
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
      const localId = `act-${Date.now()}`;
      const materialText =
        stream === "organik" ? "Organik Terpilah" : "Anorganik Terpilah";

      setGreenPoints((prev) => prev + points);
      setDivertedKg((prev) => Number((prev + kgAmount).toFixed(1)));
      setCo2SavedKg((prev) => Number((prev + kgAmount * 1.32).toFixed(1)));
      setActivities((prev) => [
        {
          id: localId,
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

      void insertActivityLog({
        user_name: "Kontributor Warga",
        affiliation: locationName,
        activity_type: "Setor Sampah",
        material: materialText,
        weight_kg: kgAmount,
        points,
        status: "Terverifikasi AI",
      }).then((sbId) => {
        if (!sbId) return;
        setSupabaseConnected(true);
        setActivities((prev) =>
          prev.map((item) =>
            item.id === localId ? { ...item, supabaseId: sbId } : item
          )
        );
      });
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
      const userName = isKiosk ? "Pengguna Kios QR" : "Kontributor Warga/Siswa";
      const affiliation = isKiosk
        ? "Kios Smart Bin Bantul"
        : "Pemindai AI • Bantul";
      const activityTypeLabel = isKiosk ? "Smart Bin Kiosk" : "Scan AI";
      const localId = `act-${Date.now()}`;

      const nextEntry: ActivityLogEntry = {
        id: localId,
        title: summaryTitle,
        locationOrModule: isKiosk
          ? "Kios Smart Bin QR"
          : "Pemindai AI (/scan)",
        stream: primaryStream,
        kgAmount: safeKg,
        greenPointsDelta: safePoints,
        timestampLabel: "Baru saja",
        activityType: "scan",
        userName,
        userOrigin: affiliation,
        materialBadge: `${activityTypeLabel} • ${cleanMaterial}`,
        createdAtIso: nowIso,
        statusLabel: "Terverifikasi AI",
        scanSessionId,
      };

      setActivities((prev) => [
        nextEntry,
        ...prev.filter((item) => item.scanSessionId !== scanSessionId),
      ]);

      void insertActivityLog({
        user_name: userName,
        affiliation,
        activity_type: activityTypeLabel,
        material: cleanMaterial,
        weight_kg: safeKg,
        points: safePoints,
        status: "Terverifikasi AI",
      }).then((sbId) => {
        if (!sbId) return;
        setSupabaseConnected(true);
        scanSessionToSupabaseIdRef.current.set(scanSessionId, sbId);
        setActivities((prev) =>
          prev.map((item) =>
            item.scanSessionId === scanSessionId
              ? { ...item, supabaseId: sbId }
              : item
          )
        );
      });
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
      const userName = isKiosk ? "Pengguna Kios QR" : "Kontributor Warga/Siswa";
      const affiliation = isKiosk
        ? "Kios Smart Bin Bantul"
        : "Pemindai AI • Bantul";
      const activityTypeLabel = isKiosk ? "Smart Bin Kiosk" : "Scan AI";
      const localId = `act-${Date.now()}`;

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
          id: existing?.id ?? localId,
          title: summaryTitle,
          locationOrModule: isKiosk
            ? "Kios Smart Bin QR"
            : "Pemindai AI (/scan)",
          stream: primaryStream,
          kgAmount: safeKg,
          greenPointsDelta: safePoints,
          timestampLabel: "Baru saja",
          activityType: "scan",
          userName,
          userOrigin: affiliation,
          materialBadge: `${activityTypeLabel} • ${cleanMaterial}`,
          createdAtIso: nowIso,
          statusLabel: "Terverifikasi AI",
          scanSessionId: scanSessionId ?? existing?.scanSessionId,
        };

        const rest = scanSessionId
          ? prev.filter((item) => item.scanSessionId !== scanSessionId)
          : prev;
        return [entry, ...rest];
      });

      const existingSbId = scanSessionId
        ? scanSessionToSupabaseIdRef.current.get(scanSessionId)
        : undefined;

      if (existingSbId) {
        void updateActivityLogById(existingSbId, {
          weight_kg: safeKg,
          points: safePoints,
          status: "Terverifikasi AI",
        });
      } else {
        void insertActivityLog({
          user_name: userName,
          affiliation,
          activity_type: activityTypeLabel,
          material: cleanMaterial,
          weight_kg: safeKg,
          points: safePoints,
          status: "Terverifikasi AI",
        }).then((sbId) => {
          if (!sbId) return;
          setSupabaseConnected(true);
          if (scanSessionId) {
            scanSessionToSupabaseIdRef.current.set(scanSessionId, sbId);
          }
          setActivities((prev) =>
            prev.map((item) =>
              (scanSessionId && item.scanSessionId === scanSessionId) ||
              item.id === localId
                ? { ...item, supabaseId: sbId }
                : item
            )
          );
        });
      }
    },
    []
  );

  const recordTutorialCompletion = useCallback(
    (projectTitle: string, savedKg: number, bonusPoints: number) => {
      const safePoints = Math.max(0, Math.round(bonusPoints));
      const safeKg = Math.max(0, Number(savedKg.toFixed(2)));
      const nowIso = new Date().toISOString();
      const localId = `act-${Date.now()}`;

      setGreenPoints((prev) => prev + safePoints);
      if (safeKg > 0) {
        setDivertedKg((prev) => Number((prev + safeKg).toFixed(1)));
        setCo2SavedKg((prev) => Number((prev + safeKg * 1.32).toFixed(1)));
      }
      setActivities((prev) => [
        {
          id: localId,
          title: `Selesai Panduan 3D: ${projectTitle}`,
          locationOrModule: "Studio Olah 3D (/studio)",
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

      void insertActivityLog({
        user_name: "Peserta Studio 3D",
        affiliation: "Studio Olah 3D • Bantul",
        activity_type: "Studio 3D",
        material: projectTitle,
        weight_kg: safeKg,
        points: safePoints,
        status: "Terverifikasi AI",
      }).then((sbId) => {
        if (!sbId) return;
        setSupabaseConnected(true);
        setActivities((prev) =>
          prev.map((item) =>
            item.id === localId ? { ...item, supabaseId: sbId } : item
          )
        );
      });
    },
    []
  );

  const appreciateArtwork = useCallback((id: string) => {
    let awarded = false;
    let targetSupabaseId: string | undefined;
    let nextLikesCount = 1;

    setArtworks((prev) =>
      prev.map((art) => {
        if (art.id !== id || art.appreciatedByUser) return art;
        awarded = true;
        targetSupabaseId = art.supabaseId;
        const currentLikes =
          art.likes ?? Math.max(0, Math.round(art.appreciationPoints / 5));
        nextLikesCount = currentLikes + 1;
        return {
          ...art,
          appreciationPoints: art.appreciationPoints + 5,
          likes: nextLikesCount,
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
          locationOrModule: "Pameran Virtual 3D (/pameran)",
          stream: "anorganik",
          kgAmount: 0,
          greenPointsDelta: 5,
          timestampLabel: "Baru saja",
          activityType: "appreciation",
        },
        ...prev,
      ]);

      if (targetSupabaseId) {
        void updateGalleryCraftLikes(targetSupabaseId, nextLikesCount);
      }
    }
  }, []);

  const addArtwork = useCallback(
    (newArt: Omit<KreasiArtwork, "id" | "appreciationPoints">) => {
      const localId = `kreasi-${Date.now()}`;
      const actLocalId = `act-${Date.now()}`;
      const curatorNote =
        newArt.curatorNote ??
        `Lolos Kurasi Riva AI • ${newArt.wasteType} (${newArt.savedKg} kg terselamatkan)`;

      const created: KreasiArtwork = {
        ...newArt,
        id: localId,
        appreciationPoints: 5,
        likes: 1,
        curatorNote,
        isFeatured: true,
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
          id: actLocalId,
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

      void (async () => {
        let finalImageUrl = newArt.imageDataUrl;
        if (finalImageUrl && finalImageUrl.startsWith("data:image/")) {
          const uploadedUrl = await uploadCraftImageToStorage(
            finalImageUrl,
            newArt.title
          );
          if (uploadedUrl) {
            finalImageUrl = uploadedUrl;
            setArtworks((prev) =>
              prev.map((art) =>
                art.id === localId
                  ? { ...art, imageDataUrl: uploadedUrl }
                  : art
              )
            );
          }
        }

        const craftSupabaseId = await insertGalleryCraft({
          title: newArt.title,
          creator: newArt.creator,
          schoolOrClass: newArt.schoolOrClass,
          wasteType: newArt.wasteType,
          imageUrl: finalImageUrl,
          curatorNote,
          likes: 1,
          isFeatured: true,
        });

        if (craftSupabaseId) {
          setSupabaseConnected(true);
          setArtworks((prev) =>
            prev.map((art) =>
              art.id === localId
                ? { ...art, supabaseId: craftSupabaseId }
                : art
            )
          );
        }

        const logId = await insertActivityLog({
          user_name: newArt.creator,
          affiliation: newArt.schoolOrClass,
          activity_type: "Unggah Karya",
          material: newArt.title,
          weight_kg: newArt.savedKg,
          points: 50,
          status: "Terverifikasi AI",
        });

        if (logId) {
          setActivities((prev) =>
            prev.map((item) =>
              item.id === actLocalId ? { ...item, supabaseId: logId } : item
            )
          );
        }
      })();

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
          activityType: "redeem",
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
      upcycleContext,
      setUpcycleContext,
      supabaseConnected,
      refreshFromSupabase,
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
      upcycleContext,
      supabaseConnected,
      refreshFromSupabase,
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
