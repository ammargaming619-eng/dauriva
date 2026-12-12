"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

export type PetVariant = "full" | "bottom-cup" | "top-funnel";
export type PetMaterialMode = "pet" | "glass" | "painted";

export interface PetBottlePartsProps {
  variant?: PetVariant;
  materialMode?: PetMaterialMode;
  primaryColor?: string;
  capColor?: string;
  showCutLine?: boolean;
  capVisible?: boolean;
  hasCapHole?: boolean;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number | [number, number, number];
  radialSegments?: number;
}

const FULL_BOTTLE_POINTS: THREE.Vector2[] = [
  new THREE.Vector2(0.0, -0.84),
  new THREE.Vector2(0.14, -0.87),
  new THREE.Vector2(0.32, -0.95),
  new THREE.Vector2(0.45, -0.93),
  new THREE.Vector2(0.49, -0.85),
  new THREE.Vector2(0.49, -0.62),
  new THREE.Vector2(0.465, -0.57),
  new THREE.Vector2(0.495, -0.52),
  new THREE.Vector2(0.495, -0.32),
  new THREE.Vector2(0.465, -0.27),
  new THREE.Vector2(0.495, -0.22),
  new THREE.Vector2(0.495, -0.02),
  new THREE.Vector2(0.465, 0.03),
  new THREE.Vector2(0.495, 0.08),
  new THREE.Vector2(0.495, 0.24),
  new THREE.Vector2(0.47, 0.36),
  new THREE.Vector2(0.38, 0.52),
  new THREE.Vector2(0.24, 0.67),
  new THREE.Vector2(0.185, 0.74),
  new THREE.Vector2(0.235, 0.77),
  new THREE.Vector2(0.185, 0.8),
  new THREE.Vector2(0.185, 0.94),
  new THREE.Vector2(0.155, 0.95),
];

const BOTTOM_CUP_POINTS: THREE.Vector2[] = [
  new THREE.Vector2(0.0, -0.84),
  new THREE.Vector2(0.14, -0.87),
  new THREE.Vector2(0.32, -0.95),
  new THREE.Vector2(0.45, -0.93),
  new THREE.Vector2(0.49, -0.85),
  new THREE.Vector2(0.49, -0.62),
  new THREE.Vector2(0.465, -0.57),
  new THREE.Vector2(0.495, -0.52),
  new THREE.Vector2(0.495, -0.32),
  new THREE.Vector2(0.465, -0.27),
  new THREE.Vector2(0.495, -0.22),
  new THREE.Vector2(0.495, -0.02),
  new THREE.Vector2(0.465, 0.03),
  new THREE.Vector2(0.495, 0.08),
  new THREE.Vector2(0.495, 0.18),
  new THREE.Vector2(0.515, 0.195),
];

// Inverted funnel orientation: wide cut rim at top (y=+0.12), neck/cap pointing down (y=-0.54)
const TOP_FUNNEL_POINTS: THREE.Vector2[] = [
  new THREE.Vector2(0.165, -0.54),
  new THREE.Vector2(0.185, -0.53),
  new THREE.Vector2(0.185, -0.4),
  new THREE.Vector2(0.235, -0.37),
  new THREE.Vector2(0.185, -0.34),
  new THREE.Vector2(0.24, -0.27),
  new THREE.Vector2(0.38, -0.12),
  new THREE.Vector2(0.465, 0.03),
  new THREE.Vector2(0.485, 0.12),
  new THREE.Vector2(0.505, 0.135),
];

const CAP_KNURL_INDICES = Array.from({ length: 14 }, (_, i) => i);

