import { useLayoutEffect, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { stepDust, type DustPool } from '@/scene/effects/dustPool';

interface PlayerDustProps {
  pool: DustPool;
}

const DUST_SIZE = 0.085;

/**
 * Renders the dust pool as a single InstancedMesh of tiny voxel cubes (1 draw call, no shadows).
 * Hidden entirely when no particle is alive, so idle frames cost nothing.
 */
export function PlayerDust({ pool }: PlayerDustProps) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const [placement] = useState(() => new THREE.Object3D());
  const wasAlive = useRef(false);

  useLayoutEffect(() => {
    if (meshRef.current) meshRef.current.visible = false;
  }, []);

  useFrame((_, delta) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const alive = stepDust(pool, Math.min(delta, 0.05));
    if (!alive && !wasAlive.current) return;
    wasAlive.current = alive;
    mesh.visible = alive;
    if (!alive) return;

    for (let i = 0; i < pool.capacity; i++) {
      const t = pool.maxLife[i] > 0 ? pool.life[i] / pool.maxLife[i] : 0;
      const o = i * 3;
      placement.position.set(pool.position[o], pool.position[o + 1], pool.position[o + 2]);
      placement.rotation.set(0, i * 0.7, (1 - t) * 1.5);
      placement.scale.setScalar(t > 0 ? DUST_SIZE * (0.35 + 0.65 * t) : 0);
      placement.updateMatrix();
      mesh.setMatrixAt(i, placement.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    // Particles move every frame: a stale bounding sphere must not cull them.
    <instancedMesh ref={meshRef} args={[undefined, undefined, pool.capacity]} frustumCulled={false}>
      <boxGeometry />
      <meshStandardMaterial color="#d6c4a8" roughness={1} />
    </instancedMesh>
  );
}
