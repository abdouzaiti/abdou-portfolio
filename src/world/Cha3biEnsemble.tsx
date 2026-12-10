import { Component, type ReactNode, Suspense, useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useGLTF } from '@react-three/drei';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import { useGameStore } from '../stores/gameStore';

export type MusicianRole =
  | 'violin-left'
  | 'mandole'
  | 'singer'
  | 'bendir'
  | 'violin-right';

interface SplitMusicianMesh {
  role: MusicianRole;
  geometry: THREE.BufferGeometry;
  height: number;
  width: number;
  depth: number;
}

class Cha3biErrorBoundary extends Component<
  { children: ReactNode; onError?: () => void },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch() {
    this.props.onError?.();
  }
  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

/**
 * Finds connected triangle components of a merged GLB geometry and extracts
 * each of the 5 seated Chaâbi musicians cleanly into its own centered BufferGeometry.
 */
function splitCha3biMusicians(sourceGeo: THREE.BufferGeometry): SplitMusicianMesh[] {
  const posAttr = sourceGeo.attributes.position;
  const idxAttr = sourceGeo.index;
  if (!posAttr || !idxAttr) return [];

  const vCount = posAttr.count;
  const iCount = idxAttr.count;
  const posArr = posAttr.array as Float32Array;
  const idxArr = idxAttr.array as Uint16Array | Uint32Array;

  // Disjoint-set union over triangles
  const parent = new Int32Array(vCount);
  for (let i = 0; i < vCount; i++) parent[i] = i;

  const find = (x: number): number => {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  };
  const unite = (a: number, b: number) => {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent[rb] = ra;
  };

  for (let i = 0; i < iCount; i += 3) {
    const a = idxArr[i];
    const b = idxArr[i + 1];
    const c = idxArr[i + 2];
    unite(a, b);
    unite(b, c);
  }

  const compTris = new Map<number, number[]>();
  for (let i = 0; i < iCount; i += 3) {
    const root = find(idxArr[i]);
    let list = compTris.get(root);
    if (!list) {
      list = [];
      compTris.set(root, list);
    }
    list.push(idxArr[i], idxArr[i + 1], idxArr[i + 2]);
  }

  // Sort components by triangle count descending:
  // #0 = Center Singer (with fused music stand on -X side)
  // #1 = Far-Left Violinist
  // #2 = Far-Right Violinist
  // #3 = Mid-Left Mandole Player
  // #4 = Mid-Right Bendir Player
  const sorted = [...compTris.values()].sort((a, b) => b.length - a.length);
  if (sorted.length < 5) return [];

  const roleAssignments: { compIdx: number; role: MusicianRole }[] = [
    { compIdx: 1, role: 'violin-left' },
    { compIdx: 3, role: 'mandole' },
    { compIdx: 0, role: 'singer' },
    { compIdx: 4, role: 'bendir' },
    { compIdx: 2, role: 'violin-right' },
  ];

  const results: SplitMusicianMesh[] = [];

  for (const { compIdx, role } of roleAssignments) {
    const rawTris = sorted[compIdx];
    const filteredTris: number[] = [];

    // Trim the fused music stand/boom and floating mic capsule from the Center Singer's right (-X) flank
    if (role === 'singer') {
      for (let i = 0; i < rawTris.length; i += 3) {
        let keep = true;
        for (let k = 0; k < 3; k++) {
          const vi = rawTris[i + k] * 3;
          const x = posArr[vi];
          const y = posArr[vi + 1];
          const z = posArr[vi + 2];
          if (
            x < 0.075 ||
            (x < 0.12 && z > 0.36) ||
            (x < 0.165 && y > 0.145)
          ) {
            keep = false;
            break;
          }
        }
        if (keep) {
          filteredTris.push(rawTris[i], rawTris[i + 1], rawTris[i + 2]);
        }
      }
    } else {
      for (let i = 0; i < rawTris.length; i++) filteredTris.push(rawTris[i]);
    }

    // Compact used vertices
    const remap = new Int32Array(vCount).fill(-1);
    const localVerts: number[] = [];
    const localIndices: number[] = [];

    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;

    for (let i = 0; i < filteredTris.length; i++) {
      const orig = filteredTris[i];
      let mapped = remap[orig];
      if (mapped === -1) {
        mapped = localVerts.length / 3;
        remap[orig] = mapped;
        const x = posArr[orig * 3];
        const y = posArr[orig * 3 + 1];
        const z = posArr[orig * 3 + 2];
        localVerts.push(x, y, z);
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        if (z < minZ) minZ = z;
        if (z > maxZ) maxZ = z;
      }
      localIndices.push(mapped);
    }

    // Compute head centroid (top 18% of figure) so each musician rotates/aligns cleanly around spine
    const height = Math.max(0.01, maxY - minY);
    const headCutoffY = maxY - height * 0.18;
    let headSumX = 0;
    let headSumZ = 0;
    let headCount = 0;
    for (let i = 0; i < localVerts.length; i += 3) {
      const y = localVerts[i + 1];
      if (y >= headCutoffY) {
        headSumX += localVerts[i];
        headSumZ += localVerts[i + 2];
        headCount++;
      }
    }
    const anchorX = headCount > 0 ? headSumX / headCount : (minX + maxX) * 0.5;
    const anchorZ = headCount > 0 ? headSumZ / headCount : (minZ + maxZ) * 0.5;

    // Shift vertices: x centered on head spine, y grounded flush at 0, z centered on spine
    for (let i = 0; i < localVerts.length; i += 3) {
      localVerts[i] -= anchorX;
      localVerts[i + 1] -= minY;
      localVerts[i + 2] -= anchorZ;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(localVerts, 3),
    );
    geo.setIndex(localIndices);
    geo.computeVertexNormals();
    geo.computeBoundingBox();
    geo.computeBoundingSphere();

    results.push({
      role,
      geometry: geo,
      height,
      width: maxX - minX,
      depth: maxZ - minZ,
    });
  }

  return results;
}

