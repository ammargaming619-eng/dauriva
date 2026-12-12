"use client";

import {
  Component,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Edges, Float, RoundedBox } from "@react-three/drei";
import { motion, useInView } from "framer-motion";
import { Heart } from "lucide-react";
import * as THREE from "three";
import { cn } from "@/lib/utils";

class DioramaErrorBoundary extends Component<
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

function IsometricCameraRig() {
  const { camera } = useThree();
  useEffect(() => {
    camera.lookAt(0, 0.72, 0.18);
  }, [camera]);
  return null;
}

function createPatchworkTexture(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.fillStyle = "#F5EFE6";
  ctx.fillRect(0, 0, 256, 256);

  const palette = [
    "#F43F5E",
    "#38BDF8",
    "#10B981",
    "#F59E0B",
    "#FB923C",
    "#6366F1",
    "#E2E8F0",
    "#0EA5E9",
    "#34D399",
  ];

  // Crisp mosaic magazine paper patches
  const cols = 6;
  const rows = 6;
  const cw = 256 / cols;
  const ch = 256 / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const color = palette[(r * 5 + c * 3) % palette.length]!;
      ctx.fillStyle = color;
      ctx.fillRect(c * cw + 2, r * ch + 2, cw - 4, ch - 4);
      ctx.strokeStyle = "rgba(255,255,255,0.65)";
      ctx.lineWidth = 2;
      ctx.strokeRect(c * cw + 2, r * ch + 2, cw - 4, ch - 4);
    }
  }

  // Diagonal printed strips overlay
  ctx.fillStyle = "rgba(255,255,255,0.72)";
  ctx.fillRect(14, 48, 92, 14);
  ctx.fillRect(134, 168, 98, 16);
  ctx.fillStyle = "#0F172A";
  ctx.fillRect(22, 53, 56, 4);
  ctx.fillRect(142, 174, 62, 4);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

interface MuseumPedestalProps {
  position: [number, number, number];
  blockHeight: number;
  vitrineHeight: number;
  plaqueOnRightFace?: boolean;
  children: ReactNode;
}

function MuseumPedestal({
  position,
  blockHeight,
  vitrineHeight,
  plaqueOnRightFace = false,
  children,
}: MuseumPedestalProps) {
  const plinthH = 0.22;
  const plinthY = plinthH / 2;
  const blockY = plinthH + blockHeight / 2;
  const vitrineY = plinthH + vitrineHeight / 2;

  return (
    <group position={position}>
      {/* Sleek Charcoal Plinth Base */}
      <RoundedBox args={[1.64, plinthH, 1.64]} radius={0.03} smoothness={3} position={[0, plinthY, 0]}>
        <meshStandardMaterial color="#374151" roughness={0.55} metalness={0.25} />
      </RoundedBox>

      {/* Luminous Frosted Mint-Emerald Acrylic Pedestal */}
      <RoundedBox args={[1.38, blockHeight, 1.38]} radius={0.025} smoothness={3} position={[0, blockY, 0]}>
        <meshPhysicalMaterial
          color="#D5FAEB"
          emissive="#10B981"
          emissiveIntensity={0.14}
          roughness={0.2}
          metalness={0.05}
          transparent
          opacity={0.92}
        />
        <Edges threshold={15} color="#6EE7B7" />
      </RoundedBox>

      {/* Crisp Blank White Museum Nameplate */}
      {plaqueOnRightFace ? (
        <mesh position={[0.7, plinthH + blockHeight * 0.44, 0]} rotation={[0, Math.PI / 2, 0]}>
          <boxGeometry args={[0.42, 0.17, 0.025]} />
          <meshStandardMaterial color="#FFFFFF" roughness={0.35} />
        </mesh>
      ) : (
        <mesh position={[0, plinthH + blockHeight * 0.44, 0.7]}>
          <boxGeometry args={[0.42, 0.17, 0.025]} />
          <meshStandardMaterial color="#FFFFFF" roughness={0.35} />
        </mesh>
      )}

      {/* Translucent Crystal-Glass Display Vitrine Cube */}
      <mesh position={[0, vitrineY, 0]}>
        <boxGeometry args={[1.46, vitrineHeight, 1.46]} />
        <meshPhysicalMaterial
          color="#CCFBF1"
          transparent
          opacity={0.11}
          roughness={0.08}
          metalness={0.08}
          depthWrite={false}
        />
        <Edges threshold={15} color="#5EEAD4" />
      </mesh>

      {/* Artwork Seated Cleanly On Top Of Acrylic Pedestal */}
      <group position={[0, plinthH + blockHeight, 0]}>{children}</group>
    </group>
  );
}

