"use client";

import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { DIY_CENTER_COORDS } from "@/lib/data/bantul-locations";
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
  fitRouteNonce?: number;
  isNationalMode?: boolean;
  onSelectLocation: (loc: BankSampahLocation) => void;
}

const INDONESIA_BOUNDS: L.LatLngBoundsExpression = [
  [-12.5, 93.0],
  [7.5, 142.5],
];

function escapeHtml(raw: string): string {
  return raw
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function getShortPinName(loc: BankSampahLocation): string {
  if (loc.id === "bsi-kota-yogyakarta") return "BSI Kota Jogja";
  if (loc.id === "tps3r-panggungharjo") return "TPS3R Panggungharjo";
  if (loc.id === "tpst-tamanmartani") return "TPST Tamanmartani";
  if (loc.id === "tps3r-sinduadi") return "TPS3R Sinduadi";
  if (loc.id === "tps3r-minomartani") return "TPS3R Minomartani";
  if (loc.id === "tpst-modalan") return "TPST Modalan";
  if (loc.id === "bsi-bantul") return "BSI Bantul";
  if (loc.id === "tpa-banyuroto") return "TPA Banyuroto";
  if (loc.id === "bsu-wates") return "BSU Wates";
  if (loc.id === "tpa-wukirsari") return "TPA Wukirsari";
  if (loc.id === "bsi-wonosari") return "BSI Wonosari";
  return loc.name
    .replace("Bank Sampah Induk ", "BSI ")
    .replace("Bank Sampah Unit ", "BSU ")
    .replace("Bank Sampah ", "BS ")
    .replace("Mitra Kompos & Maggot ", "Mitra Kompos ");
}

function getShortRegionLabel(loc: BankSampahLocation): string {
  if (loc.region === "Kota Yogyakarta") return "Kota Jogja";
  return loc.region ?? loc.district.split(",")[0]?.trim() ?? "DIY";
}

function getCapacityStatusStyle(loc: BankSampahLocation): {
  word: string;
  dotColor: string;
  pinFillTop: string;
  pinFillBottom: string;
  borderColor: string;
  textColor: string;
} {
  if (loc.status === "penuh" || loc.manualClosed || loc.capacityPercent >= 95) {
    return {
      word: "Penuh",
      dotColor: "#DC2626",
      pinFillTop: "#EF4444",
      pinFillBottom: "#B91C1C",
      borderColor: "rgba(239,68,68,0.85)",
      textColor: "#991B1B",
    };
  }
  if (loc.status === "hampir_penuh" || loc.capacityPercent >= 75) {
    return {
      word: "Hampir Penuh",
      dotColor: "#D97706",
      pinFillTop: "#FBBF24",
      pinFillBottom: "#D97706",
      borderColor: "rgba(245,158,11,0.85)",
      textColor: "#92400E",
    };
  }
  return {
    word: "Tersedia",
    dotColor: "#10B981",
    pinFillTop: "#34D399",
    pinFillBottom: "#059669",
    borderColor: "rgba(16,185,129,0.82)",
    textColor: "#0F172A",
  };
}

function buildPinIcon(
  loc: BankSampahLocation,
  isSelected: boolean,
  isCompact: boolean
): { icon: L.DivIcon; height: number } {
  if (loc.type === "tpa_tertutup") {
    const size = isCompact ? 30 : 36;
    const circleSize = isCompact ? 22 : 28;
    const svgSize = isCompact ? 11 : 14;
    const icon = L.divIcon({
      className: "dauriva-pin-wrapper",
      iconSize: [size, size],
      iconAnchor: [size / 2, size / 2],
      html: `
        <div style="position:relative;width:${size}px;height:${size}px;display:flex;align-items:center;justify-content:center;cursor:pointer;">
          <span class="peta-radar-ring"></span>
          <span class="peta-radar-ring peta-radar-ring-delay"></span>
          <div style="position:relative;z-index:2;width:${circleSize}px;height:${circleSize}px;border-radius:9999px;background:linear-gradient(145deg,#DC2626,#991B1B);border:2px solid #FFFFFF;box-shadow:0 6px 14px rgba(220,38,38,0.45);display:flex;align-items:center;justify-content:center;">
            <svg width="${svgSize}" height="${svgSize}" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/>
              <path d="M12 9v4"/>
              <path d="M12 17h.01"/>
            </svg>
          </div>
        </div>
      `,
    });
    return { icon, height: size / 2 };
  }

  const capStyle = getCapacityStatusStyle(loc);
  const pinWidth = isCompact
    ? isSelected
      ? 22
      : 17
    : isSelected
      ? 26
      : 22;
  const pinHeight = isCompact
    ? isSelected
      ? 27
      : 21
    : isSelected
      ? 32
      : 27;

  const icon = L.divIcon({
    className: "dauriva-pin-wrapper",
    iconSize: [pinWidth + 6, pinHeight + 4],
    iconAnchor: [(pinWidth + 6) / 2, pinHeight + 2],
    html: `
      <div style="display:flex;align-items:center;justify-content:center;cursor:pointer;filter:drop-shadow(0 4px 7px rgba(6,78,59,0.28));transition:transform 0.2s;${isSelected ? "transform:scale(1.08);" : ""}">
        <svg width="${pinWidth}" height="${pinHeight}" viewBox="0 0 24 30" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="pinGrad-${escapeHtml(loc.id)}" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="${capStyle.pinFillTop}" />
              <stop offset="100%" stop-color="${capStyle.pinFillBottom}" />
            </linearGradient>
          </defs>
          <path d="M12 1.5C6.2 1.5 1.5 6.2 1.5 12c0 7.6 10.5 16.5 10.5 16.5S22.5 19.6 22.5 12C22.5 6.2 17.8 1.5 12 1.5Z" fill="url(#pinGrad-${escapeHtml(loc.id)})" stroke="#FFFFFF" stroke-width="${isSelected ? "2.4" : "2"}" />
          <circle cx="12" cy="11.5" r="4" fill="#FFFFFF" />
        </svg>
      </div>
    `,
  });

  return { icon, height: pinHeight };
}

function buildTooltipHtml(
  loc: BankSampahLocation,
  isSelected: boolean,
  isRecommended: boolean
): string {
  if (loc.type === "tpa_tertutup") {
    return `
      <div style="background:rgba(255,241,242,0.95);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);border:1.5px solid rgba(254,205,211,0.95);box-shadow:0 8px 20px rgba(153,27,27,0.18);border-radius:9999px;padding:4px 11px;font-size:11px;font-weight:700;color:#450A0A;white-space:nowrap;">
        ${escapeHtml(loc.name)} • <span style="color:#DC2626;">Ditutup</span>
      </div>
    `;
  }

  const shortName = getShortPinName(loc);
  const capStyle = getCapacityStatusStyle(loc);
  const rivaTag = isRecommended
    ? `<span style="background:#05241B;color:#A7F3D0;border-radius:9999px;padding:1px 6px;font-size:9.5px;font-weight:800;letter-spacing:0.02em;flex-shrink:0;">★ Riva</span>`
    : "";

  return `
    <div style="max-width:255px;overflow:hidden;text-overflow:ellipsis;background:${isSelected ? "rgba(236,253,245,0.97)" : "rgba(255,255,255,0.94)"};backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);border:${isSelected || isRecommended ? `1.5px solid ${capStyle.borderColor}` : "1px solid rgba(226,232,240,0.95)"};color:${capStyle.textColor};border-radius:9999px;padding:4px 10px;font-size:11px;font-weight:700;white-space:nowrap;box-shadow:${isSelected ? "0 10px 24px rgba(16,185,129,0.22)" : "0 6px 14px rgba(15,23,42,0.12)"};display:inline-flex;align-items:center;gap:6px;">
      <span style="width:7px;height:7px;flex-shrink:0;border-radius:9999px;background:${capStyle.dotColor};box-shadow:0 0 0 2px rgba(255,255,255,0.85);display:inline-block;"></span>
      ${rivaTag}
      <span style="overflow:hidden;text-overflow:ellipsis;">${escapeHtml(shortName)} • ${loc.capacityPercent}% ${capStyle.word}</span>
    </div>
  `;
}

function buildClusterIcon(
  members: BankSampahLocation[],
  regionLabel: string,
  containsFeatured: boolean
): L.DivIcon {
  const hasAvailable = members.some(
    (m) => m.status === "tersedia" && !m.manualClosed && m.capacityPercent < 75
  );
  const hasNearFull = members.some(
    (m) => m.status === "hampir_penuh" || (m.capacityPercent >= 75 && m.capacityPercent < 95)
  );
  const badgeColor = hasAvailable
    ? "#059669"
    : hasNearFull
      ? "#D97706"
      : "#DC2626";
  const ringBorder = containsFeatured
    ? "2px solid #05241B"
    : "1.5px solid rgba(255,255,255,0.95)";
  const bgStyle = containsFeatured
    ? "rgba(236,253,245,0.96)"
    : "rgba(255,255,255,0.94)";
  const starTag = containsFeatured
    ? `<span style="color:#059669;font-size:10px;font-weight:900;">★</span>`
    : "";

  return L.divIcon({
    className: "dauriva-cluster-wrapper",
    iconSize: [148, 34],
    iconAnchor: [74, 17],
    html: `
      <div style="display:inline-flex;align-items:center;gap:6px;background:${bgStyle};backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);border:${ringBorder};border-radius:9999px;padding:4px 10px 4px 5px;box-shadow:0 8px 20px rgba(6,78,59,0.18);cursor:pointer;white-space:nowrap;">
        <span style="width:22px;height:22px;border-radius:9999px;background:${badgeColor};color:#FFFFFF;font-size:11px;font-weight:800;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;">
          ${members.length}
        </span>
        ${starTag}
        <span style="font-size:11px;font-weight:800;color:#05241B;">
          ${members.length} Titik • ${escapeHtml(regionLabel)}
        </span>
      </div>
    `,
  });
}

function buildUserMarkerIcon(userLocation: MapUserLocation): L.DivIcon {
  if (userLocation.isLiveGps) {
    return L.divIcon({
      className: "dauriva-user-gps",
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
    className: "dauriva-origin",
    iconSize: [30, 30],
    iconAnchor: [15, 15],
    html: `
      <div style="width:30px;height:30px;border-radius:9999px;background:rgba(16,185,129,0.25);display:flex;align-items:center;justify-content:center;box-shadow:0 0 14px rgba(16,185,129,0.35);">
        <div style="width:14px;height:14px;border-radius:9999px;background:#0F5132;border:2.5px solid #FFFFFF;box-shadow:0 2px 6px rgba(6,78,59,0.3);"></div>
      </div>
    `,
  });
}

interface PixelCluster {
  members: BankSampahLocation[];
  regionLabel: string;
}

function clusterLocationsByPixels(
  map: L.Map,
  list: BankSampahLocation[],
  zoom: number
): PixelCluster[] {
  const radiusPx = zoom <= 10 ? 52 : 34;
  const projected = list.map((loc) => ({
    loc,
    pt: map.project([loc.coordinates.lat, loc.coordinates.lng], zoom),
    regionLabel: getShortRegionLabel(loc),
  }));

  const visited = new Set<string>();
  const clusters: PixelCluster[] = [];

  for (let i = 0; i < projected.length; i++) {
    const seed = projected[i]!;
    if (visited.has(seed.loc.id)) continue;
    visited.add(seed.loc.id);

    const members: BankSampahLocation[] = [seed.loc];

    for (let j = i + 1; j < projected.length; j++) {
      const candidate = projected[j]!;
      if (visited.has(candidate.loc.id)) continue;
      if (candidate.regionLabel !== seed.regionLabel) continue;

      const dx = candidate.pt.x - seed.pt.x;
      const dy = candidate.pt.y - seed.pt.y;
      if (Math.hypot(dx, dy) <= radiusPx) {
        visited.add(candidate.loc.id);
        members.push(candidate.loc);
      }
    }

    clusters.push({
      members,
      regionLabel: seed.regionLabel,
    });
  }

  return clusters;
}

export function BantulLeafletMap({
  locations,
  selectedId,
  recommendedId,
  userLocation,
  flyToTarget,
  routeCoords,
  fitRouteNonce = 0,
  isNationalMode = false,
  onSelectLocation,
}: BantulLeafletMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const userLayerRef = useRef<L.LayerGroup | null>(null);
  const routeLayerRef = useRef<L.LayerGroup | null>(null);
  const onSelectRef = useRef(onSelectLocation);
  const lastFittedNonceRef = useRef<number>(0);
  const [currentZoom, setCurrentZoom] = useState<number>(DIY_CENTER_COORDS.zoom);

  useEffect(() => {
    onSelectRef.current = onSelectLocation;
  }, [onSelectLocation]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, {
      center: [DIY_CENTER_COORDS.lat, DIY_CENTER_COORDS.lng],
      zoom: DIY_CENTER_COORDS.zoom,
      minZoom: 4,
      maxZoom: 19,
      maxBounds: INDONESIA_BOUNDS,
      maxBoundsViscosity: 0.65,
      zoomControl: false,
      attributionControl: true,
    });

    L.control.zoom({ position: "topright" }).addTo(map);

    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19,
    }).addTo(map);

    const markersLayer = L.layerGroup().addTo(map);
    const routeLayer = L.layerGroup().addTo(map);
    const userLayer = L.layerGroup().addTo(map);

    const handleZoomEnd = () => {
      setCurrentZoom(map.getZoom());
    };
    map.on("zoomend", handleZoomEnd);

    const rafId = requestAnimationFrame(() => {
      map.invalidateSize();
    });

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(() => {
        map.invalidateSize();
      });
      resizeObserver.observe(el);
    }

    mapRef.current = map;
    markersLayerRef.current = markersLayer;
    routeLayerRef.current = routeLayer;
    userLayerRef.current = userLayer;

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      map.off("zoomend", handleZoomEnd);
      map.remove();
      mapRef.current = null;
      markersLayerRef.current = null;
      routeLayerRef.current = null;
      userLayerRef.current = null;
    };
  }, []);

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

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !flyToTarget) return;
    map.flyTo([flyToTarget.lat, flyToTarget.lng], flyToTarget.zoom ?? 12, {
      duration: 1.0,
    });
  }, [flyToTarget]);

  useEffect(() => {
    const map = mapRef.current;
    const markersLayer = markersLayerRef.current;
    if (!map || !markersLayer) return;

    markersLayer.clearLayers();

    const isCompactPin = currentZoom <= 10;
    const showAllPermanentTooltips = currentZoom >= 13;
    const featuredId = selectedId ?? recommendedId;

    const closedZones = locations.filter((l) => l.type === "tpa_tertutup");
    const activeLocations = locations.filter((l) => l.type !== "tpa_tertutup");

    if (currentZoom <= 9 && activeLocations.length > 0) {
      const avgLat =
        activeLocations.reduce((sum, m) => sum + m.coordinates.lat, 0) /
        activeLocations.length;
      const avgLng =
        activeLocations.reduce((sum, m) => sum + m.coordinates.lng, 0) /
        activeLocations.length;
      const provinceLabel = isNationalMode ? "Sekitar" : "DI Yogyakarta";
      const containsFeatured = activeLocations.some((m) => m.id === featuredId);

      const provinceMarker = L.marker([avgLat, avgLng], {
        icon: buildClusterIcon(activeLocations, provinceLabel, containsFeatured),
        zIndexOffset: 420,
      });

      provinceMarker.bindTooltip(
        `<div style="background:rgba(255,255,255,0.96);backdrop-filter:blur(10px);border:1px solid rgba(16,185,129,0.45);border-radius:14px;padding:7px 11px;font-size:11px;color:#05241B;box-shadow:0 10px 24px rgba(15,23,42,0.14);white-space:nowrap;">
          <div style="font-weight:800;color:#0F5132;">${activeLocations.length} Titik Pengelolaan • ${provinceLabel}</div>
          <div style="margin-top:2px;font-size:10px;color:#64748B;">Klik untuk zoom ke wilayah DIY</div>
        </div>`,
        {
          permanent: false,
          direction: "top",
          offset: [0, -18],
          className: "dauriva-leaflet-tooltip",
          opacity: 1,
        }
      );

      provinceMarker.on("click", () => {
        map.flyTo([avgLat, avgLng], 11, { duration: 0.85 });
      });

      provinceMarker.addTo(markersLayer);
      return;
    }

    for (const loc of closedZones) {
      L.circle([loc.coordinates.lat, loc.coordinates.lng], {
        radius: 1350,
        color: "#DC2626",
        weight: 1.5,
        dashArray: "6 6",
        fillColor: "#EF4444",
        fillOpacity: 0.12,
      }).addTo(markersLayer);

      const { icon, height } = buildPinIcon(
        loc,
        loc.id === selectedId,
        isCompactPin
      );
      const marker = L.marker([loc.coordinates.lat, loc.coordinates.lng], {
        icon,
        zIndexOffset: loc.id === selectedId ? 480 : 340,
      });

      marker.bindTooltip(
        buildTooltipHtml(loc, loc.id === selectedId, false),
        {
          permanent: showAllPermanentTooltips,
          direction: "top",
          offset: [0, -(height + 2)],
          className: "dauriva-leaflet-tooltip",
          opacity: 1,
        }
      );

      marker.on("click", () => {
        onSelectRef.current(loc);
      });

      marker.addTo(markersLayer);
    }

    const renderSingleLocation = (loc: BankSampahLocation) => {
      const isSelected = loc.id === selectedId;
      const isRecommended = loc.id === recommendedId;
      const isFeatured = loc.id === featuredId;
      const isPermanent = showAllPermanentTooltips || isFeatured;

      const { icon, height } = buildPinIcon(loc, isSelected, isCompactPin);
      const marker = L.marker([loc.coordinates.lat, loc.coordinates.lng], {
        icon,
        zIndexOffset: isSelected
          ? 520
          : isRecommended
            ? 440
            : 140,
      });

      marker.bindTooltip(buildTooltipHtml(loc, isSelected, isRecommended), {
        permanent: isPermanent,
        direction: "top",
        offset: [0, -(height + 2)],
        className: "dauriva-leaflet-tooltip",
        opacity: 1,
      });

      marker.on("click", () => {
        onSelectRef.current(loc);
      });

      marker.addTo(markersLayer);
    };

    if (currentZoom < 12) {
      const clusters = clusterLocationsByPixels(
        map,
        activeLocations,
        currentZoom
      );

      for (const cluster of clusters) {
        if (cluster.members.length === 1) {
          renderSingleLocation(cluster.members[0]!);
          continue;
        }

        const avgLat =
          cluster.members.reduce((sum, m) => sum + m.coordinates.lat, 0) /
          cluster.members.length;
        const avgLng =
          cluster.members.reduce((sum, m) => sum + m.coordinates.lng, 0) /
          cluster.members.length;
        const containsFeatured = cluster.members.some(
          (m) => m.id === featuredId
        );

        const clusterMarker = L.marker([avgLat, avgLng], {
          icon: buildClusterIcon(
            cluster.members,
            cluster.regionLabel,
            containsFeatured
          ),
          zIndexOffset: containsFeatured ? 460 : 280,
        });

        const hoverList = cluster.members
          .map(
            (m) =>
              `<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;"><span>${escapeHtml(getShortPinName(m))}</span><span style="font-weight:800;">${m.capacityPercent}%</span></div>`
          )
          .join("");

        clusterMarker.bindTooltip(
          `<div style="background:rgba(255,255,255,0.96);backdrop-filter:blur(10px);border:1px solid rgba(16,185,129,0.45);border-radius:14px;padding:7px 11px;font-size:11px;color:#05241B;box-shadow:0 10px 24px rgba(15,23,42,0.14);min-width:170px;">
            <div style="font-weight:800;margin-bottom:4px;color:#0F5132;">${cluster.members.length} Titik di ${escapeHtml(cluster.regionLabel)}</div>
            ${hoverList}
            <div style="margin-top:4px;font-size:10px;color:#64748B;">Klik untuk zoom &amp; pisah titik</div>
          </div>`,
          {
            permanent: false,
            direction: "top",
            offset: [0, -18],
            className: "dauriva-leaflet-tooltip",
            opacity: 1,
          }
        );

        clusterMarker.on("click", () => {
          const bounds = L.latLngBounds(
            cluster.members.map((m) => [m.coordinates.lat, m.coordinates.lng])
          );
          if (bounds.isValid()) {
            const isDesktop =
              typeof window !== "undefined" && window.innerWidth >= 768;
            if (isDesktop) {
              map.fitBounds(bounds, {
                paddingTopLeft: [400, 76],
                paddingBottomRight: [80, 100],
                maxZoom: 13,
                animate: true,
              });
            } else {
              map.fitBounds(bounds, {
                padding: [64, 64],
                maxZoom: 13,
                animate: true,
              });
            }
          } else {
            map.flyTo([avgLat, avgLng], 13, { duration: 0.7 });
          }
        });

        clusterMarker.addTo(markersLayer);
      }
      return;
    }

    for (const loc of activeLocations) {
      renderSingleLocation(loc);
    }
  }, [locations, selectedId, recommendedId, currentZoom, isNationalMode]);

  useEffect(() => {
    const map = mapRef.current;
    const routeLayer = routeLayerRef.current;
    if (!map || !routeLayer) return;

    routeLayer.clearLayers();
    if (routeCoords.length < 2) return;

    L.polyline(routeCoords, {
      color: "#10B981",
      weight: 12,
      opacity: 0.22,
      dashArray: "12 10",
      className: "peta-route-glow",
      lineCap: "round",
      lineJoin: "round",
    }).addTo(routeLayer);

    const routeLine = L.polyline(routeCoords, {
      color: "#10B981",
      weight: 4.5,
      opacity: 0.96,
      dashArray: "10 8",
      lineCap: "round",
      lineJoin: "round",
    }).addTo(routeLayer);

    L.polyline(routeCoords, {
      color: "#6EE7B7",
      weight: 1.5,
      opacity: 0.9,
      dashArray: "10 8",
      lineCap: "round",
      lineJoin: "round",
    }).addTo(routeLayer);

    if (fitRouteNonce > 0 && fitRouteNonce !== lastFittedNonceRef.current) {
      lastFittedNonceRef.current = fitRouteNonce;
      const bounds = routeLine.getBounds();
      if (bounds.isValid()) {
        const isDesktop =
          typeof window !== "undefined" && window.innerWidth >= 768;
        if (isDesktop) {
          map.fitBounds(bounds, {
            paddingTopLeft: [410, 76],
            paddingBottomRight: [90, 140],
            maxZoom: 13,
            animate: true,
          });
        } else {
          map.fitBounds(bounds, {
            padding: [48, 48],
            maxZoom: 13,
            animate: true,
          });
        }
      }
    }
  }, [routeCoords, fitRouteNonce]);

  return (
    <div
      ref={containerRef}
      className="peta-sage-map relative z-0 isolate h-full w-full bg-[#E8F3EE]"
      aria-label="Peta Pengalihan Sampah Se-DIY"
    />
  );
}
