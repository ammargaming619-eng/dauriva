"use client";

import {
  Component,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MutableRefObject,
  type ReactNode,
} from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Grid, Html, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { Layers, RotateCcw, RotateCw, ZoomIn } from "lucide-react";
import { MascotCapsule } from "@/components/shared/MascotCapsule";
import type { UpcycleModelPreset } from "@/lib/types";
import { cn } from "@/lib/utils";

interface UpcycleTutorial3DProps {
  projectTitle: string;
  modelPreset: UpcycleModelPreset;
  activeStepIndex: number;
  activeStepTitle?: string;
  activeHighlightPart?: string;
}

interface OrbitControlsHandle {
  target: THREE.Vector3;
  update: () => void;
}

class TutorialWebGLBoundary extends Component<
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
      return this.props.children ? this.props.fallback : null;
    }
    return this.props.children;
  }
}

function getShortStepCallout(title?: string): string {
  if (!title) return "Rakit Komponen";
  if (title.includes("Potong Botol")) return "Potong Corong";
  if (title.includes("Sumbu Kapiler")) return "Pasang Sumbu";
  if (title.includes("Media & Bibit")) return "Isi Media & Bibit";
  return title.split(" ").slice(0, 2).join(" ");
}

function getTargetYForStep(
  preset: UpcycleModelPreset,
  stepIndex: number,
  isExploded: boolean
): number {
  const clamped = Math.max(0, Math.min(2, stepIndex));
  if (preset === "cardboard_organizer") {
    const explodedY = [-0.18, 0.3, 0.78];
    const assembledY = [-0.05, 0.25, 0.5];
    return isExploded ? explodedY[clamped]! : assembledY[clamped]!;
  }
  if (preset === "tin_can_craft") {
    const explodedY = [-0.05, 0.48, 0.86];
    const assembledY = [0.2, 0.62, 0.82];
    return isExploded ? explodedY[clamped]! : assembledY[clamped]!;
  }
  if (preset === "ecobrick_module") {
    const explodedY = [0.15, 0.42, 0.95];
    const assembledY = [0.1, 0.35, 0.88];
    return isExploded ? explodedY[clamped]! : assembledY[clamped]!;
  }
  // pet_hydroponic
  const explodedY = [0.28, -0.08, 0.92];
  const assembledY = [0.36, 0.08, 0.62];
  return isExploded ? explodedY[clamped]! : assembledY[clamped]!;
}

function CameraController({
  targetY,
  zoomDistance,
  resetTick,
  isTransitioningRef,
}: {
  targetY: number;
  zoomDistance: number;
  resetTick: number;
  isTransitioningRef: MutableRefObject<boolean>;
}) {
  const { camera, controls } = useThree();
  const desiredTargetRef = useRef(new THREE.Vector3(0, targetY, 0));
  const desiredCamPosRef = useRef(new THREE.Vector3(2.3, 1.85, 4.4));
  const lastResetRef = useRef(resetTick);

  useEffect(() => {
    desiredTargetRef.current.set(0, targetY, 0);

    if (lastResetRef.current !== resetTick) {
      lastResetRef.current = resetTick;
      desiredCamPosRef.current.set(2.3, targetY + 1.45, zoomDistance);
    } else {
      const dir = camera.position
        .clone()
        .sub(desiredTargetRef.current)
        .normalize();
      if (dir.lengthSq() < 0.001) {
        dir.set(0.45, 0.32, 0.83).normalize();
      }
      desiredCamPosRef.current
        .copy(desiredTargetRef.current)
        .addScaledVector(dir, zoomDistance);
      desiredCamPosRef.current.y = THREE.MathUtils.clamp(
        targetY + 1.25,
        0.55,
        3.2
      );
    }

    isTransitioningRef.current = true;
  }, [camera, isTransitioningRef, resetTick, targetY, zoomDistance]);

  useFrame((_, delta) => {
    if (!isTransitioningRef.current) return;

    const orbit = controls as unknown as OrbitControlsHandle | null;
    const factor = Math.min(1, delta * 5.5);

    if (orbit?.target) {
      orbit.target.lerp(desiredTargetRef.current, factor);
    }
    camera.position.lerp(desiredCamPosRef.current, factor);
    if (orbit?.update) {
      orbit.update();
    }

    const targetDone =
      !orbit?.target ||
      orbit.target.distanceTo(desiredTargetRef.current) < 0.03;
    const camDone = camera.position.distanceTo(desiredCamPosRef.current) < 0.04;
    if (targetDone && camDone) {
      isTransitioningRef.current = false;
    }
  });

  return null;
}

