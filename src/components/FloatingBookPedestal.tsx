import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import { PALETTE } from '../app/GameState';
import { useGameStore } from '../stores/gameStore';

/**
 * Creates crisp archival parchment canvas textures for left and right book pages.
 */
function createBookPageTextures(maxAniso: number): {
  leftTex: THREE.CanvasTexture;
  rightTex: THREE.CanvasTexture;
} {
  // ---- LEFT PAGE (512x768) ----
  const leftCanvas = document.createElement('canvas');
  leftCanvas.width = 512;
  leftCanvas.height = 768;
  const lCtx = leftCanvas.getContext('2d')!;

  lCtx.fillStyle = '#F5F3EC';
  lCtx.fillRect(0, 0, 512, 768);

  const lGrad = lCtx.createLinearGradient(0, 0, 512, 0);
  lGrad.addColorStop(0, 'rgba(215, 206, 190, 0.45)');
  lGrad.addColorStop(0.08, 'rgba(245, 243, 236, 0.05)');
  lGrad.addColorStop(0.92, 'rgba(240, 236, 226, 0.1)');
  lGrad.addColorStop(1, 'rgba(165, 154, 138, 0.55)'); // Spine gutter shadow
  lCtx.fillStyle = lGrad;
  lCtx.fillRect(0, 0, 512, 768);

  lCtx.strokeStyle = '#CBBBA2';
  lCtx.lineWidth = 2;
  lCtx.strokeRect(38, 48, 436, 672);

  lCtx.fillStyle = '#A3927B';
  lCtx.font = '500 20px "Cormorant Garamond", serif';
  lCtx.letterSpacing = '4px';
  lCtx.fillText('ABDERRAHMANE ZAITI', 74, 110);

  lCtx.fillStyle = '#22252C';
  lCtx.font = '600 32px "Cormorant Garamond", serif';
  lCtx.letterSpacing = '2px';
  lCtx.fillText('PORTFOLIO BOOK', 74, 160);

  lCtx.strokeStyle = '#D6C7B2';
  lCtx.lineWidth = 1.5;
  lCtx.beginPath();
  lCtx.moveTo(74, 185);
  lCtx.lineTo(246, 185);
  lCtx.stroke();

  lCtx.fillStyle = '#4E5360';
  lCtx.font = '400 16px "Plus Jakarta Sans", sans-serif';
  const lines = [
    'Welcome to my humble digital museum.',
    'Here, I showcase my work, creative projects,',
    'and digital solutions.',
    '',
    'From websites to mobile apps and desktop',
    'applications, I turn problems into functional',
    'digital experiences.',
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
    lCtx.fillText(line, 74, curY);
    curY += 28;
  }

  lCtx.fillStyle = '#A3927B';
  lCtx.font = 'italic 16px "Cormorant Garamond", serif';
  lCtx.fillText('Portfolio I · 2026', 74, 670);

  const leftTex = new THREE.CanvasTexture(leftCanvas);
  leftTex.colorSpace = THREE.SRGBColorSpace;
  leftTex.anisotropy = maxAniso;
  leftTex.minFilter = THREE.LinearMipmapLinearFilter;
  leftTex.magFilter = THREE.LinearFilter;
  leftTex.generateMipmaps = true;

  // ---- RIGHT PAGE (512x768) ----
  const rightCanvas = document.createElement('canvas');
  rightCanvas.width = 512;
  rightCanvas.height = 768;
  const rCtx = rightCanvas.getContext('2d')!;

  rCtx.fillStyle = '#F5F3EC';
  rCtx.fillRect(0, 0, 512, 768);

  const rGrad = rCtx.createLinearGradient(0, 0, 512, 0);
  rGrad.addColorStop(0, 'rgba(165, 154, 138, 0.55)'); // Spine gutter shadow
  rGrad.addColorStop(0.08, 'rgba(240, 236, 226, 0.1)');
  rGrad.addColorStop(0.92, 'rgba(245, 243, 236, 0.05)');
  rGrad.addColorStop(1, 'rgba(215, 206, 190, 0.45)');
  rCtx.fillStyle = rGrad;
  rCtx.fillRect(0, 0, 512, 768);

  rCtx.strokeStyle = '#CBBBA2';
  rCtx.lineWidth = 2;
  rCtx.strokeRect(38, 48, 436, 672);

  rCtx.fillStyle = '#A3927B';
  rCtx.font = '500 18px "Cormorant Garamond", serif';
  rCtx.letterSpacing = '3px';
  rCtx.fillText('ABDOU PORTFOLIO', 74, 110);

  rCtx.strokeStyle = '#D6C7B2';
  rCtx.lineWidth = 2;
  rCtx.strokeRect(74, 140, 364, 340);
  rCtx.fillStyle = '#1A1D24';
  rCtx.fillRect(74, 140, 364, 340);

  rCtx.fillStyle = '#22252C';
  rCtx.font = '600 22px "Cormorant Garamond", serif';
  rCtx.fillText('ABDERRAHMANE ZAITI', 74, 520);

  rCtx.fillStyle = '#6E7480';
  rCtx.font = '500 14px "Plus Jakarta Sans", sans-serif';
  rCtx.fillText('Software Engineering · Interactive 3D', 74, 548);

  rCtx.fillStyle = '#A3927B';
  rCtx.font = 'italic 16px "Cormorant Garamond", serif';
  rCtx.fillText('Click book or press E to read →', 74, 586);
  rCtx.fillText('Mostaganem, Algeria', 300, 670);

  const rightTex = new THREE.CanvasTexture(rightCanvas);
  rightTex.colorSpace = THREE.SRGBColorSpace;
  rightTex.anisotropy = maxAniso;
  rightTex.minFilter = THREE.LinearMipmapLinearFilter;
  rightTex.magFilter = THREE.LinearFilter;
  rightTex.generateMipmaps = true;

  // Asynchronously paint real artwork portrait onto the open right page
  const portraitImg = new Image();
  portraitImg.crossOrigin = 'anonymous';
  portraitImg.src = '/comic-face.png';
  portraitImg.onload = () => {
    rCtx.save();
    rCtx.beginPath();
    rCtx.rect(76, 142, 360, 336);
    rCtx.clip();
    const aspect = portraitImg.width / portraitImg.height;
    const targetW = 360;
    const targetH = targetW / aspect;
    rCtx.drawImage(portraitImg, 76, 142, targetW, targetH);
    rCtx.restore();

    rCtx.strokeStyle = '#D6C7B2';
    rCtx.lineWidth = 2.5;
    rCtx.strokeRect(74, 140, 364, 340);

    rightTex.needsUpdate = true;
  };

  return { leftTex, rightTex };
}

