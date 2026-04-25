// frontend/src/components/RealCamera3D.jsx
import React, { useRef, useEffect, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { useGLTF, Environment, Html, Sparkles } from '@react-three/drei';
import * as THREE from 'three';

// Component that loads and animates your surveillance camera
const AnimatedCamera = ({ scrollProgress, mouseX, mouseY, cameraPositionX }) => {
  const groupRef = useRef();
  const { scene } = useGLTF('/surveillance_camera.glb');
  const cameraRef = useRef();
  const targetRotationX = useRef(0);
  const targetRotationY = useRef(0);
  const currentRotationX = useRef(0);
  const currentRotationY = useRef(0);
  
  useEffect(() => {
    if (scene && !cameraRef.current) {
      cameraRef.current = scene.clone();
      // Reduced scale to fit the camera entirely in view
      cameraRef.current.scale.set(0.8, 0.8, 0.8);
      // Center the model
      cameraRef.current.position.set(0, 0, 0);
      groupRef.current.add(cameraRef.current);
      
      // Adjust camera position to ensure entire model is visible
      const box = new THREE.Box3().setFromObject(cameraRef.current);
      const center = box.getCenter(new THREE.Vector3());
      const size = box.getSize(new THREE.Vector3());
      console.log('Camera model size:', size);
    }
  }, [scene]);
  
  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    
    const time = clock.getElapsedTime();
    
    // FASTER floating motion - increased speed
    const floatY = Math.sin(time * 1.2) * 0.08; // Increased from 0.5 to 1.2
    const floatRotateX = Math.sin(time * 0.8) * 0.03; // Increased from 0.3 to 0.8
    const floatRotateZ = Math.sin(time * 1.0) * 0.02; // Increased from 0.4 to 1.0
    
    // Scroll effect - camera moves down as you scroll (but stays visible)
    const scrollOffsetY = scrollProgress * 1.5;
    const scrollOffsetZ = 2.5 - (scrollProgress * 1);
    const scrollRotateX = scrollProgress * Math.PI * 0.15;
    
    // 360° Mouse follow - FASTER and MORE RESPONSIVE
    const targetRotY = mouseX * Math.PI * 1.2; // Increased from 0.8 to 1.2 for faster response
    const targetRotX = mouseY * (Math.PI / 2.5); // Increased from /3 to /2.5 for more range
    
    // FASTER mouse follow with higher lerp for snappier movement
    targetRotationY.current = targetRotY;
    targetRotationX.current = targetRotX;
    currentRotationY.current += (targetRotationY.current - currentRotationY.current) * 0.15; // Increased from 0.08 to 0.15
    currentRotationX.current += (targetRotationX.current - currentRotationX.current) * 0.15; // Increased from 0.08 to 0.15
    
    // Apply horizontal camera movement based on content position
    const horizontalOffset = cameraPositionX;
    
    // Apply all transformations
    groupRef.current.rotation.x = scrollRotateX + currentRotationX.current + floatRotateX;
    groupRef.current.rotation.y = currentRotationY.current;
    groupRef.current.rotation.z = floatRotateZ;
    
    groupRef.current.position.x = horizontalOffset;
    groupRef.current.position.y = 0 + scrollOffsetY + floatY;
    groupRef.current.position.z = scrollOffsetZ;
    
    // Keep scale consistent - slight pulse for energy
    const scale = 0.8 + (scrollProgress * 0.1) + Math.sin(time * 3) * 0.02; // Added subtle pulse
    groupRef.current.scale.setScalar(scale);
  });
  
  return <group ref={groupRef} />;
};