const OUTER_LEAVES = [0, 1, 2, 3, 4, 5].map((i) => ({
  angle: (i / 6) * Math.PI * 2 + 0.15,
  scaleX: 0.24,
  scaleY: 0.06,
  scaleZ: 0.36,
}));

const INNER_LEAVES = [0, 1, 2, 3].map((i) => ({
  angle: (i / 4) * Math.PI * 2 + 0.45,
  scaleX: 0.17,
  scaleY: 0.055,
  scaleZ: 0.26,
}));

function ProceduralUpcycleModel({
  preset,
  activeStepIndex,
  activeStepTitle,
  highlightPart,
  autoSpin,
  isExploded,
}: {
  preset: UpcycleModelPreset;
  activeStepIndex: number;
  activeStepTitle?: string;
  highlightPart?: string;
  autoSpin: boolean;
  isExploded: boolean;
}) {
  const rootRef = useRef<THREE.Group>(null);
  const bottomPartRef = useRef<THREE.Group>(null);
  const midPartRef = useRef<THREE.Group>(null);
  const topPartRef = useRef<THREE.Group>(null);
  const ringGroupRef = useRef<THREE.Group>(null);
  const pulseTimeRef = useRef(0);

  const targets = useMemo(() => {
    if (preset === "cardboard_organizer") {
      return {
        bottomY: isExploded ? -0.42 : -0.22,
        midY: isExploded ? 0.14 : -0.22,
        topY: isExploded ? 0.72 : -0.22,
      };
    }
    if (preset === "tin_can_craft") {
      return {
        bottomY: isExploded ? -0.38 : -0.15,
        midY: isExploded ? 0.22 : -0.15,
        topY: isExploded ? 0.68 : -0.15,
      };
    }
    if (preset === "ecobrick_module") {
      return {
        bottomY: isExploded ? -0.38 : -0.18,
        midY: isExploded ? 0.18 : -0.18,
        topY: isExploded ? 0.78 : -0.18,
      };
    }
    return {
      bottomY: isExploded ? -0.42 : -0.18,
      midY: isExploded ? 0.08 : -0.02,
      topY: isExploded ? 0.54 : 0.14,
    };
  }, [isExploded, preset]);

  const ringTargetY = useMemo(
    () => getTargetYForStep(preset, activeStepIndex, isExploded),
    [activeStepIndex, isExploded, preset]
  );

  useFrame((_, delta) => {
    const speed = Math.min(1, delta * 6.5);
    pulseTimeRef.current += delta;

    if (autoSpin && rootRef.current) {
      rootRef.current.rotation.y += delta * 0.42;
    }

    if (bottomPartRef.current) {
      bottomPartRef.current.position.y = THREE.MathUtils.lerp(
        bottomPartRef.current.position.y,
        targets.bottomY,
        speed
      );
    }
    if (midPartRef.current) {
      midPartRef.current.position.y = THREE.MathUtils.lerp(
        midPartRef.current.position.y,
        targets.midY,
        speed
      );
    }
    if (topPartRef.current) {
      topPartRef.current.position.y = THREE.MathUtils.lerp(
        topPartRef.current.position.y,
        targets.topY,
        speed
      );
    }
    if (ringGroupRef.current) {
      ringGroupRef.current.position.y = THREE.MathUtils.lerp(
        ringGroupRef.current.position.y,
        ringTargetY,
        speed
      );
      const pulse = 1 + Math.sin(pulseTimeRef.current * 2.8) * 0.025;
      ringGroupRef.current.scale.set(pulse, 1, pulse);
    }
  });

  const shortCallout = getShortStepCallout(activeStepTitle);

  return (
    <group>
      {/* Rotating Exploded-View Assembly */}
      <group ref={rootRef}>
        {preset === "cardboard_organizer" && (
          <>
            <group ref={bottomPartRef} position={[0, -0.42, 0]}>
              <mesh position={[0, 0.06, 0]}>
                <boxGeometry args={[1.85, 0.12, 1.3]} />
                <meshStandardMaterial
                  color={highlightPart === "base" ? "#F59E0B" : "#C99A6B"}
                  roughness={0.8}
                />
              </mesh>
              <mesh position={[0, 0.72, -0.6]}>
                <boxGeometry args={[1.85, 1.32, 0.09]} />
                <meshStandardMaterial
                  color={highlightPart === "base" ? "#FBBF24" : "#B88655"}
                  roughness={0.8}
                />
              </mesh>
              <mesh position={[-0.88, 0.5, 0]}>
                <boxGeometry args={[0.09, 0.88, 1.3]} />
                <meshStandardMaterial color="#C28F5E" roughness={0.8} />
              </mesh>
              <mesh position={[0.88, 0.5, 0]}>
                <boxGeometry args={[0.09, 0.88, 1.3]} />
                <meshStandardMaterial color="#C28F5E" roughness={0.8} />
              </mesh>
            </group>

            <group ref={midPartRef} position={[0, 0.14, 0]}>
              <mesh position={[0, 0.34, 0.6]}>
                <boxGeometry args={[1.85, 0.54, 0.09]} />
                <meshStandardMaterial
                  color={highlightPart === "finish" ? "#34D399" : "#D4A373"}
                  roughness={0.75}
                />
              </mesh>
              <mesh position={[-0.25, 0.48, 0]}>
                <boxGeometry args={[0.07, 0.82, 1.15]} />
                <meshStandardMaterial
                  color={highlightPart === "dividers" ? "#34D399" : "#A67647"}
                  roughness={0.75}
                />
              </mesh>
              <mesh position={[0.35, 0.48, 0]}>
                <boxGeometry args={[0.07, 0.82, 1.15]} />
                <meshStandardMaterial
                  color={highlightPart === "dividers" ? "#34D399" : "#A67647"}
                  roughness={0.75}
                />
              </mesh>
            </group>

            <group ref={topPartRef} position={[0, 0.72, 0]}>
              <mesh position={[0.6, 0.72, 0.14]} rotation={[0.14, 0, -0.09]}>
                <cylinderGeometry args={[0.055, 0.055, 1.12, 18]} />
                <meshStandardMaterial color="#10B981" roughness={0.4} />
              </mesh>
              <mesh position={[0.48, 0.66, -0.14]} rotation={[-0.1, 0, 0.08]}>
                <cylinderGeometry args={[0.048, 0.048, 1.02, 18]} />
                <meshStandardMaterial color="#F59E0B" roughness={0.4} />
              </mesh>
              <mesh position={[-0.55, 0.64, 0]} rotation={[0.04, 0.2, 0.06]}>
                <boxGeometry args={[0.36, 0.86, 0.12]} />
                <meshStandardMaterial color="#34D399" roughness={0.5} />
              </mesh>
            </group>
          </>
        )}

        {preset === "tin_can_craft" && (
          <>
            <group ref={bottomPartRef} position={[0, -0.38, 0]}>
              <mesh position={[0, 0.36, 0]}>
                <cylinderGeometry args={[0.64, 0.64, 1.28, 36]} />
                <meshStandardMaterial
                  color={highlightPart === "body" ? "#7DD3FC" : "#CBD5E1"}
                  metalness={0.72}
                  roughness={0.25}
                />
              </mesh>
              <mesh position={[0, 0.36, 0]}>
                <cylinderGeometry args={[0.655, 0.655, 0.64, 36]} />
                <meshStandardMaterial color="#10B981" roughness={0.45} />
              </mesh>
            </group>

            <group ref={midPartRef} position={[0, 0.22, 0]}>
              <mesh position={[0, 0.72, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.63, 0.055, 16, 36]} />
                <meshStandardMaterial
                  color={highlightPart === "rim" ? "#34D399" : "#F59E0B"}
                  roughness={0.4}
                />
              </mesh>
            </group>

            <group ref={topPartRef} position={[0, 0.68, 0]}>
              <mesh position={[0, 0.86, 0]}>
                <cylinderGeometry args={[0.61, 0.61, 0.07, 36]} />
                <meshStandardMaterial
                  color={highlightPart === "lid" ? "#6EE7B7" : "#F8FAFC"}
                  roughness={0.35}
                />
              </mesh>
              <mesh position={[0, 0.9, 0]}>
                <boxGeometry args={[0.42, 0.025, 0.07]} />
                <meshStandardMaterial color="#062219" />
              </mesh>
            </group>
          </>
        )}

        {preset === "ecobrick_module" && (
          <>
            <group ref={bottomPartRef} position={[0, -0.38, 0]}>
              <mesh position={[0, 0.44, 0]}>
                <cylinderGeometry args={[0.52, 0.52, 1.36, 32]} />
                <meshPhysicalMaterial
                  color={highlightPart === "pack_bottle" ? "#6EE7B7" : "#BAE6FD"}
                  transparent
                  opacity={0.42}
                  roughness={0.14}
                  clearcoat={1}
                />
              </mesh>
            </group>

            <group ref={midPartRef} position={[0, 0.18, 0]}>
              {[
                "#10B981",
                "#F59E0B",
                "#38BDF8",
                "#059669",
                "#FBBF24",
                "#34D399",
              ].map((col, idx) => (
                <mesh key={col + idx} position={[0, -0.05 + idx * 0.21, 0]}>
                  <cylinderGeometry args={[0.43, 0.43, 0.19, 28]} />
                  <meshStandardMaterial
                    color={
                      highlightPart === "cut_sachet" && idx % 2 === 0
                        ? "#A7F3D0"
                        : col
                    }
                    roughness={0.55}
                  />
                </mesh>
              ))}
            </group>

            <group ref={topPartRef} position={[0, 0.78, 0]}>
              <mesh position={[0, 0.78, 0]}>
                <cylinderGeometry args={[0.19, 0.52, 0.34, 32]} />
                <meshPhysicalMaterial
                  color="#BAE6FD"
                  transparent
                  opacity={0.42}
                  roughness={0.14}
                />
              </mesh>
              <mesh position={[0, 1.02, 0]}>
                <cylinderGeometry args={[0.21, 0.21, 0.16, 24]} />
                <meshStandardMaterial
                  color={highlightPart === "cap_seal" ? "#34D399" : "#10B981"}
                  roughness={0.35}
                />
              </mesh>
            </group>
          </>
        )}

        {preset === "pet_hydroponic" && (
          <>
            {/* Bottom Part: Translucent PET Water Reservoir + Shimmering Nutrient Water */}
            <group ref={bottomPartRef} position={[0, -0.42, 0]}>
              <mesh position={[0, 0.15, 0]}>
                <cylinderGeometry args={[0.6, 0.55, 0.88, 36]} />
                <meshPhysicalMaterial
                  color="#93C5FD"
                  transparent
                  opacity={0.42}
                  roughness={0.12}
                  metalness={0.05}
                  clearcoat={1}
                />
              </mesh>
              {/* Petal-base bottom lobes */}
              {[0, 1, 2, 3, 4].map((idx) => {
                const a = (idx / 5) * Math.PI * 2;
                return (
                  <mesh
                    key={idx}
                    position={[
                      Math.cos(a) * 0.28,
                      -0.27,
                      Math.sin(a) * 0.28,
                    ]}
                    scale={[1, 0.65, 1]}
                  >
                    <sphereGeometry args={[0.22, 16, 12]} />
                    <meshPhysicalMaterial
                      color="#60A5FA"
                      transparent
                      opacity={0.48}
                      roughness={0.15}
                    />
                  </mesh>
                );
              })}
              {/* Reservoir Cut Seam Rim */}
              <mesh position={[0, 0.59, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.6, 0.024, 14, 42]} />
                <meshStandardMaterial
                  color={highlightPart === "cut_line" ? "#6EE7B7" : "#BFDBFE"}
                  emissive={highlightPart === "cut_line" ? "#10B981" : "#1D4ED8"}
                  emissiveIntensity={highlightPart === "cut_line" ? 0.6 : 0.15}
                />
              </mesh>
              {/* Transparent Blue Nutrient Water */}
              <mesh position={[0, 0.04, 0]}>
                <cylinderGeometry args={[0.54, 0.5, 0.52, 32]} />
                <meshPhysicalMaterial
                  color="#38BDF8"
                  transparent
                  opacity={0.58}
                  roughness={0.08}
                />
              </mesh>
              {/* Water Meniscus Highlight Ring */}
              <mesh position={[0, 0.3, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.53, 0.015, 12, 36]} />
                <meshStandardMaterial
                  color="#BAE6FD"
                  emissive="#38BDF8"
                  emissiveIntensity={0.4}
                />
              </mesh>
            </group>

            {/* Middle Part: Bottle Collar Disc + Cotton Capillary Wick */}
            <group ref={midPartRef} position={[0, 0.08, 0]}>
              <mesh position={[0, 0.04, 0]}>
                <cylinderGeometry args={[0.32, 0.32, 0.1, 32]} />
                <meshStandardMaterial
                  color="#F8FAFC"
                  roughness={0.35}
                  emissive={highlightPart === "wick_water" ? "#10B981" : "#000000"}
                  emissiveIntensity={highlightPart === "wick_water" ? 0.2 : 0}
                />
              </mesh>
              <mesh position={[0, -0.32, 0]}>
                <cylinderGeometry args={[0.045, 0.04, 0.78, 18]} />
                <meshStandardMaterial
                  color={highlightPart === "wick_water" ? "#ECFDF5" : "#F1F5F9"}
                  roughness={0.85}
                />
              </mesh>
              <mesh position={[0, -0.68, 0]}>
                <sphereGeometry args={[0.055, 14, 14]} />
                <meshStandardMaterial color="#BAE6FD" roughness={0.2} />
              </mesh>
            </group>

            {/* Top Part: Inverted PET Funnel + Soil Media + Lush 10-Leaf Hydroponic Rosette */}
            <group ref={topPartRef} position={[0, 0.54, 0]}>
              <mesh position={[0, 0.04, 0]}>
                <cylinderGeometry args={[0.64, 0.22, 0.62, 36]} />
                <meshPhysicalMaterial
                  color="#93C5FD"
                  transparent
                  opacity={0.44}
                  roughness={0.12}
                  clearcoat={1}
                />
              </mesh>
              <mesh position={[0, 0.35, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.64, 0.022, 14, 42]} />
                <meshStandardMaterial
                  color={highlightPart === "cut_line" ? "#6EE7B7" : "#BFDBFE"}
                  emissive={highlightPart === "cut_line" ? "#10B981" : "#000000"}
                  emissiveIntensity={highlightPart === "cut_line" ? 0.55 : 0}
                />
              </mesh>
              {/* Dark Soil / Cocopeat Media */}
              <mesh position={[0, 0.18, 0]}>
                <cylinderGeometry args={[0.55, 0.28, 0.34, 28]} />
                <meshStandardMaterial color="#4A3423" roughness={0.95} />
              </mesh>
              <mesh position={[0, 0.33, 0]} scale={[1, 0.28, 1]}>
                <sphereGeometry args={[0.53, 24, 14]} />
                <meshStandardMaterial color="#3E2A1C" roughness={0.95} />
              </mesh>

              {/* Outer 6 Emerald Leaves */}
              {OUTER_LEAVES.map((leaf, idx) => (
                <group key={idx} rotation={[0, leaf.angle, 0]}>
                  <mesh
                    position={[0.32, 0.58, 0]}
                    rotation={[0, 0, -0.48]}
                    scale={[leaf.scaleZ * 1.4, leaf.scaleY, leaf.scaleX * 1.4]}
                  >
                    <sphereGeometry args={[1, 18, 14]} />
                    <meshStandardMaterial
                      color={highlightPart === "soil_plant" ? "#22C55E" : "#16A34A"}
                      emissive={highlightPart === "soil_plant" ? "#059669" : "#000000"}
                      emissiveIntensity={highlightPart === "soil_plant" ? 0.28 : 0}
                      roughness={0.42}
                    />
                  </mesh>
                </group>
              ))}

              {/* Inner 4 Bright Lime Leaves */}
              {INNER_LEAVES.map((leaf, idx) => (
                <group key={idx} rotation={[0, leaf.angle, 0]}>
                  <mesh
                    position={[0.18, 0.72, 0]}
                    rotation={[0, 0, -0.82]}
                    scale={[leaf.scaleZ * 1.3, leaf.scaleY, leaf.scaleX * 1.3]}
                  >
                    <sphereGeometry args={[1, 16, 12]} />
                    <meshStandardMaterial
                      color="#4ADE80"
                      emissive={highlightPart === "soil_plant" ? "#10B981" : "#000000"}
                      emissiveIntensity={highlightPart === "soil_plant" ? 0.32 : 0}
                      roughness={0.38}
                    />
                  </mesh>
                </group>
              ))}
            </group>
          </>
        )}
      </group>

      {/* Non-rotating Glowing Neon-Emerald Highlight Ring + 3D Step Callout */}
      <group ref={ringGroupRef} position={[0, ringTargetY, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.88, 0.022, 16, 64]} />
          <meshStandardMaterial
            color="#6EE7B7"
            emissive="#10B981"
            emissiveIntensity={1.65}
            toneMapped={false}
            transparent
            opacity={0.92}
          />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.74, 0.012, 16, 64]} />
          <meshStandardMaterial
            color="#A7F3D0"
            emissive="#34D399"
            emissiveIntensity={1.35}
            toneMapped={false}
            transparent
            opacity={0.78}
          />
        </mesh>

        <Html
          position={[1.05, 0, 0]}
          center
          distanceFactor={6.2}
          zIndexRange={[10, 0]}
          style={{ pointerEvents: "none" }}
        >
          <div className="pointer-events-none flex items-center select-none">
            <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_10px_#34D399]" />
            <span className="h-px w-6 bg-emerald-400/75" />
            <div className="rounded-xl border border-emerald-400/35 bg-[#082B20]/85 px-3 py-1.5 text-[11px] font-medium whitespace-nowrap text-emerald-50 shadow-lg backdrop-blur-md">
              Langkah 0{activeStepIndex + 1}: {shortCallout}
            </div>
          </div>
        </Html>
      </group>
    </group>
  );
}