export function FloatingBookPedestal() {
  const { gl } = useThree();
  const maxAniso = Math.min(gl.capabilities.getMaxAnisotropy(), 8);
  const bookGroupRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);
  const openComicBook = useGameStore((s) => s.openComicBook);

  const { leftTex, rightTex } = useMemo(
    () => createBookPageTextures(maxAniso),
    [maxAniso],
  );

  useEffect(() => {
    return () => {
      leftTex.dispose();
      rightTex.dispose();
    };
  }, [leftTex, rightTex]);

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
        {/* Clean Horizontal Binding Spine */}
        <mesh position={[0, -0.004, 0]}>
          <boxGeometry args={[0.048, 0.012, 0.62]} />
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

        {/* Open Folio Pages Surface (flush with gilded page blocks) */}
        {/* Left Page Leaf */}
        <mesh
          position={[-0.235, 0.005, 0]}
          rotation={[-Math.PI / 2, -0.08, 0]}
          receiveShadow
        >
          <planeGeometry args={[0.43, 0.58]} />
          <meshBasicMaterial
            map={leftTex}
            toneMapped={false}
            fog={false}
          />
        </mesh>
        {/* Right Page Leaf */}
        <mesh
          position={[0.235, 0.005, 0]}
          rotation={[-Math.PI / 2, 0.08, 0]}
          receiveShadow
        >
          <planeGeometry args={[0.43, 0.58]} />
          <meshBasicMaterial
            map={rightTex}
            toneMapped={false}
            fog={false}
          />
        </mesh>
      </group>
    </group>
  );
}
