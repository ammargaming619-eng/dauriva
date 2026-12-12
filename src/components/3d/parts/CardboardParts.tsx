"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { getCardboardTextures } from "@/utils/proceduralTextures";

interface CardboardPanelProps {
  width: number;
  height: number;
  depth?: number;
  topWidth?: number;
  color?: string;
  position?: [number, number, number];
  rotation?: [number, number, number];
}

export function CardboardPanel({
  width,
  height,
  depth = 0.06,
  topWidth,
  color = "#FFFFFF",
  position = [0, 0, 0],
  rotation = [0, 0, 0],
}: CardboardPanelProps) {
  const textures = useMemo(() => getCardboardTextures(), []);

  const geometry = useMemo(() => {
    const hw = width / 2;
    const thw = (topWidth ?? width) / 2;
    const hh = height / 2;
    const shape = new THREE.Shape();
    shape.moveTo(-hw, -hh);
    shape.lineTo(hw, -hh);
    shape.lineTo(thw, hh);
    shape.lineTo(-thw, hh);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 2,
    });
    geo.translate(0, 0, -depth / 2);
    geo.computeVertexNormals();
    return geo;
  }, [depth, height, topWidth, width]);

  return (
    <mesh
      geometry={geometry}
      position={position}
      rotation={rotation}
      castShadow
      receiveShadow
    >
      <meshStandardMaterial
        color={color}
        map={textures?.map ?? null}
        bumpMap={textures?.bumpMap ?? null}
        bumpScale={0.018}
        roughness={0.86}
        metalness={0.02}
      />
    </mesh>
  );
}

interface CardboardSlottedDividerProps {
  width: number;
  height: number;
  slotCount?: 1 | 2;
  slotFromTop?: boolean;
  depth?: number;
  color?: string;
  position?: [number, number, number];
  rotation?: [number, number, number];
}

export function CardboardSlottedDivider({
  width,
  height,
  slotCount = 1,
  slotFromTop = true,
  depth = 0.06,
  color = "#FFFFFF",
  position = [0, 0, 0],
  rotation = [0, 0, 0],
}: CardboardSlottedDividerProps) {
  const textures = useMemo(() => getCardboardTextures(), []);

  const geometry = useMemo(() => {
    const hw = width / 2;
    const hh = height / 2;
    const slotHalfW = 0.036;
    const shape = new THREE.Shape();

    if (slotFromTop) {
      shape.moveTo(-hw, -hh);
      shape.lineTo(hw, -hh);
      shape.lineTo(hw, hh);
      const xPositions =
        slotCount === 2 ? [width * 0.22, -width * 0.22] : [0];
      for (const sx of xPositions) {
        shape.lineTo(sx + slotHalfW, hh);
        shape.lineTo(sx + slotHalfW, 0);
        shape.lineTo(sx - slotHalfW, 0);
        shape.lineTo(sx - slotHalfW, hh);
      }
      shape.lineTo(-hw, hh);
    } else {
      shape.moveTo(-hw, -hh);
      const xPositions =
        slotCount === 2 ? [-width * 0.22, width * 0.22] : [0];
      for (const sx of xPositions) {
        shape.lineTo(sx - slotHalfW, -hh);
        shape.lineTo(sx - slotHalfW, 0);
        shape.lineTo(sx + slotHalfW, 0);
        shape.lineTo(sx + slotHalfW, -hh);
      }
      shape.lineTo(hw, -hh);
      shape.lineTo(hw, hh);
      shape.lineTo(-hw, hh);
    }
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 2,
    });
    geo.translate(0, 0, -depth / 2);
    geo.computeVertexNormals();
    return geo;
  }, [depth, height, slotCount, slotFromTop, width]);

  return (
    <mesh
      geometry={geometry}
      position={position}
      rotation={rotation}
      castShadow
      receiveShadow
    >
      <meshStandardMaterial
        color={color}
        map={textures?.map ?? null}
        bumpMap={textures?.bumpMap ?? null}
        bumpScale={0.018}
        roughness={0.86}
        metalness={0.02}
      />
    </mesh>
  );
}

interface CardboardGeoBladeProps {
  height?: number;
  outerRadius?: number;
  innerRadius?: number;
  depth?: number;
  color?: string;
  position?: [number, number, number];
  rotation?: [number, number, number];
}

export function CardboardGeoBlade({
  height = 1.45,
  outerRadius = 0.62,
  innerRadius = 0.28,
  depth = 0.045,
  color = "#FFFFFF",
  position = [0, 0, 0],
  rotation = [0, 0, 0],
}: CardboardGeoBladeProps) {
  const textures = useMemo(() => getCardboardTextures(), []);

  const geometry = useMemo(() => {
    const hh = height / 2;
    const shape = new THREE.Shape();
    shape.moveTo(innerRadius, -hh);
    shape.lineTo(outerRadius * 0.72, -hh);
    shape.quadraticCurveTo(outerRadius * 1.08, 0, outerRadius * 0.66, hh);
    shape.lineTo(innerRadius, hh);
    shape.quadraticCurveTo(innerRadius * 0.88, 0, innerRadius, -hh);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.012,
      bevelSegments: 2,
    });
    geo.translate(0, 0, -depth / 2);
    geo.computeVertexNormals();
    return geo;
  }, [depth, height, innerRadius, outerRadius]);

  return (
    <mesh
      geometry={geometry}
      position={position}
      rotation={rotation}
      castShadow
      receiveShadow
    >
      <meshStandardMaterial
        color={color}
        map={textures?.map ?? null}
        bumpMap={textures?.bumpMap ?? null}
        bumpScale={0.016}
        roughness={0.84}
        metalness={0.03}
      />
    </mesh>
  );
}