const ROLE_TO_ID: Record<MusicianRole, number> = {
  'violin-left': 0,
  mandole: 1,
  singer: 2,
  bendir: 3,
  'violin-right': 4,
};

/**
 * Creates a custom PBR material whose fragment shader colors every anatomical zone,
 * traditional Chaâbi garment (cream woven jellabas vs center dark-striped qachabiya),
 * chechia hats, footwear (yellow babouches vs black shoes), instruments, hands,
 * and gold-red chairs to match the reference ensemble photo.
 */
function createMusicianMaterial(
  role: MusicianRole,
  height: number,
): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({
    color: '#FFFFFF',
    roughness: 0.78,
    metalness: 0.04,
  });

  const roleId = ROLE_TO_ID[role];
  mat.customProgramCacheKey = () => `cha3bi-musician-${role}-v2`;

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uRoleId = { value: roleId };
    shader.uniforms.uHeight = { value: height };

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vChaPos;
varying vec3 vChaNormal;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
vChaPos = position;
vChaNormal = normalize(normal);`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
uniform float uRoleId;
uniform float uHeight;
varying vec3 vChaPos;
varying vec3 vChaNormal;`,
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
float h = clamp(vChaPos.y / max(uHeight, 0.01), 0.0, 1.0);
float px = vChaPos.x;
float pz = vChaPos.z;
float absX = abs(px);

// Reference linear sRGB-calibrated colors matching image_0643022b.png
vec3 creamBase      = vec3(0.86, 0.77, 0.59);
vec3 creamStripe    = vec3(0.77, 0.67, 0.48);
vec3 chechiaRed     = vec3(0.36, 0.016, 0.024);
vec3 skinTone       = vec3(0.64, 0.35, 0.21);
vec3 darkHair       = vec3(0.032, 0.025, 0.022);
vec3 silverHair     = vec3(0.46, 0.47, 0.50);
vec3 shirtWhite     = vec3(0.90, 0.87, 0.80);
vec3 baboucheYellow = vec3(0.84, 0.51, 0.026);
vec3 blackLeather   = vec3(0.018, 0.018, 0.022);
vec3 chairVelvet    = vec3(0.24, 0.016, 0.022);
vec3 chairGold      = vec3(0.62, 0.40, 0.085);

vec3 col = creamBase;
float targetRough = 0.80;
float targetMetal = 0.02;

