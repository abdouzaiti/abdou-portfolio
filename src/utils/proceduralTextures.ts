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
 * Honed architectural Calacatta ivory marble with organic smoky slate clouds,
 * flowing charcoal-taupe mineral veins, and delicate champagne-gold accents.
 * Designed as the bright architectural counterpart to the obsidian central monolith.
 */
export function createPlasterWallTextures(
  repeatX = 4,
  repeatY = 1.5,
  anisotropy = 8,
): PBRTextureSet {
  const size = 512;
  const rand = seededRandom(2719);

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const aCtx = albedoCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  // Warm honed Calacatta alabaster-ivory stone base (#E9E5DD)
  aCtx.fillStyle = '#E9E5DD';
  aCtx.fillRect(0, 0, size, size);

  rCtx.fillStyle = 'rgb(112, 112, 112)'; // Honed low-sheen marble
  rCtx.fillRect(0, 0, size, size);

  // Soft misty mineral clouds across the stone
  for (let i = 0; i < 130; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rx = 22 + rand() * 58;
    const ry = 14 + rand() * 42;
    const light = rand() > 0.45;
    aCtx.fillStyle = light
      ? `rgba(248, 246, 242, ${0.14 + rand() * 0.16})`
      : `rgba(212, 206, 196, ${0.12 + rand() * 0.16})`;
    aCtx.beginPath();
    aCtx.ellipse(x, y, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
    aCtx.fill();

    const rv = light ? 96 : 124;
    rCtx.fillStyle = `rgba(${rv}, ${rv}, ${rv}, 0.2)`;
    rCtx.beginPath();
    rCtx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    rCtx.fill();
  }

  // Broad translucent smoky-taupe marble sweeps (wrapping cleanly via 3x3 offset)
  const drawWrappedVein = (
    points: Array<[number, number]>,
    strokeStyle: string,
    lineWidth: number,
    roughStyle: string,
    roughWidth: number,
  ) => {
    for (let ox = -size; ox <= size; ox += size) {
      for (let oy = -size; oy <= size; oy += size) {
        aCtx.strokeStyle = strokeStyle;
        aCtx.lineWidth = lineWidth;
        aCtx.lineCap = 'round';
        aCtx.lineJoin = 'round';
        aCtx.beginPath();
        points.forEach(([px, py], idx) => {
          if (idx === 0) aCtx.moveTo(px + ox, py + oy);
          else aCtx.lineTo(px + ox, py + oy);
        });
        aCtx.stroke();

        rCtx.strokeStyle = roughStyle;
        rCtx.lineWidth = roughWidth;
        rCtx.beginPath();
        points.forEach(([px, py], idx) => {
          if (idx === 0) rCtx.moveTo(px + ox, py + oy);
          else rCtx.lineTo(px + ox, py + oy);
        });
        rCtx.stroke();
      }
    }
  };

  for (let v = 0; v < 16; v++) {
    let x = rand() * size;
    let y = rand() * size;
    const pts: Array<[number, number]> = [[x, y]];
    let angle = (rand() - 0.5) * 1.1 + (v % 2 === 0 ? 0.58 : -0.58);
    for (let s = 0; s < 14; s++) {
      angle += (rand() - 0.5) * 0.6;
      x += Math.cos(angle) * 36;
      y += Math.sin(angle) * 36;
      pts.push([x, y]);
    }

    const isGold = v % 4 === 0;
    const isDarkCharcoal = v % 3 === 1;

    // Soft smoky halo behind major veins
    drawWrappedVein(
      pts,
      isGold
        ? 'rgba(196, 174, 138, 0.08)'
        : 'rgba(154, 148, 140, 0.09)',
      6 + rand() * 8,
      'rgba(96, 96, 96, 0.35)',
      5,
    );

    // Crisp mineral vein core
    drawWrappedVein(
      pts,
      isGold
        ? `rgba(198, 174, 134, ${0.24 + rand() * 0.2})`
        : isDarkCharcoal
          ? `rgba(104, 102, 100, ${0.18 + rand() * 0.16})`
          : `rgba(148, 143, 136, ${0.16 + rand() * 0.16})`,
      isGold ? 1.0 + rand() * 1.1 : 0.8 + rand() * 1.5,
      'rgb(68, 68, 68)',
      1.6,
    );
  }

  // Subtle architectural stone slab hairline border
  aCtx.strokeStyle = 'rgba(182, 176, 166, 0.45)';
  aCtx.lineWidth = 2;
  aCtx.strokeRect(1, 1, size - 2, size - 2);

  const aData = aCtx.getImageData(0, 0, size, size).data;
  const heights = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    const isSeamY = y < 2 || y > size - 2;
    for (let x = 0; x < size; x++) {
      const i = y * size + x;
      const isSeamX = x < 2 || x > size - 2;
      const lum = (aData[i * 4] + aData[i * 4 + 1] + aData[i * 4 + 2]) / (3 * 255);
      heights[i] = isSeamX || isSeamY ? 0.2 : 0.65 + lum * 0.25;
    }
  }

  const normalCanvas = heightBufferToNormalCanvas(heights, size, 0.95);

  return {
    map: configureTexture(albedoCanvas, repeatX, repeatY, true, anisotropy),
    normalMap: configureTexture(normalCanvas, repeatX, repeatY, false, anisotropy),
    roughnessMap: configureTexture(roughCanvas, repeatX, repeatY, false, anisotropy),
  };
}