export function PetBottleParts({
  variant = "full",
  materialMode = "pet",
  primaryColor = "#f0f9ff",
  capColor = "#15803D",
  showCutLine = false,
  capVisible = true,
  hasCapHole = false,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  radialSegments = 64,
}: PetBottlePartsProps) {
  const cutRingRef = useRef<THREE.Mesh>(null);

  const geometry = useMemo(() => {
    const pts =
      variant === "bottom-cup"
        ? BOTTOM_CUP_POINTS
        : variant === "top-funnel"
          ? TOP_FUNNEL_POINTS
          : FULL_BOTTLE_POINTS;
    const lathe = new THREE.LatheGeometry(pts, radialSegments);
    lathe.computeVertexNormals();
    return lathe;
  }, [radialSegments, variant]);

  useFrame((state) => {
    if (!showCutLine || !cutRingRef.current) return;
    const mat = cutRingRef.current.material;
    if (mat instanceof THREE.MeshStandardMaterial) {
      mat.emissiveIntensity = 1.65 + Math.sin(state.clock.elapsedTime * 4) * 0.55;
    }
    const pulseScale = 1 + Math.sin(state.clock.elapsedTime * 4) * 0.015;
    cutRingRef.current.scale.set(pulseScale, pulseScale, 1);
  });

  const capY = variant === "top-funnel" ? -0.52 : 0.92;
  const resolvedScale: [number, number, number] = Array.isArray(scale)
    ? scale
    : [scale, scale, scale];

  return (
    <group position={position} rotation={rotation} scale={resolvedScale}>
      <mesh geometry={geometry} castShadow receiveShadow>
        {materialMode === "painted" ? (
          <meshStandardMaterial
            color={primaryColor}
            roughness={0.36}
            metalness={0.08}
            side={THREE.DoubleSide}
          />
        ) : materialMode === "glass" ? (
          <meshPhysicalMaterial
            transmission={0.94}
            opacity={1}
            transparent
            roughness={0.05}
            metalness={0}
            ior={1.52}
            thickness={0.45}
            color={primaryColor === "#f0f9ff" ? "#ecfeff" : primaryColor}
            side={THREE.DoubleSide}
          />
        ) : (
          <meshPhysicalMaterial
            transmission={0.92}
            opacity={1}
            transparent
            roughness={0.07}
            metalness={0}
            ior={1.49}
            thickness={0.35}
            color="#f0f9ff"
            side={THREE.DoubleSide}
          />
        )}
      </mesh>

      {/* Threaded & Knurled Bottle Cap */}
      {capVisible && variant !== "bottom-cup" && (
        <group position={[0, capY, 0]}>
          <mesh castShadow receiveShadow>
            <cylinderGeometry args={[0.205, 0.212, 0.145, 36, 1, hasCapHole]} />
            <meshStandardMaterial
              color={capColor}
              roughness={0.38}
              metalness={0.06}
              side={THREE.DoubleSide}
            />
          </mesh>

          {!hasCapHole && (
            <mesh position={[0, variant === "top-funnel" ? -0.073 : 0.073, 0]}>
              <cylinderGeometry args={[0.195, 0.195, 0.012, 32]} />
              <meshStandardMaterial color={capColor} roughness={0.35} />
            </mesh>
          )}

          {hasCapHole && (
            <mesh
              position={[0, variant === "top-funnel" ? -0.072 : 0.072, 0]}
              rotation={[Math.PI / 2, 0, 0]}
            >
              <torusGeometry args={[0.12, 0.075, 10, 28]} />
              <meshStandardMaterial color={capColor} roughness={0.42} />
            </mesh>
          )}

          {/* Cap vertical knurling ribs */}
          {CAP_KNURL_INDICES.map((i) => {
            const angle = (i / CAP_KNURL_INDICES.length) * Math.PI * 2;
            return (
              <mesh
                key={i}
                position={[
                  Math.cos(angle) * 0.206,
                  0,
                  Math.sin(angle) * 0.206,
                ]}
                rotation={[0, -angle, 0]}
              >
                <boxGeometry args={[0.014, 0.115, 0.014]} />
                <meshStandardMaterial color={capColor} roughness={0.45} />
              </mesh>
            );
          })}
        </group>
      )}

      {/* Glowing AR Cut-Line Ring */}
      {showCutLine && (
        <mesh
          ref={cutRingRef}
          position={[0, 0.18, 0]}
          rotation={[Math.PI / 2, 0, 0]}
        >
          <torusGeometry args={[0.525, 0.014, 14, 64]} />
          <meshStandardMaterial
            color="#22d3ee"
            emissive="#10b981"
            emissiveIntensity={1.8}
            toneMapped={false}
          />
        </mesh>
      )}
    </group>
  );
}
