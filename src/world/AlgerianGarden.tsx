import { Component, type ReactNode, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { CuboidCollider, CylinderCollider, RigidBody } from '@react-three/rapier';
import gsap from 'gsap';
import { GARDEN_DIMS, PALETTE } from '../app/GameState';
import { useGameStore } from '../stores/gameStore';
import {
  createAlgerianZellijTextures,
  createCarvedCedarDoorTextures,
  createCarvedStuccoTextures,
  disposePBRTextureSet,
} from '../utils/proceduralTextures';
import { soundEffects } from '../utils/soundEffects';
import { Cha3biGardenShowcase } from './Cha3biEnsemble';

function normalizePlanarUVs(
  geo: THREE.BufferGeometry,
  width: number,
  height: number,
  offsetX = 0,
) {
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  if (!pos || !uv) return;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    uv.setXY(i, (x + offsetX) / width, y / height);
  }
  uv.needsUpdate = true;
}

/**
 * Creates a Maghrebi horseshoe-arch spandrel frame geometry (`ExtrudeGeometry`)
 * with clean planar UVs for carved stucco ('gebs') textures.
 */
function createHorseshoeArchFrameGeometry(
  outerW: number,
  outerH: number,
  innerRadius: number,
  springY: number,
  depth: number,
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-outerW / 2, 0);
  shape.lineTo(outerW / 2, 0);
  shape.lineTo(outerW / 2, outerH);
  shape.lineTo(-outerW / 2, outerH);
  shape.closePath();

  const pinchAngle = 0.32;
  const centerY = springY + innerRadius * 0.35;
  const jambHalfW = innerRadius * Math.cos(pinchAngle);
  const jambTopY = centerY - innerRadius * Math.sin(pinchAngle);

  const hole = new THREE.Path();
  hole.moveTo(-jambHalfW, 0);
  hole.lineTo(-jambHalfW, jambTopY);
  hole.absarc(0, centerY, innerRadius, Math.PI + pinchAngle, -pinchAngle, true);
  hole.lineTo(jambHalfW, 0);
  hole.closePath();

  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.014,
    bevelSegments: 2,
    curveSegments: 28,
  });
  normalizePlanarUVs(geo, outerW, outerH, outerW / 2);
  return geo;
}

/**
 * Creates an arched cedarwood door leaf matching the Maghrebi horseshoe curve.
 */
function createArchedDoorLeafGeometry(
  side: 'left' | 'right',
  leafW: number,
  archRadius: number,
  centerY: number,
  thickness: number,
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const isLeft = side === 'left';
  const pinchAngle = 0.28;
  const jambTopY = centerY - archRadius * Math.sin(pinchAngle);

  if (isLeft) {
    // Hinge at x=0, meeting edge at x=+leafW
    shape.moveTo(0, 0);
    shape.lineTo(leafW, 0);
    shape.lineTo(leafW, centerY + archRadius);
    shape.absarc(
      leafW,
      centerY,
      archRadius,
      Math.PI / 2,
      Math.PI + pinchAngle,
      false,
    );
    shape.lineTo(0, jambTopY);
    shape.closePath();
  } else {
    // Hinge at x=0, meeting edge at x=-leafW
    shape.moveTo(0, 0);
    shape.lineTo(-leafW, 0);
    shape.lineTo(-leafW, centerY + archRadius);
    shape.absarc(
      -leafW,
      centerY,
      archRadius,
      Math.PI / 2,
      -pinchAngle,
      true,
    );
    shape.lineTo(0, jambTopY);
    shape.closePath();
  }

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: 24,
  });
  geo.translate(0, 0, -thickness / 2);
  normalizePlanarUVs(geo, leafW, centerY + archRadius, isLeft ? 0 : leafW);
  return geo;
}

function createSkyGradientTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#4E94D4');
  grad.addColorStop(0.55, '#89BDE8');
  grad.addColorStop(1, '#DCEEFF');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Warm sun glow near zenith
  const sun = ctx.createRadialGradient(145, 70, 8, 145, 70, 95);
  sun.addColorStop(0, 'rgba(255, 250, 230, 0.95)');
  sun.addColorStop(0.35, 'rgba(255, 240, 200, 0.35)');
  sun.addColorStop(1, 'rgba(255, 240, 200, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, 256, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function OrangeTree({
  position,
  scale = 1,
}: {
  position: [number, number, number];
  scale?: number;
}) {
  const oranges: [number, number, number][] = [
    [0.34, 1.95, 0.22],
    [-0.38, 2.08, 0.18],
    [0.12, 2.28, -0.35],
    [-0.18, 1.82, -0.32],
    [0.26, 2.38, 0.14],
    [-0.32, 2.22, -0.08],
  ];

  return (
    <group position={position} scale={scale} userData={{ ignoreCameraOcclusion: true }}>
      {/* Trunk */}
      <mesh position={[0, 0.72, 0]} castShadow>
        <cylinderGeometry args={[0.065, 0.105, 1.45, 10]} />
        <meshStandardMaterial color="#5A3A24" roughness={0.9} />
      </mesh>
      {/* Main branches */}
      <mesh position={[0.14, 1.48, 0.08]} rotation={[0.2, 0, -0.36]} castShadow>
        <cylinderGeometry args={[0.032, 0.05, 0.55, 8]} />
        <meshStandardMaterial color="#5A3A24" roughness={0.9} />
      </mesh>
      <mesh position={[-0.14, 1.5, -0.06]} rotation={[-0.18, 0, 0.38]} castShadow>
        <cylinderGeometry args={[0.03, 0.048, 0.52, 8]} />
        <meshStandardMaterial color="#5A3A24" roughness={0.9} />
      </mesh>

      {/* Lush multi-layered Mediterranean foliage */}
      <mesh position={[0, 2.08, 0]} castShadow receiveShadow>
        <dodecahedronGeometry args={[0.64, 1]} />
        <meshStandardMaterial color="#256332" roughness={0.82} />
      </mesh>
      <mesh position={[0.32, 1.95, 0.18]} castShadow receiveShadow>
        <dodecahedronGeometry args={[0.44, 1]} />
        <meshStandardMaterial color="#2E753B" roughness={0.82} />
      </mesh>
      <mesh position={[-0.34, 2.0, -0.14]} castShadow receiveShadow>
        <dodecahedronGeometry args={[0.46, 1]} />
        <meshStandardMaterial color="#1E5529" roughness={0.84} />
      </mesh>
      <mesh position={[0.04, 2.42, -0.16]} castShadow receiveShadow>
        <dodecahedronGeometry args={[0.42, 1]} />
        <meshStandardMaterial color="#348241" roughness={0.8} />
      </mesh>

      {/* Ripe Algerian tangerines / oranges */}
      {oranges.map((op, i) => (
        <mesh key={i} position={op} castShadow>
          <sphereGeometry args={[0.055, 10, 10]} />
          <meshStandardMaterial color="#EB6B14" roughness={0.42} />
        </mesh>
      ))}
    </group>
  );
}