/**
 * Dramatic honed Belgian obsidian marble with flowing champagne-gold and warm-ivory
 * mineral veins for the central exhibition monolith.
 */
export function createDarkMarbleMonolithTextures(
  repeatX = 2,
  repeatY = 1,
  anisotropy = 8,
): PBRTextureSet {
  const size = 512;
  const rand = seededRandom(4209);

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const aCtx = albedoCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  // Rich obsidian charcoal marble base (#1A1D24)
  aCtx.fillStyle = '#1A1D24';
  aCtx.fillRect(0, 0, size, size);

  rCtx.fillStyle = 'rgb(84, 84, 84)'; // Honed low-sheen marble
  rCtx.fillRect(0, 0, size, size);

  // Subtle smoky slate mineral clouds
  for (let i = 0; i < 120; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 16 + rand() * 48;
    aCtx.fillStyle =
      rand() > 0.5
        ? `rgba(38, 43, 52, ${0.14 + rand() * 0.16})`
        : `rgba(14, 16, 20, ${0.16 + rand() * 0.18})`;
    aCtx.beginPath();
    aCtx.arc(x, y, r, 0, Math.PI * 2);
    aCtx.fill();
  }

  // Flowing Nero Marquina marble veins (warm ivory & brushed champagne gold)
  for (let v = 0; v < 18; v++) {
    let x = rand() * size;
    let y = rand() * size;
    const isGold = v % 3 === 0;
    aCtx.strokeStyle = isGold
      ? `rgba(214, 199, 178, ${0.22 + rand() * 0.25})`
      : `rgba(232, 230, 224, ${0.12 + rand() * 0.16})`;
    aCtx.lineWidth = isGold ? 1.1 + rand() * 1.4 : 0.7 + rand() * 1.8;

    rCtx.strokeStyle = 'rgb(52, 52, 52)';
    rCtx.lineWidth = 1.5;

    aCtx.beginPath();
    rCtx.beginPath();
    aCtx.moveTo(x, y);
    rCtx.moveTo(x, y);
    let angle = (rand() - 0.5) * 1.2 + (v % 2 === 0 ? 0.55 : -0.55);
    for (let s = 0; s < 14; s++) {
      angle += (rand() - 0.5) * 0.55;
      x += Math.cos(angle) * 34;
      y += Math.sin(angle) * 34;
      aCtx.lineTo(x, y);
      rCtx.lineTo(x, y);
    }
    aCtx.stroke();
    rCtx.stroke();
  }

  // Crisp subtle stone slab bevel border
  aCtx.strokeStyle = 'rgba(10, 12, 15, 0.75)';
  aCtx.lineWidth = 3;
  aCtx.strokeRect(1.5, 1.5, size - 3, size - 3);

  const aData = aCtx.getImageData(0, 0, size, size).data;
  const heights = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    const isSeamY = y < 3 || y > size - 3;
    for (let x = 0; x < size; x++) {
      const i = y * size + x;
      const isSeamX = x < 3 || x > size - 3;
      const lum = aData[i * 4] / 255;
      heights[i] = isSeamX || isSeamY ? 0.15 : 0.65 + lum * 0.25;
    }
  }
  const normalCanvas = heightBufferToNormalCanvas(heights, size, 1.1);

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
