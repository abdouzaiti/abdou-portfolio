import {
  Component,
  type ReactNode,
  Suspense,
  useEffect,
  useMemo,
  useRef,
} from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { PALETTE } from '../app/GameState';
import { playerWorldPos } from '../camera/ThirdPersonCamera';
import { useGameStore } from '../stores/gameStore';

export interface GirlfriendCharacterProps {
  speedRef: React.MutableRefObject<number>;
  isRunningRef: React.MutableRefObject<boolean>;
  modelUrl?: string;
  targetHeight?: number;
  recolorPinkToWhite?: boolean;
}

interface SharedGaitState {
  phase: number;
  walkBlend: number;
  runBlend: number;
}

interface InternalGLBProps extends GirlfriendCharacterProps {
  activeRef: React.MutableRefObject<boolean>;
  sharedGaitRef: React.MutableRefObject<SharedGaitState>;
}

interface GaitUniforms {
  uGaitPhase: { value: number };
  uWalkBlend: { value: number };
  uRunBlend: { value: number };
  uIdleTime: { value: number };
  uModelHeight: { value: number };
  uMinY: { value: number };
}

interface PivotRig {
  root: THREE.Group;
  leftArmPivot: THREE.Group | null;
  rightArmPivot: THREE.Group | null;
  leftLegPivot: THREE.Group | null;
  rightLegPivot: THREE.Group | null;
  gaitUniforms: GaitUniforms | null;
  disposableMaterials: THREE.Material[];
  baseY: number;
}

const LEFT_ARM_NAMES = new Set(['Upper arm -1', 'Forearm -1', 'Hand -1']);
const RIGHT_ARM_NAMES = new Set(['Upper arm 1', 'Forearm 1', 'Hand 1']);
const LEFT_LEG_NAMES = new Set([
  'Lower leg -1',
  'Foot -1',
  'Sandal sole -1',
  'Sandal strap -1',
]);
const RIGHT_LEG_NAMES = new Set([
  'Lower leg 1',
  'Foot 1',
  'Sandal sole 1',
  'Sandal strap 1',
]);

