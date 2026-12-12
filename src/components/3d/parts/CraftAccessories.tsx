"use client";

import { useMemo } from "react";
import * as THREE from "three";
import {
  getFabricWickTextures,
  getSoilTextures,
} from "@/utils/proceduralTextures";

const LEAF_CONFIGS = [
  { angle: 0.25, tilt: 0.65, scale: 1.0, heightOffset: 0.14, color: "#22c55e" },
  { angle: 1.5, tilt: 0.58, scale: 0.92, heightOffset: 0.19, color: "#15803d" },
  { angle: 2.75, tilt: 0.68, scale: 0.98, heightOffset: 0.15, color: "#22c55e" },
  { angle: 4.05, tilt: 0.56, scale: 0.88, heightOffset: 0.21, color: "#16a34a" },
  { angle: 5.25, tilt: 0.64, scale: 0.95, heightOffset: 0.17, color: "#15803d" },
] as const;

export function WickMesh({
  position = [0, 0, 0],
  scale = 1,
}: {
  position?: [number, number, number];
  scale?: number;
}) {
  const wickTextures = useMemo(() => getFabricWickTextures(), []);

  const wickGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.12, 0),
      new THREE.Vector3(0.02, -0.06, 0.01),
      new THREE.Vector3(-0.035, -0.26, 0.025),
      new THREE.Vector3(0.04, -0.48, -0.02),
      new THREE.Vector3(0.08, -0.66, 0.04),
    ]);
    const geo = new THREE.TubeGeometry(curve, 32, 0.034, 12, false);
    geo.computeVertexNormals();
    return geo;
  }, []);

  return (
    <mesh
      geometry={wickGeo}
      position={position}
      scale={scale}
      castShadow
      receiveShadow
    >
      <meshStandardMaterial
        color="#F8F5EE"
        map={wickTextures?.map ?? null}
        bumpMap={wickTextures?.bumpMap ?? null}
        bumpScale={0.022}
        roughness={0.92}
      />
    </mesh>
  );
}

