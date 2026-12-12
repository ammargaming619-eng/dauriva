import * as THREE from "three";

export interface PairedProceduralTexture {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
}

const pairedTextureCache = new Map<string, PairedProceduralTexture>();
const singleTextureCache = new Map<string, THREE.CanvasTexture>();

function createSeededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createCanvasPair(size = 512): {
  colorCanvas: HTMLCanvasElement;
  colorCtx: CanvasRenderingContext2D;
  bumpCanvas: HTMLCanvasElement;
  bumpCtx: CanvasRenderingContext2D;
} | null {
  if (typeof document === "undefined") return null;
  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = size;
  colorCanvas.height = size;
  const colorCtx = colorCanvas.getContext("2d");

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bumpCtx = bumpCanvas.getContext("2d");

  if (!colorCtx || !bumpCtx) return null;
  return { colorCanvas, colorCtx, bumpCanvas, bumpCtx };
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  isColorMap: boolean,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  if (isColorMap) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

export function getCardboardTextures(): PairedProceduralTexture | null {
  const cacheKey = "cardboard_kraft_512";
  const cached = pairedTextureCache.get(cacheKey);
  if (cached) return cached;

  const pair = createCanvasPair(512);
  if (!pair) return null;

  const { colorCanvas, colorCtx, bumpCanvas, bumpCtx } = pair;
  const rand = createSeededRandom(4109);

  colorCtx.fillStyle = "#C19A6B";
  colorCtx.fillRect(0, 0, 512, 512);

  bumpCtx.fillStyle = "#808080";
  bumpCtx.fillRect(0, 0, 512, 512);

  // Corrugated vertical fluting ribs + tonal shadow stripes
  const fluteWave = 14;
  for (let x = 0; x < 512; x++) {
    const wave = Math.sin((x / 512) * Math.PI * 2 * fluteWave);
    const toneOffset = Math.round(wave * 9);
    colorCtx.fillStyle =
      toneOffset >= 0
        ? `rgba(222, 190, 145, ${0.06 + wave * 0.04})`
        : `rgba(92, 62, 34, ${0.05 + Math.abs(wave) * 0.04})`;
    colorCtx.fillRect(x, 0, 1, 512);

    const bumpVal = Math.max(0, Math.min(255, Math.round(128 + wave * 64)));
    bumpCtx.fillStyle = `rgb(${bumpVal},${bumpVal},${bumpVal})`;
    bumpCtx.fillRect(x, 0, 1, 512);
  }

  // Recycled paper fibers & cellulose flecks
  for (let i = 0; i < 2400; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const len = 3 + rand() * 11;
    const angle = rand() * Math.PI;
    const isLight = rand() > 0.48;

    colorCtx.strokeStyle = isLight
      ? `rgba(229, 200, 160, ${0.15 + rand() * 0.18})`
      : `rgba(118, 82, 48, ${0.12 + rand() * 0.16})`;
    colorCtx.lineWidth = 0.7 + rand() * 0.9;
    colorCtx.beginPath();
    colorCtx.moveTo(x, y);
    colorCtx.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len);
    colorCtx.stroke();

    bumpCtx.strokeStyle = isLight
      ? "rgba(185,185,185,0.22)"
      : "rgba(85,85,85,0.22)";
    bumpCtx.lineWidth = 0.8;
    bumpCtx.beginPath();
    bumpCtx.moveTo(x, y);
    bumpCtx.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len);
    bumpCtx.stroke();
  }

  // Tiny recycled pulp specks
  for (let i = 0; i < 420; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const r = 0.6 + rand() * 1.4;
    colorCtx.fillStyle =
      rand() > 0.35 ? "rgba(86, 56, 30, 0.25)" : "rgba(235, 214, 180, 0.28)";
    colorCtx.beginPath();
    colorCtx.arc(x, y, r, 0, Math.PI * 2);
    colorCtx.fill();
  }

  const result: PairedProceduralTexture = {
    map: finalizeTexture(colorCanvas, true, 1, 1),
    bumpMap: finalizeTexture(bumpCanvas, false, 1, 1),
  };
  pairedTextureCache.set(cacheKey, result);
  return result;
}