const GAIT_GLSL_COMMON = /* glsl */ `
uniform float uGaitPhase;
uniform float uWalkBlend;
uniform float uRunBlend;
uniform float uIdleTime;
uniform float uModelHeight;
uniform float uMinY;

mat3 gaitRotX(float a) {
  float c = cos(a);
  float s = sin(a);
  return mat3(
    1.0, 0.0, 0.0,
    0.0,   c,   s,
    0.0,  -s,   c
  );
}

mat3 gaitRotY(float a) {
  float c = cos(a);
  float s = sin(a);
  return mat3(
      c, 0.0, -s,
    0.0, 1.0, 0.0,
      s, 0.0,  c
  );
}

void applyProceduralWalk(
  in vec3 inPos,
  in vec3 inNormal,
  out vec3 outPos,
  out vec3 outNormal
) {
  vec3 p = inPos;
  vec3 n = inNormal;

  float H = max(uModelHeight, 0.01);
  float h = clamp((p.y - uMinY) / H, 0.0, 1.0);

  // Clean left/right leg separation (0 = left, 1 = right)
  float rightSide = smoothstep(-0.025, 0.025, p.x);

  float leftPhase = uGaitPhase;
  float rightPhase = uGaitPhase + 3.14159265;

  float hipAmp = mix(0.42, 0.62, uRunBlend);
  float kneeAmp = mix(0.72, 1.08, uRunBlend);
  float ankleAmp = mix(0.28, 0.38, uRunBlend);
  float armAmp = mix(0.22, 0.38, uRunBlend);
  float twistAmp = mix(0.085, 0.13, uRunBlend);

  // Left leg biomechanics
  float sL = sin(leftPhase);
  float cL = cos(leftPhase);
  float hipL = -sL * hipAmp;
  float kneeL = smoothstep(-0.25, 0.95, cL) * kneeAmp;
  float ankleL = (max(0.0, -sL) - 0.65 * max(0.0, sL)) * ankleAmp;

  // Right leg biomechanics
  float sR = sin(rightPhase);
  float cR = cos(rightPhase);
  float hipR = -sR * hipAmp;
  float kneeR = smoothstep(-0.25, 0.95, cR) * kneeAmp;
  float ankleR = (max(0.0, -sR) - 0.65 * max(0.0, sR)) * ankleAmp;

  float hipAng = mix(hipL, hipR, rightSide);
  float kneeAng = mix(kneeL, kneeR, rightSide);
  float ankleAng = mix(ankleL, ankleR, rightSide);

  float yAnkle = uMinY + 0.068 * H;
  float yKnee  = uMinY + 0.255 * H;
  float yHip   = uMinY + 0.445 * H;
  float yShoulder = uMinY + 0.78 * H;

  // 1. Ankle / foot flex (heel-strike & toe-off)
  float wAnkle = (1.0 - smoothstep(0.04, 0.09, h)) * uWalkBlend;
  if (wAnkle > 0.001) {
    mat3 mAnkle = gaitRotX(ankleAng * wAnkle);
    vec3 pivotA = vec3(0.0, yAnkle, 0.0);
    p = pivotA + mAnkle * (p - pivotA);
    n = mAnkle * n;
  }

  // 2. Knee flexion during swing-through
  float wKnee = (1.0 - smoothstep(0.21, 0.285, h)) * uWalkBlend;
  if (wKnee > 0.001) {
    mat3 mKnee = gaitRotX(kneeAng * wKnee);
    vec3 pivotK = vec3(0.0, yKnee, 0.0);
    p = pivotK + mKnee * (p - pivotK);
    n = mKnee * n;
  }

  // 3. Hip swing with smooth pelvis/crotch transition
  float legHeightMask = 1.0 - smoothstep(0.32, 0.45, h);
  float crotchEase = mix(smoothstep(0.0, 0.048, abs(inPos.x)), 1.0, 1.0 - smoothstep(0.31, 0.42, h));
  float wHip = legHeightMask * crotchEase * uWalkBlend;
  if (wHip > 0.001) {
    mat3 mHip = gaitRotX(hipAng * wHip);
    vec3 pivotH = vec3(0.0, yHip, 0.0);
    p = pivotH + mHip * (p - pivotH);
    n = mHip * n;
  }

  // 4. Outer arm / sleeve counter-swing
  float armMask = smoothstep(0.17, 0.23, abs(inPos.x)) * smoothstep(0.43, 0.50, h) * (1.0 - smoothstep(0.75, 0.83, h)) * uWalkBlend;
  if (armMask > 0.001) {
    float armAng = mix(sL, sR, rightSide) * armAmp;
    mat3 mArm = gaitRotX(armAng * armMask);
    vec3 pivotS = vec3(0.0, yShoulder, 0.0);
    p = pivotS + mArm * (p - pivotS);
    n = mArm * n;
  }

  // 5. Natural upper-torso counter-twist
  float wTorso = smoothstep(0.43, 0.74, h) * (1.0 - smoothstep(0.84, 0.94, h)) * uWalkBlend;
  if (wTorso > 0.001) {
    mat3 mTorso = gaitRotY(-sin(uGaitPhase) * twistAmp * wTorso);
    p = mTorso * p;
    n = mTorso * n;
  }

  // 6. Subtle idle breathing
  float idleMask = smoothstep(0.54, 0.76, h) * (1.0 - smoothstep(0.82, 0.92, h)) * (1.0 - uWalkBlend);
  p.z += sin(uIdleTime * 1.8) * 0.004 * idleMask;

  outPos = p;
  outNormal = normalize(n);
}
`;

