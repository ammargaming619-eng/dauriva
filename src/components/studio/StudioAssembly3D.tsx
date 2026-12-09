"use client";

import { Component, useRef, useState, type ReactNode } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, Grid, Html, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { Pause, Play, Scissors } from "lucide-react";
import { MascotCapsule } from "@/components/shared/MascotCapsule";
import type { UpcycleModelPreset } from "@/lib/types";
import { cn } from "@/lib/utils";

interface StudioAssembly3DProps {
  modelPreset: UpcycleModelPreset;
  craftTitle: string;
  activeStep: number;
  onChangeStep: (step: number) => void;
  cutLineLabel?: string;
}

class StudioWebGLBoundary extends Component<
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

const STEP_STAGE_LABELS = [
  "Langkah 1 • Pemotongan & Garis Potong AR",
  "Langkah 2 • Perakitan Inti & Sumbu",
  "Langkah 3 • Penyatuan Struktur",
  "Langkah 4 • Karya Terakit Siap Pakai",
] as const;

const OUTER_LEAVES = [0, 1, 2, 3, 4, 5].map((i) => ({
  angle: (i / 6) * Math.PI * 2 + 0.15,
}));

function ExplodedStudioModel({
  preset,
  activeStep,
  autoSpin,
  cutLineLabel,
}: {
  preset: UpcycleModelPreset;
  activeStep: number;
  autoSpin: boolean;
  cutLineLabel?: string;
}) {
  const rootRef = useRef<THREE.Group>(null);
  const bottomRef = useRef<THREE.Group>(null);
  const midRef = useRef<THREE.Group>(null);
  const topRef = useRef<THREE.Group>(null);
  const cutRingRef = useRef<THREE.Group>(null);

  // activeStep 1 => separation 1.0 (full exploded); activeStep 4 => separation 0.0 (assembled)
  const separation = Math.max(0, Math.min(1, (4 - activeStep) / 3));
  const showCutLine = activeStep <= 2;

  useFrame((_, delta) => {
    const speed = Math.min(1, delta * 7);

    if (autoSpin && rootRef.current) {
      rootRef.current.rotation.y += delta * 0.4;
    }

    const bottomTargetY = -0.18 - separation * 0.28;
    const midTargetY = 0.02 + separation * 0.14;
    const topTargetY = 0.2 + separation * 0.52;

    if (bottomRef.current) {
      bottomRef.current.position.y = THREE.MathUtils.lerp(
        bottomRef.current.position.y,
        bottomTargetY,
        speed
      );
    }
    if (midRef.current) {
      midRef.current.position.y = THREE.MathUtils.lerp(
        midRef.current.position.y,
        midTargetY,
        speed
      );
    }
    if (topRef.current) {
      topRef.current.position.y = THREE.MathUtils.lerp(
        topRef.current.position.y,
        topTargetY,
        speed
      );
    }
    if (cutRingRef.current) {
      const cutY = activeStep === 1 ? 0.26 : 0.08;
      cutRingRef.current.position.y = THREE.MathUtils.lerp(
        cutRingRef.current.position.y,
        cutY,
        speed
      );
    }
  });

  return (
    <group>
      <group ref={rootRef}>
        {preset === "cardboard_organizer" && (
          <>
            <group ref={bottomRef} position={[0, -0.46, 0]}>
              <mesh position={[0, 0.06, 0]}>
                <boxGeometry args={[1.85, 0.12, 1.3]} />
                <meshStandardMaterial color="#C99A6B" roughness={0.82} />
              </mesh>
              <mesh position={[0, 0.72, -0.6]}>
                <boxGeometry args={[1.85, 1.32, 0.09]} />
                <meshStandardMaterial color="#B88655" roughness={0.82} />
              </mesh>
              <mesh position={[-0.88, 0.5, 0]}>
                <boxGeometry args={[0.09, 0.88, 1.3]} />
                <meshStandardMaterial color="#C28F5E" roughness={0.82} />
              </mesh>
              <mesh position={[0.88, 0.5, 0]}>
                <boxGeometry args={[0.09, 0.88, 1.3]} />
                <meshStandardMaterial color="#C28F5E" roughness={0.82} />
              </mesh>
            </group>

            <group ref={midRef} position={[0, 0.14, 0]}>
              <mesh position={[0, 0.34, 0.6]}>
                <boxGeometry args={[1.85, 0.54, 0.09]} />
                <meshStandardMaterial color="#D4A373" roughness={0.78} />
              </mesh>
              <mesh position={[-0.25, 0.48, 0]}>
                <boxGeometry args={[0.07, 0.82, 1.15]} />
                <meshStandardMaterial
                  color={activeStep === 2 ? "#34D399" : "#A67647"}
                  roughness={0.75}
                />
              </mesh>
              <mesh position={[0.35, 0.48, 0]}>
                <boxGeometry args={[0.07, 0.82, 1.15]} />
                <meshStandardMaterial
                  color={activeStep === 2 ? "#34D399" : "#A67647"}
                  roughness={0.75}
                />
              </mesh>
            </group>

            <group ref={topRef} position={[0, 0.7, 0]}>
              <mesh position={[0.58, 0.68, 0.14]} rotation={[0.14, 0, -0.09]}>
                <cylinderGeometry args={[0.055, 0.055, 1.1, 18]} />
                <meshStandardMaterial color="#10B981" roughness={0.4} />
              </mesh>
              <mesh position={[0.45, 0.64, -0.14]} rotation={[-0.1, 0, 0.08]}>
                <cylinderGeometry args={[0.048, 0.048, 1.0, 18]} />
                <meshStandardMaterial color="#F59E0B" roughness={0.4} />
              </mesh>
            </group>
          </>
        )}

        {preset === "tin_can_craft" && (
          <>
            <group ref={bottomRef} position={[0, -0.42, 0]}>
              <mesh position={[0, 0.34, 0]}>
                <cylinderGeometry args={[0.64, 0.64, 1.25, 36]} />
                <meshStandardMaterial
                  color="#CBD5E1"
                  metalness={0.72}
                  roughness={0.25}
                />
              </mesh>
              <mesh position={[0, 0.34, 0]}>
                <cylinderGeometry args={[0.655, 0.655, 0.62, 36]} />
                <meshStandardMaterial color="#10B981" roughness={0.45} />
              </mesh>
            </group>

            <group ref={midRef} position={[0, 0.14, 0]}>
              <mesh position={[0, 0.72, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.63, 0.055, 16, 36]} />
                <meshStandardMaterial
                  color={activeStep === 2 ? "#34D399" : "#F59E0B"}
                  roughness={0.4}
                />
              </mesh>
            </group>

            <group ref={topRef} position={[0, 0.7, 0]}>
              <mesh position={[0, 0.84, 0]}>
                <cylinderGeometry args={[0.61, 0.61, 0.07, 36]} />
                <meshStandardMaterial color="#F8FAFC" roughness={0.35} />
              </mesh>
              <mesh position={[0, 0.88, 0]}>
                <boxGeometry args={[0.42, 0.025, 0.07]} />
                <meshStandardMaterial color="#05241B" />
              </mesh>
            </group>
          </>
        )}

        {preset === "ecobrick_module" && (
          <>
            <group ref={bottomRef} position={[0, -0.4, 0]}>
              <mesh position={[0, 0.42, 0]}>
                <cylinderGeometry args={[0.54, 0.54, 1.32, 32]} />
                <meshPhysicalMaterial
                  color="#BAE6FD"
                  transparent
                  opacity={0.42}
                  roughness={0.14}
                  clearcoat={1}
                />
              </mesh>
            </group>

            <group ref={midRef} position={[0, 0.14, 0]}>
              <mesh position={[0, 0.25, 0]}>
                <cylinderGeometry args={[0.42, 0.42, 0.85, 28]} />
                <meshStandardMaterial
                  color={activeStep >= 2 ? "#FDE68A" : "#E2E8F0"}
                  transparent
                  opacity={0.78}
                  roughness={0.6}
                />
              </mesh>
              <mesh position={[0, 0.25, 0]}>
                <cylinderGeometry args={[0.12, 0.12, 0.75, 20]} />
                <meshStandardMaterial
                  color="#FBBF24"
                  emissive="#F59E0B"
                  emissiveIntensity={activeStep >= 3 ? 1.2 : 0.45}
                  toneMapped={false}
                />
              </mesh>
            </group>

            <group ref={topRef} position={[0, 0.72, 0]}>
              <mesh position={[0, 0.68, 0]}>
                <cylinderGeometry args={[0.19, 0.54, 0.34, 32]} />
                <meshPhysicalMaterial
                  color="#BAE6FD"
                  transparent
                  opacity={0.42}
                  roughness={0.14}
                />
              </mesh>
              <mesh position={[0, 0.92, 0]}>
                <cylinderGeometry args={[0.21, 0.21, 0.16, 24]} />
                <meshStandardMaterial color="#10B981" roughness={0.35} />
              </mesh>
            </group>
          </>
        )}

        {preset === "pet_hydroponic" && (
          <>
            {/* Bottom PET Water Reservoir */}
            <group ref={bottomRef} position={[0, -0.46, 0]}>
              <mesh position={[0, 0.14, 0]}>
                <cylinderGeometry args={[0.6, 0.55, 0.86, 36]} />
                <meshPhysicalMaterial
                  color="#93C5FD"
                  transparent
                  opacity={0.42}
                  roughness={0.12}
                  clearcoat={1}
                />
              </mesh>
              <mesh position={[0, 0.04, 0]}>
                <cylinderGeometry args={[0.54, 0.5, 0.5, 32]} />
                <meshPhysicalMaterial
                  color="#38BDF8"
                  transparent
                  opacity={0.58}
                  roughness={0.08}
                />
              </mesh>
              <mesh position={[0, 0.57, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.6, 0.022, 14, 42]} />
                <meshStandardMaterial
                  color="#F59E0B"
                  emissive="#F59E0B"
                  emissiveIntensity={activeStep === 1 ? 0.7 : 0.15}
                />
              </mesh>
            </group>

            {/* Middle Collar & Capillary Wick */}
            <group ref={midRef} position={[0, 0.14, 0]}>
              <mesh position={[0, 0.04, 0]}>
                <cylinderGeometry args={[0.31, 0.31, 0.1, 32]} />
                <meshStandardMaterial color="#F8FAFC" roughness={0.35} />
              </mesh>
              <mesh position={[0, -0.32, 0]}>
                <cylinderGeometry args={[0.045, 0.04, 0.76, 18]} />
                <meshStandardMaterial
                  color={activeStep === 2 ? "#FEF08A" : "#F1F5F9"}
                  roughness={0.85}
                />
              </mesh>
            </group>

            {/* Top Inverted PET Funnel + Media + Plant */}
            <group ref={topRef} position={[0, 0.72, 0]}>
              <mesh position={[0, 0.04, 0]}>
                <cylinderGeometry args={[0.64, 0.22, 0.6, 36]} />
                <meshPhysicalMaterial
                  color="#93C5FD"
                  transparent
                  opacity={0.44}
                  roughness={0.12}
                  clearcoat={1}
                />
              </mesh>
              <mesh position={[0, 0.18, 0]}>
                <cylinderGeometry args={[0.54, 0.28, 0.32, 28]} />
                <meshStandardMaterial color="#4A3423" roughness={0.95} />
              </mesh>
              {OUTER_LEAVES.map((leaf, idx) => (
                <group key={idx} rotation={[0, leaf.angle, 0]}>
                  <mesh
                    position={[0.3, 0.55, 0]}
                    rotation={[0, 0, -0.5]}
                    scale={[0.45, 0.06, 0.32]}
                  >
                    <sphereGeometry args={[1, 16, 12]} />
                    <meshStandardMaterial
                      color={activeStep === 4 ? "#4ADE80" : "#16A34A"}
                      roughness={0.42}
                    />
                  </mesh>
                </group>
              ))}
            </group>
          </>
        )}
      </group>

      {/* AR Cut-Line Highlight Indicator */}
      {showCutLine && (
        <group ref={cutRingRef} position={[0, 0.26, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.88, 0.02, 16, 64]} />
            <meshStandardMaterial
              color="#FBBF24"
              emissive="#F59E0B"
              emissiveIntensity={1.45}
              toneMapped={false}
              transparent
              opacity={0.92}
            />
          </mesh>
          <Html
            position={[1.08, 0, 0]}
            center
            distanceFactor={6.2}
            zIndexRange={[10, 0]}
            style={{ pointerEvents: "none" }}
          >
            <div className="pointer-events-none flex items-center select-none">
              <span className="h-2 w-2 rounded-full bg-amber-400 shadow-[0_0_10px_#F59E0B]" />
              <span className="h-px w-5 bg-amber-400/75" />
              <div className="inline-flex items-center gap-1 rounded-xl border border-amber-400/40 bg-[#05241B]/90 px-3 py-1 text-[11px] font-bold whitespace-nowrap text-amber-300 shadow-lg backdrop-blur-md">
                <Scissors className="h-3 w-3" aria-hidden="true" />
                <span>{cutLineLabel || "Garis Potong AR"}</span>
              </div>
            </div>
          </Html>
        </group>
      )}
    </group>
  );
}