// 1. Strict Back-Only Chair & Outer Side Legs (never bleed crimson/gold onto front robes or drums)
bool isChairBack = (pz < -0.125 && vChaNormal.z < -0.15 && h > 0.08 && h < 0.66);
bool isChairLeg  = (h < 0.34 && absX > 0.145 && pz < 0.02);

if (isChairBack || isChairLeg) {
  bool isBackCushion = (pz < -0.125 && h > 0.30 && h < 0.59 && absX < 0.105 && pz > -0.165);
  if (isBackCushion) {
    col = chairVelvet;
    targetRough = 0.88;
  } else {
    col = chairGold;
    targetRough = 0.32;
    targetMetal = 0.72;
  }
} else if (abs(uRoleId - 2.0) < 0.5) {
  // ===== ROLE 2: CENTER LEAD SINGER (Dark striped qachabiya, silver hair, raised left hand, black shoes) =====
  bool isRaisedHand = (px > 0.132 && h >= 0.65 && h <= 0.855);
  bool isWristWatch = (isRaisedHand && h < 0.695 && px < 0.185);
  bool isWhiteCuff  = (px > 0.105 && px < 0.145 && h >= 0.615 && h < 0.665 && pz > 0.0);

  if (absX < 0.092 && h >= 0.745) {
    // Silver hair sits strictly on crown dome (h >= 0.905) and sides/back of skull
    bool isSideBackHair = (pz <= -0.020 || absX >= 0.056);
    float crownMix = smoothstep(0.895, 0.925, h);
    if (isSideBackHair) {
      float pepper = 0.45 + 0.45 * sin(px * 95.0 + pz * 80.0);
      col = mix(vec3(0.14, 0.14, 0.16), silverHair, pepper);
      targetRough = 0.72;
    } else {
      vec3 skinCol = skinTone;
      // Subtle eyebrows and smiling mouth interior shading
      if (h > 0.835 && h < 0.855 && absX > 0.008 && absX < 0.036) {
        skinCol *= 0.78;
      }
      if (h > 0.780 && h < 0.800 && absX < 0.022 && pz > 0.025) {
        skinCol *= 0.64;
      }
      col = mix(skinCol, silverHair, crownMix);
      targetRough = mix(0.54, 0.70, crownMix);
    }
  } else if (isRaisedHand) {
    if (isWristWatch) {
      col = vec3(0.05, 0.05, 0.06);
      targetRough = 0.28;
      targetMetal = 0.72;
    } else {
      col = skinTone;
      targetRough = 0.55;
    }
  } else if (isWhiteCuff || (absX < 0.036 && h >= 0.685 && h < 0.745 && pz > 0.02)) {
    col = shirtWhite;
    targetRough = 0.74;
  } else if (h >= 0.088 || pz <= 0.125) {
    // High-contrast vertical woven Chaâbi Qachabiya stripes (charcoal, warm cocoa-brown, sand-grey, slate)
    float stripePhase = (px + 0.007 * sin(h * 18.0)) * 78.0;
    float s1 = 0.5 + 0.5 * sin(stripePhase);
    float s2 = 0.5 + 0.5 * cos(stripePhase * 2.2 + 0.6);
    vec3 cDark  = vec3(0.020, 0.018, 0.018);
    vec3 cBrown = vec3(0.17, 0.11, 0.075);
    vec3 cSand  = vec3(0.45, 0.38, 0.31);
    vec3 cSlate = vec3(0.085, 0.080, 0.082);
    col = mix(cDark, cBrown, smoothstep(0.22, 0.64, s1));
    col = mix(col, cSand, smoothstep(0.70, 0.95, s1));
    col = mix(col, cSlate, smoothstep(0.55, 0.88, s2) * 0.45);
    targetRough = 0.85;
    // Lower resting right hand on knee
    if (px > -0.095 && px < -0.015 && h > 0.35 && h < 0.44 && pz > 0.175) {
      col = skinTone;
      targetRough = 0.56;
    }
  } else {
    // Polished black leather shoes
    col = blackLeather;
    targetRough = 0.24;
    targetMetal = 0.14;
  }
} else {
  // ===== ROLES 0, 1, 3, 4: CREAM JELLABAS + RED CHECHIAS + YELLOW BABOUCHES =====
  if (absX < 0.088 && h >= 0.875) {
    // Crimson velvet chechia fez with crisp lower brow rim shading
    col = chechiaRed;
    if (h < 0.888) col *= 0.85;
    targetRough = 0.78;
  } else if (absX < 0.088 && h >= 0.735) {
    if (pz > -0.025 && absX < 0.058) {
      vec3 skinCol = skinTone;
      // Soft brows/glasses frame & mustache cues matching the 4 musicians
      if (h > 0.800 && h < 0.822 && absX > 0.008 && absX < 0.040 && pz > 0.02) {
        skinCol *= 0.76;
      }
      if (h > 0.762 && h < 0.780 && absX < 0.026 && pz > 0.025) {
        skinCol *= 0.66;
      }
      col = skinCol;
      targetRough = 0.56;
    } else {
      // Natural temple/back hair (salt-and-pepper grey-dark on M1/M5, black on M2/M4)
      bool isOlderHair = (abs(uRoleId - 0.0) < 0.5 || abs(uRoleId - 4.0) < 0.5);
      col = isOlderHair ? mix(darkHair, silverHair, 0.38) : darkHair;
      targetRough = 0.74;
    }
  } else if (absX < 0.036 && h >= 0.685 && h < 0.735 && pz > 0.02) {
    col = shirtWhite;
    targetRough = 0.74;
  } else if (h >= 0.115 || pz <= 0.125) {
    // Sunlit woven ivory/cream jellaba with delicate vertical ribs
    float weave = 0.5 + 0.5 * sin(px * 155.0 + pz * 25.0);
    col = mix(creamBase, creamStripe, weave * 0.45);
    targetRough = 0.82;

    if (abs(uRoleId - 0.0) < 0.5) {
      // M1 Violinist Left: glossy burnt-orange/red violin + bow + both skin hands
      bool inNeckHand = (px > 0.015 && px < 0.085 && h > 0.69 && h < 0.77 && pz > 0.12);
      bool inBowHand  = (px > -0.155 && px < -0.085 && h > 0.46 && h < 0.54 && pz > 0.125);
      bool inViolin   = (pz > 0.12 && px > -0.055 && px < 0.075 && h > 0.39 && h < 0.79);
      bool inBow      = (px <= -0.075 && h > 0.46 && h < 0.58 && pz > 0.115);
      if (inNeckHand || inBowHand) {
        col = skinTone;
        targetRough = 0.56;
      } else if (inViolin) {
        bool isFingerboard = (h > 0.55 && abs(px - 0.01) < 0.014);
        col = isFingerboard ? vec3(0.025, 0.020, 0.018) : vec3(0.48, 0.068, 0.016);
        targetRough = 0.24;
      } else if (inBow) {
        col = (h > 0.52) ? vec3(0.76, 0.68, 0.54) : vec3(0.28, 0.09, 0.03);
        targetRough = 0.44;
      }
    } else if (abs(uRoleId - 1.0) < 0.5) {
      // M2 Mandole Player: honey-spruce round mandole, circular dark soundhole, walnut neck & both skin hands
      bool inRightHand = (px > -0.095 && px < -0.035 && h > 0.41 && h < 0.49 && pz > 0.125);
      bool inLeftHand  = (px > 0.045 && px < 0.110 && h > 0.56 && h < 0.64 && pz > 0.11);
      bool inBody      = (pz > 0.115 && px > -0.10 && px < 0.09 && h > 0.35 && h < 0.59);
      bool inNeck      = (pz > 0.10 && px > 0.03 && px < 0.12 && h > 0.54 && h < 0.72);
      if (inRightHand || inLeftHand) {
        col = skinTone;
        targetRough = 0.56;
      } else if (inBody) {
        float soundHoleR = length(vec2(px + 0.005, (h - 0.48) * 1.5));
        col = (soundHoleR < 0.022) ? vec3(0.03, 0.018, 0.012) : vec3(0.58, 0.35, 0.12);
        targetRough = 0.30;
      } else if (inNeck) {
        col = vec3(0.085, 0.035, 0.014);
        targetRough = 0.34;
      }
    } else if (abs(uRoleId - 3.0) < 0.5) {
      // M4 Bendir Player: large round ochre goatskin frame drum + walnut hoop + both hands
      bool inHands = (absX > 0.095 && absX < 0.155 && h > 0.42 && h < 0.52 && pz > 0.055);
      float drumR = length(vec2(px * 0.96, (h - 0.47) * 0.80));
      if (inHands) {
        col = skinTone;
        targetRough = 0.56;
      } else if (drumR < 0.158 && pz > 0.015) {
        bool isRim = (drumR > 0.128);
        col = isRim ? vec3(0.11, 0.045, 0.018) : vec3(0.52, 0.30, 0.08);
        targetRough = isRim ? 0.40 : 0.66;
      }
    } else {
      // M5 Violinist Right: deep roasted mahogany violin + ebony fingerboard + bow + both skin hands
      bool inNeckHand = (px > 0.010 && px < 0.075 && h > 0.68 && h < 0.75 && pz > 0.125);
      bool inBowHand  = (px > -0.145 && px < -0.075 && h > 0.46 && h < 0.54 && pz > 0.13);
      bool inViolinR  = (pz > 0.12 && px > -0.035 && px < 0.075 && h > 0.36 && h < 0.75);
      bool inBowR     = (px < -0.045 && h > 0.47 && h < 0.53 && pz > 0.115);
      if (inNeckHand || inBowHand) {
        col = skinTone;
        targetRough = 0.56;
      } else if (inViolinR) {
        bool isFingerboard = (h > 0.48 && abs(px - 0.018) < 0.013);
        col = isFingerboard ? vec3(0.022, 0.018, 0.018) : vec3(0.26, 0.040, 0.014);
        targetRough = 0.24;
      } else if (inBowR) {
        col = (h > 0.50) ? vec3(0.75, 0.66, 0.52) : vec3(0.26, 0.085, 0.025);
        targetRough = 0.44;
      }
    }
  } else if (h >= 0.072 && pz > 0.185) {
    // White ribbed socks strictly on forward protruding ankles
    col = shirtWhite;
    targetRough = 0.78;
  } else if (h < 0.072 && pz > 0.135) {
    // Bright saffron-yellow Algerian babouches strictly on front shoes
    col = baboucheYellow;
    targetRough = 0.40;
  } else {
    col = creamBase;
    targetRough = 0.82;
  }
}

