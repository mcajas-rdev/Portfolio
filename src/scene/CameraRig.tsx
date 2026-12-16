import { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { ATTIC_BOX_LAYOUT } from '@/scene/physics/aabb';
import { usePortfolioStore } from '@/store/usePortfolioStore';

interface CameraRigProps {
  playerPosRef: React.MutableRefObject<THREE.Vector3>;
}

const DEFAULT_OFFSET = new THREE.Vector3(0, 6.8, 8.8);

/**
 * Captain Toad / Super Mario 3D World 3/4 diorama camera:
 * gently tracks the player and smoothly zooms toward the active box when opened.
 */
export function CameraRig({ playerPosRef }: CameraRigProps) {
  const { camera } = useThree();
  const desiredPos = useRef(new THREE.Vector3(0, 6.8, 8.8));
  const desiredLookAt = useRef(new THREE.Vector3(0, 0.5, 0));
  const currentLookAt = useRef(new THREE.Vector3(0, 0.5, 0));

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const { activeBox, openingBox } = usePortfolioStore.getState();
    // Start the cinematic zoom as soon as the opening choreography begins
    const focusBox = activeBox ?? openingBox;

    if (focusBox) {
      const box = ATTIC_BOX_LAYOUT.find((b) => b.id === focusBox);
      if (box) {
        desiredPos.current.set(box.x, 2.9, box.z + 3.4);
        desiredLookAt.current.set(box.x, 0.9, box.z);
      }
    } else {
      const px = playerPosRef.current.x * 0.35;
      const pz = playerPosRef.current.z * 0.25;
      desiredPos.current.set(
        px + DEFAULT_OFFSET.x,
        DEFAULT_OFFSET.y,
        pz + DEFAULT_OFFSET.z,
      );
      desiredLookAt.current.set(px * 0.6, 0.6, pz * 0.6);
    }

    camera.position.lerp(desiredPos.current, dt * 4.5);
    currentLookAt.current.lerp(desiredLookAt.current, dt * 5.5);
    camera.lookAt(currentLookAt.current);
  });

  return null;
}