function HydroponicBottleCraft({ reducedMotion }: { reducedMotion: boolean }) {
  const leafClusters = [-0.26, 0, 0.26];

  return (
    <Float
      speed={reducedMotion ? 0 : 1.7}
      rotationIntensity={reducedMotion ? 0 : 0.04}
      floatIntensity={reducedMotion ? 0 : 0.08}
    >
      <group position={[0, 0.02, 0]} rotation={[0, -0.35, 0]}>
        {/* Two Kraft Wood Stand Cradles */}
        <mesh position={[-0.24, 0.07, 0]}>
          <boxGeometry args={[0.09, 0.14, 0.34]} />
          <meshStandardMaterial color="#C68E53" roughness={0.7} />
        </mesh>
        <mesh position={[0.24, 0.07, 0]}>
          <boxGeometry args={[0.09, 0.14, 0.34]} />
          <meshStandardMaterial color="#C68E53" roughness={0.7} />
        </mesh>

        {/* Horizontal Translucent Glossy Sky-Blue PET Bottle */}
        <group position={[0, 0.24, 0]} rotation={[0, 0, Math.PI / 2]}>
          <mesh>
            <cylinderGeometry args={[0.2, 0.2, 0.78, 24]} />
            <meshPhysicalMaterial
              color="#60A5FA"
              roughness={0.1}
              metalness={0.05}
              clearcoat={1}
              transparent
              opacity={0.78}
            />
          </mesh>
          {/* Tapered Bottle Shoulder */}
          <mesh position={[0, 0.45, 0]}>
            <cylinderGeometry args={[0.075, 0.195, 0.14, 24]} />
            <meshPhysicalMaterial
              color="#60A5FA"
              roughness={0.1}
              transparent
              opacity={0.8}
            />
          </mesh>
          {/* Dark Blue Bottle Screw Cap */}
          <mesh position={[0, 0.55, 0]}>
            <cylinderGeometry args={[0.08, 0.08, 0.09, 20]} />
            <meshStandardMaterial color="#1D4ED8" roughness={0.3} />
          </mesh>
          {/* Ribbed Gloss Rings */}
          {[-0.18, 0, 0.18].map((yPos) => (
            <mesh key={yPos} position={[0, yPos, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.202, 0.01, 10, 28]} />
              <meshPhysicalMaterial color="#BAE6FD" transparent opacity={0.65} />
            </mesh>
          ))}
        </group>

        {/* Dark Potting Soil + 3 Lush Green Plant Sprouts */}
        {leafClusters.map((xOffset, idx) => (
          <group key={idx} position={[xOffset, 0.4, 0]}>
            <mesh position={[0, 0.02, 0]}>
              <sphereGeometry args={[0.09, 12, 10]} />
              <meshStandardMaterial color="#4A3423" roughness={0.95} />
            </mesh>
            {/* Central Stem */}
            <mesh position={[0, 0.16, 0]}>
              <cylinderGeometry args={[0.015, 0.02, 0.26, 8]} />
              <meshStandardMaterial color="#15803D" roughness={0.6} />
            </mesh>
            {/* Leaf Blades */}
            {[0, 2.1, 4.2].map((ang, li) => (
              <mesh
                key={li}
                position={[
                  Math.cos(ang) * 0.08,
                  0.24 + (li % 2) * 0.06,
                  Math.sin(ang) * 0.08,
                ]}
                rotation={[0.45 * Math.sin(ang), ang, -0.55 * Math.cos(ang)]}
                scale={[0.11, 0.03, 0.06]}
              >
                <sphereGeometry args={[1, 10, 8]} />
                <meshStandardMaterial color={li % 2 === 0 ? "#22C55E" : "#4ADE80"} roughness={0.45} />
              </mesh>
            ))}
          </group>
        ))}
      </group>
    </Float>
  );
}