function FloweringShrub({
  position,
  flowerColor = '#FAF7F0',
}: {
  position: [number, number, number];
  flowerColor?: string;
}) {
  const blossoms: [number, number, number][] = [
    [0.18, 0.36, 0.16],
    [-0.16, 0.4, 0.14],
    [0.06, 0.45, -0.18],
    [-0.2, 0.28, -0.14],
    [0.22, 0.26, -0.06],
  ];
  return (
    <group position={position} userData={{ ignoreCameraOcclusion: true }}>
      <mesh position={[0, 0.24, 0]} castShadow receiveShadow>
        <dodecahedronGeometry args={[0.32, 1]} />
        <meshStandardMaterial color="#266833" roughness={0.84} />
      </mesh>
      <mesh position={[0.14, 0.18, 0.12]} castShadow>
        <dodecahedronGeometry args={[0.22, 1]} />
        <meshStandardMaterial color="#307B3D" roughness={0.84} />
      </mesh>
      {blossoms.map((bp, i) => (
        <mesh key={i} position={bp}>
          <sphereGeometry args={[0.042, 8, 8]} />
          <meshStandardMaterial color={flowerColor} roughness={0.65} />
        </mesh>
      ))}
    </group>
  );
}

function TerracottaPlanterPot({
  position,
}: {
  position: [number, number, number];
}) {
  return (
    <group position={position} userData={{ ignoreCameraOcclusion: true }}>
      <mesh position={[0, 0.24, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.24, 0.17, 0.48, 14]} />
        <meshStandardMaterial color="#A8522E" roughness={0.78} />
      </mesh>
      <mesh position={[0, 0.48, 0]} castShadow>
        <cylinderGeometry args={[0.265, 0.25, 0.06, 14]} />
        <meshStandardMaterial color="#B55B34" roughness={0.76} />
      </mesh>
      <mesh position={[0, 0.47, 0]}>
        <cylinderGeometry args={[0.22, 0.22, 0.03, 12]} />
        <meshStandardMaterial color="#382518" roughness={0.95} />
      </mesh>
      {/* Lush dwarf palm / fern fronds */}
      {[0, 1, 2, 3, 4, 5].map((idx) => {
        const ang = (idx / 6) * Math.PI * 2;
        return (
          <mesh
            key={idx}
            position={[Math.cos(ang) * 0.16, 0.66, Math.sin(ang) * 0.16]}
            rotation={[Math.sin(ang) * 0.48, ang, -Math.cos(ang) * 0.48]}
            castShadow
          >
            <boxGeometry args={[0.09, 0.42, 0.02]} />
            <meshStandardMaterial color="#2B7438" roughness={0.72} />
          </mesh>
        );
      })}
      <mesh position={[0, 0.72, 0]} castShadow>
        <dodecahedronGeometry args={[0.2, 1]} />
        <meshStandardMaterial color="#23612E" roughness={0.78} />
      </mesh>
    </group>
  );
}

function BrassCourtyardLantern({
  position,
}: {
  position: [number, number, number];
}) {
  return (
    <group position={position} userData={{ ignoreCameraOcclusion: true }}>
      <mesh position={[0, 0.22, 0]}>
        <cylinderGeometry args={[0.008, 0.008, 0.36, 6]} />
        <meshStandardMaterial color="#6D532B" metalness={0.8} roughness={0.35} />
      </mesh>
      <mesh position={[0, -0.02, 0]}>
        <cylinderGeometry args={[0.06, 0.13, 0.14, 6]} />
        <meshStandardMaterial color="#B98A3E" metalness={0.82} roughness={0.28} />
      </mesh>
      <mesh position={[0, -0.17, 0]}>
        <cylinderGeometry args={[0.11, 0.09, 0.18, 6]} />
        <meshStandardMaterial
          color="#FFE7B3"
          emissive="#FFB95A"
          emissiveIntensity={1.6}
          roughness={0.3}
        />
      </mesh>
      <mesh position={[0, -0.29, 0]}>
        <coneGeometry args={[0.09, 0.1, 6]} />
        <meshStandardMaterial color="#B98A3E" metalness={0.82} roughness={0.28} />
      </mesh>
    </group>
  );
}

class MotoErrorBoundary extends Component<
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

function GardenMotoModel() {
  const gltf = useGLTF('/models/moto.glb');

  const normalizedRoot = useMemo(() => {
    const cloned = gltf.scene.clone(true);
    cloned.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.castShadow = false;
        mesh.receiveShadow = true;
        mesh.userData.ignoreCameraOcclusion = true;
      }
    });

    cloned.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(cloned);
    const size = new THREE.Vector3();
    box.getSize(size);

    const targetHeight = 1.18;
    const scale = size.y > 0.01 ? targetHeight / size.y : 1;

    const wrapper = new THREE.Group();
    cloned.scale.setScalar(scale);
    cloned.updateMatrixWorld(true);

    const scaledBox = new THREE.Box3().setFromObject(cloned);
    const center = new THREE.Vector3();
    scaledBox.getCenter(center);

    // Ground tires flush onto the showcase plinth (y = 0.045)
    cloned.position.set(-center.x, -scaledBox.min.y + 0.045, -center.z);
    wrapper.add(cloned);
    return wrapper;
  }, [gltf.scene]);

  useEffect(() => {
    useGameStore.getState().reportAssetLoaded('moto');
  }, [normalizedRoot]);

  return <primitive object={normalizedRoot} />;
}

function GardenMotorcycleShowcase({
  position,
  rotation,
}: {
  position: [number, number, number];
  rotation: [number, number, number];
}) {
  return (
    <RigidBody
      type="fixed"
      colliders={false}
      position={position}
      rotation={rotation}
    >
      {/* Low obsidian & emerald-gold showcase pad framing the motorcycle */}
      <mesh position={[0, 0.016, 0]} receiveShadow castShadow>
        <boxGeometry args={[2.38, 0.032, 1.18]} />
        <meshStandardMaterial color="#0E5D40" roughness={0.28} metalness={0.08} />
      </mesh>
      <mesh position={[0, 0.036, 0]} receiveShadow>
        <boxGeometry args={[2.28, 0.014, 1.08]} />
        <meshStandardMaterial color="#1B1E24" roughness={0.35} metalness={0.25} />
      </mesh>
      <mesh position={[0, 0.033, 0]}>
        <boxGeometry args={[2.32, 0.008, 1.12]} />
        <meshStandardMaterial color="#D4A64A" roughness={0.24} metalness={0.9} />
      </mesh>

      <MotoErrorBoundary
        onError={() => useGameStore.getState().reportAssetLoaded('moto')}
      >
        <Suspense fallback={null}>
          <GardenMotoModel />
        </Suspense>
      </MotoErrorBoundary>

      <pointLight
        position={[0, 2.2, 0]}
        intensity={3.5}
        distance={6}
        decay={1.6}
        color="#FFF3D6"
      />

      <CuboidCollider args={[1.15, 0.65, 0.56]} position={[0, 0.65, 0]} />
    </RigidBody>
  );
}

useGLTF.preload('/models/moto.glb');

