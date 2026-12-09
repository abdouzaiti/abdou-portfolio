import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import { PALETTE } from '../app/GameState';
import { useGameStore } from '../stores/gameStore';

/**
 * Creates an archival parchment canvas texture for the open book pages.
 */
function createBookPagesTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 768;
  const ctx = canvas.getContext('2d')!;

  // Warm cotton parchment tone
  ctx.fillStyle = '#F5F3EC';
  ctx.fillRect(0, 0, 1024, 768);

  // Subtle paper grain / age vignette
  const grad = ctx.createLinearGradient(0, 0, 1024, 0);
  grad.addColorStop(0, 'rgba(215, 206, 190, 0.45)');
  grad.addColorStop(0.04, 'rgba(245, 243, 236, 0.05)');
  grad.addColorStop(0.48, 'rgba(240, 236, 226, 0.1)');
  grad.addColorStop(0.5, 'rgba(165, 154, 138, 0.6)'); // Gutter shadow
  grad.addColorStop(0.52, 'rgba(240, 236, 226, 0.1)');
  grad.addColorStop(0.96, 'rgba(245, 243, 236, 0.05)');
  grad.addColorStop(1, 'rgba(215, 206, 190, 0.45)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 768);

  // Delicate gilded hairline border on both pages
  ctx.strokeStyle = '#CBBBA2';
  ctx.lineWidth = 2;
  ctx.strokeRect(48, 48, 436, 672);
  ctx.strokeRect(540, 48, 436, 672);

  // LEFT PAGE TYPOGRAPHY
  ctx.fillStyle = '#A3927B';
  ctx.font = '500 20px "Cormorant Garamond", serif';
  ctx.letterSpacing = '4px';
  ctx.fillText('ABDERRAHMANE ZAITI', 88, 110);

  ctx.fillStyle = '#22252C';
  ctx.font = '600 32px "Cormorant Garamond", serif';
  ctx.letterSpacing = '2px';
  ctx.fillText('ARCHIVAL FOLIO', 88, 160);

  ctx.strokeStyle = '#D6C7B2';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(88, 185);
  ctx.lineTo(260, 185);
  ctx.stroke();

  // Monograph narrative text lines
  ctx.fillStyle = '#4E5360';
  ctx.font = '400 16px "Plus Jakarta Sans", sans-serif';
  const lines = [
    'A curated retrospective of digital craftsmanship,',
    'modern software engineering, and interactive 3D',
    'architectures built with precision and intent.',
    '',
    'Every cadre in this gallery represents a living,',
    'production platform designed for high performance,',
    'tactile ergonomics, and distinctive aesthetics.',
    '',
    'Explore each installation to inspect architecture,',
    'preview screenshots, or visit live deployments.',
  ];
  let curY = 230;
  for (const line of lines) {
    if (line === '') {
      curY += 12;
      continue;
    }
    ctx.fillText(line, 88, curY);
    curY += 28;
  }

  // RIGHT PAGE: ARCHIVAL PORTRAIT CAMEO & CAPTIONS
  ctx.fillStyle = '#A3927B';
  ctx.font = '500 18px "Cormorant Garamond", serif';
  ctx.letterSpacing = '3px';
  ctx.fillText('EXHIBITION FOLIO', 580, 110);

  // Gilded placeholder frame while portrait loads
  ctx.strokeStyle = '#D6C7B2';
  ctx.lineWidth = 2;
  ctx.strokeRect(580, 140, 356, 330);
  ctx.fillStyle = '#1A1D24';
  ctx.fillRect(580, 140, 356, 330);

  ctx.fillStyle = '#EFE7DA';
  ctx.font = '600 22px "Cormorant Garamond", serif';
  ctx.fillText('ABDERRAHMANE ZAITI', 580, 504);

  ctx.fillStyle = '#6E7480';
  ctx.font = '500 14px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Software Engineering · Interactive 3D · Architecture', 580, 528);

  ctx.fillStyle = '#A3927B';
  ctx.font = 'italic 16px "Cormorant Garamond", serif';
  ctx.fillText('Click book or press E to read the illustrated comic folio →', 580, 564);

  // Bottom pagination & signature
  ctx.fillStyle = '#A3927B';
  ctx.font = 'italic 16px "Cormorant Garamond", serif';
  ctx.fillText('Folio I · 2026', 88, 670);
  ctx.fillText('Mostaganem, Algeria', 800, 670);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;

  // Asynchronously paint real artwork portrait onto the open right page
  const portraitImg = new Image();
  portraitImg.crossOrigin = 'anonymous';
  portraitImg.src = '/comic-face.png';
  portraitImg.onload = () => {
    ctx.save();
    ctx.beginPath();
    ctx.rect(582, 142, 352, 326);
    ctx.clip();
    const aspect = portraitImg.width / portraitImg.height;
    const targetW = 352;
    const targetH = targetW / aspect;
    ctx.drawImage(portraitImg, 582, 142, targetW, targetH);
    ctx.restore();

    // Refined gold accent border over the rendered photo
    ctx.strokeStyle = '#D6C7B2';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(580, 140, 356, 330);

    tex.needsUpdate = true;
  };

  return tex;
}

