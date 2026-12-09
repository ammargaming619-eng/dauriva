"use client";

import {
  Component,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { Float, OrbitControls, RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Plus,
  RotateCcw,
  RotateCw,
} from "lucide-react";
import { MascotCapsule } from "@/components/shared/MascotCapsule";
import type { KreasiArtwork } from "@/lib/types";
import { cn } from "@/lib/utils";

interface Gallery3DSceneProps {
  artworks: KreasiArtwork[];
  focusedIndex: number;
  onSelectIndex: (idx: number) => void;
  onAppreciate: (id: string) => void;
  onFallbackToGrid: () => void;
}

interface OrbitControlsHandle {
  target: THREE.Vector3;
  update: () => void;
}

class WebGLErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { hasError: boolean }
> {
  constructor(props: { fallback: ReactNode; children: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function createPhotoCardTexture(artwork: KreasiArtwork): THREE.CanvasTexture {
  const width = 640;
  const height = 816;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  const paintPlaceholder = () => {
    if (!ctx) return;

    const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
    bgGrad.addColorStop(0, "#F8FAFC");
    bgGrad.addColorStop(1, "#E2F4EC");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    const cx = width / 2;
    const cy = height / 2 - 20;

    // Subtle soft pedestal shadow
    ctx.fillStyle = "rgba(6, 78, 59, 0.12)";
    ctx.beginPath();
    ctx.ellipse(cx, cy + 200, 145, 28, 0, 0, Math.PI * 2);
    ctx.fill();

    if (artwork.presetVariant === "hydroponic") {
      // Lower PET reservoir
      ctx.fillStyle = "rgba(147, 197, 253, 0.55)";
      drawRoundedRect(ctx, cx - 108, cy + 16, 216, 170, 32);
      ctx.fill();
      ctx.strokeStyle = "#38BDF8";
      ctx.lineWidth = 6;
      ctx.stroke();

      // Nutrient water fill
      ctx.fillStyle = "rgba(56, 189, 248, 0.55)";
      drawRoundedRect(ctx, cx - 96, cy + 72, 192, 102, 22);
      ctx.fill();

      // White collar + capillary wick
      ctx.fillStyle = "#FFFFFF";
      drawRoundedRect(ctx, cx - 48, cy - 12, 96, 24, 12);
      ctx.fill();
      ctx.fillStyle = "#F1F5F9";
      drawRoundedRect(ctx, cx - 10, cy + 10, 20, 118, 10);
      ctx.fill();

      // Upper funnel + soil
      ctx.fillStyle = "rgba(147, 197, 253, 0.5)";
      ctx.beginPath();
      ctx.moveTo(cx - 115, cy - 120);
      ctx.lineTo(cx + 115, cy - 120);
      ctx.lineTo(cx + 42, cy - 16);
      ctx.lineTo(cx - 42, cy - 16);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#60A5FA";
      ctx.lineWidth = 5;
      ctx.stroke();

      ctx.fillStyle = "#4A3423";
      drawRoundedRect(ctx, cx - 92, cy - 118, 184, 52, 16);
      ctx.fill();

      // Lush green leaves
      ctx.fillStyle = "#16A34A";
      ctx.beginPath();
      ctx.ellipse(cx - 58, cy - 172, 68, 36, -0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(cx + 58, cy - 172, 68, 36, 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#4ADE80";
      ctx.beginPath();
      ctx.ellipse(cx, cy - 196, 46, 56, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (artwork.presetVariant === "organizer") {
      ctx.fillStyle = "#E7C496";
      drawRoundedRect(ctx, cx - 132, cy - 48, 264, 210, 22);
      ctx.fill();
      ctx.strokeStyle = "#92400E";
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.fillStyle = "#B45309";
      drawRoundedRect(ctx, cx - 132, cy + 36, 264, 126, 18);
      ctx.fill();
      ctx.fillStyle = "#10B981";
      drawRoundedRect(ctx, cx - 72, cy - 140, 38, 120, 10);
      ctx.fill();
      ctx.fillStyle = "#F59E0B";
      drawRoundedRect(ctx, cx + 18, cy - 162, 38, 142, 10);
      ctx.fill();
    } else if (artwork.presetVariant === "woven-bag") {
      ctx.strokeStyle = "#0F5132";
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.arc(cx, cy - 102, 68, Math.PI, 0);
      ctx.stroke();
      const colors = ["#10B981", "#F59E0B", "#38BDF8"];
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          ctx.fillStyle = colors[(r + c) % 3]!;
          drawRoundedRect(
            ctx,
            cx - 118 + c * 82,
            cy - 84 + r * 76,
            72,
            66,
            10
          );
          ctx.fill();
        }
      }
    } else if (artwork.presetVariant === "composter") {
      ctx.fillStyle = "#D1FAE5";
      drawRoundedRect(ctx, cx - 115, cy - 82, 230, 220, 28);
      ctx.fill();
      ctx.strokeStyle = "#059669";
      ctx.lineWidth = 7;
      ctx.stroke();
      ctx.fillStyle = "#0F5132";
      drawRoundedRect(ctx, cx - 130, cy - 110, 260, 42, 18);
      ctx.fill();
      ctx.fillStyle = "#22C55E";
      ctx.beginPath();
      ctx.ellipse(cx, cy + 28, 56, 32, -0.35, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = "rgba(253, 224, 71, 0.45)";
      ctx.beginPath();
      ctx.arc(cx, cy + 10, 125, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ECFDF5";
      drawRoundedRect(ctx, cx - 64, cy - 110, 128, 240, 32);
      ctx.fill();
      ctx.strokeStyle = "#059669";
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.fillStyle = "#F59E0B";
      ctx.beginPath();
      ctx.arc(cx, cy + 25, 22, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  paintPlaceholder();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;

  if (artwork.imageDataUrl && ctx) {
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = "#F0FDF4";
      ctx.fillRect(0, 0, width, height);

      // Cover crop centered inside card
      const imgAspect = img.width / Math.max(1, img.height);
      const cardAspect = width / height;
      let sx = 0;
      let sy = 0;
      let sw = img.width;
      let sh = img.height;

      if (imgAspect > cardAspect) {
        sw = img.height * cardAspect;
        sx = (img.width - sw) / 2;
      } else {
        sh = img.width / cardAspect;
        sy = (img.height - sh) / 2;
      }

      ctx.save();
      drawRoundedRect(ctx, 14, 14, width - 28, height - 28, 36);
      ctx.clip();
      ctx.drawImage(img, sx, sy, sw, sh, 14, 14, width - 28, height - 28);
      ctx.restore();

      texture.needsUpdate = true;
    };
    img.src = artwork.imageDataUrl;
  }

  return texture;
}

function CameraResetController({ resetTick }: { resetTick: number }) {
  const { camera, controls } = useThree();
  const prevTickRef = useRef(resetTick);

  useEffect(() => {
    if (prevTickRef.current === resetTick) return;
    prevTickRef.current = resetTick;
    camera.position.set(0, 1.55, 7.1);
    const orbit = controls as unknown as OrbitControlsHandle | null;
    if (orbit?.target) {
      orbit.target.set(0, 0.72, 0);
      orbit.update();
    } else {
      camera.lookAt(0, 0.72, 0);
    }
  }, [camera, controls, resetTick]);

  return null;
}

function PodiumSlot({
  artwork,
  position,
  rotationY,
  scale,
  isCenter,
  onSelect,
}: {
  artwork: KreasiArtwork;
  position: [number, number, number];
  rotationY: number;
  scale: number;
  isCenter: boolean;
  onSelect: () => void;
}) {
  const cardTexture = useMemo(() => createPhotoCardTexture(artwork), [artwork]);

  useEffect(() => {
    return () => {
      cardTexture.dispose();
    };
  }, [cardTexture]);

  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      {/* Cylindrical White-Green Pedestal Base resting at y = -0.82 */}
      <group position={[0, -0.82, 0]}>
        <mesh position={[0, 0.07, 0]}>
          <cylinderGeometry args={[1.18, 1.24, 0.14, 36]} />
          <meshStandardMaterial
            color={isCenter ? "#10B981" : "#0F5132"}
            emissive={isCenter ? "#059669" : "#000000"}
            emissiveIntensity={isCenter ? 0.35 : 0}
            roughness={0.4}
          />
        </mesh>
        <mesh position={[0, 0.175, 0]}>
          <cylinderGeometry args={[1.08, 1.12, 0.07, 36]} />
          <meshStandardMaterial
            color={isCenter ? "#E2E8F0" : "#94A3B8"}
            roughness={0.35}
          />
        </mesh>
        <mesh position={[0, 0.36, 0]}>
          <cylinderGeometry args={[0.96, 1.0, 0.32, 36]} />
          <meshStandardMaterial
            color={isCenter ? "#F8FAFC" : "#CBD5E1"}
            roughness={0.28}
          />
        </mesh>
      </group>

      {/* Floating 3D Glass Photo Card */}
      <Float speed={2} rotationIntensity={0.04} floatIntensity={0.4}>
        <group position={[0, 1.08, 0]}>
          {/* Glowing Neon-Emerald Rim for Center Main Podium */}
          {isCenter && (
            <RoundedBox
              args={[1.98, 2.44, 0.05]}
              radius={0.15}
              smoothness={4}
              position={[0, 0, -0.02]}
            >
              <meshStandardMaterial
                color="#6EE7B7"
                emissive="#10B981"
                emissiveIntensity={1.25}
                toneMapped={false}
                transparent
                opacity={0.88}
              />
            </RoundedBox>
          )}

          {/* Frosted Glass Backing Frame */}
          <RoundedBox
            args={[1.9, 2.36, 0.07]}
            radius={0.14}
            smoothness={4}
            onClick={(e) => {
              e.stopPropagation();
              onSelect();
            }}
          >
            <meshPhysicalMaterial
              color={isCenter ? "#D1FAE5" : "#94A3B8"}
              transparent
              opacity={isCenter ? 0.36 : 0.24}
              roughness={0.15}
            />
          </RoundedBox>

          {/* Artwork Photo Plane */}
          <mesh
            position={[0, 0, 0.042]}
            onClick={(e) => {
              e.stopPropagation();
              onSelect();
            }}
          >
            <planeGeometry args={[1.66, 2.12]} />
            <meshBasicMaterial
              map={cardTexture}
              color={isCenter ? "#FFFFFF" : "#A7B5AE"}
            />
          </mesh>
        </group>
      </Float>
    </group>
  );
}

function CenterScene({
  artworks,
  safeIndex,
  autoSpin,
  resetTick,
  onSelectIndex,
}: {
  artworks: KreasiArtwork[];
  safeIndex: number;
  autoSpin: boolean;
  resetTick: number;
  onSelectIndex: (idx: number) => void;
}) {
  const total = artworks.length;
  const centerArtwork = artworks[safeIndex];
  const leftIdx = total > 1 ? (safeIndex - 1 + total) % total : null;
  const rightIdx = total > 2 ? (safeIndex + 1) % total : null;

  return (
    <>
      <color attach="background" args={["#062219"]} />
      <fog attach="fog" args={["#062219", 8.5, 17]} />

      {/* Minimalist Soft Lighting (ambientLight + central spotLight + rim accent) */}
      <ambientLight intensity={0.85} />
      <spotLight
        position={[0, 6.2, 3.4]}
        angle={0.62}
        penumbra={0.85}
        intensity={2.4}
        color="#ECFDF5"
      />
      <pointLight position={[0, 1.4, -2.5]} intensity={0.9} color="#10B981" />

      {/* Thin Emerald Floor Grid (Zero heavy museum walls/ceilings) */}
      <gridHelper
        args={[20, 20, "#10B981", "#0B3B2C"]}
        position={[0, -0.82, 0]}
      />

      {/* Left Podium Slot */}
      {leftIdx !== null && artworks[leftIdx] && (
        <PodiumSlot
          key={`left-${artworks[leftIdx]!.id}`}
          artwork={artworks[leftIdx]!}
          position={[-3.15, 0, -1.25]}
          rotationY={0.28}
          scale={0.82}
          isCenter={false}
          onSelect={() => onSelectIndex(leftIdx)}
        />
      )}

      {/* Center Spotlight Main Podium Slot */}
      {centerArtwork && (
        <PodiumSlot
          key={`center-${centerArtwork.id}`}
          artwork={centerArtwork}
          position={[0, 0.08, 0.35]}
          rotationY={0}
          scale={1.08}
          isCenter
          onSelect={() => onSelectIndex(safeIndex)}
        />
      )}

      {/* Right Podium Slot */}
      {rightIdx !== null && artworks[rightIdx] && (
        <PodiumSlot
          key={`right-${artworks[rightIdx]!.id}`}
          artwork={artworks[rightIdx]!}
          position={[3.15, 0, -1.25]}
          rotationY={-0.28}
          scale={0.82}
          isCenter={false}
          onSelect={() => onSelectIndex(rightIdx)}
        />
      )}

      <CameraResetController resetTick={resetTick} />

      <OrbitControls
        makeDefault
        enableZoom={false}
        enablePan={false}
        target={[0, 0.72, 0]}
        autoRotate={autoSpin}
        autoRotateSpeed={0.85}
        minPolarAngle={Math.PI / 2.6}
        maxPolarAngle={Math.PI / 2.02}
        minAzimuthAngle={-Math.PI / 3.5}
        maxAzimuthAngle={Math.PI / 3.5}
      />
    </>
  );
}

export function Gallery3DScene({
  artworks,
  focusedIndex,
  onSelectIndex,
  onAppreciate,
  onFallbackToGrid,
}: Gallery3DSceneProps) {
  const [autoSpin, setAutoSpin] = useState<boolean>(false);
  const [resetTick, setResetTick] = useState<number>(0);

  const safeIndex =
    artworks.length > 0
      ? Math.min(Math.max(0, focusedIndex), artworks.length - 1)
      : 0;
  const focusedArtwork = artworks[safeIndex];

  return (
    <div className="relative h-[540px] w-full overflow-hidden rounded-3xl border border-emerald-400/20 bg-[#062219] shadow-2xl shadow-emerald-950/35 sm:h-[600px]">
      {/* Soft Central Emerald Spotlight Radial Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(16,185,129,0.22),transparent_60%)]"
      />

      <WebGLErrorBoundary
        fallback={
          <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
            <MascotCapsule size="md" status="warn" />
            <p className="text-sm font-semibold text-emerald-50">
              Pratinjau Pameran Virtual 3D tidak tersedia di perangkat ini.
            </p>
            <button
              type="button"
              onClick={onFallbackToGrid}
              className="rounded-full bg-[#146C43] px-5 py-2 text-xs font-semibold text-white"
            >
              Buka Galeri Warga 2D
            </button>
          </div>
        }
      >
        <Canvas
          dpr={[1, 1.5]}
          camera={{ position: [0, 1.55, 7.1], fov: 38, near: 0.1, far: 40 }}
        >
          <CenterScene
            artworks={artworks}
            safeIndex={safeIndex}
            autoSpin={autoSpin}
            resetTick={resetTick}
            onSelectIndex={onSelectIndex}
          />
        </Canvas>
      </WebGLErrorBoundary>

      {/* Bottom-Center Frosted Appreciation Card (Title + Creator + + Apresiasi +5 Poin) */}
      {focusedArtwork && (
        <div className="pointer-events-none absolute bottom-[66px] left-1/2 z-20 w-[calc(100%-2rem)] max-w-md -translate-x-1/2">
          <div className="pointer-events-auto flex items-center justify-between gap-3 rounded-full border border-white/25 bg-white/15 px-5 py-2.5 shadow-2xl backdrop-blur-xl">
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-white sm:text-base">
                {focusedArtwork.title}
              </p>
              <p className="truncate text-[11px] text-emerald-100/80">
                • {focusedArtwork.creator} • {focusedArtwork.schoolOrClass}
              </p>
            </div>

            <button
              type="button"
              disabled={focusedArtwork.appreciatedByUser}
              onClick={() => onAppreciate(focusedArtwork.id)}
              className={cn(
                "inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold shadow-sm transition-all active:scale-[0.98]",
                focusedArtwork.appreciatedByUser
                  ? "cursor-default border border-emerald-400/40 bg-emerald-500/25 text-emerald-100"
                  : "bg-[#146C43] text-white hover:bg-[#10B981]"
              )}
            >
              {focusedArtwork.appreciatedByUser ? (
                <>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    Diapresiasi ({focusedArtwork.appreciationPoints})
                  </span>
                </>
              ) : (
                <>
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Apresiasi +5 Poin</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Bottom-Center Carousel Navigation Arrows (← & →) */}
      {artworks.length > 1 && (
        <div className="pointer-events-none absolute bottom-4 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2.5">
          <button
            type="button"
            aria-label="Karya sebelumnya"
            onClick={() =>
              onSelectIndex((safeIndex - 1 + artworks.length) % artworks.length)
            }
            className="pointer-events-auto flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/25 bg-white/15 text-white shadow-lg backdrop-blur-md transition-colors hover:bg-white/25 active:scale-95"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            aria-label="Karya berikutnya"
            onClick={() => onSelectIndex((safeIndex + 1) % artworks.length)}
            className="pointer-events-auto flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/25 bg-white/15 text-white shadow-lg backdrop-blur-md transition-colors hover:bg-white/25 active:scale-95"
          >
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Bottom-Left Compact Camera Controls (Putar 360° & Reset) */}
      <div className="pointer-events-none absolute bottom-4 left-4 z-20 hidden sm:flex">
        <div className="pointer-events-auto inline-flex items-center gap-1 rounded-full border border-white/20 bg-white/12 p-1 shadow-xl backdrop-blur-xl">
          <button
            type="button"
            onClick={() => setAutoSpin((s) => !s)}
            aria-pressed={autoSpin}
            className={cn(
              "inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-medium transition-colors",
              autoSpin
                ? "bg-white/20 text-white"
                : "text-emerald-100/80 hover:bg-white/10 hover:text-white"
            )}
          >
            <RotateCw
              className="h-3.5 w-3.5 text-emerald-300"
              aria-hidden="true"
            />
            <span>Putar 360°</span>
          </button>

          <button
            type="button"
            aria-label="Reset sudut pandang galeri"
            onClick={() => setResetTick((t) => t + 1)}
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-emerald-100/85 transition-colors hover:bg-white/15 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Bottom-Right MascotCapsule (Strictly NO leaf on head) */}
      <div className="pointer-events-none absolute right-3 -bottom-2 z-20 hidden drop-shadow-[0_14px_20px_rgba(2,17,12,0.55)] lg:block">
        <MascotCapsule size="md" status="scan" animate />
      </div>
    </div>
  );
}