function AbdouModel() {
  const gltf = useGLTF('/models/abdou.glb');

  const logoUniforms = useMemo(() => {
    const fallback = new THREE.DataTexture(
      new Uint8Array([255, 255, 255, 255]),
      1,
      1,
      THREE.RGBAFormat,
    );
    fallback.needsUpdate = true;
    return {
      uShirtLogoMap: { value: fallback as THREE.Texture },
      uHasLogo: { value: 0 },
      fallback,
    };
  }, []);

  useEffect(() => {
    let active = true;
    let loadedTex: THREE.Texture | null = null;
    const loader = new THREE.TextureLoader();
    loader.load(
      '/mostarunclub.png',
      (tex) => {
        if (!active) {
          tex.dispose();
          return;
        }
        loadedTex = tex;
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.wrapS = THREE.ClampToEdgeWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        tex.anisotropy = 8;
        tex.generateMipmaps = true;
        tex.minFilter = THREE.LinearMipmapLinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.needsUpdate = true;
        logoUniforms.uShirtLogoMap.value = tex;
        logoUniforms.uHasLogo.value = 1;
        useGameStore.getState().reportAssetLoaded('abdou-logo');
      },
      undefined,
      () => {
        useGameStore.getState().reportAssetLoaded('abdou-logo');
      },
    );
    return () => {
      active = false;
      loadedTex?.dispose();
      logoUniforms.fallback.dispose();
    };
  }, [logoUniforms]);

  const { normalizedRoot, clonedMaterials } = useMemo(() => {
    const cloned = gltf.scene.clone(true);
    const createdMats: THREE.Material[] = [];

    cloned.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.castShadow = false;
        mesh.receiveShadow = true;
        mesh.userData.ignoreCameraOcclusion = true;

        if (mesh.geometry.attributes.color) {
          mesh.geometry.deleteAttribute('color');
        }

        const mats = Array.isArray(mesh.material)
          ? mesh.material
          : [mesh.material];
        const newMats = mats.map((m) => {
          const mat = m.clone();
          createdMats.push(mat);

          if (mat instanceof THREE.MeshStandardMaterial) {
            mat.customProgramCacheKey = () => 'abdou-shirt-logo-v2';
            mat.onBeforeCompile = (shader) => {
              shader.uniforms.uShirtLogoMap = logoUniforms.uShirtLogoMap;
              shader.uniforms.uHasLogo = logoUniforms.uHasLogo;

              shader.vertexShader = shader.vertexShader
                .replace(
                  '#include <common>',
                  `#include <common>
varying vec3 vAbdouLocalPos;
varying vec3 vAbdouLocalNormal;`,
                )
                .replace(
                  '#include <begin_vertex>',
                  `#include <begin_vertex>
vAbdouLocalPos = position;
vAbdouLocalNormal = normalize(normal);`,
                );

              shader.fragmentShader = shader.fragmentShader
                .replace(
                  '#include <common>',
                  `#include <common>
uniform sampler2D uShirtLogoMap;
uniform float uHasLogo;
varying vec3 vAbdouLocalPos;
varying vec3 vAbdouLocalNormal;`,
                )
                .replace(
                  '#include <map_fragment>',
                  `#include <map_fragment>
// 1. Clean any blue/cool stains on the white t-shirt region while keeping warm skin & pants untouched
bool inTorsoY = (vAbdouLocalPos.y >= 0.01 && vAbdouLocalPos.y <= 0.56);
bool inTorsoX = (abs(vAbdouLocalPos.x) <= 0.17);
bool inSleeve = (vAbdouLocalPos.y >= 0.25 && vAbdouLocalPos.y <= 0.55 && abs(vAbdouLocalPos.x) <= 0.255);
bool inShirtZone = inTorsoY && (inTorsoX || inSleeve);

if (inShirtZone) {
  float luma = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
  bool isWarmSkin = (diffuseColor.r > diffuseColor.b * 1.24 && diffuseColor.r > 0.15);
  bool isBlueStain = (diffuseColor.b > diffuseColor.r * 1.03 && diffuseColor.b > 0.04);

  if (!isWarmSkin && isBlueStain) {
    float cleanWhite = clamp(luma * 1.35 + 0.28, 0.68, 0.88);
    diffuseColor.rgb = vec3(cleanWhite);
  } else if (!isWarmSkin && luma > 0.20) {
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(clamp(luma * 1.04 + 0.04, 0.22, 0.90)), 0.45);
  }

  // 2. Wrap Mosta Run Club logo directly onto the actual 3D t-shirt fabric surface
  if (uHasLogo > 0.5 && inTorsoX) {
    // Front top-left chest badge (+Z face, small)
    if (vAbdouLocalNormal.z > 0.35 && vAbdouLocalPos.z > 0.02) {
      vec2 frontUv = vec2(
        (vAbdouLocalPos.x - (-0.068)) / 0.105 + 0.5,
        (vAbdouLocalPos.y - 0.455) / 0.105 + 0.5
      );
      if (frontUv.x >= 0.0 && frontUv.x <= 1.0 && frontUv.y >= 0.0 && frontUv.y <= 1.0) {
        vec4 sTex = texture2D(uShirtLogoMap, frontUv);
        float chroma = max(sTex.r, max(sTex.g, sTex.b)) - min(sTex.r, min(sTex.g, sTex.b));
        float inkMask = smoothstep(0.06, 0.22, chroma);
        vec3 inkLinear = pow(max(sTex.rgb, vec3(0.0)), vec3(2.2));
        vec3 fabricShade = mix(vec3(1.0), diffuseColor.rgb, 0.38);
        diffuseColor.rgb = mix(diffuseColor.rgb, inkLinear * fabricShade, inkMask);
      }
    }

    // Back center big emblem (-Z face, large)
    if (vAbdouLocalNormal.z < -0.35 && vAbdouLocalPos.z < -0.02) {
      vec2 backUv = vec2(
        -(vAbdouLocalPos.x - 0.0) / 0.275 + 0.5,
        (vAbdouLocalPos.y - 0.375) / 0.275 + 0.5
      );
      if (backUv.x >= 0.0 && backUv.x <= 1.0 && backUv.y >= 0.0 && backUv.y <= 1.0) {
        vec4 sTex = texture2D(uShirtLogoMap, backUv);
        float chroma = max(sTex.r, max(sTex.g, sTex.b)) - min(sTex.r, min(sTex.g, sTex.b));
        float inkMask = smoothstep(0.06, 0.22, chroma);
        vec3 inkLinear = pow(max(sTex.rgb, vec3(0.0)), vec3(2.2));
        vec3 fabricShade = mix(vec3(1.0), diffuseColor.rgb, 0.38);
        diffuseColor.rgb = mix(diffuseColor.rgb, inkLinear * fabricShade, inkMask);
      }
    }
  }
}`,
                );
            };
            mat.needsUpdate = true;
          }
          return mat;
        });
        mesh.material = Array.isArray(mesh.material) ? newMats : newMats[0];
      }
    });

    cloned.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(cloned);
    const size = new THREE.Vector3();
    box.getSize(size);

    const targetHeight = 1.72;
    const scale = size.y > 0.01 ? targetHeight / size.y : 1;

    const wrapper = new THREE.Group();
    cloned.scale.setScalar(scale);
    cloned.updateMatrixWorld(true);

    const scaledBox = new THREE.Box3().setFromObject(cloned);
    const center = new THREE.Vector3();
    scaledBox.getCenter(center);

    cloned.position.set(-center.x, -scaledBox.min.y + 0.045, -center.z);
    wrapper.add(cloned);
    return { normalizedRoot: wrapper, clonedMaterials: createdMats };
  }, [gltf.scene, logoUniforms]);

  useEffect(() => {
    useGameStore.getState().reportAssetLoaded('abdou');
    return () => {
      for (const m of clonedMaterials) {
        m.dispose();
      }
    };
  }, [clonedMaterials]);

  return <primitive object={normalizedRoot} />;
}

