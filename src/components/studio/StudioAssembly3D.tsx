"use client";

import {
  Component,
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import {
  ContactShadows,
  Grid,
  Html,
  OrbitControls,
  useGLTF,
} from "@react-three/drei";
import * as THREE from "three";
import { Layers, Pause, Play, Scissors } from "lucide-react";
import { InteractiveStepBlueprint } from "@/components/studio/InteractiveStepBlueprint";
import type {
  BaseModelSlug,
  GeneratedCraftStep,
  UpcycleModelPreset,
  VisualVariant,
} from "@/lib/types";
import { cn } from "@/lib/utils";

interface StudioAssembly3DProps {
  modelPreset: UpcycleModelPreset;
  baseModelSlug?: BaseModelSlug;
  visualVariant?: VisualVariant;
  craftTitle: string;
  activeStep: number;
  totalSteps?: number;
  activeFocusPart?: string;
  steps?: GeneratedCraftStep[];
  toolsAndMaterials?: string[];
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

const OUTER_LEAVES = [0, 1, 2, 3, 4, 5].map((i) => ({
  angle: (i / 6) * Math.PI * 2 + 0.15,
}));

function resolveSlugFromPreset(
  preset: UpcycleModelPreset,
  explicitSlug?: BaseModelSlug
): BaseModelSlug {
  if (explicitSlug) return explicitSlug;
  if (preset === "cardboard_organizer") return "kardus-stand";
  if (preset === "tin_can_craft") return "kaleng-dekorasi";
  if (preset === "ecobrick_module") return "botol-lampu-faset";
  return "botol-hidroponik";
}

function normalizeFocusZone(
  focusPart: string | undefined,
  step: number
): "cut" | "bottom" | "mid" | "top" {
  const f = (focusPart ?? "").toLowerCase();
  if (f.includes("cut") || f.includes("potong")) return "cut";
  if (f.includes("bottom") || f.includes("base") || f.includes("body")) {
    return "bottom";
  }
  if (f.includes("mid") || f.includes("divider") || f.includes("rim") || f.includes("wick")) {
    return "mid";
  }
  if (f.includes("top") || f.includes("lid") || f.includes("finish") || f.includes("plant")) {
    return "top";
  }
  if (step <= 1) return "cut";
  if (step === 2) return "mid";
  return "top";
}

function GlbStudioModel({
  glbUrl,
  visualVariant,
  activeStep,
  totalSteps,
  activeFocusPart,
  autoSpin,
}: {
  glbUrl: string;
  visualVariant?: VisualVariant;
  activeStep: number;
  totalSteps: number;
  activeFocusPart?: string;
  autoSpin: boolean;
}) {
  const gltf = useGLTF(glbUrl);
  const rootRef = useRef<THREE.Group>(null);
  const styleMode = visualVariant?.style_mode ?? "natural";
  const primaryColor = visualVariant?.primary_color ?? "#10B981";
  const showAccessories = visualVariant?.show_accessories ?? true;
  const focusZone = normalizeFocusZone(activeFocusPart, activeStep);

  const clonedScene = useMemo(() => {
    const clone = gltf.scene.clone(true);
    clone.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;
      const meshName = child.name.toLowerCase();
      const isAccessory =
        meshName.includes("decor") ||
        meshName.includes("ornament") ||
        meshName.includes("accent") ||
        meshName.includes("flower") ||
        meshName.includes("accessory");
      if (isAccessory) {
        child.visible = showAccessories;
      }

      const isInner =
        meshName.includes("inner") ||
        meshName.includes("core") ||
        meshName.includes("bulb") ||
        meshName.includes("lamp") ||
        meshName.includes("light");

      const sourceMat = Array.isArray(child.material)
        ? child.material[0]
        : child.material;
      if (!sourceMat) return;
      const mat = sourceMat.clone();

      if (mat instanceof THREE.MeshStandardMaterial) {
        if (styleMode === "painted_decor" && !isInner) {
          mat.color.set(primaryColor);
          mat.roughness = 0.45;
        } else if (styleMode === "glow_lamp" && isInner) {
          mat.color.set("#FDE68A");
          mat.emissive.set("#F59E0B");
          mat.emissiveIntensity = 1.45;
          mat.toneMapped = false;
        }
        if (
          focusZone !== "cut" &&
          meshName.includes(focusZone) &&
          styleMode !== "glow_lamp"
        ) {
          mat.emissive.set("#10B981");
          mat.emissiveIntensity = 0.28;
        }
      }

      child.material = mat;
    });
    return clone;
  }, [gltf.scene, primaryColor, showAccessories, styleMode, focusZone]);

  useFrame((state, delta) => {
    if (!rootRef.current) return;
    if (autoSpin) {
      rootRef.current.rotation.y += delta * 0.42;
    }
    const progressScale = 0.94 + (activeStep / Math.max(1, totalSteps)) * 0.08;
    const pulse =
      Math.sin(state.clock.elapsedTime * 2.2) *
      (activeStep < totalSteps ? 0.03 : 0.01);
    rootRef.current.position.y = THREE.MathUtils.lerp(
      rootRef.current.position.y,
      pulse,
      Math.min(1, delta * 6)
    );
    rootRef.current.scale.setScalar(
      THREE.MathUtils.lerp(
        rootRef.current.scale.x,
        progressScale,
        Math.min(1, delta * 6)
      )
    );
  });

  return (
    <group ref={rootRef}>
      {styleMode === "glow_lamp" && (
        <pointLight
          position={[0, 0.35, 0]}
          intensity={2.4}
          distance={5}
          color="#FBBF24"
        />
      )}
      <primitive object={clonedScene} />
    </group>
  );
}

