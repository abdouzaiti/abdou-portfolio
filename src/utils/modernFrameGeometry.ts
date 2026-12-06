import * as THREE from 'three';

export interface ModernFrameAssetKit {
  cornerSplineGeo: THREE.ExtrudeGeometry;
  pictureLightShadeGeo: THREE.ExtrudeGeometry;
  anodizedMap: THREE.CanvasTexture;
  anodizedRoughnessMap: THREE.CanvasTexture;
  anodizedNormalMap: THREE.CanvasTexture;
  canvasMap: THREE.CanvasTexture;
  canvasNormalMap: THREE.CanvasTexture;
}

function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function createBrushedAnodizedTextures(anisotropy: number) {
  const size = 256;
  const rand = seededRand(4049);

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const aCtx = albedoCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  const normalCanvas = document.createElement('canvas');
  normalCanvas.width = size;
  normalCanvas.height = size;
  const nCtx = normalCanvas.getContext('2d')!;

  // Satin anodized obsidian aluminum (#1C1E23)
  aCtx.fillStyle = '#1C1E23';
  aCtx.fillRect(0, 0, size, size);

  rCtx.fillStyle = 'rgb(76, 76, 76)'; // ~0.30 roughness
  rCtx.fillRect(0, 0, size, size);

  nCtx.fillStyle = 'rgb(128, 128, 255)';
  nCtx.fillRect(0, 0, size, size);

  // Fine directional brushed metal grain
  for (let i = 0; i < 420; i++) {
    const y = rand() * size;
    const bright = rand() > 0.5;
    aCtx.strokeStyle = bright
      ? `rgba(48, 52, 60, ${0.09 + rand() * 0.14})`
      : `rgba(12, 13, 16, ${0.12 + rand() * 0.14})`;
    aCtx.lineWidth = 0.6 + rand() * 1.1;
    aCtx.beginPath();
    aCtx.moveTo(0, y);
    aCtx.lineTo(size, y);
    aCtx.stroke();

    const rv = bright ? 64 : 92;
    rCtx.strokeStyle = `rgb(${rv}, ${rv}, ${rv})`;
    rCtx.lineWidth = 1;
    rCtx.beginPath();
    rCtx.moveTo(0, y);
    rCtx.lineTo(size, y);
    rCtx.stroke();

    const ny = Math.round(120 + rand() * 16);
    nCtx.strokeStyle = `rgb(128, ${ny}, 255)`;
    nCtx.lineWidth = 1;
    nCtx.beginPath();
    nCtx.moveTo(0, y);
    nCtx.lineTo(size, y);
    nCtx.stroke();
  }

  const anodizedMap = new THREE.CanvasTexture(albedoCanvas);
  anodizedMap.colorSpace = THREE.SRGBColorSpace;
  anodizedMap.wrapS = THREE.RepeatWrapping;
  anodizedMap.wrapT = THREE.RepeatWrapping;
  anodizedMap.anisotropy = anisotropy;

  const anodizedRoughnessMap = new THREE.CanvasTexture(roughCanvas);
  anodizedRoughnessMap.wrapS = THREE.RepeatWrapping;
  anodizedRoughnessMap.wrapT = THREE.RepeatWrapping;
  anodizedRoughnessMap.anisotropy = anisotropy;

  const anodizedNormalMap = new THREE.CanvasTexture(normalCanvas);
  anodizedNormalMap.wrapS = THREE.RepeatWrapping;
  anodizedNormalMap.wrapT = THREE.RepeatWrapping;
  anodizedNormalMap.anisotropy = anisotropy;

  return { anodizedMap, anodizedRoughnessMap, anodizedNormalMap };
}