diffuseColor.rgb = col;
`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
roughnessFactor = targetRough;`,
      )
      .replace(
        '#include <metalnessmap_fragment>',
        `#include <metalnessmap_fragment>
metalnessFactor = targetMetal;`,
      );
  };

  mat.needsUpdate = true;
  return mat;
}

/** Slender black & brushed-steel tripod microphone stand matching the concert photo */
function ConcertMicStand({
  position,
  rotationY = 0,
  boomPitch = -0.38,
  height = 0.96,
}: {
  position: [number, number, number];
  rotationY?: number;
  boomPitch?: number;
  height?: number;
}) {
  return (
    <group
      position={position}
      rotation={[0, rotationY, 0]}
      userData={{ ignoreCameraOcclusion: true }}
    >
      {/* 3 tripod legs */}
      {[0, 1, 2].map((idx) => {
        const ang = (idx * Math.PI * 2) / 3 + 0.35;
        return (
          <mesh
            key={idx}
            position={[Math.cos(ang) * 0.09, 0.045, Math.sin(ang) * 0.09]}
            rotation={[Math.sin(ang) * 1.15, 0, -Math.cos(ang) * 1.15]}
          >
            <cylinderGeometry args={[0.008, 0.008, 0.22, 6]} />
            <meshStandardMaterial color="#1A1B1E" roughness={0.42} metalness={0.65} />
          </mesh>
        );
      })}
      {/* Vertical black shaft */}
      <mesh position={[0, height * 0.5, 0]}>
        <cylinderGeometry args={[0.009, 0.011, height, 8]} />
        <meshStandardMaterial color="#18191C" roughness={0.38} metalness={0.72} />
      </mesh>
      {/* Boom clutch + angled arm + steel mesh capsule */}
      <group position={[0, height - 0.02, 0]} rotation={[boomPitch, 0, 0]}>
        <mesh position={[0, 0, 0]}>
          <cylinderGeometry args={[0.016, 0.016, 0.036, 8]} />
          <meshStandardMaterial color="#25272C" roughness={0.35} metalness={0.7} />
        </mesh>
        <mesh position={[0, 0, -0.14]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.007, 0.007, 0.34, 8]} />
          <meshStandardMaterial color="#1A1B1E" roughness={0.35} metalness={0.75} />
        </mesh>
        {/* Mic body + silver mesh head aimed back toward musician (-Z) */}
        <mesh position={[0, 0, -0.32]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.014, 0.011, 0.07, 10]} />
          <meshStandardMaterial color="#222428" roughness={0.32} metalness={0.78} />
        </mesh>
        <mesh position={[0, 0, -0.365]}>
          <sphereGeometry args={[0.02, 12, 12]} />
          <meshStandardMaterial color="#C8CCD2" roughness={0.32} metalness={0.86} />
        </mesh>
      </group>
    </group>
  );
}