function injectGaitVertexShader(
  material: THREE.Material,
  uniforms: GaitUniforms,
  includeNormals: boolean,
  recolorPinkToWhite = false,
) {
  material.customProgramCacheKey = () =>
    includeNormals
      ? recolorPinkToWhite
        ? 'gait-pbr-white-v1'
        : 'gait-pbr-v1'
      : 'gait-depth-v1';

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uGaitPhase = uniforms.uGaitPhase;
    shader.uniforms.uWalkBlend = uniforms.uWalkBlend;
    shader.uniforms.uRunBlend = uniforms.uRunBlend;
    shader.uniforms.uIdleTime = uniforms.uIdleTime;
    shader.uniforms.uModelHeight = uniforms.uModelHeight;
    shader.uniforms.uMinY = uniforms.uMinY;

    const useWhiteOutfit = includeNormals && recolorPinkToWhite;
    shader.vertexShader = shader.vertexShader.replace(
      '#include <common>',
      `#include <common>\n${useWhiteOutfit ? 'varying vec3 vCharLocalPos;\n' : ''}${GAIT_GLSL_COMMON}`,
    );

    if (includeNormals) {
      shader.vertexShader = shader.vertexShader.replace(
        '#include <beginnormal_vertex>',
        `
        #include <beginnormal_vertex>
        vec3 _gaitPos;
        vec3 _gaitNormal;
        applyProceduralWalk(position, objectNormal, _gaitPos, _gaitNormal);
        objectNormal = _gaitNormal;
        `,
      );
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        ${useWhiteOutfit ? 'vCharLocalPos = position;' : ''}
        transformed = _gaitPos;
        `,
      );

      if (useWhiteOutfit) {
        shader.fragmentShader = shader.fragmentShader
          .replace(
            '#include <common>',
            `#include <common>
uniform float uModelHeight;
uniform float uMinY;
varying vec3 vCharLocalPos;`,
          )
          .replace(
            '#include <map_fragment>',
            `#include <map_fragment>
float _charH = clamp((vCharLocalPos.y - uMinY) / max(uModelHeight, 0.01), 0.0, 1.0);
float _belowNeck = 1.0 - smoothstep(0.865, 0.885, _charH);
if (_belowNeck > 0.001) {
  float _bOverG = diffuseColor.b / max(diffuseColor.g, 0.004);
  float _rOverG = diffuseColor.r / max(diffuseColor.g, 0.004);
  float _pinkMask = smoothstep(1.01, 1.14, _bOverG) * smoothstep(1.03, 1.15, _rOverG) * _belowNeck;
  float _luma = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
  float _clothPeak = max(diffuseColor.r, diffuseColor.b);
  float _whiteShade = clamp(mix(_luma, _clothPeak, 0.68) * 0.94 + 0.09, 0.18, 0.88);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(_whiteShade), _pinkMask);
}`,
          );
      }
    } else {
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        vec3 _gaitPos;
        vec3 _gaitNormal;
        applyProceduralWalk(position, vec3(0.0, 1.0, 0.0), _gaitPos, _gaitNormal);
        transformed = _gaitPos;
        `,
      );
    }
  };
  material.needsUpdate = true;
}