function createArchivalLinenTextures(anisotropy: number) {
  const size = 256;
  const rand = seededRand(6113);

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const aCtx = albedoCanvas.getContext('2d')!;

  const normalCanvas = document.createElement('canvas');
  normalCanvas.width = size;
  normalCanvas.height = size;
  const nCtx = normalCanvas.getContext('2d')!;

  // Minimalist warm-cool gallery rag canvas (#E9EAE8)
  aCtx.fillStyle = '#E9EAE8';
  aCtx.fillRect(0, 0, size, size);

  nCtx.fillStyle = 'rgb(128, 128, 255)';
  nCtx.fillRect(0, 0, size, size);

  // Subtle fine woven canvas threads
  for (let i = 0; i < size; i += 4) {
    aCtx.strokeStyle =
      i % 8 === 0 ? 'rgba(210, 212, 214, 0.28)' : 'rgba(248, 248, 246, 0.28)';
    aCtx.lineWidth = 1;
    aCtx.beginPath();
    aCtx.moveTo(i, 0);
    aCtx.lineTo(i, size);
    aCtx.stroke();

    aCtx.beginPath();
    aCtx.moveTo(0, i);
    aCtx.lineTo(size, i);
    aCtx.stroke();

    const nx = i % 8 === 0 ? 136 : 120;
    nCtx.strokeStyle = `rgb(${nx}, 128, 255)`;
    nCtx.beginPath();
    nCtx.moveTo(i, 0);
    nCtx.lineTo(i, size);
    nCtx.stroke();

    nCtx.strokeStyle = `rgb(128, ${nx}, 255)`;
    nCtx.beginPath();
    nCtx.moveTo(0, i);
    nCtx.lineTo(size, i);
    nCtx.stroke();
  }

  // Subtle tonal architectural surface variation
  for (let i = 0; i < 120; i++) {
    const x = rand() * size;
    const y = rand() * size;
    aCtx.fillStyle =
      rand() > 0.5 ? 'rgba(255,255,255,0.04)' : 'rgba(180,182,188,0.04)';
    aCtx.fillRect(x, y, 16, 16);
  }

  const canvasMap = new THREE.CanvasTexture(albedoCanvas);
  canvasMap.colorSpace = THREE.SRGBColorSpace;
  canvasMap.wrapS = THREE.RepeatWrapping;
  canvasMap.wrapT = THREE.RepeatWrapping;
  canvasMap.repeat.set(3, 3);
  canvasMap.anisotropy = anisotropy;

  const canvasNormalMap = new THREE.CanvasTexture(normalCanvas);
  canvasNormalMap.wrapS = THREE.RepeatWrapping;
  canvasNormalMap.wrapT = THREE.RepeatWrapping;
  canvasNormalMap.repeat.set(3, 3);
  canvasNormalMap.anisotropy = anisotropy;

  return { canvasMap, canvasNormalMap };
}

/**
 * Precision 45-degree architectural corner joinery spline key.
 */
function createCornerSplineGeometry(): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(-0.022, -0.005);
  s.lineTo(0.022, -0.005);
  s.lineTo(0.022, 0.005);
  s.lineTo(-0.022, 0.005);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.006,
    bevelEnabled: true,
    bevelThickness: 0.0015,
    bevelSize: 0.0015,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

/**
 * Sleek cantilevered architectural picture-light hood profile (unit width, scaled per frame).
 */
function createPictureLightShadeGeometry(): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.lineTo(0.052, 0);
  s.lineTo(0.062, -0.018);
  s.lineTo(0.048, -0.024);
  s.lineTo(0.006, -0.012);
  s.lineTo(0, -0.024);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 1,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.003,
    bevelSegments: 2,
  });
  // Center along Z (extrusion axis) and rotate so X is width, Y is up, Z is forward
  geo.translate(0, 0, -0.5);
  geo.rotateY(-Math.PI / 2);
  return geo;
}

export function createModernFrameAssetKit(
  anisotropy: number,
): ModernFrameAssetKit {
  const { anodizedMap, anodizedRoughnessMap, anodizedNormalMap } =
    createBrushedAnodizedTextures(anisotropy);
  const { canvasMap, canvasNormalMap } =
    createArchivalLinenTextures(anisotropy);

  const cornerSplineGeo = createCornerSplineGeometry();
  const pictureLightShadeGeo = createPictureLightShadeGeometry();

  return {
    cornerSplineGeo,
    pictureLightShadeGeo,
    anodizedMap,
    anodizedRoughnessMap,
    anodizedNormalMap,
    canvasMap,
    canvasNormalMap,
  };
}

export function disposeModernFrameAssetKit(kit: ModernFrameAssetKit): void {
  kit.cornerSplineGeo.dispose();
  kit.pictureLightShadeGeo.dispose();
  kit.anodizedMap.dispose();
  kit.anodizedRoughnessMap.dispose();
  kit.anodizedNormalMap.dispose();
  kit.canvasMap.dispose();
  kit.canvasNormalMap.dispose();
}