export function WaterMesh({
  radius = 0.445,
  height = 0.5,
  position = [0, -0.62, 0],
}: {
  radius?: number;
  height?: number;
  position?: [number, number, number];
}) {
  return (
    <group position={position}>
      <mesh receiveShadow>
        <cylinderGeometry args={[radius, radius * 0.96, height, 48]} />
        <meshPhysicalMaterial
          transmission={0.85}
          opacity={1}
          transparent
          roughness={0.08}
          metalness={0}
          ior={1.33}
          thickness={0.42}
          color="#bae6fd"
        />
      </mesh>
      <mesh
        position={[0, height / 2 - 0.008, 0]}
        rotation={[Math.PI / 2, 0, 0]}
      >
        <ringGeometry args={[0.04, radius * 0.96, 48]} />
        <meshStandardMaterial
          color="#e0f2fe"
          transparent
          opacity={0.42}
          roughness={0.12}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
}

export function PlantSeedlingMesh({
  position = [0, 0, 0],
  scale = 1,
}: {
  position?: [number, number, number];
  scale?: number;
}) {
  const soilTextures = useMemo(() => getSoilTextures(), []);

  const { soilGeo, stemGeo, leafGeo } = useMemo(() => {
    // Displaced organic soil mound
    const mound = new THREE.SphereGeometry(0.41, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.56);
    const posAttr = mound.attributes.position;
    if (posAttr) {
      for (let i = 0; i < posAttr.count; i++) {
        const vx = posAttr.getX(i);
        const vy = posAttr.getY(i);
        const vz = posAttr.getZ(i);
        const lump =
          Math.sin(vx * 14 + vz * 11) * 0.024 +
          Math.cos(vz * 17 - vx * 9) * 0.018;
        posAttr.setXYZ(i, vx * 1.0, vy * 0.56 + lump, vz * 1.0);
      }
    }
    mound.computeVertexNormals();

    // Gently arched main stem
    const stemCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.12, 0),
      new THREE.Vector3(0.015, 0.28, 0.01),
      new THREE.Vector3(-0.01, 0.44, -0.01),
      new THREE.Vector3(0.005, 0.56, 0.005),
    ]);
    const stem = new THREE.TubeGeometry(stemCurve, 20, 0.024, 10, false);
    stem.computeVertexNormals();

    // Sculpted pointed leaf blade
    const leafShape = new THREE.Shape();
    leafShape.moveTo(0, 0);
    leafShape.quadraticCurveTo(0.14, 0.11, 0.11, 0.27);
    leafShape.quadraticCurveTo(0.05, 0.36, 0, 0.41);
    leafShape.quadraticCurveTo(-0.05, 0.36, -0.11, 0.27);
    leafShape.quadraticCurveTo(-0.14, 0.11, 0, 0);

    const extrudedLeaf = new THREE.ExtrudeGeometry(leafShape, {
      depth: 0.014,
      bevelEnabled: true,
      bevelThickness: 0.006,
      bevelSize: 0.006,
      bevelSegments: 2,
    });
    extrudedLeaf.rotateX(-Math.PI / 2);
    extrudedLeaf.computeVertexNormals();

    return { soilGeo: mound, stemGeo: stem, leafGeo: extrudedLeaf };
  }, []);

  return (
    <group position={position} scale={scale}>
      <mesh geometry={soilGeo} castShadow receiveShadow>
        <meshStandardMaterial
          color="#FFFFFF"
          map={soilTextures?.map ?? null}
          bumpMap={soilTextures?.bumpMap ?? null}
          bumpScale={0.032}
          roughness={0.94}
          metalness={0.02}
        />
      </mesh>

      <mesh geometry={stemGeo} castShadow>
        <meshStandardMaterial color="#15803d" roughness={0.45} />
      </mesh>

      {LEAF_CONFIGS.map((leaf, idx) => (
        <group
          key={idx}
          position={[0, 0.28 + leaf.heightOffset, 0]}
          rotation={[0, leaf.angle, 0]}
          scale={leaf.scale}
        >
          <mesh
            geometry={leafGeo}
            rotation={[leaf.tilt, 0, 0]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial
              color={leaf.color}
              roughness={0.35}
              metalness={0.04}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export function LedBulbMesh({
  position = [0, 0, 0],
  active = true,
  intensity = 1.5,
}: {
  position?: [number, number, number];
  active?: boolean;
  intensity?: number;
}) {
  return (
    <group position={position}>
      {/* Socket base */}
      <mesh position={[0, -0.16, 0]} castShadow>
        <cylinderGeometry args={[0.09, 0.11, 0.14, 24]} />
        <meshStandardMaterial
          color="#475569"
          metalness={0.78}
          roughness={0.32}
        />
      </mesh>
      {/* Warm LED bulb dome */}
      <mesh position={[0, 0.02, 0]}>
        <sphereGeometry args={[0.16, 28, 28]} />
        <meshStandardMaterial
          color={active ? "#fef3c7" : "#cbd5e1"}
          emissive={active ? "#fbbf24" : "#000000"}
          emissiveIntensity={active ? 2.2 : 0}
          roughness={0.22}
          toneMapped={!active}
        />
      </mesh>
      {active && (
        <pointLight
          position={[0, 0.04, 0]}
          color="#fde68a"
          intensity={intensity}
          distance={4.2}
          decay={2}
        />
      )}
    </group>
  );
}

export function JuteTwineWrap({
  radius = 0.5,
  coils = 3,
  position = [0, 0, 0],
  color = "#C8A377",
}: {
  radius?: number;
  coils?: number;
  position?: [number, number, number];
  color?: string;
}) {
  const twineTextures = useMemo(() => getFabricWickTextures(), []);
  const coilIndices = useMemo(
    () => Array.from({ length: coils }, (_, i) => i),
    [coils]
  );

  return (
    <group position={position}>
      {coilIndices.map((i) => {
        const y = (i - (coils - 1) / 2) * 0.036;
        return (
          <mesh
            key={i}
            position={[0, y, 0]}
            rotation={[Math.PI / 2, 0, 0]}
            castShadow
          >
            <torusGeometry args={[radius, 0.019, 12, 48]} />
            <meshStandardMaterial
              color={color}
              map={twineTextures?.map ?? null}
              bumpMap={twineTextures?.bumpMap ?? null}
              bumpScale={0.024}
              roughness={0.88}
            />
          </mesh>
        );
      })}
    </group>
  );
}

export function CraftLabelBadge({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  color = "#15803d",
}: {
  position?: [number, number, number];
  rotation?: [number, number, number];
  color?: string;
}) {
  return (
    <group position={position} rotation={rotation}>
      <mesh castShadow>
        <boxGeometry args={[0.42, 0.16, 0.022]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.45} />
      </mesh>
      <mesh position={[-0.13, 0, 0.014]}>
        <circleGeometry args={[0.035, 20]} />
        <meshStandardMaterial color={color} roughness={0.4} />
      </mesh>
      <mesh position={[0.04, 0.02, 0.013]}>
        <boxGeometry args={[0.2, 0.022, 0.006]} />
        <meshStandardMaterial color="#334155" roughness={0.5} />
      </mesh>
      <mesh position={[0.02, -0.028, 0.013]}>
        <boxGeometry args={[0.15, 0.018, 0.006]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.5} />
      </mesh>
    </group>
  );
}