/** Perforated black concert music stand holding sheet music in front of the left-center mandole player */
function ConcertMusicStand({
  position,
  rotationY = 0,
}: {
  position: [number, number, number];
  rotationY?: number;
}) {
  return (
    <group
      position={position}
      rotation={[0, rotationY, 0]}
      userData={{ ignoreCameraOcclusion: true }}
    >
      {/* Tripod legs */}
      {[0, 1, 2].map((idx) => {
        const ang = (idx * Math.PI * 2) / 3;
        return (
          <mesh
            key={idx}
            position={[Math.cos(ang) * 0.09, 0.045, Math.sin(ang) * 0.09]}
            rotation={[Math.sin(ang) * 1.15, 0, -Math.cos(ang) * 1.15]}
          >
            <cylinderGeometry args={[0.008, 0.008, 0.22, 6]} />
            <meshStandardMaterial color="#18191C" roughness={0.42} metalness={0.68} />
          </mesh>
        );
      })}
      {/* Vertical telescopic mast */}
      <mesh position={[0, 0.42, 0]}>
        <cylinderGeometry args={[0.011, 0.013, 0.84, 8]} />
        <meshStandardMaterial color="#16171A" roughness={0.38} metalness={0.72} />
      </mesh>
      {/* Angled perforated metal desk facing backward toward musician (-Z) */}
      <group position={[0, 0.86, 0]} rotation={[0.52, 0, 0]}>
        <mesh>
          <boxGeometry args={[0.42, 0.29, 0.012]} />
          <meshStandardMaterial color="#181A1E" roughness={0.45} metalness={0.65} />
        </mesh>
        {/* Bottom lip tray */}
        <mesh position={[0, -0.14, -0.025]}>
          <boxGeometry args={[0.42, 0.012, 0.048]} />
          <meshStandardMaterial color="#181A1E" roughness={0.45} metalness={0.65} />
        </mesh>
        {/* Musical score pages */}
        <mesh position={[-0.09, 0.01, -0.012]}>
          <boxGeometry args={[0.16, 0.23, 0.004]} />
          <meshStandardMaterial color="#F3EFE4" roughness={0.85} />
        </mesh>
        <mesh position={[0.09, 0.01, -0.012]}>
          <boxGeometry args={[0.16, 0.23, 0.004]} />
          <meshStandardMaterial color="#F3EFE4" roughness={0.85} />
        </mesh>
      </group>
    </group>
  );
}