function buildPivotedRig(
  sourceScene: THREE.Object3D,
  targetHeight: number,
  hasEmbeddedAnimations: boolean,
  recolorPinkToWhite = false,
): PivotRig {
  const cloned = sourceScene.clone(true);
  const disposableMaterials: THREE.Material[] = [];

  // Check if model uses named articulated sub-meshes
  let hasNamedLimbs = false;
  let hasSkinnedMesh = false;
  const rawMeshes: THREE.Mesh[] = [];

  cloned.traverse((obj) => {
    if ((obj as THREE.SkinnedMesh).isSkinnedMesh) {
      hasSkinnedMesh = true;
    }
    if (
      LEFT_ARM_NAMES.has(obj.name) ||
      RIGHT_ARM_NAMES.has(obj.name) ||
      LEFT_LEG_NAMES.has(obj.name) ||
      RIGHT_LEG_NAMES.has(obj.name)
    ) {
      hasNamedLimbs = true;
    }
    if ((obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      if (!mesh.geometry.attributes.normal) {
        mesh.geometry.computeVertexNormals();
      }
      rawMeshes.push(mesh);
    }
  });

  // Auto-detect Z-up vs Y-up exported GLBs so the character always stands upright
  cloned.updateMatrixWorld(true);
  const sourceBox = new THREE.Box3().setFromObject(cloned);
  const sourceSize = new THREE.Vector3();
  sourceBox.getSize(sourceSize);
  const isZUp = sourceSize.z > sourceSize.y * 1.35;

  const orientationWrapper = new THREE.Group();
  if (isZUp) {
    orientationWrapper.rotation.x = -Math.PI / 2;
  }
  orientationWrapper.add(cloned);
  orientationWrapper.updateMatrixWorld(true);

  const rawBox = new THREE.Box3().setFromObject(orientationWrapper);
  const rawSize = new THREE.Vector3();
  rawBox.getSize(rawSize);
  const scaleFactor = rawSize.y > 0.01 ? targetHeight / rawSize.y : 1;

  const root = new THREE.Group();
  orientationWrapper.scale.setScalar(scaleFactor);
  orientationWrapper.updateMatrixWorld(true);

  const scaledBox = new THREE.Box3().setFromObject(orientationWrapper);
  const center = new THREE.Vector3();
  scaledBox.getCenter(center);
  orientationWrapper.position.set(-center.x, -scaledBox.min.y, -center.z);
  orientationWrapper.updateMatrixWorld(true);

  root.add(orientationWrapper);

  // Setup named-limb pivot hierarchy if present
  const createLimbPivot = (names: Set<string>): THREE.Group | null => {
    const matches: THREE.Object3D[] = [];
    cloned.traverse((child) => {
      if (names.has(child.name)) {
        matches.push(child);
      }
    });
    if (matches.length === 0) return null;

    const parentNode = matches[0].parent ?? cloned;
    const limbBox = new THREE.Box3();
    for (const part of matches) {
      limbBox.expandByObject(part);
    }
    const limbCenter = new THREE.Vector3();
    limbBox.getCenter(limbCenter);

    const worldJoint = new THREE.Vector3(
      limbCenter.x,
      limbBox.max.y - 0.04 * scaleFactor,
      limbCenter.z,
    );
    const localJoint = parentNode.worldToLocal(worldJoint.clone());

    const pivot = new THREE.Group();
    pivot.position.copy(localJoint);
    parentNode.add(pivot);

    for (const part of matches) {
      part.position.sub(localJoint);
      pivot.add(part);
    }

    return pivot;
  };

  const leftArmPivot = createLimbPivot(LEFT_ARM_NAMES);
  const rightArmPivot = createLimbPivot(RIGHT_ARM_NAMES);
  const leftLegPivot = createLimbPivot(LEFT_LEG_NAMES);
  const rightLegPivot = createLimbPivot(RIGHT_LEG_NAMES);

  // For single-mesh static GLBs (no embedded animations, no skeleton, no named limb sub-meshes),
  // attach GPU vertex-level articulated walk kinematics via onBeforeCompile
  let gaitUniforms: GaitUniforms | null = null;
  if (!hasEmbeddedAnimations && !hasSkinnedMesh && !hasNamedLimbs && rawMeshes.length > 0) {
    // Measure unscaled local geometry Y bounds
    let localMinY = Infinity;
    let localMaxY = -Infinity;
    for (const mesh of rawMeshes) {
      if (!mesh.geometry.boundingBox) {
        mesh.geometry.computeBoundingBox();
      }
      if (mesh.geometry.boundingBox) {
        localMinY = Math.min(localMinY, mesh.geometry.boundingBox.min.y);
        localMaxY = Math.max(localMaxY, mesh.geometry.boundingBox.max.y);
      }
    }
    const localHeight =
      Number.isFinite(localMinY) && localMaxY > localMinY
        ? localMaxY - localMinY
        : rawSize.y;

    gaitUniforms = {
      uGaitPhase: { value: 0 },
      uWalkBlend: { value: 0 },
      uRunBlend: { value: 0 },
      uIdleTime: { value: 0 },
      uModelHeight: { value: localHeight },
      uMinY: { value: Number.isFinite(localMinY) ? localMinY : 0 },
    };

    for (const mesh of rawMeshes) {
      const srcMats = Array.isArray(mesh.material)
        ? mesh.material
        : [mesh.material];
      const clonedMats = srcMats.map((m) => {
        const cm = m.clone();
        if (
          cm instanceof THREE.MeshStandardMaterial &&
          !cm.map &&
          cm.roughness > 0.9
        ) {
          cm.roughness = 0.74;
          cm.metalness = 0.04;
        }
        injectGaitVertexShader(cm, gaitUniforms!, true, recolorPinkToWhite);
        disposableMaterials.push(cm);
        return cm;
      });
      mesh.material = Array.isArray(mesh.material)
        ? clonedMats
        : clonedMats[0];

      const depthMat = new THREE.MeshDepthMaterial({
        depthPacking: THREE.RGBADepthPacking,
      });
      injectGaitVertexShader(depthMat, gaitUniforms, false);
      mesh.customDepthMaterial = depthMat;
      disposableMaterials.push(depthMat);
    }
  } else {
    for (const mesh of rawMeshes) {
      if (
        mesh.material instanceof THREE.MeshStandardMaterial &&
        !mesh.material.map &&
        mesh.material.roughness > 0.9
      ) {
        const clonedMat = mesh.material.clone();
        clonedMat.roughness = 0.74;
        clonedMat.metalness = 0.04;
        mesh.material = clonedMat;
        disposableMaterials.push(clonedMat);
      }
    }
  }

  return {
    root,
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
    gaitUniforms,
    disposableMaterials,
    baseY: 0,
  };
}

function GirlfriendGLBModel({
  speedRef,
  isRunningRef,
  modelUrl = '/models/her.glb',
  targetHeight = 1.66,
  recolorPinkToWhite = false,
  activeRef,
  sharedGaitRef,
}: InternalGLBProps) {
  const gltf = useGLTF(modelUrl);
  const animRootRef = useRef<THREE.Group>(null);

  const hasEmbeddedAnimations = gltf.animations.length > 0;

  const rig = useMemo(
    () =>
      buildPivotedRig(
        gltf.scene,
        targetHeight,
        hasEmbeddedAnimations,
        recolorPinkToWhite,
      ),
    [gltf.scene, targetHeight, hasEmbeddedAnimations, recolorPinkToWhite],
  );

  // Setup AnimationMixer if the GLB ships embedded clips
  const mixerSetup = useMemo(() => {
    if (!hasEmbeddedAnimations) return null;
    const mixer = new THREE.AnimationMixer(rig.root);
    const clips = gltf.animations;
    const walkClip =
      clips.find((c) => /walk/i.test(c.name)) ?? clips[0] ?? null;
    const idleClip = clips.find((c) => /idle|stand/i.test(c.name)) ?? null;
    const runClip = clips.find((c) => /run|jog/i.test(c.name)) ?? null;

    const walkAction = walkClip ? mixer.clipAction(walkClip) : null;
    const idleAction = idleClip ? mixer.clipAction(idleClip) : null;
    const runAction = runClip ? mixer.clipAction(runClip) : null;

    idleAction?.play();
    walkAction?.play();
    runAction?.play();

    return { mixer, idleAction, walkAction, runAction };
  }, [hasEmbeddedAnimations, gltf.animations, rig.root]);

  useEffect(() => {
    const assetKey = modelUrl.includes('hergarden') ? 'hergarden' : 'her';
    useGameStore.getState().reportAssetLoaded(assetKey);
    return () => {
      mixerSetup?.mixer.stopAllAction();
      for (const mat of rig.disposableMaterials) {
        mat.dispose();
      }
    };
  }, [rig, mixerSetup, modelUrl]);

  useFrame((state, delta) => {
    if (!activeRef.current) return;

    const dt = Math.min(delta, 0.05);
    const speed = speedRef.current;
    const isMoving = speed > 0.12;
    const isRunning = isRunningRef.current && isMoving;

    const targetWalk = isMoving ? THREE.MathUtils.clamp(speed / 2.2, 0.25, 1) : 0;
    const targetRun = isRunning ? 1 : 0;

    const gait = sharedGaitRef.current;
    gait.walkBlend = THREE.MathUtils.damp(gait.walkBlend, targetWalk, 12, dt);
    gait.runBlend = THREE.MathUtils.damp(gait.runBlend, targetRun, 10, dt);

    const walkBlend = gait.walkBlend;
    const runBlend = gait.runBlend;

    // Advance stride phase proportionally to locomotion speed
    if (walkBlend > 0.01) {
      const freq = THREE.MathUtils.lerp(6.8, 10.6, runBlend);
      gait.phase += dt * freq * (0.45 + 0.55 * walkBlend);
    }

    const phase = gait.phase;

    // 1. Update embedded GLTF AnimationMixer if available
    if (mixerSetup) {
      const { mixer, idleAction, walkAction, runAction } = mixerSetup;
      if (idleAction) idleAction.setEffectiveWeight(1 - walkBlend);
      if (walkAction) {
        walkAction.setEffectiveWeight(walkBlend * (1 - runBlend));
        walkAction.timeScale = 0.85 + walkBlend * 0.35;
      }
      if (runAction) {
        runAction.setEffectiveWeight(walkBlend * runBlend);
      }
      mixer.update(dt);
    }

    // 2. Update GPU articulated walk shader uniforms for single-mesh GLB
    if (rig.gaitUniforms) {
      rig.gaitUniforms.uGaitPhase.value = phase;
      rig.gaitUniforms.uWalkBlend.value = walkBlend;
      rig.gaitUniforms.uRunBlend.value = runBlend;
      rig.gaitUniforms.uIdleTime.value = state.clock.elapsedTime;
    }

    // 3. Whole-body vertical gait bounce, stride lean, and natural hip sway
    if (animRootRef.current) {
      const idleBreath = Math.sin(state.clock.elapsedTime * 1.9) * 0.004;
      const walkBob =
        (1 - Math.abs(Math.sin(phase))) *
        (isRunning ? 0.042 : 0.024) *
        walkBlend;
      const targetY = rig.baseY + (walkBlend > 0.02 ? walkBob : idleBreath);
      animRootRef.current.position.y = THREE.MathUtils.damp(
        animRootRef.current.position.y,
        targetY,
        14,
        dt,
      );

      const targetLeanX = (isRunning ? 0.11 : 0.05) * walkBlend;
      const targetSwayZ =
        Math.sin(phase) * (isRunning ? 0.032 : 0.02) * walkBlend;
      animRootRef.current.rotation.x = THREE.MathUtils.damp(
        animRootRef.current.rotation.x,
        targetLeanX,
        10,
        dt,
      );
      animRootRef.current.rotation.z = THREE.MathUtils.damp(
        animRootRef.current.rotation.z,
        targetSwayZ,
        10,
        dt,
      );
    }

    // 4. Fallback articulated named-limb pivots if present
    const armAmp = (isRunning ? 0.42 : 0.24) * walkBlend;
    const legAmp = (isRunning ? 0.34 : 0.22) * walkBlend;
    const swing = Math.sin(phase);

    if (rig.leftArmPivot) {
      const target = isMoving
        ? swing * armAmp
        : Math.sin(state.clock.elapsedTime * 1.4) * 0.02;
      rig.leftArmPivot.rotation.x = THREE.MathUtils.damp(
        rig.leftArmPivot.rotation.x,
        target,
        12,
        dt,
      );
    }
    if (rig.rightArmPivot) {
      const target = isMoving
        ? -swing * armAmp
        : -Math.sin(state.clock.elapsedTime * 1.4) * 0.02;
      rig.rightArmPivot.rotation.x = THREE.MathUtils.damp(
        rig.rightArmPivot.rotation.x,
        target,
        12,
        dt,
      );
    }
    if (rig.leftLegPivot) {
      const target = isMoving ? -swing * legAmp : 0;
      rig.leftLegPivot.rotation.x = THREE.MathUtils.damp(
        rig.leftLegPivot.rotation.x,
        target,
        14,
        dt,
      );
    }
    if (rig.rightLegPivot) {
      const target = isMoving ? swing * legAmp : 0;
      rig.rightLegPivot.rotation.x = THREE.MathUtils.damp(
        rig.rightLegPivot.rotation.x,
        target,
        14,
        dt,
      );
    }
  });

  return (
    <group ref={animRootRef}>
      <primitive object={rig.root} />
    </group>
  );
}

function GirlfriendFallbackSilhouette() {
  return (
    <group>
      <mesh position={[-0.1, 0.06, 0]} castShadow>
        <boxGeometry args={[0.1, 0.12, 0.2]} />
        <meshStandardMaterial color={PALETTE.darkWood} roughness={0.65} />
      </mesh>
      <mesh position={[0.1, 0.06, 0]} castShadow>
        <boxGeometry args={[0.1, 0.12, 0.2]} />
        <meshStandardMaterial color={PALETTE.darkWood} roughness={0.65} />
      </mesh>
      <mesh position={[0, 0.56, 0]} castShadow>
        <cylinderGeometry args={[0.14, 0.24, 0.9, 18]} />
        <meshStandardMaterial color="#E88FA6" roughness={0.8} />
      </mesh>
      <mesh position={[0, 1.15, 0]} castShadow>
        <cylinderGeometry args={[0.16, 0.13, 0.38, 18]} />
        <meshStandardMaterial color="#E88FA6" roughness={0.75} />
      </mesh>
      <mesh position={[0, 1.5, 0]} castShadow>
        <sphereGeometry args={[0.13, 18, 18]} />
        <meshStandardMaterial color="#E6C3A8" roughness={0.62} />
      </mesh>
      <mesh position={[0, 1.53, -0.02]} castShadow>
        <sphereGeometry args={[0.142, 18, 18]} />
        <meshStandardMaterial color="#3A261B" roughness={0.72} />
      </mesh>
    </group>
  );
}

class ModelErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode; onError?: () => void },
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
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

