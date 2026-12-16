import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import {
  CAMERA_HOME_OFFSET,
  CAMERA_HOME_TARGET,
  computeCameraFraming,
  type CameraFraming,
} from '@/scene/cameraFraming';
import { getBoxLayout } from '@/scene/physics/aabb';
import { usePortfolioStore } from '@/store/usePortfolioStore';

interface CameraRigProps {
  playerPosRef: React.MutableRefObject<THREE.Vector3>;
}

/** Fog range of the scene at the base framing; scaled with the dolly so far crates stay crisp. */
const FOG_NEAR = 13;
const FOG_FAR = 24;

/**
 * Captain Toad / Super Mario 3D World 3/4 diorama camera:
 * frames the whole box row for the current aspect ratio, gently tracks the player and smoothly
 * zooms toward the box being opened.
 */
export function CameraRig({ playerPosRef }: CameraRigProps) {
  const camera = useThree((state) => state.camera);
  const scene = useThree((state) => state.scene);
  const aspect = useThree((state) => state.size.width / state.size.height);

  const framing = useRef<CameraFraming>(computeCameraFraming(aspect));
  const desiredPos = useRef(new THREE.Vector3());
  const desiredLookAt = useRef(new THREE.Vector3(...CAMERA_HOME_TARGET));
  const currentLookAt = useRef(new THREE.Vector3(...CAMERA_HOME_TARGET));

  // Discrete resize event: recompute the framing once, never inside the frame loop
  useEffect(() => {
    const next = computeCameraFraming(aspect);
    framing.current = next;
    if (camera instanceof THREE.PerspectiveCamera) {
      camera.fov = next.fov;
      camera.updateProjectionMatrix();
    }
    if (scene.fog instanceof THREE.Fog) {
      scene.fog.near = FOG_NEAR * next.dolly;
      scene.fog.far = FOG_FAR * next.dolly;
    }
  }, [aspect, camera, scene]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const { activeBox, openingBox } = usePortfolioStore.getState();
    // Start the cinematic zoom as soon as the opening choreography begins
    const focusBox = activeBox ?? openingBox;
    const box = focusBox ? getBoxLayout(focusBox) : null;

    if (box) {
      desiredPos.current.set(box.x, 2.9, box.z + 3.4);
      desiredLookAt.current.set(box.x, 0.9, box.z);
    } else {
      const { dolly, follow } = framing.current;
      const px = playerPosRef.current.x * follow;
      const pz = (playerPosRef.current.z - CAMERA_HOME_TARGET[2]) * 0.2;
      desiredLookAt.current.set(CAMERA_HOME_TARGET[0] + px, CAMERA_HOME_TARGET[1], CAMERA_HOME_TARGET[2] + pz);
      desiredPos.current.set(
        desiredLookAt.current.x + CAMERA_HOME_OFFSET[0] * dolly,
        desiredLookAt.current.y + CAMERA_HOME_OFFSET[1] * dolly,
        desiredLookAt.current.z + CAMERA_HOME_OFFSET[2] * dolly,
      );
    }

    camera.position.lerp(desiredPos.current, dt * 4.5);
    currentLookAt.current.lerp(desiredLookAt.current, dt * 5.5);
    camera.lookAt(currentLookAt.current);
  });

  return null;
}