const FORMATION: Record<
  MusicianRole,
  { pos: [number, number, number]; rotY: number }
> = {
  'violin-left': { pos: [-1.22, 0.045, -0.12], rotY: 0.14 },
  mandole: { pos: [-0.62, 0.045, -0.18], rotY: 0.06 },
  singer: { pos: [0.0, 0.045, 0.14], rotY: 0 },
  bendir: { pos: [0.62, 0.045, -0.18], rotY: -0.06 },
  'violin-right': { pos: [1.22, 0.045, -0.12], rotY: -0.14 },
};

function Cha3biEnsembleModel() {
  const gltf = useGLTF('/models/cha3bi.glb');

  const musicianMeshes = useMemo(() => {
    let sourceGeo: THREE.BufferGeometry | null = null;
    gltf.scene.traverse((obj) => {
      if (!sourceGeo && (obj as THREE.Mesh).isMesh) {
        sourceGeo = (obj as THREE.Mesh).geometry;
      }
    });
    if (!sourceGeo) return [];

    const split = splitCha3biMusicians(sourceGeo);
    return split.map((item) => ({
      ...item,
      material: createMusicianMaterial(item.role, item.height),
    }));
  }, [gltf.scene]);

  useEffect(() => {
    useGameStore.getState().reportAssetLoaded('cha3bi');
    return () => {
      for (const item of musicianMeshes) {
        item.geometry.dispose();
        item.material.dispose();
      }
    };
  }, [musicianMeshes]);

  return (
    <group userData={{ ignoreCameraOcclusion: true }}>
      {musicianMeshes.map(({ role, geometry, material }) => {
        const { pos, rotY } = FORMATION[role];
        return (
          <mesh
            key={role}
            geometry={geometry}
            material={material}
            position={pos}
            rotation={[0, rotY, 0]}
            scale={1.72}
            castShadow={false}
            receiveShadow
            userData={{ ignoreCameraOcclusion: true }}
          />
        );
      })}
    </group>
  );
}