export function GirlfriendCharacter(props: GirlfriendCharacterProps) {
  const museumModelRef = useRef<THREE.Group>(null);
  const gardenModelRef = useRef<THREE.Group>(null);
  const museumActiveRef = useRef(true);
  const gardenActiveRef = useRef(false);
  const sharedGaitRef = useRef<SharedGaitState>({
    phase: 0,
    walkBlend: 0,
    runBlend: 0,
  });

  useFrame(() => {
    const isLoading = useGameStore.getState().experienceState === 'loading';
    const isGarden = playerWorldPos.z < -20.175;
    museumActiveRef.current = !isGarden;
    gardenActiveRef.current = isGarden;

    // Keep both visible during initial LoadingScreen so ShaderWarmup compiles both GPU programs upfront
    if (museumModelRef.current) {
      museumModelRef.current.visible = isLoading || !isGarden;
    }
    if (gardenModelRef.current) {
      gardenModelRef.current.visible = isLoading || isGarden;
    }
  });

  return (
    <group>
      <group ref={museumModelRef}>
        <ModelErrorBoundary
          fallback={<GirlfriendFallbackSilhouette />}
          onError={() => useGameStore.getState().reportAssetLoaded('her')}
        >
          <Suspense fallback={null}>
            <GirlfriendGLBModel
              {...props}
              modelUrl="/models/her.glb"
              activeRef={museumActiveRef}
              sharedGaitRef={sharedGaitRef}
            />
          </Suspense>
        </ModelErrorBoundary>
      </group>
      <group ref={gardenModelRef}>
        <ModelErrorBoundary
          fallback={<GirlfriendFallbackSilhouette />}
          onError={() => useGameStore.getState().reportAssetLoaded('hergarden')}
        >
          <Suspense fallback={null}>
            <GirlfriendGLBModel
              {...props}
              modelUrl="/models/hergarden.glb"
              recolorPinkToWhite
              activeRef={gardenActiveRef}
              sharedGaitRef={sharedGaitRef}
            />
          </Suspense>
        </ModelErrorBoundary>
      </group>
    </group>
  );
}

useGLTF.preload('/models/her.glb');
useGLTF.preload('/models/hergarden.glb');

