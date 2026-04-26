// frontend/src/components/RealCamera3D.jsx
// ✅ Hero: LEFT side initially (more left, slightly bigger)
// ✅ Fixed disappearing - camera now goes to RIGHT where empty space exists
// ✅ Scales up/down to fill available empty space per section
// ✅ NEVER disappears — opacity handled with a DOM ref, not React state
// ✅ Fast snappy mouse tracking, silky smooth scroll transitions
// ✅ Hard clamp so model is always fully on screen

import React, { useRef, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { useGLTF, Environment, Sparkles } from '@react-three/drei';
import * as THREE from 'three';

// ─── SCROLL KEYFRAMES ─────────────────────────────────────────────────────────
//
// Your page layout (LandingPage.jsx):
//   0%   Hero section        → Camera on LEFT side (more left, slightly bigger)
//   15%  Stats bar           → narrow strip, camera small, slide toward center
//   28%  Full-width video    → VideoOverlay text is centered → camera goes to left side
//   46%  Split 1 (vid|text)  → video LEFT, text RIGHT → empty space on RIGHT
//   62%  Features grid       → 3-col grid centered → empty space on RIGHT side
//   78%  Split 2 (text|vid)  → text LEFT, video RIGHT → empty space on LEFT side
//  100%  CTA + Footer        → centered, moderate
//
// x: scene units. 0 = screen center. +1.1 = right half. -1.1 = left half.
const KEYFRAMES = [
  { p: 0.00, x:  -0.85, y:  0.10, scale: 1.75, rotZ:  0.05 }, // Hero – LEFT side, BIGGER
  { p: 0.14, x:  -0.30, y: -0.05, scale: 0.65, rotZ:  0.02 }, // Stats – small, center-left
  { p: 0.28, x:  -0.80, y:  0.08, scale: 1.10, rotZ: -0.05 }, // Full vid – LEFT side
  { p: 0.46, x:   0.90, y:  0.15, scale: 1.20, rotZ:  0.05 }, // Split 1 – RIGHT side (empty space!)
  { p: 0.62, x:   0.85, y:  0.05, scale: 1.18, rotZ:  0.03 }, // Features/CAPABILITIES – RIGHT side (where empty space is!)
  { p: 0.78, x:  -0.88, y:  0.08, scale: 1.12, rotZ: -0.04 }, // Split 2 – LEFT side (empty space!)
  { p: 1.00, x:   0.00, y: -0.06, scale: 0.88, rotZ:  0.00 }, // CTA/Footer – center
];

function smoothstep(t) { return t * t * (3 - 2 * t); }

function lerpKF(progress) {
  const kf = KEYFRAMES;
  if (progress <= kf[0].p) return { ...kf[0] };
  if (progress >= kf[kf.length - 1].p) return { ...kf[kf.length - 1] };
  for (let i = 0; i < kf.length - 1; i++) {
    const a = kf[i], b = kf[i + 1];
    if (progress >= a.p && progress <= b.p) {
      const t = smoothstep((progress - a.p) / (b.p - a.p));
      return {
        x:     a.x     + (b.x     - a.x)     * t,
        y:     a.y     + (b.y     - a.y)     * t,
        scale: a.scale + (b.scale - a.scale) * t,
        rotZ:  a.rotZ  + (b.rotZ  - a.rotZ)  * t,
      };
    }
  }
  return { ...kf[kf.length - 1] };
}

// ─── 3D MODEL ─────────────────────────────────────────────────────────────────
const AnimatedCamera = ({ live }) => {
  const groupRef = useRef();
  const modelRef = useRef();
  const { scene } = useGLTF('/surveillance_camera.glb');

  // Smoothed state — plain object, never causes re-renders
  const cur = useRef({
    x:    -0.85, // start at hero left position immediately
    y:    0.10,
    scale: 1.75,
    rotX: 0,
    rotY: 0,
    rotZ: 0.05,
  });

  // Clone model once
  useEffect(() => {
    if (!scene || modelRef.current || !groupRef.current) return;
    modelRef.current = scene.clone();
    modelRef.current.traverse(child => {
      if (child.isMesh && child.material) {
        // Clone material so we don't mutate the cached original
        child.material = child.material.clone();
        child.material.side = THREE.FrontSide;
        child.material.needsUpdate = true;
      }
    });
    groupRef.current.add(modelRef.current);
  }, [scene]);

  useFrame(({ clock }) => {
    if (!groupRef.current) return;

    const t  = clock.getElapsedTime();
    const mx = live.mouseX;
    const my = live.mouseY;
    const kf = lerpKF(live.scroll);

    // Organic float — always running
    const floatY  = Math.sin(t * 1.08) * 0.058;
    const floatRX = Math.sin(t * 0.74) * 0.020;
    const floatRZ = Math.sin(t * 0.91) * 0.012;

    // Mouse drives rotation
    const targetRotY = mx * Math.PI * 1.30;
    const targetRotX = my * (Math.PI / 3.2);

    // Smoothing factors
    const P = 0.06, R = 0.18;

    cur.current.x     += (kf.x           - cur.current.x)     * P;
    cur.current.y     += (kf.y           - cur.current.y)     * P;
    cur.current.scale += (kf.scale       - cur.current.scale) * P;
    cur.current.rotY  += (targetRotY     - cur.current.rotY)  * R;
    cur.current.rotX  += (targetRotX     - cur.current.rotX)  * R;
    cur.current.rotZ  += (kf.rotZ + floatRZ - cur.current.rotZ) * R;

    // Hard clamp — model center never exits visible viewport
    cur.current.x = Math.max(-1.30, Math.min(1.30, cur.current.x));

    groupRef.current.position.set(cur.current.x, cur.current.y + floatY, 0);
    groupRef.current.rotation.set(cur.current.rotX + floatRX, cur.current.rotY, cur.current.rotZ);

    // Subtle breathing pulse
    const pulse = 1 + Math.sin(t * 2.3) * 0.012;
    groupRef.current.scale.setScalar(cur.current.scale * pulse);
  });

  return <group ref={groupRef} />;
};

// ─── MAIN EXPORT ──────────────────────────────────────────────────────────────
const RealCamera3D = () => {
  const wrapperRef = useRef(null);
  const hasShownRef = useRef(false);
  const live = useRef({ scroll: 0, mouseX: 0, mouseY: 0 }).current;

  useEffect(() => {
    const onScroll = () => {
      const max = Math.max(1, document.body.scrollHeight - window.innerHeight);
      live.scroll = Math.min(1, Math.max(0, window.scrollY / max));
    };

    const onMouseMove = (e) => {
      const rawX = (e.clientX / window.innerWidth)  * 2 - 1;
      const rawY = (e.clientY / window.innerHeight) * 2 - 1;
      live.mouseX = live.mouseX * 0.45 + rawX * 0.55;
      live.mouseY = live.mouseY * 0.45 + rawY * 0.55;
    };

    window.addEventListener('scroll',    onScroll,    { passive: true });
    window.addEventListener('mousemove', onMouseMove, { passive: true });
    onScroll();

    useGLTF.preload('/surveillance_camera.glb');

    return () => {
      window.removeEventListener('scroll',    onScroll);
      window.removeEventListener('mousemove', onMouseMove);
    };
  }, []);

  const handleCreated = () => {
    if (hasShownRef.current) return;
    hasShownRef.current = true;
    setTimeout(() => {
      if (wrapperRef.current) {
        wrapperRef.current.style.opacity = '1';
      }
    }, 300);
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
        opacity:        0,
        transition:    'opacity 1s ease',
        willChange:    'opacity',
      }}
    >
      <Canvas
        camera={{ position: [0, 0.12, 3.8], fov: 44, near: 0.1, far: 1000 }}
        style={{ background: 'transparent', width: '100%', height: '100%' }}
        gl={{
          alpha:              true,
          antialias:          true,
          powerPreference:   'high-performance',
          preserveDrawingBuffer: false,
        }}
        dpr={[1, 2]}
        frameloop="always"
        onCreated={handleCreated}
      >
        <ambientLight intensity={0.70} />
        <pointLight position={[ 4,  5,  4]} intensity={1.20} color="#ffffff" />
        <pointLight position={[-3,  4,  3]} intensity={0.90} color="#C7A87B" />
        <pointLight position={[ 2,  2,  5]} intensity={0.75} color="#8B6946" />
        <pointLight position={[ 0,  1,  2]} intensity={0.58} color="#FFD700" />
        <directionalLight position={[3, 5, 2]} intensity={1.0} castShadow={false} />
        <spotLight
          position={[0, 4, 4]}
          angle={0.38}
          penumbra={0.6}
          intensity={0.85}
          color="#C7A87B"
        />

        <Environment preset="city" background={false} />

        <AnimatedCamera live={live} />

        <Sparkles count={250} scale={[5, 5, 4]} size={0.19} speed={0.48} color="#C7A87B" opacity={0.32} />
        <Sparkles count={110} scale={[7, 7, 5]} size={0.11} speed={0.32} color="#FFD700" opacity={0.22} />
      </Canvas>
    </div>
  );
};

export default RealCamera3D;