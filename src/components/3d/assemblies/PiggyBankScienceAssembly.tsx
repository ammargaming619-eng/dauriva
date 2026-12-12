"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { CanParts } from "@/components/3d/parts/CanParts";
import { CardboardPanel } from "@/components/3d/parts/CardboardParts";
import {
  CraftLabelBadge,
  JuteTwineWrap,
} from "@/components/3d/parts/CraftAccessories";
import { PetBottleParts } from "@/components/3d/parts/PetBottleParts";
import type { CraftAssemblyProps } from "@/components/3d/assemblies/types";

export function PiggyBankScienceAssembly({
  activeStep,
  exploded,
  material,
  visualVariant,
}: CraftAssemblyProps) {
  const standRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const windowRef = useRef<THREE.Group>(null);
  const topCapRef = useRef<THREE.Group>(null);
  const coinRef = useRef<THREE.Mesh>(null);

  const m = material.toLowerCase();
  const isCardboard = m.includes("kardus") || m.includes("karton");
  const isCan = m.includes("kaleng") || m.includes("aluminium");
  const isGlass = m.includes("kaca");
  const isPainted = visualVariant?.style_mode === "painted_decor";
  const accentColor = visualVariant?.primary_color ?? "#15803D";

  const slotCapGeo = useMemo(() => {
    const outerRadius = 0.48;
    const shape = new THREE.Shape();
    shape.absarc(0, 0, outerRadius, 0, Math.PI * 2, false);
    const slotHole = new THREE.Path();
    slotHole.moveTo(-0.18, -0.028);
    slotHole.lineTo(0.18, -0.028);
    slotHole.lineTo(0.18, 0.028);
    slotHole.lineTo(-0.18, 0.028);
    slotHole.closePath();
    shape.holes.push(slotHole);

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.06,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.012,
      bevelSegments: 2,
    });
    geo.rotateX(Math.PI / 2);
    geo.computeVertexNormals();
    return geo;
  }, []);

  useFrame((state, delta) => {
    const speed = Math.min(1, delta * 7);

    if (standRef.current) {
      standRef.current.position.y = THREE.MathUtils.lerp(
        standRef.current.position.y,
        exploded ? -1.24 : -1.16,
        speed
      );
    }

    if (bodyRef.current) {
      bodyRef.current.position.y = THREE.MathUtils.lerp(
        bodyRef.current.position.y,
        exploded ? -0.18 : -0.38,
        speed
      );
    }

    if (windowRef.current) {
      const show = activeStep >= 2 || exploded;
      windowRef.current.scale.setScalar(
        THREE.MathUtils.lerp(windowRef.current.scale.x, show ? 1 : 0.001, speed)
      );
      windowRef.current.position.z = THREE.MathUtils.lerp(
        windowRef.current.position.z,
        exploded ? 0.88 : 0.5,
        speed
      );
    }

    if (topCapRef.current) {
      const show = activeStep >= 3 || exploded;
      topCapRef.current.scale.setScalar(
        THREE.MathUtils.lerp(topCapRef.current.scale.x, show ? 1 : 0.001, speed)
      );
      topCapRef.current.position.y = THREE.MathUtils.lerp(
        topCapRef.current.position.y,
        exploded ? 0.72 : 0.25,
        speed
      );
    }

    if (coinRef.current) {
      const showCoin = activeStep >= 4 || exploded;
      coinRef.current.scale.setScalar(
        THREE.MathUtils.lerp(
          coinRef.current.scale.x,
          showCoin ? 1 : 0.001,
          speed
        )
      );
      const bob = Math.sin(state.clock.elapsedTime * 2.8) * 0.05;
      coinRef.current.position.y = THREE.MathUtils.lerp(
        coinRef.current.position.y,
        (exploded ? 1.12 : 0.56) + bob,
        speed
      );
      coinRef.current.rotation.y += delta * 1.4;
    }
  });

  return (
    <group>
      {/* Sturdy Base Stand */}
      <group ref={standRef} position={[0, -1.16, 0]}>
        <CardboardPanel
          width={1.25}
          height={1.15}
          depth={0.08}
          rotation={[Math.PI / 2, 0, 0]}
          color="#FFFFFF"
        />
      </group>

      {/* Main Vessel */}
      <group ref={bodyRef} position={[0, -0.38, 0]}>
        {isCardboard ? (
          <group>
            <CardboardPanel
              width={0.98}
              height={1.18}
              position={[0, -0.1, -0.46]}
              color={isPainted ? accentColor : "#FFFFFF"}
            />
            <CardboardPanel
              width={0.98}
              height={1.18}
              position={[0, -0.1, 0.46]}
              color={isPainted ? accentColor : "#FFFFFF"}
            />
            <CardboardPanel
              width={0.92}
              height={1.18}
              position={[-0.46, -0.1, 0]}
              rotation={[0, Math.PI / 2, 0]}
              color={isPainted ? accentColor : "#FFFFFF"}
            />
            <CardboardPanel
              width={0.92}
              height={1.18}
              position={[0.46, -0.1, 0]}
              rotation={[0, Math.PI / 2, 0]}
              color={isPainted ? accentColor : "#FFFFFF"}
            />
          </group>
        ) : isCan ? (
          <CanParts
            topOpen={false}
            paintedColor={isPainted ? accentColor : "#15803D"}
            showPullTab={false}
            scale={1.08}
            position={[0, -0.12, 0]}
          />
        ) : (
          <PetBottleParts
            variant="bottom-cup"
            materialMode={isGlass ? "glass" : isPainted ? "painted" : "pet"}
            primaryColor={accentColor}
            scale={1.05}
            position={[0, 0.14, 0]}
          />
        )}
      </group>

      {/* Level Indicator Window & Target Badge */}
      <group ref={windowRef} position={[0, -0.36, 0.5]} scale={0.001}>
        <mesh position={[0, 0.04, 0]} castShadow>
          <boxGeometry args={[0.26, 0.56, 0.025]} />
          <meshPhysicalMaterial
            transmission={0.86}
            transparent
            roughness={0.08}
            ior={1.48}
            thickness={0.12}
            color="#e0f2fe"
          />
        </mesh>
        <CraftLabelBadge position={[0, -0.36, 0.015]} color={accentColor} />
      </group>

      {/* Top Coin-Slot Cap + Twine Collar */}
      <group ref={topCapRef} position={[0, 0.25, 0]} scale={0.001}>
        <mesh geometry={slotCapGeo} castShadow receiveShadow>
          <meshStandardMaterial
            color={accentColor}
            roughness={0.38}
            metalness={0.14}
          />
        </mesh>
        <JuteTwineWrap radius={0.495} coils={2} position={[0, -0.06, 0]} />
      </group>

      {/* Floating Target Brass Coin */}
      <mesh
        ref={coinRef}
        position={[0, 0.56, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        scale={0.001}
        castShadow
      >
        <cylinderGeometry args={[0.14, 0.14, 0.024, 32]} />
        <meshStandardMaterial
          color="#fbbf24"
          metalness={0.85}
          roughness={0.22}
        />
      </mesh>
    </group>
  );
}