export function StudioAssembly3D({
  modelPreset,
  craftTitle,
  activeStep,
  onChangeStep,
  cutLineLabel,
}: StudioAssembly3DProps) {
  const [autoSpin, setAutoSpin] = useState<boolean>(true);
  const clampedStep = Math.max(1, Math.min(4, activeStep));

  return (
    <div className="flex flex-col gap-3">
      {/* Dark Obsidian-Emerald 3D Viewport */}
      <div className="relative h-[380px] w-full overflow-hidden rounded-3xl border border-emerald-400/20 bg-[#05241B] shadow-2xl shadow-emerald-950/30 sm:h-[460px]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_42%,rgba(16,185,129,0.18),transparent_62%)]"
        />

        {/* Top Stage Overlay Pill */}
        <div className="pointer-events-none absolute inset-x-4 top-4 z-20 flex items-center justify-between gap-2">
          <span className="rounded-full border border-emerald-400/30 bg-white/10 px-3.5 py-1 text-[11px] font-semibold text-emerald-100 backdrop-blur-md">
            {STEP_STAGE_LABELS[clampedStep - 1]}
          </span>

          <button
            type="button"
            onClick={() => setAutoSpin((s) => !s)}
            className="pointer-events-auto inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur-md hover:bg-white/20"
          >
            {autoSpin ? (
              <Pause className="h-3 w-3 text-emerald-300" aria-hidden="true" />
            ) : (
              <Play className="h-3 w-3 text-emerald-300" aria-hidden="true" />
            )}
            <span>{autoSpin ? "Putar Aktif" : "Putar Jeda"}</span>
          </button>
        </div>

        <StudioWebGLBoundary
          fallback={
            <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
              <MascotCapsule size="md" status="scan" />
              <p className="text-xs font-semibold text-emerald-50">
                Pratinjau 3D {craftTitle} siap dirakit mengikuti 4 langkah di
                kiri.
              </p>
            </div>
          }
        >
          <Canvas
            dpr={[1, 2]}
            camera={{ position: [2.2, 1.75, 4.3], fov: 38, near: 0.1, far: 45 }}
          >
            <color attach="background" args={["#05241B"]} />
            <fog attach="fog" args={["#05241B", 7, 14]} />

            <ambientLight intensity={0.65} />
            <directionalLight
              position={[3.5, 6, 4.5]}
              intensity={1.35}
              color="#F8FAFC"
            />
            <directionalLight
              position={[-4, 3.5, -3.5]}
              intensity={2.1}
              color="#34D399"
            />
            <pointLight
              position={[0, 0.4, 1.2]}
              intensity={1.0}
              color="#10B981"
            />

            <ExplodedStudioModel
              preset={modelPreset}
              activeStep={clampedStep}
              autoSpin={autoSpin}
              cutLineLabel={cutLineLabel}
            />

            <Grid
              position={[0, -0.92, 0]}
              rotation={[0, Math.PI / 4, 0]}
              args={[12, 12]}
              cellSize={0.52}
              cellThickness={0.75}
              cellColor="#134E3A"
              sectionSize={2.08}
              sectionThickness={1.15}
              sectionColor="#10B981"
              fadeDistance={9.2}
              fadeStrength={2.2}
            />

            <ContactShadows
              position={[0, -0.91, 0]}
              opacity={0.45}
              scale={6}
              blur={2.4}
              far={3}
              color="#02110C"
            />

            <OrbitControls
              makeDefault
              enablePan={false}
              minDistance={2.5}
              maxDistance={6.6}
              minPolarAngle={Math.PI / 7}
              maxPolarAngle={Math.PI / 2.05}
            />
          </Canvas>
        </StudioWebGLBoundary>
      </div>

      {/* Interactive 4-Step Assembly Slider Control */}
      <div className="rounded-2xl border border-white bg-white/90 p-4 shadow-md backdrop-blur-xl">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-bold text-[#05241B]">
            Slider Tahap Perakitan (Exploded-View)
          </span>
          <span className="tabular-metrics rounded-full bg-[#05241B] px-3 py-0.5 font-mono text-[11px] font-bold text-emerald-300">
            Langkah {clampedStep} / 4
          </span>
        </div>

        <input
          type="range"
          min={1}
          max={4}
          step={1}
          value={clampedStep}
          aria-label="Slider tahap perakitan 3D Langkah 1 hingga Langkah 4"
          onChange={(e) => onChangeStep(Number(e.target.value))}
          className="mt-3 w-full cursor-pointer accent-[#15803D]"
        />

        <div className="mt-2 grid grid-cols-4 gap-2">
          {[1, 2, 3, 4].map((stepNum) => {
            const active = clampedStep === stepNum;
            return (
              <button
                key={stepNum}
                type="button"
                onClick={() => onChangeStep(stepNum)}
                className={cn(
                  "cursor-pointer rounded-xl border py-1.5 text-[11px] font-bold transition-all",
                  active
                    ? "border-[#05241B] bg-[#05241B] text-white shadow-xs"
                    : "border-zinc-200 bg-zinc-50 text-zinc-600 hover:bg-emerald-50 hover:text-[#0F5132]"
                )}
              >
                Langkah {stepNum}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
