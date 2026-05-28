// frontend/src/components/RealCamera3D.jsx
// ✅ Horizontal cursor tracking: STRONGER (turns up to ~26° left/right)
// ✅ Vertical tracking: SUBTLE (unchanged, ~9°)
// ✅ Smoother damping for horizontal rotation (natural feel)
// ✅ Camera position: balanced (x = -1.10, y = 0.12) – not overlapping text
// ✅ Scroll exit: glides right and disappears completely

import React, { useRef, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { useGLTF, Environment, Sparkles } from '@react-three/drei';
import * as THREE from 'three';

// ─── HERO POSITION (BALANCED) ──────────────────────────────────────────────
const HERO_POS = {
  x: -1.10,
  y:  0.12,
  scale: 2.2,
  rotZ: 0.06,
};

// ─── EXIT POSITION (OFF-SCREEN RIGHT) ──────────────────────────────────────
const EXIT_POS = {
  x: 2.8,
  y: 0.1,
  scale: 0.0,
  rotZ: 0.2,
};

// ─── SCROLL BEHAVIOR ───────────────────────────────────────────────────────
const SCROLL_START = 100;
const SCROLL_END   = 500;

// ─── CURSOR TRACKING (MORE INTERACTIVE HORIZONTALLY) ───────────────────────
const MAX_ROT_Y = 0.45;   // left/right rotation range (~26°) – much more pronounced
const MAX_ROT_X = 0.16;   // up/down rotation range (~9°) – subtle

// Smoothing for rotation (lower = faster response)
const ROT_SMOOTHING = 0.18;   // responsive but not jerky
const POS_SMOOTHING = 0.09;

// Mouse input smoothing: horizontal slightly less damping for snappier feel
const MOUSE_SMOOTH_X = 0.72;  // more responsive (was 0.85)
const MOUSE_SMOOTH_Y = 0.68;  // unchanged

const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

// ─── 3D MODEL ANIMATION ────────────────────────────────────────────────────
const AnimatedCamera = ({ live }) => {
  const groupRef = useRef();
  const modelRef = useRef();
  const { scene } = useGLTF('/surveillance_camera.glb');

  const cur = useRef({
    x: HERO_POS.x,
    y: HERO_POS.y,
    scale: HERO_POS.scale,
    rotX: 0,
    rotY: 0,
    rotZ: HERO_POS.rotZ,
  });

  useEffect(() => {
    if (!scene || modelRef.current || !groupRef.current) return;
    modelRef.current = scene.clone();
    modelRef.current.traverse(child => {
      if (child.isMesh && child.material) {
        child.material = child.material.clone();
        child.material.side = THREE.FrontSide;
        child.material.needsUpdate = true;
      }
    });
    groupRef.current.add(modelRef.current);
  }, [scene]);

  useFrame(({ clock }) => {
    if (!groupRef.current) return;

    const t = clock.getElapsedTime();
    const mx = live.mouseX;
    const my = live.mouseY;
    const scrollProgress = Math.min(1, Math.max(0, (live.scrollY - SCROLL_START) / (SCROLL_END - SCROLL_START)));
    const eased = easeOutCubic(scrollProgress);

    const targetX = HERO_POS.x + (EXIT_POS.x - HERO_POS.x) * eased;
    const targetY = HERO_POS.y + (EXIT_POS.y - HERO_POS.y) * eased;
    const targetScale = HERO_POS.scale + (EXIT_POS.scale - HERO_POS.scale) * eased;
    const targetRotZ = HERO_POS.rotZ + (EXIT_POS.rotZ - HERO_POS.rotZ) * eased;

    const floatFactor = 1 - Math.min(1, eased * 1.5);
    const floatY  = Math.sin(t * 0.82) * 0.04 * floatFactor;
    const floatRX = Math.sin(t * 0.63) * 0.016 * floatFactor;
    const floatRZ = Math.sin(t * 0.95) * 0.01 * floatFactor;

    const mouseFactor = 1 - Math.min(1, eased * 1.2);
    // Stronger horizontal rotation, subtle vertical
    const targetRotY = mx * MAX_ROT_Y * mouseFactor;
    const targetRotX = my * MAX_ROT_X * mouseFactor;

    // Apply smoothing – faster response for rotation
    cur.current.x     += (targetX           - cur.current.x)     * POS_SMOOTHING;
    cur.current.y     += (targetY + floatY  - cur.current.y)     * POS_SMOOTHING;
    cur.current.scale += (targetScale       - cur.current.scale) * POS_SMOOTHING;
    cur.current.rotY  += (targetRotY        - cur.current.rotY)  * ROT_SMOOTHING;
    cur.current.rotX  += (targetRotX        - cur.current.rotX)  * ROT_SMOOTHING;
    cur.current.rotZ  += (targetRotZ + floatRZ - cur.current.rotZ) * ROT_SMOOTHING;

    groupRef.current.position.set(cur.current.x, cur.current.y, 0);
    groupRef.current.rotation.set(cur.current.rotX + floatRX, cur.current.rotY, cur.current.rotZ);

    const pulse = 1 + Math.sin(t * 2.1) * 0.012 * floatFactor;
    groupRef.current.scale.setScalar(cur.current.scale * pulse);
  });

  return <group ref={groupRef} />;
};

// ─── MAIN EXPORT ─────────────────────────────────────────────────────────────
const RealCamera3D = () => {
  const wrapperRef = useRef(null);
  const hasShownRef = useRef(false);
  const live = useRef({ mouseX: 0, mouseY: 0, scrollY: 0 }).current;

  useEffect(() => {
    const handleScroll = () => {
      live.scrollY = window.scrollY;
      if (wrapperRef.current) {
        const progress = Math.min(1, Math.max(0, (live.scrollY - SCROLL_START) / (SCROLL_END - SCROLL_START)));
        wrapperRef.current.style.opacity = 1 - Math.min(1, progress * 1.2);
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, [live]);

  useEffect(() => {
    const onMouseMove = (e) => {
      let rawX = (e.clientX / window.innerWidth) * 2 - 1;
      let rawY = (e.clientY / window.innerHeight) * 2 - 1;
      // Soft curve for natural feel
      rawX = Math.sign(rawX) * Math.pow(Math.abs(rawX), 1.2); // slightly less aggressive curve
      rawY = Math.sign(rawY) * Math.pow(Math.abs(rawY), 1.3);
      // Different smoothing: horizontal is more responsive
      live.mouseX = live.mouseX * MOUSE_SMOOTH_X + rawX * (1 - MOUSE_SMOOTH_X);
      live.mouseY = live.mouseY * MOUSE_SMOOTH_Y + rawY * (1 - MOUSE_SMOOTH_Y);
    };
    window.addEventListener('mousemove', onMouseMove);
    return () => window.removeEventListener('mousemove', onMouseMove);
  }, [live]);

  useEffect(() => {
    useGLTF.preload('/surveillance_camera.glb');
  }, []);

  const handleCreated = () => {
    if (hasShownRef.current) return;
    hasShownRef.current = true;
    setTimeout(() => {
      if (wrapperRef.current) wrapperRef.current.style.opacity = '1';
    }, 150);
  };

  return (
    <div
      ref={wrapperRef}
      style={{
        position:      'fixed',
        top:            0,
        left:           0,
        width:         '100vw',
        height:        '100vh',
        zIndex:         5,
        pointerEvents: 'none',
        opacity:        1,
        transition:    'opacity 0.2s ease-out',
        willChange:    'opacity, transform',
      }}
    >
      <Canvas
        camera={{ position: [0, 0.1, 4.0], fov: 40, near: 0.1, far: 1000 }}
        style={{ background: 'transparent', width: '100%', height: '100%' }}
        gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
        dpr={[1, 2]}
        frameloop="always"
        onCreated={handleCreated}
      >
        <ambientLight intensity={0.65} />
        <pointLight position={[ 4,  5,  4]} intensity={1.2} color="#ffffff" />
        <pointLight position={[-3,  4,  3]} intensity={0.9} color="#C7A87B" />
        <pointLight position={[ 2,  2,  5]} intensity={0.8} color="#8B6946" />
        <pointLight position={[ 0,  1.5, 2.5]} intensity={0.6} color="#FFD700" />
        <directionalLight position={[3, 5, 2]} intensity={1.0} />
        <spotLight position={[0, 4, 4]} angle={0.45} penumbra={0.6} intensity={0.85} color="#C7A87B" />

        <Environment preset="city" background={false} />

        <AnimatedCamera live={live} />

        <Sparkles count={300} scale={[5.5, 5.5, 4.5]} size={0.2} speed={0.45} color="#C7A87B" opacity={0.25} />
        <Sparkles count={140} scale={[7, 7, 5]} size={0.13} speed={0.3} color="#FFD700" opacity={0.16} />
      </Canvas>
    </div>
  );
};

export default RealCamera3D;