/**
 * Full Restructured Algerian Chaâbi Ensemble seated on an Andalusian crimson & gold dais
 * at the back ('au fond') of the courtyard garden, facing +Z toward the cedar entrance door.
 */
export function Cha3biGardenShowcase({
  position,
  rotation = [0, 0, 0],
}: {
  position: [number, number, number];
  rotation?: [number, number, number];
}) {
  return (
    <RigidBody
      type="fixed"
      colliders={false}
      position={position}
      rotation={rotation}
    >
      {/* Cedar & Emerald Ceramic Courtyard Performance Dais */}
      <mesh position={[0, 0.016, 0]} receiveShadow castShadow>
        <boxGeometry args={[3.62, 0.032, 1.82]} />
        <meshStandardMaterial color="#0E5D40" roughness={0.28} metalness={0.08} />
      </mesh>
      <mesh position={[0, 0.033, 0]}>
        <boxGeometry args={[3.52, 0.008, 1.72]} />
        <meshStandardMaterial color="#D4A64A" roughness={0.24} metalness={0.88} />
      </mesh>
      {/* Woven Crimson Andalusian Stage Carpet */}
      <mesh position={[0, 0.039, 0]} receiveShadow>
        <boxGeometry args={[3.42, 0.012, 1.62]} />
        <meshStandardMaterial color="#731720" roughness={0.88} metalness={0.02} />
      </mesh>
      {/* Subtle gold inner woven carpet border */}
      <mesh position={[0, 0.041, 0]} receiveShadow>
        <boxGeometry args={[3.22, 0.009, 1.44]} />
        <meshStandardMaterial color="#8A1E27" roughness={0.86} metalness={0.03} />
      </mesh>

      <Cha3biErrorBoundary
        onError={() => useGameStore.getState().reportAssetLoaded('cha3bi')}
      >
        <Suspense fallback={null}>
          <Cha3biEnsembleModel />
        </Suspense>
      </Cha3biErrorBoundary>

      {/* 5 Tripod Microphone Stands matching the concert photo */}
      <ConcertMicStand position={[-1.36, 0.045, 0.36]} rotationY={-0.28} boomPitch={-0.35} height={1.05} />
      <ConcertMicStand position={[-0.78, 0.045, 0.28]} rotationY={-0.32} boomPitch={-0.35} height={1.06} />
      <ConcertMicStand position={[-0.14, 0.045, 0.62]} rotationY={-0.26} boomPitch={-0.32} height={1.08} />
      <ConcertMicStand position={[0.44, 0.045, 0.28]} rotationY={0.34} boomPitch={-0.34} height={1.06} />
      <ConcertMicStand position={[0.98, 0.045, 0.34]} rotationY={0.44} boomPitch={-0.35} height={1.06} />

      {/* Black Perforated Music Stand in front of Left-Center Mandole Player */}
      <ConcertMusicStand position={[-0.46, 0.045, 0.42]} rotationY={0.18} />

      {/* Warm Stage Key Light illuminating the 5 musicians */}
      <pointLight
        position={[0, 2.55, 0.65]}
        intensity={5.5}
        distance={8.5}
        decay={1.5}
        color="#FFF0D2"
      />

      <CuboidCollider args={[1.82, 0.85, 0.92]} position={[0, 0.85, 0]} />
    </RigidBody>
  );
}

useGLTF.preload('/models/cha3bi.glb');
