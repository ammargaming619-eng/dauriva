"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { PetBottleParts } from "@/components/3d/parts/PetBottleParts";
import {
  CraftLabelBadge,
  JuteTwineWrap,
  PlantSeedlingMesh,
  WaterMesh,
  WickMesh,
} from "@/components/3d/parts/CraftAccessories";
import type { CraftAssemblyProps } from "@/components/3d/assemblies/types";

export function HydroponicAssembly({
  activeStep,
  exploded,
  material,
  visualVariant,
}: CraftAssemblyProps) {
  const fullGroupRef = useRef<THREE.Group>(null);
  const bottomGroupRef = useRef<THREE.Group>(null);
  const waterGroupRef = useRef<THREE.Group>(null);
  const funnelGroupRef = useRef<THREE.Group>(null);
  const wickGroupRef = useRef<THREE.Group>(null);
  const twineGroupRef = useRef<THREE.Group>(null);
  const plantGroupRef = useRef<THREE.Group>(null);

  const matLower = material.toLowerCase();
  const isGlass = matLower.includes("kaca");
  const isPainted = visualVariant?.style_mode === "painted_decor";
  const bottleMaterialMode = isGlass
    ? "glass"
    : isPainted
      ? "painted"
      : "pet";
  const primaryColor = visualVariant?.primary_color ?? "#f0f9ff";
  const showAccessories = visualVariant?.show_accessories ?? true;

  // Step 1 shows uncut full bottle with glowing AR cut-line (unless Exploded View)
  const isStep1Full = activeStep <= 1 && !exploded;

  useFrame((_, delta) => {
    const speed = Math.min(1, delta * 7);

    if (fullGroupRef.current) {
      const targetScale = isStep1Full ? 1 : 0.001;
      fullGroupRef.current.scale.setScalar(
        THREE.MathUtils.lerp(fullGroupRef.current.scale.x, targetScale, speed)
      );
      fullGroupRef.current.position.y = THREE.MathUtils.lerp(
        fullGroupRef.current.position.y,
        -0.36,
        speed
      );
    }

    if (bottomGroupRef.current) {
      const targetScale = isStep1Full ? 0.001 : 1;
      const targetY = exploded ? -0.44 : -0.36;
      bottomGroupRef.current.scale.setScalar(
        THREE.MathUtils.lerp(bottomGroupRef.current.scale.x, targetScale, speed)
      );
      bottomGroupRef.current.position.y = THREE.MathUtils.lerp(
        bottomGroupRef.current.position.y,
        targetY,
        speed
      );
    }

    if (waterGroupRef.current) {
      const showWater = activeStep >= 3 || exploded;
      const targetScaleY = showWater ? 1 : 0.001;
      const targetY = exploded ? -0.32 : -0.36;
      waterGroupRef.current.scale.set(
        THREE.MathUtils.lerp(
          waterGroupRef.current.scale.x,
          showWater ? 1 : 0.001,
          speed
        ),
        THREE.MathUtils.lerp(waterGroupRef.current.scale.y, targetScaleY, speed),
        THREE.MathUtils.lerp(
          waterGroupRef.current.scale.z,
          showWater ? 1 : 0.001,
          speed
        )
      );
      waterGroupRef.current.position.y = THREE.MathUtils.lerp(
        waterGroupRef.current.position.y,
        targetY,
        speed
      );
    }

    if (funnelGroupRef.current) {
      const showFunnel = !isStep1Full;
      const targetY = exploded
        ? 0.62
        : activeStep === 2
          ? 0.24
          : -0.27;
      funnelGroupRef.current.scale.setScalar(
        THREE.MathUtils.lerp(
          funnelGroupRef.current.scale.x,
          showFunnel ? 1 : 0.001,
          speed
        )
      );
      funnelGroupRef.current.position.y = THREE.MathUtils.lerp(
        funnelGroupRef.current.position.y,
        targetY,
        speed
      );
    }

    if (wickGroupRef.current) {
      const showWick = activeStep >= 2 || exploded;
      const targetY = exploded
        ? 0.02
        : activeStep === 2
          ? -0.28
          : -0.78;
      wickGroupRef.current.scale.setScalar(
        THREE.MathUtils.lerp(
          wickGroupRef.current.scale.x,
          showWick ? 1 : 0.001,
          speed
        )
      );
      wickGroupRef.current.position.y = THREE.MathUtils.lerp(
        wickGroupRef.current.position.y,
        targetY,
        speed
      );
    }

    if (twineGroupRef.current) {
      const showTwine = showAccessories && (activeStep >= 3 || exploded);
      const targetY = exploded ? -0.02 : -0.18;
      twineGroupRef.current.scale.setScalar(
        THREE.MathUtils.lerp(
          twineGroupRef.current.scale.x,
          showTwine ? 1 : 0.001,
          speed
        )
      );
      twineGroupRef.current.position.y = THREE.MathUtils.lerp(
        twineGroupRef.current.position.y,
        targetY,
        speed
      );
    }

    if (plantGroupRef.current) {
      const showPlant = activeStep >= 4 || exploded;
      const targetY = exploded ? 1.02 : -0.25;
      plantGroupRef.current.scale.setScalar(
        THREE.MathUtils.lerp(
          plantGroupRef.current.scale.x,
          showPlant ? 1 : 0.001,
          speed
        )
      );
      plantGroupRef.current.position.y = THREE.MathUtils.lerp(
        plantGroupRef.current.position.y,
        targetY,
        speed
      );
    }
  });

  return (
    <group>
      {/* Step 1: Full Uncut Bottle + Pulsing AR Cut-Line */}
      <group ref={fullGroupRef} position={[0, -0.36, 0]}>
        <PetBottleParts
          variant="full"
          materialMode={bottleMaterialMode}
          primaryColor={primaryColor}
          capColor="#15803D"
          showCutLine={isStep1Full}
        />
      </group>

      {/* Bottom Reservoir Cup */}
      <group ref={bottomGroupRef} position={[0, -0.36, 0]} scale={0.001}>
        <PetBottleParts
          variant="bottom-cup"
          materialMode={bottleMaterialMode}
          primaryColor={primaryColor}
        />
        {showAccessories && (
          <CraftLabelBadge position={[0, -0.46, 0.5]} color="#15803d" />
        )}
      </group>

      {/* Clear Water Inside Lower Cup */}
      <group ref={waterGroupRef} position={[0, -0.36, 0]} scale={0.001}>
        <WaterMesh radius={0.44} height={0.48} position={[0, -0.62, 0]} />
      </group>

      {/* Inverted Top Funnel + Perforated Cap */}
      <group ref={funnelGroupRef} position={[0, 0.24, 0]} scale={0.001}>
        <PetBottleParts
          variant="top-funnel"
          materialMode={bottleMaterialMode}
          primaryColor={primaryColor}
          capColor="#15803D"
          hasCapHole
        />
      </group>

      {/* Natural Woven Capillary Wick */}
      <group ref={wickGroupRef} position={[0, -0.28, 0]} scale={0.001}>
        <WickMesh />
      </group>

      {/* Decorative Jute Twine Collar */}
      <group ref={twineGroupRef} position={[0, -0.18, 0]} scale={0.001}>
        <JuteTwineWrap radius={0.515} coils={3} />
      </group>

      {/* Organic Soil Mound & Sculpted Leaves Seedling */}
      <group ref={plantGroupRef} position={[0, -0.25, 0]} scale={0.001}>
        <PlantSeedlingMesh />
      </group>
    </group>
  );
}