export function getSoilTextures(): PairedProceduralTexture | null {
  const cacheKey = "soil_organic_512";
  const cached = pairedTextureCache.get(cacheKey);
  if (cached) return cached;

  const pair = createCanvasPair(512);
  if (!pair) return null;

  const { colorCanvas, colorCtx, bumpCanvas, bumpCtx } = pair;
  const rand = createSeededRandom(8217);

  colorCtx.fillStyle = "#3B2618";
  colorCtx.fillRect(0, 0, 512, 512);

  bumpCtx.fillStyle = "#707070";
  bumpCtx.fillRect(0, 0, 512, 512);

  const soilPalette = [
    "#26170E",
    "#3B2618",
    "#4E3524",
    "#322014",
    "#5A3F2B",
  ] as const;

  for (let i = 0; i < 2800; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const r = 1.5 + rand() * 6.5;
    const col = soilPalette[Math.floor(rand() * soilPalette.length)]!;
    colorCtx.fillStyle = col;
    colorCtx.beginPath();
    colorCtx.arc(x, y, r, 0, Math.PI * 2);
    colorCtx.fill();

    const bumpLum = Math.round(55 + rand() * 165);
    bumpCtx.fillStyle = `rgb(${bumpLum},${bumpLum},${bumpLum})`;
    bumpCtx.beginPath();
    bumpCtx.arc(x, y, r * 0.9, 0, Math.PI * 2);
    bumpCtx.fill();
  }

  // Fine burnt rice husk / compost & mineral specks
  for (let i = 0; i < 560; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const w = 1.5 + rand() * 3.5;
    const h = 1 + rand() * 2;
    const angle = rand() * Math.PI;
    colorCtx.save();
    colorCtx.translate(x, y);
    colorCtx.rotate(angle);
    colorCtx.fillStyle =
      rand() > 0.4 ? "rgba(139, 115, 85, 0.72)" : "rgba(25, 16, 10, 0.85)";
    colorCtx.fillRect(-w / 2, -h / 2, w, h);
    colorCtx.restore();

    bumpCtx.fillStyle = rand() > 0.5 ? "#D8D8D8" : "#2E2E2E";
    bumpCtx.beginPath();
    bumpCtx.arc(x, y, 1.4, 0, Math.PI * 2);
    bumpCtx.fill();
  }

  const result: PairedProceduralTexture = {
    map: finalizeTexture(colorCanvas, true, 2, 2),
    bumpMap: finalizeTexture(bumpCanvas, false, 2, 2),
  };
  pairedTextureCache.set(cacheKey, result);
  return result;
}

export function getFabricWickTextures(): PairedProceduralTexture | null {
  const cacheKey = "fabric_wick_512";
  const cached = pairedTextureCache.get(cacheKey);
  if (cached) return cached;

  const pair = createCanvasPair(512);
  if (!pair) return null;

  const { colorCanvas, colorCtx, bumpCanvas, bumpCtx } = pair;
  const rand = createSeededRandom(5591);

  colorCtx.fillStyle = "#EFEAE0";
  colorCtx.fillRect(0, 0, 512, 512);

  bumpCtx.fillStyle = "#767676";
  bumpCtx.fillRect(0, 0, 512, 512);

  const step = 8;
  for (let y = 0; y < 512; y += step) {
    for (let x = 0; x < 512; x += step) {
      const parity = ((x / step) + (y / step)) % 2 === 0;
      const shade = Math.round((rand() - 0.5) * 14);
      colorCtx.fillStyle = parity
        ? `rgb(${245 + shade}, ${240 + shade}, ${230 + shade})`
        : `rgb(${224 + shade}, ${216 + shade}, ${201 + shade})`;
      colorCtx.fillRect(x, y, step - 1, step - 1);

      const bumpShade = parity ? 195 : 105;
      bumpCtx.fillStyle = `rgb(${bumpShade},${bumpShade},${bumpShade})`;
      bumpCtx.fillRect(x, y, step - 1, step - 1);
    }
  }

  // Diagonal fiber threads for natural flannel/jute touch
  for (let i = 0; i < 650; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const len = 4 + rand() * 10;
    const a = rand() * Math.PI * 2;
    colorCtx.strokeStyle = "rgba(255,255,255,0.35)";
    colorCtx.lineWidth = 0.7;
    colorCtx.beginPath();
    colorCtx.moveTo(x, y);
    colorCtx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
    colorCtx.stroke();
  }

  const result: PairedProceduralTexture = {
    map: finalizeTexture(colorCanvas, true, 3, 4),
    bumpMap: finalizeTexture(bumpCanvas, false, 3, 4),
  };
  pairedTextureCache.set(cacheKey, result);
  return result;
}

export function getBrushedMetalTexture(): THREE.CanvasTexture | null {
  const cacheKey = "brushed_metal_512";
  const cached = singleTextureCache.get(cacheKey);
  if (cached) return cached;

  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const rand = createSeededRandom(9943);

  ctx.fillStyle = "#A0A0A0";
  ctx.fillRect(0, 0, 512, 512);

  for (let y = 0; y < 512; y++) {
    const lum = Math.round(132 + (rand() - 0.5) * 62);
    ctx.fillStyle = `rgb(${lum},${lum},${lum})`;
    ctx.fillRect(0, y, 512, 1);
  }

  for (let i = 0; i < 900; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const w = 20 + rand() * 110;
    const lum = Math.round(110 + rand() * 90);
    ctx.fillStyle = `rgba(${lum},${lum},${lum},0.35)`;
    ctx.fillRect(x, y, w, 1);
  }

  const tex = finalizeTexture(canvas, false, 2, 2);
  singleTextureCache.set(cacheKey, tex);
  return tex;
}
