"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { CanParts } from "@/components/3d/parts/CanParts";
import { CardboardGeoBlade } from "@/components/3d/parts/CardboardParts";
import {
  JuteTwineWrap,
  LedBulbMesh,
} from "@/components/3d/parts/CraftAccessories";
import { PetBottleParts } from "@/components/3d/parts/PetBottleParts";
import type { CraftAssemblyProps } from "@/components/3d/assemblies/types";

const BLADE_ANGLES = Array.from({ length: 12 }, (_, i) => (i / 12) * Math.PI * 2);

export function LampVaseAssembly({
  activeStep,
  exploded,
  material,
  craftTitle,
  visualVariant,
}: CraftAssemblyProps) {
  const baseRef = useRef<THREE.Group>(null);
  const bladesRef = useRef<THREE.Group>(null);
  const topRingRef = useRef<THREE.Group>(null);
  const bulbRef = useRef<THREE.Group>(null);

  const m = material.toLowerCase();
  const titleLower = craftTitle.toLowerCase();
  const isCardboard = m.includes("kardus") || m.includes("karton");
  const isCan = m.includes("kaleng") || m.includes("aluminium");
  const isGlass = m.includes("kaca");
  const isVase = titleLower.includes("vas") && visualVariant?.style_mode !== "glow_lamp";
  const isLamp =
    !isVase ||
    titleLower.includes("lampu") ||
    titleLower.includes("lampion") ||
    visualVariant?.style_mode === "glow_lamp";

  const accentColor = visualVariant?.primary_color ?? "#10B981";
  const isPainted = visualVariant?.style_mode === "painted_decor";

  const petalGeo = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(0, -0.62);
    shape.quadraticCurveTo(0.22, -0.1, 0.14, 0.62);
    shape.lineTo(0, 0.72);
    shape.lineTo(-0.14, 0.62);
    shape.quadraticCurveTo(-0.22, -0.1, 0, -0.62);
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.022,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 2,
    });
    geo.computeVertexNormals();
    return geo;
  }, []);

  useFrame((_, delta) => {
    const speed = Math.min(1, delta * 7);

    if (baseRef.current) {
      baseRef.current.position.y = THREE.MathUtils.lerp(
        baseRef.current.position.y,
        exploded ? -1.24 : -1.16,
        speed
      );
    }

    if (bladesRef.current) {
      const showBlades = activeStep >= 2 || exploded;
      bladesRef.current.scale.setScalar(
        THREE.MathUtils.lerp(
          bladesRef.current.scale.x,
          showBlades ? 1 : 0.001,
          speed
        )
      );
      bladesRef.current.position.y = THREE.MathUtils.lerp(
        bladesRef.current.position.y,
        exploded ? 0.05 : -0.32,
        speed
      );
    }

    if (topRingRef.current) {
      const showRing = activeStep >= 3 || exploded;
      topRingRef.current.scale.setScalar(
        THREE.MathUtils.lerp(
          topRingRef.current.scale.x,
          showRing ? 1 : 0.001,
          speed
        )
      );
      topRingRef.current.position.y = THREE.MathUtils.lerp(
        topRingRef.current.position.y,
        exploded ? 0.85 : 0.42,
        speed
      );
    }

    if (bulbRef.current) {
      const showBulb = activeStep >= 3 || exploded;
      bulbRef.current.scale.setScalar(
        THREE.MathUtils.lerp(
          bulbRef.current.scale.x,
          showBulb ? 1 : 0.001,
          speed
        )
      );
      bulbRef.current.position.y = THREE.MathUtils.lerp(
        bulbRef.current.position.y,
        exploded ? 0.45 : -0.52,
        speed
      );
    }
  });

  const bulbLit = activeStep >= 4 || exploded;

  return (
    <group>
      {/* Lamp / Vase Base Disc */}
      <group ref={baseRef} position={[0, -1.16, 0]}>
        <mesh castShadow receiveShadow>
          <cylinderGeometry args={[0.56, 0.62, 0.14, 48]} />
          <meshStandardMaterial
            color={isCardboard ? "#C19A6B" : "#1e293b"}
            roughness={0.55}
            metalness={isCan ? 0.6 : 0.15}
          />
        </mesh>
      </group>

      {/* Main Sculptural Shade / Vessel */}
      <group ref={bladesRef} position={[0, -0.32, 0]}>
        {isCardboard ? (
          BLADE_ANGLES.map((angle, i) => (
            <group
              key={i}
              rotation={[0, angle, 0]}
              position={[
                Math.cos(angle) * (exploded ? 0.2 : 0),
                0,
                -Math.sin(angle) * (exploded ? 0.2 : 0),
              ]}
            >
              <CardboardGeoBlade
                height={1.48}
                outerRadius={0.68}
                innerRadius={0.28}
                color={isPainted ? accentColor : "#FFFFFF"}
              />
            </group>
          ))
        ) : isCan ? (
          <group>
            <CanParts
              topOpen
              paintedColor={isPainted ? accentColor : "#1e293b"}
              scale={1.32}
              position={[0, -0.04, 0]}
            />
            {/* Glowing Perforated Pattern Ring */}
            {BLADE_ANGLES.map((angle, i) => (
              <mesh
                key={i}
                position={[
                  Math.cos(angle) * 0.61,
                  (i % 2 === 0 ? 0.14 : -0.14),
                  Math.sin(angle) * 0.61,
                ]}
              >
                <sphereGeometry args={[0.042, 12, 12]} />
                <meshStandardMaterial
                  color="#fef3c7"
                  emissive="#fbbf24"
                  emissiveIntensity={bulbLit ? 2.4 : 0.15}
                  toneMapped={false}
                />
              </mesh>
            ))}
          </group>
        ) : (
          <group>
            <PetBottleParts
              variant="bottom-cup"
              materialMode={isGlass ? "glass" : isPainted ? "painted" : "pet"}
              primaryColor={accentColor}
              scale={1.08}
              position={[0, 0.12, 0]}
            />
            {BLADE_ANGLES.slice(0, 8).map((angle, i) => {
              const stepAngle = (i / 8) * Math.PI * 2;
              return (
                <group
                  key={i}
                  rotation={[0, stepAngle, 0]}
                  position={[
                    Math.sin(stepAngle) * (exploded ? 0.68 : 0.5),
                    0.02,
                    Math.cos(stepAngle) * (exploded ? 0.68 : 0.5),
                  ]}
                >
                  <mesh geometry={petalGeo} rotation={[0.14, 0, 0]} castShadow>
                    {isGlass || !isPainted ? (
                      <meshPhysicalMaterial
                        transmission={0.88}
                        transparent
                        opacity={1}
                        roughness={0.08}
                        ior={1.49}
                        thickness={0.25}
                        color={isGlass ? "#e0f2fe" : "#f0f9ff"}
                      />
                    ) : (
                      <meshStandardMaterial color={accentColor} roughness={0.35} />
                    )}
                  </mesh>
                </group>
              );
            })}
          </group>
        )}
      </group>

      {/* Upper Support Ring + Decorative Jute Twine */}
      <group ref={topRingRef} position={[0, 0.42, 0]} scale={0.001}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <torusGeometry args={[0.42, 0.032, 14, 48]} />
          <meshStandardMaterial
            color={isCardboard ? "#A47B4E" : accentColor}
            roughness={0.48}
          />
        </mesh>
        <JuteTwineWrap radius={0.445} coils={2} position={[0, -0.02, 0]} />
      </group>

      {/* Warm Internal LED Core */}
      {isLamp && (
        <group ref={bulbRef} position={[0, -0.52, 0]} scale={0.001}>
          <LedBulbMesh
            active={bulbLit}
            intensity={bulbLit ? 2.2 : 0.25}
          />
        </group>
      )}
    </group>
  );
}