// Loading screen while 3D model loads
const Loader = () => {
  const [progress, setProgress] = useState(0);
  
  useEffect(() => {
    const timer = setInterval(() => {
      setProgress(prev => Math.min(prev + 0.1, 0.95));
    }, 150);
    return () => clearInterval(timer);
  }, []);
  
  return (
    <Html center>
      <div style={{
        textAlign: 'center',
        fontFamily: 'Inter, sans-serif',
        letterSpacing: '3px'
      }}>
        <div style={{
          width: '50px',
          height: '50px',
          border: '2px solid rgba(199,168,123,0.2)',
          borderTop: `3px solid #C7A87B`,
          borderRadius: '50%',
          margin: '0 auto 12px',
          animation: 'spin 0.8s linear infinite'
        }} />
        <div style={{ color: '#C7A87B', fontSize: '11px', fontWeight: '500' }}>
          LOADING 3D CAMERA {Math.floor(progress * 100)}%
        </div>
        <style>{`
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    </Html>
  );
};

// Main component - Properly centered with correct camera view
const RealCamera3D = ({ cameraPositionX = 0 }) => {
  const scrollRef = useRef(0);
  const mouseXRef = useRef(0);
  const mouseYRef = useRef(0);
  const [isLoaded, setIsLoaded] = useState(false);
  
  useEffect(() => {
    const handleScroll = () => {
      const scrollY = window.scrollY;
      const maxScroll = document.body.scrollHeight - window.innerHeight;
      const progress = Math.min(Math.max(scrollY / maxScroll, 0), 1);
      scrollRef.current = progress;
    };
    
    const handleMouseMove = (e) => {
      // Get normalized mouse coordinates (-1 to 1)
      const x = (e.clientX / window.innerWidth) * 2 - 1;
      const y = (e.clientY / window.innerHeight) * 2 - 1;
      // FASTER mouse smoothing - reduced smoothing for quicker response
      mouseXRef.current = mouseXRef.current * 0.85 + x * 0.15; // Changed from 0.92/0.08 to 0.85/0.15
      mouseYRef.current = mouseYRef.current * 0.85 + y * 0.15; // Changed from 0.92/0.08 to 0.85/0.15
    };
    
    window.addEventListener('scroll', handleScroll);
    window.addEventListener('mousemove', handleMouseMove);
    handleScroll();
    
    // Preload the model
    useGLTF.preload('/surveillance_camera.glb');
    
    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('mousemove', handleMouseMove);
    };
  }, []);
  
  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      width: '100vw',
      height: '100vh',
      zIndex: 5,
      pointerEvents: 'none',
      opacity: isLoaded ? 1 : 0,
      transition: 'opacity 0.8s ease'
    }}>
      <Canvas
        camera={{ 
          position: [0, 0.5, 3.5], // Adjusted to see the whole camera
          fov: 45,
          near: 0.1,
          far: 1000
        }}
        style={{ 
          background: 'transparent',
          width: '100%',
          height: '100%',
        }}
        gl={{ alpha: true, antialias: true, preserveDrawingBuffer: true }}
        onCreated={() => setIsLoaded(true)}
      >
        {/* Enhanced Lighting for dramatic effect - BRIGHTER for more presence */}
        <ambientLight intensity={0.7} /> {/* Increased from 0.6 */}
        <pointLight position={[5, 5, 4]} intensity={1.0} color="#ffffff" /> {/* Increased from 0.8 */}
        <pointLight position={[-3, 4, 3]} intensity={0.8} color="#C7A87B" /> {/* Increased from 0.6 */}
        <pointLight position={[2, 2, 5]} intensity={0.7} color="#8B6946" /> {/* Increased from 0.5 */}
        <pointLight position={[0, 1, 2]} intensity={0.6} color="#FFD700" /> {/* Increased from 0.4 */}
        <directionalLight position={[3, 5, 2]} intensity={0.9} /> {/* Increased from 0.7 */}
        <spotLight 
          position={[0, 3, 4]} 
          angle={0.4} 
          penumbra={0.5} 
          intensity={0.7}  // Increased from 0.5
          color="#C7A87B"
        />
        
        {/* Environment map for reflections */}
        <Environment preset="city" background={false} />
        
        {/* Your actual camera */}
        <AnimatedCamera 
          scrollProgress={scrollRef.current}
          mouseX={mouseXRef.current}
          mouseY={mouseYRef.current}
          cameraPositionX={cameraPositionX}
        />
        
        {/* Atmospheric particles around the camera - MORE particles for energy */}
        <Sparkles 
          count={300}  // Increased from 200
          scale={[6, 6, 5]}
          size={0.25}  // Increased from 0.2
          speed={0.6}  // Increased from 0.4 for faster movement
          color="#C7A87B"
          opacity={0.4}  // Increased from 0.3
        />
        
        {/* Additional floating particles - MORE for energy */}
        <Sparkles 
          count={150}  // Increased from 100
          scale={[8, 8, 6]}
          size={0.15}  // Increased from 0.1
          speed={0.4}  // Increased from 0.2 for faster movement
          color="#FFD700"
          opacity={0.3}  // Increased from 0.2
        />
        
        {!isLoaded && <Loader />}
      </Canvas>
    </div>
  );
};

export default RealCamera3D;