function AbdouGardenShowcase({
  position,
  rotation,
}: {
  position: [number, number, number];
  rotation: [number, number, number];
}) {
  const [hovered, setHovered] = useState(false);
  const experienceState = useGameStore((s) => s.experienceState);
  const openMostaTram = useGameStore((s) => s.openMostaTram);

  useEffect(() => {
    if (
      hovered &&
      experienceState !== 'viewing-photo' &&
      experienceState !== 'paused'
    ) {
      document.body.style.cursor = 'pointer';
    } else {
      document.body.style.cursor = 'default';
    }
    return () => {
      document.body.style.cursor = 'default';
    };
  }, [hovered, experienceState]);

  const handleOpenApp = (e: { stopPropagation: () => void; delta?: number }) => {
    if (typeof e.delta === 'number' && e.delta > 6) return;
    e.stopPropagation();
    openMostaTram();
  };

  return (
    <RigidBody
      type="fixed"
      colliders={false}
      position={position}
      rotation={rotation}
    >
      <mesh position={[0, 0.016, 0]} receiveShadow castShadow>
        <boxGeometry args={[1.5, 0.032, 1.18]} />
        <meshStandardMaterial color="#0E5D40" roughness={0.28} metalness={0.08} />
      </mesh>
      <mesh position={[0, 0.036, 0]} receiveShadow>
        <boxGeometry args={[1.42, 0.014, 1.08]} />
        <meshStandardMaterial color="#1B1E24" roughness={0.35} metalness={0.25} />
      </mesh>
      <mesh position={[0, 0.033, 0]}>
        <boxGeometry args={[1.46, 0.008, 1.12]} />
        <meshStandardMaterial color="#D4A64A" roughness={0.24} metalness={0.9} />
      </mesh>

      {/* Fast lightweight click/hover hit volume enveloping Abdou & showcase plinth */}
      <mesh
        position={[0, 0.94, 0]}
        userData={{ ignoreCameraOcclusion: true }}
        onClick={handleOpenApp}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
        }}
        onPointerOut={() => setHovered(false)}
      >
        <boxGeometry args={[1.44, 1.88, 1.14]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      <MotoErrorBoundary
        onError={() => {
          const s = useGameStore.getState();
          s.reportAssetLoaded('abdou');
          s.reportAssetLoaded('abdou-logo');
        }}
      >
        <Suspense fallback={null}>
          <AbdouModel />
        </Suspense>
      </MotoErrorBoundary>

      <pointLight
        position={[0, 2.2, 0]}
        intensity={hovered ? 4.4 : 3.0}
        distance={5}
        decay={1.6}
        color="#FFF3D6"
      />

      <CuboidCollider args={[0.65, 0.95, 0.56]} position={[0, 0.95, 0]} />
    </RigidBody>
  );
}

useGLTF.preload('/models/abdou.glb');