function CardboardOrganizerCraft({ reducedMotion }: { reducedMotion: boolean }) {
  const kraft = "#C99663";
  const kraftDark = "#B07842";
  const edgeColor = "#7C4D25";

  return (
    <Float
      speed={reducedMotion ? 0 : 1.5}
      rotationIntensity={reducedMotion ? 0 : 0.04}
      floatIntensity={reducedMotion ? 0 : 0.08}
    >
      <group position={[0, 0.01, 0]} rotation={[0, -0.1, 0]}>
        {/* Base Plate */}
        <mesh position={[0, 0.03, 0]}>
          <boxGeometry args={[0.82, 0.06, 0.68]} />
          <meshStandardMaterial color={kraftDark} roughness={0.85} />
          <Edges threshold={15} color={edgeColor} />
        </mesh>

        {/* Tall Back Wall */}
        <mesh position={[0, 0.38, -0.31]}>
          <boxGeometry args={[0.82, 0.7, 0.05]} />
          <meshStandardMaterial color={kraft} roughness={0.85} />
          <Edges threshold={15} color={edgeColor} />
        </mesh>

        {/* Left & Right Side Walls */}
        <mesh position={[-0.385, 0.28, -0.02]}>
          <boxGeometry args={[0.05, 0.5, 0.62]} />
          <meshStandardMaterial color={kraft} roughness={0.85} />
          <Edges threshold={15} color={edgeColor} />
        </mesh>
        <mesh position={[0.385, 0.28, -0.02]}>
          <boxGeometry args={[0.05, 0.5, 0.62]} />
          <meshStandardMaterial color={kraft} roughness={0.85} />
          <Edges threshold={15} color={edgeColor} />
        </mesh>

        {/* Internal Compartment Dividers */}
        <mesh position={[0, 0.29, -0.02]}>
          <boxGeometry args={[0.04, 0.48, 0.58]} />
          <meshStandardMaterial color={kraftDark} roughness={0.85} />
          <Edges threshold={15} color={edgeColor} />
        </mesh>
        <mesh position={[0, 0.26, 0.04]}>
          <boxGeometry args={[0.76, 0.36, 0.04]} />
          <meshStandardMaterial color={kraftDark} roughness={0.85} />
          <Edges threshold={15} color={edgeColor} />
        </mesh>

        {/* Front Tray Wall & Cute Drawer Slot Cutouts */}
        <mesh position={[0, 0.14, 0.315]}>
          <boxGeometry args={[0.82, 0.22, 0.05]} />
          <meshStandardMaterial color={kraft} roughness={0.85} />
          <Edges threshold={15} color={edgeColor} />
        </mesh>
        <mesh position={[-0.19, 0.14, 0.345]}>
          <boxGeometry args={[0.14, 0.06, 0.02]} />
          <meshStandardMaterial color="#5C3618" roughness={0.9} />
        </mesh>
        <mesh position={[0.19, 0.14, 0.345]}>
          <boxGeometry args={[0.14, 0.06, 0.02]} />
          <meshStandardMaterial color="#5C3618" roughness={0.9} />
        </mesh>
      </group>
    </Float>
  );
}

function PatchworkCubeCraft({ reducedMotion }: { reducedMotion: boolean }) {
  const texture = useMemo(() => createPatchworkTexture(), []);

  useEffect(() => {
    return () => {
      texture?.dispose();
    };
  }, [texture]);

  return (
    <Float
      speed={reducedMotion ? 0 : 1.9}
      rotationIntensity={reducedMotion ? 0 : 0.06}
      floatIntensity={reducedMotion ? 0 : 0.09}
    >
      <group position={[0, 0.33, 0]} rotation={[0, 0.2, 0]}>
        <RoundedBox args={[0.64, 0.64, 0.64]} radius={0.035} smoothness={3}>
          <meshStandardMaterial
            map={texture ?? undefined}
            color="#FFFFFF"
            roughness={0.55}
          />
          <Edges threshold={15} color="#CBD5E1" />
        </RoundedBox>

        {/* Crossed Kraft Paper Ribbon Straps */}
        <mesh>
          <boxGeometry args={[0.66, 0.66, 0.08]} />
          <meshStandardMaterial color="#D4A373" roughness={0.7} />
        </mesh>
        <mesh>
          <boxGeometry args={[0.08, 0.66, 0.66]} />
          <meshStandardMaterial color="#D4A373" roughness={0.7} />
        </mesh>
      </group>
    </Float>
  );
}

function IsometricGalleryScene({ reducedMotion }: { reducedMotion: boolean }) {
  const groupRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (reducedMotion || !groupRef.current) return;
    const t = clock.getElapsedTime();
    groupRef.current.rotation.y = Math.sin(t * 0.55) * 0.09;
    groupRef.current.position.y = Math.sin(t * 0.9) * 0.04;
  });

  return (
    <>
      <IsometricCameraRig />
      <ambientLight intensity={0.95} />
      <directionalLight position={[8, 14, 10]} intensity={1.45} color="#FFFDF7" />
      <directionalLight position={[-8, 7, -6]} intensity={0.65} color="#E0F2FE" />
      <pointLight position={[0, 2.2, 0.5]} intensity={2.2} distance={8} color="#6EE7B7" />

      <group ref={groupRef} position={[0, 0.05, 0]}>
        {/* Back-Center Tallest Pedestal: Corrugated Cardboard Desk Organizer */}
        <MuseumPedestal position={[0, 0, -0.5]} blockHeight={1.06} vitrineHeight={2.15} plaqueOnRightFace>
          <CardboardOrganizerCraft reducedMotion={reducedMotion} />
        </MuseumPedestal>

        {/* Left-Front Pedestal: Hydroponic PET Bottle Planter */}
        <MuseumPedestal position={[-1.46, 0, 0.94]} blockHeight={0.66} vitrineHeight={1.65}>
          <HydroponicBottleCraft reducedMotion={reducedMotion} />
        </MuseumPedestal>

        {/* Right-Front Pedestal: Upcycled Magazine Patchwork Cube */}
        <MuseumPedestal position={[1.46, 0, 0.94]} blockHeight={0.66} vitrineHeight={1.65}>
          <PatchworkCubeCraft reducedMotion={reducedMotion} />
        </MuseumPedestal>
      </group>

      <ContactShadows
        position={[0, -0.01, 0.25]}
        opacity={0.28}
        scale={9}
        blur={2.2}
        far={4}
        color="#064E3B"
      />
    </>
  );
}