function ExplodedStudioModel({
  slug,
  visualVariant,
  activeStep,
  totalSteps,
  activeFocusPart,
  autoSpin,
  cutLineLabel,
}: {
  slug: BaseModelSlug;
  visualVariant?: VisualVariant;
  activeStep: number;
  totalSteps: number;
  activeFocusPart?: string;
  autoSpin: boolean;
  cutLineLabel?: string;
}) {
  const rootRef = useRef<THREE.Group>(null);
  const bottomRef = useRef<THREE.Group>(null);
  const midRef = useRef<THREE.Group>(null);
  const topRef = useRef<THREE.Group>(null);
  const cutRingRef = useRef<THREE.Group>(null);

  const styleMode = visualVariant?.style_mode ?? "natural";
  const primaryColor = visualVariant?.primary_color ?? "#10B981";
  const showAccessories = visualVariant?.show_accessories ?? true;
  const focusZone = normalizeFocusZone(activeFocusPart, activeStep);

  const separation =
    totalSteps > 1
      ? Math.max(0, Math.min(1, (totalSteps - activeStep) / (totalSteps - 1)))
      : 0;
  const showCutLine = activeStep <= 2 || focusZone === "cut";

  const isPainted = styleMode === "painted_decor";
  const isGlowLamp = styleMode === "glow_lamp";
  const isHydroponic = styleMode === "hydroponic";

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
      {isGlowLamp && (
        <pointLight
          position={[0, 0.35, 0]}
          intensity={2.6}
          distance={5}
          color="#FBBF24"
        />
      )}

      <group ref={rootRef}>
        {slug === "botol-organizer" && (
          <>
            <group ref={bottomRef} position={[0, -0.46, 0]}>
              <mesh position={[-0.45, 0.26, 0]}>
                <cylinderGeometry args={[0.42, 0.42, 1.05, 32]} />
                {isPainted ? (
                  <meshStandardMaterial
                    color={primaryColor}
                    roughness={0.42}
                    emissive={focusZone === "bottom" ? primaryColor : "#000000"}
                    emissiveIntensity={focusZone === "bottom" ? 0.25 : 0}
                  />
                ) : (
                  <meshPhysicalMaterial
                    color="#BAE6FD"
                    transparent
                    opacity={0.46}
                    roughness={0.14}
                    clearcoat={1}
                  />
                )}
              </mesh>
              <mesh position={[0.45, 0.16, 0]}>
                <cylinderGeometry args={[0.38, 0.38, 0.85, 32]} />
                {isPainted ? (
                  <meshStandardMaterial color={primaryColor} roughness={0.45} />
                ) : (
                  <meshPhysicalMaterial
                    color="#A7F3D0"
                    transparent
                    opacity={0.46}
                    roughness={0.14}
                    clearcoat={1}
                  />
                )}
              </mesh>
            </group>

            <group ref={midRef} position={[0, 0.14, 0]}>
              <mesh position={[-0.45, 0.52, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.42, 0.032, 14, 32]} />
                <meshStandardMaterial
                  color={focusZone === "mid" ? "#34D399" : primaryColor}
                  roughness={0.4}
                />
              </mesh>
              <mesh position={[0.45, 0.32, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.38, 0.032, 14, 32]} />
                <meshStandardMaterial
                  color={focusZone === "mid" ? "#34D399" : "#F59E0B"}
                  roughness={0.4}
                />
              </mesh>
            </group>

            {showAccessories && (
              <group ref={topRef} position={[0, 0.72, 0]}>
                <mesh
                  position={[-0.48, 0.65, 0.08]}
                  rotation={[0.12, 0, -0.1]}
                >
                  <cylinderGeometry args={[0.045, 0.045, 1.05, 16]} />
                  <meshStandardMaterial color="#10B981" roughness={0.4} />
                </mesh>
                <mesh
                  position={[0.42, 0.56, -0.06]}
                  rotation={[-0.1, 0, 0.08]}
                >
                  <cylinderGeometry args={[0.042, 0.042, 0.95, 16]} />
                  <meshStandardMaterial color="#F59E0B" roughness={0.4} />
                </mesh>
              </group>
            )}
          </>
        )}

        {slug === "kardus-stand" && (
          <>
            <group ref={bottomRef} position={[0, -0.46, 0]}>
              <mesh position={[0, 0.06, 0]}>
                <boxGeometry args={[1.85, 0.12, 1.3]} />
                <meshStandardMaterial
                  color={isPainted ? primaryColor : "#C99A6B"}
                  roughness={0.78}
                />
              </mesh>
              <mesh position={[0, 0.72, -0.6]}>
                <boxGeometry args={[1.85, 1.32, 0.09]} />
                <meshStandardMaterial
                  color={isPainted ? primaryColor : "#B88655"}
                  roughness={0.78}
                />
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
                <meshStandardMaterial
                  color={isPainted ? primaryColor : "#D4A373"}
                  roughness={0.74}
                />
              </mesh>
              <mesh position={[-0.25, 0.48, 0]}>
                <boxGeometry args={[0.07, 0.82, 1.15]} />
                <meshStandardMaterial
                  color={focusZone === "mid" ? "#34D399" : "#A67647"}
                  roughness={0.75}
                />
              </mesh>
              <mesh position={[0.35, 0.48, 0]}>
                <boxGeometry args={[0.07, 0.82, 1.15]} />
                <meshStandardMaterial
                  color={focusZone === "mid" ? "#34D399" : "#A67647"}
                  roughness={0.75}
                />
              </mesh>
              {isGlowLamp && (
                <mesh position={[0, 0.45, 0]}>
                  <sphereGeometry args={[0.26, 20, 20]} />
                  <meshStandardMaterial
                    color="#FDE68A"
                    emissive="#F59E0B"
                    emissiveIntensity={1.6}
                    toneMapped={false}
                  />
                </mesh>
              )}
            </group>

            {showAccessories && (
              <group ref={topRef} position={[0, 0.7, 0]}>
                {isHydroponic ? (
                  OUTER_LEAVES.map((leaf, idx) => (
                    <group key={idx} rotation={[0, leaf.angle, 0]}>
                      <mesh
                        position={[0.25, 0.48, 0]}
                        rotation={[0, 0, -0.45]}
                        scale={[0.36, 0.06, 0.25]}
                      >
                        <sphereGeometry args={[1, 14, 10]} />
                        <meshStandardMaterial color="#22C55E" roughness={0.45} />
                      </mesh>
                    </group>
                  ))
                ) : (
                  <>
                    <mesh
                      position={[0.58, 0.68, 0.14]}
                      rotation={[0.14, 0, -0.09]}
                    >
                      <cylinderGeometry args={[0.055, 0.055, 1.1, 18]} />
                      <meshStandardMaterial color="#10B981" roughness={0.4} />
                    </mesh>
                    <mesh
                      position={[0.45, 0.64, -0.14]}
                      rotation={[-0.1, 0, 0.08]}
                    >
                      <cylinderGeometry args={[0.048, 0.048, 1.0, 18]} />
                      <meshStandardMaterial color="#F59E0B" roughness={0.4} />
                    </mesh>
                  </>
                )}
              </group>
            )}
          </>
        )}

        {slug === "kaleng-dekorasi" && (
          <>
            <group ref={bottomRef} position={[0, -0.42, 0]}>
              <mesh position={[0, 0.34, 0]}>
                <cylinderGeometry args={[0.64, 0.64, 1.25, 36]} />
                <meshStandardMaterial
                  color={isPainted ? primaryColor : "#CBD5E1"}
                  metalness={isPainted ? 0.35 : 0.72}
                  roughness={isPainted ? 0.45 : 0.25}
                />
              </mesh>
              {showAccessories && (
                <mesh position={[0, 0.34, 0]}>
                  <cylinderGeometry args={[0.655, 0.655, 0.62, 36]} />
                  <meshStandardMaterial color={primaryColor} roughness={0.45} />
                </mesh>
              )}
            </group>

            <group ref={midRef} position={[0, 0.14, 0]}>
              <mesh position={[0, 0.72, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.63, 0.055, 16, 36]} />
                <meshStandardMaterial
                  color={focusZone === "mid" ? "#34D399" : "#F59E0B"}
                  roughness={0.4}
                />
              </mesh>
              {isGlowLamp && (
                <mesh position={[0, 0.28, 0]}>
                  <cylinderGeometry args={[0.22, 0.22, 0.6, 20]} />
                  <meshStandardMaterial
                    color="#FDE68A"
                    emissive="#F59E0B"
                    emissiveIntensity={1.6}
                    toneMapped={false}
                  />
                </mesh>
              )}
            </group>

            <group ref={topRef} position={[0, 0.7, 0]}>
              {isHydroponic && showAccessories ? (
                OUTER_LEAVES.map((leaf, idx) => (
                  <group key={idx} rotation={[0, leaf.angle, 0]}>
                    <mesh
                      position={[0.32, 0.64, 0]}
                      rotation={[0, 0, -0.48]}
                      scale={[0.42, 0.06, 0.28]}
                    >
                      <sphereGeometry args={[1, 14, 10]} />
                      <meshStandardMaterial color="#22C55E" roughness={0.45} />
                    </mesh>
                  </group>
                ))
              ) : (
                <>
                  <mesh position={[0, 0.84, 0]}>
                    <cylinderGeometry args={[0.61, 0.61, 0.07, 36]} />
                    <meshStandardMaterial color="#F8FAFC" roughness={0.35} />
                  </mesh>
                  <mesh position={[0, 0.88, 0]}>
                    <boxGeometry args={[0.42, 0.025, 0.07]} />
                    <meshStandardMaterial color="#05241B" />
                  </mesh>
                </>
              )}
            </group>
          </>
        )}

        {slug === "botol-lampu-faset" && (
          <>
            <group ref={bottomRef} position={[0, -0.4, 0]}>
              <mesh position={[0, 0.42, 0]}>
                <cylinderGeometry args={[0.56, 0.52, 1.32, 10]} />
                {isPainted ? (
                  <meshStandardMaterial color={primaryColor} roughness={0.42} />
                ) : (
                  <meshPhysicalMaterial
                    color="#BAE6FD"
                    transparent
                    opacity={0.46}
                    roughness={0.14}
                    clearcoat={1}
                  />
                )}
              </mesh>
            </group>

            <group ref={midRef} position={[0, 0.14, 0]}>
              <mesh position={[0, 0.25, 0]}>
                <cylinderGeometry args={[0.42, 0.42, 0.85, 10]} />
                <meshStandardMaterial
                  color={isGlowLamp ? "#FDE68A" : primaryColor}
                  transparent
                  opacity={isGlowLamp ? 0.82 : 0.55}
                  roughness={0.5}
                />
              </mesh>
              {isGlowLamp && (
                <mesh position={[0, 0.25, 0]}>
                  <cylinderGeometry args={[0.14, 0.14, 0.78, 18]} />
                  <meshStandardMaterial
                    color="#FBBF24"
                    emissive="#F59E0B"
                    emissiveIntensity={activeStep >= 3 ? 1.55 : 0.85}
                    toneMapped={false}
                  />
                </mesh>
              )}
              {isPainted && showAccessories && (
                <mesh position={[0, 0.25, 0]} rotation={[Math.PI / 2, 0, 0]}>
                  <torusGeometry args={[0.57, 0.035, 14, 32]} />
                  <meshStandardMaterial color="#F59E0B" roughness={0.35} />
                </mesh>
              )}
            </group>

            <group ref={topRef} position={[0, 0.72, 0]}>
              <mesh position={[0, 0.68, 0]}>
                <cylinderGeometry args={[0.2, 0.56, 0.34, 10]} />
                {isPainted ? (
                  <meshStandardMaterial color={primaryColor} roughness={0.42} />
                ) : (
                  <meshPhysicalMaterial
                    color="#BAE6FD"
                    transparent
                    opacity={0.46}
                    roughness={0.14}
                  />
                )}
              </mesh>
              <mesh position={[0, 0.92, 0]}>
                <cylinderGeometry args={[0.21, 0.21, 0.16, 24]} />
                <meshStandardMaterial color="#10B981" roughness={0.35} />
              </mesh>
            </group>
          </>
        )}

        {(slug === "botol-hidroponik" || slug === "custom-blueprint") && (
          <>
            <group ref={bottomRef} position={[0, -0.46, 0]}>
              <mesh position={[0, 0.14, 0]}>
                <cylinderGeometry args={[0.6, 0.55, 0.86, 36]} />
                {isPainted ? (
                  <meshStandardMaterial color={primaryColor} roughness={0.42} />
                ) : (
                  <meshPhysicalMaterial
                    color="#93C5FD"
                    transparent
                    opacity={0.42}
                    roughness={0.12}
                    clearcoat={1}
                  />
                )}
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

            <group ref={midRef} position={[0, 0.14, 0]}>
              <mesh position={[0, 0.04, 0]}>
                <cylinderGeometry args={[0.31, 0.31, 0.1, 32]} />
                <meshStandardMaterial color="#F8FAFC" roughness={0.35} />
              </mesh>
              <mesh position={[0, -0.32, 0]}>
                <cylinderGeometry args={[0.045, 0.04, 0.76, 18]} />
                <meshStandardMaterial
                  color={focusZone === "mid" ? "#FEF08A" : "#F1F5F9"}
                  roughness={0.85}
                />
              </mesh>
            </group>

            <group ref={topRef} position={[0, 0.72, 0]}>
              <mesh position={[0, 0.04, 0]}>
                <cylinderGeometry args={[0.64, 0.22, 0.6, 36]} />
                {isPainted ? (
                  <meshStandardMaterial color={primaryColor} roughness={0.42} />
                ) : (
                  <meshPhysicalMaterial
                    color="#93C5FD"
                    transparent
                    opacity={0.44}
                    roughness={0.12}
                    clearcoat={1}
                  />
                )}
              </mesh>
              <mesh position={[0, 0.18, 0]}>
                <cylinderGeometry args={[0.54, 0.28, 0.32, 28]} />
                <meshStandardMaterial color="#4A3423" roughness={0.95} />
              </mesh>
              {showAccessories &&
                OUTER_LEAVES.map((leaf, idx) => (
                  <group key={idx} rotation={[0, leaf.angle, 0]}>
                    <mesh
                      position={[0.3, 0.55, 0]}
                      rotation={[0, 0, -0.5]}
                      scale={[0.45, 0.06, 0.32]}
                    >
                      <sphereGeometry args={[1, 16, 12]} />
                      <meshStandardMaterial
                        color={activeStep === totalSteps ? "#4ADE80" : "#16A34A"}
                        roughness={0.42}
                      />
                    </mesh>
                  </group>
                ))}
            </group>
          </>
        )}
      </group>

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
  baseModelSlug,
  visualVariant,
  craftTitle,
  activeStep,
  totalSteps,
  activeFocusPart,
  steps = [],
  toolsAndMaterials = [],
  onChangeStep,
  cutLineLabel,
}: StudioAssembly3DProps) {
  const [autoSpin, setAutoSpin] = useState<boolean>(true);
  const [preferBlueprintSlug, setPreferBlueprintSlug] =
    useState<BaseModelSlug | null>(null);
  const [glbResult, setGlbResult] = useState<{
    slug: BaseModelSlug;
    url: string | null;
  } | null>(null);

  const resolvedSlug = resolveSlugFromPreset(modelPreset, baseModelSlug);
  const stepCount = Math.max(1, totalSteps ?? (steps.length > 0 ? steps.length : 4));
  const clampedStep = Math.max(1, Math.min(stepCount, activeStep));
  const isCustomBlueprint = resolvedSlug === "custom-blueprint";
  const preferBlueprint = preferBlueprintSlug === resolvedSlug;
  const glbAvailableUrl =
    !isCustomBlueprint && glbResult?.slug === resolvedSlug ? glbResult.url : null;

  useEffect(() => {
    if (isCustomBlueprint) {
      return;
    }

    let cancelled = false;
    const candidateUrl = `/models/${resolvedSlug}.glb`;
    fetch(candidateUrl, { method: "HEAD" })
      .then((res) => {
        if (!cancelled) {
          setGlbResult({
            slug: resolvedSlug,
            url: res.ok ? candidateUrl : null,
          });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setGlbResult({ slug: resolvedSlug, url: null });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [isCustomBlueprint, resolvedSlug]);

  if (isCustomBlueprint || preferBlueprint) {
    return (
      <InteractiveStepBlueprint
        craftTitle={craftTitle}
        steps={steps}
        activeStep={clampedStep}
        onChangeStep={onChangeStep}
        toolsAndMaterials={toolsAndMaterials}
        canSwitchTo3D={!isCustomBlueprint}
        onSwitchTo3D={() => setPreferBlueprintSlug(null)}
      />
    );
  }

  const activeStageLabel =
    steps[clampedStep - 1]?.title
      ? `Langkah ${clampedStep} • ${steps[clampedStep - 1]!.title}`
      : `Langkah ${clampedStep} dari ${stepCount}`;

  const blueprintFallback = (
    <InteractiveStepBlueprint
      craftTitle={craftTitle}
      steps={steps}
      activeStep={clampedStep}
      onChangeStep={onChangeStep}
      toolsAndMaterials={toolsAndMaterials}
    />
  );

  return (
    <div className="flex h-full min-h-0 flex-col gap-2.5">
      <div className="relative h-[340px] w-full overflow-hidden rounded-3xl border border-emerald-400/20 bg-[#05241B] shadow-2xl shadow-emerald-950/30 sm:h-[420px] lg:h-auto lg:min-h-[240px] lg:flex-1">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_42%,rgba(16,185,129,0.18),transparent_62%)]"
        />

        <div className="pointer-events-none absolute inset-x-4 top-4 z-20 flex flex-wrap items-center justify-between gap-2">
          <span className="max-w-[65%] truncate rounded-full border border-emerald-400/30 bg-white/10 px-3.5 py-1 text-[11px] font-semibold text-emerald-100 backdrop-blur-md">
            {activeStageLabel}
          </span>

          <div className="pointer-events-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPreferBlueprintSlug(resolvedSlug)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-semibold text-emerald-100 backdrop-blur-md hover:bg-white/20"
            >
              <Layers className="h-3 w-3 text-emerald-300" aria-hidden="true" />
              <span>Blueprint &amp; Suara</span>
            </button>

            <button
              type="button"
              onClick={() => setAutoSpin((s) => !s)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur-md hover:bg-white/20"
            >
              {autoSpin ? (
                <Pause className="h-3 w-3 text-emerald-300" aria-hidden="true" />
              ) : (
                <Play className="h-3 w-3 text-emerald-300" aria-hidden="true" />
              )}
              <span>{autoSpin ? "Putar Aktif" : "Putar Jeda"}</span>
            </button>
          </div>
        </div>

        <StudioWebGLBoundary fallback={blueprintFallback}>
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

            {glbAvailableUrl ? (
              <Suspense fallback={null}>
                <GlbStudioModel
                  glbUrl={glbAvailableUrl}
                  visualVariant={visualVariant}
                  activeStep={clampedStep}
                  totalSteps={stepCount}
                  activeFocusPart={activeFocusPart}
                  autoSpin={autoSpin}
                />
              </Suspense>
            ) : (
              <ExplodedStudioModel
                slug={resolvedSlug}
                visualVariant={visualVariant}
                activeStep={clampedStep}
                totalSteps={stepCount}
                activeFocusPart={activeFocusPart}
                autoSpin={autoSpin}
                cutLineLabel={cutLineLabel}
              />
            )}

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

      <div className="shrink-0 rounded-2xl border border-zinc-200/80 bg-white px-4 py-3 shadow-xs">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-zinc-900">
            Slider Tahap Perakitan (Exploded-View)
          </span>
          <span className="tabular-metrics rounded-full border border-zinc-200 bg-zinc-50 px-3 py-0.5 font-mono text-[11px] font-semibold text-zinc-900">
            Langkah {clampedStep} / {stepCount}
          </span>
        </div>

        <input
          type="range"
          min={1}
          max={stepCount}
          step={1}
          value={clampedStep}
          aria-label={`Slider tahap perakitan 3D Langkah 1 hingga Langkah ${stepCount}`}
          onChange={(e) => onChangeStep(Number(e.target.value))}
          className="mt-2 w-full cursor-pointer accent-emerald-700"
        />

        <div
          className={cn(
            "mt-1.5 grid gap-2",
            stepCount === 3
              ? "grid-cols-3"
              : stepCount >= 5
                ? "grid-cols-5"
                : "grid-cols-4"
          )}
        >
          {Array.from({ length: stepCount }, (_, i) => i + 1).map((stepNum) => {
            const active = clampedStep === stepNum;
            return (
              <button
                key={stepNum}
                type="button"
                onClick={() => onChangeStep(stepNum)}
                className={cn(
                  "cursor-pointer rounded-xl border py-1.5 text-[11px] font-semibold transition-colors",
                  active
                    ? "border-zinc-900 bg-zinc-900 text-white"
                    : "border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900"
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