export function FloatingBookPedestal() {
  const { gl } = useThree();
  const maxAniso = Math.min(gl.capabilities.getMaxAnisotropy(), 8);
  const bookGroupRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);
  const openComicBook = useGameStore((s) => s.openComicBook);

  const pagesTex = useMemo(() => createBookPagesTexture(maxAniso), [maxAniso]);

  useEffect(() => {
    return () => {
      pagesTex.dispose();
    };
  }, [pagesTex]);

  // Handle cursor feedback
  useEffect(() => {
    if (hovered) {
      document.body.style.cursor = 'pointer';
    } else {
      document.body.style.cursor = 'default';
    }
    return () => {
      document.body.style.cursor = 'default';
    };
  }, [hovered]);

  // Smooth floating levitation animation
  useFrame((state) => {
    if (!bookGroupRef.current) return;
    const t = state.clock.getElapsedTime();

    // Gentle vertical bobbing (~3cm amplitude)
    const floatY = 1.28 + Math.sin(t * 1.6) * 0.035;
    bookGroupRef.current.position.y = floatY;

    // Subtle gentle tilt and yaw drifting
    bookGroupRef.current.rotation.x = 0.22 + Math.sin(t * 1.1) * 0.025; // Angled slightly toward the player
    bookGroupRef.current.rotation.y = Math.sin(t * 0.7) * 0.045;
    bookGroupRef.current.rotation.z = Math.cos(t * 1.3) * 0.018;
  });

  const handleBookClick = () => {
    openComicBook();
  };

  return (
    <group position={[0, 0, -5.8]} name="central-book-pedestal">
      {/* ==================== 1. FIXED RIGIDBODY & MODERN ARCHITECTURAL PEDESTAL ==================== */}
      <RigidBody type="fixed" colliders={false}>
        {/* Physical collision volume matching the pedestal */}
        <CuboidCollider args={[0.48, 0.54, 0.38]} position={[0, 0.54, 0]} />

        {/* --- STEPPED PEDESTAL BASE --- */}
        {/* Tier 1: Honed Belgian basalt plinth */}
        <mesh position={[0, 0.03, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.96, 0.06, 0.78]} />
          <meshStandardMaterial
            color="#14161B"
            roughness={0.78}
            metalness={0.2}
          />
        </mesh>
        {/* Tier 2: Brushed champagne-titanium reveal trim */}
        <mesh position={[0, 0.066, 0]} castShadow>
          <boxGeometry args={[0.98, 0.012, 0.8]} />
          <meshStandardMaterial
            color={PALETTE.champagne}
            roughness={0.24}
            metalness={0.88}
          />
        </mesh>
        {/* Tier 3: Secondary basalt pedestal step */}
        <mesh position={[0, 0.098, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.84, 0.052, 0.66]} />
          <meshStandardMaterial
            color="#181A1F"
            roughness={0.72}
            metalness={0.25}
          />
        </mesh>

        {/* --- TALL MONOLITHIC PEDESTAL COLUMN --- */}
        <mesh position={[0, 0.56, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.66, 0.87, 0.48]} />
          <meshStandardMaterial
            color="#17191E"
            roughness={0.52}
            metalness={0.4}
          />
        </mesh>

        {/* Four vertical champagne-titanium corner architectural splines */}
        {[
          [-0.33, -0.24],
          [0.33, -0.24],
          [-0.33, 0.24],
          [0.33, 0.24],
        ].map(([cx, cz], idx) => (
          <mesh key={idx} position={[cx, 0.56, cz]}>
            <boxGeometry args={[0.014, 0.87, 0.014]} />
            <meshStandardMaterial
              color={PALETTE.champagne}
              roughness={0.22}
              metalness={0.92}
            />
          </mesh>
        ))}

        {/* Front & Back recessed obsidian vertical shadow flutes */}
        {[-0.24, 0.24].map((fz) => (
          <mesh key={`flute-${fz}`} position={[0, 0.56, fz]}>
            <boxGeometry args={[0.42, 0.78, 0.008]} />
            <meshStandardMaterial
              color="#0E0F13"
              roughness={0.9}
              metalness={0.1}
            />
          </mesh>
        ))}

        {/* --- CANTILEVERED TABLETOP CAPITAL & TRIM --- */}
        {/* Recessed shadow reveal under top */}
        <mesh position={[0, 1.005, 0]}>
          <boxGeometry args={[0.76, 0.02, 0.56]} />
          <meshStandardMaterial
            color="#111215"
            roughness={0.8}
            metalness={0.2}
          />
        </mesh>
        {/* Brushed champagne-titanium halo rim */}
        <mesh position={[0, 1.025, 0]}>
          <boxGeometry args={[0.86, 0.02, 0.66]} />
          <meshStandardMaterial
            color={PALETTE.champagne}
            roughness={0.26}
            metalness={0.88}
          />
        </mesh>
        {/* Main beveled smoked-oak tabletop slab */}
        <mesh position={[0, 1.055, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.94, 0.042, 0.74]} />
          <meshStandardMaterial
            color="#1A1C22"
            roughness={0.48}
            metalness={0.35}
          />
        </mesh>

        {/* Center archival presentation inlay mat */}
        <mesh position={[0, 1.078, 0]} receiveShadow>
          <boxGeometry args={[0.74, 0.006, 0.56]} />
          <meshStandardMaterial
            color="#0F1014"
            roughness={0.95}
            metalness={0.05}
          />
        </mesh>
      </RigidBody>

      {/* Warm levitation spotlight on table & book */}
      <pointLight
        position={[0, 1.16, 0]}
        intensity={hovered ? 2.8 : 1.8}
        distance={2.4}
        decay={2}
        color={PALETTE.warmLight}
      />

      {/* Downward narrow accent beam from ceiling */}
      <spotLight
        position={[0, 4.2, 0]}
        target-position={[0, 1.25, 0]}
        intensity={3.2}
        angle={0.28}
        penumbra={0.7}
        distance={7}
        color={PALETTE.warmLight}
      />

      {/* ==================== 2. FLOATING LEVITATING OPEN BOOK ==================== */}
      <group
        ref={bookGroupRef}
        position={[0, 1.28, 0]}
        onClick={(e) => {
          e.stopPropagation();
          handleBookClick();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
        }}
        onPointerOut={() => setHovered(false)}
      >
        {/* Hardcover Outer Binding (Charcoal Buckram Cloth) */}
        {/* Left Book Cover */}
        <mesh
          position={[-0.24, -0.016, 0]}
          rotation={[0, 0, 0.08]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[0.46, 0.012, 0.62]} />
          <meshStandardMaterial
            color="#18191E"
            roughness={0.65}
            metalness={0.2}
          />
        </mesh>
        {/* Right Book Cover */}
        <mesh
          position={[0.24, -0.016, 0]}
          rotation={[0, 0, -0.08]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[0.46, 0.012, 0.62]} />
          <meshStandardMaterial
            color="#18191E"
            roughness={0.65}
            metalness={0.2}
          />
        </mesh>
        {/* Curved Spine */}
        <mesh position={[0, -0.024, 0]}>
          <cylinderGeometry args={[0.034, 0.034, 0.62, 16, 1, false, 0, Math.PI]} />
          <meshStandardMaterial
            color="#14151A"
            roughness={0.65}
            metalness={0.2}
          />
        </mesh>

        {/* Gilded Golden Page Edges (champagne foil) */}
        {/* Left Page Edge */}
        <mesh position={[-0.235, -0.005, 0]} rotation={[0, 0, 0.08]}>
          <boxGeometry args={[0.445, 0.016, 0.596]} />
          <meshStandardMaterial
            color={PALETTE.champagne}
            roughness={0.24}
            metalness={0.92}
          />
        </mesh>
        {/* Right Page Edge */}
        <mesh position={[0.235, -0.005, 0]} rotation={[0, 0, -0.08]}>
          <boxGeometry args={[0.445, 0.016, 0.596]} />
          <meshStandardMaterial
            color={PALETTE.champagne}
            roughness={0.24}
            metalness={0.92}
          />
        </mesh>

        {/* Open Folio Pages Surface (textured with archival typography) */}
        {/* Left Page Leaf */}
        <mesh
          position={[-0.23, 0.008, 0]}
          rotation={[-Math.PI / 2, 0, -0.075]}
          receiveShadow
        >
          <planeGeometry args={[0.43, 0.58]} />
          <meshBasicMaterial
            map={pagesTex}
            toneMapped={false}
            fog={false}
          />
        </mesh>
        {/* Right Page Leaf */}
        <mesh
          position={[0.23, 0.008, 0]}
          rotation={[-Math.PI / 2, 0, 0.075]}
          receiveShadow
        >
          <planeGeometry args={[0.43, 0.58]} />
          <meshBasicMaterial
            map={pagesTex}
            toneMapped={false}
            fog={false}
          />
        </mesh>

        {/* Champagne Silk Bookmark Ribbon hanging from the spine */}
        <mesh position={[0.02, -0.08, 0.16]} rotation={[0.4, 0.1, -0.2]}>
          <boxGeometry args={[0.016, 0.22, 0.003]} />
          <meshStandardMaterial
            color={PALETTE.champagne}
            roughness={0.35}
            metalness={0.7}
          />
        </mesh>
      </group>
    </group>
  );
}
