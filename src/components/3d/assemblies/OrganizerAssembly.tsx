"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { CanParts } from "@/components/3d/parts/CanParts";
import {
  CardboardPanel,
  CardboardSlottedDivider,
} from "@/components/3d/parts/CardboardParts";
import {
  CraftLabelBadge,
  JuteTwineWrap,
} from "@/components/3d/parts/CraftAccessories";
import { PetBottleParts } from "@/components/3d/parts/PetBottleParts";
import type { CraftAssemblyProps } from "@/components/3d/assemblies/types";

export function OrganizerAssembly({
  activeStep,
  exploded,
  material,
  visualVariant,
}: CraftAssemblyProps) {
  const baseRef = useRef<THREE.Group>(null);
  const compLeftRef = useRef<THREE.Group>(null);
  const compCenterRef = useRef<THREE.Group>(null);
  const compRightRef = useRef<THREE.Group>(null);
  const dividerRef = useRef<THREE.Group>(null);
  const itemsRef = useRef<THREE.Group>(null);

  const m = material.toLowerCase();
  const isCardboard = m.includes("kardus") || m.includes("karton");
  const isCan = m.includes("kaleng") || m.includes("aluminium");
  const isPainted = visualVariant?.style_mode === "painted_decor";
  const accentColor = visualVariant?.primary_color ?? "#15803D";
  const showAccessories = visualVariant?.show_accessories ?? true;

  useFrame((_, delta) => {
    const speed = Math.min(1, delta * 7);

    if (baseRef.current) {
      baseRef.current.position.y = THREE.MathUtils.lerp(
        baseRef.current.position.y,
        exploded ? -1.16 : -1.08,
        speed
      );
    }

    if (compLeftRef.current) {
      const show = activeStep >= 2 || exploded;
      compLeftRef.current.scale.setScalar(
        THREE.MathUtils.lerp(
          compLeftRef.current.scale.x,
          show ? 1 : 0.001,
          speed
        )
      );
      compLeftRef.current.position.set(
        THREE.MathUtils.lerp(
          compLeftRef.current.position.x,
          exploded ? -0.95 : -0.62,
          speed
        ),
        THREE.MathUtils.lerp(
          compLeftRef.current.position.y,
          exploded ? 0.1 : -0.35,
          speed
        ),
        0
      );
    }

    if (compCenterRef.current) {
      const show = activeStep >= 1 || exploded;
      compCenterRef.current.scale.setScalar(
        THREE.MathUtils.lerp(
          compCenterRef.current.scale.x,
          show ? 1 : 0.001,
          speed
        )
      );
      compCenterRef.current.position.y = THREE.MathUtils.lerp(
        compCenterRef.current.position.y,
        exploded ? 0.25 : -0.22,
        speed
      );
    }

    if (compRightRef.current) {
      const show = activeStep >= 2 || exploded;
      compRightRef.current.scale.setScalar(
        THREE.MathUtils.lerp(
          compRightRef.current.scale.x,
          show ? 1 : 0.001,
          speed
        )
      );
      compRightRef.current.position.set(
        THREE.MathUtils.lerp(
          compRightRef.current.position.x,
          exploded ? 0.95 : 0.62,
          speed
        ),
        THREE.MathUtils.lerp(
          compRightRef.current.position.y,
          exploded ? 0.05 : -0.45,
          speed
        ),
        0
      );
    }

    if (dividerRef.current) {
      const show = activeStep >= 3 || exploded;
      dividerRef.current.scale.setScalar(
        THREE.MathUtils.lerp(
          dividerRef.current.scale.x,
          show ? 1 : 0.001,
          speed
        )
      );
      dividerRef.current.position.y = THREE.MathUtils.lerp(
        dividerRef.current.position.y,
        exploded ? 0.65 : -0.32,
        speed
      );
    }

    if (itemsRef.current) {
      const show = showAccessories && (activeStep >= 4 || exploded);
      itemsRef.current.scale.setScalar(
        THREE.MathUtils.lerp(itemsRef.current.scale.x, show ? 1 : 0.001, speed)
      );
      itemsRef.current.position.y = THREE.MathUtils.lerp(
        itemsRef.current.position.y,
        exploded ? 1.05 : 0.22,
        speed
      );
    }
  });

  if (isCardboard) {
    return (
      <group>
        {/* Cardboard Base Tray */}
        <group ref={baseRef} position={[0, -1.08, 0]}>
          <CardboardPanel
            width={1.95}
            height={1.25}
            depth={0.07}
            rotation={[Math.PI / 2, 0, 0]}
            color={isPainted ? accentColor : "#FFFFFF"}
          />
          {showAccessories && (
            <CraftLabelBadge
              position={[0, 0.08, 0.63]}
              color={accentColor}
            />
          )}
        </group>

        {/* Back Tall Wall */}
        <group ref={compCenterRef} position={[0, -0.22, 0]}>
          <CardboardPanel
            width={1.95}
            height={1.28}
            position={[0, -0.18, -0.58]}
            color={isPainted ? accentColor : "#FFFFFF"}
          />
        </group>

        {/* Left Side Trapezoid Wall */}
        <group ref={compLeftRef} position={[-0.62, -0.35, 0]}>
          <CardboardPanel
            width={1.22}
            height={1.08}
            topWidth={0.96}
            position={[-0.31, -0.18, 0]}
            rotation={[0, Math.PI / 2, 0]}
            color={isPainted ? accentColor : "#FFFFFF"}
          />
        </group>

        {/* Right Side Trapezoid Wall */}
        <group ref={compRightRef} position={[0.62, -0.45, 0]}>
          <CardboardPanel
            width={1.22}
            height={1.08}
            topWidth={0.96}
            position={[0.31, -0.08, 0]}
            rotation={[0, Math.PI / 2, 0]}
            color={isPainted ? accentColor : "#FFFFFF"}
          />
        </group>

        {/* Front Rim + Interlocking Slotted Dividers */}
        <group ref={dividerRef} position={[0, -0.32, 0]}>
          <CardboardPanel
            width={1.95}
            height={0.62}
            position={[0, -0.42, 0.58]}
            color={isPainted ? accentColor : "#FFFFFF"}
          />
          <CardboardSlottedDivider
            width={1.14}
            height={0.88}
            slotCount={1}
            slotFromTop
            position={[-0.32, -0.26, 0]}
            rotation={[0, Math.PI / 2, 0]}
          />
          <CardboardSlottedDivider
            width={1.82}
            height={0.82}
            slotCount={2}
            slotFromTop={false}
            position={[0, -0.28, 0]}
          />
        </group>

        {/* Procedural Pens & Ruler */}
        <group ref={itemsRef} position={[0, 0.22, 0]} scale={0.001}>
          <mesh position={[-0.58, 0.14, -0.18]} rotation={[0.08, 0, -0.12]} castShadow>
            <cylinderGeometry args={[0.042, 0.042, 1.15, 16]} />
            <meshStandardMaterial color="#10b981" roughness={0.38} />
          </mesh>
          <mesh position={[0.02, 0.22, -0.22]} rotation={[-0.08, 0, 0.08]} castShadow>
            <cylinderGeometry args={[0.042, 0.042, 1.24, 16]} />
            <meshStandardMaterial color="#f59e0b" roughness={0.38} />
          </mesh>
          <mesh position={[0.56, 0.18, 0.1]} rotation={[0.05, 0.2, 0.1]} castShadow>
            <boxGeometry args={[0.16, 1.12, 0.032]} />
            <meshStandardMaterial color="#38bdf8" roughness={0.4} />
          </mesh>
        </group>
      </group>
    );
  }

  return (
    <group>
      {/* Sturdy Kraft Base Platform */}
      <group ref={baseRef} position={[0, -1.08, 0]}>
        <CardboardPanel
          width={2.25}
          height={1.15}
          depth={0.08}
          rotation={[Math.PI / 2, 0, 0]}
          color="#FFFFFF"
        />
        {showAccessories && (
          <CraftLabelBadge position={[0, 0.08, 0.58]} color={accentColor} />
        )}
      </group>

      {/* Center Tall Compartment */}
      <group ref={compCenterRef} position={[0, -0.22, 0]}>
        {isCan ? (
          <CanParts
            topOpen
            paintedColor={isPainted ? accentColor : "#15803D"}
            scale={[0.88, 1.15, 0.88]}
            position={[0, -0.15, 0]}
          />
        ) : (
          <PetBottleParts
            variant="bottom-cup"
            materialMode={isPainted ? "painted" : "pet"}
            primaryColor={accentColor}
            scale={[0.84, 1.05, 0.84]}
            position={[0, 0.1, 0]}
          />
        )}
      </group>

      {/* Left Medium Compartment */}
      <group ref={compLeftRef} position={[-0.62, -0.35, 0]} scale={0.001}>
        {isCan ? (
          <CanParts
            topOpen
            paintedColor={isPainted ? accentColor : null}
            scale={[0.78, 0.94, 0.78]}
            position={[0, -0.14, 0.06]}
          />
        ) : (
          <PetBottleParts
            variant="bottom-cup"
            materialMode={isPainted ? "painted" : "pet"}
            primaryColor={accentColor}
            scale={[0.74, 0.88, 0.74]}
            position={[0, 0.08, 0.06]}
          />
        )}
      </group>

      {/* Right Shorter Compartment */}
      <group ref={compRightRef} position={[0.62, -0.45, 0]} scale={0.001}>
        {isCan ? (
          <CanParts
            topOpen
            paintedColor={isPainted ? accentColor : "#0284c7"}
            scale={[0.76, 0.78, 0.76]}
            position={[0, -0.13, 0.06]}
          />
        ) : (
          <PetBottleParts
            variant="bottom-cup"
            materialMode={isPainted ? "painted" : "pet"}
            primaryColor={accentColor}
            scale={[0.72, 0.74, 0.72]}
            position={[0, 0.06, 0.06]}
          />
        )}
      </group>

      {/* Decorative Jute Twine Collars */}
      <group ref={dividerRef} position={[0, -0.32, 0]} scale={0.001}>
        <JuteTwineWrap radius={0.43} coils={3} position={[0, 0.18, 0]} />
        <JuteTwineWrap radius={0.38} coils={2} position={[-0.62, -0.02, 0.06]} />
        <JuteTwineWrap radius={0.37} coils={2} position={[0.62, -0.22, 0.06]} />
      </group>

      {/* Procedural Pens & Pencils Inside Compartments */}
      <group ref={itemsRef} position={[0, 0.22, 0]} scale={0.001}>
        <mesh position={[-0.62, -0.02, 0.06]} rotation={[0.1, 0, -0.14]} castShadow>
          <cylinderGeometry args={[0.04, 0.04, 1.02, 16]} />
          <meshStandardMaterial color="#10b981" roughness={0.38} />
        </mesh>
        <mesh position={[0.05, 0.22, 0.02]} rotation={[-0.08, 0, 0.1]} castShadow>
          <cylinderGeometry args={[0.042, 0.042, 1.18, 16]} />
          <meshStandardMaterial color="#f59e0b" roughness={0.38} />
        </mesh>
        <mesh position={[-0.08, 0.18, -0.06]} rotation={[0.06, 0, -0.08]} castShadow>
          <cylinderGeometry args={[0.036, 0.036, 1.1, 16]} />
          <meshStandardMaterial color="#38bdf8" roughness={0.38} />
        </mesh>
        <mesh position={[0.62, -0.2, 0.08]} rotation={[-0.12, 0, 0.16]} castShadow>
          <cylinderGeometry args={[0.042, 0.042, 0.85, 16]} />
          <meshStandardMaterial color="#fb7185" roughness={0.38} />
        </mesh>
      </group>
    </group>
  );
}