const HEART_BUBBLES = [
  {
    id: "pet",
    title: "Pot Hidroponik PET",
    likes: "128",
    posClass: "top-[24%] left-[19%] sm:left-[21%]",
  },
  {
    id: "organizer",
    title: "Organizer Meja Kardus",
    likes: "94",
    posClass: "top-[5%] left-[52%]",
  },
  {
    id: "patchwork",
    title: "Kotak Karya Perca",
    likes: "112",
    posClass: "top-[28%] right-[16%] sm:right-[18%]",
  },
] as const;

export function GalleryDiorama3D({ reducedMotion }: { reducedMotion: boolean }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(stageRef, { once: false, amount: 0.3 });
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    if (!isInView || reducedMotion) return;
    const loopId = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % HEART_BUBBLES.length);
    }, 2600);
    return () => window.clearInterval(loopId);
  }, [isInView, reducedMotion]);

  const activeCraft = HEART_BUBBLES[activeIdx]!;

  const fallback = (
    <div className="flex h-[320px] w-full items-center justify-center rounded-2xl border border-emerald-200/70 bg-emerald-50/50 text-xs font-medium text-emerald-800">
      Galeri Vitrin Karya 3D DAURIVA
    </div>
  );

  return (
    <div ref={stageRef} className="relative mx-auto flex w-full max-w-[480px] flex-col items-center">
      <div className="relative h-[310px] w-full sm:h-[340px]">
        <DioramaErrorBoundary fallback={fallback}>
          <Canvas
            orthographic
            camera={{ position: [8.5, 6.8, 8.5], zoom: 62, near: 0.1, far: 100 }}
            dpr={[1, 1.5]}
            gl={{
              alpha: true,
              antialias: true,
              toneMapping: THREE.ACESFilmicToneMapping,
            }}
            className="h-full w-full"
          >
            <IsometricGalleryScene reducedMotion={reducedMotion} />
          </Canvas>
        </DioramaErrorBoundary>

        {/* 3 Floating Glossy Pink Heart Speech Bubbles Above Artworks */}
        <div className="pointer-events-none absolute inset-0 z-20">
          {HEART_BUBBLES.map((bubble, idx) => {
            const isHighlighted = activeIdx === idx;
            return (
              <motion.div
                key={bubble.id}
                animate={
                  reducedMotion
                    ? undefined
                    : {
                        y: isHighlighted ? [0, -7, 0] : [0, -3, 0],
                        scale: isHighlighted ? 1.12 : 0.96,
                      }
                }
                transition={{
                  duration: isHighlighted ? 1.6 : 2.6,
                  repeat: Infinity,
                  delay: idx * 0.35,
                  ease: "easeInOut",
                }}
                className={cn("absolute -translate-x-1/2", bubble.posClass)}
              >
                <div
                  className={cn(
                    "relative flex h-8 w-9 items-center justify-center rounded-xl bg-gradient-to-b from-pink-400 to-rose-500 text-white transition-shadow duration-200",
                    isHighlighted
                      ? "shadow-[0_12px_24px_-4px_rgba(244,63,94,0.6)] ring-2 ring-white/80"
                      : "shadow-[0_8px_16px_-4px_rgba(244,63,94,0.38)]"
                  )}
                >
                  <Heart className="h-4 w-4 fill-white" aria-hidden="true" />
                  <span
                    aria-hidden="true"
                    className="absolute -bottom-1.5 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rotate-45 rounded-[2px] bg-rose-500"
                  />
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Automatic Synced Living Spotlight Caption Pill */}
      <div className="-mt-2 inline-flex items-center gap-2 rounded-full border border-emerald-200/80 bg-white/90 px-3.5 py-1 text-[11px] font-semibold text-zinc-800 shadow-xs backdrop-blur-sm">
        <Heart className="h-3 w-3 fill-rose-500 text-rose-500" aria-hidden="true" />
        <span>{activeCraft.title}</span>
        <span className="font-mono text-[10px] font-bold text-rose-600 tabular-metrics">
          {activeCraft.likes}
        </span>
      </div>
    </div>
  );
}