export function AlgerianGarden() {
  const { gl } = useThree();
  const maxAniso = Math.min(gl.capabilities.getMaxAnisotropy(), 8);

  const zellijWall = useMemo(
    () => createAlgerianZellijTextures(2.8, 1.0, maxAniso),
    [maxAniso],
  );
  const zellijFloor = useMemo(
    () => createAlgerianZellijTextures(4.5, 4.5, maxAniso),
    [maxAniso],
  );
  const zellijTrim = useMemo(
    () => createAlgerianZellijTextures(0.8, 1.0, maxAniso),
    [maxAniso],
  );
  const stucco = useMemo(
    () => createCarvedStuccoTextures(4, 1.6, maxAniso),
    [maxAniso],
  );
  const cedarDoor = useMemo(
    () => createCarvedCedarDoorTextures(maxAniso),
    [maxAniso],
  );
  const skyTex = useMemo(() => createSkyGradientTexture(), []);

  const portalArchGeo = useMemo(
    () => createHorseshoeArchFrameGeometry(3.4, 3.5, 1.32, 1.18, 0.08),
    [],
  );
  const alcoveArchGeo = useMemo(
    () => createHorseshoeArchFrameGeometry(2.4, 2.75, 0.92, 1.48, 0.22),
    [],
  );
  const centralAlcoveArchGeo = useMemo(
    () => createHorseshoeArchFrameGeometry(3.2, 2.75, 1.18, 1.42, 0.24),
    [],
  );
  const leftLeafGeo = useMemo(
    () => createArchedDoorLeafGeometry('left', 1.28, 1.28, 1.66, 0.075),
    [],
  );
  const rightLeafGeo = useMemo(
    () => createArchedDoorLeafGeometry('right', 1.28, 1.28, 1.66, 0.075),
    [],
  );

  useEffect(() => {
    return () => {
      disposePBRTextureSet(zellijWall);
      disposePBRTextureSet(zellijFloor);
      disposePBRTextureSet(zellijTrim);
      disposePBRTextureSet(stucco);
      disposePBRTextureSet(cedarDoor);
      skyTex.dispose();
      portalArchGeo.dispose();
      alcoveArchGeo.dispose();
      centralAlcoveArchGeo.dispose();
      leftLeafGeo.dispose();
      rightLeafGeo.dispose();
    };
  }, [
    zellijWall,
    zellijFloor,
    zellijTrim,
    stucco,
    cedarDoor,
    skyTex,
    portalArchGeo,
    alcoveArchGeo,
    centralAlcoveArchGeo,
    leftLeafGeo,
    rightLeafGeo,
  ]);

  const gardenDoorState = useGameStore((s) => s.gardenDoorState);
  const triggerGardenDoorOpen = useGameStore((s) => s.triggerGardenDoorOpen);
  const completeGardenDoorOpen = useGameStore((s) => s.completeGardenDoorOpen);
  const activeTarget = useGameStore((s) => s.activeTarget);

  const leftPivotRef = useRef<THREE.Group>(null);
  const rightPivotRef = useRef<THREE.Group>(null);
  const waterRef = useRef<THREE.Mesh>(null);
  const spoutWaterRef = useRef<THREE.Mesh>(null);

  const isDoorHighlighted = activeTarget?.id === 'garden-double-door';

  const handleDoorActivate = () => {
    if (gardenDoorState === 'closed') {
      triggerGardenDoorOpen();
    }
  };

  useEffect(() => {
    if (gardenDoorState !== 'opening') return;
    if (!leftPivotRef.current || !rightPivotRef.current) return;

    soundEffects.playDoorOpen();

    const tl = gsap.timeline({
      onComplete: () => {
        completeGardenDoorOpen();
      },
    });

    // Swing cedar double doors wide outward (-Z) clear of the courtyard jambs
    tl.to(
      leftPivotRef.current.rotation,
      {
        y: Math.PI * 0.72,
        duration: 0.95,
        ease: 'power2.inOut',
      },
      0.02,
    );
    tl.to(
      rightPivotRef.current.rotation,
      {
        y: -Math.PI * 0.72,
        duration: 0.95,
        ease: 'power2.inOut',
      },
      0.02,
    );

    return () => {
      tl.kill();
    };
  }, [gardenDoorState, completeGardenDoorOpen]);

  useEffect(() => {
    if (gardenDoorState === 'closed') {
      if (leftPivotRef.current) leftPivotRef.current.rotation.y = 0;
      if (rightPivotRef.current) rightPivotRef.current.rotation.y = 0;
    }
  }, [gardenDoorState]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (waterRef.current) {
      waterRef.current.position.y = 0.255 + Math.sin(t * 2.4) * 0.004;
    }
    if (spoutWaterRef.current) {
      const pulse = 0.94 + Math.sin(t * 7.5) * 0.06;
      spoutWaterRef.current.scale.set(pulse, 1, pulse);
    }
  });

  const gw = GARDEN_DIMS.width; // 11
  const glLen = GARDEN_DIMS.length; // 10.65
  const gh = GARDEN_DIMS.height; // 4.5
  const wt = GARDEN_DIMS.wallThickness; // 0.35
  const zSouth = GARDEN_DIMS.zSouth; // -20.35
  const zNorth = GARDEN_DIMS.zNorth; // -31.0
  const centerZ = GARDEN_DIMS.centerZ; // -25.675

  const dadoH = 1.62;
  const upperH = gh - dadoH - 0.1;
  const upperCenterY = dadoH + 0.1 + upperH / 2;
  const emeraldColor = '#0E5D40';
  const carpetCenterZ = GARDEN_DIMS.bookPosition[2];
  const [fountainX, , fountainZ] = GARDEN_DIMS.fountainPosition;

  return (
    <group name="algerian-zellij-garden">
      {/* ==================== 1. NORTH WALL MAGHREBI PORTAL & CEDAR DOOR (Z = -20.175) ==================== */}
      <group position={[0, 0, -20.175]}>
        {/* Gallery-facing carved 'gebs' horseshoe arch surround */}
        <mesh position={[0, 0, 0.16]} geometry={portalArchGeo} castShadow receiveShadow>
          <meshStandardMaterial
            map={stucco.map}
            normalMap={stucco.normalMap}
            roughnessMap={stucco.roughnessMap}
            roughness={0.84}
          />
        </mesh>

        {/* Gallery-facing Algerian Zellij dado plinth panels flanking the portal */}
        {[-1.49, 1.49].map((px) => (
          <group key={`portal-plinth-${px}`} position={[px, 0, 0.19]}>
            <mesh position={[0, 0.78, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.42, 1.56, 0.05]} />
              <meshStandardMaterial
                map={zellijTrim.map}
                normalMap={zellijTrim.normalMap}
                roughnessMap={zellijTrim.roughnessMap}
                roughness={0.26}
                metalness={0.05}
              />
            </mesh>
            <mesh position={[0, 1.58, 0.005]}>
              <boxGeometry args={[0.45, 0.06, 0.065]} />
              <meshStandardMaterial color={emeraldColor} roughness={0.28} metalness={0.06} />
            </mesh>
          </group>
        ))}

        {/* Garden-facing carved 'gebs' horseshoe arch surround */}
        <mesh
          position={[0, 0, -0.16]}
          rotation={[0, Math.PI, 0]}
          geometry={portalArchGeo}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial
            map={stucco.map}
            normalMap={stucco.normalMap}
            roughnessMap={stucco.roughnessMap}
            roughness={0.84}
          />
        </mesh>

        {/* Zellij threshold carpet connecting gallery terrazzo to courtyard */}
        <mesh position={[0, 0.006, 0]} receiveShadow>
          <boxGeometry args={[2.58, 0.012, 0.56]} />
          <meshStandardMaterial
            map={zellijTrim.map}
            normalMap={zellijTrim.normalMap}
            roughnessMap={zellijTrim.roughnessMap}
            roughness={0.26}
          />
        </mesh>
        <mesh position={[0, 0.008, 0.29]}>
          <boxGeometry args={[2.64, 0.014, 0.05]} />
          <meshStandardMaterial color={emeraldColor} roughness={0.28} />
        </mesh>

        {isDoorHighlighted && gardenDoorState === 'closed' && (
          <pointLight
            position={[0, 1.55, 0.75]}
            intensity={1.7}
            distance={3.0}
            color={PALETTE.warmLight}
          />
        )}

        {/* Left Carved Cedarwood Arched Door Leaf */}
        <group ref={leftPivotRef} position={[-1.28, 0, -0.02]}>
          <mesh
            geometry={leftLeafGeo}
            castShadow
            receiveShadow
            onClick={(e) => {
              e.stopPropagation();
              handleDoorActivate();
            }}
          >
            <meshStandardMaterial
              map={cedarDoor.map}
              normalMap={cedarDoor.normalMap}
              roughnessMap={cedarDoor.roughnessMap}
              roughness={0.48}
              metalness={0.05}
            />
          </mesh>
          {/* Brass rosette & ring knocker on gallery + courtyard sides */}
          {[0.048, -0.048].map((hz, i) => (
            <group key={i} position={[1.08, 1.06, hz]}>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.042, 0.042, 0.014, 16]} />
                <meshStandardMaterial color="#CFA14E" metalness={0.88} roughness={0.24} />
              </mesh>
              <mesh position={[0, -0.04, hz > 0 ? 0.015 : -0.015]}>
                <torusGeometry args={[0.036, 0.007, 10, 18]} />
                <meshStandardMaterial color="#D9B166" metalness={0.9} roughness={0.22} />
              </mesh>
            </group>
          ))}
        </group>

        {/* Right Carved Cedarwood Arched Door Leaf */}
        <group ref={rightPivotRef} position={[1.28, 0, -0.02]}>
          <mesh
            geometry={rightLeafGeo}
            castShadow
            receiveShadow
            onClick={(e) => {
              e.stopPropagation();
              handleDoorActivate();
            }}
          >
            <meshStandardMaterial
              map={cedarDoor.map}
              normalMap={cedarDoor.normalMap}
              roughnessMap={cedarDoor.roughnessMap}
              roughness={0.48}
              metalness={0.05}
            />
          </mesh>
          {[0.048, -0.048].map((hz, i) => (
            <group key={i} position={[-1.08, 1.06, hz]}>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.042, 0.042, 0.014, 16]} />
                <meshStandardMaterial color="#CFA14E" metalness={0.88} roughness={0.24} />
              </mesh>
              <mesh position={[0, -0.04, hz > 0 ? 0.015 : -0.015]}>
                <torusGeometry args={[0.036, 0.007, 10, 18]} />
                <meshStandardMaterial color="#D9B166" metalness={0.9} roughness={0.22} />
              </mesh>
            </group>
          ))}
        </group>
      </group>

      {/* ==================== 2. ALGERIAN COURTYARD FLOOR & PHYSICS ==================== */}
      <RigidBody type="fixed" colliders={false} friction={1}>
        <mesh position={[0, -0.05, centerZ + 0.175]} receiveShadow>
          <boxGeometry args={[gw, 0.1, glLen + 0.35]} />
          <meshStandardMaterial
            map={zellijFloor.map}
            normalMap={zellijFloor.normalMap}
            roughnessMap={zellijFloor.roughnessMap}
            roughness={0.28}
            metalness={0.04}
          />
        </mesh>

        {/* Emerald-green ceramic carpet border framing the garden center table */}
        {[
          { pos: [0, 0.004, carpetCenterZ + 2.1] as [number, number, number], size: [4.3, 0.008, 0.12] as [number, number, number] },
          { pos: [0, 0.004, carpetCenterZ - 2.1] as [number, number, number], size: [4.3, 0.008, 0.12] as [number, number, number] },
          { pos: [-2.1, 0.004, carpetCenterZ] as [number, number, number], size: [0.12, 0.008, 4.3] as [number, number, number] },
          { pos: [2.1, 0.004, carpetCenterZ] as [number, number, number], size: [0.12, 0.008, 4.3] as [number, number, number] },
        ].map((b, idx) => (
          <mesh key={`carpet-border-${idx}`} position={b.pos} receiveShadow>
            <boxGeometry args={b.size} />
            <meshStandardMaterial color={emeraldColor} roughness={0.24} metalness={0.05} />
          </mesh>
        ))}

        {/* ==================== 3. COURTYARD WALLS WITH ALGERIAN ZELLIJ & STUCCO ==================== */}
        {/* West Courtyard Wall (X = -5.5) */}
        <mesh position={[-gw / 2 - wt / 2, dadoH / 2, centerZ]} receiveShadow>
          <boxGeometry args={[wt, dadoH, glLen]} />
          <meshStandardMaterial
            map={zellijWall.map}
            normalMap={zellijWall.normalMap}
            roughnessMap={zellijWall.roughnessMap}
            roughness={0.24}
            metalness={0.05}
          />
        </mesh>
        <mesh position={[-gw / 2 + 0.015, dadoH + 0.05, centerZ]}>
          <boxGeometry args={[0.04, 0.1, glLen]} />
          <meshStandardMaterial color={emeraldColor} roughness={0.28} />
        </mesh>
        <mesh position={[-gw / 2 - wt / 2, upperCenterY, centerZ]} receiveShadow>
          <boxGeometry args={[wt, upperH, glLen]} />
          <meshStandardMaterial
            map={stucco.map}
            normalMap={stucco.normalMap}
            roughnessMap={stucco.roughnessMap}
            roughness={0.86}
          />
        </mesh>
        <CuboidCollider
          args={[wt / 2, gh / 2, glLen / 2]}
          position={[-gw / 2 - wt / 2, gh / 2, centerZ]}
        />

        {/* East Courtyard Wall (X = +5.5) */}
        <mesh position={[gw / 2 + wt / 2, dadoH / 2, centerZ]} receiveShadow>
          <boxGeometry args={[wt, dadoH, glLen]} />
          <meshStandardMaterial
            map={zellijWall.map}
            normalMap={zellijWall.normalMap}
            roughnessMap={zellijWall.roughnessMap}
            roughness={0.24}
            metalness={0.05}
          />
        </mesh>
        <mesh position={[gw / 2 - 0.015, dadoH + 0.05, centerZ]}>
          <boxGeometry args={[0.04, 0.1, glLen]} />
          <meshStandardMaterial color={emeraldColor} roughness={0.28} />
        </mesh>
        <mesh position={[gw / 2 + wt / 2, upperCenterY, centerZ]} receiveShadow>
          <boxGeometry args={[wt, upperH, glLen]} />
          <meshStandardMaterial
            map={stucco.map}
            normalMap={stucco.normalMap}
            roughnessMap={stucco.roughnessMap}
            roughness={0.86}
          />
        </mesh>
        <CuboidCollider
          args={[wt / 2, gh / 2, glLen / 2]}
          position={[gw / 2 + wt / 2, gh / 2, centerZ]}
        />

        {/* North Courtyard Back Wall (Z = -31.0) */}
        <mesh position={[0, dadoH / 2, zNorth - wt / 2]} receiveShadow>
          <boxGeometry args={[gw + wt * 2, dadoH, wt]} />
          <meshStandardMaterial
            map={zellijWall.map}
            normalMap={zellijWall.normalMap}
            roughnessMap={zellijWall.roughnessMap}
            roughness={0.24}
            metalness={0.05}
          />
        </mesh>
        <mesh position={[0, dadoH + 0.05, zNorth + 0.015]}>
          <boxGeometry args={[gw, 0.1, 0.04]} />
          <meshStandardMaterial color={emeraldColor} roughness={0.28} />
        </mesh>
        <mesh position={[0, upperCenterY, zNorth - wt / 2]} receiveShadow>
          <boxGeometry args={[gw + wt * 2, upperH, wt]} />
          <meshStandardMaterial
            map={stucco.map}
            normalMap={stucco.normalMap}
            roughnessMap={stucco.roughnessMap}
            roughness={0.86}
          />
        </mesh>
        <CuboidCollider
          args={[(gw + wt * 2) / 2, gh / 2, wt / 2]}
          position={[0, gh / 2, zNorth - wt / 2]}
        />

        {/* South Courtyard Interior Wall Faces flanking Garden Door (Z = -20.35) */}
        {[-3.4, 3.4].map((sx) => (
          <group key={`south-courtyard-${sx}`} position={[sx, 0, zSouth]}>
            <mesh position={[0, dadoH / 2, -0.025]} receiveShadow>
              <boxGeometry args={[4.2, dadoH, 0.05]} />
              <meshStandardMaterial
                map={zellijWall.map}
                normalMap={zellijWall.normalMap}
                roughnessMap={zellijWall.roughnessMap}
                roughness={0.24}
                metalness={0.05}
              />
            </mesh>
            <mesh position={[0, dadoH + 0.05, -0.03]}>
              <boxGeometry args={[4.2, 0.1, 0.06]} />
              <meshStandardMaterial color={emeraldColor} roughness={0.28} />
            </mesh>
            <mesh position={[0, upperCenterY, -0.025]} receiveShadow>
              <boxGeometry args={[4.2, upperH, 0.05]} />
              <meshStandardMaterial
                map={stucco.map}
                normalMap={stucco.normalMap}
                roughnessMap={stucco.roughnessMap}
                roughness={0.86}
              />
            </mesh>
          </group>
        ))}

        {/* South Courtyard Upper Wall above Garden Door */}
        <mesh position={[0, dadoH + 1.9 + (gh - dadoH - 1.9) / 2, zSouth - 0.025]} receiveShadow>
          <boxGeometry args={[2.7, gh - dadoH - 1.9, 0.05]} />
          <meshStandardMaterial
            map={stucco.map}
            normalMap={stucco.normalMap}
            roughnessMap={stucco.roughnessMap}
            roughness={0.86}
          />
        </mesh>
        {/* South Courtyard Wall Colliders ensuring garden stays enclosed at X=±5.5..±1.3 */}
        <CuboidCollider args={[2.1, gh / 2, 0.1]} position={[-3.4, gh / 2, zSouth - 0.12]} />
        <CuboidCollider args={[2.1, gh / 2, 0.1]} position={[3.4, gh / 2, zSouth - 0.12]} />

        {/* ==================== 4. NORTH COURTYARD ARCHED ALCOVES & RIAD SEATING (image_c2397ab7.png) ==================== */}
        {/* Central Grand Arch with Decorative Carved Cedar Patio Door */}
        <group position={[0, 1.72, zNorth]}>
          <mesh geometry={centralAlcoveArchGeo} castShadow receiveShadow>
            <meshStandardMaterial
              map={stucco.map}
              normalMap={stucco.normalMap}
              roughnessMap={stucco.roughnessMap}
              roughness={0.84}
            />
          </mesh>
          <BrassCourtyardLantern position={[0, 2.05, 0.24]} />
        </group>
        {/* Carved Cedar Decorative Alcove Door inside North Central Arch */}
        <mesh position={[0, 1.38, zNorth + 0.06]} castShadow>
          <boxGeometry args={[1.6, 2.75, 0.06]} />
          <meshStandardMaterial
            map={cedarDoor.map}
            normalMap={cedarDoor.normalMap}
            roughnessMap={cedarDoor.roughnessMap}
            roughness={0.5}
          />
        </mesh>

        {/* Side Horseshoe Arched Alcoves with Cushioned Benches & Cedar Tables */}
        {[-3.05, 3.05].map((ax) => (
          <group key={`north-alcove-${ax}`} position={[ax, 0, zNorth]}>
            <mesh position={[0, 1.72, 0]} geometry={alcoveArchGeo} castShadow receiveShadow>
              <meshStandardMaterial
                map={stucco.map}
                normalMap={stucco.normalMap}
                roughnessMap={stucco.roughnessMap}
                roughness={0.84}
              />
            </mesh>
            {/* Zellij-faced masonry pillars framing the arch */}
            {[-0.98, 0.98].map((px) => (
              <group key={px} position={[px, 0, 0.11]}>
                <mesh position={[0, 0.82, 0]} castShadow receiveShadow>
                  <boxGeometry args={[0.36, 1.64, 0.22]} />
                  <meshStandardMaterial
                    map={zellijTrim.map}
                    normalMap={zellijTrim.normalMap}
                    roughnessMap={zellijTrim.roughnessMap}
                    roughness={0.24}
                  />
                </mesh>
                <mesh position={[0, 1.67, 0]}>
                  <boxGeometry args={[0.4, 0.08, 0.25]} />
                  <meshStandardMaterial color={emeraldColor} roughness={0.26} />
                </mesh>
              </group>
            ))}
            {/* Cozy cushioned bench & round cedar tea table */}
            <mesh position={[0, 0.24, 0.22]} castShadow receiveShadow>
              <boxGeometry args={[1.45, 0.44, 0.44]} />
              <meshStandardMaterial color="#6D3B18" roughness={0.7} />
            </mesh>
            <mesh position={[0, 0.49, 0.22]} castShadow>
              <boxGeometry args={[1.4, 0.1, 0.4]} />
              <meshStandardMaterial color="#F2ECE1" roughness={0.9} />
            </mesh>
            <group position={[0, 0, 0.72]}>
              <mesh position={[0, 0.42, 0]} castShadow>
                <cylinderGeometry args={[0.32, 0.32, 0.04, 16]} />
                <meshStandardMaterial color="#7C4319" roughness={0.55} />
              </mesh>
              <mesh position={[0, 0.21, 0]} castShadow>
                <cylinderGeometry args={[0.06, 0.14, 0.42, 10]} />
                <meshStandardMaterial color="#653513" roughness={0.62} />
              </mesh>
            </group>
            <BrassCourtyardLantern position={[0, 3.65, 0.24]} />
          </group>
        ))}

        {/* West & East Courtyard Wall Decorative Arched Pilasters */}
        {[-23.6, -27.7].map((pz) => (
          <group key={`side-arches-${pz}`}>
            <mesh
              position={[-gw / 2, 1.72, pz]}
              rotation={[0, Math.PI / 2, 0]}
              geometry={alcoveArchGeo}
              castShadow
              receiveShadow
            >
              <meshStandardMaterial
                map={stucco.map}
                normalMap={stucco.normalMap}
                roughnessMap={stucco.roughnessMap}
                roughness={0.84}
              />
            </mesh>
            <mesh
              position={[gw / 2, 1.72, pz]}
              rotation={[0, -Math.PI / 2, 0]}
              geometry={alcoveArchGeo}
              castShadow
              receiveShadow
            >
              <meshStandardMaterial
                map={stucco.map}
                normalMap={stucco.normalMap}
                roughnessMap={stucco.roughnessMap}
                roughness={0.84}
              />
            </mesh>
          </group>
        ))}

        {/* ==================== 5. SCALLOPED MARBLE & ZELLIJ FOUNTAIN (NORTH ALCOVE PROMENADE) ==================== */}
        <group
          position={[fountainX, 0, fountainZ]}
          scale={0.56}
          userData={{ ignoreCameraOcclusion: true }}
        >
          {/* Octagonal zellij basin wall */}
          <mesh position={[0, 0.14, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[1.18, 1.24, 0.28, 8]} />
            <meshStandardMaterial
              map={zellijTrim.map}
              normalMap={zellijTrim.normalMap}
              roughnessMap={zellijTrim.roughnessMap}
              roughness={0.22}
            />
          </mesh>
          {/* Emerald ceramic coping ring */}
          <mesh position={[0, 0.29, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <torusGeometry args={[1.16, 0.055, 8, 8]} />
            <meshStandardMaterial color={emeraldColor} roughness={0.24} metalness={0.06} />
          </mesh>
          {/* Shimmering turquoise-emerald pool */}
          <mesh
            ref={waterRef}
            position={[0, 0.255, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            raycast={() => null}
          >
            <circleGeometry args={[1.12, 24]} />
            <meshStandardMaterial
              color="#2A9D8F"
              roughness={0.08}
              metalness={0.22}
              transparent
              opacity={0.88}
            />
          </mesh>
          {/* White sculpted marble pedestal & scalloped lotus basin */}
          <mesh position={[0, 0.44, 0]} castShadow>
            <cylinderGeometry args={[0.14, 0.24, 0.56, 16]} />
            <meshStandardMaterial color="#F2EFE9" roughness={0.32} />
          </mesh>
          <mesh position={[0, 0.74, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.48, 0.18, 0.16, 14]} />
            <meshStandardMaterial color="#F7F5F0" roughness={0.28} />
          </mesh>
          <mesh position={[0, 0.84, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.42, 16]} />
            <meshStandardMaterial color="#38B2A3" roughness={0.08} metalness={0.2} />
          </mesh>
          {/* Brass finial spout & gentle water jet */}
          <mesh position={[0, 0.94, 0]} castShadow>
            <cylinderGeometry args={[0.026, 0.045, 0.24, 12]} />
            <meshStandardMaterial color="#CFA14E" metalness={0.88} roughness={0.24} />
          </mesh>
          <mesh ref={spoutWaterRef} position={[0, 1.08, 0]} raycast={() => null}>
            <coneGeometry args={[0.06, 0.22, 12]} />
            <meshStandardMaterial
              color="#D4F5F2"
              transparent
              opacity={0.62}
              roughness={0.1}
            />
          </mesh>
        </group>

        {/* ==================== 6. LUSH CORNER GARDEN PLANTERS & MEDITERRANEAN FLORA ==================== */}
        {[
          { x: -4.45, z: -21.85, scale: 1.05, flower: '#FAF7F0' },
          { x: 4.45, z: -21.85, scale: 0.96, flower: '#E85A71' },
          { x: -4.45, z: -29.2, scale: 0.98, flower: '#E85A71' },
          { x: 4.45, z: -29.2, scale: 1.08, flower: '#FAF7F0' },
        ].map((bed, idx) => (
          <group key={`garden-bed-${idx}`} position={[bed.x, 0, bed.z]}>
            {/* Raised zellij planter enclosure */}
            <mesh position={[0, 0.14, 0]} castShadow receiveShadow>
              <boxGeometry args={[1.7, 0.28, 2.1]} />
              <meshStandardMaterial
                map={zellijTrim.map}
                normalMap={zellijTrim.normalMap}
                roughnessMap={zellijTrim.roughnessMap}
                roughness={0.26}
              />
            </mesh>
            {/* Emerald planter rim */}
            <mesh position={[0, 0.29, 0]}>
              <boxGeometry args={[1.76, 0.05, 2.16]} />
              <meshStandardMaterial color={emeraldColor} roughness={0.28} />
            </mesh>
            {/* Rich garden soil */}
            <mesh position={[0, 0.285, 0]} receiveShadow>
              <boxGeometry args={[1.56, 0.06, 1.96]} />
              <meshStandardMaterial color="#362417" roughness={0.96} />
            </mesh>

            <OrangeTree position={[0, 0.28, 0]} scale={bed.scale} />
            <FloweringShrub
              position={[bed.x < 0 ? 0.36 : -0.36, 0.28, 0.56]}
              flowerColor={bed.flower}
            />
            <FloweringShrub
              position={[bed.x < 0 ? 0.32 : -0.32, 0.28, -0.58]}
              flowerColor={bed.flower}
            />
          </group>
        ))}

        {/* Un-nested world-space planter colliders (never inside scaled/offset groups) */}
        {[
          { x: -4.45, z: -21.85 },
          { x: 4.45, z: -21.85 },
          { x: -4.45, z: -29.2 },
          { x: 4.45, z: -29.2 },
        ].map((bed, idx) => (
          <CuboidCollider
            key={`garden-bed-collider-${idx}`}
            args={[0.88, 0.65, 1.08]}
            position={[bed.x, 0.65, bed.z]}
          />
        ))}

        {/* Terracotta pots flanking courtyard doorway & central fountain view */}
        <TerracottaPlanterPot position={[-1.95, 0, zSouth - 0.52]} />
        <TerracottaPlanterPot position={[1.95, 0, zSouth - 0.52]} />
        <TerracottaPlanterPot position={[-2.15, 0, zNorth + 0.68]} />
        <TerracottaPlanterPot position={[2.15, 0, zNorth + 0.68]} />

        {/* ==================== 7. GLAZED EMERALD COURTYARD EAVES & OPEN SKY ==================== */}
        {/* Emerald tiled roof eaves framing the sunlit courtyard sky */}
        <mesh position={[0, gh + 0.08, zNorth + 0.28]} rotation={[0.38, 0, 0]} castShadow>
          <boxGeometry args={[gw + 0.5, 0.1, 0.72]} />
          <meshStandardMaterial color={emeraldColor} roughness={0.32} />
        </mesh>
        <mesh position={[0, gh + 0.08, zSouth - 0.28]} rotation={[-0.38, 0, 0]} castShadow>
          <boxGeometry args={[gw + 0.5, 0.1, 0.72]} />
          <meshStandardMaterial color={emeraldColor} roughness={0.32} />
        </mesh>
        <mesh position={[-gw / 2 + 0.28, gh + 0.08, centerZ]} rotation={[0, 0, -0.38]} castShadow>
          <boxGeometry args={[0.72, 0.1, glLen + 0.4]} />
          <meshStandardMaterial color={emeraldColor} roughness={0.32} />
        </mesh>
        <mesh position={[gw / 2 - 0.28, gh + 0.08, centerZ]} rotation={[0, 0, 0.38]} castShadow>
          <boxGeometry args={[0.72, 0.1, glLen + 0.4]} />
          <meshStandardMaterial color={emeraldColor} roughness={0.32} />
        </mesh>
      </RigidBody>

      {/* Fountain collider in its own unscaled RigidBody at exact world coordinates */}
      <RigidBody type="fixed" colliders={false} position={[fountainX, 0, fountainZ]}>
        <CylinderCollider args={[0.45, 0.7]} position={[0, 0.45, 0]} />
      </RigidBody>

      {/* Chaâbi Ensemble Showcase at the back ('au fond') of the courtyard facing the door (+Z) */}
      <Cha3biGardenShowcase
        position={GARDEN_DIMS.cha3biPosition}
        rotation={[0, 0, 0]}
      />

      {/* Motorcycle showcase parked in the East courtyard terrace bay */}
      <GardenMotorcycleShowcase
        position={[3.85, 0, -25.6]}
        rotation={[0, -Math.PI * 0.65, 0]}
      />

      {/* Abdou standing model showcase parked in the West courtyard terrace bay */}
      <AbdouGardenShowcase
        position={GARDEN_DIMS.abdouPosition}
        rotation={[0, Math.PI * 0.65, 0]}
      />

      {/* Open Sunlit Mediterranean Sky Canopy strictly above courtyard (Y >= 4.55) */}
      <group position={[0, gh + 3.2, centerZ]}>
        {/* Sky ceiling */}
        <mesh position={[0, 3.2, 0]} rotation={[Math.PI / 2, 0, 0]} raycast={() => null}>
          <planeGeometry args={[gw + 0.8, glLen + 0.8]} />
          <meshBasicMaterial map={skyTex} fog={false} />
        </mesh>
        {/* 4 sky walls wrapping up from Y=4.55 so zero dark void is visible overhead */}
        <mesh position={[0, 0, -glLen / 2 - 0.2]} raycast={() => null}>
          <planeGeometry args={[gw + 0.8, 6.5]} />
          <meshBasicMaterial map={skyTex} fog={false} />
        </mesh>
        <mesh position={[0, 0, glLen / 2 + 0.2]} rotation={[0, Math.PI, 0]} raycast={() => null}>
          <planeGeometry args={[gw + 0.8, 6.5]} />
          <meshBasicMaterial map={skyTex} fog={false} />
        </mesh>
        <mesh position={[-gw / 2 - 0.2, 0, 0]} rotation={[0, Math.PI / 2, 0]} raycast={() => null}>
          <planeGeometry args={[glLen + 0.8, 6.5]} />
          <meshBasicMaterial map={skyTex} fog={false} />
        </mesh>
        <mesh position={[gw / 2 + 0.2, 0, 0]} rotation={[0, -Math.PI / 2, 0]} raycast={() => null}>
          <planeGeometry args={[glLen + 0.8, 6.5]} />
          <meshBasicMaterial map={skyTex} fog={false} />
        </mesh>
      </group>

      {/* Warm Mediterranean Courtyard Sunlight */}
      <pointLight
        position={[0, 5.4, centerZ]}
        intensity={16}
        distance={22}
        decay={1.4}
        color="#FFF5DF"
      />
      <pointLight
        position={[0, 2.4, fountainZ]}
        intensity={4.2}
        distance={11}
        decay={1.6}
        color="#FFE9C4"
      />
    </group>
  );
}