export function UpcycleTutorial3D({
  projectTitle,
  modelPreset,
  activeStepIndex,
  activeStepTitle,
  activeHighlightPart,
}: UpcycleTutorial3DProps) {
  const [autoSpin, setAutoSpin] = useState<boolean>(true);
  const [isExploded, setIsExploded] = useState<boolean>(true);
  const [zoomDistance, setZoomDistance] = useState<number>(4.4);
  const [resetTick, setResetTick] = useState<number>(0);
  const isTransitioningRef = useRef<boolean>(false);

  const focusTargetY = useMemo(
    () => getTargetYForStep(modelPreset, activeStepIndex, isExploded),
    [activeStepIndex, isExploded, modelPreset]
  );

  return (
    <div className="relative h-[450px] w-full overflow-hidden rounded-3xl border border-emerald-400/20 bg-[#062219] shadow-2xl shadow-emerald-950/35 sm:h-[520px] lg:h-[600px]">
      {/* Radial Emerald Atmospheric Studio Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_42%,rgba(16,185,129,0.18),transparent_62%)]"
      />

      {/* Three.js Exploded-View Viewport */}
      <TutorialWebGLBoundary
        fallback={
          <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
            <MascotCapsule size="md" status="scan" />
            <p className="text-xs font-semibold text-emerald-50">
              Studio 3D {projectTitle} siap dirakit mengikuti panduan langkah
              di samping.
            </p>
          </div>
        }
      >
        <Canvas
          dpr={[1, 1.5]}
          camera={{ position: [2.3, 1.85, 4.4], fov: 38, near: 0.1, far: 50 }}
        >
          <color attach="background" args={["#062219"]} />
          <fog attach="fog" args={["#062219", 7, 14]} />

          {/* Studio Rim-Light Rig */}
          <ambientLight intensity={0.62} />
          <directionalLight
            position={[3.5, 6, 4.5]}
            intensity={1.35}
            color="#F8FAFC"
          />
          <directionalLight
            position={[-4, 3.5, -3.5]}
            intensity={2.2}
            color="#34D399"
          />
          <directionalLight
            position={[4, 2.2, -3]}
            intensity={1.4}
            color="#6EE7B7"
          />
          <pointLight
            position={[0, 0.35, 1.2]}
            intensity={1.1}
            distance={6}
            color="#10B981"
          />

          <ProceduralUpcycleModel
            preset={modelPreset}
            activeStepIndex={activeStepIndex}
            activeStepTitle={activeStepTitle}
            highlightPart={activeHighlightPart}
            autoSpin={autoSpin}
            isExploded={isExploded}
          />

          {/* Isometric Emerald Floor Grid */}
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

          <CameraController
            targetY={focusTargetY}
            zoomDistance={zoomDistance}
            resetTick={resetTick}
            isTransitioningRef={isTransitioningRef}
          />

          <OrbitControls
            makeDefault
            enablePan={false}
            minDistance={2.5}
            maxDistance={6.8}
            minPolarAngle={Math.PI / 7}
            maxPolarAngle={Math.PI / 2.05}
            onStart={() => {
              isTransitioningRef.current = false;
            }}
          />
        </Canvas>
      </TutorialWebGLBoundary>

      {/* Bottom Frosted-Glass Control Dock */}
      <div className="pointer-events-none absolute inset-x-0 bottom-4 z-20 flex justify-center px-3">
        <div className="pointer-events-auto inline-flex flex-wrap items-center justify-center gap-1.5 rounded-full border border-white/15 bg-white/10 p-1.5 shadow-2xl backdrop-blur-xl">
          <button
            type="button"
            onClick={() => setAutoSpin((s) => !s)}
            aria-pressed={autoSpin}
            className={cn(
              "inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors",
              autoSpin
                ? "bg-white/15 text-white"
                : "text-emerald-100/80 hover:bg-white/10 hover:text-white"
            )}
          >
            <RotateCw className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
            <span>Putar 360°</span>
          </button>

          <button
            type="button"
            onClick={() => setIsExploded((e) => !e)}
            aria-pressed={!isExploded}
            className={cn(
              "inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold shadow-sm transition-all active:scale-[0.98]",
              isExploded
                ? "bg-[#D1FAE5]/95 text-[#064E3B] hover:bg-white"
                : "bg-emerald-500 text-white hover:bg-emerald-400"
            )}
          >
            <Layers className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isExploded ? "Mode Rakit" : "Mode Bongkar"}</span>
          </button>

          <button
            type="button"
            onClick={() =>
              setZoomDistance((z) =>
                z <= 3.1 ? 4.4 : Math.max(2.9, z - 0.75)
              )
            }
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium text-emerald-100/85 transition-colors hover:bg-white/10 hover:text-white"
          >
            <ZoomIn className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
            <span>Zoom</span>
          </button>

          <button
            type="button"
            aria-label="Reset posisi kamera 3D"
            onClick={() => {
              setZoomDistance(4.4);
              setResetTick((t) => t + 1);
            }}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/10 text-emerald-100 transition-colors hover:bg-white/20 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
