import { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { useThree } from '@react-three/fiber';
import { PALETTE } from '../app/GameState';
import type { FramePlacement } from '../data/frameLayout';
import { useGameStore } from '../stores/gameStore';
import {
  type ModernFrameAssetKit,
  createModernFrameAssetKit,
  disposeModernFrameAssetKit,
} from '../utils/modernFrameGeometry';

interface SingleModernFrameProps {
  placement: FramePlacement;
  kit: ModernFrameAssetKit;
  anodizedMat: THREE.MeshStandardMaterial;
  titaniumMat: THREE.MeshStandardMaterial;
  shadowChannelMat: THREE.MeshStandardMaterial;
  matBoardMat: THREE.MeshStandardMaterial;
  linenCanvasMat: THREE.MeshStandardMaterial;
  ledDiffuserMat: THREE.MeshStandardMaterial;
}

function VideoCanvas({
  src,
  canvasW,
  canvasH,
  videoRotation = 0,
}: {
  src: string;
  canvasW: number;
  canvasH: number;
  videoRotation?: number;
}) {
  const isMuted = useGameStore((s) => s.isMuted);
  const audioUnlocked = useGameStore((s) => s.audioUnlocked);
  const [videoEl, setVideoEl] = useState<HTMLVideoElement | null>(null);
  const [videoTex, setVideoTex] = useState<THREE.VideoTexture | null>(null);

  useEffect(() => {
    const video = document.createElement('video');
    video.src = src;
    video.loop = true;
    video.playsInline = true;
    video.preload = 'auto';
    video.muted = true;

    const tex = new THREE.VideoTexture(video);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;

    const handleMetadata = () => {
      const vw = video.videoWidth || 1080;
      const vh = video.videoHeight || 1920;
      const isQuarterTurn =
        Math.abs(Math.abs(videoRotation) - Math.PI / 2) < 0.1;

      const visualAspect = isQuarterTurn ? vh / vw : vw / vh;
      const frameAspect = canvasW / canvasH;

      if (visualAspect > frameAspect) {
        const keep = frameAspect / visualAspect;
        if (isQuarterTurn) {
          tex.repeat.set(1, keep);
          tex.offset.set(0, (1 - keep) / 2);
        } else {
          tex.repeat.set(keep, 1);
          tex.offset.set((1 - keep) / 2, 0);
        }
      } else {
        const keep = visualAspect / frameAspect;
        if (isQuarterTurn) {
          tex.repeat.set(keep, 1);
          tex.offset.set((1 - keep) / 2, 0);
        } else {
          tex.repeat.set(1, keep);
          tex.offset.set(0, (1 - keep) / 2);
        }
      }
      tex.needsUpdate = true;
    };

    video.addEventListener('loadedmetadata', handleMetadata);
    void video.play().catch(() => undefined);

    setVideoEl(video);
    setVideoTex(tex);

    return () => {
      video.removeEventListener('loadedmetadata', handleMetadata);
      video.pause();
      video.removeAttribute('src');
      video.load();
      tex.dispose();
    };
  }, [src, canvasW, canvasH, videoRotation]);

  useEffect(() => {
    if (!videoEl) return;
    videoEl.muted = isMuted || !audioUnlocked;
    if (videoEl.paused) {
      void videoEl.play().catch(() => {
        videoEl.muted = true;
        void videoEl.play().catch(() => undefined);
      });
    }
  }, [videoEl, isMuted, audioUnlocked]);

  if (!videoTex) return null;

  const isQuarterTurn = Math.abs(Math.abs(videoRotation) - Math.PI / 2) < 0.1;
  const planeW = isQuarterTurn ? canvasH : canvasW;
  const planeH = isQuarterTurn ? canvasW : canvasH;

  return (
    <mesh position={[0, 0, 0.038]} rotation={[0, 0, videoRotation]}>
      <planeGeometry args={[planeW, planeH]} />
      <meshBasicMaterial
        map={videoTex}
        toneMapped={false}
        fog={false}
      />
    </mesh>
  );
}

function ImageCanvas({
  src,
  canvasW,
  canvasH,
  onOpen,
}: {
  src: string;
  canvasW: number;
  canvasH: number;
  onOpen?: () => void;
}) {
  const { gl } = useThree();
  const maxAniso = Math.min(gl.capabilities.getMaxAnisotropy(), 8);
  const [texture, setTexture] = useState<THREE.Texture | null>(null);
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    let active = true;
    let loadedTex: THREE.Texture | null = null;
    const loader = new THREE.TextureLoader();
    loader.load(src, (tex) => {
      if (!active) {
        tex.dispose();
        return;
      }
      loadedTex = tex;
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = maxAniso;
      tex.generateMipmaps = true;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;

      const img = tex.image as HTMLImageElement;
      if (img && (img.naturalWidth || img.width)) {
        const imgW = img.naturalWidth || img.width;
        const imgH = img.naturalHeight || img.height;
        const imgAspect = imgW / imgH;
        const frameAspect = canvasW / canvasH;

        if (Math.abs(imgAspect - frameAspect) <= 0.22) {
          // Display full screenshot edge-to-edge without cropping navbars/footers
          tex.repeat.set(1, 1);
          tex.offset.set(0, 0);
        } else if (imgAspect > frameAspect) {
          const keep = frameAspect / imgAspect;
          tex.repeat.set(keep, 1);
          tex.offset.set((1 - keep) / 2, 0);
        } else {
          const keep = imgAspect / frameAspect;
          tex.repeat.set(1, keep);
          tex.offset.set(0, (1 - keep) / 2);
        }
      }
      tex.needsUpdate = true;
      setTexture(tex);
    });

    return () => {
      active = false;
      loadedTex?.dispose();
    };
  }, [src, canvasW, canvasH, maxAniso]);

  const experienceState = useGameStore((s) => s.experienceState);

  useEffect(() => {
    if (hovered && experienceState !== 'viewing-photo' && experienceState !== 'paused') {
      document.body.style.cursor = 'pointer';
    } else {
      document.body.style.cursor = 'default';
    }
    return () => {
      document.body.style.cursor = 'default';
    };
  }, [hovered, experienceState]);

  if (!texture) {
    return (
      <mesh position={[0, 0, 0.038]}>
        <planeGeometry args={[canvasW, canvasH]} />
        <meshBasicMaterial color="#14161B" />
      </mesh>
    );
  }

  return (
    <mesh
      position={[0, 0, 0.038]}
      onClick={(e) => {
        e.stopPropagation();
        onOpen?.();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={() => setHovered(false)}
    >
      <planeGeometry args={[canvasW, canvasH]} />
      <meshBasicMaterial
        map={texture}
        toneMapped={false}
        fog={false}
        color={hovered ? '#ffffff' : '#f5f5f5'}
      />
    </mesh>
  );
}

function SingleModernFrame({
  placement,
  kit,
  anodizedMat,
  titaniumMat,
  shadowChannelMat,
  matBoardMat,
  linenCanvasMat,
  ledDiffuserMat,
}: SingleModernFrameProps) {
  const { width, height, position, rotation } = placement;
  const openFrameInspection = useGameStore((s) => s.openFrameInspection);

  const handleOpen = () => {
    if (placement.imageSrc || placement.appUrl) {
      openFrameInspection(placement.id);
    }
  };

  const isPortrait = placement.location === 'hallway' || height > width;
  const standoffDepth = 0.018;
  const railWidth = isPortrait ? 0.042 : 0.036;
  const railDepth = 0.056;
  const stepWidth = isPortrait ? 0.016 : 0.012;
  const filletWidth = isPortrait ? 0.008 : 0.006;
  const matPaddingY = placement.videoSrc ? 0.055 : isPortrait ? 0.095 : 0.024;

  const innerW = width - railWidth * 2;
  const innerH = height - railWidth * 2;

  const matW = innerW - stepWidth * 2;
  const matH = innerH - stepWidth * 2;

  const canvasH = Math.max(0.28, matH - matPaddingY * 2);
  const canvasW = isPortrait
    ? Math.max(0.28, matW - matPaddingY * 2)
    : Math.min(matW - 0.02, canvasH * (16 / 9));

  const lightBarWidth = Math.min(width * 0.56, 1.45);
  const lightBarZ = standoffDepth + railDepth + 0.105;
  const lightBarY = height / 2 + 0.075;

  return (
    <group position={position} rotation={rotation}>
      {/* ==================== 1. RECESSED WALL SHADOW-GAP STANDOFF ==================== */}
      <mesh
        position={[0, 0, standoffDepth / 2]}
        material={shadowChannelMat}
        castShadow
      >
        <boxGeometry
          args={[width - 0.07, height - 0.07, standoffDepth]}
        />
      </mesh>

      {/* ==================== 2. ANODIZED ALUMINUM ARCHITECTURAL RAILS ==================== */}
      {/* Top Rail */}
      <mesh
        position={[0, height / 2 - railWidth / 2, standoffDepth + railDepth / 2]}
        material={anodizedMat}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[width, railWidth, railDepth]} />
      </mesh>
      {/* Bottom Rail */}
      <mesh
        position={[0, -height / 2 + railWidth / 2, standoffDepth + railDepth / 2]}
        material={anodizedMat}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[width, railWidth, railDepth]} />
      </mesh>
      {/* Left Rail */}
      <mesh
        position={[-width / 2 + railWidth / 2, 0, standoffDepth + railDepth / 2]}
        material={anodizedMat}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[railWidth, innerH, railDepth]} />
      </mesh>
      {/* Right Rail */}
      <mesh
        position={[width / 2 - railWidth / 2, 0, standoffDepth + railDepth / 2]}
        material={anodizedMat}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[railWidth, innerH, railDepth]} />
      </mesh>

      {/* ==================== 3. PRECISION 45° CORNER JOINERY SPLINES ==================== */}
      {[
        { x: width / 2 - 0.021, y: height / 2 - 0.021, rz: Math.PI / 4 },
        { x: -width / 2 + 0.021, y: height / 2 - 0.021, rz: -Math.PI / 4 },
        { x: -width / 2 + 0.021, y: -height / 2 + 0.021, rz: Math.PI / 4 },
        { x: width / 2 - 0.021, y: -height / 2 + 0.021, rz: -Math.PI / 4 },
      ].map((c, idx) => (
        <mesh
          key={idx}
          position={[c.x, c.y, standoffDepth + railDepth + 0.001]}
          rotation={[0, 0, c.rz]}
          geometry={kit.cornerSplineGeo}
          material={titaniumMat}
        />
      ))}

      {/* ==================== 4. INNER SHADOW REVEAL & TITANIUM FILLET ==================== */}
      {/* Recessed dark shadow channel */}
      <mesh
        position={[0, innerH / 2 - stepWidth / 2, standoffDepth + 0.024]}
        material={shadowChannelMat}
      >
        <boxGeometry args={[innerW, stepWidth, 0.022]} />
      </mesh>
      <mesh
        position={[0, -innerH / 2 + stepWidth / 2, standoffDepth + 0.024]}
        material={shadowChannelMat}
      >
        <boxGeometry args={[innerW, stepWidth, 0.022]} />
      </mesh>
      <mesh
        position={[-innerW / 2 + stepWidth / 2, 0, standoffDepth + 0.024]}
        material={shadowChannelMat}
      >
        <boxGeometry args={[stepWidth, innerH - stepWidth * 2, 0.022]} />
      </mesh>
      <mesh
        position={[innerW / 2 - stepWidth / 2, 0, standoffDepth + 0.024]}
        material={shadowChannelMat}
      >
        <boxGeometry args={[stepWidth, innerH - stepWidth * 2, 0.022]} />
      </mesh>

      {/* Crisp brushed champagne-titanium inner bezel */}
      <mesh
        position={[
          0,
          innerH / 2 - stepWidth - filletWidth / 2,
          standoffDepth + 0.017,
        ]}
        material={titaniumMat}
      >
        <boxGeometry args={[matW, filletWidth, 0.014]} />
      </mesh>
      <mesh
        position={[
          0,
          -innerH / 2 + stepWidth + filletWidth / 2,
          standoffDepth + 0.017,
        ]}
        material={titaniumMat}
      >
        <boxGeometry args={[matW, filletWidth, 0.014]} />
      </mesh>
      <mesh
        position={[
          -innerW / 2 + stepWidth + filletWidth / 2,
          0,
          standoffDepth + 0.017,
        ]}
        material={titaniumMat}
      >
        <boxGeometry
          args={[filletWidth, matH - filletWidth * 2, 0.014]}
        />
      </mesh>
      <mesh
        position={[
          innerW / 2 - stepWidth - filletWidth / 2,
          0,
          standoffDepth + 0.017,
        ]}
        material={titaniumMat}
      >
        <boxGeometry
          args={[filletWidth, matH - filletWidth * 2, 0.014]}
        />
      </mesh>

      {/* ==================== 5. MUSEUM PASSE-PARTOUT & ARTWORK SURFACE ==================== */}
      <mesh
        position={[0, 0, standoffDepth + 0.008]}
        material={matBoardMat}
        receiveShadow
      >
        <boxGeometry
          args={[
            matW - filletWidth * 2,
            matH - filletWidth * 2,
            0.008,
          ]}
        />
      </mesh>

      {/* Float-mount recessed riser behind canvas */}
      <mesh
        position={[0, 0, standoffDepth + 0.013]}
        material={shadowChannelMat}
      >
        <boxGeometry args={[canvasW + 0.014, canvasH + 0.014, 0.004]} />
      </mesh>

      {placement.videoSrc ? (
        <VideoCanvas
          src={placement.videoSrc}
          canvasW={canvasW}
          canvasH={canvasH}
          videoRotation={placement.videoRotation}
        />
      ) : placement.imageSrc ? (
        <ImageCanvas
          src={placement.imageSrc}
          canvasW={canvasW}
          canvasH={canvasH}
          onOpen={handleOpen}
        />
      ) : (
        <group>
          <mesh
            position={[0, 0, standoffDepth + 0.017]}
            material={linenCanvasMat}
            receiveShadow
          >
            <boxGeometry args={[canvasW, canvasH, 0.006]} />
          </mesh>
          {/* Minimalist tonal geometric inner border */}
          <mesh
            position={[0, 0, standoffDepth + 0.0205]}
            material={titaniumMat}
          >
            <boxGeometry args={[canvasW * 0.42, 0.003, 0.001]} />
          </mesh>
        </group>
      )}

      {/* ==================== 6. ARCHITECTURAL LINEAR PICTURE LIGHT BAR ==================== */}
      <group position={[0, lightBarY, 0]}>
        {/* Twin slender cantilevered mounting arms */}
        {[-lightBarWidth * 0.34, lightBarWidth * 0.34].map((armX) => (
          <group key={armX}>
            {/* Wall/back-frame bracket stem */}
            <mesh
              position={[armX, -0.055, standoffDepth + 0.008]}
              material={anodizedMat}
            >
              <boxGeometry args={[0.012, 0.11, 0.014]} />
            </mesh>
            {/* Horizontal cantilevered arm */}
            <mesh
              position={[armX, 0, standoffDepth + (lightBarZ - standoffDepth) / 2]}
              material={anodizedMat}
            >
              <boxGeometry
                args={[0.01, 0.01, lightBarZ - standoffDepth]}
              />
            </mesh>
          </group>
        ))}

        {/* Sleek extruded LED picture-light hood */}
        <mesh
          position={[0, 0.008, lightBarZ - 0.02]}
          scale={[lightBarWidth, 1, 1]}
          geometry={kit.pictureLightShadeGeo}
          material={anodizedMat}
          castShadow
        />

        {/* Linear warm-neutral LED diffuser strip */}
        <mesh
          position={[0, -0.009, lightBarZ + 0.005]}
          rotation={[0.35, 0, 0]}
          material={ledDiffuserMat}
        >
          <boxGeometry args={[lightBarWidth - 0.03, 0.005, 0.014]} />
        </mesh>
      </group>

      {/* ==================== 7. CONTEMPORARY GALLERY EXHIBITION PLACARD ==================== */}
      <group
        position={[width / 2 - 0.12, -height / 2 - 0.11, 0.006]}
        onClick={(e) => {
          e.stopPropagation();
          handleOpen();
        }}
        onPointerOver={(e) => {
          if (placement.imageSrc || placement.appUrl) {
            e.stopPropagation();
            document.body.style.cursor = 'pointer';
          }
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'default';
        }}
      >
        <mesh material={shadowChannelMat}>
          <boxGeometry args={[0.19, 0.044, 0.008]} />
        </mesh>
        <mesh position={[0, 0, 0.005]} material={titaniumMat}>
          <boxGeometry args={[0.178, 0.034, 0.003]} />
        </mesh>
      </group>
    </group>
  );
}

