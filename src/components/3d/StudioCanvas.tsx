"use client";

import { Suspense, useEffect } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import {
  ContactShadows,
  Environment,
  Grid,
  Lightformer,
  OrbitControls,
} from "@react-three/drei";
import * as THREE from "three";
import { DynamicCraftAssembly } from "@/components/3d/assemblies/DynamicCraftAssembly";
import type {
  BaseModelSlug,
  CraftIdeaCategory,
  VisualVariant,
} from "@/lib/types";

const DEFAULT_CAMERA_POS = new THREE.Vector3(2.6, 1.85, 4.4);

interface StudioCanvasProps {
  activeStep: number;
  totalSteps: number;
  exploded: boolean;
  material: string;
  category: CraftIdeaCategory;
  craftTitle: string;
  baseModelSlug?: BaseModelSlug;
  visualVariant?: VisualVariant;
  autoSpin: boolean;
  zoomSignal: { factor: number; seq: number };
  resetSeq: number;
}

function CameraRigController({
  zoomSignal,
  resetSeq,
}: {
  zoomSignal: { factor: number; seq: number };
  resetSeq: number;
}) {
  const { camera } = useThree();

  useEffect(() => {
    if (zoomSignal.seq === 0) return;
    const currentLen = camera.position.length();
    if (currentLen <= 0.001) return;
    const nextLen = Math.max(2.2, Math.min(8.0, currentLen * zoomSignal.factor));
    camera.position.setLength(nextLen);
    camera.updateProjectionMatrix();
  }, [camera, zoomSignal]);

  useEffect(() => {
    if (resetSeq === 0) return;
    camera.position.copy(DEFAULT_CAMERA_POS);
    camera.lookAt(0, -0.25, 0);
    camera.updateProjectionMatrix();
  }, [camera, resetSeq]);

  return null;
}

export function StudioCanvas({
  activeStep,
  totalSteps,
  exploded,
  material,
  category,
  craftTitle,
  baseModelSlug,
  visualVariant,
  autoSpin,
  zoomSignal,
  resetSeq,
}: StudioCanvasProps) {
  return (
    <Canvas
      shadows
      dpr={[1, 1.75]}
      camera={{ position: [2.6, 1.85, 4.4], fov: 38, near: 0.1, far: 45 }}
      gl={{
        antialias: true,
        powerPreference: "high-performance",
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.1,
      }}
    >
      <color attach="background" args={["#0F172A"]} />
      <fog attach="fog" args={["#0F172A", 9, 18]} />

      <CameraRigController zoomSignal={zoomSignal} resetSeq={resetSeq} />

      {/* 100% Procedural GPU Studio Softbox HDRI (zero external network fetches) */}
      <Suspense fallback={null}>
        <Environment resolution={128} frames={1} environmentIntensity={0.88}>
          <Lightformer
            form="rect"
            intensity={3.2}
            color="#ffffff"
            position={[0, 5, 2]}
            rotation={[Math.PI / 2.2, 0, 0]}
            scale={[7, 3.5, 1]}
          />
          <Lightformer
            form="rect"
            intensity={2.4}
            color="#fff7ed"
            position={[5, 2.5, 4]}
            rotation={[0, -Math.PI / 3, 0]}
            scale={[4, 5, 1]}
          />
          <Lightformer
            form="rect"
            intensity={2.6}
            color="#bae6fd"
            position={[-5, 3, -4]}
            rotation={[0, Math.PI / 1.4, 0]}
            scale={[4.5, 5, 1]}
          />
          <Lightformer
            form="rect"
            intensity={1.6}
            color="#6ee7b7"
            position={[-2, 1.5, 5]}
            rotation={[0, 0, 0]}
            scale={[3.5, 2.5, 1]}
          />
          <Lightformer
            form="ring"
            intensity={0.9}
            color="#334155"
            position={[0, -4, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            scale={[9, 9, 1]}
          />
        </Environment>
      </Suspense>

      <ambientLight intensity={0.28} />
      <directionalLight
        position={[5, 8, 5]}
        intensity={1.2}
        color="#ffffff"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-near={1}
        shadow-camera-far={24}
        shadow-camera-left={-4}
        shadow-camera-right={4}
        shadow-camera-top={4}
        shadow-camera-bottom={-4}
        shadow-bias={-0.0004}
      />
      <directionalLight
        position={[-4, 5, -5]}
        intensity={0.5}
        color="#bae6fd"
      />

      <DynamicCraftAssembly
        activeStep={activeStep}
        totalSteps={totalSteps}
        exploded={exploded}
        material={material}
        category={category}
        craftTitle={craftTitle}
        baseModelSlug={baseModelSlug}
        visualVariant={visualVariant}
      />

      <Grid
        position={[0, -1.36, 0]}
        args={[14, 14]}
        cellSize={0.55}
        cellThickness={0.65}
        cellColor="#1e293b"
        sectionSize={2.2}
        sectionThickness={1.0}
        sectionColor="#334155"
        fadeDistance={12}
        fadeStrength={1.8}
      />

      <ContactShadows
        position={[0, -1.35, 0]}
        opacity={0.55}
        scale={8}
        blur={2.4}
        far={4}
        resolution={256}
        color="#020617"
      />

      <OrbitControls
        makeDefault
        enableDamping
        dampingFactor={0.06}
        enablePan={false}
        autoRotate={autoSpin}
        autoRotateSpeed={1.6}
        minDistance={2.2}
        maxDistance={8}
        maxPolarAngle={Math.PI / 2 - 0.05}
      />
    </Canvas>
  );
}
