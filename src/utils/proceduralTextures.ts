import * as THREE from 'three';

export interface PBRTextureSet {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function heightBufferToNormalCanvas(
  heights: Float32Array,
  size: number,
  strength: number,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const data = img.data;

  const sample = (x: number, y: number) => {
    const wx = ((x % size) + size) % size;
    const wy = ((y % size) + size) % size;
    return heights[wy * size + wx];
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const hL = sample(x - 1, y);
      const hR = sample(x + 1, y);
      const hU = sample(x, y - 1);
      const hD = sample(x, y + 1);

      const dx = (hL - hR) * strength;
      const dy = (hU - hD) * strength;
      const dz = 1.0;
      const len = Math.sqrt(dx * dx + dy * dy + dz * dz);

      const idx = (y * size + x) * 4;
      data[idx] = Math.round(((dx / len) * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.round(((dy / len) * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.round(((dz / len) * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  return canvas;
}

function configureTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  isColor: boolean,
  anisotropy: number,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Honed architectural gallery terrazzo / microcement slabs with subtle mineral aggregate
 * and crisp architectural expansion joints.
 */
export function createTerrazzoFloorTextures(
  repeatX: number,
  repeatY: number,
  anisotropy = 8,
): PBRTextureSet {
  const size = 512;
  const rand = seededRandom(5109);

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const aCtx = albedoCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  // Base architectural pale concrete-stone (#D8D9DC)
  aCtx.fillStyle = '#D8D9DC';
  aCtx.fillRect(0, 0, size, size);

  rCtx.fillStyle = 'rgb(96, 96, 96)'; // Honed ~0.37 roughness
  rCtx.fillRect(0, 0, size, size);

  // Subtle architectural slab tone variation (2x2 large-format slabs)
  const slabSize = size / 2;
  for (let sy = 0; sy < 2; sy++) {
    for (let sx = 0; sx < 2; sx++) {
      const shift = (rand() - 0.5) * 7;
      const v = Math.round(216 + shift);
      aCtx.fillStyle = `rgb(${v}, ${v + 1}, ${v + 3})`;
      aCtx.fillRect(sx * slabSize, sy * slabSize, slabSize, slabSize);

      const rv = Math.round(88 + (rand() - 0.5) * 16);
      rCtx.fillStyle = `rgb(${rv}, ${rv}, ${rv})`;
      rCtx.fillRect(sx * slabSize, sy * slabSize, slabSize, slabSize);
    }
  }

  // Soft mineral trowel mottling
  for (let i = 0; i < 240; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 10 + rand() * 34;
    const light = rand() > 0.5;
    aCtx.fillStyle = light
      ? `rgba(236, 237, 240, ${0.05 + rand() * 0.08})`
      : `rgba(182, 185, 192, ${0.05 + rand() * 0.08})`;
    aCtx.beginPath();
    aCtx.arc(x, y, rad, 0, Math.PI * 2);
    aCtx.fill();

    const rr = light ? 78 : 114;
    rCtx.fillStyle = `rgba(${rr}, ${rr}, ${rr}, 0.16)`;
    rCtx.beginPath();
    rCtx.arc(x, y, rad, 0, Math.PI * 2);
    rCtx.fill();
  }

  // Fine contemporary terrazzo mineral chips (charcoal, warm limestone, pale quartz)
  for (let i = 0; i < 950; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const w = 1.2 + rand() * 3.4;
    const h = 1.0 + rand() * 2.6;
    const pick = rand();
    if (pick < 0.35) {
      aCtx.fillStyle = `rgba(90, 94, 102, ${0.22 + rand() * 0.25})`;
    } else if (pick < 0.7) {
      aCtx.fillStyle = `rgba(198, 194, 184, ${0.28 + rand() * 0.28})`;
    } else {
      aCtx.fillStyle = `rgba(246, 247, 250, ${0.32 + rand() * 0.3})`;
    }
    aCtx.save();
    aCtx.translate(x, y);
    aCtx.rotate(rand() * Math.PI);
    aCtx.fillRect(-w / 2, -h / 2, w, h);
    aCtx.restore();

    // Polished chips have lower roughness
    rCtx.fillStyle = 'rgb(64, 64, 64)';
    rCtx.fillRect(x, y, 2, 2);
  }

  // Crisp architectural expansion joints
  aCtx.strokeStyle = 'rgba(136, 139, 146, 0.55)';
  aCtx.lineWidth = 2;
  rCtx.strokeStyle = 'rgb(190, 190, 190)';
  rCtx.lineWidth = 2;
  for (let k = 0; k <= 2; k++) {
    const pos = k * slabSize;
    aCtx.beginPath();
    aCtx.moveTo(pos, 0);
    aCtx.lineTo(pos, size);
    aCtx.stroke();
    aCtx.beginPath();
    aCtx.moveTo(0, pos);
    aCtx.lineTo(size, pos);
    aCtx.stroke();

    rCtx.beginPath();
    rCtx.moveTo(pos, 0);
    rCtx.lineTo(pos, size);
    rCtx.stroke();
    rCtx.beginPath();
    rCtx.moveTo(0, pos);
    rCtx.lineTo(size, pos);
    rCtx.stroke();
  }

  const aData = aCtx.getImageData(0, 0, size, size).data;
  const heights = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    const onJointY = y % slabSize < 2 || y % slabSize > slabSize - 2;
    for (let x = 0; x < size; x++) {
      const onJointX = x % slabSize < 2 || x % slabSize > slabSize - 2;
      const idx = (y * size + x) * 4;
      const lum = (aData[idx] + aData[idx + 1] + aData[idx + 2]) / (3 * 255);
      heights[y * size + x] = onJointX || onJointY ? 0.15 : 0.72 + lum * 0.25;
    }
  }

  const normalCanvas = heightBufferToNormalCanvas(heights, size, 1.35);

  return {
    map: configureTexture(albedoCanvas, repeatX, repeatY, true, anisotropy),
    normalMap: configureTexture(normalCanvas, repeatX, repeatY, false, anisotropy),
    roughnessMap: configureTexture(roughCanvas, repeatX, repeatY, false, anisotropy),
  };
}

/**
 * Dark honed architectural basalt stone floor for the entrance hallway threshold.
 */
export function createBasaltSlateTextures(
  repeatX: number,
  repeatY: number,
  anisotropy = 8,
): PBRTextureSet {
  const size = 512;
  const rand = seededRandom(7321);

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const aCtx = albedoCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  aCtx.fillStyle = '#25272C';
  aCtx.fillRect(0, 0, size, size);

  rCtx.fillStyle = 'rgb(112, 112, 112)';
  rCtx.fillRect(0, 0, size, size);

  const tileH = size / 4;
  const tileW = size / 2;

  for (let r = 0; r < 4; r++) {
    const offset = (r % 2) * (tileW / 2);
    for (let c = -1; c <= 2; c++) {
      const x0 = c * tileW + offset;
      const y0 = r * tileH;
      const shift = (rand() - 0.5) * 8;
      const base = Math.round(37 + shift);
      aCtx.fillStyle = `rgb(${base}, ${base + 2}, ${base + 6})`;
      aCtx.fillRect(x0, y0, tileW, tileH);

      const rv = Math.round(108 + (rand() - 0.5) * 20);
      rCtx.fillStyle = `rgb(${rv}, ${rv}, ${rv})`;
      rCtx.fillRect(x0, y0, tileW, tileH);

      for (let m = 0; m < 45; m++) {
        const mx = x0 + rand() * tileW;
        const my = y0 + rand() * tileH;
        const rad = 4 + rand() * 16;
        aCtx.fillStyle =
          rand() > 0.5
            ? `rgba(58, 62, 70, ${0.06 + rand() * 0.08})`
            : `rgba(22, 24, 28, ${0.08 + rand() * 0.1})`;
        aCtx.beginPath();
        aCtx.arc(mx, my, rad, 0, Math.PI * 2);
        aCtx.fill();
      }

      aCtx.strokeStyle = 'rgba(14, 15, 18, 0.85)';
      aCtx.lineWidth = 2;
      aCtx.strokeRect(x0, y0, tileW, tileH);

      rCtx.strokeStyle = 'rgb(210, 210, 210)';
      rCtx.lineWidth = 2;
      rCtx.strokeRect(x0, y0, tileW, tileH);
    }
  }

  const aData = aCtx.getImageData(0, 0, size, size).data;
  const heights = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    const inRow = y % tileH;
    const isJoint = inRow < 2 || inRow > tileH - 2;
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const lum = (aData[idx] + aData[idx + 1] + aData[idx + 2]) / (3 * 255);
      heights[y * size + x] = isJoint ? 0.2 : 0.65 + lum * 0.35;
    }
  }

  const normalCanvas = heightBufferToNormalCanvas(heights, size, 1.5);

  return {
    map: configureTexture(albedoCanvas, repeatX, repeatY, true, anisotropy),
    normalMap: configureTexture(normalCanvas, repeatX, repeatY, false, anisotropy),
    roughnessMap: configureTexture(roughCanvas, repeatX, repeatY, false, anisotropy),
  };
}

/**
 * Legacy alias kept for compatibility, upgraded to honed gallery terrazzo.
 */
export function createWoodFloorTextures(
  repeatX: number,
  repeatY: number,
  anisotropy = 8,
): PBRTextureSet {
  return createTerrazzoFloorTextures(repeatX, repeatY, anisotropy);
}

/**
 * Sleek ebonized smoked oak / architectural charcoal timber texture
 * used on the contemporary portal doors.
 */
export function createDarkWalnutTextures(
  repeatX = 1,
  repeatY = 1,
  anisotropy = 8,
): PBRTextureSet {
  const size = 512;
  const rand = seededRandom(8891);

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const aCtx = albedoCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  // Ebonized architectural smoked ash (#202227)
  aCtx.fillStyle = '#202227';
  aCtx.fillRect(0, 0, size, size);

  rCtx.fillStyle = 'rgb(122, 122, 122)';
  rCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 280; i++) {
    const x = rand() * size;
    const dark = rand() > 0.35;
    aCtx.strokeStyle = dark
      ? `rgba(14, 15, 18, ${0.18 + rand() * 0.2})`
      : `rgba(54, 58, 66, ${0.12 + rand() * 0.14})`;
    aCtx.lineWidth = 0.8 + rand() * 2.0;
    aCtx.beginPath();
    aCtx.moveTo(x, 0);
    aCtx.bezierCurveTo(
      x + (rand() - 0.5) * 8,
      size * 0.33,
      x + (rand() - 0.5) * 8,
      size * 0.66,
      x + (rand() - 0.5) * 4,
      size,
    );
    aCtx.stroke();

    rCtx.strokeStyle = dark ? 'rgb(142, 142, 142)' : 'rgb(102, 102, 102)';
    rCtx.lineWidth = 1.2;
    rCtx.beginPath();
    rCtx.moveTo(x, 0);
    rCtx.lineTo(x, size);
    rCtx.stroke();
  }

  const aData = aCtx.getImageData(0, 0, size, size).data;
  const heights = new Float32Array(size * size);
  for (let i = 0; i < size * size; i++) {
    heights[i] = aData[i * 4] / 255;
  }
  const normalCanvas = heightBufferToNormalCanvas(heights, size, 1.3);

  return {
    map: configureTexture(albedoCanvas, repeatX, repeatY, true, anisotropy),
    normalMap: configureTexture(normalCanvas, repeatX, repeatY, false, anisotropy),
    roughnessMap: configureTexture(roughCanvas, repeatX, repeatY, false, anisotropy),
  };
}

/**
 * Crisp architectural microcement gallery wall finish (#F1F2F4).
 */
export function createPlasterWallTextures(
  repeatX = 4,
  repeatY = 2,
  anisotropy = 4,
): PBRTextureSet {
  const size = 256;
  const rand = seededRandom(1337);

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const aCtx = albedoCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  // Gallery architectural alabaster (#F1F2F4)
  aCtx.fillStyle = '#F1F2F4';
  aCtx.fillRect(0, 0, size, size);

  rCtx.fillStyle = 'rgb(218, 218, 218)';
  rCtx.fillRect(0, 0, size, size);

  // Subtle mineral trowel movement
  for (let i = 0; i < 90; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 12 + rand() * 30;
    const bright = rand() > 0.5;
    aCtx.fillStyle = bright
      ? `rgba(250, 251, 253, ${0.06 + rand() * 0.08})`
      : `rgba(222, 225, 230, ${0.06 + rand() * 0.08})`;
    aCtx.beginPath();
    aCtx.arc(x, y, r, 0, Math.PI * 2);
    aCtx.fill();
  }

  const heights = new Float32Array(size * size);
  const aImg = aCtx.getImageData(0, 0, size, size);
  const rImg = rCtx.getImageData(0, 0, size, size);

  for (let i = 0; i < size * size; i++) {
    const grain = (rand() - 0.5) * 5;
    aImg.data[i * 4] = Math.min(255, Math.max(0, aImg.data[i * 4] + grain));
    aImg.data[i * 4 + 1] = Math.min(255, Math.max(0, aImg.data[i * 4 + 1] + grain));
    aImg.data[i * 4 + 2] = Math.min(255, Math.max(0, aImg.data[i * 4 + 2] + grain));

    const rVal = Math.min(255, Math.max(185, 216 + grain * 2));
    rImg.data[i * 4] = rVal;
    rImg.data[i * 4 + 1] = rVal;
    rImg.data[i * 4 + 2] = rVal;

    heights[i] = 0.5 + (grain / 12) * 0.5;
  }

  aCtx.putImageData(aImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  const normalCanvas = heightBufferToNormalCanvas(heights, size, 0.7);

  return {
    map: configureTexture(albedoCanvas, repeatX, repeatY, true, anisotropy),
    normalMap: configureTexture(normalCanvas, repeatX, repeatY, false, anisotropy),
    roughnessMap: configureTexture(roughCanvas, repeatX, repeatY, false, anisotropy),
  };
}

export function disposePBRTextureSet(set: PBRTextureSet): void {
  set.map.dispose();
  set.normalMap.dispose();
  set.roughnessMap.dispose();
}