interface VintageFramesProps {
  placements: FramePlacement[];
}

export function VintageFrames({ placements }: VintageFramesProps) {
  const { gl } = useThree();
  const maxAniso = Math.min(gl.capabilities.getMaxAnisotropy(), 8);

  const kit = useMemo(() => createModernFrameAssetKit(maxAniso), [maxAniso]);

  const materials = useMemo(() => {
    const anodizedMat = new THREE.MeshStandardMaterial({
      map: kit.anodizedMap,
      normalMap: kit.anodizedNormalMap,
      roughnessMap: kit.anodizedRoughnessMap,
      color: '#202329',
      metalness: 0.85,
      roughness: 0.28,
      envMapIntensity: 1.25,
    });

    const titaniumMat = new THREE.MeshStandardMaterial({
      color: '#CCC9C0',
      metalness: 0.92,
      roughness: 0.22,
      envMapIntensity: 1.35,
    });

    const shadowChannelMat = new THREE.MeshStandardMaterial({
      color: '#111216',
      metalness: 0.45,
      roughness: 0.62,
    });

    const matBoardMat = new THREE.MeshStandardMaterial({
      color: '#F6F6F4',
      roughness: 0.95,
      metalness: 0,
    });

    const linenCanvasMat = new THREE.MeshStandardMaterial({
      map: kit.canvasMap,
      normalMap: kit.canvasNormalMap,
      color: '#ECECE8',
      roughness: 0.92,
      metalness: 0,
    });

    const ledDiffuserMat = new THREE.MeshStandardMaterial({
      color: PALETTE.warmLight,
      emissive: PALETTE.warmLight,
      emissiveIntensity: 1.45,
      roughness: 0.2,
    });

    return {
      anodizedMat,
      titaniumMat,
      shadowChannelMat,
      matBoardMat,
      linenCanvasMat,
      ledDiffuserMat,
    };
  }, [kit]);

  useEffect(() => {
    return () => {
      disposeModernFrameAssetKit(kit);
      materials.anodizedMat.dispose();
      materials.titaniumMat.dispose();
      materials.shadowChannelMat.dispose();
      materials.matBoardMat.dispose();
      materials.linenCanvasMat.dispose();
      materials.ledDiffuserMat.dispose();
    };
  }, [kit, materials]);

  return (
    <group name="modern-gallery-frames">
      {placements.map((placement) => (
        <SingleModernFrame
          key={placement.id}
          placement={placement}
          kit={kit}
          anodizedMat={materials.anodizedMat}
          titaniumMat={materials.titaniumMat}
          shadowChannelMat={materials.shadowChannelMat}
          matBoardMat={materials.matBoardMat}
          linenCanvasMat={materials.linenCanvasMat}
          ledDiffuserMat={materials.ledDiffuserMat}
        />
      ))}
    </group>
  );
}
