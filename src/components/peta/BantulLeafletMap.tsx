"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { BankSampahLocation } from "@/lib/types";

export interface MapUserLocation {
  lat: number;
  lng: number;
  label: string;
  isLiveGps: boolean;
}

export interface MapFlyToTarget {
  lat: number;
  lng: number;
  zoom?: number;
  nonce: number;
}

interface BantulLeafletMapProps {
  locations: BankSampahLocation[];
  selectedId: string | null;
  recommendedId: string | null;
  userLocation: MapUserLocation;
  flyToTarget: MapFlyToTarget | null;
  routeCoords: [number, number][];
  onSelectLocation: (loc: BankSampahLocation) => void;
}

function escapeHtml(raw: string): string {
  return raw
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function getShortPinName(loc: BankSampahLocation): string {
  if (loc.id === "bs-gemah-ripah") return "BS Gemah Ripah";
  if (loc.id === "bs-mandiri-sewon") return "BS Mandiri Sewon";
  if (loc.id === "tps3r-panggungharjo") return "Mitra Kompos Sewon";
  return loc.name
    .replace("Bank Sampah ", "BS ")
    .replace("Mitra Kompos & Maggot ", "Mitra Kompos ");
}

function getCapacityWord(capacityPercent: number): string {
  if (capacityPercent >= 85) return "Hampir Penuh";
  if (capacityPercent >= 70) return "Tersedia";
  return "Longgar";
}

function buildMarkerIcon(
  loc: BankSampahLocation,
  isSelected: boolean,
  isRecommended: boolean
): L.DivIcon {
  if (loc.type === "tpa_tertutup") {
    return L.divIcon({
      className: "pilahcerdas-pin-wrapper",
      iconSize: [240, 44],
      iconAnchor: [22, 22],
      html: `
        <div style="display:inline-flex;align-items:center;gap:8px;pointer-events:auto;cursor:pointer;">
          <div style="position:relative;width:38px;height:38px;display:flex;align-items:center;justify-content:center;flex-shrink:0;">
            <span class="peta-radar-ring"></span>
            <span class="peta-radar-ring peta-radar-ring-delay"></span>
            <div style="position:relative;z-index:2;width:28px;height:28px;border-radius:9999px;background:linear-gradient(145deg,#DC2626,#991B1B);border:2px solid #FFFFFF;box-shadow:0 6px 16px rgba(220,38,38,0.45);display:flex;align-items:center;justify-content:center;">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/>
                <path d="M12 9v4"/>
                <path d="M12 17h.01"/>
              </svg>
            </div>
          </div>
          <div style="background:rgba(255,241,242,0.94);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);border:1.5px solid rgba(254,205,211,0.95);box-shadow:0 8px 20px rgba(153,27,27,0.18);border-radius:9999px;padding:5px 12px;font-size:11.5px;font-weight:700;color:#450A0A;white-space:nowrap;">
            ${escapeHtml(loc.name)} • <span style="color:#DC2626;">Penuh</span>
          </div>
        </div>
      `,
    });
  }

  const shortName = getShortPinName(loc);
  const statusWord = getCapacityWord(loc.capacityPercent);
  const isCritical = loc.capacityPercent >= 85;
  const dotColor = isCritical
    ? "#DC2626"
    : loc.type === "bank_sampah"
      ? "#10B981"
      : "#059669";
  const pinFillTop = isCritical ? "#EF4444" : "#34D399";
  const pinFillBottom = isCritical ? "#B91C1C" : "#059669";
  const pinWidth = isSelected ? 26 : 22;
  const pinHeight = isSelected ? 32 : 27;
  const rivaTag = isRecommended
    ? `<span style="background:#05241B;color:#A7F3D0;border-radius:9999px;padding:1px 6px;font-size:9.5px;font-weight:800;letter-spacing:0.02em;flex-shrink:0;">★ Riva</span>`
    : "";

  return L.divIcon({
    className: "pilahcerdas-pin-wrapper",
    iconSize: [264, 68],
    iconAnchor: [132, 62],
    html: `
      <div style="display:flex;flex-direction:column;align-items:center;pointer-events:auto;cursor:pointer;">
        <div style="max-width:260px;overflow:hidden;text-overflow:ellipsis;background:${isSelected ? "rgba(236,253,245,0.96)" : "rgba(255,255,255,0.88)"};backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);border:${isSelected || isRecommended ? "1.5px solid rgba(16,185,129,0.82)" : "1px solid rgba(255,255,255,0.92)"};color:#0F172A;border-radius:9999px;padding:5px 11px;font-size:11px;font-weight:700;white-space:nowrap;box-shadow:${isSelected ? "0 10px 24px rgba(16,185,129,0.22)" : "0 6px 16px rgba(15,23,42,0.10)"};display:inline-flex;align-items:center;gap:6px;transition:all 0.2s;">
          <span style="width:7px;height:7px;flex-shrink:0;border-radius:9999px;background:${dotColor};box-shadow:0 0 0 2px rgba(255,255,255,0.8);display:inline-block;"></span>
          ${rivaTag}
          <span style="overflow:hidden;text-overflow:ellipsis;">${escapeHtml(shortName)} • ${loc.capacityPercent}% ${statusWord}</span>
        </div>
        <div style="margin-top:3px;filter:drop-shadow(0 5px 8px rgba(6,78,59,0.28));transition:transform 0.2s;${isSelected ? "transform:scale(1.06);" : ""}">
          <svg width="${pinWidth}" height="${pinHeight}" viewBox="0 0 24 30" fill="none" aria-hidden="true">
            <defs>
              <linearGradient id="pinGrad-${escapeHtml(loc.id)}" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="${pinFillTop}" />
                <stop offset="100%" stop-color="${pinFillBottom}" />
              </linearGradient>
            </defs>
            <path d="M12 1.5C6.2 1.5 1.5 6.2 1.5 12c0 7.6 10.5 16.5 10.5 16.5S22.5 19.6 22.5 12C22.5 6.2 17.8 1.5 12 1.5Z" fill="url(#pinGrad-${escapeHtml(loc.id)})" stroke="#FFFFFF" stroke-width="2" />
            <circle cx="12" cy="11.5" r="4" fill="#FFFFFF" />
          </svg>
        </div>
      </div>
    `,
  });
}

function buildUserMarkerIcon(userLocation: MapUserLocation): L.DivIcon {
  if (userLocation.isLiveGps) {
    return L.divIcon({
      className: "pilahcerdas-user-gps",
      iconSize: [190, 62],
      iconAnchor: [95, 44],
      html: `
        <div style="display:flex;flex-direction:column;align-items:center;pointer-events:none;">
          <div style="background:rgba(239,246,255,0.96);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);border:1.5px solid rgba(59,130,246,0.85);color:#1E3A8A;border-radius:9999px;padding:4px 10px;font-size:11px;font-weight:800;white-space:nowrap;box-shadow:0 8px 20px rgba(37,99,235,0.22);display:inline-flex;align-items:center;gap:5px;">
            <span style="width:7px;height:7px;border-radius:9999px;background:#2563EB;display:inline-block;"></span>
            <span>Lokasi Kamu Saat Ini</span>
          </div>
          <div style="position:relative;margin-top:4px;width:36px;height:36px;display:flex;align-items:center;justify-content:center;">
            <span class="peta-user-pulse-ring"></span>
            <span class="peta-user-pulse-ring peta-user-pulse-ring-delay"></span>
            <div style="position:relative;z-index:2;width:16px;height:16px;border-radius:9999px;background:#2563EB;border:3px solid #FFFFFF;box-shadow:0 4px 12px rgba(37,99,235,0.48);"></div>
          </div>
        </div>
      `,
    });
  }

  return L.divIcon({
    className: "pilahcerdas-origin",
    iconSize: [30, 30],
    iconAnchor: [15, 15],
    html: `
      <div style="width:30px;height:30px;border-radius:9999px;background:rgba(16,185,129,0.25);display:flex;align-items:center;justify-content:center;box-shadow:0 0 14px rgba(16,185,129,0.35);">
        <div style="width:14px;height:14px;border-radius:9999px;background:#0F5132;border:2.5px solid #FFFFFF;box-shadow:0 2px 6px rgba(6,78,59,0.3);"></div>
      </div>
    `,
  });
}

export function BantulLeafletMap({
  locations,
  selectedId,
  recommendedId,
  userLocation,
  flyToTarget,
  routeCoords,
  onSelectLocation,
}: BantulLeafletMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const userLayerRef = useRef<L.LayerGroup | null>(null);
  const routeLayerRef = useRef<L.LayerGroup | null>(null);
  const onSelectRef = useRef(onSelectLocation);

  useEffect(() => {
    onSelectRef.current = onSelectLocation;
  }, [onSelectLocation]);

  // Initialize Leaflet map once
  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, {
      center: [-7.866, 110.366],
      zoom: 12,
      zoomControl: false,
      attributionControl: true,
    });

    L.control.zoom({ position: "topright" }).addTo(map);

    // 100% free keyless OpenStreetMap tiles styled sage-mint & warm-ivory via .peta-sage-map
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19,
    }).addTo(map);

    const markersLayer = L.layerGroup().addTo(map);
    const routeLayer = L.layerGroup().addTo(map);
    const userLayer = L.layerGroup().addTo(map);

    mapRef.current = map;
    markersLayerRef.current = markersLayer;
    routeLayerRef.current = routeLayer;
    userLayerRef.current = userLayer;

    return () => {
      map.remove();
      mapRef.current = null;
      markersLayerRef.current = null;
      routeLayerRef.current = null;
      userLayerRef.current = null;
    };
  }, []);

  // Sync user GPS pin / default origin pin
  useEffect(() => {
    const userLayer = userLayerRef.current;
    if (!userLayer) return;

    userLayer.clearLayers();
    const marker = L.marker([userLocation.lat, userLocation.lng], {
      icon: buildUserMarkerIcon(userLocation),
      zIndexOffset: userLocation.isLiveGps ? 600 : 200,
    });

    if (!userLocation.isLiveGps) {
      marker.bindTooltip(userLocation.label, { direction: "top" });
    }

    marker.addTo(userLayer);
  }, [userLocation]);

  // Smooth flyTo camera transition when GPS or region focus updates
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !flyToTarget) return;
    map.flyTo([flyToTarget.lat, flyToTarget.lng], flyToTarget.zoom ?? 13, {
      duration: 1.2,
    });
  }, [flyToTarget]);

  // Sync markers and TPA Piyungan red exclusion circle
  useEffect(() => {
    const markersLayer = markersLayerRef.current;
    if (!markersLayer) return;

    markersLayer.clearLayers();

    for (const loc of locations) {
      if (loc.type === "tpa_tertutup") {
        L.circle([loc.coordinates.lat, loc.coordinates.lng], {
          radius: 1350,
          color: "#DC2626",
          weight: 1.5,
          dashArray: "6 6",
          fillColor: "#EF4444",
          fillOpacity: 0.12,
        }).addTo(markersLayer);
      }

      const marker = L.marker([loc.coordinates.lat, loc.coordinates.lng], {
        icon: buildMarkerIcon(
          loc,
          loc.id === selectedId,
          loc.id === recommendedId
        ),
        zIndexOffset:
          loc.id === selectedId
            ? 480
            : loc.id === recommendedId
              ? 420
              : loc.type === "tpa_tertutup"
                ? 350
                : 120,
      });

      marker.on("click", () => {
        onSelectRef.current(loc);
      });

      marker.addTo(markersLayer);
    }
  }, [locations, selectedId, recommendedId]);

  // Sync glowing emerald dashed route polyline
  useEffect(() => {
    const map = mapRef.current;
    const routeLayer = routeLayerRef.current;
    if (!map || !routeLayer) return;

    routeLayer.clearLayers();
    if (routeCoords.length < 2) return;

    // Layer 1: Soft emerald dashed outer glow
    L.polyline(routeCoords, {
      color: "#10B981",
      weight: 12,
      opacity: 0.22,
      dashArray: "12 10",
      className: "peta-route-glow",
      lineCap: "round",
      lineJoin: "round",
    }).addTo(routeLayer);

    // Layer 2: Crisp green emerald dashed route polyline
    const routeLine = L.polyline(routeCoords, {
      color: "#10B981",
      weight: 4.5,
      opacity: 0.96,
      dashArray: "10 8",
      lineCap: "round",
      lineJoin: "round",
    }).addTo(routeLayer);

    // Layer 3: Bright mint dashed spine
    L.polyline(routeCoords, {
      color: "#6EE7B7",
      weight: 1.5,
      opacity: 0.9,
      dashArray: "10 8",
      lineCap: "round",
      lineJoin: "round",
    }).addTo(routeLayer);

    const bounds = routeLine.getBounds();
    if (bounds.isValid()) {
      const isDesktop =
        typeof window !== "undefined" && window.innerWidth >= 768;
      if (isDesktop) {
        map.fitBounds(bounds, {
          paddingTopLeft: [410, 76],
          paddingBottomRight: [90, 140],
          maxZoom: 14,
          animate: true,
        });
      } else {
        map.fitBounds(bounds, {
          padding: [48, 48],
          maxZoom: 14,
          animate: true,
        });
      }
    }
  }, [routeCoords]);

  return (
    <div
      ref={containerRef}
      className="peta-sage-map relative z-0 isolate h-full w-full bg-[#E8F3EE]"
      aria-label="Peta Pengalihan Sampah Kabupaten Bantul dan DIY"
    />
  );
}
