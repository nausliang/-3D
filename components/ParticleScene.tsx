import React, { useRef, useEffect, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera, Environment } from '@react-three/drei';
import * as THREE from 'three';
import { Point3D } from '../types';

interface ParticleSceneProps {
  points: Point3D[];
  color: string;
  handOpenness: number; // 0 (closed) to 1 (open)
  handPosition: { x: number, y: number };
  handDetected: boolean;
}

const Particles: React.FC<ParticleSceneProps> = ({ points, color, handOpenness, handPosition, handDetected }) => {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  
  // Store current animated positions for shape transition
  const currentPositions = useRef<Point3D[]>([]);
  // Store smoothed global position for the entire swarm
  const swarmPosition = useRef(new THREE.Vector3(0, 0, 0));

  // Initialize positions if needed
  useEffect(() => {
    // If points array grows, we need to fill the currentPositions array
    if (points.length > currentPositions.current.length) {
       for(let i = currentPositions.current.length; i < points.length; i++) {
         currentPositions.current.push({ ...points[i] });
       }
    }
  }, [points]);

  useFrame((state, delta) => {
    if (!meshRef.current || points.length === 0) return;

    // Smooth lerp factor for individual particle shape transition
    const t = 1.0 - Math.pow(0.001, delta); 

    // Smooth lerp for the swarm following the hand
    const followSpeed = 4.0 * delta;
    if (handDetected) {
      swarmPosition.current.x += (handPosition.x - swarmPosition.current.x) * followSpeed;
      swarmPosition.current.y += (handPosition.y - swarmPosition.current.y) * followSpeed;
    } else {
      // Return to center if no hand
      swarmPosition.current.x += (0 - swarmPosition.current.x) * followSpeed * 0.5;
      swarmPosition.current.y += (0 - swarmPosition.current.y) * followSpeed * 0.5;
    }

    // Expansion logic
    const expansion = 1 + (handOpenness * 2.5);
    const noiseAmplitude = handOpenness * 0.5;
    
    // Time for noise
    const time = state.clock.getElapsedTime();

    points.forEach((targetPoint, i) => {
      // Safety check
      if (!currentPositions.current[i]) currentPositions.current[i] = { ...targetPoint };

      // 1. Calculate Shape Target (Expansion + Noise)
      const noiseX = Math.sin(time * 2 + i) * noiseAmplitude;
      const noiseY = Math.cos(time * 1.5 + i) * noiseAmplitude;
      const noiseZ = Math.sin(time * 1 + i) * noiseAmplitude;

      const tx = targetPoint.x * expansion + noiseX;
      const ty = targetPoint.y * expansion + noiseY;
      const tz = targetPoint.z * expansion + noiseZ;

      // 2. Interpolate local shape position
      currentPositions.current[i].x += (tx - currentPositions.current[i].x) * t;
      currentPositions.current[i].y += (ty - currentPositions.current[i].y) * t;
      currentPositions.current[i].z += (tz - currentPositions.current[i].z) * t;

      // 3. Apply Swarm Global Position (Follow Hand)
      dummy.position.set(
        currentPositions.current[i].x + swarmPosition.current.x,
        currentPositions.current[i].y + swarmPosition.current.y,
        currentPositions.current[i].z + swarmPosition.current.z
      );
      
      // Rotate particles slightly for visual flair
      dummy.rotation.set(time * 0.1, time * 0.1, 0);
      
      // Scale particles based on distance from center for depth effect
      // When expanding, make them slightly smaller to avoid clutter
      const scale = Math.max(0.05, 0.12 - (handOpenness * 0.04));
      dummy.scale.set(scale, scale, scale);

      dummy.updateMatrix();
      meshRef.current.setMatrixAt(i, dummy.matrix);
    });

    meshRef.current.instanceMatrix.needsUpdate = true;
    
    // Color update
    if (meshRef.current.material instanceof THREE.MeshStandardMaterial) {
        meshRef.current.material.color.set(color);
        meshRef.current.material.emissive.set(color);
    }
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, points.length]}>
      <sphereGeometry args={[1, 16, 16]} />
      <meshStandardMaterial 
        toneMapped={false}
        emissiveIntensity={2}
        transparent
        opacity={0.8}
      />
    </instancedMesh>
  );
};

const Scene: React.FC<ParticleSceneProps> = (props) => {
  return (
    <div className="absolute inset-0 z-0 bg-slate-950">
      <Canvas dpr={[1, 2]}>
        <PerspectiveCamera makeDefault position={[0, 0, 12]} fov={50} />
        <ambientLight intensity={0.5} />
        <pointLight position={[10, 10, 10]} intensity={1} />
        <Particles {...props} />
        <OrbitControls enableZoom={true} enablePan={false} autoRotate={false} autoRotateSpeed={0.5} />
        <Environment preset="city" />
        <gridHelper args={[30, 30, 0x222222, 0x111111]} position={[0, -6, 0]} />
      </Canvas>
    </div>
  );
};

export default Scene;