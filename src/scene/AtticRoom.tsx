import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { AtticBox } from '@/scene/AtticBox';
import { ATTIC_BOX_LAYOUT } from '@/scene/physics/aabb';
import { usePortfolioStore } from '@/store/usePortfolioStore';

/**
 * 3D Voxel Attic diorama: wooden floor, walls, swinging hanging lightbulb & the 4 main boxes.
 */
export function AtticRoom() {
  const bulbRigRef = useRef<THREE.Group>(null);
  const lightOn = usePortfolioStore((s) => s.lightOn);

  useFrame((state) => {
    if (bulbRigRef.current) {
      // Gentle physical pendulum sway for the hanging attic lightbulb
      bulbRigRef.current.rotation.z = Math.sin(state.clock.elapsedTime * 1.3) * 0.04;
    }
  });

  return (
    <group>
      {/* Warm attic lighting */}
      <ambientLight intensity={lightOn ? 0.45 : 0.05} color="#fde68a" />

      {/* Hanging lightbulb rig */}
      <group ref={bulbRigRef} position={[0, 5.2, 0]}>
        <mesh position={[0, -0.75, 0]}>
          <cylinderGeometry args={[0.025, 0.025, 1.5, 6]} />
          <meshStandardMaterial color="#292524" roughness={0.9} />
        </mesh>
        <mesh position={[0, -1.55, 0]}>
          <boxGeometry args={[0.24, 0.28, 0.24]} />
          <meshStandardMaterial
            color={lightOn ? '#fef08a' : '#44403c'}
            emissive={lightOn ? '#fbbf24' : '#000000'}
            emissiveIntensity={lightOn ? 2.2 : 0}
          />
        </mesh>
        {lightOn && (
          <pointLight
            position={[0, -1.7, 0]}
            intensity={28}
            distance={18}
            decay={1.6}
            color="#ffedd5"
            castShadow
            shadow-mapSize={[1024, 1024]}
            shadow-bias={-0.0005}
          />
        )}
      </group>

      {/* Cozy dust motes floating in the attic beam */}
      {lightOn && (
        <Sparkles
          count={36}
          scale={[10, 4, 7]}
          position={[0, 2.2, 0]}
          size={2.2}
          speed={0.25}
          color="#fde68a"
          opacity={0.45}
        />
      )}

      {/* Wooden attic floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[12, 9]} />
        <meshStandardMaterial color="#5c3a21" roughness={0.92} />
      </mesh>

      {/* Back & side attic walls (diorama cutaway) */}
      <mesh position={[0, 2.5, -4.5]} receiveShadow>
        <boxGeometry args={[12, 5, 0.25]} />
        <meshStandardMaterial color="#3b2618" roughness={0.95} />
      </mesh>
      <mesh position={[-6, 2.5, 0]} receiveShadow>
        <boxGeometry args={[0.25, 5, 9]} />
        <meshStandardMaterial color="#452c1c" roughness={0.95} />
      </mesh>
      <mesh position={[6, 2.5, 0]} receiveShadow>
        <boxGeometry args={[0.25, 5, 9]} />
        <meshStandardMaterial color="#452c1c" roughness={0.95} />
      </mesh>

      {/* The 4 interactive life boxes */}
      {ATTIC_BOX_LAYOUT.map((box) => (
        <AtticBox
          key={box.id}
          id={box.id}
          position={[box.x, 0, box.z]}
          accentColor={box.color}
        />
      ))}
    </group>
  );
}
