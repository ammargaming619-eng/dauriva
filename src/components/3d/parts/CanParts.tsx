"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { getBrushedMetalTexture } from "@/utils/proceduralTextures";

export interface CanPartsProps {
  topOpen?: boolean;
  paintedColor?: string | null;
  showPullTab?: boolean;
  showCutRimGlow?: boolean;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number | [number, number, number];
  radialSegments?: number;
}

const CAN_CLOSED_POINTS: THREE.Vector2[] = [
  new THREE.Vector2(0.0, -0.58),
  new THREE.Vector2(0.32, -0.58),
  new THREE.Vector2(0.39, -0.64),
  new THREE.Vector2(0.45, -0.56),
  new THREE.Vector2(0.455, 0.5),
  new THREE.Vector2(0.415, 0.6),
  new THREE.Vector2(0.435, 0.635),
  new THREE.Vector2(0.395, 0.64),
  new THREE.Vector2(0.365, 0.59),
  new THREE.Vector2(0.0, 0.59),
];

const CAN_OPEN_POINTS: THREE.Vector2[] = [
  new THREE.Vector2(0.0, -0.58),
  new THREE.Vector2(0.32, -0.58),
  new THREE.Vector2(0.39, -0.64),
  new THREE.Vector2(0.45, -0.56),
  new THREE.Vector2(0.455, 0.52),
  new THREE.Vector2(0.468, 0.56),
  new THREE.Vector2(0.435, 0.58),
  new THREE.Vector2(0.425, 0.54),
];

export function CanParts({
  topOpen = true,
  paintedColor = null,
  showPullTab = false,
  showCutRimGlow = false,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  radialSegments = 64,
}: CanPartsProps) {
  const brushedMetalTex = useMemo(() => getBrushedMetalTexture(), []);

  const canGeo = useMemo(() => {
    const pts = topOpen ? CAN_OPEN_POINTS : CAN_CLOSED_POINTS;
    const geo = new THREE.LatheGeometry(pts, radialSegments);
    geo.computeVertexNormals();
    return geo;
  }, [radialSegments, topOpen]);

  const resolvedScale: [number, number, number] = Array.isArray(scale)
    ? scale
    : [scale, scale, scale];

  return (
    <group position={position} rotation={rotation} scale={resolvedScale}>
      <mesh geometry={canGeo} castShadow receiveShadow>
        <meshStandardMaterial
          metalness={0.88}
          roughness={0.24}
          roughnessMap={brushedMetalTex}
          color="#e2e8f0"
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Optional painted exterior craft band */}
      {paintedColor && (
        <mesh position={[0, -0.04, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.459, 0.459, 0.88, 48, 1, true]} />
          <meshStandardMaterial
            color={paintedColor}
            roughness={0.38}
            metalness={0.18}
          />
        </mesh>
      )}

      {/* Metallic recessed pull-tab on closed top */}
      {!topOpen && showPullTab && (
        <group position={[0.04, 0.605, 0.02]}>
          <mesh position={[-0.02, 0, 0]} castShadow>
            <boxGeometry args={[0.16, 0.012, 0.085]} />
            <meshStandardMaterial
              color="#cbd5e1"
              metalness={0.92}
              roughness={0.2}
            />
          </mesh>
          <mesh position={[0.06, 0.008, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.04, 0.01, 10, 24]} />
            <meshStandardMaterial
              color="#f1f5f9"
              metalness={0.92}
              roughness={0.18}
            />
          </mesh>
        </group>
      )}

      {showCutRimGlow && (
        <mesh position={[0, 0.56, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.47, 0.013, 12, 64]} />
          <meshStandardMaterial
            color="#22d3ee"
            emissive="#10b981"
            emissiveIntensity={1.7}
            toneMapped={false}
          />
        </mesh>
      )}
    </group>
  );
}
